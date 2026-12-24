// Интерактивное проклятие размерности (d = 1..50): исчезновение объёма шара и сближение всех расстояний.
import { createCanvas, el, fmtNum, metricCard, sliderRow } from './shared';

function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.9999999999998099, 676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
    12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = p[0];
  for (let i = 1; i < p.length; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// Отношение объёма вписанного d-мерного шара (r=0.5) к объёму единичного куба [0,1]^d
function sphereCubeRatio(d: number): number {
  const logV = (d / 2) * Math.log(Math.PI) - logGamma(d / 2 + 1) - d * Math.log(2);
  return Math.exp(logV);
}

function sampleDistanceStats(d: number): { bins: number[]; ratioMinMax: number } {
  const n = 140;
  const pts: number[][] = Array.from({ length: n }, () =>
    Array.from({ length: d }, () => Math.random()),
  );
  const dists: number[] = [];
  let dMin = Infinity;
  let dMax = 0;
  const maxD = Math.sqrt(d);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < Math.min(n, i + 25); j++) {
      let s = 0;
      for (let k = 0; k < d; k++) {
        const diff = pts[i][k] - pts[j][k];
        s += diff * diff;
      }
      const dist = Math.sqrt(s) / maxD; // нормируем на диагональ куба sqrt(d)
      dists.push(dist);
      if (dist < dMin) dMin = dist;
      if (dist > dMax) dMax = dist;
    }
  }
  const BINS = 20;
  const bins = new Array(BINS).fill(0);
  for (const dist of dists) {
    const idx = Math.min(BINS - 1, Math.floor(dist * BINS));
    bins[idx] += 1;
  }
  const peak = Math.max(1, ...bins);
  return {
    bins: bins.map((b) => b / peak),
    ratioMinMax: dMax > 1e-6 ? dMin / dMax : 1,
  };
}

export function mountCurseDim(body: HTMLElement, cfg: Record<string, unknown>) {
  let d = Math.max(1, Math.min(50, Math.round(Number(cfg.d) || 3)));
  let stats = sampleDistanceStats(d);

  const mVol = metricCard({ label: 'Доля шара внутри куба', value: '—', tone: 'accent' });
  const mRatio = metricCard({ label: 'Отношение d_min / d_max', value: '—', tone: 'blue' });
  const mSamples = metricCard({ label: 'Объектов для покрытия (10^d)', value: '—', tone: 'gold', spanSm2: true });

  const updateMetrics = () => {
    const ratio = sphereCubeRatio(d);
    mVol.setValue(ratio >= 0.001 ? `${fmtNum(ratio * 100, 2)}%` : `${(ratio * 100).toExponential(1)}%`);
    mRatio.setValue(`${fmtNum(stats.ratioMinMax, 2)} (все ≈ равны при → 1)`);
    mSamples.setValue(d <= 6 ? `10^${d} (${Math.pow(10, d).toLocaleString('ru-RU')})` : `10^${d} (уже не посчитать)`);
  };

  const volCanvas = createCanvas(
    (w) => (w < 400 ? 185 : 210),
    ({ ctx, width, height, isCompact, colors }) => {
      const ratio = sphereCubeRatio(d);
      const pad = 16;
      const box = Math.min(width - pad * 2, height - 48);
      const x0 = (width - box) / 2;
      const y0 = 14;

      // Куб [0,1]^d (квадратная проекция) и доля объёма вписанного шара
      ctx.fillStyle = colors.accentSoft;
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      ctx.fillRect(x0, y0, box, box);
      ctx.strokeRect(x0, y0, box, box);

      const radius = (box / 2) * Math.max(0.03, Math.sqrt(ratio));
      ctx.fillStyle = colors.accent2;
      ctx.beginPath();
      ctx.arc(x0 + box / 2, y0 + box / 2, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = colors.fg;
      ctx.font = `bold ${isCompact ? 10.5 : 12}px JetBrains Mono, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`d = ${d}: центр (шар) vs углы (куб)`, width / 2, y0 + box + 10);
    },
    { draggable: false, ariaLabel: 'Доля шара в кубе' },
  );

  const histCanvas = createCanvas(
    (w) => (w < 400 ? 185 : 210),
    ({ ctx, width, height, colors }) => {
      const padL = 16;
      const padR = 16;
      const padT = 16;
      const padB = 34;
      const plotW = width - padL - padR;
      const plotH = height - padT - padB;
      const barW = plotW / stats.bins.length;

      stats.bins.forEach((hFrac, idx) => {
        const bh = hFrac * plotH;
        const bx = padL + idx * barW + 1;
        const by = padT + plotH - bh;
        ctx.fillStyle = colors.accent;
        ctx.fillRect(bx, by, Math.max(2, barW - 2), bh);
      });

      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      ctx.fillStyle = colors.muted;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('0 (близко)', padL, padT + plotH + 8);
      ctx.textAlign = 'right';
      ctx.fillText('√d (далеко)', padL + plotW, padT + plotH + 8);
    },
    { draggable: false, ariaLabel: 'Гистограмма расстояний в d измерениях' },
  );

  const sDim = sliderRow({
    label: 'Размерность d (признаков)',
    min: 1,
    max: 50,
    step: 1,
    value: d,
    formatValue: (v) => `${v}D`,
    onInput: (v) => {
      d = v;
      stats = sampleDistanceStats(d);
      updateMetrics();
      volCanvas.redraw();
      histCanvas.redraw();
    },
  });

  updateMetrics();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Увеличивайте размерность d: объём уходит в «углы» куба, а расстояния между точками сбиваются в узкий пик.',
    }),
    sDim.row,
    el('div', { className: 'sp-two-col' }, [volCanvas.wrap, histCanvas.wrap]),
    el('div', { className: 'sp-metrics' }, [mVol.card, mRatio.card, mSamples.card]),
  );
}
