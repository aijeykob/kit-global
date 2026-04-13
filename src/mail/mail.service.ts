import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  private createTransporter(): nodemailer.Transporter {
    const host = this.configService.get<string>('mail.host');
    const port = this.configService.get<number>('mail.port');
    const secure = this.configService.get<boolean>('mail.secure');
    const user = this.configService.get<string>('mail.user');
    const pass = this.configService.get<string>('mail.pass');

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  /**
   * Sends email verification message to newly registered users.
   */
  async sendVerificationEmail(
    email: string,
    verificationLink: string,
  ): Promise<void> {
    await this.sendMail({
      to: email,
      subject: 'KIT GLOBAL - Verify your email',
      html: `
        <p>Welcome to KIT GLOBAL!</p>
        <p>Please verify your email by following this link:</p>
        <p><a href="${verificationLink}">${verificationLink}</a></p>
        <p>This link expires in 24 hours.</p>
      `,
    });
  }

  /**
   * Sends reset password link to users who requested password recovery.
   */
  async sendResetPasswordEmail(
    email: string,
    resetLink: string,
  ): Promise<void> {
    await this.sendMail({
      to: email,
      subject: 'KIT GLOBAL - Reset your password',
      html: `
        <p>We received a request to reset your password.</p>
        <p>Use this link to continue:</p>
        <p><a href="${resetLink}">${resetLink}</a></p>
        <p>This link expires in 24 hours.</p>
      `,
    });
  }

  private async sendMail(payload: {
    to: string;
    subject: string;
    html: string;
  }): Promise<void> {
    const from = this.configService.get<string>('mail.from') || 'KIT GLOBAL';

    const transporter = this.createTransporter();
    try {
      await transporter.sendMail({
        from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      });
    } catch (error) {
      this.logger.error(`Mail send error: ${(error as Error).message}`);
      throw error;
    }
  }
}
