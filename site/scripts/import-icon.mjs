import sharp from 'sharp';
import { iconSize, pixelateIcon } from '../src/lib/pixel-grid.ts';

// node scripts/import-icon.mjs файл.png столбцы ряды номер-с-1 [порог] [mirror]
const [source, cols = '1', rows = '1', num = '1', level = '0.42', symmetry] = process.argv.slice(2);
const [nx, ny, index, threshold] = [cols, rows, num, level].map(Number);
if (!source || ![nx, ny, index].every(n => Number.isInteger(n) && n > 0) || index > nx * ny) {
  throw Error('Пример запуска — node scripts/import-icon.mjs docs/icons/source.png 4 2 1 0.42 mirror');
}
const { width, height } = await sharp(source).metadata();
const x = (index - 1) % nx;
const y = Math.floor((index - 1) / nx);
const left = Math.round(x * width / nx);
const top = Math.round(y * height / ny);
const w = Math.round((x + 1) * width / nx) - left;
const h = Math.round((y + 1) * height / ny) - top;
const { data } = await sharp(source).extract({ left, top, width: w, height: h })
  .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });

// У прозрачного фона учитываем альфа-канал. На светлом фоне выделяем тёмный силуэт.
const alphaOnly = data[3] < 16;
const mask = new Uint8Array(w * h);
const columns = new Uint32Array(w);
const lines = new Uint32Array(h);
for (let i = 0; i < mask.length; i++) {
  const p = i * 4;
  if (data[p + 3] < 128 || (!alphaOnly && data[p] + 2 * data[p + 1] + data[p + 2] > 4 * 145)) continue;
  mask[i] = 1;
  columns[i % w]++;
  lines[Math.floor(i / w)]++;
}
const bounds = (hist, limit) => {
  const first = hist.findIndex(value => value > limit);
  if (first < 0) throw Error('Проверь контраст рисунка, номер и фон');
  return [first, hist.findLastIndex(value => value > limit) + 1];
};
const [x0, x1] = bounds(columns, Math.floor(h * 0.012));
const [y0, y1] = bounds(lines, Math.floor(w * 0.012));
const scale = Math.max(x1 - x0, y1 - y0) / iconSize;
const ox = (x1 + x0 - scale * iconSize) / 2;
const oy = (y1 + y0 - scale * iconSize) / 2;
const samples = 16;
const coverage = Array.from({ length: iconSize ** 2 }, (_, i) => {
  let total = 0;
  for (let dy = 0; dy < samples; dy++) {
    for (let dx = 0; dx < samples; dx++) {
      const px = Math.floor(ox + (i % iconSize + (dx + 0.5) / samples) * scale);
      const py = Math.floor(oy + (Math.floor(i / iconSize) + (dy + 0.5) / samples) * scale);
      if (px >= x0 && px < x1 && py >= y0 && py < y1) total += mask[py * w + px];
    }
  }
  return total / (samples * samples);
});
if (symmetry && symmetry !== 'mirror') throw Error('Для симметрии используй mirror');
const grid = symmetry === 'mirror'
  ? coverage.map((value, i) => (value + coverage[i + iconSize - 1 - 2 * (i % iconSize)]) / 2)
  : coverage;
console.log(pixelateIcon(grid, threshold).join('\n'));
