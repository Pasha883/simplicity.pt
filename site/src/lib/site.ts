export const SITES = {
  school: {
    name: 'simplicity.pt',
    url: 'https://simplicity.pt',
    tagline: 'машинное обучение простым языком',
    description:
      'simplicity.pt — бесплатные курсы по машинному обучению простым языком и разборы олимпиадных задач по ИИ.',
  },
} as const;

export type SiteId = keyof typeof SITES;

export const LINKS = { channel: 'https://t.me/simplicity_pt' };

export function originsFor(url: URL): Record<SiteId, string> {
  const local = ['127.0.0.1', 'localhost', '[::1]', 'simplicity.localhost'].includes(url.hostname);
  return { school: local ? url.origin : SITES.school.url };
}
