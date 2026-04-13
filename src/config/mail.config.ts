import { registerAs } from '@nestjs/config';

export default registerAs('mail', () => ({
  host: process.env.MAIL_HOST || '',
  port: parseInt(process.env.MAIL_PORT || '587', 10),
  secure: (process.env.MAIL_SECURE || 'false') === 'true',
  user: process.env.MAIL_USER || '',
  pass: process.env.MAIL_PASSWORD || '',
  from: process.env.MAIL_FROM || 'KIT GLOBAL',
}));
