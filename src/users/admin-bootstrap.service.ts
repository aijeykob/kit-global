import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { UsersService } from './users.service';

@Injectable()
export class AdminBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Ensures one bootstrap admin account exists in the system.
   *
   * Soft mode behavior:
   * - if admin does not exist -> create admin user
   * - if admin exists -> keep account and only normalize core flags
   *
   * Password is intentionally random during bootstrap. Admin should use
   * regular reset-password flow on first access.
   */
  async onModuleInit(): Promise<void> {
    const adminEmail =
      this.configService.get<string>('app.adminEmail')?.trim().toLowerCase() ||
      '';

    if (!adminEmail) {
      this.logger.warn(
        'ADMIN_EMAIL is not configured. Admin bootstrap skipped.',
      );
      return;
    }

    const existing = await this.usersService.findByEmail(adminEmail);

    if (!existing) {
      const randomPassword = randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 12);

      const created = await this.usersService.createUser({
        email: adminEmail,
        passwordHash,
        role: 'admin',
      });

      await this.usersService.setAdminFlags(created._id.toString());
      this.logger.log(`Bootstrap admin created: ${adminEmail}`);
      return;
    }

    await this.usersService.setAdminFlags(existing._id.toString());
    this.logger.log(`Bootstrap admin is ready: ${adminEmail}`);
  }
}
