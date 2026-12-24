import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { iconSize, pixelateIcon } from '../src/lib/pixel-grid.ts';

const path = name => fileURLToPath(new URL('../' + name, import.meta.url));
const sheet = sharp(path('docs/icons/ranks.png'));
const { width, height, hasAlpha } = await sheet.metadata();
if (width !== 1536 || height !== 1024 || !hasAlpha) throw Error('Ожидается PNG 1536 × 1024 с прозрачностью');

const colors = [
  '1a0d2b', '302446', '544d73', '696991', '969bc5', 'ced6ef', 'fff8f1',
  '592794', '8448e7', 'ba70ff', 'e1baff', 'b61e68', 'ff3987', 'ff83bd',
  'a2601d', 'ec9623', 'ffcb22', 'fff48e', '1754be', '4687ff', '1387a9',
  '35d3ef', '9fe7fb', '278874', '54dd98', 'a4ffc8',
].map(hex => [...Buffer.from(hex, 'hex')]);
const distance = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
const n = iconSize;
const tiles = [];
for (let i = 0; i < 6; i++) {
  const tile = sheet.clone().extract({ left: i % 3 * 512, top: Math.floor(i / 3) * 512, width: 512, height: 512 });
  const image = await tile.png().toBuffer();
  const sprite = await sharp(image).trim({ threshold: 40 }).resize(n - 2, n - 2, {
    fit: 'contain', background: '#00000000', kernel: 'mitchell',
  }).extend({ left: 1, top: 1, right: 1, bottom: 1, background: '#00000000' }).raw().toBuffer();
  const mask = pixelateIcon(Array.from({ length: n * n }, (_, j) => sprite[j * 4 + 3] / 255), 0.45);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4;
      if (mask[y][x] === '.') {
        sprite.fill(0, k, k + 4);
        continue;
      }
      const edge = [mask[y][x - 1], mask[y][x + 1], mask[y - 1][x], mask[y + 1][x]].includes('.');
      const rgb = sprite.subarray(k, k + 3);
      const color = edge ? colors[0] : colors.reduce((a, b) => distance(a, rgb) < distance(b, rgb) ? a : b);
      sprite.set([...color, 255], k);
    }
  }
  const input = await sharp(sprite, { raw: { width: n, height: n, channels: 4 } }).png().toBuffer();
  await sharp(input).toFile(path('public/ranks/lvl-' + (i + 1) + '.png'));
  for (let theme = 0; theme < 2; theme++) {
    const background = theme ? '#181320' : '#fffaf0';
    const sample = await sharp(input).flatten({ background }).resize(128, 128, { kernel: 'nearest' }).png().toBuffer();
    tiles.push({ input: sample, left: i * 128, top: theme * 128 });
  }
}
await sharp({ create: { width: 768, height: 256, channels: 3, background: '#fffaf0' } })
  .composite(tiles).png().toFile(path('docs/icons/ranks-preview.png'));
