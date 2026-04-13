import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET || 'access_secret',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh_secret',
  verifySecret: process.env.JWT_VERIFY_SECRET || 'verify_secret',
  resetSecret: process.env.JWT_RESET_SECRET || 'reset_secret',

  /**
   * Access token lifetime (short-lived):
   * Used for protected API calls after login.
   */
  accessTtl: process.env.JWT_ACCESS_TTL || '15m',

  /**
   * Refresh token lifetime (long-lived):
   * Used to rotate tokens without forcing a new login each time.
   */
  refreshTtl: process.env.JWT_REFRESH_TTL || '30d',

  /**
   * Email verification token lifetime:
   * User must verify email within this duration.
   */
  verifyTtl: process.env.EMAIL_VERIFY_TOKEN_TTL || '24h',

  /**
   * Password reset token lifetime:
   * Token can be used only for a limited amount of time.
   */
  resetTtl: process.env.RESET_PASSWORD_TOKEN_TTL || '24h',
}));
