import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { AppException } from '../common/exceptions/app.exception';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import {
  UserSession,
  UserSessionDocument,
} from './schemas/user-session.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { ResetPasswordConfirmDto } from './dto/reset-password-confirm.dto';

interface ResetPasswordTokenPayload extends JwtPayload {
  pv: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
    @InjectModel(UserSession.name)
    private readonly userSessionModel: Model<UserSessionDocument>,
  ) {}

  private getConfigOrThrow(key: string): string {
    const value = this.configService.get<string>(key);
    if (!value) {
      throw new Error(`Missing config value: ${key}`);
    }
    return value;
  }

  /**
   * Registers a user, stores credentials securely and sends email verification.
   */
  async register(dto: RegisterDto): Promise<{ message: string }> {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.usersService.findByEmail(email);
    console.log('existing');
    console.log(existing);
    if (existing) {
      throw new AppException('AUTH_LOGIN_FAILED', HttpStatus.UNAUTHORIZED);
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.usersService.createUser({
      email,
      passwordHash,
      role: 'user',
    });

    const userId = user._id.toString();
    const verifyToken = await this.createVerifyToken({
      sub: userId,
      email: user.email,
      role: user.role,
    });

    const frontendUrl = this.configService.get<string>('app.frontendUrl');
    const link = `${frontendUrl}/verify-email?token=${verifyToken}`;

    await this.mailService.sendVerificationEmail(user.email, link);

    return { message: 'Registration completed. Verify email to login.' };
  }

  /**
   * Authenticates user credentials and issues access/refresh token pair.
   *
   * Security note:
   * - All failures return the same error key to avoid credential enumeration.
   * - Deleted users and non-verified users are handled as login failure.
   */
  async login(
    dto: LoginDto,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);

    if (!user || user.isDeleted) {
      throw new AppException('AUTH_LOGIN_FAILED', HttpStatus.UNAUTHORIZED);
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new AppException('AUTH_LOGIN_FAILED', HttpStatus.UNAUTHORIZED);
    }

    if (!user.emailVerified) {
      throw new AppException('AUTH_LOGIN_FAILED', HttpStatus.UNAUTHORIZED);
    }

    const payload: JwtPayload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    const tokens = await this.createAuthTokens(payload);
    await this.upsertSession(user._id.toString(), tokens.refreshToken, meta);

    return tokens;
  }

  /**
   * Rotates refresh token and returns a new token pair.
   *
   * Strict policy:
   * - old refresh token becomes invalid immediately after successful refresh.
   */
  async refresh(
    dto: RefreshDto,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        dto.refreshToken,
        { secret: this.getConfigOrThrow('jwt.refreshSecret') },
      );
    } catch {
      throw new AppException('AUTH_REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    const session = await this.userSessionModel
      .findOne({ userId: this.toObjectId(payload.sub) })
      .lean()
      .exec();

    if (!session) {
      throw new AppException('AUTH_REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    const isValid = await bcrypt.compare(
      dto.refreshToken,
      session.refreshTokenHash,
    );
    if (!isValid) {
      throw new AppException('AUTH_REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || user.isDeleted) {
      throw new AppException('AUTH_REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    const userId = user._id.toString();
    const tokens = await this.createAuthTokens({
      sub: userId,
      email: user.email,
      role: user.role,
    });

    await this.upsertSession(userId, tokens.refreshToken, meta);

    return tokens;
  }

  async logout(userId: string): Promise<{ key: string }> {
    await this.userSessionModel
      .deleteOne({ userId: this.toObjectId(userId) })
      .exec();
    return { key: 'AUTH_LOGOUT_SUCCESS' };
  }

  async me(
    userId: string,
  ): Promise<{ id: string; email: string; role: string }> {
    const user = await this.usersService.findById(userId);

    if (!user || user.isDeleted) {
      throw new AppException('AUTH_TOKEN_INVALID', HttpStatus.UNAUTHORIZED);
    }

    return {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    };
  }

  async verifyEmail(token: string): Promise<{ key: string }> {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('jwt.verifySecret'),
      });
    } catch {
      throw new AppException(
        'AUTH_VERIFY_TOKEN_INVALID',
        HttpStatus.BAD_REQUEST,
      );
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || user.isDeleted) {
      throw new AppException(
        'AUTH_VERIFY_TOKEN_INVALID',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (user.emailVerified) {
      return { key: 'AUTH_EMAIL_ALREADY_VERIFIED' };
    }

    await this.usersService.markEmailVerified(user._id.toString());
    return { key: 'AUTH_EMAIL_VERIFIED' };
  }

  async requestResetPassword(emailRaw: string): Promise<{ key: string }> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);

    if (!user || user.isDeleted) {
      return { key: 'AUTH_EMAIL_SENT_IF_EXISTS' };
    }

    const resetToken = await this.createResetToken({
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      pv: user.passwordVersion ?? 1,
    });

    const frontendUrl = this.configService.get<string>('app.frontendUrl');
    const link = `${frontendUrl}/reset-password?token=${resetToken}`;

    await this.mailService.sendResetPasswordEmail(user.email, link);

    return { key: 'AUTH_EMAIL_SENT_IF_EXISTS' };
  }

  async confirmResetPassword(
    dto: ResetPasswordConfirmDto,
  ): Promise<{ key: string }> {
    let payload: ResetPasswordTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<ResetPasswordTokenPayload>(
        dto.token,
        {
          secret: this.getConfigOrThrow('jwt.resetSecret'),
        },
      );
    } catch {
      throw new AppException(
        'AUTH_RESET_TOKEN_INVALID',
        HttpStatus.BAD_REQUEST,
      );
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || user.isDeleted) {
      throw new AppException(
        'AUTH_RESET_TOKEN_INVALID',
        HttpStatus.BAD_REQUEST,
      );
    }

    /**
     * Replay protection for reset token (Variant A: passwordVersion strategy).
     *
     * Problem we solve:
     * - a stolen reset link could be reused while JWT is still not expired.
     *
     * Why this check works:
     * - token is signed with the passwordVersion snapshot at issuance time (payload.pv)
     * - after successful reset we increment passwordVersion in DB
     * - any older token with stale pv no longer matches and is rejected
     */
    if (
      !Number.isInteger(payload.pv) ||
      payload.pv !== (user.passwordVersion ?? 1)
    ) {
      throw new AppException(
        'AUTH_RESET_TOKEN_INVALID',
        HttpStatus.BAD_REQUEST,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    await this.usersService.updatePasswordAndBumpVersion(
      user._id.toString(),
      passwordHash,
    );

    // Force re-login after password reset by invalidating active session.
    await this.userSessionModel.deleteOne({ userId: user._id }).exec();

    return { key: 'AUTH_PASSWORD_RESET_SUCCESS' };
  }

  private async createAuthTokens(
    payload: JwtPayload,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.getConfigOrThrow('jwt.accessSecret'),
        expiresIn: this.getConfigOrThrow('jwt.accessTtl'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.getConfigOrThrow('jwt.refreshSecret'),
        expiresIn: this.getConfigOrThrow('jwt.refreshTtl'),
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async createVerifyToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: this.getConfigOrThrow('jwt.verifySecret'),
      expiresIn: this.getConfigOrThrow('jwt.verifyTtl'),
    });
  }

  /**
   * Creates password-reset token bound to current user passwordVersion.
   *
   * Security rationale:
   * - token becomes single-use in practice without storing token blacklist
   * - successful password reset increments version and invalidates prior tokens
   */
  private async createResetToken(
    payload: ResetPasswordTokenPayload,
  ): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: this.getConfigOrThrow('jwt.resetSecret'),
      expiresIn: this.getConfigOrThrow('jwt.resetTtl'),
    });
  }

  private async upsertSession(
    userId: string,
    refreshToken: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<void> {
    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);

    await this.userSessionModel.updateOne(
      { userId: this.toObjectId(userId) },
      {
        $set: {
          refreshTokenHash,
          userAgent: meta?.userAgent || null,
          ipAddress: meta?.ipAddress || null,
          lastUsedAt: new Date(),
        },
      },
      { upsert: true },
    );
  }

  private toObjectId(id: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppException(
        'VALIDATION_INVALID_OBJECT_ID',
        HttpStatus.BAD_REQUEST,
        {
          field: 'id',
          value: id,
        },
      );
    }
    return new Types.ObjectId(id);
  }
}
