import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://simplicity.pt',
  output: 'server',
  // 60 МБ хватает на видео до 50 МБ; больше никому присылать не нужно
  adapter: node({ mode: 'standalone', bodySizeLimit: 60 * 1024 * 1024 }),
  server: { host: '127.0.0.1', port: 4321 },
  security: {
    allowedDomains: [
      { hostname: 'simplicity.pt', protocol: 'https' },
      { hostname: 'www.simplicity.pt', protocol: 'https' },
      { hostname: '127.0.0.1', protocol: 'http' },
      { hostname: 'localhost', protocol: 'http' },
      { hostname: 'simplicity.localhost', protocol: 'http' },
    ],
  },
  vite: {
    server: { cors: false },
    ssr: { external: ['sharp', 'satori', 'undici', 'fetch-socks'] },
  },
});
