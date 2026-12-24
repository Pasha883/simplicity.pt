// Web Worker для быстрого и безопасного выполнения Python (Pyodide + NumPy + Pandas) с нашего сервера.
import { loadPyodide } from '/pyodide/pyodide.mjs';

let pyodidePromise = null;
let pyodideInstance = null;
let pyodideReady = false;
const loadedPackages = new Set();
const requestedPackages = new Set();
const preimportedPackages = new Set();
let preimportScheduled = false;

function postStatus(id, phase, detail) {
  self.postMessage({ id, type: 'status', phase, detail });
}

function schedulePreimport() {
  if (preimportScheduled || !pyodideReady || !pyodideInstance) return;
  const order = ['numpy', 'pandas'];
  const nextPkg = order.find(
    (p) => requestedPackages.has(p) && loadedPackages.has(p) && !preimportedPackages.has(p),
  );
  if (!nextPkg) return;
  preimportScheduled = true;
  setTimeout(() => {
    preimportScheduled = false;
    if (!pyodideReady || !pyodideInstance || preimportedPackages.has(nextPkg)) return;
    try {
      pyodideInstance.runPython(
        `import sys as _sp_sys\nif ${JSON.stringify(nextPkg)} not in _sp_sys.modules:\n    __import__(${JSON.stringify(nextPkg)})`,
      );
    } catch {}
    preimportedPackages.add(nextPkg);
    schedulePreimport();
  }, 50);
}

async function ensurePyodide(id, packages) {
  const cleanPkgs = Array.isArray(packages) ? packages.filter(Boolean) : [];
  for (const p of cleanPkgs) requestedPackages.add(p);

  if (!pyodidePromise) {
    const initialPkgs = [...new Set(cleanPkgs)];
    postStatus(
      id,
      'core',
      initialPkgs.length > 0 ? `Загружаем Python (${initialPkgs.join(', ')})…` : 'Загружаем Python…',
    );
    pyodidePromise = (async () => {
      const py = await loadPyodide({
        indexURL: '/pyodide/',
        fullStdLib: false,
        packages: initialPkgs,
      });
      for (const p of initialPkgs) loadedPackages.add(p);
      pyodideInstance = py;
      return py;
    })();
  }
  const py = await pyodidePromise;
  pyodideInstance = py;
  const req = cleanPkgs.filter((p) => !loadedPackages.has(p));
  if (req.length > 0) {
    postStatus(id, 'packages', `Подключаем ${req.join(', ')}…`);
    await py.loadPackage(req, {
      messageCallback: () => {},
      errorCallback: () => {},
    });
    for (const p of req) loadedPackages.add(p);
  }
  return py;
}

const HARNESS_PY = `
import io
import json
import sys

_SP_PATH_RE = None

def __sp_lint_code(code):
    try:
        compile(str(code or ''), '<solution.py>', 'exec')
        return 'null'
    except SyntaxError as exc:
        return json.dumps({
            'line': int(exc.lineno or 1),
            'col': int(exc.offset or 1),
            'message': str(exc.msg or 'Синтаксическая ошибка'),
        }, ensure_ascii=False)

def __sp_first_doc_line(obj, inspect_mod):
    try:
        doc = inspect_mod.getdoc(obj) or ''
    except Exception:
        doc = ''
    for ln in doc.splitlines():
        clean = ln.strip()
        if clean:
            return clean[:140]
    return ''

def __sp_introspect(expr, allowed_pkgs):
    global _SP_PATH_RE
    import builtins as _sp_builtins
    import inspect
    import math as _sp_math
    import re
    import warnings

    if _SP_PATH_RE is None:
        _SP_PATH_RE = re.compile(r'^[A-Za-z_][A-Za-z0-9_]*(\\.[A-Za-z_][A-Za-z0-9_]*)*$')

    clean = str(expr or '').strip()
    if not clean or not _SP_PATH_RE.match(clean):
        return '[]'
    parts = clean.split('.')
    if len(parts) > 5:
        return '[]'

    pkgs = set(allowed_pkgs or [])
    roots = {
        'builtins': _sp_builtins,
        'math': _sp_math,
        'str': str,
        'list': list,
        'dict': dict,
        'set': set,
    }
    root_key = parts[0]
    if root_key in ('np', 'numpy', 'ndarray') and ('numpy' in pkgs or 'numpy' in sys.modules):
        _np = sys.modules.get('numpy') or __import__('numpy')
        roots['np'] = _np
        roots['numpy'] = _np
        roots['ndarray'] = getattr(_np, 'ndarray', None)
    elif root_key in ('pd', 'pandas', 'DataFrame', 'Series') and ('pandas' in pkgs or 'pandas' in sys.modules):
        _pd = sys.modules.get('pandas') or __import__('pandas')
        roots['pd'] = _pd
        roots['pandas'] = _pd
        roots['DataFrame'] = getattr(_pd, 'DataFrame', None)
        roots['Series'] = getattr(_pd, 'Series', None)

    cur = roots.get(root_key)
    if cur is None:
        return '[]'

    for part in parts[1:]:
        if not part or part.startswith('_'):
            return '[]'
        try:
            cur = getattr(cur, part)
        except Exception:
            return '[]'

    try:
        raw_names = [n for n in dir(cur) if n and not n.startswith('_')]
    except Exception:
        return '[]'

    raw_names.sort(key=lambda s: (1 if s.isupper() else 0, s.lower()))
    is_cls = inspect.isclass(cur)
    items = []
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        for name in raw_names:
            if len(items) >= 120:
                break
            try:
                static_attr = inspect.getattr_static(cur, name)
            except Exception:
                static_attr = None

            if isinstance(static_attr, property):
                items.append({
                    'name': name,
                    'kind': 'property',
                    'signature': '',
                    'doc': __sp_first_doc_line(static_attr, inspect),
                })
                continue

            try:
                val = getattr(cur, name)
            except Exception:
                continue

            kind = 'property'
            sig_str = ''
            if inspect.ismodule(val):
                kind = 'module'
            elif inspect.isclass(val):
                kind = 'class'
            elif callable(val):
                kind = 'method' if is_cls else 'function'
                try:
                    sig_raw = str(inspect.signature(val))
                    sig_raw = re.sub(r'^\\((self|cls)(,\\s*)?', '(', sig_raw)
                    if len(sig_raw) > 120:
                        sig_raw = sig_raw[:117] + '…)'
                    sig_str = sig_raw
                except Exception:
                    sig_str = '(…)'
            elif not is_cls:
                kind = 'constant'

            items.append({
                'name': name,
                'kind': kind,
                'signature': sig_str,
                'doc': __sp_first_doc_line(val, inspect),
            })

    return json.dumps(items, ensure_ascii=False)

def __sp_format_tb(exc):
    import traceback
    tb_lines = traceback.format_exception(type(exc), exc, exc.__traceback__)
    filtered = []
    seen_solution = False
    for line in tb_lines:
        if '<solution.py>' in line or '<tests.py>' in line:
            seen_solution = True
        if seen_solution or line.startswith('  File "<solution.py>') or not line.startswith('  File '):
            filtered.append(line)
    raw = ''.join(filtered if filtered else tb_lines).strip()
    if len(raw) > 2000:
        raw = raw[:2000] + '\\n… [traceback обрезан]'
    return raw

def __sp_solution_line(exc):
    tb = exc.__traceback__
    last_line = None
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == '<solution.py>':
            last_line = int(tb.tb_lineno or 0)
        tb = tb.tb_next
    return last_line

def __sp_run_payload(student_code, setup_code, test_code, mode):
    ns = {'__name__': '__main__'}
    results = []

    def __sp_check(name, fn_or_ok, msg=None):
        try:
            if callable(fn_or_ok):
                fn_or_ok()
            elif not bool(fn_or_ok):
                raise AssertionError(msg or 'Проверка не пройдена')
            results.append({'name': str(name), 'ok': True, 'error': ''})
        except Exception as exc:
            err_txt = str(exc).strip()
            tname = type(exc).__name__
            if not err_txt:
                err_txt = tname
            elif tname != 'AssertionError' and not err_txt.startswith(tname):
                err_txt = f'{tname}: {err_txt}'
            sol_line = __sp_solution_line(exc)
            item = {'name': str(name), 'ok': False, 'error': err_txt[:400]}
            if sol_line:
                item['line'] = sol_line
            results.append(item)

    ns['__sp_check'] = __sp_check

    buf_out = io.StringIO()
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = buf_out
    sys.stderr = buf_out
    error_text = ''
    top_error_line = None
    top_error_summary = ''

    try:
        if setup_code:
            exec(compile(setup_code, '<setup.py>', 'exec'), ns)
        exec(compile(student_code, '<solution.py>', 'exec'), ns)
        if mode == 'tests' and test_code:
            exec(compile(test_code, '<tests.py>', 'exec'), ns)
    except Exception as exc:
        error_text = __sp_format_tb(exc)
        top_error_line = getattr(exc, 'lineno', None) if isinstance(exc, SyntaxError) else __sp_solution_line(exc)
        top_error_summary = f'{type(exc).__name__}: {exc}'.strip()[:240]
    finally:
        sys.stdout = old_out
        sys.stderr = old_err

    stdout_text = buf_out.getvalue()
    if len(stdout_text) > 16000:
        stdout_text = stdout_text[:16000] + '\\n… [вывод обрезан]'

    if mode == 'tests':
        passed = sum(1 for r in results if r['ok'])
        total = len(results)
        ok = (not error_text) and total > 0 and passed == total
    else:
        passed = 0
        total = 0
        ok = not error_text

    if not top_error_line:
        for r in results:
            if not r['ok'] and r.get('line'):
                top_error_line = r['line']
                top_error_summary = r.get('error') or 'Ошибка выполнения'
                break

    return json.dumps({
        'ok': ok,
        'passed': passed,
        'total': total,
        'cases': results,
        'stdout': stdout_text,
        'error': error_text,
        'errorLine': top_error_line,
        'errorSummary': top_error_summary,
    }, ensure_ascii=False)
`;

let harnessInstalled = false;

self.onmessage = async (event) => {
  const msg = event.data || {};
  const id = msg.id;

  try {
    if (msg.type === 'lint') {
      if (!pyodideReady || !pyodideInstance) {
        self.postMessage({ id, type: 'lint-result', error: null });
        return;
      }
      pyodideInstance.globals.set('__sp_lint_src', String(msg.code ?? ''));
      const raw = pyodideInstance.runPython('__sp_lint_code(__sp_lint_src)');
      self.postMessage({ id, type: 'lint-result', error: JSON.parse(raw) });
      return;
    }

    if (msg.type === 'introspect') {
      if (!pyodideReady || !pyodideInstance) {
        self.postMessage({ id, type: 'introspect-result', ready: false, items: [] });
        return;
      }
      pyodideInstance.globals.set('__sp_intro_expr', String(msg.expr ?? ''));
      pyodideInstance.globals.set('__sp_intro_pkgs', [...loadedPackages]);
      const raw = pyodideInstance.runPython('__sp_introspect(__sp_intro_expr, __sp_intro_pkgs)');
      self.postMessage({ id, type: 'introspect-result', ready: true, items: JSON.parse(raw) });
      return;
    }

    if (msg.type === 'warmup') {
      const py = await ensurePyodide(id, msg.packages || []);
      if (!harnessInstalled) {
        py.runPython(HARNESS_PY);
        harnessInstalled = true;
      }
      pyodideReady = true;
      postStatus(id, 'ready', 'Python готов');
      self.postMessage({ id, type: 'warmed' });
      schedulePreimport();
      return;
    }

    if (msg.type === 'run') {
      const py = await ensurePyodide(id, msg.packages || []);
      if (!harnessInstalled) {
        py.runPython(HARNESS_PY);
        harnessInstalled = true;
      }
      pyodideReady = true;
      self.postMessage({ id, type: 'exec-start' });
      const t0 = performance.now();
      py.globals.set('__sp_arg_code', String(msg.code ?? ''));
      py.globals.set('__sp_arg_setup', String(msg.setupCode ?? ''));
      py.globals.set('__sp_arg_tests', String(msg.testCode ?? ''));
      py.globals.set('__sp_arg_mode', msg.mode === 'tests' ? 'tests' : 'free');
      const jsonStr = py.runPython('__sp_run_payload(__sp_arg_code, __sp_arg_setup, __sp_arg_tests, __sp_arg_mode)');
      const ms = Math.max(1, Math.round(performance.now() - t0));
      const payload = JSON.parse(jsonStr);
      payload.ms = ms;
      postStatus(id, 'ready', 'Python готов');
      self.postMessage({ id, type: 'result', result: payload });
    }
  } catch (err) {
    if (msg.type === 'lint') {
      self.postMessage({ id, type: 'lint-result', error: null });
      return;
    }
    if (msg.type === 'introspect') {
      self.postMessage({ id, type: 'introspect-result', ready: false, items: [] });
      return;
    }
    const errMsg = err instanceof Error ? err.message : String(err);
    self.postMessage({
      id,
      type: 'result',
      result: {
        ok: false,
        passed: 0,
        total: 0,
        cases: [],
        stdout: '',
        error: `Ошибка среды Python: ${errMsg}`,
        ms: 0,
      },
    });
  }
};
