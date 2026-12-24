import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { pixelIcons } from '../src/lib/pixel-icons.ts';

const icons = Object.entries(pixelIcons);
const columns = 9;
const width = 128 * columns;
const height = 88 * Math.ceil(icons.length / columns);
const cells = icons.map(([name, path], i) => {
  const x = (i % columns) * 128;
  const y = Math.floor(i / columns) * 88;
  const dark = Math.floor(i / columns) % 2;
  const fg = dark ? '#fff6ee' : '#22172d';
  const bg = dark ? '#211c32' : '#fffaf0';
  if (!path) throw Error(name);
  return `<g transform="translate(${x} ${y})" fill="${fg}">
    <rect width="128" height="88" fill="${bg}" />
    <g shape-rendering="crispEdges">
      <path d="${path}" transform="translate(18 11) scale(1.5)"/>
      <path d="${path}" transform="translate(86 27) scale(.5)" fill="${dark ? '#ff80b5' : '#be165c'}"/>
    </g>
    <text x="64" y="76" font-family="monospace" font-size="13" text-anchor="middle">${name}</text>
  </g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fffaf0"/>${cells.join('')}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(fileURLToPath(new URL('../docs/icons/preview.png', import.meta.url)));
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><path fill="#ff2e88" d="${pixelIcons.star}"/></svg>\n`;
await writeFile(new URL('../public/favicon.svg', import.meta.url), favicon);
console.log(icons.length, 'иконок, сетка 32 × 32');
