import crypto from 'node:crypto';
import { getEnv } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';

function getKey(): Buffer {
  const env = getEnv();
  return Buffer.from(env.FIELD_ENCRYPTION_KEY, 'hex');
}

export function encrypt(text: string): { ciphertext: string; iv: string; tag: string } {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return {
    ciphertext: encrypted,
    iv: iv.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
  };
}

export function decrypt(encrypted: { ciphertext: string; iv: string; tag: string }): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(encrypted.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(encrypted.tag, 'hex'));
  let decrypted = decipher.update(encrypted.ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Short hash for exact-match lookups (e.g., finding an owner by NID without decrypting everything)
export function hashForLookup(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}