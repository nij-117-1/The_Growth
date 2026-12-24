// src/features/auth/lib/captcha.ts
/**
 * Server-side CAPTCHA generation and verification.
 * Uses HMAC-SHA256 stored in an HTTP-only cookie for one-time validation.
 */

import { cookies } from 'next/headers';
import crypto from 'crypto';

const COOKIE_NAME = 'captcha_code';
const CODE_LENGTH = 6;
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EXPIRY_SECONDS = 120;

// Without a configured secret, a random per-process one is safer than a public default.
const fallbackSecret = crypto.randomBytes(32).toString('hex');

function getSecret(): string {
  return process.env.JWT_SECRET || fallbackSecret;
}

// Answers already tried, so a saved cookie cannot be replayed. Entries expire with the code.
const used = new Map<string, number>();

function generateCode(): string {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARSET[bytes[i] % CHARSET.length];
  }
  return code;
}

function hashValue(value: string): string {
  return crypto.createHmac('sha256', getSecret()).update(value).digest('hex');
}

export async function createCaptcha(): Promise<string> {
  const code = generateCode();
  const cookieStore = await cookies();
  const expiresAt = Date.now() + EXPIRY_SECONDS * 1000;
  const nonce = crypto.randomBytes(8).toString('hex');
  cookieStore.set(COOKIE_NAME, `${nonce}.${expiresAt}.${hashValue(`${nonce}.${expiresAt}.${code}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: EXPIRY_SECONDS,
    path: '/',
  });
  return code;
}

export async function verifyCaptcha(input: string): Promise<boolean> {
  if (!input) return false;
  const cookieStore = await cookies();
  const stored = cookieStore.get(COOKIE_NAME)?.value;
  if (!stored) return false;
  cookieStore.delete(COOKIE_NAME);
  const [nonce, expiresAt, hash] = stored.split('.');
  const now = Date.now();
  for (const [key, expiry] of used) if (expiry <= now) used.delete(key);
  if (!hash || !(Number(expiresAt) > now) || used.has(nonce)) return false;
  used.set(nonce, Number(expiresAt));
  return hashValue(`${nonce}.${expiresAt}.${input.trim().toUpperCase()}`) === hash;
}
