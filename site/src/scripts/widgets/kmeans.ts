// Интерактивная кластеризация K-Means с областями Вороного и шагами алгоритма.
import { btn, createCanvas, el, fmtNum, makeViewport, metricCard, sliderRow } from './shared';

interface KPoint {
  x: number;
  y: number;
  cluster: number;
}

const PALETTE = ['#ff2e88', '#3157ff', '#16a34a', '#d97706', '#9333ea', '#0891b2'];

function makePresetPoints(preset: string): KPoint[] {
  const out: KPoint[] = [];
  const addBlob = (cx: number, cy: number, sx: number, sy: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.37;
      const r = 0.25 + ((i * 73) % 100) / 115;
      out.push({
        x: Math.max(-4.6, Math.min(4.6, cx + Math.cos(a) * r * sx)),
        y: Math.max(-4.6, Math.min(4.6, cy + Math.sin(a) * r * sy)),
        cluster: -1,
      });
    }
  };
  if (preset === 'stretched') {
    addBlob(-2.2, -1.5, 2.2, 0.7, 14);
    addBlob(0.2, 1.4, 2.2, 0.7, 14);
    addBlob(2.4, -1.0, 1.6, 1.0, 12);
  } else if (preset === 'corners') {
    addBlob(-2.5, -2.5, 1.3, 1.3, 10);
    addBlob(2.5, -2.5, 1.3, 1.3, 10);
    addBlob(-2.5, 2.5, 1.3, 1.3, 10);
    addBlob(2.5, 2.5, 1.3, 1.3, 10);
  } else {
    addBlob(-2.4, 2.1, 1.4, 1.3, 13);
    addBlob(2.4, 1.6, 1.5, 1.4, 13);
    addBlob(0.1, -2.3, 1.7, 1.2, 14);
  }
  return out;
}

export function mountKmeans(body: HTMLElement, cfg: Record<string, unknown>) {
  let k = Math.max(2, Math.min(6, Number(cfg.k) || 3));
  let preset = typeof cfg.preset === 'string' ? cfg.preset : 'blobs';
  let points = makePresetPoints(preset);
  let centroids: Array<[number, number]> = [];
  let prevCentroids: Array<[number, number]> = [];
  let iter = 0;
  let lastVp: ReturnType<typeof makeViewport> | null = null;

  const mIter = metricCard({ label: 'Итераций', value: '0', tone: 'blue' });
  const mInertia = metricCard({ label: 'Сумма кв. расстояний (Inertia)', value: '—', tone: 'accent' });

  const initCentroids = () => {
    centroids = Array.from({ length: k }, () => [
      Number(((Math.random() - 0.5) * 6.5).toFixed(2)),
      Number(((Math.random() - 0.5) * 6.5).toFixed(2)),
    ]);
    prevCentroids = [];
    for (const p of points) p.cluster = -1;
    iter = 0;
  };

  const assignStep = (): boolean => {
    let changed = false;
    for (const p of points) {
      let best = 0;
      let bestD = Infinity;
      centroids.forEach(([cx, cy], idx) => {
        const d = (p.x - cx) ** 2 + (p.y - cy) ** 2;
        if (d < bestD) {
          bestD = d;
          best = idx;
        }
      });
      if (p.cluster !== best) {
        p.cluster = best;
        changed = true;
      }
    }
    return changed;
  };

  const updateCentroidsStep = (): number => {
    prevCentroids = centroids.map((c) => [...c] as [number, number]);
    let maxMove = 0;
    for (let c = 0; c < k; c++) {
      const mem = points.filter((p) => p.cluster === c);
      if (mem.length === 0) continue;
      const nx = mem.reduce((s, p) => s + p.x, 0) / mem.length;
      const ny = mem.reduce((s, p) => s + p.y, 0) / mem.length;
      maxMove = Math.max(maxMove, Math.hypot(nx - centroids[c][0], ny - centroids[c][1]));
      centroids[c] = [nx, ny];
    }
    iter += 1;
    return maxMove;
  };

  function updateMetrics() {
    mIter.setValue(String(iter));
    let inertia = 0;
    let hasAssigned = false;
    for (const p of points) {
      if (p.cluster >= 0 && centroids[p.cluster]) {
        hasAssigned = true;
        const [cx, cy] = centroids[p.cluster];
        inertia += (p.x - cx) ** 2 + (p.y - cy) ** 2;
      }
    }
    mInertia.setValue(hasAssigned ? fmtNum(inertia, 1) : '—');
  }

  const canvasHandle = createCanvas(
    (w) => (w < 440 ? 240 : 295),
    ({ ctx, width, height, isCompact, colors }) => {
      const pad = 12;
      const plotW = Math.max(40, width - pad * 2);
      const plotH = Math.max(40, height - pad * 2);
      const vp = {
        padL: pad,
        padR: pad,
        padT: pad,
        padB: pad,
        plotW,
        plotH,
        toPxX: (x: number) => pad + ((x + 5) / 10) * plotW,
        toPxY: (y: number) => pad + (1 - (y + 5) / 10) * plotH,
        toMathX: (px: number) => -5 + ((px - pad) / plotW) * 10,
        toMathY: (py: number) => -5 + (1 - (py - pad) / plotH) * 10,
      };
      lastVp = vp;

      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.padL, vp.padT, vp.plotW, vp.plotH);
      ctx.clip();

      // Области Вороного мягкой штриховкой сетки (быстро на любом телефоне)
      const cell = isCompact ? 10 : 8;
      for (let py = vp.padT; py < vp.padT + vp.plotH; py += cell) {
        for (let px = vp.padL; px < vp.padL + vp.plotW; px += cell) {
          const mx = vp.toMathX(px + cell / 2);
          const my = vp.toMathY(py + cell / 2);
          let best = 0;
          let bestD = Infinity;
          for (let i = 0; i < centroids.length; i++) {
            const d = (mx - centroids[i][0]) ** 2 + (my - centroids[i][1]) ** 2;
            if (d < bestD) {
              bestD = d;
              best = i;
            }
          }
          ctx.fillStyle = PALETTE[best % PALETTE.length];
          ctx.globalAlpha = colors.isDark ? 0.14 : 0.11;
          ctx.fillRect(px, py, Math.min(cell, vp.padL + vp.plotW - px), Math.min(cell, vp.padT + vp.plotH - py));
        }
      }
      ctx.globalAlpha = 1;

      // Следы движения центроидов
      prevCentroids.forEach(([px0, py0], idx) => {
        const [cx, cy] = centroids[idx];
        ctx.save();
        ctx.strokeStyle = PALETTE[idx % PALETTE.length];
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(vp.toPxX(px0), vp.toPxY(py0));
        ctx.lineTo(vp.toPxX(cx), vp.toPxY(cy));
        ctx.stroke();
        ctx.restore();
      });

      // Точки данных
      for (const p of points) {
        ctx.fillStyle = p.cluster >= 0 ? PALETTE[p.cluster % PALETTE.length] : colors.muted;
        ctx.strokeStyle = colors.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(vp.toPxX(p.x), vp.toPxY(p.y), 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Центроиды (крест + квадрат)
      centroids.forEach(([cx, cy], idx) => {
        const x = vp.toPxX(cx);
        const y = vp.toPxY(cy);
        ctx.fillStyle = PALETTE[idx % PALETTE.length];
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.fillRect(x - 8, y - 8, 16, 16);
        ctx.strokeRect(x - 8, y - 8, 16, 16);
      });

      ctx.restore();
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(vp.padL, vp.padT, vp.plotW, vp.plotH);
    },
    { draggable: false, ariaLabel: 'Песочница K-Means' },
  );

  canvasHandle.canvas.addEventListener('pointerdown', (e) => {
    if (!lastVp) return;
    const r = canvasHandle.canvas.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    if (px < lastVp.padL || px > lastVp.padL + lastVp.plotW || py < lastVp.padT || py > lastVp.padT + lastVp.plotH) return;
    const mx = Math.max(-4.75, Math.min(4.75, lastVp.toMathX(px)));
    const my = Math.max(-4.75, Math.min(4.75, lastVp.toMathY(py)));
    points.push({ x: mx, y: my, cluster: -1 });
    assignStep();
    updateMetrics();
    canvasHandle.redraw();
  });

  const sK = sliderRow({
    label: 'Число кластеров K',
    min: 2,
    max: 6,
    step: 1,
    value: k,
    formatValue: (v) => String(v),
    onInput: (v) => {
      k = v;
      initCentroids();
      assignStep();
      updateMetrics();
      canvasHandle.redraw();
    },
  });

  initCentroids();
  assignStep();
  updateMetrics();

  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Нажимайте на график, чтобы добавить точки. Можно шагать вручную или сразу запустить до сходимости:',
    }),
    canvasHandle.wrap,
    sK.row,
    el('div', { className: 'sp-btn-row' }, [
      btn('1. Назначить', {
        className: 'sm',
        onClick: () => {
          assignStep();
          updateMetrics();
          canvasHandle.redraw();
        },
      }),
      btn('2. Сдвинуть центроиды', {
        className: 'sm',
        onClick: () => {
          updateCentroidsStep();
          assignStep();
          updateMetrics();
          canvasHandle.redraw();
        },
      }),
      btn('До сходимости', {
        className: 'sm primary',
        onClick: () => {
          for (let step = 0; step < 25; step++) {
            assignStep();
            if (updateCentroidsStep() < 1e-4) break;
          }
          assignStep();
          updateMetrics();
          canvasHandle.redraw();
        },
      }),
      btn('Новые центроиды', {
        className: 'sm',
        onClick: () => {
          initCentroids();
          assignStep();
          updateMetrics();
          canvasHandle.redraw();
        },
      }),
      btn('Сбросить точки', {
        className: 'sm',
        onClick: () => {
          points = makePresetPoints(preset);
          initCentroids();
          assignStep();
          updateMetrics();
          canvasHandle.redraw();
        },
      }),
    ]),
    el('div', { className: 'sp-metrics' }, [mIter.card, mInertia.card]),
  );
}
