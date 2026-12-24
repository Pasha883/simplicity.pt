import { env } from './env';

/**
 * IP посетителя. На сервере сайт стоит за Caddy/nginx, и настоящий IP приходит в X-Forwarded-For.
 * Доверяем этому заголовку, только если включено TRUST_PROXY=1 (иначе его может подделать кто угодно).
 */
export function clientIp(request: Request, clientAddress: string | undefined): string {
  if (env('TRUST_PROXY') === '1') {
    const xff = request.headers.get('x-forwarded-for');
    if (xff) return xff.split(',')[0].trim();
  }
  return clientAddress ?? 'unknown';
}

/** Запрос пришёл с нашего же сайта (защита публичных POST от чужих страниц). */
export function sameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('origin');
  try {
    return Boolean(origin) && new URL(origin!).host === url.host;
  } catch {
    return false;
  }
}
