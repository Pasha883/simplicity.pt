// Редактор Python на базе CodeMirror 6 с автодополнением Python/NumPy/Pandas,
// подсказкой аргументов, живой интроспекцией Pyodide и подсветкой ошибок.
import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  closeCompletion,
  completionKeymap,
  completionStatus,
  pickedCompletion,
  startCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentLess, indentMore, toggleComment } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import {
  HighlightStyle,
  bracketMatching,
  ensureSyntaxTree,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
  syntaxTree,
} from '@codemirror/language';
import { EditorState, Prec, StateEffect, StateField, type Range } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  showTooltip,
  type DecorationSet,
  type Tooltip,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import {
  PYTHON_BUILTINS,
  PYTHON_KEYWORDS,
  TYPE_MEMBERS,
  extractLocalIdentifiers,
  findActiveCall,
  inferVarTypes,
  normalizeIntrospectExpr,
  resolveCallable,
  resolveExprType,
  type PySymbolDef,
  type PyTypeName,
} from './py-catalog';
import {
  introspectPython,
  isPyodideWarmed,
  lintPythonSyntax,
  type PyIntrospectItem,
  type PyLintError,
  type PyPackageName,
} from './py-runner';

export interface PyEditorOptions {
  value: string;
  minLines?: number;
  maxLines?: number;
  ariaLabel?: string;
  packages?: PyPackageName[];
  onRun?: () => void;
  onChange?: (val: string) => void;
}

export interface PyEditorInstance {
  getValue: () => string;
  setValue: (val: string, silent?: boolean) => void;
  setError: (err: PyLintError | null) => void;
  focus: () => void;
  destroy: () => void;
}

const HINTS_STORAGE_KEY = 'sp_py_hints_v1';
const HINTS_SYNC_EVENT = 'sp:py-hints-changed';

function loadHintsPref(): boolean {
  try {
    return localStorage.getItem(HINTS_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

function saveHintsPref(enabled: boolean): void {
  try {
    localStorage.setItem(HINTS_STORAGE_KEY, enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent(HINTS_SYNC_EVENT, { detail: { enabled } }));
  } catch {}
}

const pyHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.controlKeyword, tags.definitionKeyword], class: 'py-kw' },
  { tag: [tags.standard(tags.variableName), tags.standard(tags.function(tags.variableName)), tags.bool, tags.null], class: 'py-bi' },
  { tag: [tags.string, tags.special(tags.string)], class: 'py-st' },
  { tag: [tags.comment, tags.lineComment], class: 'py-cm' },
  { tag: [tags.number, tags.integer, tags.float], class: 'py-nm' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], class: 'py-fn' },
]);

const cmBaseTheme = EditorView.theme({
  '&': {
    backgroundColor: 'transparent',
    color: 'var(--fg)',
    fontFamily: 'var(--font-mono)',
    fontSize: 'var(--py-fs, 0.88rem)',
  },
  '.cm-scroller': {
    fontFamily: 'var(--font-mono)',
    lineHeight: 'var(--py-lh, 1.5)',
    minHeight: 'calc(var(--py-lines, 7) * 1em * var(--py-lh, 1.5) + var(--py-pad-y, 0.55rem) * 2)',
    maxHeight: 'calc(var(--py-max-lines, 20) * 1em * var(--py-lh, 1.5) + var(--py-pad-y, 0.55rem) * 2)',
    overflow: 'auto',
  },
  '.cm-content': {
    padding: 'var(--py-pad-y, 0.55rem) 0',
    caretColor: 'var(--accent)',
    minHeight: 'calc(var(--py-lines, 7) * 1em * var(--py-lh, 1.5))',
  },
  '.cm-line': {
    padding: '0 var(--py-pad-x, 0.72rem)',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--panel-2)',
    color: 'var(--muted)',
    borderRight: '1.5px solid color-mix(in srgb, var(--line) 30%, transparent)',
    minWidth: '2.35rem',
  },
  '.cm-lineNumbers .cm-gutterElement': {
    padding: '0 0.42rem 0 0.3rem',
    minWidth: '2.1rem',
  },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'var(--accent)',
    borderLeftWidth: '2px',
  },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 26%, transparent)',
  },
  '.cm-activeLine': {
    backgroundColor: 'color-mix(in srgb, var(--fg) 4%, transparent)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 12%, var(--panel-2))',
    color: 'var(--fg)',
  },
});

interface ErrorStatePayload {
  line: number;
  col?: number;
  from?: number;
  to?: number;
  message: string;
  source: 'lint' | 'runtime';
}

const setErrorEffect = StateEffect.define<ErrorStatePayload | null>();
const dismissSigEffect = StateEffect.define<number>();
const hintsChangeEffect = StateEffect.define<boolean>();

const errorLineDecoration = Decoration.line({ attributes: { class: 'cm-py-err-line' } });
const errorMarkDecoration = Decoration.mark({ class: 'cm-py-err-mark' });

const errorStateField = StateField.define<{ payload: ErrorStatePayload | null; deco: DecorationSet }>({
  create() {
    return { payload: null, deco: Decoration.none };
  },
  update(prev, tr) {
    let payload = prev.payload;
    for (const eff of tr.effects) {
      if (eff.is(setErrorEffect)) {
        payload = eff.value;
      }
    }
    if (tr.docChanged && payload?.source === 'runtime') {
      payload = null;
    }
    if (!payload) return { payload: null, deco: Decoration.none };
    const lineNo = Math.max(1, Math.min(tr.state.doc.lines, payload.line));
    const lineObj = tr.state.doc.line(lineNo);

    const leadWs = lineObj.text.search(/\S/);
    const trailMatch = lineObj.text.match(/\s*$/);
    const trailWs = trailMatch ? trailMatch[0].length : 0;
    const trimStart = leadWs >= 0 ? lineObj.from + leadWs : lineObj.from;
    const trimEnd = Math.max(trimStart, lineObj.to - trailWs);

    let markFrom = trimStart;
    let markTo = trimEnd;

    if (typeof payload.from === 'number' && typeof payload.to === 'number' && payload.to > payload.from) {
      markFrom = Math.max(lineObj.from, Math.min(lineObj.to, payload.from));
      markTo = Math.max(markFrom, Math.min(lineObj.to, payload.to));
    } else if (typeof payload.col === 'number' && payload.col > 0 && trimStart < trimEnd) {
      const colPos = Math.max(trimStart, Math.min(lineObj.to, lineObj.from + payload.col - 1));
      if (colPos < trimEnd) {
        markFrom = colPos;
        markTo = trimEnd;
      } else {
        markFrom = Math.max(trimStart, trimEnd - Math.min(12, trimEnd - trimStart));
        markTo = trimEnd;
      }
    }

    if (markFrom >= markTo && trimStart < trimEnd) {
      markFrom = trimStart;
      markTo = trimEnd;
    }

    const decos: Range<Decoration>[] = [errorLineDecoration.range(lineObj.from)];
    if (markFrom < markTo) {
      decos.push(errorMarkDecoration.range(markFrom, markTo));
    }
    return { payload, deco: Decoration.set(decos, true) };
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.deco),
});

function findLezerSyntaxError(state: EditorState): ErrorStatePayload | null {
  if (state.doc.length === 0) return null;
  const tree = ensureSyntaxTree(state, state.doc.length, 40) ?? syntaxTree(state);
  const cursor = tree.cursor();
  do {
    if (cursor.type.isError) {
      const safePos = Math.max(0, Math.min(state.doc.length, cursor.from));
      const lineObj = state.doc.lineAt(safePos);
      return {
        line: lineObj.number,
        from: cursor.from,
        to: cursor.to,
        message: 'Синтаксическая ошибка',
        source: 'lint',
      };
    }
  } while (cursor.next());
  return null;
}

const liveSymbolCache = new Map<string, Map<string, PySymbolDef>>();

function introspectItemToSymbol(item: PyIntrospectItem): PySymbolDef {
  return {
    name: item.name,
    kind: item.kind,
    ...(item.signature ? { signature: item.signature } : {}),
    info: item.doc || (item.kind === 'module' ? 'Модуль Python' : item.kind === 'method' ? 'Метод объекта' : 'Функция'),
  };
}

function mapTypeToRootExpr(t: PyTypeName | null): string | null {
  if (!t) return null;
  if (t === 'np' || t === 'np.linalg' || t === 'np.random' || t === 'pd' || t === 'math' || t === 'list' || t === 'dict' || t === 'str' || t === 'set') {
    return t;
  }
  if (t === 'ndarray' || t === 'DataFrame' || t === 'Series') return t;
  return null;
}

function parseParamListFromSignature(sig?: string): string[] {
  if (!sig || !sig.startsWith('(') || !sig.endsWith(')')) return [];
  return sig
    .slice(1, -1)
    .split(',')
    .map((p) => p.split('=')[0].trim().replace(/^\*+/, ''))
    .filter((p) => Boolean(p) && p !== '*' && p !== '/' && p !== 'self' && p !== 'cls' && p !== '…' && p !== '...');
}

function splitMemberBeforeCaret(doc: string, pos: number): { ownerExpr: string; prefix: string; from: number } | null {
  let start = pos;
  while (start > 0 && /[A-Za-z0-9_]/.test(doc[start - 1])) start -= 1;
  if (start === 0 || doc[start - 1] !== '.') return null;
  const prefix = doc.slice(start, pos);

  // Проходим назад от точки через цепочку (вызовы (), индексацию [], атрибуты)
  let k = start - 2;
  let pDepth = 0;
  let bDepth = 0;
  let quote = '';
  while (k >= 0) {
    const ch = doc[k];
    if (quote) {
      if (ch === quote && doc[k - 1] !== '\\') quote = '';
      k -= 1;
      continue;
    }
    if ((pDepth > 0 || bDepth > 0) && (ch === "'" || ch === '"')) {
      quote = ch;
      k -= 1;
      continue;
    }
    if (ch === ')') pDepth += 1;
    else if (ch === '(') {
      if (pDepth === 0) break;
      pDepth -= 1;
    } else if (ch === ']') bDepth += 1;
    else if (ch === '[') {
      if (bDepth === 0) break;
      bDepth -= 1;
    } else if (pDepth === 0 && bDepth === 0 && !/[A-Za-z0-9_.\s]/.test(ch)) {
      break;
    } else if (pDepth === 0 && bDepth === 0 && /\s/.test(ch)) {
      // Пробел допустим только вокруг точки
      let prevNonWs = k - 1;
      while (prevNonWs >= 0 && /\s/.test(doc[prevNonWs])) prevNonWs -= 1;
      let nextNonWs = k + 1;
      while (nextNonWs < start - 1 && /\s/.test(doc[nextNonWs])) nextNonWs += 1;
      if (doc[prevNonWs] !== '.' && doc[nextNonWs] !== '.' && doc[nextNonWs] !== '(' && doc[nextNonWs] !== '[') {
        break;
      }
    }
    k -= 1;
  }

  const ownerExpr = doc.slice(k + 1, start - 1).trim();
  if (!ownerExpr) return null;
  return { ownerExpr, prefix, from: start };
}

function applySymbolCompletion(sym: PySymbolDef): Completion['apply'] {
  const callable = sym.kind === 'function' || sym.kind === 'method' || sym.kind === 'class';
  if (!callable) return sym.name;
  return (view, completion, from, to) => {
    const nextChar = view.state.sliceDoc(to, to + 1);
    if (nextChar === '(') {
      view.dispatch({
        changes: { from, to, insert: sym.name },
        selection: { anchor: from + sym.name.length + 1 },
        annotations: pickedCompletion.of(completion),
      });
      return;
    }
    const zeroArgs = sym.signature === '()' || (sym.params && sym.params.length === 0);
    const insert = `${sym.name}()`;
    const cursorPos = zeroArgs ? from + insert.length : from + sym.name.length + 1;
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor: cursorPos },
      annotations: pickedCompletion.of(completion),
    });
  };
}

function symbolTypeBadge(kind: PySymbolDef['kind']): string {
  switch (kind) {
    case 'function':
      return 'function';
    case 'method':
      return 'method';
    case 'property':
      return 'property';
    case 'class':
      return 'class';
    case 'module':
      return 'namespace';
    case 'keyword':
      return 'keyword';
    case 'constant':
      return 'constant';
  }
}

type CompletionKindMeta = {
  label: string;
  cls: string;
};

const KIND_BADGE_MAP: Record<string, CompletionKindMeta> = {
  function: { label: 'fn', cls: 'is-fn' },
  method: { label: 'meth', cls: 'is-meth' },
  property: { label: 'prop', cls: 'is-prop' },
  class: { label: 'cls', cls: 'is-cls' },
  namespace: { label: 'mod', cls: 'is-mod' },
  keyword: { label: 'kw', cls: 'is-kw' },
  variable: { label: 'var', cls: 'is-var' },
  constant: { label: 'val', cls: 'is-const' },
  arg: { label: 'arg', cls: 'is-arg' },
};

function renderKindBadge(completion: Completion): HTMLElement {
  const kind = typeof completion.type === 'string' ? completion.type : '';
  const meta = KIND_BADGE_MAP[kind] ?? { label: 'sym', cls: 'is-var' };
  const span = document.createElement('span');
  span.className = `cm-py-kind ${meta.cls}`;
  span.setAttribute('aria-hidden', 'true');
  span.textContent = meta.label;
  return span;
}

function toCompletionOption(sym: PySymbolDef, boost = 0): Completion {
  return {
    label: sym.name,
    type: symbolTypeBadge(sym.kind),
    ...(sym.signature ? { detail: sym.signature } : {}),
    info: sym.info,
    boost,
    apply: applySymbolCompletion(sym),
  };
}

function lookupCachedCallable(callee: string, varTypes: Map<string, PyTypeName>): PySymbolDef | null {
  const staticSym = resolveCallable(callee, varTypes);
  if (staticSym) return staticSym;
  const lastDot = callee.lastIndexOf('.');
  if (lastDot < 0) return null;
  const owner = callee.slice(0, lastDot).trim();
  const member = callee.slice(lastDot + 1).trim();
  const direct = liveSymbolCache.get(owner)?.get(member);
  if (direct) return direct;
  const ownerType = resolveExprType(owner, varTypes);
  const rootKey = mapTypeToRootExpr(ownerType);
  return rootKey ? liveSymbolCache.get(rootKey)?.get(member) ?? null : null;
}

function buildSignatureDom(callee: string, sym: PySymbolDef, argIndex: number): HTMLElement {
  const root = document.createElement('div');
  root.className = 'cm-py-sig';

  const proto = document.createElement('div');
  proto.className = 'cm-py-sig-proto mono';

  const nameSpan = document.createElement('span');
  nameSpan.className = 'cm-py-sig-name';
  nameSpan.textContent = callee;
  proto.append(nameSpan, '(');

  const sig = sym.signature || '()';
  const rawInner = sig.startsWith('(') && sig.endsWith(')') ? sig.slice(1, -1).trim() : '';
  if (rawInner) {
    const parts: string[] = [];
    let depth = 0;
    let q = '';
    let start = 0;
    for (let i = 0; i <= rawInner.length; i++) {
      const ch = i < rawInner.length ? rawInner[i] : ',';
      if (q) {
        if (ch === '\\') {
          i += 1;
          continue;
        }
        if (ch === q) q = '';
        continue;
      }
      if (ch === "'" || ch === '"') {
        q = ch;
        continue;
      }
      if (ch === '(' || ch === '[' || ch === '{') {
        depth += 1;
        continue;
      }
      if (ch === ')' || ch === ']' || ch === '}') {
        depth = Math.max(0, depth - 1);
        continue;
      }
      if (ch === ',' && depth === 0) {
        parts.push(rawInner.slice(start, i).trim());
        start = i + 1;
      }
    }
    const clampedIdx = Math.min(argIndex, Math.max(0, parts.length - 1));
    parts.forEach((p, idx) => {
      if (idx > 0) proto.append(', ');
      const sp = document.createElement('span');
      sp.className = idx === clampedIdx ? 'cm-py-sig-arg is-active' : 'cm-py-sig-arg';
      sp.textContent = p;
      proto.append(sp);
    });
  }
  proto.append(')');
  root.append(proto);

  if (sym.info) {
    const infoEl = document.createElement('div');
    infoEl.className = 'cm-py-sig-info';
    infoEl.textContent = sym.info;
    root.append(infoEl);
  }
  return root;
}

export function createPyEditor(container: HTMLElement, opts: PyEditorOptions): PyEditorInstance {
  const minLines = opts.minLines ?? 6;
  const maxLines = opts.maxLines ?? 22;
  let hintsEnabled = loadHintsPref();
  let tabEscaped = false;
  let destroyed = false;
  let silentChange = false;
  let lintTimer: number | undefined;

  const root = document.createElement('div');
  root.className = 'py-ed';
  root.style.setProperty('--py-max-lines', String(maxLines));

  const cmHost = document.createElement('div');
  cmHost.className = 'py-ed-cm';

  const bar = document.createElement('div');
  bar.className = 'py-ed-bar mono';

  const hintBtn = document.createElement('button');
  hintBtn.type = 'button';
  hintBtn.className = 'py-ed-hint-btn';
  hintBtn.dataset.pyHintsToggle = '1';

  const errInline = document.createElement('span');
  errInline.className = 'py-ed-err-inline';
  errInline.hidden = true;

  const kbdNote = document.createElement('span');
  kbdNote.className = 'py-ed-shortcut muted';
  kbdNote.textContent = 'Ctrl+Space · Tab';

  bar.append(hintBtn, errInline, kbdNote);
  root.append(cmHost, bar);
  container.replaceChildren(root);

  const renderHintToggle = () => {
    hintBtn.setAttribute('aria-pressed', hintsEnabled ? 'true' : 'false');
    hintBtn.classList.toggle('is-off', !hintsEnabled);
    hintBtn.textContent = hintsEnabled ? 'Автодополнение: вкл' : 'Автодополнение: выкл';
    hintBtn.title = 'Автодополнение и сигнатуры функций (Ctrl+Space)';
  };

  const renderErrInline = (err: ErrorStatePayload | null) => {
    if (!err) {
      errInline.textContent = '';
      errInline.hidden = true;
      root.classList.remove('has-error');
      return;
    }
    errInline.textContent = `Стр. ${err.line}: ${err.message}`;
    errInline.title = `Строка ${err.line}: ${err.message}`;
    errInline.hidden = false;
    root.classList.add('has-error');
  };

  const syncLineSizing = (lineCount: number) => {
    const visibleLines = Math.max(minLines, Math.min(maxLines, lineCount + 1));
    root.style.setProperty('--py-lines', String(visibleLines));
  };

  const pyCompletionSource = async (context: CompletionContext): Promise<CompletionResult | null> => {
    if (!hintsEnabled && !context.explicit) return null;

    const nodeName = syntaxTree(context.state).resolveInner(context.pos, -1).name;
    if (nodeName === 'Comment' || nodeName === 'String') return null;

    const doc = context.state.doc.toString();
    const pos = context.pos;
    const varTypes = inferVarTypes(doc);

    // 1) Доступ через точку: expr.prefix
    const memberCtx = splitMemberBeforeCaret(doc, pos);
    if (memberCtx) {
      const ownerType = resolveExprType(memberCtx.ownerExpr, varTypes);
      const staticList = ownerType ? TYPE_MEMBERS[ownerType] ?? [] : [];
      const merged = new Map<string, PySymbolDef>();
      for (const s of staticList) merged.set(s.name, s);

      const liveTarget =
        normalizeIntrospectExpr(memberCtx.ownerExpr) ?? mapTypeToRootExpr(ownerType);
      if (liveTarget && isPyodideWarmed()) {
        const liveItems = await introspectPython(liveTarget);
        if (liveItems.length > 0) {
          let cacheMap = liveSymbolCache.get(liveTarget);
          if (!cacheMap) {
            cacheMap = new Map<string, PySymbolDef>();
            liveSymbolCache.set(liveTarget, cacheMap);
          }
          for (const item of liveItems) {
            const sym = introspectItemToSymbol(item);
            if (!cacheMap.has(sym.name)) cacheMap.set(sym.name, sym);
            const existing = merged.get(sym.name);
            if (!existing) {
              merged.set(sym.name, sym);
            } else if (!existing.signature && sym.signature) {
              merged.set(sym.name, { ...existing, signature: sym.signature });
            }
          }
        }
      }

      if (merged.size === 0) return null;
      return {
        from: memberCtx.from,
        validFor: /^[A-Za-z0-9_]*$/,
        options: [...merged.values()].map((sym, i) => toCompletionOption(sym, i < staticList.length ? 12 : 0)),
      };
    }

    // 2) Подсказка именованных параметров внутри вызова функции
    const activeCall = findActiveCall(doc, pos);
    const word = context.matchBefore(/[A-Za-z_]\w*/);
    const argStartCheck = (() => {
      const beforeWord = doc.slice(0, word ? word.from : pos).trimEnd();
      return beforeWord.endsWith('(') || beforeWord.endsWith(',');
    })();

    const argOptions: Completion[] = [];
    if (activeCall && argStartCheck && (context.explicit || (word && word.text.length >= 1))) {
      const callable = lookupCachedCallable(activeCall.callee, varTypes);
      const paramNames =
        callable?.params && callable.params.length > 0
          ? callable.params
          : parseParamListFromSignature(callable?.signature);
      for (const pName of paramNames) {
        argOptions.push({
          label: `${pName}=`,
          type: 'arg',
          detail: activeCall.callee,
          info: `Именованный аргумент ${activeCall.callee}`,
          boost: 24,
        });
      }
    }

    if (argOptions.length > 0 && (!word || word.text.length < 2) && !context.explicit) {
      return {
        from: word ? word.from : pos,
        validFor: /^[A-Za-z0-9_]*$/,
        options: argOptions,
      };
    }

    if (!word && !context.explicit) return null;
    if (word && !context.explicit && word.text.length < 2) return null;

    // 3) Локальные переменные, модули, builtins, ключевые слова
    const locals = extractLocalIdentifiers(doc);
    const seen = new Set<string>();
    const options: Completion[] = [...argOptions];

    for (const loc of locals) {
      if (seen.has(loc)) continue;
      seen.add(loc);
      const inferred = varTypes.get(loc);
      options.push({
        label: loc,
        type: 'variable',
        ...(inferred ? { detail: inferred } : {}),
        info: inferred ? `Переменная (${inferred})` : 'Локальное имя',
        boost: 14,
      });
    }

    const hasPkg = (pkg: 'numpy' | 'pandas', alias: string) =>
      !opts.packages ||
      opts.packages.length === 0 ||
      opts.packages.includes(pkg) ||
      new RegExp(`\\b(?:${pkg}|${alias})\\b`).test(doc);

    const pkgHints: Array<{ name: string; info: string }> = [
      ...(hasPkg('numpy', 'np')
        ? [{ name: 'np', info: 'Библиотека NumPy (импортирована как np)' }]
        : []),
      ...(hasPkg('pandas', 'pd')
        ? [{ name: 'pd', info: 'Библиотека Pandas (импортирована как pd)' }]
        : []),
      { name: 'math', info: 'Стандартный модуль math' },
    ];
    for (const pkg of pkgHints) {
      if (seen.has(pkg.name)) continue;
      seen.add(pkg.name);
      options.push({ label: pkg.name, type: 'namespace', info: pkg.info, boost: 10 });
    }

    for (const sym of PYTHON_BUILTINS) {
      if (seen.has(sym.name)) continue;
      seen.add(sym.name);
      options.push(toCompletionOption(sym, 4));
    }

    for (const sym of PYTHON_KEYWORDS) {
      if (seen.has(sym.name)) continue;
      seen.add(sym.name);
      options.push(toCompletionOption(sym, 0));
    }

    return {
      from: word ? word.from : pos,
      validFor: /^[A-Za-z0-9_]*$/,
      options,
    };
  };

  const signatureTooltipField = StateField.define<{ dismissedAt: number | null; tooltip: Tooltip | null }>({
    create() {
      return { dismissedAt: null, tooltip: null };
    },
    update(prev, tr) {
      let dismissedAt = prev.dismissedAt;
      let forceRecompute = false;
      for (const eff of tr.effects) {
        if (eff.is(dismissSigEffect)) {
          if (eff.value === -1) {
            dismissedAt = null;
            forceRecompute = true;
          } else {
            dismissedAt = eff.value;
          }
        }
        if (eff.is(hintsChangeEffect)) forceRecompute = true;
      }

      if (!hintsEnabled) return { dismissedAt: null, tooltip: null };
      if (!tr.docChanged && !tr.selection && !forceRecompute) return prev;

      const doc = tr.state.doc.toString();
      const head = tr.state.selection.main.head;
      const active = findActiveCall(doc, head);

      if (!active) {
        return { dismissedAt: null, tooltip: null };
      }
      if (dismissedAt === active.callStart && !forceRecompute) {
        return { dismissedAt, tooltip: null };
      }
      if (dismissedAt !== active.callStart) dismissedAt = null;

      const varTypes = inferVarTypes(doc);
      const sym = lookupCachedCallable(active.callee, varTypes);
      if (!sym?.signature) {
        return { dismissedAt, tooltip: null };
      }

      const tooltip: Tooltip = {
        pos: active.callStart,
        above: true,
        strictSide: false,
        create: () => ({
          dom: buildSignatureDom(active.callee, sym, active.argIndex),
        }),
      };
      return { dismissedAt, tooltip };
    },
    provide: (f) => showTooltip.from(f, (v) => v.tooltip),
  });

  const scheduleLiveLint = (doc: string) => {
    if (lintTimer !== undefined) window.clearTimeout(lintTimer);
    if (destroyed) return;
    lintTimer = window.setTimeout(async () => {
      if (destroyed) return;
      if (view.state.doc.toString() !== doc) return;

      const curState = view.state.field(errorStateField, false)?.payload;
      const fastErr = findLezerSyntaxError(view.state);
      if (fastErr) {
        view.dispatch({ effects: setErrorEffect.of(fastErr) });
        renderErrInline(fastErr);
      }

      if (!isPyodideWarmed()) {
        if (!fastErr && curState?.source === 'lint') {
          view.dispatch({ effects: setErrorEffect.of(null) });
          renderErrInline(null);
        }
        return;
      }

      const res = await lintPythonSyntax(doc);
      if (destroyed) return;
      if (view.state.doc.toString() !== doc) return;
      const latestState = view.state.field(errorStateField, false)?.payload;
      if (res) {
        const nextPayload: ErrorStatePayload = {
          line: res.line,
          ...(typeof res.col === 'number' ? { col: res.col } : {}),
          message: res.message,
          source: 'lint',
        };
        view.dispatch({ effects: setErrorEffect.of(nextPayload) });
        renderErrInline(nextPayload);
      } else if (latestState?.source === 'lint') {
        view.dispatch({ effects: setErrorEffect.of(null) });
        renderErrInline(null);
      }
    }, 320);
  };

  const priorityKeys = Prec.highest(
    keymap.of([
      {
        key: 'Ctrl-Space',
        run: (v) => {
          v.dispatch({ effects: dismissSigEffect.of(-1) });
          return startCompletion(v);
        },
      },
      {
        key: 'Mod-Enter',
        run: () => {
          tabEscaped = false;
          opts.onRun?.();
          return true;
        },
      },
      {
        key: 'Escape',
        run: (v) => {
          if (completionStatus(v.state)) {
            return closeCompletion(v);
          }
          const sigState = v.state.field(signatureTooltipField, false);
          if (sigState?.tooltip) {
            v.dispatch({ effects: dismissSigEffect.of(sigState.tooltip.pos) });
            return true;
          }
          tabEscaped = true;
          return false;
        },
      },
      {
        key: 'Tab',
        run: (v) => {
          if (completionStatus(v.state) === 'active') {
            return acceptCompletion(v);
          }
          if (tabEscaped) {
            tabEscaped = false;
            return false;
          }
          const sel = v.state.selection.main;
          if (!sel.empty) {
            return indentMore(v);
          }
          v.dispatch(v.state.replaceSelection('    '));
          return true;
        },
      },
      {
        key: 'Shift-Tab',
        run: indentLess,
      },
      {
        key: 'Mod-/',
        run: toggleComment,
      },
    ]),
  );

  const initialValue = String(opts.value ?? '').replace(/\r\n/g, '\n');

  const view = new EditorView({
    parent: cmHost,
    state: EditorState.create({
      doc: initialValue,
      extensions: [
        priorityKeys,
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        indentUnit.of('    '),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        python(),
        syntaxHighlighting(pyHighlightStyle),
        cmBaseTheme,
        errorStateField,
        signatureTooltipField,
        autocompletion({
          override: [pyCompletionSource],
          activateOnTyping: true,
          activateOnTypingDelay: 90,
          maxRenderedOptions: 14,
          icons: false,
          defaultKeymap: true,
          addToOptions: [
            {
              position: 20,
              render: (completion) => renderKindBadge(completion),
            },
          ],
          positionInfo(_view, list, _option, info, space) {
            const infoHeight = info.bottom - info.top;
            const spaceBelow = space.bottom - list.bottom;
            const spaceAbove = list.top - space.top;
            const placeAbove = spaceBelow < infoHeight + 12 && spaceAbove > spaceBelow;

            if (placeAbove) {
              return {
                style: 'bottom: 100%; top: auto; left: -2px; right: -2px; width: auto; max-width: none;',
                class: 'cm-completionInfo-above',
              };
            }
            return {
              style: 'top: 100%; bottom: auto; left: -2px; right: -2px; width: auto; max-width: none;',
              class: 'cm-completionInfo-below',
            };
          },
        }),
        keymap.of([
          ...closeBracketsKeymap,
          ...completionKeymap,
          ...historyKeymap,
          ...defaultKeymap,
        ]),
        EditorView.contentAttributes.of({
          'aria-label': opts.ariaLabel || 'Редактор кода Python',
          autocapitalize: 'off',
          autocorrect: 'off',
          spellcheck: 'false',
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            syncLineSizing(update.state.doc.lines);
            const curErr = update.state.field(errorStateField, false)?.payload ?? null;
            renderErrInline(curErr);
            const text = update.state.doc.toString();
            if (!silentChange) {
              opts.onChange?.(text);
            }
            scheduleLiveLint(text);
          }
        }),
      ],
    }),
  });

  renderHintToggle();
  syncLineSizing(view.state.doc.lines);

  const onHintToggleClick = () => {
    hintsEnabled = !hintsEnabled;
    saveHintsPref(hintsEnabled);
    renderHintToggle();
    if (!hintsEnabled) {
      closeCompletion(view);
      view.dispatch({ effects: hintsChangeEffect.of(false) });
    } else {
      view.dispatch({ effects: hintsChangeEffect.of(true) });
      startCompletion(view);
    }
    view.focus();
  };

  const onSyncHintsEvent = (ev: Event) => {
    if (destroyed) return;
    if (ev instanceof CustomEvent && typeof ev.detail?.enabled === 'boolean') {
      hintsEnabled = ev.detail.enabled;
      renderHintToggle();
      view.dispatch({ effects: hintsChangeEffect.of(hintsEnabled) });
    }
  };

  const onPyWarmed = () => {
    if (destroyed) return;
    const curState = view.state.field(errorStateField, false)?.payload;
    if (curState?.source !== 'runtime') {
      scheduleLiveLint(view.state.doc.toString());
    }
  };

  hintBtn.addEventListener('click', onHintToggleClick);
  window.addEventListener(HINTS_SYNC_EVENT, onSyncHintsEvent);
  window.addEventListener('sp:py-warmed', onPyWarmed);

  return {
    getValue: () => view.state.doc.toString(),
    setValue: (val: string, silent = false) => {
      const next = String(val ?? '').replace(/\r\n/g, '\n');
      if (lintTimer !== undefined) window.clearTimeout(lintTimer);
      silentChange = silent;
      try {
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: next },
          selection: { anchor: next.length },
          effects: setErrorEffect.of(null),
        });
        renderErrInline(null);
        syncLineSizing(view.state.doc.lines);
      } finally {
        silentChange = false;
      }
    },
    setError: (err: PyLintError | null) => {
      const payload: ErrorStatePayload | null = err
        ? {
            line: err.line,
            ...(typeof err.col === 'number' ? { col: err.col } : {}),
            message: err.message,
            source: 'runtime',
          }
        : null;
      view.dispatch({ effects: setErrorEffect.of(payload) });
      renderErrInline(payload);
    },
    focus: () => view.focus(),
    destroy: () => {
      destroyed = true;
      if (lintTimer !== undefined) window.clearTimeout(lintTimer);
      hintBtn.removeEventListener('click', onHintToggleClick);
      window.removeEventListener(HINTS_SYNC_EVENT, onSyncHintsEvent);
      window.removeEventListener('sp:py-warmed', onPyWarmed);
      view.destroy();
    },
  };
}
