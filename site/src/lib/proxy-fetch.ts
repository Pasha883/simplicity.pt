import { ProxyAgent, fetch as undiciFetch, type Dispatcher } from 'undici';
import { socksDispatcher } from 'fetch-socks';
import { env } from './env';

let cachedProxyUrl: string | undefined;
let cachedDispatcher: Dispatcher | undefined;

function getProxyDispatcher(): Dispatcher | undefined {
  const raw = env('OUTBOUND_PROXY_URL')?.trim();
  if (!raw) {
    cachedProxyUrl = undefined;
    cachedDispatcher = undefined;
    return undefined;
  }
  if (raw === cachedProxyUrl && cachedDispatcher) {
    return cachedDispatcher;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return undefined;
  }

  const proto = parsed.protocol.toLowerCase();
  let dispatcher: Dispatcher | undefined;
  if (proto === 'http:' || proto === 'https:') {
    dispatcher = new ProxyAgent(raw);
  } else if (proto === 'socks5:' || proto === 'socks5h:' || proto === 'socks4:' || proto === 'socks:') {
    const type = proto === 'socks4:' ? 4 : 5;
    dispatcher = socksDispatcher({
      type,
      host: parsed.hostname.replace(/^\[|\]$/g, ''),
      port: Number(parsed.port) || 1080,
      ...(parsed.username ? { userId: decodeURIComponent(parsed.username) } : {}),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    });
  }

  cachedProxyUrl = raw;
  cachedDispatcher = dispatcher;
  return dispatcher;
}

/** Выполняет HTTP-запрос через OUTBOUND_PROXY_URL (HTTP CONNECT или SOCKS5), если он задан в .env. */
export async function proxyFetch(input: string | URL, init?: RequestInit): Promise<Response> {
  const dispatcher = getProxyDispatcher();
  if (!dispatcher) {
    return fetch(input, init);
  }
  const res = await undiciFetch(
    input as Parameters<typeof undiciFetch>[0],
    {
      ...(init as Record<string, unknown> | undefined),
      dispatcher,
    } as Parameters<typeof undiciFetch>[1],
  );
  return res as unknown as Response;
}
