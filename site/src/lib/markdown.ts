// Markdown -> HTML. Понимает Obsidian-картинки ![[file.png|300]], формулы ($ и $$),
// таблицы, зачёркивание и подсветку кода.
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import remarkRehype from 'remark-rehype';
import katex from 'katex';
import rehypeSlug from 'rehype-slug';
import rehypeShiki from '@shikijs/rehype';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import { parseBlockConfig, compileSafeExpr, parseWidgetBlock } from './widgets';
import { parseDiagramBlock, renderDiagramHtml } from './diagrams';

export interface TocItem {
  depth: number;
  id: string;
  text: string;
}

export const mediaUrl = (name: string) => `/media/${encodeURIComponent(name)}`;

// ![[name.png]] / ![[name.png|300]] -> обычная картинка
function remarkObsidianEmbeds() {
  const re = /!\[\[([^\]|]+?)(?:\|(\d+)(?:x\d+)?)?\]\]/g;
  return (tree: any) => {
    visit(tree, 'text', (node: any, index, parent: any) => {
      if (!parent || index === undefined || !node.value.includes('![[')) return;
      const parts: any[] = [];
      let last = 0;
      for (const m of node.value.matchAll(re)) {
        if (m.index! > last) parts.push({ type: 'text', value: node.value.slice(last, m.index) });
        const name = m[1].trim();
        parts.push({
          type: 'image',
          url: mediaUrl(name),
          alt: '',
          data: m[2] ? { hProperties: { style: `max-width:${m[2]}px` } } : undefined,
        });
        last = m.index! + m[0].length;
      }
      if (!parts.length) return;
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });
      parent.children.splice(index, 1, ...parts);
      return [SKIP, index + parts.length];
    });
  };
}

// Картинка + подпись курсивом -> <figure>. В уроках подпись идёт либо следующей строкой
// того же абзаца, либо отдельным абзацем: поддерживаем оба варианта.
function remarkFigures() {
  const blank = (c: any) => c.type === 'break' || (c.type === 'text' && !c.value.trim());
  const solid = (n: any) => (n?.type === 'paragraph' ? n.children.filter((c: any) => !blank(c)) : []);
  const isEm = (c: any) => c?.type === 'emphasis';
  return (tree: any) => {
    const out: any[] = [];
    const kids = tree.children;
    for (let i = 0; i < kids.length; i++) {
      const parts = solid(kids[i]);
      const img = parts[0];
      if (img?.type !== 'image' || parts.length > 2 || (parts.length === 2 && !isEm(parts[1]))) {
        out.push(kids[i]);
        continue;
      }
      let caption = parts[1];
      if (!caption) {
        const next = solid(kids[i + 1]);
        if (next.length === 1 && isEm(next[0])) {
          caption = next[0];
          i++;
        }
      }
      const fig: any = { type: 'figure', data: { hName: 'figure' }, children: [img] };
      if (caption) fig.children.push({ type: 'figcaption', data: { hName: 'figcaption' }, children: caption.children });
      out.push(fig);
    }
    tree.children = out;
  };
}

const WIDGET_LANGS = new Set(['interactive', 'widget', 'sandbox']);
const DIAGRAM_LANGS = new Set(['diagram', 'figure']);

// ```diagram / ```figure -> контейнер с сырым конфигом до remarkRehype и Shiki
function remarkMathDiagrams() {
  return (tree: any) => {
    visit(tree, 'code', (node: any, index, parent: any) => {
      if (!parent || index === undefined) return;
      const lang = String(node.lang ?? '').trim().toLowerCase();
      if (!DIAGRAM_LANGS.has(lang)) return;

      parent.children[index] = {
        type: 'mathDiagram',
        data: {
          hName: 'div',
          hProperties: { 'data-sp-diagram': String(node.value ?? '') },
        },
        children: [],
      };
      return SKIP;
    });
  };
}

// ```interactive / ```widget / ```sandbox -> ретро-окно .sp-widget до remarkRehype и Shiki
function remarkInteractiveWidgets() {
  return (tree: any) => {
    visit(tree, 'code', (node: any, index, parent: any) => {
      if (!parent || index === undefined) return;
      const lang = String(node.lang ?? '').trim().toLowerCase();
      if (!WIDGET_LANGS.has(lang)) return;

      const parsed = parseWidgetBlock(String(node.value ?? ''));
      const headNode = {
        type: 'widgetHead',
        data: { hName: 'span', hProperties: { className: ['sp-widget-head'] } },
        children: [
          {
            type: 'widgetTitle',
            data: { hName: 'span', hProperties: { className: ['sp-widget-title'] } },
            children: [
              {
                type: 'widgetExe',
                data: { hName: 'span', hProperties: { className: ['sp-widget-exe'] } },
                children: [{ type: 'text', value: parsed.ok ? parsed.exe : 'widget_error.exe' }],
              },
              {
                type: 'widgetTitleOpen',
                data: { hName: 'span', hProperties: { className: ['sp-widget-title-open'] } },
                children: [{ type: 'text', value: parsed.ok ? ` — ${parsed.title}` : '' }],
              },
            ],
          },
          {
            type: 'widgetMeta',
            data: { hName: 'span', hProperties: { className: ['sp-widget-meta'] } },
            children: [
              {
                type: 'widgetBadge',
                data: { hName: 'span', hProperties: { className: ['sp-widget-badge'] } },
                children: [{ type: 'text', value: parsed.ok ? parsed.badge : 'ошибка' }],
              },
              {
                type: 'widgetToggle',
                data: { hName: 'span', hProperties: { className: ['sp-widget-toggle'], ariaHidden: 'true' } },
                children: [],
              },
            ],
          },
        ],
      };

      const teaserNode = parsed.ok
        ? {
            type: 'widgetTeaser',
            data: { hName: 'span', hProperties: { className: ['sp-widget-teaser'] } },
            children: [
              {
                type: 'widgetTeaserCopy',
                data: { hName: 'span', hProperties: { className: ['sp-widget-teaser-copy'] } },
                children: [
                  {
                    type: 'widgetTeaserTitle',
                    data: { hName: 'span', hProperties: { className: ['sp-widget-teaser-title'] } },
                    children: [{ type: 'text', value: parsed.title }],
                  },
                  {
                    type: 'widgetTeaserDesc',
                    data: { hName: 'span', hProperties: { className: ['sp-widget-teaser-desc'] } },
                    children: [{ type: 'text', value: parsed.summary }],
                  },
                ],
              },
              {
                type: 'widgetCta',
                data: { hName: 'span', hProperties: { className: ['sp-widget-cta'], ariaHidden: 'true' } },
                children: [{ type: 'text', value: '▸ Развернуть' }],
              },
            ],
          }
        : null;

      const summaryChildren = teaserNode ? [headNode, teaserNode] : [headNode];

      const bodyNode = parsed.ok
        ? {
            type: 'widgetLoading',
            data: { hName: 'div', hProperties: { className: ['sp-widget-loading'] } },
            children: [{ type: 'text', value: `Загружаю ${parsed.exe}…` }],
          }
        : {
            type: 'widgetError',
            data: { hName: 'div', hProperties: { className: ['sp-widget-error'] } },
            children: [{ type: 'text', value: parsed.error }],
          };

      parent.children[index] = {
        type: 'interactiveWidget',
        data: {
          hName: 'details',
          hProperties: {
            className: ['sp-widget'],
            ...(parsed.ok ? (parsed.open ? { open: true } : {}) : { open: true }),
            'data-widget': parsed.ok ? parsed.type : 'error',
            'data-title': parsed.ok ? parsed.title : 'Ошибка виджета',
            'data-config': JSON.stringify(parsed.ok ? parsed.config : {}),
          },
        },
        children: [
          {
            type: 'widgetBar',
            data: { hName: 'summary', hProperties: { className: ['sp-widget-bar'] } },
            children: summaryChildren,
          },
          {
            type: 'widgetBody',
            data: { hName: 'div', hProperties: { className: ['sp-widget-body'] } },
            children: [bodyNode],
          },
        ],
      };
      return SKIP;
    });
  };
}

// Заголовок урока может содержать ~~зачёркивание~~, *курсив* и `код`.
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function inlineTitle(t: string): string {
  return esc(t)
    .replace(/~~(.+?)~~/g, '<del>$1</del>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+?)\*/g, '$1<em>$2</em>');
}
/** Строка бегущей строки: как заголовок + ссылки [текст](https://... или /путь). */
export function inlineRich(t: string): string {
  return inlineTitle(t).replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]*)\)/g, (_m, text, url) => {
    const ext = url.startsWith('http');
    return `<a href="${url}"${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  });
}

export const plainTitle = (t: string) => t.replace(/~~(.+?)~~\s*/g, '').replace(/[*`]/g, '');

// Ленивая загрузка картинок, адаптивные размеры, внешние ссылки в новой вкладке,
// таблицы в прокручиваемой обёртке, блоки кода в "окне" с подписью языка.
function rehypeEnhance() {
  return (tree: any) => {
    visit(tree, 'element', (node: any, index, parent: any) => {
      const p = node.properties ?? (node.properties = {});
      if (node.tagName === 'img' && /\.(mp4|webm)$/i.test(String(p.src ?? ''))) {
        // Видео (например, анимации из Manim) ведут себя как GIF: без звука, по кругу,
        // играют только пока видны на экране (это делает скрипт страницы урока).
        node.tagName = 'video';
        const label = p.alt;
        node.properties = {
          src: p.src,
          muted: true,
          loop: true,
          playsInline: true,
          preload: 'metadata',
          className: ['anim'],
          ...(p.style ? { style: p.style } : {}),
          ...(label ? { ariaLabel: label } : {}),
        };
        return;
      }
      if (node.tagName === 'img') {
        p.loading = 'lazy';
        p.decoding = 'async';
        const src = String(p.src ?? '');
        // GIF отдаётся как есть (анимация), уменьшенных копий у него нет — один адрес
        if (src.startsWith('/media/') && !/\.gif$/i.test(src)) {
          p.src = `${src}?w=960`;
          p.srcSet = `${src}?w=720 720w, ${src}?w=960 960w, ${src}?w=1440 1440w`;
          p.sizes = '(max-width: 760px) 100vw, 720px';
        }
      }
      if (node.tagName === 'a' && /^https?:\/\//.test(String(p.href ?? ''))) {
        p.target = '_blank';
        p.rel = 'noopener noreferrer';
      }
      if (node.tagName === 'table' && parent && index !== undefined && parent.properties?.className?.[0] !== 'table-wrap') {
        parent.children[index] = {
          type: 'element',
          tagName: 'div',
          properties: { className: ['table-wrap'] },
          children: [node],
        };
        return SKIP;
      }
    });
  };
}

function rehypeCodeWindows() {
  return (tree: any) => {
    visit(tree, 'element', (node: any, index, parent: any) => {
      if (node.tagName !== 'pre' || !parent || index === undefined) return;
      if (parent.properties?.className?.includes('code-window')) return;
      const code = node.children?.find((c: any) => c.tagName === 'code');
      // shiki кладёт классы то в className (массив), то в class (строка)
      const classes = (n: any) => [n?.properties?.className ?? [], n?.properties?.class ?? ''].flat().join(' ').split(/\s+/);
      const lang = [...classes(code), ...classes(node)].find((c) => c.startsWith('language-'))?.slice(9) ?? 'code';
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code-window'] },
        children: [
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['code-bar'] },
            children: [
              { type: 'element', tagName: 'span', properties: {}, children: [{ type: 'text', value: String(lang) }] },
              {
                type: 'element',
                tagName: 'button',
                properties: { type: 'button', className: ['copy-btn'], 'aria-label': 'Скопировать код' },
                children: [{ type: 'text', value: 'копировать' }],
              },
            ],
          },
          node,
        ],
      };
      return SKIP;
    });
  };
}

function hastText(node: any): string {
  if (!node) return '';
  if (node.type === 'text') return String(node.value ?? '');
  if (node.tagName === 'br') return '\n';
  if (Array.isArray(node.children)) return node.children.map(hastText).join('');
  return '';
}

function getClasses(node: any): string[] {
  const raw = node?.properties?.className ?? node?.properties?.class ?? [];
  return Array.isArray(raw) ? raw.map(String) : String(raw).split(/\s+/).filter(Boolean);
}

const CODE_SPAN_RE = /(`+)(?:(?!\1).)+?\1/g;

function replaceOutsideCode(line: string, fn: (segment: string) => string): string {
  let out = '';
  let last = 0;
  for (const m of line.matchAll(CODE_SPAN_RE)) {
    const idx = m.index ?? 0;
    if (idx > last) out += fn(line.slice(last, idx));
    out += m[0];
    last = idx + m[0].length;
  }
  if (last < line.length) out += fn(line.slice(last));
  return out;
}

// Нормализуем пробелы вокруг $$ и стандартные LaTeX-делимитеры \(...\) / \[...\],
// не затрагивая блоки кода и инлайн-код, а также одиночные символы валюты вроде ($k).
function normalizeMathMarkdown(md: string): string {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;
  let inDisplayMath = false;
  let inBracketMath = false;

  for (const line of lines) {
    if (fence) {
      out.push(line);
      const closeRe = new RegExp(`^ {0,3}${fence.char}{${fence.len},}\\s*$`);
      if (closeRe.test(line)) fence = null;
      continue;
    }

    const openFence = !inDisplayMath && !inBracketMath ? line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/) : null;
    if (openFence && !(openFence[1][0] === '`' && openFence[2].includes('`'))) {
      fence = { char: openFence[1][0], len: openFence[1].length };
      out.push(line);
      continue;
    }

    if (inDisplayMath) {
      if (/^\s*\$\$\s*$/.test(line)) {
        out.push('$$');
        inDisplayMath = false;
      } else {
        out.push(line);
      }
      continue;
    }

    if (inBracketMath) {
      if (/^\s*\\\]\s*$/.test(line)) {
        out.push('$$');
        inBracketMath = false;
      } else {
        out.push(line);
      }
      continue;
    }

    if (/^\s*\$\$\s*$/.test(line)) {
      out.push('$$');
      inDisplayMath = true;
      continue;
    }

    const singleDollarBlock = line.match(/^\s*\$\$([^\n]+?)\$\$\s*$/);
    if (singleDollarBlock && !singleDollarBlock[1].includes('$$') && singleDollarBlock[1].trim()) {
      out.push('$$', singleDollarBlock[1].trim(), '$$');
      continue;
    }

    if (/^\s*\\\[\s*$/.test(line)) {
      out.push('$$');
      inBracketMath = true;
      continue;
    }

    const singleBracketBlock = line.match(/^\s*\\\[([^\n]+?)\\\]\s*$/);
    if (singleBracketBlock && !singleBracketBlock[1].includes('\\]') && singleBracketBlock[1].trim()) {
      out.push('$$', singleBracketBlock[1].trim(), '$$');
      continue;
    }

    const normalizedLine = replaceOutsideCode(line, (seg) =>
      seg
        .replace(/(?<!\\)\\\[(.+?)(?<!\\)\\\]/g, (full, inner: string) => {
          const t = inner.trim();
          return t ? `\n$$\n${t}\n$$\n` : full;
        })
        .replace(/(?<!\\)\\\((.+?)(?<!\\)\\\)/g, (full, inner: string) => {
          const t = inner.trim();
          return t ? `$${t}$` : full;
        }),
    );
    out.push(normalizedLine);
  }

  return out.join('\n');
}

function renderKatexNode(tex: string, displayMode: boolean): any {
  try {
    const html = katex.renderToString(tex, {
      displayMode,
      strict: false,
      throwOnError: false,
    });
    return { type: 'raw', value: html, data: { mathText: tex } };
  } catch (err) {
    return {
      type: 'element',
      tagName: 'span',
      properties: {
        className: ['katex-error'],
        style: 'color:#cc0000',
        title: String(err),
      },
      children: [{ type: 'text', value: tex }],
    };
  }
}

// Используем тот же katex (0.19.x), чей CSS подключён в шаблонах страниц,
// чтобы HTML-классы (katex-base, katex-thinbox и др.) точно совпадали со стилями.
function rehypeKatex19() {
  return (tree: any) => {
    visit(tree, 'element', (node: any, index, parent: any) => {
      if (!parent || index === undefined) return;

      if (node.tagName === 'pre') {
        const kids = (node.children ?? []).filter(
          (c: any) => !(c.type === 'text' && !String(c.value ?? '').trim()),
        );
        const code = kids.length === 1 && kids[0]?.type === 'element' && kids[0].tagName === 'code' ? kids[0] : null;
        if (code) {
          const classes = getClasses(code);
          if (classes.includes('language-math') || classes.includes('math-display')) {
            parent.children[index] = renderKatexNode(hastText(code), true);
            return SKIP;
          }
        }
        return;
      }

      if (node.tagName === 'code') {
        const classes = getClasses(node);
        if (classes.includes('language-math') || classes.includes('math-inline') || classes.includes('math-display')) {
          parent.children[index] = renderKatexNode(hastText(node), classes.includes('math-display'));
          return SKIP;
        }
      }
    });
  };
}

function rehypeMathDiagrams() {
  return (tree: any) => {
    visit(tree, 'element', (node: any, index, parent: any) => {
      if (!parent || index === undefined || node.tagName !== 'div') return;
      const raw = node.properties?.dataSpDiagram ?? node.properties?.['data-sp-diagram'];
      if (typeof raw !== 'string') return;
      const parsed = parseDiagramBlock(raw, {
        parseConfig: parseBlockConfig,
        compileExpr: compileSafeExpr,
      });
      parent.children[index] = {
        type: 'raw',
        value: renderDiagramHtml(parsed, compileSafeExpr),
      };
      return SKIP;
    });
  };
}

function rehypeToc(toc: TocItem[]) {
  const textOf = (n: any): string =>
    n.type === 'text'
      ? n.value
      : n.type === 'raw' && typeof n.data?.mathText === 'string'
        ? n.data.mathText
        : (n.children ?? []).map(textOf).join('');
  return () => (tree: any) => {
    visit(tree, 'element', (node: any) => {
      if ((node.tagName === 'h2' || node.tagName === 'h3') && node.properties?.id) {
        toc.push({ depth: Number(node.tagName[1]), id: String(node.properties.id), text: textOf(node).trim() });
      }
    });
  };
}

export async function renderMarkdown(md: string): Promise<{ html: string; toc: TocItem[] }> {
  const toc: TocItem[] = [];
  const normalized = normalizeMathMarkdown(md);
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm, { singleTilde: false })
    .use(remarkMath)
    .use(remarkBreaks) // как в Obsidian: одиночный перенос строки = перенос
    .use(remarkObsidianEmbeds)
    .use(remarkFigures)
    .use(remarkInteractiveWidgets)
    .use(remarkMathDiagrams)
    .use(remarkRehype)
    .use(rehypeKatex19)
    .use(rehypeMathDiagrams)
    .use(rehypeSlug)
    .use(rehypeToc(toc))
    .use(rehypeShiki, {
      themes: { light: 'catppuccin-latte', dark: 'catppuccin-mocha', gruvbox: 'gruvbox-dark-medium' },
      defaultColor: false,
      addLanguageClass: true,
      colorReplacements: {
        'catppuccin-latte': {
          '#9ca0b0': '#5c6070',
          '#8c8fa1': '#5c6070',
          '#df8e1d': '#8f5600',
        },
        'catppuccin-mocha': {
          '#6c7086': '#9ea4bd',
          '#7f849c': '#a6adc8',
        },
        'gruvbox-dark-medium': {
          '#ebdbb2': '#e2d3b3',
          '#928374': '#b9aa91',
          '#458588': '#96bfb0',
          '#83a598': '#96bfb0',
          '#689d6a': '#9cbe91',
          '#fb4934': '#ee9181',
          '#cc241d': '#ee9181',
          '#b16286': '#df9eb0',
          '#d3869b': '#df9eb0',
          '#b8bb26': '#b9c57b',
          '#98971a': '#b9c57b',
          '#fabd2f': '#e2b65f',
          '#d65d0e': '#e9a162',
          '#fe8019': '#e9a162',
        },
      },
    })
    .use(rehypeCodeWindows)
    .use(rehypeEnhance)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(normalized);
  return { html: String(file), toc };
}
