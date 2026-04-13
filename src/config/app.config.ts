import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'https://kit-global.agency',
  adminEmail: process.env.ADMIN_EMAIL || 'kitglobaladmin@gmail.com',
  defaultLanguage: process.env.DEFAULT_LANGUAGE || 'en',
  runMigrations: (process.env.RUN_MIGRATIONS || 'true') === 'true',
}));
