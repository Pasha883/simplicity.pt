import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Порядок ячеек и привязка анимаций к рисунку описаны в docs/sigma/README.md.
const out = new URL('../public/sigma/', import.meta.url);
async function loadSheet(name, width, height, columns, rows) {
  const path = fileURLToPath(new URL('../docs/sigma/' + name + '.png', import.meta.url));
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== width || info.height !== height || data[3] > 4) {
    throw new Error(`Ожидается прозрачный атлас ${name}.png ${width} × ${height}`);
  }
  return { data, width, columns, cellW: width / columns, cellH: height / rows };
}
await mkdir(out, { recursive: true });

// Палитра опирается на исходный sigma-point.png. Без дизеринга и полупрозрачных краёв.
const palette = [
  '190e2d', '381737', '672640', '9c414d', 'd9697b', 'ed8796', 'ffa2ae', 'ffc3c8', 'ffdadb',
  'ffe3cb', 'ffd2b9', 'f19a87', 'fff3df', 'd6baa7', 'ffffff', '392551', '66437b',
  '935293', 'd87fc2', 'b398db', 'd8c4f6', 'fff6a0', 'ffcd4c', 'e28a29', '4672ab', '9fe4ff',
].map(hex => [...Buffer.from(hex, 'hex')]);

function nearest(rgb) {
  let best = Infinity;
  let ink;
  for (const color of palette) {
    const dist = (color[0] - rgb[0]) ** 2 + (color[1] - rgb[1]) ** 2 + (color[2] - rgb[2]) ** 2;
    if (dist < best) {
      best = dist;
      ink = color;
    }
  }
  return ink;
}

const side = 96;
const pin = [
  '#########',
  '#*******#',
  '#**######',
  '##**#    ',
  ' ##**#   ',
  ' ##**#   ',
  '##**#    ',
  '#**######',
  '#*******#',
  '#########',
];
function sample(sheet, i, center, base, step, [pinX, pinY]) {
  const { data, width, columns, cellW, cellH } = sheet;
  const sprite = Buffer.alloc(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const px = center + (x - side / 2) * step;
      const py = base + (y - 88) * step;
      const rgb = [0, 0, 0];
      let coverage = 0;
      let total = 0;
      // Выборка внутри пикселя с приоритетом центра. Это сохраняет тонкие линии и блики.
      for (let dy = 0; dy < 5; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const u = Math.floor(px + (dx + 0.5) * step / 5);
          const v = Math.floor(py + (dy + 0.5) * step / 5);
          if (Math.floor(u / cellW) !== i % columns || Math.floor(v / cellH) !== Math.floor(i / columns)) continue;
          const p = (width * v + u) * 4;
          const alpha = data[p + 3] / 255;
          coverage += alpha;
          const weight = alpha * (3 - Math.abs(dx - 2)) * (3 - Math.abs(dy - 2));
          total += weight;
          for (let k = 0; k < 3; k++) rgb[k] += data[p + k] * weight;
        }
      }
      if (coverage < 11) continue;
      const color = coverage < 20 ? palette[0] : nearest(rgb.map(c => (c / total - 128) * 1.09 + 127));
      sprite.set([...color, 255], (y * side + x) * 4);
    }
  }
  // На маленьком размере делаем знак Σ одинаково разборчивым во всех позах.
  pin.forEach((row, y) => [...row].forEach((mark, x) => {
    const color = palette[mark === '#' ? 0 : mark === '*' ? 22 : 6];
    sprite.set([...color, 255], ((pinY + y) * side + pinX + x) * 4);
  }));
  return sprite;
}

// У всех состояний одинаковая раскладка, шесть ячеек в два ряда.
// Для неподвижных частей используем первый рисунок, включая края силуэта.
async function save(pose, frames, moves) {
  const width = 3 * side;
  const height = 2 * side;
  const sheet = Buffer.alloc(width * height * 4);
  for (const [i, frame] of frames.entries()) {
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const src = (y * side + x) * 4;
        const dest = ((y + Math.floor(i / 3) * side) * width + x + (i % 3) * side) * 4;
        const layer = moves(x, y, i) ? frame : frames[0];
        layer.copy(sheet, dest, src, src + 4);
      }
    }
  }
  const { size } = await sharp(sheet, { raw: { width, height, channels: 4 } })
    .webp({ lossless: true, effort: 4 })
    .toFile(fileURLToPath(new URL(pose + '.webp', out)));
  console.log(pose, size);
}

const six = makeFrame => Array.from({ length: 6 }, (_, i) => makeFrame(i));
const inside = (x, y, l, t, r, b) => x >= l && x <= r && y >= t && y <= b;

const clap = await loadSheet('clap', 1536, 1024, 3, 2);
const good = six(i => sample(clap, i, 256 + (i % 3) * 512, 466 + Math.floor(i / 3) * 512, 5.65, [28, 28]));
await save('good', good, (x, y) => inside(x, y, 27, 65, 68, 86));

const school = await loadSheet('school', 1774, 887, 6, 3);
function schoolRow(row) {
  return six(i => sample(school, row * 6 + i, 165 + i * school.cellW,
    [268, 563, 870][row], 3.45, [29, row === 2 ? 32 : 31]));
}
await save('point', schoolRow(0), (x, y) => inside(x, y, 42, 55, 54, 63));
await save('secret', schoolRow(1), (x, y) => inside(x, y, 52, 43, 65, 54));
// Оправа очков и мостик между линзами остаются на базовом кадре.
const grad = schoolRow(2);
const tassel = grad.map(frame => {
  const mask = new Set();
  for (let y = 16; y <= 41; y++) {
    for (let x = 62; x <= 85; x++) {
      const k = (y * side + x) * 4;
      if (frame[k] < 220 || frame[k + 2] > 130 || frame[k + 1] < 130) continue;
      for (let v = y - 2; v <= y + 2; v++) {
        for (let u = x - 2; u <= x + 2; u++) mask.add(v * side + u);
      }
    }
  }
  return mask;
});
await save('grad', grad, (x, y, i) =>
  inside(x, y, 33, 45, 43, 54) || inside(x, y, 53, 45, 63, 54) ||
  tassel[0].has(y * side + x) || tassel[i].has(y * side + x));

const results = await loadSheet('results', 1086, 1448, 3, 4);
function resultRows(offset) {
  return six(i => sample(results, offset + i, [194, 540.5, 887][i % 3],
    331 + Math.floor((offset + i) / 3) * results.cellH, 4.26, [28, 31]));
}
// Пропускаем только цвет слезы и её блик. Так край щеки остаётся неподвижен.
const bad = resultRows(0);
const drop = [[0, 0], [54, 55], [56, 60], [57, 63], [63, 68], [70, 75]];
await save('bad', bad, (x, y, i) => {
  if (!inside(x, y, 58, drop[i][0], 62, drop[i][1])) return false;
  const k = (y * side + x) * 4;
  return bad[i][k + 2] > bad[i][k] || bad[i].readUInt32LE(k) === 0xffffffff;
});
await save('great', resultRows(6), (x, y) =>
  inside(x, y, 42, 58, 54, 65) || inside(x, y, 57, 57, 72, 86) || inside(x, y, 37, 70, 56, 86));
