// node scripts/build-frames.mjs  (Node 22.18+)
// Каждая клетка — один пиксель. Спрайт 52×52 лежит поверх аватара 38×38.
// Контур и декор заходят на края фото, центральная часть всегда прозрачна.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { AVATAR_FRAMES } from '../src/lib/profile-cosmetics.ts';

const dir = new URL('../public/frames/', import.meta.url);
const size = 52, count = 16;
const ink = '19132e', white = 'fffdf6';
const gold = ['5d2932', 'b35a19', 'f19a21', 'ffda52', 'fff3a0'];
const pink = ['561e52', 'a4306c', 'eb518c', 'ff99b7', 'ffdde1'];
const violet = ['351657', '6136aa', '8d56e3', 'c189ff', 'f2caff'];
const blue = ['1d2459', '2b52b0', '328eed', '52deff', 'bcffff'];
const mint = ['102e3a', '12605b', '1eaa8f', '49f3c1', 'cfffca'];
const fire = ['651535', 'cd2943', 'ff6429', 'ffbd28', 'fff693'];
const rainbow = ['ff749e','ffa583','ffe18f','9affd1','64e9ff','8498ff','c289ff','ff95eb'];
const wave = (i) => Math.cos(i * Math.PI * 2 / count);

function draw(id, t) {
  const image = new Uint32Array(size * size);
  const put = (x, y, color) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    if (!color || color.length !== 6) throw Error(id + ' — проверь цвет ' + color);
    image[y * size + x] = parseInt(color + 'ff', 16);
  };

  // Узор можно отразить по горизонтали. Тёмную обводку строим по контуру рисунка.
  function motif(x, y, rows, ramp, mirror = false, stroke = ink) {
    const colors = { ...ramp, k: ink, w: white };
    const cells = [];
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== '.') cells.push([mirror ? 51 - x - i : x + i, y + j, colors[ch]]);
    }));
    if (stroke) for (const [u, v] of cells) {
      put(u - 1, v, stroke); put(u + 1, v, stroke);
      put(u, v - 1, stroke); put(u, v + 1, stroke);
    }
    for (const cell of cells) put(...cell);
  }

  // Срезанные углы, верхняя фаска и блик. p — координата вдоль периметра.
  function rim(ramp, detail) {
    for (let y = 3; y < 49; y++) for (let x = 3; x < 49; x++) {
      const dx = Math.min(x, 51 - x), dy = Math.min(y, 51 - y);
      const d = Math.min(dx, dy, dx + dy - 6);
      if (d < 3 || Math.min(dx, dy) > 7) continue;
      const p = dx < dy ? (x < 26 ? 204 - y : 51 + y) : (y < 26 ? x : 153 - x);
      const lit = dx < dy ? x < 26 : y < 26;
      const base = (lit ? [4, 3, 1] : [1, 2, 3])[d - 4];
      const color = d === 3 || d === 7 ? ink : detail?.(p, d, x, y) || ramp[base];
      put(x, y, color);
      // Через три полосы фаски просвечивает непрерывный CSS-градиент.
      // Декор, блики, контур и углы остаются непрозрачными.
      if (color !== white && color !== ink && dx + dy >= 12) {
        const a = d === 5 ? 0x28 : 0x84;
        const i = y * size + x;
        image[i] = (image[i] & 0xffffff00) | a;
      }
    }
  }

  function star(x, y, color, phase = 0, max = 3) {
    const r = Math.round(max * (0.6 + 0.4 * wave(t + phase)));
    if (!r) return;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const dist = Math.abs(i) + Math.abs(j);
      if (dist <= r && (!i || !j || dist < r)) put(x + i, y + j, dist === r ? color : white);
    }
  }
  const gem = (x, y, ramp) => motif(x, y, ['..4..','.w43.','43221','.321.','..1..'], ramp);
  const shine = (p, d) => {
    const k = (p + 51 - Math.floor(51 * t / count)) % 51;
    if (k === 0 || k === 4 && d === 4) return white;
  };

  switch (id) {
    case 'neon-spark': {
      rim(violet, (p, d) => {
        if (d === 5 && (p + 5) % 17 < 3) return ink;
        const band = ['61ffe3','34bdff','9861fe','ff50af'][Math.floor(((p + 27) % 204) / 51)];
        return shine(p, d) || (d === 5 ? band : d === 4 ? '343471' : '322054');
      });
      const flare = ['.....3.....','.....4.....','.....3.....','....343....','...34w43...','33344w44333','...34w43...','....343....','.....3.....','.....4.....','.....3.....'];
      motif(2, 2, flare, mint);
      motif(39, 39, flare, pink);
      star(7, 7, mint[4], 0, 2); star(44, 44, pink[4], 8, 2);
      star(45, 6, blue[3], 3); star(6, 45, violet[3], 10);
      break;
    }
    case 'crt-glitch': {
      const red = 'ff3277', cyan = '42fcff';
      const shift = [3, 4, 11].includes(t);
      rim(blue, (p, d) => d === 4 ? red : d === 6 ? cyan : (p % 9 < 3 ? '4a4479' : ink));
      for (const flip of [false, true]) {
        const bar = (x, y, w, c) => {
          for (let i = 0; i < w; i++) put(flip ? 51 - x - i : x + i, flip ? 51 - y : y, c);
        };
        bar(2, 5, 12, ink); bar(3, 4, 10, cyan); bar(1, 6, 7, red);
        bar(7, 2, 9, red); bar(8, 3, 5, white);
        for (const i of [0, 1, 2]) {
          bar(29 + i * 4, 4, 3, [cyan, 'ffe55a', red][i]);
          bar(29 + i * 4, 5, 3, [cyan, 'ffe55a', red][i]);
        }
        const mid = shift ? 27 : 14 + (t >> 1);
        bar(shift ? 0 : 2, mid, 7, cyan); bar(1, mid + 1, 9, ink);
        bar(4, mid + 2, shift ? 7 : 5, red);
        bar(2, mid + 4, 4, white);
        bar(44, 7 + 2 * t, 5, white);
        bar(43, 9 + 2 * t, 6, cyan);
      }
      break;
    }
    case 'flame-streak': {
      rim(fire, (p, d, x, y) => d === 5 && y > 8 ? fire[3] : fire[1 + Math.round(1 + wave(x + y + t))]);
      for (const flip of [false, true]) {
        const flame = (x, y, phase) => {
          const s = t + phase, flick = wave(s);
          const tip = flick > .3 ? ['....1...','...12...','...12...','..122...'] :
            flick < -.3 ? ['..1.....','..21....','..221...'] : ['....1...','...21...','..121...'];
          const body = ['..122.1.', '1.23212.', '21233221','22234321','23344321','234w4321','.234321.','..2221..'];
          motif(x, y - tip.length, tip.concat(body), fire, flip, '66122f');
        };
        flame(2, 39, flip ? 6 : 0);
        flame(4, 7, flip ? 2 : 10);
        for (let i = 0; i < 3; i++) {
          const age = (t + i * 5 + (flip ? 6 : 0)) % 16;
          const x = 1 + Math.round(wave(age + i));
          put(flip ? 51 - x : x, 34 - age, age < 7 ? fire[4] : fire[2]);
        }
      }
      for (let x = 11; x <= 40; x++) {
        const y = 45 - Math.round(wave(2 * x + t) + wave(4 * x - t));
        for (let j = y; j < 48; j++) put(x, j, fire[Math.min(4, j - y + 1)]);
      }
      break;
    }
    case 'tensor-cube': {
      rim(blue, (p, d, x, y) => {
        if ((x + y) % 8 === 1) return ink;
        return shine(p, d) || (y < 7 || x < 7 ? blue : violet)[8 - d];
      });
      const cube = [
        '.....44.....', '...44ww44...', '.4433333344.', '22k443344k33',
        '2222k44k3333', '22222kk33333', '42222kk33331', '24222kk33311',
        '.2422kk3311.', '...22kk33...', '.....kk.....'
      ];
      for (const [x, y] of [[1, 39], [39, 2]]) {
        motif(x, y, cube, {1:'503599', 2:'ec509d', 3:'8065eb', 4:'78f6ff'});
        motif(x, y, ['.....44.....','...44ww44...','.4433333344.', '...443344...', '.....44.....'], blue, false, null);
      }
      gem(4, 4, blue); gem(43, 43, violet);
      star(44, 5, blue[3], 0); star(7, 42, pink[3], 8);
      break;
    }
    case 'panda-ears': {
      rim(mint, (p,d,x,y) => {
        if (x < 8 || x > 43) return y % 11 === 0 ? ink : y % 11 === 1 ? mint[4] : mint[7 - d];
        return [white, 'c4e7e1', '668c97'][d-4];
      });
      for (const flip of [true,false]) {
        const wiggle = (flip ? t === 10 : t === 8) ? 1 : 0;
        motif(1, 1 + wiggle, [
          '...wwwww...', '..w11111w..','.w1222221w.','w123331111w','w121000011w','w110004001w',
          'w110000001w','w111000011w','.w1111111w.','..ww111ww..','....www....'
        ], ['dd8e9b','1a192c','36354b','767a91','ffcebd'], flip);
        motif(2, 39, [
          '4..........','43.......4.','433.....43.','4322...433.','.322..4332.',
          '..321.332..','....132....','...3211333.','..43211.333','.4332.1....','432...1....'
        ], mint, flip);
      }
      star(34, 5, mint[3], 2, 2); star(17, 46, mint[3], 10, 2);
      break;
    }
    case 'pixel-crown': {
      rim(gold, (p,d) => shine(p, d) || ((p + 2) % 8 < 2 && d === 5 ? gold[1] : null));
      for (const x of [4,43]) for (const y of [4,43]) gem(x,y,y===4 ? blue : fire);
      motif(15, 1, [
        '..........4..........','3........343........3','34......34443......43',
        '343....344w443....343','3443..343222343..3443','342343432212234343243',
        '.3223322123212233223.','.4444444311134444444.','.33113331rrr13331133.',
        '.33223331rwr13332233.','.2111111133311111112.'
      ], { ...gold, r:'f13755' });
      star(25, 2, gold[4], 0, 2); star(7, 45, gold[3], 6); star(44, 6, gold[3], 12);
      break;
    }
    case 'hype-holo': {
      const hue = i => rainbow[(Math.floor(i / 4) + (t >> 1)) % 8];
      rim(violet, (p,d,x,y) => (x + y + t * 2) % 16 < 2 ? white : hue(p + d * 2));
      for (const flip of [true,false]) {
        const wing = ['.w.......', '.w4......', '.w44.....','..w4344..','...w4324.',
          'w44.43214', '.w4433214','..w432114', '...w43114','..w43114.','..w314...','.w34.....','w4.......'];
        motif(1, 35, wing, [ink,hue(2),hue(6),hue(10),hue(14)], flip);
        motif(2, 1, ['....w....','...w44...','..w4433..','.w443332.','w44333222','.4322221.','..32211..','...311...','....1....'],
          [ink,hue(16),hue(11),hue(6),hue(1)], flip);
      }
      star(5, 5, hue(8), 0); star(46, 5, hue(14), 8);
      star(23, 46, hue(12), 4, 4); star(29, 46, hue(4), 10, 2);
      break;
    }
    case 'paw-neon': {
      rim(pink, (p,d) => (p + d) % 12 < 4 ? violet[7 - d] : null);
      for (const flip of [false,true]) {
        const squeeze = wave(t + (flip ? 4 : 0)) > .8;
        const toes = ['...ww.ww....','..w33w33w...','ww.33w33.ww.'];
        motif(1, 2 + (squeeze ? 1 : 0), toes.concat([
          '33.wwwww.33.','33ww444ww33.', 'wwww43344ww.','.ww4333334w.',
          '.ww3333333w.','.ww4333334w.','..ww44wwww..','...www..w...'
        ]), pink, flip);
      }
      const wag = Math.round(wave(t));
      motif(33 + wag, 40, ['......www...', '.....w444w..','....w43334w.','....w333334w',
        '.....w44w34w','...ww...w33w', '..w224ww432w','.w222243322w','w442224432w.',
        '244422442w..','222444ww....'], pink);
      star(6, 44, pink[3], 8); star(20, 46, violet[3], 0, 2);
      break;
    }
    case 'quantum-orb': {
      rim(blue, (p, d) => d === 5 ? ink : (p % 51 < 26 ? violet : blue)[d - 3]);
      for (const flip of [false, true]) {
        const shift = flip ? 34 : 0;
        motif(2, 2 + shift, ['...3333...', '.344ww33..','.34ww4332.', '3444433322',
          '3443332222','3332222111','3222221111','.22221110.','..111110..','...0000...'], flip ? violet : blue, flip);
        motif(0, 5 + shift, ['............34w','..........w4..w','........w4...4.',
          '......w4...44..','....w4...44....','..w4..444......','.w4444.........'], flip ? blue : violet, flip, null);
      }
      for (const phase of [0,8]) {
        const x = 25.5 + 21 * wave(t + phase), y = 25.5 + 21 * wave(t + phase - 4);
        const scale = 20.5 / Math.max(Math.abs(x - 25.5),Math.abs(y - 25.5));
        const u = Math.round(25.5 + (x - 25.5) * scale), v = Math.round(25.5 + (y - 25.5) * scale);
        motif(u-1, v-1, ['.4.','4w4','.4.'], phase ? violet : blue);
      }
      star(45, 5, blue[3], 3); star(6, 45, violet[3], 11);
      break;
    }
    case 'catboost-frost': {
      rim(blue, (p,d,x,y) => (x + y + t) % 16 === 0 ? white : blue[1 + ((x + y + d) % 7 >> 1)]);
      for (const flip of [false, true]) {
        motif(1, 34, [
          '..4..........','..w3.........','.4w31........','.4w31....4...', '.4w321..43...',
          '..4321.432...', '4.43211332...','w4.432132....','4w4321121....','.4w432114444.',
          '..4w434w433..','...34w4332...', '...23w3321..4', '..334w322143.',
          '.4444w44433..','...233212....','......2......'
        ], blue, flip);
        motif(2, 2, ['...4........', '..4w4433....','.4w433334443','4w4433323332',
          '44332332222.', '43221321.31.','43.1.321.3..','43...32.....','.3...32.....','.....3......'], blue, flip);
      }
      star(6, 43, white, 3); star(45, 43, white, 11);
      star(19, 5, blue[4], 13, 2); star(32, 6, white, 5);
      break;
    }
    case 'zero-leak': {
      rim(mint, (p,d) => d === 5 ? mint[3] : mint[0]);
      for (const flip of [true,false]) {
        for (const y of [10,34]) {
          motif(2, y, ['.2222..','233332.','23ww32.','23ww32.','233332.','.2222..'], mint, flip);
        }
        for (let i = 0; i < 3; i++) {
          const y = 17 + 5 * i;
          motif(3, y, ['444..','33322','..444'], mint, flip, null);
        }
        const high = flip ? 46 : 5;
        for (let i = 0; i < 6; i++) put(10 + (t * 2 + i) % 32, high, i === 5 ? white : 'bcff59');
      }
      motif(37, 1, ['.....444.....','..444333444..','4433333333344','4300000000034',
        '430000000w034','43000000ww034','4300w00ww0034','.430wwww0034.', '.4300ww00034.',
        '..430000034..','...4333334...', '....43334....', '......4......'], mint);
      star(6, 45, 'bdff54', 0);
      break;
    }
    case 'olymp-laurel': {
      rim(gold, (p, d) => d === 5 ? gold[3] : gold[0]);
      for (const flip of [true,false]) {
        for (let i = 0; i < 5; i++) {
          const x = [4,2,1,1,2][i], y = 6 + 7 * i;
          const leaf = ['4.......','43.....4','432...43','432..432','.432.432','.432432.','..3232..','...32...'];
          motif(x, y, leaf, gold, flip);
          if ((t + i * 2) % 16 === 0) star(flip ? 50-x : x+1, y+2, gold[4], 16-t, 2);
        }
        motif(6, 41, ['444.....','.43344..','..43324.','..432214','...32221','.....21.'], gold, flip);
        motif(15, 44, ['..111222333', '.1223332222','12221111111','22211100000','11..000....','1..........'], fire, flip);
      }
      gem(23, 44, gold);
      motif(20, 1, ['.....4.....','.....4.....','....443....','4444w433333',
        '.443w43322.', '..4433322..','...43332...','..4332332..','..43...32..','.43.....32.'], gold);
      star(25, 4, gold[4], 2); star(25, 46, gold[3], 10);
      break;
    }
    case 'friend-pulse': {
      rim(pink, (p, d) => d === 5 ? mint[3] : mint[0]);
      for (const flip of [false,true]) {
        const beat = [0, 2, 8, 10].includes(t);
        const heart = ['.333..333.', '3444334443','34w4333333','3433333322','2333333222','.23333221.','..233221..','...2221...','....11....'];
        const bigger = ['..333..333..','.3444334443.', '344w43333333','34w433333333','343333333322','233333333222','.2333333221.','..23333221..','...233221...','....2221....','.....11.....'];
        motif(beat ? 1 : 2, (flip ? 39 : 2) + (beat ? 0 : 1), beat ? bigger : heart, pink, flip);
        const x = 19, y = flip ? 42 : 1;
        motif(x, y, ['.....w........','.....w........','....w.w.......','..w.w.w...w...',
          'ww.ww..w.ww.ww','.......w.w.w..','........w.....','........w.....'], mint, flip);
      }
      star(45, 6, mint[3], 0); star(6, 45, mint[3], 8);
      break;
    }
    case 'sigma-ears': {
      rim(pink, (p,d) => shine(p, d) || (p % 12 < 3 ? violet : pink)[8 - d]);
      for (const flip of [false,true]) {
        const twitch = t === (flip ? 10 : 9);
        const tip = twitch ? ['..22.........','.2332........','134432.......'] : ['.22..........','.232.........','13432........','134432.......'];
        motif(2, twitch ? 1 : 0, tip.concat([
          '1344432......','134rr432.....','134rrr432....','134rrrp432...','134rpppp432..',
          '134pp3333332.','1333322111112','12221........','11...........'
        ]), { ...violet, r:'ff80a3', p:'ffc3cd' }, flip);
        motif(1, 41, ['.33.....33.','3443...3443','34323k32343', '3432www2343','3422w3w2243',
          '3322www2233', '.3233.3323.','..3.....3..'],pink,flip);
      }
      motif(2, 12, ['44444444','43333334','.432....','..432...','...43...','..432...', '.432....','43333334','44444444'], gold);
      star(37, 5, gold[3], 3); star(30, 46, pink[4], 11);
      break;
    }
    case 'overfit-glitch': {
      rim(violet, (p,d) => (p + t + d) % 11 < 3 ? violet[4] : (p % 51 < 25 ? fire : violet)[d - 3]);
      for (const flip of [false,true]) {
        motif(1, 1, ['.2..........','.22.........','.232........','.2321.......','..23221.....','..23322211..',
          '...223322211','....22222211','.....1111100','.......000..'], fire, flip);
        const y = 14 + (t * 3 + (flip ? 5 : 0)) % 25;
        motif(1, y, ['...33333..','..kkkkkkkk','222222....','..33......'], {2:'fd385e',3:'c780ff'}, flip, null);
      }
      motif(12, 42, ['............r.............','.......r....r...p.........','......r.r..r.r.p.p...p.p..',
        'rr..rr...rr..pr...ppp.p.pp','..rr....p...p..r..........','....pppp.ppp...r...rr.....',
        'pppp............rrr..rr..r','.......................rr.'], {p:'dda7ff',r:'ff385c'});
      star(5, 40, fire[2], 4); star(46, 11, violet[4], 10);
      break;
    }
    default: throw Error('Нет рисунка для ' + id);
  }

  const rgba = Buffer.alloc(image.length * 4);
  image.forEach((v, i) => {
    const x = i % size, y = Math.floor(i / size);
    if (v && x >= 13 && x < 39 && y >= 13 && y < 39) throw Error(id + ' перекрывает центр');
    rgba.writeUInt32BE(v, i * 4);
  });
  return rgba;
}

// В навигации размер аватара 22px. В 28×28 оставляем узнаваемые углы,
// а на тонких сторонах сохраняем непрерывную полоску ведущего цвета.
function mini(frame, id) {
  const tile = Buffer.alloc(28 * 28 * 4);
  const dark = parseInt(ink+'ff', 16);
  const rgb = (u, v) => frame.readUInt32BE((v * size + u) * 4);
  const light = c => (c >>> 24) + (c >> 16 & 255) * 2 + (c >> 8 & 255);
  for (let y = 1; y < 27; y++) for (let x = 1; x < 27; x++) {
    const dx = Math.min(x, 27-x), dy = Math.min(y, 27-y);
    if (dx >= 6 && dy >= 6) continue;
    const edge = Math.min(dx, dy);
    let color = rgb(2*x-1, 2*y-1);
    if (Math.max(dx, dy) >= 7) {
      if (edge === 4 || edge === 2) color = dark;
      if (edge === 3) {
        const sample = offset => dx < dy ? rgb(x < 14 ? offset : 51-offset, 2*y-1) : rgb(2*x-1, y < 14 ? offset : 51-offset);
        color = [sample(5),sample(4),sample(6)].reduce((a,b) => light(a) > light(b) ? a : b);
      }
    } else if (edge <= 4 && edge >= 2 && !color) {
      color = dark;
    }
    if (color) color = (color | 255) >>> 0;
    if (edge === 3 && Math.max(dx,dy) >= 7) color = (color & 0xffffff77) >>> 0;
    tile.writeUInt32BE(color, (y*28+x)*4);
  }
  if (id === 'pixel-crown') {
    ['3..3..3','3333333','2231322'].forEach((row,y) => [...row].forEach((ch,x) => {
      if (ch !== '.') tile.writeUInt32BE(parseInt((ch === '1' ? 'ff3755' : gold[ch]) + 'ff',16),((1+y)*28+10+x)*4);
    }));
  }
  return tile;
}

await mkdir(dir, {recursive:true});
for (const { id } of AVATAR_FRAMES) {
  if (id === 'none') continue;
  const frames = Array.from({length:count}, (_,t) => draw(id, t));
  const distinct = new Set(frames.map(f => f.toString('base64'))).size;
  if (distinct < 4) throw Error(id + ' — проверь движение');
  const tiles = frames.map((input, i) => ({
    input, left: i*size, top: 0, raw: {width:size, height:size, channels:4}
  }));
  frames.forEach((frame, i) => tiles.push({
    input:mini(frame,id), left:i*28, top:size, raw:{width:28, height:28, channels:4}
  }));
  const strip = sharp({create:{width:count*size, height:size+28, channels:4, background:'#0000'}});
  const file = await strip.composite(tiles).png({compressionLevel:9}).toBuffer();
  await writeFile(new URL(id + '.png', dir), file);
  console.log(id, distinct, file.length);
}
