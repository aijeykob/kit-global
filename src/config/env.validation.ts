export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const requiredKeys = [
    'MONGO_URI',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_VERIFY_SECRET',
    'JWT_RESET_SECRET',
    'ADMIN_EMAIL',
    'THROTTLE_TTL',
    'THROTTLE_LIMIT',
  ];

  const missing = requiredKeys.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }

  const throttleTtl = Number(config.THROTTLE_TTL);
  const throttleLimit = Number(config.THROTTLE_LIMIT);

  if (!Number.isFinite(throttleTtl) || throttleTtl < 1) {
    throw new Error('THROTTLE_TTL must be a positive number');
  }

  if (!Number.isFinite(throttleLimit) || throttleLimit < 1) {
    throw new Error('THROTTLE_LIMIT must be a positive number');
  }

  return config;
}
