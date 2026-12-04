import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'crypto';

const PREFIX = 'enc:v1:';

function encryptionKey(): Buffer {
  const encoded = process.env.DATA_ENCRYPTION_KEY;
  const key = encoded ? Buffer.from(encoded, 'base64') : Buffer.alloc(0);

  if (key.length !== 32) {
    throw new Error('DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key');
  }

  return key;
}

export function encryptSensitiveField(value?: string): string | undefined {
  if (value === undefined || value === null || value === '') return value;
  if (value.startsWith(PREFIX)) return value;

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);

  return `${PREFIX}${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${ciphertext.toString('base64')}`;
}

export function decryptSensitiveField(value?: string): string | undefined {
  if (value === undefined || value === null || !value.startsWith(PREFIX)) return value;

  const [ivText, tagText, ciphertextText] = value.slice(PREFIX.length).split(':');
  if (!ivText || !tagText || !ciphertextText) {
    throw new Error('Encrypted field has an invalid format');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    encryptionKey(),
    Buffer.from(ivText, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(tagText, 'base64'));

  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

export function hashDocument(value?: string): string | undefined {
  if (!value) return undefined;
  const normalized = value.replace(/\D/g, '');
  if (!normalized) return undefined;
  const indexKey = createHmac('sha256', encryptionKey())
    .update('pi2026/document-index/v1')
    .digest();
  return createHmac('sha256', indexKey).update(normalized).digest('hex');
}
