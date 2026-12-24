// Единый реестр интерактивных виджетов simplicity.pt, безопасный парсер конфигов
// из Markdown (```interactive / ```widget / ```sandbox) и движок безопасного вычисления формул.
// Файл не содержит относительных импортов и не использует enum, чтобы запускаться
// напрямую в Node 22+ для CLI-проверки уроков (npm run check:widgets).

export type WidgetType =
  | 'linreg-1d'
  | 'vector-2d'
  | 'matmul'
  | 'limit-explorer'
  | 'rl-grid'
  | 'kmeans'
  | 'curse-dim'
  | 'overfit'
  | 'function-plot'
  | 'two-pointers'
  | 'quiz'
  | 'py-code';

export type WidgetCategory = 'ml' | 'math' | 'algo' | 'universal';

export interface WidgetParamDoc {
  name: string;
  desc: string;
  defaultVal?: string;
}

export interface WidgetSpec {
  type: WidgetType;
  exe: string;
  defaultTitle: string;
  defaultBadge?: string;
  category: WidgetCategory;
  summary: string;
  params: WidgetParamDoc[];
  snippet: string;
}

export interface ParsedWidgetOk {
  ok: true;
  type: WidgetType;
  exe: string;
  title: string;
  badge: string;
  summary: string;
  open: boolean;
  config: Record<string, unknown>;
}

export interface ParsedWidgetErr {
  ok: false;
  error: string;
  rawType?: string;
}

export type ParsedWidgetResult = ParsedWidgetOk | ParsedWidgetErr;

export const WIDGET_SPECS: Record<WidgetType, WidgetSpec> = {
  'linreg-1d': {
    type: 'linreg-1d',
    exe: 'linreg_1d.exe',
    defaultTitle: 'Подбор прямой y = kx + b',
    category: 'ml',
    summary: 'Можно покрутить наклон k и смещение b руками, подвигать точки и сравнить с оптимальной прямой.',
    params: [
      { name: 'points', desc: 'Массив точек [[x, y], ...]', defaultVal: 'дома из урока 4' },
      { name: 'queryX', desc: 'Точка X для живого прогноза', defaultVal: '253' },
      { name: 'xLabel', desc: 'Подпись оси X', defaultVal: 'Площадь (м²)' },
      { name: 'yLabel', desc: 'Подпись оси Y', defaultVal: 'Цена ($k)' },
      { name: 'k', desc: 'Начальный наклон k', defaultVal: '1.2' },
      { name: 'b', desc: 'Начальное смещение b', defaultVal: '80' },
    ],
    snippet: [
      '```interactive',
      'type: linreg-1d',
      'title: Попробуйте провести прямую сами',
      'queryX: 253',
      'xLabel: Площадь (м²)',
      'yLabel: Цена ($k)',
      'points: [[100, 200], [150, 309], [200, 421], [301, 503]]',
      '```',
    ].join('\n'),
  },
  'vector-2d': {
    type: 'vector-2d',
    exe: 'vector_2d.exe',
    defaultTitle: 'Векторы на плоскости',
    category: 'math',
    summary: 'Стрелки a и b можно таскать прямо на графике: проверить сложение, линейную комбинацию или скалярное произведение.',
    params: [
      { name: 'mode', desc: 'combo | add | dot', defaultVal: 'combo' },
      { name: 'a', desc: 'Начальный вектор a [x, y]', defaultVal: '[2, 3]' },
      { name: 'b', desc: 'Начальный вектор b [x, y]', defaultVal: '[4, 1]' },
      { name: 'alpha', desc: 'Коэффициент α (для combo)', defaultVal: '2' },
      { name: 'beta', desc: 'Коэффициент β (для combo)', defaultVal: '1' },
    ],
    snippet: [
      '```interactive',
      'type: vector-2d',
      'title: Потаскайте векторы a и b по графику',
      'mode: combo',
      'a: [2, 3]',
      'b: [4, 1]',
      'alpha: 2',
      'beta: 1',
      '```',
    ].join('\n'),
  },
  matmul: {
    type: 'matmul',
    exe: 'matmul.exe',
    defaultTitle: 'Умножение матриц и веса модели',
    category: 'math',
    summary: 'Покрутите веса w и смещение b — сразу видно, как пересчитывается X·w + b для каждой квартиры.',
    params: [
      { name: 'mode', desc: 'moscow | basic', defaultVal: 'moscow' },
      { name: 'a', desc: 'Матрица A (для mode: basic)', defaultVal: '[[1, 2], [3, 4]]' },
      { name: 'b', desc: 'Матрица B (для mode: basic)', defaultVal: '[[5], [6]]' },
    ],
    snippet: [
      '```interactive',
      'type: matmul',
      'title: Подбор весов для 3 московских квартир',
      'mode: moscow',
      '```',
    ].join('\n'),
  },
  'limit-explorer': {
    type: 'limit-explorer',
    exe: 'limits.exe',
    defaultTitle: 'Приближение к пределу',
    category: 'math',
    summary: 'Подходите к нужной точке слева и справа и смотрите, куда уползает значение f(x).',
    params: [
      { name: 'preset', desc: 'hole | inv | sinc | homework', defaultVal: 'hole' },
      { name: 'expr', desc: 'Своя формула от x (опционально)', defaultVal: '(x^2 - 1) / (x - 1)' },
      { name: 'x0', desc: 'Точка стремления x₀', defaultVal: '1' },
      { name: 'limitVal', desc: 'Значение предела (если существует)', defaultVal: '2' },
    ],
    snippet: [
      '```interactive',
      'type: limit-explorer',
      'title: Подбираемся к дырке (1; 2)',
      'preset: hole',
      '```',
    ].join('\n'),
  },
  'rl-grid': {
    type: 'rl-grid',
    exe: 'rl_prince.exe',
    defaultTitle: 'Принц, драконы и сокровище',
    category: 'ml',
    summary: 'Поле из урока: можно походить вручную, обучить простого агента и сломать систему наград.',
    params: [
      { name: 'dragons', desc: 'Клетки драконов [[row, col], ...]', defaultVal: '[[1, 2], [2, 1], [3, 3]]' },
      { name: 'stepPenalty', desc: 'Награда за каждый шаг', defaultVal: '-1' },
    ],
    snippet: [
      '```interactive',
      'type: rl-grid',
      'title: Принц и система наград',
      '```',
    ].join('\n'),
  },
  kmeans: {
    type: 'kmeans',
    exe: 'kmeans.exe',
    defaultTitle: 'Кластеризация K-Means',
    category: 'ml',
    summary: 'Ставьте свои точки на поле, меняйте число кластеров K и смотрите по шагам, как двигаются центроиды.',
    params: [
      { name: 'k', desc: 'Число кластеров (2..6)', defaultVal: '3' },
      { name: 'preset', desc: 'blobs | stretched | corners', defaultVal: 'blobs' },
    ],
    snippet: [
      '```interactive',
      'type: kmeans',
      'title: Кластеризация K-Means по шагам',
      'k: 3',
      'preset: blobs',
      '```',
    ].join('\n'),
  },
  'curse-dim': {
    type: 'curse-dim',
    exe: 'curse_dim.exe',
    defaultTitle: 'Проклятие размерности (d = 1..50)',
    category: 'ml',
    summary: 'Ползунок размерности: видно, как быстро сжимается шар внутри куба и как выравниваются расстояния между точками.',
    params: [
      { name: 'd', desc: 'Начальная размерность (1..50)', defaultVal: '3' },
    ],
    snippet: [
      '```interactive',
      'type: curse-dim',
      'title: Что происходит при росте размерности d',
      'd: 3',
      '```',
    ].join('\n'),
  },
  overfit: {
    type: 'overfit',
    exe: 'overfit.exe',
    defaultTitle: 'Обучение и переобучение',
    category: 'ml',
    summary: 'Меняйте степень полинома и шум: сразу видно, когда модель запоминает лишнее вместо закономерности.',
    params: [
      { name: 'degree', desc: 'Степень полинома (1..9)', defaultVal: '3' },
      { name: 'noise', desc: 'Уровень шума (0.05..0.6)', defaultVal: '0.22' },
    ],
    snippet: [
      '```interactive',
      'type: overfit',
      'title: Обучение vs переобучение на точках',
      'degree: 3',
      'noise: 0.22',
      '```',
    ].join('\n'),
  },
  'function-plot': {
    type: 'function-plot',
    exe: 'plotter.exe',
    defaultTitle: 'График функции',
    category: 'math',
    summary: 'График произвольной формулы с ползунками параметров и опциональной секущей.',
    params: [
      { name: 'expr', desc: 'Формула f(x) (+ параметры)', defaultVal: 'a * x^2 + b * x + c' },
      { name: 'expr2', desc: 'Вторая кривая g(x) (опц.)', defaultVal: '' },
      { name: 'xRange', desc: '[minX, maxX]', defaultVal: '[-5, 5]' },
      { name: 'yRange', desc: '[minY, maxY]', defaultVal: '[-6, 10]' },
      { name: 'params', desc: 'Список ползунков [{name, label, min, max, step, value}]', defaultVal: '[]' },
      { name: 'secant', desc: '{ x0Param, hParam } для секущей', defaultVal: '' },
    ],
    snippet: [
      '```interactive',
      'type: function-plot',
      'title: Парабола y = a·x² + b·x + c',
      'expr: a * x^2 + b * x + c',
      'xRange: [-5, 5]',
      'yRange: [-6, 10]',
      'params:',
      '  - { "name": "a", "label": "a", "min": -2, "max": 2, "step": 0.1, "value": 1 }',
      '  - { "name": "b", "label": "b", "min": -4, "max": 4, "step": 0.2, "value": 0 }',
      '  - { "name": "c", "label": "c", "min": -4, "max": 4, "step": 0.2, "value": 0 }',
      '```',
    ].join('\n'),
  },
  'two-pointers': {
    type: 'two-pointers',
    exe: 'two_pointers.exe',
    defaultTitle: 'Два указателя: окно без повторов',
    category: 'algo',
    summary: 'Пошаговый прогон ind1, ind2 и множества in_use на своей строке.',
    params: [
      { name: 'text', desc: 'Начальная строка', defaultVal: 'abcbacbb' },
    ],
    snippet: [
      '```interactive',
      'type: two-pointers',
      'title: Пошаговый разбор двух указателей',
      'text: abcbacbb',
      '```',
    ].join('\n'),
  },
  quiz: {
    type: 'quiz',
    exe: 'quiz_check.exe',
    defaultTitle: 'Небольшая проверка',
    defaultBadge: 'практика',
    category: 'universal',
    summary: 'Пара вопросов по теме, чтобы сразу проверить, улеглось ли прочитанное.',
    params: [
      { name: 'id', desc: 'Уникальный ID для сохранения в localStorage', defaultVal: 'quiz-1' },
      { name: 'questions', desc: 'Список вопросов (options + correct или numeric answer)', defaultVal: '[]' },
    ],
    snippet: [
      '```interactive',
      'type: quiz',
      'id: demo-quiz',
      'title: Проверьте себя по уроку',
      'questions:',
      '  - prompt: Вопрос с выбором ответа?',
      '    options:',
      '      - Верный вариант',
      '      - Хитрый неверный вариант',
      '    correct: 0',
      '    explanation: Короткое объяснение, почему именно так.',
      '  - prompt: Чему равно 2 + 2 * 2?',
      '    kind: numeric',
      '    answer: 6',
      '    hint: Сначала умножение!',
      '    explanation: 2 + 4 = 6.',
      '```',
    ].join('\n'),
  },
  'py-code': {
    type: 'py-code',
    exe: 'python.exe',
    defaultTitle: 'Песочница Python',
    defaultBadge: 'python',
    category: 'algo',
    summary: 'Можно менять код и сразу запускать (поддерживаются numpy и pandas).',
    params: [
      { name: 'packages', desc: 'Список пакетов: [numpy, pandas]', defaultVal: '[]' },
      { name: 'code', desc: 'Стартовый Python-код (поддерживает блок code: |)', defaultVal: '' },
      { name: 'setup', desc: 'Невидимая подготовка данных (setup: |)', defaultVal: '' },
      { name: 'tests', desc: 'Необязательные автотесты через __sp_check', defaultVal: '' },
      { name: 'hint', desc: 'Подсказка под редактором (опционально)', defaultVal: '' },
    ],
    snippet: [
      '```interactive',
      'type: py-code',
      'title: Запустите и покрутите пример на NumPy',
      'packages: [numpy]',
      'code: |',
      '  import numpy as np',
      '  x = np.array([1, 2, 3, 4])',
      '  print("Среднее:", x.mean())',
      '```',
    ].join('\n'),
  },
};

export const WIDGET_LIST: WidgetSpec[] = Object.values(WIDGET_SPECS);

// ---------------- Безопасный парсер и вычислитель математических выражений (без eval) ----------------

type ExprToken =
  | { kind: 'num'; val: number }
  | { kind: 'id'; val: string }
  | { kind: 'op'; val: string }
  | { kind: 'paren'; val: '(' | ')' }
  | { kind: 'comma' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (a) => Math.sin(a),
  cos: (a) => Math.cos(a),
  tan: (a) => Math.tan(a),
  abs: (a) => Math.abs(a),
  sqrt: (a) => (a < 0 ? NaN : Math.sqrt(a)),
  exp: (a) => Math.exp(a),
  log: (a) => (a <= 0 ? NaN : Math.log10(a)),
  ln: (a) => (a <= 0 ? NaN : Math.log(a)),
  floor: (a) => Math.floor(a),
  ceil: (a) => Math.ceil(a),
  max: (...args) => Math.max(...args),
  min: (...args) => Math.min(...args),
};

function tokenizeExpr(raw: string): ExprToken[] {
  const s = raw.replace(/·/g, '*').replace(/−/g, '-');
  const tokens: ExprToken[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && i + 1 < s.length && /\d/.test(s[i + 1]))) {
      let j = i;
      while (j < s.length && /[\d.]/.test(s[j])) j++;
      if ((s[j] === 'e' || s[j] === 'E') && j + 1 < s.length && /[+\-\d]/.test(s[j + 1])) {
        j++;
        if (s[j] === '+' || s[j] === '-') j++;
        while (j < s.length && /\d/.test(s[j])) j++;
      }
      const val = Number(s.slice(i, j));
      if (!Number.isFinite(val)) throw new Error(`Некорректное число "${s.slice(i, j)}"`);
      tokens.push({ kind: 'num', val });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++;
      tokens.push({ kind: 'id', val: s.slice(i, j) });
      i = j;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ kind: 'op', val: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ kind: 'paren', val: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma' });
      i++;
      continue;
    }
    throw new Error(`Недопустимый символ "${ch}" в формуле`);
  }
  return tokens;
}

export type CompiledExpr = (vars: Record<string, number>) => number;

export function compileSafeExpr(expr: string): CompiledExpr {
  const trimmed = String(expr ?? '').trim();
  if (!trimmed) throw new Error('Пустая формула');
  const tokens = tokenizeExpr(trimmed);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): CompiledExpr {
    let left = parseTerm();
    while (peek()?.kind === 'op' && ((peek() as { kind: 'op'; val: string }).val === '+' || (peek() as { kind: 'op'; val: string }).val === '-')) {
      const op = (consume() as { kind: 'op'; val: string }).val;
      const right = parseTerm();
      const prev = left;
      left = op === '+' ? (v) => prev(v) + right(v) : (v) => prev(v) - right(v);
    }
    return left;
  }

  function parseTerm(): CompiledExpr {
    let left = parseUnary();
    while (peek()?.kind === 'op' && ((peek() as { kind: 'op'; val: string }).val === '*' || (peek() as { kind: 'op'; val: string }).val === '/')) {
      const op = (consume() as { kind: 'op'; val: string }).val;
      const right = parseUnary();
      const prev = left;
      left =
        op === '*'
          ? (v) => prev(v) * right(v)
          : (v) => {
              const d = right(v);
              return Math.abs(d) < 1e-12 ? NaN : prev(v) / d;
            };
    }
    return left;
  }

  function parseUnary(): CompiledExpr {
    const t = peek();
    if (t?.kind === 'op' && (t.val === '+' || t.val === '-')) {
      consume();
      const inner = parseUnary();
      return t.val === '-' ? (v) => -inner(v) : inner;
    }
    return parsePower();
  }

  function parsePower(): CompiledExpr {
    const base = parseAtom();
    const t = peek();
    if (t?.kind === 'op' && t.val === '^') {
      consume();
      const exp = parseUnary();
      return (v) => Math.pow(base(v), exp(v));
    }
    return base;
  }

  function parseAtom(): CompiledExpr {
    const t = peek();
    if (!t) throw new Error('Неожиданный конец формулы');
    if (t.kind === 'num') {
      consume();
      const c = t.val;
      return () => c;
    }
    if (t.kind === 'paren' && t.val === '(') {
      consume();
      const inner = parseExpr();
      const close = consume();
      if (close?.kind !== 'paren' || close.val !== ')') {
        throw new Error('Ожидалась закрывающая скобка ")"');
      }
      return inner;
    }
    if (t.kind === 'id') {
      consume();
      const name = t.val;
      const next = peek();
      if (next?.kind === 'paren' && next.val === '(') {
        consume();
        const fn = FUNCTIONS[name.toLowerCase()];
        if (!fn) throw new Error(`Неизвестная функция "${name}"`);
        const args: CompiledExpr[] = [];
        if (!(peek()?.kind === 'paren' && (peek() as { kind: 'paren'; val: string }).val === ')')) {
          args.push(parseExpr());
          while (peek()?.kind === 'comma') {
            consume();
            args.push(parseExpr());
          }
        }
        const close = consume();
        if (close?.kind !== 'paren' || close.val !== ')') {
          throw new Error(`Ожидалась ")" после аргументов "${name}"`);
        }
        if (args.length === 0) throw new Error(`Функция "${name}" требует хотя бы 1 аргумент`);
        return (v) => fn(...args.map((a) => a(v)));
      }
      const lower = name.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        const c = CONSTANTS[lower];
        return () => c;
      }
      return (v) => (Object.prototype.hasOwnProperty.call(v, name) ? v[name] : NaN);
    }
    throw new Error(`Неожиданный токен в формуле`);
  }

  const fn = parseExpr();
  if (pos !== tokens.length) {
    throw new Error('Лишние символы в конце формулы');
  }
  return fn;
}

export function evalSafeExpr(expr: string, vars: Record<string, number>): number {
  try {
    return compileSafeExpr(expr)(vars);
  } catch {
    return NaN;
  }
}

// ---------------- Парсер YAML-подобного и JSON-формата внутри ```interactive ----------------

function parseScalar(rawVal: string): unknown {
  const v = rawVal.trim();
  if (v === '') return '';
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null') return null;
  if (/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v)) return Number(v);
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    const inner = v.slice(1, -1);
    return v[0] === '"' ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'");
  }
  if ((v.startsWith('[') && v.endsWith(']')) || (v.startsWith('{') && v.endsWith('}'))) {
    try {
      return JSON.parse(v);
    } catch {
      if (v.startsWith('[') && v.endsWith(']')) {
        const inner = v.slice(1, -1).trim();
        if (!inner) return [];
        if (!/[{}\[\]]/.test(inner)) {
          return inner.split(',').map((part) => parseScalar(part));
        }
      }
      return v;
    }
  }
  return v;
}

function splitKeyVal(s: string): { key: string; rest: string } | null {
  const m = s.match(/^([a-zA-Z0-9_-]+)\s*:(?:\s+(.*))?$/);
  if (!m) return null;
  return { key: m[1], rest: (m[2] ?? '').trim() };
}

function parseYamlSubset(raw: string): Record<string, unknown> {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const root: Record<string, unknown> = {};
  let activeKey: string | null = null;
  let activeObj: Record<string, unknown> | null = null;
  let activeSubKey: string | null = null;
  let blockKey: string | null = null;
  let blockIndent: number | null = null;
  let blockLines: string[] = [];

  const flushBlock = () => {
    if (!blockKey) return;
    while (blockLines.length > 0 && blockLines[blockLines.length - 1] === '') blockLines.pop();
    root[blockKey] = blockLines.join('\n');
    blockKey = null;
    blockIndent = null;
    blockLines = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const indent = line.length - line.trimStart().length;

    if (blockKey) {
      if (!trimmed) {
        blockLines.push('');
        continue;
      }
      if (blockIndent === null && indent > 0) {
        blockIndent = indent;
      }
      if (blockIndent !== null && indent >= blockIndent) {
        blockLines.push(line.slice(blockIndent));
        continue;
      }
      flushBlock();
    }

    if (!trimmed || trimmed.startsWith('#')) continue;

    if (indent === 0) {
      activeObj = null;
      activeSubKey = null;
      const kv = splitKeyVal(trimmed);
      if (!kv) {
        throw new Error(`Строка ${i + 1}: ожидалось "ключ: значение", получено "${trimmed}"`);
      }
      if (kv.rest === '|' || kv.rest === '|-') {
        activeKey = null;
        blockKey = kv.key;
        blockIndent = null;
        blockLines = [];
      } else if (kv.rest === '') {
        activeKey = kv.key;
        root[kv.key] = [];
      } else {
        activeKey = null;
        root[kv.key] = parseScalar(kv.rest);
      }
      continue;
    }

    if (!activeKey) {
      throw new Error(`Строка ${i + 1}: неожиданный отступ без родительского ключа`);
    }

    const list = root[activeKey];
    if (!Array.isArray(list)) {
      throw new Error(`Строка ${i + 1}: ключ "${activeKey}" уже задан скаляром`);
    }

    if (trimmed.startsWith('- ')) {
      const itemRaw = trimmed.slice(2).trim();
      if (activeObj && activeSubKey && indent >= 4) {
        const sub = activeObj[activeSubKey];
        if (Array.isArray(sub)) {
          sub.push(parseScalar(itemRaw));
          continue;
        }
      }
      activeSubKey = null;
      if (itemRaw.startsWith('{') && itemRaw.endsWith('}')) {
        activeObj = null;
        list.push(parseScalar(itemRaw));
        continue;
      }
      const itemKv = splitKeyVal(itemRaw);
      if (itemKv) {
        activeObj = {};
        if (itemKv.rest === '') {
          activeSubKey = itemKv.key;
          activeObj[itemKv.key] = [];
        } else {
          activeObj[itemKv.key] = parseScalar(itemKv.rest);
        }
        list.push(activeObj);
      } else {
        activeObj = null;
        list.push(parseScalar(itemRaw));
      }
      continue;
    }

    if (activeObj) {
      const subKv = splitKeyVal(trimmed);
      if (!subKv) {
        throw new Error(`Строка ${i + 1}: ожидалось свойство вида "ключ: значение"`);
      }
      if (subKv.rest === '') {
        activeSubKey = subKv.key;
        activeObj[subKv.key] = [];
      } else {
        activeSubKey = null;
        activeObj[subKv.key] = parseScalar(subKv.rest);
      }
      continue;
    }

    throw new Error(`Строка ${i + 1}: не удалось разобрать вложенную строку "${trimmed}"`);
  }

  flushBlock();
  return root;
}

function validateWidgetConfig(type: WidgetType, config: Record<string, unknown>): string | null {
  if (type === 'function-plot') {
    const expr = String(config.expr ?? '').trim();
    if (!expr) return 'Для function-plot обязательно укажите формулу expr';
    try {
      compileSafeExpr(expr);
      if (config.expr2) compileSafeExpr(String(config.expr2));
    } catch (e) {
      return `Ошибка в формуле: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  if (type === 'limit-explorer' && config.expr) {
    try {
      compileSafeExpr(String(config.expr));
    } catch (e) {
      return `Ошибка в формуле limit-explorer: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  if (type === 'quiz') {
    const qs = config.questions;
    if (!Array.isArray(qs) || qs.length === 0) {
      return 'Виджет quiz должен содержать непустой список questions';
    }
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i] as Record<string, unknown> | null;
      if (!q || typeof q !== 'object' || !String(q.prompt ?? '').trim()) {
        return `Вопрос #${i + 1} в quiz должен иметь текст prompt`;
      }
      const hasOpts = Array.isArray(q.options) && q.options.length >= 2;
      const hasAns = q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== '';
      if (!hasOpts && !hasAns) {
        return `Вопрос #${i + 1} в quiz должен иметь options (>= 2) или answer`;
      }
    }
  }
  if (type === 'py-code') {
    const src = String(config.code ?? config.starter ?? '').trim();
    if (!src) {
      return 'Виджет py-code должен содержать непустой блок code (или starter)';
    }
    if (config.packages !== undefined) {
      if (!Array.isArray(config.packages)) {
        return 'Параметр packages в py-code должен быть списком [numpy, pandas]';
      }
      const allowed = new Set(['numpy', 'pandas']);
      for (const p of config.packages) {
        if (!allowed.has(String(p))) {
          return `Неподдерживаемый пакет "${String(p)}" в py-code (доступны numpy, pandas)`;
        }
      }
    }
  }
  return null;
}

export function parseBlockConfig(raw: string): Record<string, unknown> {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('JSON-конфиг должен быть объектом { ... }');
    }
    return obj as Record<string, unknown>;
  }
  return parseYamlSubset(trimmed);
}

export function parseWidgetBlock(raw: string): ParsedWidgetResult {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Пустой блок интерактивного виджета' };
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = parseBlockConfig(trimmed);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const rawType = String(parsed.type ?? '').trim();
  if (!rawType) {
    return { ok: false, error: 'Не указан обязательный параметр type (например, type: linreg-1d)' };
  }
  if (!Object.prototype.hasOwnProperty.call(WIDGET_SPECS, rawType)) {
    const available = Object.keys(WIDGET_SPECS).join(', ');
    return {
      ok: false,
      rawType,
      error: `Неизвестный тип виджета "${rawType}". Доступны: ${available}`,
    };
  }

  const type = rawType as WidgetType;
  const spec = WIDGET_SPECS[type];
  const fallbackBadge = spec.defaultBadge ?? 'интерактив';
  const title = String(parsed.title ?? spec.defaultTitle).trim() || spec.defaultTitle;
  const badge = String(parsed.badge ?? fallbackBadge).trim() || fallbackBadge;
  const summary = String(parsed.subtitle ?? parsed.summary ?? spec.summary).trim() || spec.summary;
  const open = parsed.open === true;
  const cfgError = validateWidgetConfig(type, parsed);
  if (cfgError) {
    return { ok: false, rawType: type, error: cfgError };
  }

  return {
    ok: true,
    type,
    exe: spec.exe,
    title,
    badge,
    summary,
    open,
    config: parsed,
  };
}
