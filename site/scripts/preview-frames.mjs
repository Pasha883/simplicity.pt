// node scripts/preview-frames.mjs — просмотр локально, в том числе секретных наград.
import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs';
import { pixelIcons } from '../src/lib/pixel-icons.ts';
import { iconSize } from '../src/lib/pixel-grid.ts';
import { AVATAR_FRAMES, PROFILE_BANNERS, PROFILE_TITLES } from '../src/lib/profile-cosmetics.ts';

const root = new URL('../', import.meta.url);
const file = path => new URL(path, root);
const inline = (path, type) => 'data:' + type + ';base64,' + read(file(path)).toString('base64');
const style = read(file('src/styles/global.css'), 'utf8') + read(file('src/styles/cosmetics.css'), 'utf8')
  .replace(/url\('\/(frames\/[\w-]+\.png)'\)/g, (_, path) => "url('" + inline('public/' + path, 'image/png') + "')");
for (const catalog of [AVATAR_FRAMES, PROFILE_TITLES]) {
  const ids = new Set();
  for (const { id } of catalog) {
    if (ids.has(id)) throw Error('Повтор идентификатора ' + id);
    ids.add(id);
  }
}
for (const { id, icon } of PROFILE_TITLES) {
  if (id === 'none') continue;
  if (!pixelIcons[icon]) throw Error('Нет пиксельной иконки для ' + id);
  if (!style.includes('.pt-' + id + ' {')) throw Error('Нет стиля титула ' + id);
}
for (const { id } of AVATAR_FRAMES) {
  if (id !== 'none' && !style.includes(`[data-frame='${id}']`)) throw Error('Нет стиля рамки ' + id);
}
const fonts = [];
for (const [family, name, weight] of [['Handjet','handjet',700],['Golos Text','golos-text',600]]) {
  for (const script of ['cyrillic','latin']) {
    const src = inline(`node_modules/@fontsource/${name}/files/${name}-${script}-${weight}-normal.woff2`, 'font/woff2');
    fonts.push(`@font-face{font-family:"${family}";src:url(${src});font-weight:${weight};unicode-range:${script==='latin'?'U+0000-00FF':'U+0400-04FF'}}`);
  }
}
const options = rows => rows.map(({id,name}) => `<option value="${id}">${name}</option>`).join('');
const cards = AVATAR_FRAMES.filter(f => f.id !== 'none').map(({id, name, hint}) => `
  <article class="pb-banner" data-banner="none" title="${hint}">
    <span class="af-wrap af-lg" data-frame="${id}">
      <span class="af-box"><span class="af-fb">П</span></span>
    </span>
    <strong>${name}</strong>
    <span class="pt-badge is-sm" hidden></span>
  </article>`).join('');
const titles = PROFILE_TITLES.filter(t => t.id !== 'none').map(({id, name, icon}) => `
  <button class="pt-badge pt-${id}" data-title="${id}" aria-pressed="false">
    <svg class="pt-sym" width="16" height="16" viewBox="0 0 ${iconSize} ${iconSize}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="${pixelIcons[icon]}" /></svg>
    <span>${name}</span>
  </button>`).join('');
const html = `<!doctype html>
<html lang="ru" data-theme="dark" data-scheme="dark">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Рамки профиля · simplicity.pt</title>
<style>
${fonts.join('')}
${style}
main { margin: 0 auto; padding: 22px 0; width:min(1020px,94%); }
header,.controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{margin-bottom:16px}
h1{font:700 34px/1.1 var(--font-pixel);margin:0 auto 0 0}
button,select{min-width:0;max-width:100%;font:600 14px var(--font-body);color:var(--fg);background:var(--panel);border:1px solid var(--line);border-radius:0;padding:8px 11px;cursor:pointer;min-height:40px}
button:hover,select:hover{border-color:var(--accent-ink)}
.controls{padding:10px;background:var(--panel-2);border:1px solid var(--line);margin:0 0 14px}
label{display:grid;flex:1;min-width:125px;font:600 12px var(--font-body);color:var(--muted);gap:5px}
section{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
#titles{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(224px,100%),1fr));padding:20px;background:var(--panel);justify-items:start}
#titles button{min-height:32px;text-align:left}
#titles button[aria-pressed=true]{outline:2px solid var(--accent-ink);outline-offset:3px}
h2{font:700 29px/1.1 var(--font-pixel);margin:24px 0 12px}
article{background-color:var(--panel);border:1px solid var(--line-subtle);display:flex;align-items:center;flex-direction:column;justify-content:center;padding:25px 6px 14px;gap:8px}
strong{text-align:center;font:600 14px/1.2 var(--font-body);margin-top:16px}
.af-box{background-color:var(--panel-2);background-position:0 0}
body[data-pic=sigma] .af-box{background-image:url(${inline('public/sigma/point.webp','image/webp')});background-size:300% 200%;image-rendering:pixelated;background-color:#fff8ee}
body[data-pic=photo] .af-box{background-image:url(${inline('public/bot-avatar.png','image/png')});background-size:cover;background-position:center}
body:not([data-pic=letter]) .af-fb{display:none}
body.still *,body.still ::before,body.still ::after{animation-play-state:paused!important}
@media(max-width:850px){section{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:530px){section{grid-template-columns:repeat(2,minmax(0,1fr))}h1{width:100%}strong{font-size:13px}}
</style>
<body data-pic="sigma">
<main>
<header><h1>Рамки профиля</h1><button id="mode">Светлая тема</button><button id="pause">Пауза</button></header>
<div class="controls">
<label>Аватар<select id="pic"><option value="sigma">Сигма-чан</option><option value="photo">Фото</option><option value="letter">Инициал</option></select></label>
<label>Размер<select id="size"><option value="lg">Профиль · 78</option><option value="md">Кабинет · 64</option><option value="sm">Друзья · 40</option><option value="xs">Меню · 22</option></select></label>
<label>Баннер<select id="banner">${options(PROFILE_BANNERS)}</select></label>
<label>Титул<select id="title">${options(PROFILE_TITLES)}</select></label>
</div>
<section>${cards}</section>
<h2>Титулы</h2>
<div id="titles">${titles}</div>
</main>
<script>
const el = id => document.getElementById(id);
const all = (s, fn) => document.querySelectorAll(s).forEach(fn);
el('size').onchange = e=>all('.af-wrap',a=>a.className='af-wrap af-'+e.target.value);
el('pic').onchange = e=>document.body.dataset.pic=e.target.value;
el('banner').onchange = e=>all('article',a=>a.dataset.banner=e.target.value);
const selectTitle = id=>{
  el('title').value=id;
  const source=document.querySelector('[data-title="'+id+'"]');
  all('[data-title]',b=>b.setAttribute('aria-pressed',String(b===source)));
  all('article .pt-badge',a=>{
    a.hidden=!source;
    a.className='pt-badge is-sm pt-'+id;
    a.replaceChildren(...Array.from(source?.children || [],node=>node.cloneNode(true)));
  });
};
el('title').onchange = e=>selectTitle(e.target.value);
all('[data-title]',b=>{
  b.onclick=()=>selectTitle(b.dataset.title===el('title').value?'none':b.dataset.title);
});
el('mode').onclick = ()=>{
  const root=document.documentElement.dataset;
  root.theme=root.scheme=root.scheme==='dark'?'light':'dark';
  el('mode').textContent=root.scheme==='dark'?'Светлая тема':'Тёмная тема';
};
el('pause').onclick = ()=>el('pause').textContent=document.body.classList.toggle('still')?'Продолжить':'Пауза';
if(matchMedia('(prefers-reduced-motion: reduce)').matches) el('pause').hidden=true;
</script></body></html>`;
mkdirSync(file('.cache/'), { recursive: true });
writeFileSync(file('.cache/frames.html'), html);
console.log('.cache/frames.html');
