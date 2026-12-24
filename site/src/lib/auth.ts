// Вход в админку: один пользователь, пароль хранится только в виде scrypt-хэша (ADMIN_PASSWORD_HASH),
// сессия = подписанная HMAC cookie с датой истечения. Никакой базы данных не нужно.
import crypto from 'node:crypto';
import { env, reloadEnv, sessionSecret } from './env';

export const SESSION_COOKIE = 'admin_session';
const SESSION_DAYS = 30;

export function adminConfigured(): boolean {
  reloadEnv();
  return Boolean(env('ADMIN_PASSWORD_HASH'));
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export function verifyPassword(password: string): boolean {
  reloadEnv();
  const stored = env('ADMIN_PASSWORD_HASH');
  if (!stored) return false;
  const [algo, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64url');
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64url'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

const sign = (data: string) => crypto.createHmac('sha256', sessionSecret()).update(data).digest('base64url');

export function createSession(): { value: string; maxAge: number } {
  const maxAge = SESSION_DAYS * 24 * 3600;
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + maxAge * 1000 })).toString('base64url');
  return { value: `${payload}.${sign(payload)}`, maxAge };
}

export function verifySession(value: string | undefined): boolean {
  if (!value) return false;
  const [payload, sig] = value.split('.');
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now();
  } catch {
    return false;
  }
}

// Защита от перебора: не больше 5 неудачных попыток за 15 минут с одного IP.
const attempts = new Map<string, { count: number; until: number }>();
export function loginBlocked(ip: string): boolean {
  const a = attempts.get(ip);
  return Boolean(a && a.count >= 5 && a.until > Date.now());
}
export function loginFailed(ip: string) {
  const a = attempts.get(ip);
  if (!a || a.until < Date.now()) attempts.set(ip, { count: 1, until: Date.now() + 15 * 60_000 });
  else a.count++;
}
export function loginSucceeded(ip: string) {
  attempts.delete(ip);
}
