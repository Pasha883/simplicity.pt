import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NUMPY_100_A } from '../src/lib/drills/numpy-100-a.ts';
import { NUMPY_100_B } from '../src/lib/drills/numpy-100-b.ts';
import { PANDAS_100_A } from '../src/lib/drills/pandas-100-a.ts';
import { PANDAS_100_B } from '../src/lib/drills/pandas-100-b.ts';
import { TASKS_PYTHON_DA } from '../src/lib/tasks/python-da.ts';

if (typeof globalThis.require !== 'function') {
  globalThis.require = createRequire(import.meta.url);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, '..');
const pyodideDir = path.join(siteRoot, 'content', 'pyodide');
if (typeof globalThis.__dirname !== 'string') {
  globalThis.__dirname = pyodideDir;
  globalThis.__filename = path.join(pyodideDir, 'pyodide.asm.js');
}

const HARNESS_PY = `
import io
import json
import sys
import traceback

def __sp_format_tb(exc):
    tb_lines = traceback.format_exception(type(exc), exc, exc.__traceback__)
    return ''.join(tb_lines).strip()[:2000]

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
            results.append({'name': str(name), 'ok': False, 'error': f'{type(exc).__name__}: {exc}'[:400]})

    ns['__sp_check'] = __sp_check
    buf_out = io.StringIO()
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = buf_out
    sys.stderr = buf_out
    error_text = ''
    try:
        if setup_code:
            exec(compile(setup_code, '<setup.py>', 'exec'), ns)
        exec(compile(student_code, '<solution.py>', 'exec'), ns)
        if mode == 'tests' and test_code:
            exec(compile(test_code, '<tests.py>', 'exec'), ns)
    except Exception as exc:
        error_text = __sp_format_tb(exc)
    finally:
        sys.stdout = old_out
        sys.stderr = old_err

    if mode == 'tests':
        passed = sum(1 for r in results if r['ok'])
        total = len(results)
        ok = (not error_text) and total > 0 and passed == total
    else:
        passed = 0
        total = 0
        ok = not error_text

    return json.dumps({
        'ok': ok,
        'passed': passed,
        'total': total,
        'cases': results,
        'stdout': buf_out.getvalue(),
        'error': error_text,
    }, ensure_ascii=False)
`;

async function main() {
  if (!fs.existsSync(path.join(pyodideDir, 'pyodide.mjs'))) {
    console.error(`Pyodide не найден в ${pyodideDir}. Запустите npm run fetch:pyodide.`);
    process.exit(1);
  }

  const numpyTasks = [...NUMPY_100_A, ...NUMPY_100_B];
  const pandasTasks = [...PANDAS_100_A, ...PANDAS_100_B];

  const items = [
    ...TASKS_PYTHON_DA.map((t) => ({
      id: t.id,
      title: t.title,
      packages: t.code?.packages || [],
      starterCode: t.code?.starterCode || '',
      setupCode: t.code?.setupCode || '',
      testCode: t.code?.testCode || '',
      solutionCode: t.code?.solutionCode || '',
    })),
    ...numpyTasks.map((t) => ({
      id: t.id,
      title: t.title,
      packages: ['numpy'],
      starterCode: t.starterCode,
      setupCode: t.setupCode || '',
      testCode: t.testCode,
      solutionCode: t.solutionCode,
      drillTrack: 'np100',
      drillNum: t.num,
      prompt: t.prompt,
      hint: t.hint,
      explanation: t.explanation,
      sampleCases: t.sampleCases,
    })),
    ...pandasTasks.map((t) => ({
      id: t.id,
      title: t.title,
      packages: ['numpy', 'pandas'],
      starterCode: t.starterCode,
      setupCode: t.setupCode || '',
      testCode: t.testCode,
      solutionCode: t.solutionCode,
      drillTrack: 'pd100',
      drillNum: t.num,
      prompt: t.prompt,
      hint: t.hint,
      explanation: t.explanation,
      sampleCases: t.sampleCases,
    })),
  ];

  console.log(`[check:code] Загружаем Pyodide из ${pyodideDir}...`);
  const { loadPyodide } = await import(pathToFileURL(path.join(pyodideDir, 'pyodide.mjs')).href);
  const py = await loadPyodide({
    indexURL: pyodideDir + path.sep,
    fullStdLib: false,
  });

  const neededPkgs = new Set();
  for (const t of items) {
    for (const p of t.packages) neededPkgs.add(p);
  }
  if (neededPkgs.size > 0) {
    console.log(`[check:code] Подключаем пакеты: ${[...neededPkgs].join(', ')}...`);
    await py.loadPackage([...neededPkgs], {
      messageCallback: () => {},
      errorCallback: () => {},
    });
  }

  py.runPython(HARNESS_PY);

  const seenIds = new Set();
  let failures = 0;

  const checkSequence = (arr, prefix, label) => {
    if (arr.length !== 100) {
      console.error(`FAIL ${label}: ожидалось 100 задач, получено ${arr.length}`);
      failures += 1;
    }
    arr.forEach((t, idx) => {
      const expectedNum = idx + 1;
      const expectedId = `${prefix}-${String(expectedNum).padStart(3, '0')}`;
      if (t.num !== expectedNum || t.id !== expectedId) {
        console.error(`FAIL ${label} #${expectedNum}: получен num=${t.num}, id=${t.id} (ожидался ${expectedId})`);
        failures += 1;
      }
      if (!t.prompt?.trim() || !t.hint?.trim() || !t.explanation?.trim() || !Array.isArray(t.sampleCases) || t.sampleCases.length === 0) {
        console.error(`FAIL ${t.id}: пустые prompt/hint/explanation/sampleCases`);
        failures += 1;
      }
    });
  };

  checkSequence(numpyTasks, 'np100', 'NumPy 100');
  checkSequence(pandasTasks, 'pd100', 'Pandas 100');

  for (const task of items) {
    if (seenIds.has(task.id)) {
      console.error(`FAIL ${task.id}: дубликат id`);
      failures += 1;
      continue;
    }
    seenIds.add(task.id);

    if (!task.starterCode || !task.testCode || !task.solutionCode) {
      console.error(`FAIL ${task.id}: не хватает starterCode/testCode/solutionCode`);
      failures += 1;
      continue;
    }

    const runCase = (code) => {
      py.globals.set('__sp_arg_code', code);
      py.globals.set('__sp_arg_setup', task.setupCode || '');
      py.globals.set('__sp_arg_tests', task.testCode);
      py.globals.set('__sp_arg_mode', 'tests');
      return JSON.parse(
        py.runPython('__sp_run_payload(__sp_arg_code, __sp_arg_setup, __sp_arg_tests, __sp_arg_mode)'),
      );
    };

    const solRes = runCase(task.solutionCode);
    if (!solRes.ok || solRes.total === 0 || solRes.passed !== solRes.total) {
      console.error(`FAIL solution ${task.id} (${task.title}):`, solRes.error || solRes.cases);
      failures += 1;
      continue;
    }

    const startRes = runCase(task.starterCode);
    if (startRes.ok) {
      console.error(`FAIL starter ${task.id} (${task.title}): starterCode случайно прошёл все тесты!`);
      failures += 1;
      continue;
    }

    if (!task.drillTrack || task.drillNum <= 5 || task.drillNum === 100) {
      console.log(`OK   ${task.id} (${solRes.passed}/${solRes.total} тестов) — ${task.title}`);
    }
  }

  if (failures > 0) {
    console.error(`[check:code] Провалено проверок: ${failures}/${items.length}`);
    process.exit(1);
  }
  console.log(
    `[check:code] Все ${items.length} кодовых задач (${TASKS_PYTHON_DA.length} банка + ${numpyTasks.length} NumPy 100 + ${pandasTasks.length} Pandas 100) успешно проверены в реальном Pyodide!`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
