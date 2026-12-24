// Клиентский менеджер единственного Web Worker для выполнения Python-кода с таймаутом 4 сек.
export type PyPackageName = 'numpy' | 'pandas';

export interface PyTestCaseResult {
  name: string;
  ok: boolean;
  error: string;
  line?: number;
}

export interface PyRunResult {
  ok: boolean;
  passed: number;
  total: number;
  cases: PyTestCaseResult[];
  stdout: string;
  error: string;
  errorLine?: number;
  errorSummary?: string;
  ms: number;
}

export interface PyIntrospectItem {
  name: string;
  kind: 'function' | 'method' | 'property' | 'class' | 'module' | 'constant';
  signature: string;
  doc: string;
}

export interface PyLintError {
  line: number;
  col?: number;
  message: string;
}

export interface PyRunOptions {
  code: string;
  packages?: PyPackageName[];
  setupCode?: string;
  testCode?: string;
  mode?: 'free' | 'tests';
  timeoutMs?: number;
}

export type PyStatusCallback = (phase: 'core' | 'packages' | 'running' | 'ready', detail: string) => void;

const EXEC_TIMEOUT_MS = 4000;

let worker: Worker | null = null;
let nextId = 1;
let queue: Promise<unknown> = Promise.resolve();
let pyWarmed = false;
let isRunningCount = 0;
const loadedPackagesClient = new Set<string>();
const introspectCache = new Map<string, PyIntrospectItem[]>();

function resetWorker() {
  pyWarmed = false;
  loadedPackagesClient.clear();
  introspectCache.clear();
  if (worker) {
    try {
      worker.terminate();
    } catch {}
    worker = null;
  }
}

function markPyWarmed() {
  if (pyWarmed) return;
  pyWarmed = true;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('sp:py-warmed'));
  }
}

export function isPyodideWarmed(): boolean {
  return pyWarmed;
}

export function parsePyErrorLine(errorText: string): PyLintError | null {
  if (!errorText) return null;
  const lineMatches = [...errorText.matchAll(/File "<solution\.py>", line (\d+)/g)];
  if (lineMatches.length === 0) return null;
  const lastMatch = lineMatches[lineMatches.length - 1];
  const line = Number.parseInt(lastMatch[1], 10);
  if (!Number.isFinite(line) || line < 1) return null;

  const lines = errorText
    .split('\n')
    .map((ln) => ln.trim())
    .filter((ln) => ln.length > 0 && ln !== '^' && !/^~+$/.test(ln));
  const summary = lines[lines.length - 1] || 'Ошибка выполнения';
  return { line, message: summary };
}

export function resolveRunError(res: PyRunResult): PyLintError | null {
  const fromTb = parsePyErrorLine(res.error);
  if (fromTb) return fromTb;
  if (typeof res.errorLine === 'number' && res.errorLine > 0) {
    return {
      line: res.errorLine,
      message: res.errorSummary || 'Ошибка при проверке',
    };
  }
  for (const c of res.cases) {
    if (!c.ok && typeof c.line === 'number' && c.line > 0) {
      return { line: c.line, message: c.error || 'Ошибка при проверке' };
    }
  }
  return null;
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker('/py-worker.js', { type: 'module' });
  }
  return worker;
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export function warmupPyodide(packages: PyPackageName[] = [], onStatus?: PyStatusCallback): Promise<void> {
  if (pyWarmed && packages.every((p) => loadedPackagesClient.has(p))) {
    onStatus?.('ready', 'Python готов');
    return Promise.resolve();
  }
  return enqueue(
    () =>
      new Promise<void>((resolve) => {
        const w = getWorker();
        const id = nextId++;
        const onMsg = (ev: MessageEvent) => {
          const data = ev.data;
          if (!data || data.id !== id) return;
          if (data.type === 'status') {
            onStatus?.(data.phase, data.detail || '');
          } else if (data.type === 'warmed' || data.type === 'result') {
            markPyWarmed();
            for (const p of packages) loadedPackagesClient.add(p);
            cleanup();
            resolve();
          }
        };
        const onErr = () => {
          cleanup();
          resetWorker();
          resolve();
        };
        const cleanup = () => {
          w.removeEventListener('message', onMsg);
          w.removeEventListener('error', onErr);
        };
        w.addEventListener('message', onMsg);
        w.addEventListener('error', onErr);
        w.postMessage({ id, type: 'warmup', packages });
      }),
  );
}

export function runPython(opts: PyRunOptions, onStatus?: PyStatusCallback): Promise<PyRunResult> {
  const timeoutMs = opts.timeoutMs ?? EXEC_TIMEOUT_MS;
  isRunningCount += 1;

  return enqueue(
    () =>
      new Promise<PyRunResult>((resolve) => {
        const w = getWorker();
        const id = nextId++;
        let timer: number | undefined;
        let finished = false;

        const cleanup = () => {
          if (timer !== undefined) window.clearTimeout(timer);
          w.removeEventListener('message', onMsg);
          w.removeEventListener('error', onErr);
        };

        const finish = (res: PyRunResult) => {
          if (finished) return;
          finished = true;
          isRunningCount = Math.max(0, isRunningCount - 1);
          cleanup();
          resolve(res);
        };

        const armTimer = () => {
          if (timer !== undefined) window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            resetWorker();
            finish({
              ok: false,
              passed: 0,
              total: 0,
              cases: [],
              stdout: '',
              error: `Превышен лимит времени (${Math.round(timeoutMs / 1000)} сек) — проверьте, нет ли бесконечного цикла.`,
              ms: timeoutMs,
            });
          }, timeoutMs);
        };

        const onMsg = (ev: MessageEvent) => {
          const data = ev.data;
          if (!data || data.id !== id) return;
          if (data.type === 'status') {
            onStatus?.(data.phase, data.detail || '');
          } else if (data.type === 'exec-start') {
            markPyWarmed();
            for (const p of opts.packages ?? []) loadedPackagesClient.add(p);
            onStatus?.('running', 'Выполняем код…');
            armTimer();
          } else if (data.type === 'result') {
            markPyWarmed();
            for (const p of opts.packages ?? []) loadedPackagesClient.add(p);
            finish(data.result as PyRunResult);
          }
        };

        const onErr = (ev: ErrorEvent) => {
          resetWorker();
          finish({
            ok: false,
            passed: 0,
            total: 0,
            cases: [],
            stdout: '',
            error: `Не удалось выполнить код: ${ev.message || 'неизвестная ошибка'}`,
            ms: 0,
          });
        };

        w.addEventListener('message', onMsg);
        w.addEventListener('error', onErr);
        w.postMessage({
          id,
          type: 'run',
          code: opts.code,
          packages: opts.packages ?? [],
          setupCode: opts.setupCode ?? '',
          testCode: opts.testCode ?? '',
          mode: opts.mode ?? 'free',
        });
      }),
  );
}

export function lintPythonSyntax(code: string): Promise<PyLintError | null> {
  if (!worker || !pyWarmed || isRunningCount > 0) return Promise.resolve(null);
  return new Promise<PyLintError | null>((resolve) => {
    const w = worker;
    if (!w) {
      resolve(null);
      return;
    }
    const id = nextId++;
    let done = false;
    const finish = (err: PyLintError | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      resolve(err);
    };
    const timer = window.setTimeout(() => finish(null), 3500);
    const onMsg = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || data.id !== id || data.type !== 'lint-result') return;
      finish((data.error as PyLintError | null) ?? null);
    };
    w.addEventListener('message', onMsg);
    w.postMessage({ id, type: 'lint', code });
  });
}

export function introspectPython(expr: string): Promise<PyIntrospectItem[]> {
  const clean = expr.trim();
  if (!clean) return Promise.resolve([]);
  const cacheKey = `${clean}|${[...loadedPackagesClient].sort().join(',')}`;
  const cached = introspectCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);
  if (!worker || !pyWarmed || isRunningCount > 0) return Promise.resolve([]);

  return new Promise<PyIntrospectItem[]>((resolve) => {
    const w = worker;
    if (!w) {
      resolve([]);
      return;
    }
    const id = nextId++;
    let done = false;
    const finish = (items: PyIntrospectItem[], ready: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      if (ready) introspectCache.set(cacheKey, items);
      resolve(items);
    };
    const timer = window.setTimeout(() => finish([], false), 1100);
    const onMsg = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || data.id !== id || data.type !== 'introspect-result') return;
      finish(Array.isArray(data.items) ? (data.items as PyIntrospectItem[]) : [], Boolean(data.ready));
    };
    w.addEventListener('message', onMsg);
    w.postMessage({ id, type: 'introspect', expr: clean });
  });
}
