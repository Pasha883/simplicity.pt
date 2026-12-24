import type { APIRoute } from 'astro';
import fs from 'node:fs';
import sharp from 'sharp';
import { proxyFetch } from '../../../lib/proxy-fetch';
import { avatarFilePath, avatarsDir, getUserById, telegramAvatarCachePath } from '../../../lib/user-auth';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const REFRESH_TTL_MS = 24 * 60 * 60 * 1000;
const FAIL_PERM_TTL_MS = 10 * 60 * 1000;
const FAIL_TEMP_TTL_MS = 15 * 1000;
const FETCH_TIMEOUT_MS = 15_000;
const MAX_CONCURRENT_FETCHES = 4;
const ALLOWED_TG_HOSTS = new Set(['t.me', 'telegram.org']);

interface FailEntry {
  until: number;
  permanent: boolean;
}

const inFlight = new Map<string, Promise<{ buf: Buffer | null; permanent?: boolean }>>();
const failCache = new Map<string, FailEntry>();
let activeFetches = 0;
const fetchQueue: Array<() => void> = [];

function withFetchSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activeFetches < MAX_CONCURRENT_FETCHES) {
    activeFetches++;
    return fn().finally(releaseFetchSlot);
  }
  return new Promise<T>((resolve, reject) => {
    fetchQueue.push(() => {
      activeFetches++;
      fn().then(resolve, reject).finally(releaseFetchSlot);
    });
  });
}

function releaseFetchSlot(): void {
  activeFetches = Math.max(0, activeFetches - 1);
  const next = fetchQueue.shift();
  if (next) next();
}

function isAllowedTelegramAvatarUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase();
  if (ALLOWED_TG_HOSTS.has(host)) return true;
  return (
    host.endsWith('.t.me') ||
    host.endsWith('.telesco.pe') ||
    host.endsWith('.telegram-cdn.org') ||
    host.endsWith('.cdn-telegram.org')
  );
}

function getFailCache(userId: string): FailEntry | null {
  const entry = failCache.get(userId);
  if (!entry) return null;
  if (Date.now() < entry.until) return entry;
  failCache.delete(userId);
  return null;
}

function markFail(userId: string, permanent: boolean): void {
  if (failCache.size > 1000) failCache.clear();
  failCache.set(userId, {
    until: Date.now() + (permanent ? FAIL_PERM_TTL_MS : FAIL_TEMP_TTL_MS),
    permanent,
  });
}

function webpResponse(buf: Buffer, cacheControl: string): Response {
  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function notFoundResponse(cacheControl = 'no-store'): Response {
  return new Response('Not found', {
    status: 404,
    headers: { 'Cache-Control': cacheControl },
  });
}

function fetchAndCacheTelegramAvatar(
  userId: string,
  photoUrl: string,
): Promise<{ buf: Buffer | null; permanent?: boolean }> {
  const existing = inFlight.get(userId);
  if (existing) return existing;

  const task = withFetchSlot(async (): Promise<{ buf: Buffer | null; permanent?: boolean }> => {
    try {
      const res = await proxyFetch(photoUrl, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        redirect: 'follow',
      });
      if (!res.ok) {
        const perm = res.status === 404 || res.status === 410;
        markFail(userId, perm);
        console.warn(`[avatar] upstream HTTP ${res.status} for ${userId}`);
        return { buf: null, permanent: perm };
      }

      const contentLen = Number(res.headers.get('content-length') || 0);
      if (contentLen > MAX_AVATAR_BYTES) {
        markFail(userId, true);
        return { buf: null, permanent: true };
      }

      const input = Buffer.from(await res.arrayBuffer());
      if (input.length === 0 || input.length > MAX_AVATAR_BYTES) {
        markFail(userId, false);
        return { buf: null, permanent: false };
      }

      const webpBuf = await sharp(input, { limitInputPixels: 25_000_000 })
        .rotate()
        .resize(160, 160, { fit: 'cover', position: 'centre' })
        .webp({ quality: 86 })
        .toBuffer();

      const target = telegramAvatarCachePath(userId);
      fs.mkdirSync(avatarsDir(), { recursive: true });
      const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, webpBuf);
      fs.renameSync(tmp, target);

      failCache.delete(userId);
      return { buf: webpBuf };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[avatar] fetch error for ${userId}: ${msg}`);
      markFail(userId, false);
      return { buf: null, permanent: false };
    } finally {
      inFlight.delete(userId);
    }
  });

  inFlight.set(userId, task);
  return task;
}

export const GET: APIRoute = async ({ params }) => {
  const rawId = String(params.id ?? '').trim();
  if (!/^u_[a-f0-9]{12,32}$/.test(rawId)) {
    return new Response('Bad avatar id', { status: 400 });
  }

  const customFile = avatarFilePath(rawId);
  if (fs.existsSync(customFile)) {
    try {
      const buf = fs.readFileSync(customFile);
      return webpResponse(buf, 'public, max-age=31536000, immutable');
    } catch {
      return new Response('Read error', { status: 500 });
    }
  }

  const user = getUserById(rawId);
  const photoUrl = user?.telegram?.photoUrl;
  if (!photoUrl || !isAllowedTelegramAvatarUrl(photoUrl)) {
    return notFoundResponse();
  }

  const tgFile = telegramAvatarCachePath(rawId);
  try {
    if (fs.existsSync(tgFile)) {
      const stat = fs.statSync(tgFile);
      const buf = fs.readFileSync(tgFile);
      if (Date.now() - stat.mtimeMs > REFRESH_TTL_MS && !getFailCache(rawId)) {
        void fetchAndCacheTelegramAvatar(rawId, photoUrl);
      }
      return webpResponse(buf, 'public, max-age=86400, stale-while-revalidate=604800');
    }
  } catch {}

  const failed = getFailCache(rawId);
  if (failed) {
    return notFoundResponse(failed.permanent ? 'public, max-age=600' : 'no-store');
  }

  const result = await fetchAndCacheTelegramAvatar(rawId, photoUrl);
  if (!result.buf) {
    return notFoundResponse(result.permanent ? 'public, max-age=600' : 'no-store');
  }
  return webpResponse(result.buf, 'public, max-age=86400, stale-while-revalidate=604800');
};
