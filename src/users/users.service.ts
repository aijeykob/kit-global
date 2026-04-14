import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppException } from '../common/exceptions/app.exception';
import {
  UserSession,
  UserSessionDocument,
} from '../auth/schemas/user-session.schema';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(UserSession.name)
    private readonly userSessionModel: Model<UserSessionDocument>,
  ) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return this.userModel.findById(id).exec();
  }

  async createUser(payload: {
    email: string;
    passwordHash: string;
    role: string;
  }): Promise<UserDocument> {
    const created = new this.userModel({
      email: payload.email.toLowerCase(),
      passwordHash: payload.passwordHash,
      role: payload.role,
      passwordVersion: 1,
      emailVerified: false,
      isDeleted: false,
    });
    return created.save();
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      { $set: { emailVerified: true, emailVerifiedAt: new Date() } },
    );
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.userModel.updateOne({ _id: userId }, { $set: { passwordHash } });
  }

  /**
   * Updates user password and increments passwordVersion atomically.
   *
   * Why increment:
   * - any reset token signed with the previous passwordVersion becomes invalid
   * - prevents reset-token replay until token TTL expiration
   */
  async updatePasswordAndBumpVersion(
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      {
        $set: { passwordHash },
        $inc: { passwordVersion: 1 },
      },
    );
  }

  async setAdminFlags(userId: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      {
        $set: {
          role: 'admin',
          emailVerified: true,
          isDeleted: false,
          deletedAt: null,
          emailVerifiedAt: new Date(),
        },
      },
    );
  }

  async softDeleteByAdmin(userId: string): Promise<{ key: string }> {
    const userObjectId = this.toObjectId(userId);

    const user = await this.userModel.findById(userObjectId).lean().exec();
    if (!user) {
      throw new AppException('AUTH_USER_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    if (user.role === 'admin') {
      throw new AppException('COMMON_FORBIDDEN', HttpStatus.FORBIDDEN);
    }

    if (user.isDeleted) {
      return { key: 'AUTH_USER_DELETED' };
    }

    await Promise.all([
      this.userModel
        .updateOne(
          { _id: userObjectId, isDeleted: false },
          { $set: { isDeleted: true, deletedAt: new Date() } },
        )
        .exec(),
      this.userSessionModel.deleteOne({ userId: userObjectId }).exec(),
    ]);

    return { key: 'AUTH_USER_DELETED' };
  }

  async restoreByAdmin(userId: string): Promise<{ key: string }> {
    const userObjectId = this.toObjectId(userId);

    const updated = await this.userModel
      .updateOne(
        { _id: userObjectId, isDeleted: true },
        { $set: { isDeleted: false, deletedAt: null } },
      )
      .exec();

    if (updated.matchedCount === 0) {
      const exists = await this.userModel.exists({ _id: userObjectId });
      if (!exists) {
        throw new AppException('AUTH_USER_NOT_FOUND', HttpStatus.NOT_FOUND);
      }
      return { key: 'AUTH_USER_RESTORED' };
    }

    return { key: 'AUTH_USER_RESTORED' };
  }

  private toObjectId(id: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppException('VALIDATION_INVALID_OBJECT_ID', HttpStatus.BAD_REQUEST, {
        field: 'id',
        value: id,
      });
    }
    return new Types.ObjectId(id);
  }
}
