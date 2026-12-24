// Статический словарь Python / NumPy / Pandas с русскими подсказками, выводом типов и разбором вызовов.
export type PyTypeName =
  | 'np'
  | 'ndarray'
  | 'np.linalg'
  | 'np.random'
  | 'pd'
  | 'DataFrame'
  | 'Series'
  | 'GroupBy'
  | 'Rolling'
  | 'StrAccessor'
  | 'DtAccessor'
  | 'math'
  | 'list'
  | 'dict'
  | 'str'
  | 'set';

export type PySymbolKind =
  | 'function'
  | 'method'
  | 'property'
  | 'class'
  | 'module'
  | 'keyword'
  | 'constant';

export interface PySymbolDef {
  name: string;
  kind: PySymbolKind;
  signature?: string;
  params?: string[];
  info: string;
  returns?: PyTypeName;
}

function parseParams(sig?: string): string[] {
  if (!sig || !sig.startsWith('(') || !sig.endsWith(')')) return [];
  const inner = sig.slice(1, -1).trim();
  if (!inner) return [];
  const params: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i <= inner.length; i++) {
    const ch = i < inner.length ? inner[i] : ',';
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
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
      const part = inner.slice(start, i).trim();
      start = i + 1;
      if (!part || part === '*' || part === '/') continue;
      const eq = part.indexOf('=');
      const raw = (eq >= 0 ? part.slice(0, eq) : part).trim().replace(/^\*+/, '');
      if (raw && raw !== 'self' && raw !== 'cls' && raw !== '…' && raw !== '...') {
        params.push(raw);
      }
    }
  }
  return params;
}

const make = (
  kind: PySymbolKind,
  name: string,
  signature: string | undefined,
  info: string,
  returns?: PyTypeName,
): PySymbolDef => ({
  name,
  kind,
  ...(signature ? { signature, params: parseParams(signature) } : {}),
  info,
  ...(returns ? { returns } : {}),
});

const fn = (name: string, sig: string, info: string, returns?: PyTypeName) =>
  make('function', name, sig, info, returns);
const meth = (name: string, sig: string, info: string, returns?: PyTypeName) =>
  make('method', name, sig, info, returns);
const prop = (name: string, info: string, returns?: PyTypeName) =>
  make('property', name, undefined, info, returns);
const cls = (name: string, sig: string, info: string, returns?: PyTypeName) =>
  make('class', name, sig, info, returns);
const mod = (name: string, info: string, returns?: PyTypeName) =>
  make('module', name, undefined, info, returns);
const cst = (name: string, info: string) => make('constant', name, undefined, info);
const kw = (name: string, info: string) => make('keyword', name, undefined, info);

export const PYTHON_KEYWORDS: PySymbolDef[] = [
  kw('def', 'Объявление функции'),
  kw('return', 'Возврат значения из функции'),
  kw('if', 'Условный оператор'),
  kw('elif', 'Альтернативное условие'),
  kw('else', 'Ветка иначе'),
  kw('for', 'Цикл по итерируемому объекту'),
  kw('while', 'Цикл с предусловием'),
  kw('in', 'Проверка вхождения / итерация'),
  kw('not', 'Логическое отрицание'),
  kw('and', 'Логическое И'),
  kw('or', 'Логическое ИЛИ'),
  kw('is', 'Проверка идентичности объектов'),
  kw('None', 'Пустое значение (отсутствие объекта)'),
  kw('True', 'Логическая истина'),
  kw('False', 'Логическая ложь'),
  kw('lambda', 'Анонимная функция в одну строку'),
  kw('with', 'Контекстный менеджер'),
  kw('as', 'Псевдоним в import или with'),
  kw('import', 'Импорт модуля'),
  kw('from', 'Импорт из модуля'),
  kw('try', 'Блок перехвата исключений'),
  kw('except', 'Обработчик исключения'),
  kw('finally', 'Блок гарантированного выполнения'),
  kw('raise', 'Возбудить исключение'),
  kw('pass', 'Пустая инструкция'),
  kw('break', 'Досрочный выход из цикла'),
  kw('continue', 'Переход к следующей итерации'),
  kw('yield', 'Генерация значения в генераторе'),
  kw('class', 'Объявление класса'),
  kw('assert', 'Проверка инварианта / условия'),
  kw('del', 'Удаление переменной или элемента'),
  kw('global', 'Доступ к глобальной переменной'),
  kw('nonlocal', 'Доступ к переменной внешней функции'),
];

export const PYTHON_BUILTINS: PySymbolDef[] = [
  fn('len', '(obj)', 'Количество элементов в объекте'),
  fn('range', '(start, stop=..., step=1)', 'Последовательность целых чисел'),
  fn('enumerate', '(iterable, start=0)', 'Пары (индекс, элемент) при переборе'),
  fn('zip', '(*iterables, strict=False)', 'Объединение нескольких последовательностей по элементам'),
  fn('sorted', '(iterable, key=None, reverse=False)', 'Новый отсортированный список', 'list'),
  fn('sum', '(iterable, start=0)', 'Сумма элементов последовательности'),
  fn('min', '(iterable, key=None, default=...)', 'Минимальный элемент'),
  fn('max', '(iterable, key=None, default=...)', 'Максимальный элемент'),
  fn('abs', '(x)', 'Модуль числа'),
  fn('round', '(number, ndigits=None)', 'Округление числа'),
  fn('any', '(iterable)', 'True, если хотя бы один элемент истинный'),
  fn('all', '(iterable)', 'True, если все элементы истинные'),
  fn('map', '(func, *iterables)', 'Применить функцию к каждому элементу'),
  fn('filter', '(function, iterable)', 'Оставить элементы, где function вернула True'),
  fn('isinstance', '(obj, class_or_tuple)', 'Проверка типа объекта'),
  fn('type', '(obj)', 'Тип объекта'),
  fn('print', '(*objects, sep=" ", end="\\n")', 'Печать значений в stdout'),
  fn('reversed', '(sequence)', 'Итератор в обратном порядке'),
  fn('pow', '(base, exp, mod=None)', 'Возведение в степень'),
  fn('divmod', '(a, b)', 'Частное и остаток от деления (a // b, a % b)'),
  fn('hash', '(obj)', 'Хэш объекта'),
  fn('id', '(obj)', 'Идентификатор объекта в памяти'),
  fn('callable', '(obj)', 'Можно ли вызывать объект как функцию'),
  cls('list', '(iterable=())', 'Создать список (list)', 'list'),
  cls('dict', '(**kwargs)', 'Создать словарь (dict)', 'dict'),
  cls('set', '(iterable=())', 'Создать множество (set)', 'set'),
  cls('tuple', '(iterable=())', 'Создать кортеж (tuple)'),
  cls('str', '(object="")', 'Преобразовать в строку (str)', 'str'),
  cls('int', '(x=0, base=10)', 'Преобразовать в целое число'),
  cls('float', '(x=0.0)', 'Преобразовать в вещественное число'),
  cls('bool', '(x=False)', 'Преобразовать в логическое значение'),
  cls('slice', '(start, stop, step=None)', 'Объект среза для индексации'),
];

const NP_MEMBERS: PySymbolDef[] = [
  fn('array', '(object, dtype=None, copy=True, ndmin=0)', 'Создать массив ndarray из списка или кортежа', 'ndarray'),
  fn('asarray', '(a, dtype=None, order=None)', 'Преобразовать входные данные в ndarray без лишней копии', 'ndarray'),
  fn('zeros', '(shape, dtype=float, order="C")', 'Массив заданной формы, заполненный нулями', 'ndarray'),
  fn('ones', '(shape, dtype=float, order="C")', 'Массив заданной формы, заполненный единицами', 'ndarray'),
  fn('full', '(shape, fill_value, dtype=None)', 'Массив заданной формы с константным значением', 'ndarray'),
  fn('empty', '(shape, dtype=float, order="C")', 'Неинициализированный массив заданной формы', 'ndarray'),
  fn('zeros_like', '(a, dtype=None, shape=None)', 'Массив нулей такой же формы и типа, как a', 'ndarray'),
  fn('ones_like', '(a, dtype=None, shape=None)', 'Массив единиц такой же формы и типа, как a', 'ndarray'),
  fn('full_like', '(a, fill_value, dtype=None)', 'Массив с fill_value такой же формы, как a', 'ndarray'),
  fn('empty_like', '(prototype, dtype=None)', 'Неинициализированный массив по форме prototype', 'ndarray'),
  fn('arange', '(start, stop=None, step=1, dtype=None)', 'Одномерный массив с равномерным шагом', 'ndarray'),
  fn('linspace', '(start, stop, num=50, endpoint=True, dtype=None)', 'num точек равномерно на отрезке [start, stop]', 'ndarray'),
  fn('logspace', '(start, stop, num=50, endpoint=True, base=10.0)', 'num точек в логарифмической шкале', 'ndarray'),
  fn('geomspace', '(start, stop, num=50, endpoint=True)', 'Геометрическая прогрессия на отрезке', 'ndarray'),
  fn('eye', '(N, M=None, k=0, dtype=float)', 'Матрица с единицами на k-й диагонали', 'ndarray'),
  fn('identity', '(n, dtype=None)', 'Квадратная единичная матрица размера n×n', 'ndarray'),
  fn('diag', '(v, k=0)', 'Извлечь диагональ матрицы или построить диагональную матрицу', 'ndarray'),
  fn('diagflat', '(v, k=0)', 'Построить диагональную матрицу из плоского массива', 'ndarray'),
  fn('triu', '(m, k=0)', 'Верхнетреугольная часть матрицы', 'ndarray'),
  fn('tril', '(m, k=0)', 'Нижнетреугольная часть матрицы', 'ndarray'),
  fn('copy', '(a, order="K", subok=False)', 'Глубокая копия массива', 'ndarray'),
  fn('reshape', '(a, newshape, order="C")', 'Изменить форму массива без смены данных', 'ndarray'),
  fn('ravel', '(a, order="C")', 'Развернуть массив в 1D (по возможности view)', 'ndarray'),
  fn('transpose', '(a, axes=None)', 'Переставить оси массива', 'ndarray'),
  fn('swapaxes', '(a, axis1, axis2)', 'Поменять две оси местами', 'ndarray'),
  fn('moveaxis', '(a, source, destination)', 'Перенести ось на новую позицию', 'ndarray'),
  fn('squeeze', '(a, axis=None)', 'Убрать оси размера 1', 'ndarray'),
  fn('expand_dims', '(a, axis)', 'Добавить новую ось размера 1 по индексу axis', 'ndarray'),
  fn('concatenate', '(arrays, axis=0, out=None, dtype=None)', 'Соединить кортеж массивов вдоль существующей оси', 'ndarray'),
  fn('stack', '(arrays, axis=0, out=None)', 'Сложить массивы вдоль новой оси', 'ndarray'),
  fn('vstack', '(tup)', 'Склеить массивы вертикально (по оси 0)', 'ndarray'),
  fn('hstack', '(tup)', 'Склеить массивы горизонтально (по оси 1)', 'ndarray'),
  fn('dstack', '(tup)', 'Склеить массивы по глубине (ось 2)', 'ndarray'),
  fn('column_stack', '(tup)', 'Склеить 1D-векторы как столбцы 2D-матрицы', 'ndarray'),
  fn('split', '(ary, indices_or_sections, axis=0)', 'Разбить массив на подмассивы', 'list'),
  fn('array_split', '(ary, indices_or_sections, axis=0)', 'Разбить массив на примерно равные части', 'list'),
  fn('tile', '(A, reps)', 'Размножить массив, повторив его reps раз', 'ndarray'),
  fn('repeat', '(a, repeats, axis=None)', 'Повторить каждый элемент массива', 'ndarray'),
  fn('pad', '(array, pad_width, mode="constant", constant_values=0)', 'Дополнить границы массива отступами', 'ndarray'),
  fn('where', '(condition, x=None, y=None)', 'Выбрать из x/y по условию или вернуть индексы истинных элементов', 'ndarray'),
  fn('argwhere', '(a)', 'Координаты всех ненулевых элементов (N×ndim)', 'ndarray'),
  fn('nonzero', '(a)', 'Кортеж массивов индексов ненулевых элементов'),
  fn('flatnonzero', '(a)', '1D-индексы ненулевых элементов плоского вида', 'ndarray'),
  fn('select', '(condlist, choicelist, default=0)', 'Выбор значений по списку условий и вариантов', 'ndarray'),
  fn('extract', '(condition, arr)', 'Элементы arr в позициях, где condition истинно', 'ndarray'),
  fn('take', '(a, indices, axis=None, mode="raise")', 'Выбрать элементы вдоль оси по индексам', 'ndarray'),
  fn('clip', '(a, a_min, a_max, out=None)', 'Ограничить значения диапазоном [a_min, a_max]', 'ndarray'),
  fn('round', '(a, decimals=0, out=None)', 'Округление элементов массива', 'ndarray'),
  fn('floor', '(x, out=None)', 'Округление вниз до целого', 'ndarray'),
  fn('ceil', '(x, out=None)', 'Округление вверх до целого', 'ndarray'),
  fn('trunc', '(x, out=None)', 'Отбросить дробную часть к нулю', 'ndarray'),
  fn('abs', '(x, out=None)', 'Модуль каждого элемента', 'ndarray'),
  fn('sign', '(x, out=None)', 'Знак числа (-1, 0, +1)', 'ndarray'),
  fn('sqrt', '(x, out=None)', 'Квадратный корень поэлементно', 'ndarray'),
  fn('exp', '(x, out=None)', 'Экспонента e^x поэлементно', 'ndarray'),
  fn('log', '(x, out=None)', 'Натуральный логарифм ln(x)', 'ndarray'),
  fn('log2', '(x, out=None)', 'Двоичный логарифм', 'ndarray'),
  fn('log10', '(x, out=None)', 'Десятичный логарифм', 'ndarray'),
  fn('sin', '(x, out=None)', 'Синус поэлементно', 'ndarray'),
  fn('cos', '(x, out=None)', 'Косинус поэлементно', 'ndarray'),
  fn('tan', '(x, out=None)', 'Тангенс поэлементно', 'ndarray'),
  fn('maximum', '(x1, x2, out=None)', 'Поэлементный максимум двух массивов', 'ndarray'),
  fn('minimum', '(x1, x2, out=None)', 'Поэлементный минимум двух массивов', 'ndarray'),
  fn('dot', '(a, b, out=None)', 'Скалярное или матричное произведение', 'ndarray'),
  fn('matmul', '(x1, x2, out=None)', 'Матричное умножение (поддерживает батчи)', 'ndarray'),
  fn('inner', '(a, b)', 'Внутреннее произведение по последним осям', 'ndarray'),
  fn('outer', '(a, b, out=None)', 'Внешнее произведение двух векторов', 'ndarray'),
  fn('tensordot', '(a, b, axes=2)', 'Свёртка тензоров по заданным осям', 'ndarray'),
  fn('einsum', '(subscripts, *operands, optimize=False)', 'Вычисление тензорных выражений по нотации Эйнштейна', 'ndarray'),
  fn('cross', '(a, b, axis=-1)', 'Векторное произведение в 3D/2D', 'ndarray'),
  fn('sum', '(a, axis=None, dtype=None, keepdims=False)', 'Сумма элементов вдоль оси', 'ndarray'),
  fn('prod', '(a, axis=None, dtype=None, keepdims=False)', 'Произведение элементов вдоль оси', 'ndarray'),
  fn('mean', '(a, axis=None, dtype=None, keepdims=False)', 'Среднее арифметическое вдоль оси', 'ndarray'),
  fn('median', '(a, axis=None, keepdims=False)', 'Медиана вдоль оси', 'ndarray'),
  fn('std', '(a, axis=None, ddof=0, keepdims=False)', 'Стандартное отклонение', 'ndarray'),
  fn('var', '(a, axis=None, ddof=0, keepdims=False)', 'Дисперсия вдоль оси', 'ndarray'),
  fn('min', '(a, axis=None, keepdims=False)', 'Минимум вдоль оси', 'ndarray'),
  fn('max', '(a, axis=None, keepdims=False)', 'Максимум вдоль оси', 'ndarray'),
  fn('argmin', '(a, axis=None, keepdims=False)', 'Индекс минимального элемента', 'ndarray'),
  fn('argmax', '(a, axis=None, keepdims=False)', 'Индекс максимального элемента', 'ndarray'),
  fn('argsort', '(a, axis=-1, kind=None)', 'Индексы, сортирующие массив', 'ndarray'),
  fn('sort', '(a, axis=-1, kind=None)', 'Отсортированная копия массива', 'ndarray'),
  fn('lexsort', '(keys, axis=-1)', 'Индексы сортировки по нескольким ключам', 'ndarray'),
  fn('partition', '(a, kth, axis=-1)', 'Частичная перестановка: k-й элемент на своём месте', 'ndarray'),
  fn('argpartition', '(a, kth, axis=-1)', 'Индексы для k наименьших/наибольших элементов', 'ndarray'),
  fn('searchsorted', '(a, v, side="left")', 'Индексы вставки v в отсортированный массив a', 'ndarray'),
  fn('unique', '(ar, return_index=False, return_inverse=False, return_counts=False, axis=None)', 'Отсортированные уникальные элементы', 'ndarray'),
  fn('isin', '(element, test_elements, assume_unique=False, invert=False)', 'Булева маска вхождения в test_elements', 'ndarray'),
  fn('intersect1d', '(ar1, ar2, assume_unique=False)', 'Пересечение двух 1D-массивов', 'ndarray'),
  fn('union1d', '(ar1, ar2)', 'Объединение двух 1D-массивов', 'ndarray'),
  fn('setdiff1d', '(ar1, ar2)', 'Элементы ar1, которых нет в ar2', 'ndarray'),
  fn('all', '(a, axis=None, keepdims=False)', 'Истинно ли условие для всех элементов', 'ndarray'),
  fn('any', '(a, axis=None, keepdims=False)', 'Истинно ли условие хотя бы для одного элемента', 'ndarray'),
  fn('isnan', '(x)', 'Булева маска NaN-значений', 'ndarray'),
  fn('isinf', '(x)', 'Булева маска бесконечностей ±inf', 'ndarray'),
  fn('isfinite', '(x)', 'Булева маска конечных значений', 'ndarray'),
  fn('nan_to_num', '(x, copy=True, nan=0.0, posinf=None, neginf=None)', 'Заменить NaN и inf на числа', 'ndarray'),
  fn('nansum', '(a, axis=None, keepdims=False)', 'Сумма с игнорированием NaN', 'ndarray'),
  fn('nanmean', '(a, axis=None, keepdims=False)', 'Среднее с игнорированием NaN', 'ndarray'),
  fn('nanmin', '(a, axis=None, keepdims=False)', 'Минимум без учёта NaN', 'ndarray'),
  fn('nanmax', '(a, axis=None, keepdims=False)', 'Максимум без учёта NaN', 'ndarray'),
  fn('percentile', '(a, q, axis=None, keepdims=False)', 'q-й процентиль (0..100)', 'ndarray'),
  fn('quantile', '(a, q, axis=None, keepdims=False)', 'q-й квантиль (0..1)', 'ndarray'),
  fn('histogram', '(a, bins=10, range=None, density=None)', 'Частотная гистограмма (counts, bin_edges)'),
  fn('bincount', '(x, weights=None, minlength=0)', 'Сколько раз встречается каждое целое >= 0', 'ndarray'),
  fn('cumsum', '(a, axis=None, dtype=None)', 'Накопленная сумма', 'ndarray'),
  fn('cumprod', '(a, axis=None, dtype=None)', 'Накопленное произведение', 'ndarray'),
  fn('diff', '(a, n=1, axis=-1, prepend=..., append=...)', 'Последовательные разности вдоль оси', 'ndarray'),
  fn('gradient', '(f, *varargs, axis=None)', 'Численный градиент массива', 'ndarray'),
  fn('meshgrid', '(*xi, indexing="xy")', 'Координатные сетки из 1D-векторов', 'list'),
  fn('broadcast_to', '(array, shape)', 'Привести форму массива к shape без копии данных', 'ndarray'),
  fn('fromiter', '(iter, dtype, count=-1)', 'Создать 1D-массив из итератора', 'ndarray'),
  fn('vectorize', '(pyfunc, otypes=None, signature=None)', 'Обёртка Python-функции для поэлементного вызова'),
  fn('allclose', '(a, b, rtol=1e-05, atol=1e-08, equal_nan=False)', 'Близки ли два массива с заданным допуском'),
  fn('isclose', '(a, b, rtol=1e-05, atol=1e-08, equal_nan=False)', 'Поэлементная проверка близости чисел', 'ndarray'),
  fn('array_equal', '(a1, a2, equal_nan=False)', 'Совпадают ли форма и элементы двух массивов'),
  fn('corrcoef', '(x, y=None, rowvar=True)', 'Матрица коэффициентов корреляции Пирсона', 'ndarray'),
  fn('cov', '(m, y=None, rowvar=True, bias=False, ddof=None)', 'Ковариационная матрица', 'ndarray'),
  mod('linalg', 'Подмодуль линейной алгебры NumPy', 'np.linalg'),
  mod('random', 'Подмодуль генераторов случайных чисел NumPy', 'np.random'),
  cst('nan', 'Не число (Not a Number, float)'),
  cst('inf', 'Положительная бесконечность'),
  cst('pi', 'Число π ≈ 3.14159265'),
  cst('e', 'Число Эйлера e ≈ 2.71828182'),
  cst('newaxis', 'Синоним None для добавления оси размера 1'),
  cst('int64', '64-битный целочисленный тип'),
  cst('int32', '32-битный целочисленный тип'),
  cst('float64', '64-битный тип с плавающей точкой'),
  cst('float32', '32-битный тип с плавающей точкой'),
  cst('bool_', 'Логический тип NumPy'),
  cst('uint8', 'Беззнаковый 8-битный целый тип (0..255)'),
];

const NDARRAY_MEMBERS: PySymbolDef[] = [
  prop('shape', 'Кортеж размеров массива по осям'),
  prop('ndim', 'Число измерений (осей) массива'),
  prop('size', 'Общее количество элементов'),
  prop('dtype', 'Тип данных элементов массива'),
  prop('T', 'Транспонированный вид массива', 'ndarray'),
  prop('flat', '1D-итератор по всем элементам'),
  prop('real', 'Вещественная часть', 'ndarray'),
  prop('imag', 'Мнимая часть', 'ndarray'),
  prop('itemsize', 'Размер одного элемента в байтах'),
  prop('nbytes', 'Суммарный размер буфера в байтах'),
  meth('reshape', '(*shape, order="C")', 'Изменить форму массива', 'ndarray'),
  meth('ravel', '(order="C")', 'Развернуть массив в 1D', 'ndarray'),
  meth('flatten', '(order="C")', 'Копия массива в 1D', 'ndarray'),
  meth('transpose', '(*axes)', 'Переставить оси', 'ndarray'),
  meth('swapaxes', '(axis1, axis2)', 'Поменять местами две оси', 'ndarray'),
  meth('squeeze', '(axis=None)', 'Удалить оси размера 1', 'ndarray'),
  meth('astype', '(dtype, copy=True)', 'Привести элементы к новому типу', 'ndarray'),
  meth('copy', '(order="C")', 'Копия массива', 'ndarray'),
  meth('view', '(dtype=None)', 'Новый вид на те же данные в памяти', 'ndarray'),
  meth('fill', '(value)', 'Заполнить массив на месте одним значением'),
  meth('tolist', '()', 'Преобразовать во вложенные списки Python', 'list'),
  meth('item', '(*args)', 'Извлечь скалярное Python-значение'),
  meth('sum', '(axis=None, dtype=None, keepdims=False)', 'Сумма по оси', 'ndarray'),
  meth('prod', '(axis=None, dtype=None, keepdims=False)', 'Произведение по оси', 'ndarray'),
  meth('mean', '(axis=None, dtype=None, keepdims=False)', 'Среднее по оси', 'ndarray'),
  meth('std', '(axis=None, ddof=0, keepdims=False)', 'Стандартное отклонение', 'ndarray'),
  meth('var', '(axis=None, ddof=0, keepdims=False)', 'Дисперсия', 'ndarray'),
  meth('min', '(axis=None, keepdims=False)', 'Минимум по оси', 'ndarray'),
  meth('max', '(axis=None, keepdims=False)', 'Максимум по оси', 'ndarray'),
  meth('argmin', '(axis=None, keepdims=False)', 'Индекс минимума', 'ndarray'),
  meth('argmax', '(axis=None, keepdims=False)', 'Индекс максимума', 'ndarray'),
  meth('cumsum', '(axis=None, dtype=None)', 'Накопленная сумма', 'ndarray'),
  meth('cumprod', '(axis=None, dtype=None)', 'Накопленное произведение', 'ndarray'),
  meth('sort', '(axis=-1, kind=None)', 'Сортировать массив НА МЕСТЕ'),
  meth('argsort', '(axis=-1, kind=None)', 'Индексы сортировки', 'ndarray'),
  meth('clip', '(min=None, max=None)', 'Обрезать значения по диапазону', 'ndarray'),
  meth('round', '(decimals=0)', 'Округлить элементы', 'ndarray'),
  meth('all', '(axis=None, keepdims=False)', 'Все ли элементы истинны', 'ndarray'),
  meth('any', '(axis=None, keepdims=False)', 'Есть ли хотя бы один истинный элемент', 'ndarray'),
  meth('nonzero', '()', 'Индексы ненулевых элементов'),
  meth('dot', '(b)', 'Матричное / скалярное умножение на b', 'ndarray'),
  meth('diagonal', '(offset=0, axis1=0, axis2=1)', 'Извлечь диагональ', 'ndarray'),
  meth('trace', '(offset=0, axis1=0, axis2=1)', 'Сумма диагональных элементов'),
  meth('repeat', '(repeats, axis=None)', 'Повторить элементы', 'ndarray'),
  meth('take', '(indices, axis=None)', 'Элементы по заданным индексам', 'ndarray'),
  meth('put', '(indices, values, mode="raise")', 'Записать values на плоские позиции indices'),
];

const NP_LINALG_MEMBERS: PySymbolDef[] = [
  fn('norm', '(x, ord=None, axis=None, keepdims=False)', 'Норма вектора или матрицы', 'ndarray'),
  fn('inv', '(a)', 'Обратная матрица A^(-1)', 'ndarray'),
  fn('pinv', '(a, rcond=1e-15)', 'Псевдообратная матрица Мура–Пенроуза', 'ndarray'),
  fn('solve', '(a, b)', 'Решить линейную систему Ax = b', 'ndarray'),
  fn('lstsq', '(a, b, rcond="warn")', 'Решение методом наименьших квадратов'),
  fn('det', '(a)', 'Определитель квадратной матрицы'),
  fn('slogdet', '(a)', 'Знак и логарифм модуля определителя'),
  fn('matrix_rank', '(A, tol=None)', 'Ранг матрицы'),
  fn('eig', '(a)', 'Собственные значения и правые собственные векторы'),
  fn('eigh', '(a, UPLO="L")', 'Собственные значения и векторы эрмитовой/симметричной матрицы'),
  fn('eigvals', '(a)', 'Только собственные значения', 'ndarray'),
  fn('svd', '(a, full_matrices=True, compute_uv=True)', 'Сингулярное разложение (U, S, Vt)'),
  fn('qr', '(a, mode="reduced")', 'QR-разложение матрицы'),
  fn('cholesky', '(a)', 'Разложение Холецкого (L @ L.T = A)', 'ndarray'),
  fn('matrix_power', '(a, n)', 'Возведение квадратной матрицы в целую степень n', 'ndarray'),
  fn('multi_dot', '(arrays)', 'Оптимальное по порядку скобок умножение цепочки матриц', 'ndarray'),
  fn('cond', '(x, p=None)', 'Число обусловленности матрицы'),
];

const NP_RANDOM_MEMBERS: PySymbolDef[] = [
  fn('default_rng', '(seed=None)', 'Рекомендуемый современный генератор случайных чисел'),
  fn('seed', '(seed=None)', 'Зафиксировать глобальный seed старого API'),
  fn('rand', '(*d)', 'Равномерные числа на [0, 1) заданной формы', 'ndarray'),
  fn('randn', '(*d)', 'Стандартное нормальное распределение N(0, 1)', 'ndarray'),
  fn('randint', '(low, high=None, size=None, dtype=int)', 'Случайные целые в [low, high)', 'ndarray'),
  fn('uniform', '(low=0.0, high=1.0, size=None)', 'Равномерное распределение на [low, high)', 'ndarray'),
  fn('normal', '(loc=0.0, scale=1.0, size=None)', 'Нормальное распределение N(loc, scale²)', 'ndarray'),
  fn('choice', '(a, size=None, replace=True, p=None)', 'Случайная выборка из массива/диапазона', 'ndarray'),
  fn('permutation', '(x)', 'Перемешанная копия массива или range(x)', 'ndarray'),
  fn('shuffle', '(x)', 'Перемешать массив НА МЕСТЕ по первой оси'),
  fn('binomial', '(n, p, size=None)', 'Биномиальное распределение', 'ndarray'),
  fn('poisson', '(lam=1.0, size=None)', 'Распределение Пуассона', 'ndarray'),
  fn('exponential', '(scale=1.0, size=None)', 'Экспоненциальное распределение', 'ndarray'),
];

const PD_MEMBERS: PySymbolDef[] = [
  cls('DataFrame', '(data=None, index=None, columns=None, dtype=None)', 'Таблица с именованными строками и столбцами', 'DataFrame'),
  cls('Series', '(data=None, index=None, dtype=None, name=None)', 'Одномерный маркированный столбец / ряд', 'Series'),
  cls('Index', '(data=None, dtype=None, name=None)', 'Неизменяемый индекс строк или столбцов'),
  cls('MultiIndex', '(levels=None, codes=None, names=None)', 'Иерархический многоуровневый индекс'),
  cls('Timestamp', '(ts_input, unit=None, tz=None)', 'Метка даты и времени'),
  cls('Timedelta', '(value, unit=None)', 'Разница во времени (длительность)'),
  fn('concat', '(objs, axis=0, join="outer", ignore_index=False, keys=None)', 'Склеить DataFrame/Series по оси 0 или 1', 'DataFrame'),
  fn('merge', '(left, right, how="inner", on=None, left_on=None, right_on=None, suffixes=("_x", "_y"))', 'Соединить таблицы по ключам (аналог SQL JOIN)', 'DataFrame'),
  fn('merge_asof', '(left, right, on=None, by=None, direction="backward", tolerance=None)', 'Слияние по ближайшему более раннему/позднему ключу', 'DataFrame'),
  fn('merge_ordered', '(left, right, on=None, fill_method=None)', 'Слияние упорядоченных рядов с заполнением', 'DataFrame'),
  fn('pivot_table', '(data, values=None, index=None, columns=None, aggfunc="mean", fill_value=None)', 'Сводная таблица с агрегацией', 'DataFrame'),
  fn('crosstab', '(index, columns, values=None, aggfunc=None, normalize=False)', 'Таблица сопряжённости (частотная матрица)', 'DataFrame'),
  fn('melt', '(frame, id_vars=None, value_vars=None, var_name=None, value_name="value")', 'Превратить столбцы в строки (wide -> long)', 'DataFrame'),
  fn('get_dummies', '(data, prefix=None, columns=None, drop_first=False, dtype=None)', 'One-hot кодирование категорий', 'DataFrame'),
  fn('cut', '(x, bins, labels=None, right=True)', 'Разбить числа на интервалы фиксированной ширины', 'Series'),
  fn('qcut', '(x, q, labels=None, duplicates="raise")', 'Разбить числа на квантильные корзины', 'Series'),
  fn('to_datetime', '(arg, format=None, errors="raise", dayfirst=False, unit=None)', 'Распарсить строки/числа в datetime64', 'Series'),
  fn('to_timedelta', '(arg, unit=None, errors="raise")', 'Преобразовать в длительность timedelta64', 'Series'),
  fn('to_numeric', '(arg, errors="raise", downcast=None)', 'Привести значения к числовому типу', 'Series'),
  fn('date_range', '(start=None, end=None, periods=None, freq="D")', 'Регулярная сетка дат (DatetimeIndex)'),
  fn('timedelta_range', '(start=None, end=None, periods=None, freq=None)', 'Регулярная сетка временных интервалов'),
  fn('isna', '(obj)', 'Маска пропусков (NaN / None / NaT)'),
  fn('notna', '(obj)', 'Маска непропущенных значений'),
  fn('isnull', '(obj)', 'Псевдоним pd.isna'),
  fn('notnull', '(obj)', 'Псевдоним pd.notna'),
  fn('unique', '(values)', 'Уникальные значения 1D-массива', 'ndarray'),
  fn('value_counts', '(values, sort=True, ascending=False, normalize=False)', 'Частота каждого значения', 'Series'),
  fn('factorize', '(values, sort=False)', 'Закодировать категории целыми числами (codes, uniques)'),
  fn('read_csv', '(filepath_or_buffer, sep=",", index_col=None, parse_dates=False)', 'Прочитать CSV-файл или буфер', 'DataFrame'),
  fn('read_json', '(path_or_buf, orient=None, lines=False)', 'Прочитать JSON в DataFrame/Series', 'DataFrame'),
  cst('NA', 'Универсальный маркер пропуска nullable-типов pandas'),
  cst('NaT', 'Пропуск для дат и времени (Not a Time)'),
];

const DATAFRAME_MEMBERS: PySymbolDef[] = [
  prop('shape', 'Кортеж (число строк, число столбцов)'),
  prop('columns', 'Имена столбцов (Index)'),
  prop('index', 'Индекс строк (Index)'),
  prop('dtypes', 'Типы данных каждого столбца', 'Series'),
  prop('values', 'Двумерный массив NumPy без меток', 'ndarray'),
  prop('T', 'Транспонированная таблица', 'DataFrame'),
  prop('empty', 'True, если таблица пустая'),
  prop('size', 'Общее число ячеек (строки × столбцы)'),
  prop('ndim', 'Число осей (для DataFrame всегда 2)'),
  prop('loc', 'Доступ к строкам/столбцам по меткам: df.loc[rows, cols]'),
  prop('iloc', 'Доступ к строкам/столбцам по числовым позициям: df.iloc[0:5, :]'),
  prop('at', 'Быстрый доступ к одной ячейке по метке: df.at[row, col]'),
  prop('iat', 'Быстрый доступ к одной ячейке по позиции: df.iat[0, 1]'),
  meth('head', '(n=5)', 'Первые n строк таблицы', 'DataFrame'),
  meth('tail', '(n=5)', 'Последние n строк таблицы', 'DataFrame'),
  meth('sample', '(n=None, frac=None, replace=False, random_state=None)', 'Случайная выборка строк', 'DataFrame'),
  meth('info', '()', 'Краткая сводка о столбцах, типах и пропусках'),
  meth('describe', '(percentiles=None, include=None, exclude=None)', 'Описательная статистика по столбцам', 'DataFrame'),
  meth('to_numpy', '(dtype=None, copy=False)', 'Массив NumPy с данными таблицы', 'ndarray'),
  meth('select_dtypes', '(include=None, exclude=None)', 'Выбрать столбцы нужных типов', 'DataFrame'),
  meth('filter', '(items=None, like=None, regex=None, axis=None)', 'Отобрать столбцы/строки по имени или regex', 'DataFrame'),
  meth('query', '(expr, inplace=False)', 'Отфильтровать строки строковым выражением', 'DataFrame'),
  meth('assign', '(**kwargs)', 'Вернуть копию таблицы с новыми/обновлёнными столбцами', 'DataFrame'),
  meth('insert', '(loc, column, value, allow_duplicates=False)', 'Вставить столбец на позицию loc на месте'),
  meth('pop', '(item)', 'Удалить столбец и вернуть его как Series', 'Series'),
  meth('rename', '(mapper=None, index=None, columns=None, errors="ignore")', 'Переименовать столбцы или индекс строк', 'DataFrame'),
  meth('reindex', '(labels=None, index=None, columns=None, fill_value=...)', 'Привести индекс/столбцы к новому порядку', 'DataFrame'),
  meth('set_index', '(keys, drop=True, append=False)', 'Назначить столбец(цы) индексом строк', 'DataFrame'),
  meth('reset_index', '(level=None, drop=False)', 'Сбросить индекс строк обратно в столбец', 'DataFrame'),
  meth('sort_values', '(by, axis=0, ascending=True, na_position="last")', 'Сортировать строки по значениям столбцов', 'DataFrame'),
  meth('sort_index', '(axis=0, ascending=True)', 'Сортировать по меткам индекса/столбцов', 'DataFrame'),
  meth('nlargest', '(n, columns, keep="first")', 'Top-n строк с наибольшими значениями', 'DataFrame'),
  meth('nsmallest', '(n, columns, keep="first")', 'Top-n строк с наименьшими значениями', 'DataFrame'),
  meth('drop', '(labels=None, axis=0, index=None, columns=None, errors="raise")', 'Удалить указанные строки или столбцы', 'DataFrame'),
  meth('drop_duplicates', '(subset=None, keep="first")', 'Удалить повторяющиеся строки', 'DataFrame'),
  meth('duplicated', '(subset=None, keep="first")', 'Булева маска дубликатов строк', 'Series'),
  meth('isna', '()', 'Таблица булевых масок пропусков', 'DataFrame'),
  meth('notna', '()', 'Таблица масок заполненных значений', 'DataFrame'),
  meth('dropna', '(axis=0, how="any", thresh=None, subset=None)', 'Удалить строки/столбцы с пропусками', 'DataFrame'),
  meth('fillna', '(value=None, axis=None, limit=None)', 'Заполнить пропуски значением или словарём', 'DataFrame'),
  meth('ffill', '(axis=None, limit=None)', 'Протянуть последнее известное значение вперёд', 'DataFrame'),
  meth('bfill', '(axis=None, limit=None)', 'Протянуть следующее известное значение назад', 'DataFrame'),
  meth('interpolate', '(method="linear", axis=0, limit=None)', 'Интерполировать пропущенные значения', 'DataFrame'),
  meth('replace', '(to_replace=None, value=...)', 'Заменить указанные значения в таблице', 'DataFrame'),
  meth('clip', '(lower=None, upper=None, axis=None)', 'Ограничить значения интервалом [lower, upper]', 'DataFrame'),
  meth('astype', '(dtype, copy=None, errors="raise")', 'Привести типы столбцов', 'DataFrame'),
  meth('copy', '(deep=True)', 'Копия DataFrame', 'DataFrame'),
  meth('apply', '(func, axis=0, raw=False, result_type=None)', 'Применить функцию вдоль столбцов (axis=0) или строк (axis=1)'),
  meth('map', '(func, na_action=None)', 'Поэлементное применение функции ко всем ячейкам', 'DataFrame'),
  meth('pipe', '(func, *args, **kwargs)', 'Передать таблицу в цепочку пользовательских функций'),
  meth('transform', '(func, axis=0)', 'Преобразование столбцов с сохранением формы индекса', 'DataFrame'),
  meth('agg', '(func=None, axis=0)', 'Агрегация (одна или несколько функций по столбцам)'),
  meth('aggregate', '(func=None, axis=0)', 'Синоним df.agg'),
  meth('groupby', '(by=None, axis=0, as_index=True, dropna=True)', 'Сгруппировать строки для агрегации или transform', 'GroupBy'),
  meth('rolling', '(window, min_periods=None, center=False)', 'Скользящее окно вдоль строк', 'Rolling'),
  meth('resample', '(rule, on=None)', 'Перегруппировка временного ряда по новой частоте', 'GroupBy'),
  meth('merge', '(right, how="inner", on=None, left_on=None, right_on=None, suffixes=("_x", "_y"))', 'Соединить с другой таблицей по ключам', 'DataFrame'),
  meth('join', '(other, on=None, how="left", lsuffix="", rsuffix="")', 'Соединить таблицы по индексу', 'DataFrame'),
  meth('pivot', '(columns, index=..., values=...)', 'Перестроить без агрегации (уникальные пары index×columns)', 'DataFrame'),
  meth('pivot_table', '(values=None, index=None, columns=None, aggfunc="mean", fill_value=None)', 'Сводная таблица с агрегацией', 'DataFrame'),
  meth('melt', '(id_vars=None, value_vars=None, var_name=None, value_name="value")', 'Развернуть столбцы в строки', 'DataFrame'),
  meth('stack', '(level=-1, dropna=True)', 'Опустить уровень столбцов в индекс строк'),
  meth('unstack', '(level=-1, fill_value=None)', 'Поднять уровень индекса строк в столбцы', 'DataFrame'),
  meth('explode', '(column, ignore_index=False)', 'Развернуть списки в ячейках в отдельные строки', 'DataFrame'),
  meth('sum', '(axis=0, numeric_only=False, min_count=0)', 'Сумма значений по оси', 'Series'),
  meth('mean', '(axis=0, numeric_only=False)', 'Среднее значение по оси', 'Series'),
  meth('median', '(axis=0, numeric_only=False)', 'Медиана по оси', 'Series'),
  meth('min', '(axis=0, numeric_only=False)', 'Минимум по оси', 'Series'),
  meth('max', '(axis=0, numeric_only=False)', 'Максимум по оси', 'Series'),
  meth('std', '(axis=0, ddof=1, numeric_only=False)', 'Стандартное отклонение', 'Series'),
  meth('var', '(axis=0, ddof=1, numeric_only=False)', 'Дисперсия по оси', 'Series'),
  meth('count', '(axis=0, numeric_only=False)', 'Число непустых значений', 'Series'),
  meth('nunique', '(axis=0, dropna=True)', 'Количество уникальных значений', 'Series'),
  meth('value_counts', '(subset=None, normalize=False, sort=True, ascending=False)', 'Частоты уникальных комбинаций строк', 'Series'),
  meth('corr', '(method="pearson", numeric_only=False)', 'Матрица попарных корреляций столбцов', 'DataFrame'),
  meth('cov', '(min_periods=None, ddof=1, numeric_only=False)', 'Матрица ковариаций столбцов', 'DataFrame'),
  meth('cumsum', '(axis=None, skipna=True)', 'Накопленная сумма', 'DataFrame'),
  meth('diff', '(periods=1, axis=0)', 'Разность с предыдущей строкой/столбцом', 'DataFrame'),
  meth('pct_change', '(periods=1, fill_method=None)', 'Относительное изменение в долях', 'DataFrame'),
  meth('shift', '(periods=1, freq=None, axis=0, fill_value=...)', 'Сдвиг значений на periods позиций', 'DataFrame'),
  meth('rank', '(axis=0, method="average", ascending=True, pct=False)', 'Ранги значений (1..N)', 'DataFrame'),
  meth('isin', '(values)', 'Проверка принадлежности ячеек множеству values', 'DataFrame'),
  meth('where', '(cond, other=np.nan)', 'Оставить значения при cond=True, иначе заменить на other', 'DataFrame'),
  meth('mask', '(cond, other=np.nan)', 'Заменить на other там, где cond=True', 'DataFrame'),
  meth('to_dict', '(orient="dict")', 'Преобразовать таблицу в словарь Python', 'dict'),
  meth('to_csv', '(path_or_buf=None, index=True, sep=",")', 'Экспортировать таблицу в CSV'),
  meth('iterrows', '()', 'Итератор по парам (index, row Series)'),
  meth('itertuples', '(index=True, name="Pandas")', 'Быстрый итератор по строкам в виде именованных кортежей'),
];

const SERIES_MEMBERS: PySymbolDef[] = [
  prop('shape', 'Кортеж размера (len(s),)'),
  prop('index', 'Индекс элементов Series'),
  prop('dtype', 'Тип данных Series'),
  prop('name', 'Имя ряда (используется как имя столбца)'),
  prop('values', 'Одномерный массив NumPy', 'ndarray'),
  prop('empty', 'True, если Series пустой'),
  prop('size', 'Число элементов'),
  prop('is_unique', 'Все ли элементы уникальны'),
  prop('is_monotonic_increasing', 'Возрастает ли ряд монотонно'),
  prop('loc', 'Доступ к элементам по меткам индекса'),
  prop('iloc', 'Доступ к элементам по числовым позициям'),
  prop('at', 'Быстрый доступ к одному элементу по метке'),
  prop('iat', 'Быстрый доступ к одному элементу по позиции'),
  prop('str', 'Строковые методы для текстовых элементов: s.str.contains(...)', 'StrAccessor'),
  prop('dt', 'Методы даты и времени для datetime/timedelta: s.dt.year', 'DtAccessor'),
  meth('head', '(n=5)', 'Первые n элементов', 'Series'),
  meth('tail', '(n=5)', 'Последние n элементов', 'Series'),
  meth('sample', '(n=None, frac=None, random_state=None)', 'Случайная подвыборка', 'Series'),
  meth('describe', '(percentiles=None, include=None)', 'Сводная статистика ряда', 'Series'),
  meth('to_numpy', '(dtype=None, copy=False)', 'Одномерный массив NumPy', 'ndarray'),
  meth('to_list', '()', 'Обычный список Python', 'list'),
  meth('tolist', '()', 'Обычный список Python', 'list'),
  meth('to_dict', '()', 'Словарь {index: value}', 'dict'),
  meth('sort_values', '(axis=0, ascending=True, na_position="last")', 'Сортировка по значениям', 'Series'),
  meth('sort_index', '(axis=0, ascending=True)', 'Сортировка по индексу', 'Series'),
  meth('nlargest', '(n=5, keep="first")', 'n наибольших элементов', 'Series'),
  meth('nsmallest', '(n=5, keep="first")', 'n наименьших элементов', 'Series'),
  meth('unique', '()', 'Уникальные значения в порядке появления', 'ndarray'),
  meth('nunique', '(dropna=True)', 'Количество уникальных значений'),
  meth('value_counts', '(normalize=False, sort=True, ascending=False, bins=None, dropna=True)', 'Подсчёт частот значений', 'Series'),
  meth('drop_duplicates', '(keep="first")', 'Удалить повторяющиеся значения', 'Series'),
  meth('duplicated', '(keep="first")', 'Булева маска дубликатов', 'Series'),
  meth('isna', '()', 'Булева маска пропусков', 'Series'),
  meth('notna', '()', 'Булева маска непропущенных значений', 'Series'),
  meth('dropna', '(axis=0)', 'Удалить пропуски из Series', 'Series'),
  meth('fillna', '(value=None, limit=None)', 'Заполнить пропуски', 'Series'),
  meth('ffill', '(limit=None)', 'Протянуть последнее значение вперёд', 'Series'),
  meth('bfill', '(limit=None)', 'Протянуть следующее значение назад', 'Series'),
  meth('interpolate', '(method="linear", limit=None)', 'Интерполировать пропуски', 'Series'),
  meth('replace', '(to_replace=None, value=...)', 'Заменить значения', 'Series'),
  meth('clip', '(lower=None, upper=None)', 'Ограничить значения снизу и сверху', 'Series'),
  meth('between', '(left, right, inclusive="both")', 'Булева маска попадания в диапазон', 'Series'),
  meth('isin', '(values)', 'Проверка вхождения элементов в список/множество', 'Series'),
  meth('where', '(cond, other=np.nan)', 'Оставить при cond=True, иначе other', 'Series'),
  meth('mask', '(cond, other=np.nan)', 'Заменить на other там, где cond=True', 'Series'),
  meth('astype', '(dtype, copy=None, errors="raise")', 'Привести тип элементов', 'Series'),
  meth('rename', '(index=None)', 'Задать имя Series или обновить метки индекса', 'Series'),
  meth('reset_index', '(level=None, drop=False, name=...)', 'Сбросить индекс в DataFrame или Series'),
  meth('reindex', '(index=None, fill_value=...)', 'Выровнять Series по новому индексу', 'Series'),
  meth('apply', '(func, convert_dtype=True, args=())', 'Применить функцию к каждому элементу'),
  meth('map', '(arg, na_action=None)', 'Заменить значения по словарю или функции', 'Series'),
  meth('transform', '(func)', 'Преобразование с сохранением индекса', 'Series'),
  meth('agg', '(func=None)', 'Агрегировать одним или набором методов'),
  meth('groupby', '(by=None, level=None, dropna=True)', 'Группировка элементов Series', 'GroupBy'),
  meth('rolling', '(window, min_periods=None, center=False)', 'Скользящее окно', 'Rolling'),
  meth('sum', '(skipna=True, min_count=0)', 'Сумма элементов'),
  meth('mean', '(skipna=True)', 'Среднее арифметическое'),
  meth('median', '(skipna=True)', 'Медиана'),
  meth('min', '(skipna=True)', 'Минимальное значение'),
  meth('max', '(skipna=True)', 'Максимальное значение'),
  meth('std', '(ddof=1, skipna=True)', 'Стандартное отклонение'),
  meth('var', '(ddof=1, skipna=True)', 'Дисперсия'),
  meth('count', '()', 'Число непропущенных значений'),
  meth('idxmin', '(skipna=True)', 'Метка индекса с минимальным значением'),
  meth('idxmax', '(skipna=True)', 'Метка индекса с максимальным значением'),
  meth('cumsum', '(skipna=True)', 'Накопленная сумма', 'Series'),
  meth('cumprod', '(skipna=True)', 'Накопленное произведение', 'Series'),
  meth('diff', '(periods=1)', 'Разность с элементом на periods шагов назад', 'Series'),
  meth('pct_change', '(periods=1)', 'Процентное изменение', 'Series'),
  meth('shift', '(periods=1, fill_value=None)', 'Сдвиг значений на periods шагов', 'Series'),
  meth('rank', '(method="average", ascending=True, pct=False)', 'Ранги элементов', 'Series'),
  meth('abs', '()', 'Модуль значений', 'Series'),
  meth('round', '(decimals=0)', 'Округление до decimals знаков', 'Series'),
  meth('corr', '(other, method="pearson")', 'Корреляция с другим Series'),
  meth('cov', '(other, min_periods=None, ddof=1)', 'Ковариация с другим Series'),
  meth('quantile', '(q=0.5)', 'Квантиль уровня q (или список квантилей)'),
  meth('explode', '(ignore_index=False)', 'Развернуть списки в элементы Series', 'Series'),
];

const GROUPBY_MEMBERS: PySymbolDef[] = [
  meth('agg', '(func=None, *args, **kwargs)', 'Гибкая агрегация: словарь {столбец: функция} или именованные агрегации', 'DataFrame'),
  meth('aggregate', '(func=None, *args, **kwargs)', 'Синоним groupby.agg', 'DataFrame'),
  meth('transform', '(func, *args, **kwargs)', 'Вычислить по группам и вернуть объект исходного размера', 'DataFrame'),
  meth('apply', '(func, *args, include_groups=True)', 'Применить произвольную функцию к каждой группе'),
  meth('filter', '(func, dropna=True)', 'Оставить группы, для которых func(group) вернула True', 'DataFrame'),
  meth('sum', '(numeric_only=False, min_count=0)', 'Сумма по группам', 'DataFrame'),
  meth('mean', '(numeric_only=False)', 'Среднее по группам', 'DataFrame'),
  meth('median', '(numeric_only=False)', 'Медиана по группам', 'DataFrame'),
  meth('min', '(numeric_only=False)', 'Минимум в каждой группе', 'DataFrame'),
  meth('max', '(numeric_only=False)', 'Максимум в каждой группе', 'DataFrame'),
  meth('std', '(ddof=1, numeric_only=False)', 'Стандартное отклонение в группах', 'DataFrame'),
  meth('var', '(ddof=1, numeric_only=False)', 'Дисперсия в группах', 'DataFrame'),
  meth('count', '()', 'Число непропущенных значений в каждой группе', 'DataFrame'),
  meth('size', '()', 'Размер каждой группы (включая NaN)', 'Series'),
  meth('nunique', '(dropna=True)', 'Число уникальных значений в группах', 'DataFrame'),
  meth('first', '(numeric_only=False)', 'Первое непропущенное значение в группе', 'DataFrame'),
  meth('last', '(numeric_only=False)', 'Последнее непропущенное значение в группе', 'DataFrame'),
  meth('nth', '(n, dropna=None)', 'n-я строка каждой группы', 'DataFrame'),
  meth('head', '(n=5)', 'Первые n строк каждой группы', 'DataFrame'),
  meth('tail', '(n=5)', 'Последние n строк каждой группы', 'DataFrame'),
  meth('rank', '(method="average", ascending=True, pct=False)', 'Ранг внутри каждой группы', 'DataFrame'),
  meth('cumsum', '()', 'Накопленная сумма внутри групп', 'DataFrame'),
  meth('shift', '(periods=1, fill_value=...)', 'Сдвиг внутри каждой группы', 'DataFrame'),
  meth('diff', '(periods=1)', 'Разность с предыдущим значением в группе', 'DataFrame'),
  meth('pct_change', '(periods=1)', 'Процентное изменение внутри группы', 'DataFrame'),
  meth('rolling', '(window, min_periods=None)', 'Скользящее окно внутри групп', 'Rolling'),
  meth('get_group', '(name)', 'Извлечь подтаблицу одной группы', 'DataFrame'),
  prop('groups', 'Словарь {ключ_группы: индекс строк}'),
  meth('value_counts', '(normalize=False, sort=True)', 'Частоты значений по группам', 'Series'),
];

const ROLLING_MEMBERS: PySymbolDef[] = [
  meth('mean', '(numeric_only=False)', 'Скользящее среднее'),
  meth('sum', '(numeric_only=False)', 'Скользящая сумма'),
  meth('std', '(ddof=1)', 'Скользящее стандартное отклонение'),
  meth('var', '(ddof=1)', 'Скользящая дисперсия'),
  meth('min', '()', 'Скользящий минимум'),
  meth('max', '()', 'Скользящий максимум'),
  meth('median', '()', 'Скользящая медиана'),
  meth('count', '()', 'Число непропущенных элементов в окне'),
  meth('quantile', '(q)', 'Скользящий квантиль'),
  meth('corr', '(other=None)', 'Скользящая корреляция'),
  meth('cov', '(other=None)', 'Скользящая ковариация'),
  meth('apply', '(func, raw=False)', 'Пользовательская функция по окну'),
  meth('agg', '(func=None)', 'Набор агрегаций по окну'),
];

const STR_MEMBERS: PySymbolDef[] = [
  meth('lower', '()', 'В нижний регистр', 'Series'),
  meth('upper', '()', 'В верхний регистр', 'Series'),
  meth('title', '()', 'Каждое слово с заглавной буквы', 'Series'),
  meth('capitalize', '()', 'Первая буква строки заглавная', 'Series'),
  meth('strip', '(to_strip=None)', 'Убрать пробелы (или символы) по краям', 'Series'),
  meth('lstrip', '(to_strip=None)', 'Убрать символы слева', 'Series'),
  meth('rstrip', '(to_strip=None)', 'Убрать символы справа', 'Series'),
  meth('contains', '(pat, case=True, na=None, regex=True)', 'Булева маска поиска подстроки или regex', 'Series'),
  meth('startswith', '(pat, na=None)', 'Начинается ли строка с префикса', 'Series'),
  meth('endswith', '(pat, na=None)', 'Заканчивается ли строка суффиксом', 'Series'),
  meth('match', '(pat, case=True, na=None)', 'Совпадение regex в начале строки', 'Series'),
  meth('extract', '(pat, flags=0, expand=True)', 'Извлечь группы regex в столбцы', 'DataFrame'),
  meth('findall', '(pat, flags=0)', 'Список всех совпадений regex в каждой строке', 'Series'),
  meth('replace', '(pat, repl, n=-1, case=None, regex=False)', 'Заменить подстроку или шаблон regex', 'Series'),
  meth('split', '(pat=None, n=-1, expand=False, regex=None)', 'Разбить строку на список (или столбцы при expand=True)'),
  meth('join', '(sep)', 'Соединить списки в строке через разделитель', 'Series'),
  meth('len', '()', 'Длина каждой строки', 'Series'),
  meth('slice', '(start=None, stop=None, step=None)', 'Подстрока по индексам [start:stop]', 'Series'),
  meth('zfill', '(width)', 'Дополнить нулями слева до ширины width', 'Series'),
  meth('isdigit', '()', 'Состоит ли строка только из цифр', 'Series'),
  meth('isalpha', '()', 'Состоит ли строка только из букв', 'Series'),
  meth('count', '(pat, flags=0)', 'Сколько раз шаблон встречается в строке', 'Series'),
  meth('cat', '(others=None, sep=None, na_rep=None)', 'Склеить строковые Series'),
];

const DT_MEMBERS: PySymbolDef[] = [
  prop('year', 'Год (Series чисел)', 'Series'),
  prop('month', 'Месяц 1..12', 'Series'),
  prop('day', 'День месяца 1..31', 'Series'),
  prop('hour', 'Час 0..23', 'Series'),
  prop('minute', 'Минута 0..59', 'Series'),
  prop('second', 'Секунда 0..59', 'Series'),
  prop('dayofweek', 'День недели: 0=Пн .. 6=Вс', 'Series'),
  prop('weekday', 'День недели: 0=Пн .. 6=Вс', 'Series'),
  prop('day_name', '() -> Series названий дней недели'),
  prop('dayofyear', 'Порядковый день года 1..366', 'Series'),
  prop('quarter', 'Квартал года 1..4', 'Series'),
  prop('date', 'Только дата без времени', 'Series'),
  prop('time', 'Только время без даты', 'Series'),
  prop('daysinmonth', 'Число дней в месяце', 'Series'),
  prop('is_month_start', 'Первый ли день месяца', 'Series'),
  prop('is_month_end', 'Последний ли день месяца', 'Series'),
  meth('isocalendar', '()', 'DataFrame со столбцами year, week, day', 'DataFrame'),
  meth('strftime', '(date_format)', 'Форматировать дату в строку по шаблону', 'Series'),
  meth('floor', '(freq)', 'Округлить дату/время вниз до шага freq', 'Series'),
  meth('ceil', '(freq)', 'Округлить дату/время вверх до шага freq', 'Series'),
  meth('round', '(freq)', 'Округлить дату/время до ближайшего шага freq', 'Series'),
  meth('tz_localize', '(tz)', 'Назначить часовой пояс', 'Series'),
  meth('tz_convert', '(tz)', 'Перевести в другой часовой пояс', 'Series'),
  meth('to_period', '(freq=None)', 'Преобразовать в период (месяц/квартал/год)', 'Series'),
  meth('total_seconds', '()', 'Длительность timedelta в секундах', 'Series'),
];

const MATH_MEMBERS: PySymbolDef[] = [
  fn('sqrt', '(x)', 'Квадратный корень'),
  fn('pow', '(x, y)', 'Возведение x в степень y'),
  fn('exp', '(x)', 'Экспонента e^x'),
  fn('log', '(x, base=e)', 'Логарифм числа x'),
  fn('log2', '(x)', 'Двоичный логарифм'),
  fn('log10', '(x)', 'Десятичный логарифм'),
  fn('floor', '(x)', 'Округление вниз'),
  fn('ceil', '(x)', 'Округление вверх'),
  fn('factorial', '(n)', 'Факториал n!'),
  fn('comb', '(n, k)', 'Биномиальный коэффициент C(n, k)'),
  fn('perm', '(n, k=None)', 'Число размещений A(n, k)'),
  fn('gcd', '(*integers)', 'Наибольший общий делитель'),
  fn('lcm', '(*integers)', 'Наименьшее общее кратное'),
  fn('isclose', '(a, b, rel_tol=1e-09, abs_tol=0.0)', 'Проверка близости float'),
  fn('sin', '(x)', 'Синус угла в радианах'),
  fn('cos', '(x)', 'Косинус угла в радианах'),
  cst('pi', 'Математическая константа π'),
  cst('e', 'Число Эйлера e'),
  cst('inf', 'Бесконечность'),
];

const LIST_MEMBERS: PySymbolDef[] = [
  meth('append', '(object)', 'Добавить элемент в конец списка'),
  meth('extend', '(iterable)', 'Дополнить список элементами из iterable'),
  meth('insert', '(index, object)', 'Вставить элемент перед позицией index'),
  meth('pop', '(index=-1)', 'Удалить и вернуть элемент по индексу'),
  meth('remove', '(value)', 'Удалить первое вхождение value'),
  meth('clear', '()', 'Очистить список'),
  meth('index', '(value, start=0, stop=...)', 'Индекс первого вхождения'),
  meth('count', '(value)', 'Число вхождений value в списке'),
  meth('sort', '(key=None, reverse=False)', 'Отсортировать список НА МЕСТЕ'),
  meth('reverse', '()', 'Развернуть список на месте'),
  meth('copy', '()', 'Поверхностная копия списка', 'list'),
];

const DICT_MEMBERS: PySymbolDef[] = [
  meth('get', '(key, default=None)', 'Безопасно получить значение или default'),
  meth('keys', '()', 'Представление ключей словаря'),
  meth('values', '()', 'Представление значений словаря'),
  meth('items', '()', 'Пары (ключ, значение)'),
  meth('pop', '(key, default=...)', 'Удалить ключ и вернуть значение'),
  meth('setdefault', '(key, default=None)', 'Вернуть значение ключа или записать default'),
  meth('update', '([other])', 'Обновить словарь парами из other'),
  meth('clear', '()', 'Очистить словарь'),
  meth('copy', '()', 'Поверхностная копия словаря', 'dict'),
];

const STR_PY_MEMBERS: PySymbolDef[] = [
  meth('split', '(sep=None, maxsplit=-1)', 'Разбить строку в список слов/частей', 'list'),
  meth('rsplit', '(sep=None, maxsplit=-1)', 'Разбить строку справа', 'list'),
  meth('join', '(iterable)', 'Склеить элементы итератора через строку', 'str'),
  meth('strip', '(chars=None)', 'Удалить пробелы/символы по краям', 'str'),
  meth('lstrip', '(chars=None)', 'Удалить символы слева', 'str'),
  meth('rstrip', '(chars=None)', 'Удалить символы справа', 'str'),
  meth('replace', '(old, new, count=-1)', 'Заменить подстроку old на new', 'str'),
  meth('lower', '()', 'В нижний регистр', 'str'),
  meth('upper', '()', 'В верхний регистр', 'str'),
  meth('startswith', '(prefix, start=0, end=...) ', 'Начинается ли строка с префикса'),
  meth('endswith', '(suffix, start=0, end=...)', 'Заканчивается ли строка суффиксом'),
  meth('find', '(sub, start=0, end=...)', 'Индекс первого вхождения sub или -1'),
  meth('count', '(sub, start=0, end=...)', 'Количество непересекающихся вхождений sub'),
  meth('format', '(*args, **kwargs)', 'Подставить значения в фигурные скобки {}', 'str'),
  meth('isdigit', '()', 'Только ли цифры в строке'),
  meth('isalpha', '()', 'Только ли буквы в строке'),
];

const SET_MEMBERS: PySymbolDef[] = [
  meth('add', '(elem)', 'Добавить элемент в множество'),
  meth('remove', '(elem)', 'Удалить элемент (ошибка, если его нет)'),
  meth('discard', '(elem)', 'Удалить элемент без ошибки при отсутствии'),
  meth('pop', '()', 'Удалить и вернуть произвольный элемент'),
  meth('union', '(*others)', 'Объединение множеств', 'set'),
  meth('intersection', '(*others)', 'Пересечение множеств', 'set'),
  meth('difference', '(*others)', 'Разность множеств', 'set'),
  meth('issubset', '(other)', 'Является ли подмножеством other'),
  meth('issuperset', '(other)', 'Содержит ли все элементы other'),
  meth('clear', '()', 'Очистить множество'),
];

export const TYPE_MEMBERS: Record<PyTypeName, PySymbolDef[]> = {
  np: NP_MEMBERS,
  ndarray: NDARRAY_MEMBERS,
  'np.linalg': NP_LINALG_MEMBERS,
  'np.random': NP_RANDOM_MEMBERS,
  pd: PD_MEMBERS,
  DataFrame: DATAFRAME_MEMBERS,
  Series: SERIES_MEMBERS,
  GroupBy: GROUPBY_MEMBERS,
  Rolling: ROLLING_MEMBERS,
  StrAccessor: STR_MEMBERS,
  DtAccessor: DT_MEMBERS,
  math: MATH_MEMBERS,
  list: LIST_MEMBERS,
  dict: DICT_MEMBERS,
  str: STR_PY_MEMBERS,
  set: SET_MEMBERS,
};

const MEMBER_LOOKUP: Record<PyTypeName, Map<string, PySymbolDef>> = Object.fromEntries(
  (Object.keys(TYPE_MEMBERS) as PyTypeName[]).map((t) => [
    t,
    new Map(TYPE_MEMBERS[t].map((sym) => [sym.name, sym])),
  ]),
) as Record<PyTypeName, Map<string, PySymbolDef>>;

const BUILTIN_LOOKUP = new Map(PYTHON_BUILTINS.map((sym) => [sym.name, sym]));

function guessTypeByName(name: string): PyTypeName | null {
  const lower = name.toLowerCase();
  if (lower === 'np' || lower === 'numpy') return 'np';
  if (lower === 'pd' || lower === 'pandas') return 'pd';
  if (lower === 'math') return 'math';
  if (/^(df|frame|tbl|table|left|right|merged|res_df)(_?\d+)?$/.test(lower) || /^df_/.test(lower)) {
    return 'DataFrame';
  }
  if (/^(ser|series|col)(_?\d+)?$/.test(lower) || lower === 's') return 'Series';
  if (/^(arr|vec|mat|mtx|grid|weights|probs|vals|a|b|x|y|m|v|z)(_?\d+)?$/.test(lower) || /^arr_/.test(lower)) {
    return 'ndarray';
  }
  if (/^(grp|grouped|gb)$/.test(lower)) return 'GroupBy';
  if (/^(items|rows|nums|res_list)$/.test(lower)) return 'list';
  if (/^(counts|mapping|lookup)$/.test(lower)) return 'dict';
  return null;
}

/** Извлекает выражения вызовов, импорты и переменные из текста Python-файла для вывода типов. */
export function inferVarTypes(code: string): Map<string, PyTypeName> {
  const map = new Map<string, PyTypeName>();
  map.set('np', 'np');
  map.set('numpy', 'np');
  map.set('pd', 'pd');
  map.set('pandas', 'pd');
  map.set('math', 'math');

  const lines = code.split('\n');
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    // Параметры функций: def solve(df, arr, s=None):
    const defMatch = line.match(/^def\s+[A-Za-z_]\w*\s*\(([^)]*)\)/);
    if (defMatch) {
      for (const rawParam of defMatch[1].split(',')) {
        const param = rawParam.split(':')[0].split('=')[0].trim().replace(/^\*+/, '');
        if (!param) continue;
        const annMatch = rawParam.match(/:\s*([A-Za-z_][\w.]*)/);
        if (annMatch) {
          const ann = annMatch[1];
          if (ann.endsWith('DataFrame')) map.set(param, 'DataFrame');
          else if (ann.endsWith('Series')) map.set(param, 'Series');
          else if (ann.endsWith('ndarray')) map.set(param, 'ndarray');
          else if (ann === 'list' || ann.startsWith('list[')) map.set(param, 'list');
          else if (ann === 'dict' || ann.startsWith('dict[')) map.set(param, 'dict');
          else if (ann === 'str') map.set(param, 'str');
          else if (ann === 'set' || ann.startsWith('set[')) map.set(param, 'set');
        }
        if (!map.has(param)) {
          const g = guessTypeByName(param);
          if (g) map.set(param, g);
        }
      }
      continue;
    }

    // Импорты вида import numpy as n / import pandas as p
    const impMatch = line.match(/^import\s+(numpy|pandas|math)(?:\s+as\s+([A-Za-z_]\w*))?/);
    if (impMatch) {
      const modName = impMatch[1];
      const alias = impMatch[2] || modName;
      if (modName === 'numpy') map.set(alias, 'np');
      else if (modName === 'pandas') map.set(alias, 'pd');
      else if (modName === 'math') map.set(alias, 'math');
      continue;
    }

    // Присваивания: x = expr
    const assignMatch = line.match(/^([A-Za-z_]\w*)\s*(?::\s*[^=]+)?=\s*(.+)$/);
    if (!assignMatch) continue;
    const varName = assignMatch[1];
    const rhs = assignMatch[2].trim();

    if (/^\[/.test(rhs)) {
      map.set(varName, 'list');
      continue;
    }
    if (/^\{/.test(rhs)) {
      map.set(varName, rhs.includes(':') || rhs === '{}' ? 'dict' : 'set');
      continue;
    }
    if (/^(['"]).*\1$/.test(rhs)) {
      map.set(varName, 'str');
      continue;
    }

    const inferred = resolveExprType(rhs, map);
    if (inferred) {
      map.set(varName, inferred);
    } else {
      const g = guessTypeByName(varName);
      if (g) map.set(varName, g);
    }
  }

  return map;
}

/** Разбивает выражение перед точкой или скобкой на сегменты цепочки, учитывая скобки [] и (). */
function splitExprChain(expr: string): Array<{ name: string; called: boolean; bracket?: string }> {
  const clean = expr.trim();
  if (!clean) return [];
  const parts: Array<{ name: string; called: boolean; bracket?: string }> = [];
  let i = 0;

  while (i < clean.length) {
    while (i < clean.length && (clean[i] === '.' || /\s/.test(clean[i]))) i += 1;
    if (i >= clean.length) break;
    const idMatch = clean.slice(i).match(/^[A-Za-z_]\w*/);
    if (!idMatch) return [];
    const name = idMatch[0];
    i += name.length;
    let called = false;
    let bracket: string | undefined;

    while (i < clean.length && /\s/.test(clean[i])) i += 1;
    while (i < clean.length && (clean[i] === '(' || clean[i] === '[')) {
      const open = clean[i];
      const close = open === '(' ? ')' : ']';
      const start = i;
      let depth = 0;
      let q = '';
      while (i < clean.length) {
        const c = clean[i];
        if (q) {
          if (c === '\\') i += 1;
          else if (c === q) q = '';
        } else if (c === "'" || c === '"') {
          q = c;
        } else if (c === open) {
          depth += 1;
        } else if (c === close) {
          depth -= 1;
          if (depth === 0) {
            i += 1;
            break;
          }
        }
        i += 1;
      }
      if (open === '(') called = true;
      else bracket = clean.slice(start, i);
      while (i < clean.length && /\s/.test(clean[i])) i += 1;
    }

    parts.push({ name, called, bracket });
    if (i < clean.length && clean[i] !== '.') return [];
  }

  return parts;
}

/** Определяет тип цепочки выражений (например `df['col'].str`, `df.groupby('k')`, `np.linalg`). */
export function resolveExprType(expr: string, varTypes: Map<string, PyTypeName>): PyTypeName | null {
  const chain = splitExprChain(expr);
  if (chain.length === 0) return null;

  const first = chain[0];
  let cur: PyTypeName | null = null;

  if (chain.length === 1 && first.called && BUILTIN_LOOKUP.has(first.name)) {
    cur = BUILTIN_LOOKUP.get(first.name)?.returns ?? null;
  } else {
    cur = varTypes.get(first.name) ?? guessTypeByName(first.name);
  }
  if (!cur) return null;

  if (first.bracket) {
    cur = applyBracketType(cur, first.name, first.bracket);
    if (!cur) return null;
  }

  for (let idx = 1; idx < chain.length; idx++) {
    const seg = chain[idx];
    if (seg.name === 'loc' || seg.name === 'iloc') {
      if (cur === 'DataFrame' && seg.bracket) {
        cur = seg.bracket.includes(',') ? 'Series' : 'DataFrame';
      }
      continue;
    }
    const sym = MEMBER_LOOKUP[cur]?.get(seg.name);
    if (!sym?.returns) return null;
    cur = sym.returns;
    if (seg.bracket) {
      cur = applyBracketType(cur, seg.name, seg.bracket);
      if (!cur) return null;
    }
  }

  return cur;
}

function applyBracketType(cur: PyTypeName, segName: string, bracket: string): PyTypeName | null {
  if (cur === 'DataFrame') {
    if (bracket.startsWith('[[')) return 'DataFrame';
    if (/^\[\s*['"][^'"]+['"]\s*\]$/.test(bracket)) return 'Series';
    if (/slice|:|==|!=|<=|>=|<|>/.test(bracket)) return 'DataFrame';
    return 'DataFrame';
  }
  if (cur === 'Series') {
    if (segName === 'str' || segName === 'dt') return cur;
    return 'Series';
  }
  if (cur === 'GroupBy') {
    return 'GroupBy';
  }
  if (cur === 'ndarray') {
    return 'ndarray';
  }
  return cur;
}

/** Разрешает описание функции/метода по имени вызова (`np.where`, `df.merge`, `sorted` и т.д.). */
export function resolveCallable(
  callee: string,
  varTypes: Map<string, PyTypeName>,
): PySymbolDef | null {
  const clean = callee.trim();
  if (!clean) return null;
  const lastDot = clean.lastIndexOf('.');
  if (lastDot < 0) {
    return BUILTIN_LOOKUP.get(clean) ?? null;
  }
  const ownerExpr = clean.slice(0, lastDot);
  const memberName = clean.slice(lastDot + 1).trim();
  if (!memberName) return null;
  const ownerType = resolveExprType(ownerExpr, varTypes);
  if (!ownerType) return null;
  return MEMBER_LOOKUP[ownerType]?.get(memberName) ?? null;
}

const KW_SET = new Set(PYTHON_KEYWORDS.map((k) => k.name));

/** Собирает локальные идентификаторы (функции, параметры, переменные), встреченные в коде. */
export function extractLocalIdentifiers(code: string): string[] {
  const found = new Set<string>();
  for (const m of code.matchAll(/\bdef\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g)) {
    found.add(m[1]);
    for (const p of m[2].split(',')) {
      const clean = p.split(':')[0].split('=')[0].trim().replace(/^\*+/, '');
      if (clean) found.add(clean);
    }
  }
  for (const m of code.matchAll(/^\s*([A-Za-z_]\w*)\s*(?::\s*[^=]+)?=/gm)) {
    found.add(m[1]);
  }
  for (const m of code.matchAll(/\bfor\s+([A-Za-z_][\w,\s]*?)\s+in\b/g)) {
    for (const part of m[1].split(',')) {
      const clean = part.trim();
      if (/^[A-Za-z_]\w*$/.test(clean)) found.add(clean);
    }
  }
  return [...found].filter((n) => !KW_SET.has(n));
}

export interface ActiveCallInfo {
  callee: string;
  argIndex: number;
  callStart: number;
}

/** Находит самый внутренний открытый вызов функции и индекс текущего аргумента до позиции курсора. */
export function findActiveCall(code: string, pos: number): ActiveCallInfo | null {
  interface Frame {
    ch: string;
    openPos: number;
    commas: number;
  }
  const stack: Frame[] = [];
  const limit = Math.min(pos, code.length);
  let quote = '';

  for (let i = 0; i < limit; i++) {
    const ch = code[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (quote.length === 3) {
        if (code.startsWith(quote, i)) {
          i += 2;
          quote = '';
        }
        continue;
      }
      if (ch === quote) quote = '';
      continue;
    }

    if (ch === '#') {
      const nl = code.indexOf('\n', i);
      if (nl < 0 || nl >= limit) break;
      i = nl;
      continue;
    }

    if (ch === "'" || ch === '"') {
      if (code.startsWith(ch.repeat(3), i)) {
        quote = ch.repeat(3);
        i += 2;
      } else {
        quote = ch;
      }
      continue;
    }

    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push({ ch, openPos: i, commas: 0 });
    } else if (ch === ')' || ch === ']' || ch === '}') {
      const matchOpen = ch === ')' ? '(' : ch === ']' ? '[' : '{';
      for (let j = stack.length - 1; j >= 0; j--) {
        if (stack[j].ch === matchOpen) {
          stack.length = j;
          break;
        }
      }
    } else if (ch === ',' && stack.length > 0) {
      stack[stack.length - 1].commas += 1;
    }
  }

  for (let j = stack.length - 1; j >= 0; j--) {
    const frame = stack[j];
    if (frame.ch !== '(') continue;
    const beforeParen = code.slice(0, frame.openPos).trimEnd();
    if (beforeParen.endsWith('def')) continue;
    // Извлекаем идентификатор/цепочку непосредственно перед '('
    let k = beforeParen.length - 1;
    let pDepth = 0;
    let bDepth = 0;
    while (k >= 0) {
      const c = beforeParen[k];
      if (c === ')') pDepth += 1;
      else if (c === '(') {
        if (pDepth === 0) break;
        pDepth -= 1;
      } else if (c === ']') bDepth += 1;
      else if (c === '[') {
        if (bDepth === 0) break;
        bDepth -= 1;
      } else if (pDepth === 0 && bDepth === 0 && !/[A-Za-z0-9_.]/.test(c)) {
        break;
      }
      k -= 1;
    }
    const callee = beforeParen.slice(k + 1).trim();
    if (!callee || KW_SET.has(callee)) continue;
    return {
      callee,
      argIndex: frame.commas,
      callStart: frame.openPos - callee.length,
    };
  }

  return null;
}

/** Вырезает базовое dotted-выражение без вызовов () для запроса к живой интроспекции Pyodide. */
export function normalizeIntrospectExpr(expr: string): string | null {
  const clean = expr.trim();
  if (/^[A-Za-z_]\w*(\.[A-Za-z_]\w*){0,4}$/.test(clean)) return clean;
  return null;
}
