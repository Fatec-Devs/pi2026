import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 3333,
  mongoUri: process.env.MONGO_URI || '',
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  },
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,
  dataEncryptionKey: process.env.DATA_ENCRYPTION_KEY || '',
  bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL || '',
  bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD || '',
};

export function validateEnvironment(): void {
  if (!env.mongoUri) throw new Error('MONGO_URI is required');
  if (env.jwt.secret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters');
  }
  if (Buffer.from(env.dataEncryptionKey, 'base64').length !== 32) {
    throw new Error('DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key');
  }
  if (env.bootstrapAdminEmail && env.bootstrapAdminPassword.length < 12) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must contain at least 12 characters');
  }
}
