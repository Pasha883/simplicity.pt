// Симулятор RL (Урок 3в): Принц, драконы, сокровище, ручная игра, Q-Learning и reward hacking.
import { btn, el, fmtNum, metricCard, sliderRow } from './shared';

const SIZE = 5;
const START: [number, number] = [SIZE - 1, 0]; // нижний левый угол (row 4, col 0)
const GOAL: [number, number] = [0, SIZE - 1]; // верхний правый угол (row 0, col 4)
const ACTIONS: Array<[number, number, string]> = [
  [-1, 0, '↑'],
  [0, 1, '→'],
  [1, 0, '↓'],
  [0, -1, '←'],
];

const keyOf = (r: number, c: number) => `${r},${c}`;

export function mountRlGrid(body: HTMLElement, cfg: Record<string, unknown>) {
  const defaultDragons = [
    [1, 2],
    [2, 1],
    [3, 3],
  ];
  const rawDragons = Array.isArray(cfg.dragons) ? cfg.dragons : defaultDragons;
  const dragons = new Set<string>();
  for (const d of rawDragons) {
    if (Array.isArray(d) && d.length >= 2) {
      const k = keyOf(Number(d[0]), Number(d[1]));
      if (k !== keyOf(...START) && k !== keyOf(...GOAL)) dragons.add(k);
    }
  }

  let rewardGoal = 100;
  let rewardDragon = -100;
  let rewardStep = typeof cfg.stepPenalty === 'number' ? cfg.stepPenalty : -1;

  let prince: [number, number] = [...START];
  let totalReward = 0;
  let steps = 0;
  let episodeDone = false;
  let showQ = false;
  let episodesTrained = 0;
  let trail = new Set<string>([keyOf(...START)]);
  let playTimer = 0;

  // Табличный Q[r][c][a]
  const Q: number[][][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => [0, 0, 0, 0]),
  );

  const resetQ = () => {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) Q[r][c].fill(0);
    }
    episodesTrained = 0;
  };

  const statusPill = el('span', { className: 'sp-pill', text: 'Дойдите до клада вручную или обучите агента' });
  const mReward = metricCard({ label: 'Суммарная награда', value: '0', tone: 'accent' });
  const mSteps = metricCard({ label: 'Шагов / Эпизодов Q', value: '0 / 0', tone: 'blue' });
  const gridEl = el('div', { className: 'sp-rl-grid' });

  function stepEnv(state: [number, number], actionIdx: number): { next: [number, number]; reward: number; done: boolean; outcome: 'goal' | 'dragon' | 'step' } {
    const [dr, dc] = ACTIONS[actionIdx];
    const nr = Math.max(0, Math.min(SIZE - 1, state[0] + dr));
    const nc = Math.max(0, Math.min(SIZE - 1, state[1] + dc));
    const k = keyOf(nr, nc);
    if (k === keyOf(...GOAL)) return { next: [nr, nc], reward: rewardGoal, done: true, outcome: 'goal' };
    if (dragons.has(k)) return { next: [nr, nc], reward: rewardDragon, done: true, outcome: 'dragon' };
    return { next: [nr, nc], reward: rewardStep, done: false, outcome: 'step' };
  }

  function trainEpisodes(count: number) {
    const alpha = 0.25;
    const gamma = 0.92;
    const eps = 0.22;
    for (let ep = 0; ep < count; ep++) {
      let s: [number, number] = [...START];
      for (let t = 0; t < 60; t++) {
        const [r, c] = s;
        let aIdx = 0;
        if (Math.random() < eps) {
          aIdx = Math.floor(Math.random() * 4);
        } else {
          const vals = Q[r][c];
          const maxV = Math.max(...vals);
          const bests = vals.map((v, i) => (v === maxV ? i : -1)).filter((i) => i >= 0);
          aIdx = bests[Math.floor(Math.random() * bests.length)];
        }
        const { next, reward, done } = stepEnv(s, aIdx);
        const nextMax = done ? 0 : Math.max(...Q[next[0]][next[1]]);
        Q[r][c][aIdx] += alpha * (reward + gamma * nextMax - Q[r][c][aIdx]);
        s = next;
        if (done) break;
      }
      episodesTrained += 1;
    }
  }

  function renderGrid() {
    mReward.setValue(fmtNum(totalReward, 0));
    mSteps.setValue(`${steps} / ${episodesTrained}`);

    const cells: HTMLElement[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const k = keyOf(r, c);
        const isPrince = prince[0] === r && prince[1] === c;
        const isGoal = r === GOAL[0] && c === GOAL[1];
        const isDragon = dragons.has(k);
        const cls = ['sp-rl-cell'];
        if (isPrince) cls.push('has-prince');
        if (isGoal) cls.push('has-treasure');
        if (isDragon) cls.push('has-dragon');
        if (trail.has(k) && !isPrince && !isGoal && !isDragon) cls.push('on-trail');

        let ico = '';
        if (isPrince) ico = '🤴';
        else if (isGoal) ico = '💎';
        else if (isDragon) ico = '🐉';
        else if (showQ) {
          const vals = Q[r][c];
          const maxV = Math.max(...vals);
          if (maxV !== 0 || Math.min(...vals) !== 0) {
            ico = ACTIONS[vals.indexOf(maxV)][2];
          }
        }

        const cell = el('button', {
          className: cls.join(' '),
          attrs: {
            type: 'button',
            'aria-label': `Клетка ${r + 1},${c + 1}${isDragon ? ' дракон' : isGoal ? ' клад' : ''}`,
          },
        });
        if (ico) cell.append(el('span', { className: 'sp-rl-ico', text: ico }));
        if (showQ && !isGoal && !isDragon) {
          const bestQ = Math.max(...Q[r][c]);
          cell.append(el('span', { className: 'sp-rl-q', text: fmtNum(bestQ, 0) }));
        }
        cell.addEventListener('click', () => {
          if (k === keyOf(...START) || k === keyOf(...GOAL)) return;
          if (dragons.has(k)) dragons.delete(k);
          else dragons.add(k);
          renderGrid();
        });
        cells.push(cell);
      }
    }
    gridEl.replaceChildren(...cells);
  }

  function resetEpisode() {
    clearInterval(playTimer);
    prince = [...START];
    totalReward = 0;
    steps = 0;
    episodeDone = false;
    trail = new Set([keyOf(...START)]);
    statusPill.className = 'sp-pill';
    statusPill.textContent = 'Дойдите до клада и не попадитесь дракону';
    renderGrid();
  }

  function moveManual(actionIdx: number) {
    if (episodeDone) return;
    const { next, reward, done, outcome } = stepEnv(prince, actionIdx);
    prince = next;
    totalReward += reward;
    steps += 1;
    trail.add(keyOf(...next));
    if (done) {
      episodeDone = true;
      statusPill.className = `sp-pill ${outcome === 'goal' ? 'ok' : 'warn'}`;
      statusPill.textContent = outcome === 'goal' ? `Клад найден! Итог: ${totalReward}` : `Дракон съел принца (${totalReward})!`;
    } else if (steps >= 50) {
      statusPill.className = 'sp-pill warn';
      statusPill.textContent = `Слишком долго (${steps} шагов)!`;
    }
    renderGrid();
  }

  const dpad = el('div', { className: 'sp-rl-dpad' }, [
    btn('↑', { className: 'sp-rl-up', onClick: () => moveManual(0) }),
    btn('←', { className: 'sp-rl-left', onClick: () => moveManual(3) }),
    btn('↓', { className: 'sp-rl-down', onClick: () => moveManual(2) }),
    btn('→', { className: 'sp-rl-right', onClick: () => moveManual(1) }),
  ]);

  const btnEp1 = btn('+1 эп.', {
    className: 'sm mono',
    onClick: () => {
      trainEpisodes(1);
      showQ = true;
      renderGrid();
    },
  });
  const btnEp100 = btn('+100 эп. Q', {
    className: 'sm primary',
    onClick: () => {
      trainEpisodes(100);
      showQ = true;
      renderGrid();
    },
  });
  const btnRunPolicy = btn('Прогнать агента', {
    className: 'sm',
    onClick: () => {
      resetEpisode();
      if (episodesTrained === 0) trainEpisodes(120);
      showQ = true;
      renderGrid();
      playTimer = window.setInterval(() => {
        if (episodeDone || steps >= 25) {
          clearInterval(playTimer);
          if (!episodeDone && rewardStep > 0) {
            statusPill.className = 'sp-pill warn';
            statusPill.textContent = 'Лазейка найдена: агент фармит шаги вместо клада!';
          }
          return;
        }
        const vals = Q[prince[0]][prince[1]];
        const bestA = vals.indexOf(Math.max(...vals));
        moveManual(bestA);
      }, 210);
    },
  });
  const btnToggleQ = btn('Стрелки Q', {
    className: 'sm',
    onClick: () => {
      showQ = !showQ;
      btnToggleQ.classList.toggle('active', showQ);
      renderGrid();
    },
  });
  const btnResetAll = btn('Сброс', {
    className: 'sm',
    onClick: () => {
      resetQ();
      showQ = false;
      btnToggleQ.classList.remove('active');
      resetEpisode();
    },
  });

  const sGoal = sliderRow({
    label: 'Клад 💎',
    min: 10,
    max: 200,
    step: 10,
    value: rewardGoal,
    formatValue: (v) => `+${v}`,
    onInput: (v) => {
      rewardGoal = v;
    },
  });
  const sDragon = sliderRow({
    label: 'Дракон 🐉',
    min: -200,
    max: -10,
    step: 10,
    value: rewardDragon,
    formatValue: (v) => String(v),
    onInput: (v) => {
      rewardDragon = v;
    },
  });
  const sStep = sliderRow({
    label: 'Награда за шаг',
    min: -5,
    max: 5,
    step: 1,
    value: rewardStep,
    formatValue: (v) => (v > 0 ? `+${v} (хак!)` : String(v)),
    onInput: (v) => {
      rewardStep = v;
    },
  });

  renderGrid();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Клик по клетке ставит или убирает дракона. Поставьте «Награда за шаг = +2», нажмите «+100 эп. Q» и «Прогнать агента»: принц найдёт лазейку и забьёт на клад.',
    }),
    el('div', { className: 'sp-rl-layout' }, [
      el('div', { className: 'sp-rl-board-col' }, [gridEl, statusPill]),
      el('div', { className: 'sp-rl-side' }, [
        dpad,
        el('div', { className: 'sp-btn-row' }, [btnEp1, btnEp100, btnRunPolicy, btnToggleQ, btnResetAll]),
        el('div', { className: 'sp-slider-grid' }, [sGoal.row, sDragon.row, sStep.row]),
      ]),
    ]),
    el('div', { className: 'sp-metrics' }, [mReward.card, mSteps.card]),
  );
}
