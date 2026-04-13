/**
 * JWT access token TTL:
 * - short-lived token used to access protected endpoints.
 * - intentionally short to reduce risk if token is leaked.
 */
export const JWT_ACCESS_TTL_DOC = '15m';

/**
 * JWT refresh token TTL:
 * - long-lived token used to rotate and issue a new access token.
 * - stored as hash in DB, invalidated on logout/reset password.
 */
export const JWT_REFRESH_TTL_DOC = '30d';

/**
 * Email verification token TTL:
 * - user must verify email within this period.
 */
export const EMAIL_VERIFY_TOKEN_TTL_DOC = '24h';

/**
 * Reset password token TTL:
 * - token lifetime for password reset flow.
 */
export const RESET_PASSWORD_TOKEN_TTL_DOC = '24h';
