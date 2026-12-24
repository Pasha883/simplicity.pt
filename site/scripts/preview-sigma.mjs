import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Локальный просмотр без сервера. В HTML встраиваем тот же рендерер и те же WebP, что на сайте.
const root = new URL('../', import.meta.url);
const out = new URL('.cache/sigma.html', root);
await mkdir(new URL('.cache/', root), { recursive: true });
const code = stripTypeScriptTypes(await readFile(new URL('src/scripts/sigma.ts', root), 'utf8'));
const labels = {
  point: 'Объяснение', secret: 'Секрет', grad: 'Поиск задач',
  bad: 'Грусть', good: 'Аплодисменты', great: 'Праздник',
};
const images = {};
const tiles = [];
const side = 96;
const colors = new Set();
for (const [row, pose] of Object.keys(labels).entries()) {
  const file = await readFile(new URL('public/sigma/' + pose + '.webp', root));
  images[pose] = 'data:image/webp;base64,' + file.toString('base64');
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== 3 * side || info.height !== 2 * side) throw Error(pose + ' — проверь размеры');
  const frames = [];
  for (let i = 0; i < 6; i++) {
    const input = Buffer.alloc(side * side * 4);
    for (let y = 0; y < side; y++) {
      const offset = ((y + Math.floor(i / 3) * side) * info.width + (i % 3) * side) * 4;
      data.copy(input, y * side * 4, offset, offset + side * 4);
    }
    for (let p = 0; p < input.length; p += 4) {
      if (!input[p + 3]) continue;
      if (input[p + 3] !== 255) throw Error(pose + ' — полупрозрачные пиксели');
      colors.add(input.readUInt32LE(p));
    }
    if (frames.some(frame => input.equals(frame))) throw Error(pose + ' — повтор ячейки ' + (i + 1));
    frames.push(input);
    tiles.push({ input, raw: { width: side, height: side, channels: 4 }, left: i * side, top: row * side });
  }
}
if (colors.size > 26) throw Error('Проверь общую палитру');
const contact = await sharp({ create: { width: 6 * side, height: Object.keys(labels).length * side, channels: 3, background: '#fff9ee' } })
  .composite(tiles).png().toBuffer();
await sharp(contact).resize(12 * side, null, { kernel: 'nearest' })
  .toFile(fileURLToPath(new URL('docs/sigma/keyframes.png', root)));

const html = `<!doctype html>
<html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Сигма-чан · Просмотр кадров</title>
<style>
*{box-sizing:border-box}
body{--paper:#fffaf0;--ink:#221731;--bg:#f4efe6;--accent:#b50758;margin:auto;padding:20px;max-width:980px;background:var(--bg);color:var(--ink);font:16px/1.35 system-ui,sans-serif}
body.dark{--paper:#211c32;--ink:#fff5ee;--bg:#131122;--accent:#ff75af}
h1{font-size:clamp(24px,5vw,36px);margin:0;letter-spacing:-.04em}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
nav{margin:18px 0;justify-content:start}
button,select{cursor:pointer;min-height:44px;background:var(--paper);border:2px solid;color:inherit;font:inherit;padding:5px 12px}
button:first-child,button[aria-pressed=true]{color:var(--paper);background:var(--accent);border-color:var(--ink);font-weight:bold}
button:hover,select:hover{box-shadow:2px 2px var(--ink)}
main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
article{border:2px solid;background:var(--paper);box-shadow:3px 3px var(--ink)}
canvas{width:100%;display:block;image-rendering:pixelated}
footer{padding:10px 12px;border-top:2px solid;font-weight:600}
small,b{color:var(--accent);font:600 14px monospace}
i{font-style:normal;color:var(--accent)}
@media(max-width:660px){main{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}body{padding:12px}footer{font-size:14px;padding:8px}button,select{padding:4px 9px}}
</style>
<header><h1><i>Σ</i> Сигма-чан</h1><small>96 × 96 px</small></header>
<nav aria-label="Воспроизведение">
<button id="play">Пауза</button>
<select aria-label="Скорость" id="speed"><option value="1">1 ×</option><option value=".5">0,5 ×</option><option value=".25">0,25 ×</option></select>
<button id="theme">Сменить фон</button>
<span>Кадр</span>
${Array.from({ length: 6 }, (_, i) => '<button data-cell="' + i + '" aria-pressed="false">' + (i + 1) + '</button>').join('')}
</nav>
<main>
${Object.entries(labels).map(([pose, label]) => '<article><canvas aria-label="' + label + '" width="96" height="96" id="' + pose + '"></canvas><footer>' + label + '<b></b></footer></article>').join('')}
</main>
<p>Кнопки 1–6 показывают рисунки без эффектов. Пробел ставит анимацию на паузу, стрелки переключают кадры.</p>
<script type="module">
${code}
const sprites = ${JSON.stringify(images)};
const $ = id => document.getElementById(id);
for (const [pose, src] of Object.entries(sprites)) {
  const image = new Image();
  image.src = src;
  await image.decode();
  sprites[pose] = image;
}
let elapsed = 0, last = 0, cell = null, handle = 0;
const play = $('play');
function paint(){
  for (const [pose, img] of Object.entries(sprites)) {
    const ctx=$(pose).getContext('2d');
    if(cell === null) draw(ctx,img,pose,elapsed,.4+elapsed*.88);
    else {
      ctx.clearRect(0,0,96,96);
      ctx.drawImage(img,cell%3*96,Math.floor(cell/3)*96,96,96,0,0,96,96);
    }
    $(pose).parentNode.querySelector('b').textContent=((cell ?? frameAt(pose,elapsed))+1)+' / 6';
  }
}
function tick(now){
  if(last) elapsed+=Math.min(now-last,80)*Number($('speed').value)/1000;
  last=now;
  paint();
  handle=requestAnimationFrame(tick);
}
function setMode(running, index=null){
  cancelAnimationFrame(handle);
  handle=0;
  last=0;
  cell=index;
  play.textContent=running?'Пауза':'Играть';
  document.querySelectorAll('[data-cell]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.cell)===cell)));
  paint();
  if(running) handle=requestAnimationFrame(tick);
}
play.onclick=()=>setMode(!handle);
$('theme').onclick=()=>document.body.classList.toggle('dark');
document.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>setMode(false,Number(b.dataset.cell)));
document.addEventListener('keydown',e=>{
  if(e.target.matches('select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.code==='Space'){ e.preventDefault(); play.click(); }
  if(/^[1-6]$/.test(e.key)) setMode(false,Number(e.key)-1);
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    setMode(false,((cell ?? 0)+(e.key==='ArrowLeft'?5:1))%6);
  }
});
document.body.classList.toggle('dark',matchMedia('(prefers-color-scheme: dark)').matches);
setMode(!matchMedia('(prefers-reduced-motion: reduce)').matches);
</script></html>`;
await writeFile(out, html);
console.log('Проверено 36 кадров, цветов в спрайтах', colors.size, fileURLToPath(out));
