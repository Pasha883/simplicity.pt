export type SigmaPose = 'point' | 'secret' | 'grad' | 'bad' | 'good' | 'great';

type Ctx = CanvasRenderingContext2D;
const ink = '#190e2d';
const skin = '#ffe3cb';
const gold = '#ffcd4c';
const confetti = [gold, '#ff458a', '#7475ff', '#25bfaa'];
const turn = Math.PI * 2;
const rect = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

function spark(ctx: Ctx, x: number, y: number, t: number, color = gold) {
  const radius = Math.round(3 * Math.max(0, Math.sin(t * turn)));
  if (!radius) return;
  rect(ctx, color, x - radius, y, 2 * radius + 1);
  rect(ctx, color, x, y - radius, 1, 2 * radius + 1);
  if (radius === 3) rect(ctx, '#fff6a0', x - 1, y - 1, 3, 3);
}

// Промежуточные положения век рисуем поверх глаз. Брови и контуры чёлки остаются на месте.
function blink(ctx: Ctx, pose: SigmaPose, time: number) {
  if (pose !== 'point' && pose !== 'good' && pose !== 'bad') return;
  const k = Math.abs(time % 3.6 - 2.67);
  if (k >= 0.115) return;
  const top = pose === 'good' ? 42 : pose === 'bad' ? 46 : 45;
  const height = pose === 'good' ? 9 : 10;
  const closed = Math.round(Math.min(1, (0.115 - k) / 0.08) * height);
  for (const x of [32, 52]) {
    rect(ctx, skin, x, top, 12, closed);
    const lid = top + Math.round(closed * 0.65);
    rect(ctx, ink, x + 2, lid, 8, 2);
    rect(ctx, ink, x + 1, lid - 1, 2, 2);
    rect(ctx, ink, x + 9, lid - 1, 2, 2);
    rect(ctx, ink, x < 40 ? x : x + 11, lid - 2, 1, 2);
  }
}

function locks(ctx: Ctx, angle: number, front: boolean) {
  for (let i = 0; i < 4; i++) {
    const a = angle + i * turn / 4;
    const depth = Math.sin(a);
    if ((depth >= 0) !== front) continue;
    const x = Math.round(44 + Math.cos(a) * 43);
    const y = Math.round(47 + depth * 32 - Math.cos(a) * 8);
    rect(ctx, ink, x + 2, y - 5, 5, 5);
    rect(ctx, '#d8c4f6', x + 3, y - 4, 3, 4);
    rect(ctx, ink, x, y - 1, 9, 8);
    rect(ctx, front ? gold : '#b398db', x + 1, y, 7, 6);
    rect(ctx, '#fff6a0', x + 1, y, 7);
    rect(ctx, ink, x + 3, y + 2, 3, 2);
    rect(ctx, ink, x + 4, y + 4);
  }
}

function rain(ctx: Ctx, time: number) {
  const x = 33 + Math.round(3 * Math.sin(time * 1.5));
  rect(ctx, '#392551', x, 6, 30, 5);
  rect(ctx, '#392551', x + 4, 3, 21, 4);
  rect(ctx, '#392551', x + 9, 1, 10, 4);
  rect(ctx, '#66437b', x + 2, 7, 26, 2);
  rect(ctx, '#66437b', x + 6, 4, 17, 4);
  rect(ctx, '#935293', x + 10, 2, 8, 3);
  for (let i = 0; i < 12; i++) {
    const dy = (time * 39 + i * 17) % 70;
    const dx = (i % 2 ? 88 : 11) + (i % 3) * 3 - dy * 0.11;
    rect(ctx, '#4672ab', dx, 9 + dy, 1, 3);
    rect(ctx, '#9fe4ff', dx - 1, 12 + dy, 1, 2);
  }
}

function celebrate(ctx: Ctx, t: number) {
  // Конфетти вылетает из раструба по разным параболам.
  for (let i = 0; i < 22; i++) {
    const age = (t + 2.4 - (i % 5) * 0.045) % 2.4;
    const dx = ((i * 13) % 22 - 15) * 4.7;
    const x = 67 + dx * age + 2 * Math.sin(age * 8 + i);
    const y = 62 - (90 + (i % 7) * 7) * age + 68 * age ** 2;
    if (y > 93 || (y > 33 && y < 62 && x > 26 && x < 67)) continue;
    const flat = Math.sin(14 * age + i) > 0;
    rect(ctx, confetti[i % 4], x, y, flat ? 3 : 1, flat ? 1 : 3);
  }
}

// Пары [момент в миллисекундах, номер ячейки]. Между жестами держим позу.
const cues: Record<SigmaPose, [number, number][]> = {
  point: [[0, 0], [240, 1], [360, 2], [560, 1], [680, 3], [840, 4], [1040, 5],
    [1250, 1], [1360, 2], [1530, 3], [1660, 1], [1780, 5]],
  secret: [[0, 0], [420, 1], [510, 2], [590, 3], [670, 4], [770, 5],
    [1630, 4], [1700, 3], [1780, 2], [1860, 1], [1930, 0]],
  grad: [[0, 0], [650, 1], [750, 2], [830, 3], [900, 4], [1000, 5],
    [1250, 4], [1330, 3], [1400, 2], [1480, 1], [1580, 0]],
  bad: [[0, 0], [280, 1], [650, 2], [1020, 3], [1210, 4], [1340, 5], [1440, 0]],
  good: [[0, 0], [80, 1], [160, 2], [200, 3], [300, 4], [370, 1], [430, 5]],
  great: [[0, 0], [160, 1], [280, 2], [400, 3], [590, 4], [780, 5], [970, 0]],
};

function frameAt(pose: SigmaPose, time: number) {
  let ms = Math.floor(time * 1000) % (pose === 'great' ? 2400 : 3600);
  if (pose === 'good') ms = ms < 1440 ? ms % 480 : 0;
  let frame = 0;
  for (const [at, cell] of cues[pose]) {
    if (ms < at) break;
    frame = cell;
  }
  return frame;
}

// Колпак располагается на той же сетке 96×96 и движется вместе с головой.
let hat: HTMLCanvasElement | undefined;
function winterHat() {
  if (hat) return hat;
  const rows = [
    '......................kkkkkkkkkkk',
    '..................kkkkrrrrrrrrrrrkkk',
    '................kkrrrrrppppppprrrrrrkk',
    '..............kkrrrppppprrrrrrrrrrrrrrk',
    '.............krrrpppprrrryrrrrrrrrrrrrrk',
    '...........kkrrppprrrrrryyyrrrrrrrrrrrrrk',
    '..........krrrpprrrrrrryywyyrrrrrrrrrrrrrk',
    '.........krrrrrrrrrrrrrryyyrrrrrrrdrrrrrrrk',
    '........krrrrrrrrrrrrrrrryrrrrrrrrddrrrrrrrk',
    '...kkkkkkkkkkkkkkkkkrrrrrrrrrrrrrddkdrrrrrrk',
    '..kwwwwwwwwwwwwwwwwwkkkkrrrrrrrrrddkkdrrrrrrk',
    '.kwwwwwwwwwwwwwwwwwwwwwwkkkrrrrrdddkkkrrrrrrk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwkkrrdddkkkkdrrrrrrk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwkkdddkkkkkdrrrrrk',
    'kggwwwwwwwwwwwwwwwwwwwwwwwwwwwwkkdkkk.kkrrrrrkkk',
    '.kggggggggggggggggggwwwwwwwwwwwwwkkkk.kkrrwwwwwwk',
    '..kkkkkkkkkkkkkkkkkkggggwwwwwwwwwwwk..kkwwwwwwwwwk',
    '....................kkkkgggwwwwwwwwk..kwwwwwwwwwwwk',
    '........................kkkggwwwwwwwk.kwwwwwwwwwwwk',
    '...........................kkggwwwwwkkwwwwwwwwwwwwwk',
    '.............................kkggwwgkkwwwwwwwwwwwwwk',
    '...............................kkggk..kwwwwwwwwgggk',
    '.................................kk...kwwwwwwgggggk',
    '.......................................kgggggggggk',
    '........................................kkgggggkk',
    '..........................................kkkkk',
  ];
  const colors: Record<string, string> = {
    k: ink, r: '#ee2959', d: '#aa194e', p: '#ff8291', w: '#fffbf1', g: '#cabdeb', y: gold,
  };
  hat = document.createElement('canvas');
  hat.width = Math.max(...rows.map(row => row.length));
  hat.height = rows.length;
  const layer = hat.getContext('2d')!;
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key !== '.') rect(layer, colors[key], x, y);
  }));
  return hat;
}

function draw(ctx: Ctx, img: HTMLImageElement, pose: SigmaPose, t: number, angle: number) {
  ctx.clearRect(0, 0, 96, 96);
  if (pose === 'secret') locks(ctx, angle, false);
  if (pose === 'bad') rain(ctx, t);
  const burst = (t + 2.0) % 2.4;
  const jump = pose === 'great' && burst < 0.5 ? 4 * Math.sin(burst * turn) : 0;
  const frame = frameAt(pose, t);
  ctx.save();
  if (pose !== 'good') ctx.translate(0, Math.round(Math.sin(t * turn / 3.6) - jump));
  ctx.drawImage(img, (frame % 3) * 96, Math.floor(frame / 3) * 96, 96, 96, 0, 0, 96, 96);
  if (pose === 'good' && t % 3.6 < 1.44) {
    const beat = (t % 3.6) % 0.48;
    if (beat >= 0.2) {
      spark(ctx, 32, 73, (beat - 0.2) * 2.7);
      spark(ctx, 64, 73, (beat - 0.2) * 2.7, '#ff458a');
    }
  }
  blink(ctx, pose, t);
  if (pose === 'point' && document.documentElement.hasAttribute('data-winter')) {
    ctx.drawImage(winterHat(), 31, 2);
  }
  if (pose === 'point') spark(ctx, 78, 51, t / 1.9);
  if (pose === 'grad') {
    const dx = (t % 3.6) * 25;
    if (dx < 12) {
      for (const x of [32, 54]) {
        for (let i = 0; i < 7; i++) {
          const offset = Math.floor(dx) - Math.floor(i / 2);
          if (offset > 0 && offset < 10) rect(ctx, '#ffffff', x + offset, 50 + i, 2);
        }
      }
    }
    spark(ctx, 83, 24, t / 2.5);
  }
  if (pose === 'great') celebrate(ctx, burst);
  ctx.restore();
  if (pose === 'secret') locks(ctx, angle, true);
  if (pose !== 'bad') {
    spark(ctx, 12, 17, t / 2.8, '#ff458a');
    spark(ctx, 87, 72, t / 2.1 + 0.3);
    spark(ctx, 7, 65, t / 2.5 + 0.7, '#7475ff');
  }
}

export function mountSigma(root: HTMLElement) {
  const img = root.querySelector('img')!;
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pose = root.dataset.sigma as SigmaPose;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame = 0;
  let previous = 0;
  let time = 0;
  let angle = 0.4;
  let boost = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (now - previous < 1000 / (pose === 'good' ? 60 : 30) - 1) return;
    const dt = previous ? Math.min((now - previous) / 1000, 0.08) : 0;
    previous = now;
    time += dt;
    angle += dt * (0.88 + boost);
    boost *= Math.exp(-dt * 2.1);
    draw(ctx, img, pose, time, angle);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!img.complete || !img.naturalWidth || !visible || document.hidden) return;
    draw(ctx, img, pose, reduced.matches ? (pose === 'good' ? 0.24 : 0.8) : time, angle);
    img.hidden = true;
    canvas.hidden = false;
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  };
  root.closest('button')?.addEventListener('click', () => {
    if (reduced.matches) {
      angle += Math.PI / 4;
      sync();
    } else {
      boost = 3;
    }
  });
  img.addEventListener('load', sync);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if (pose === 'point') document.addEventListener('sp-winter-change', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(root);
}
