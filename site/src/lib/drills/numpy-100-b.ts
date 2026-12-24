import type { DrillTask } from './types';

export const NUMPY_100_B: DrillTask[] = [
  // Глава 6 (np-ch6) — Сортировка, поиск и уникальные элементы
  {
    id: 'np100-051',
    num: 51,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Сортировка строк по k-му столбцу',
    prompt:
      'Напишите функцию `solve(a, k)`, которая сортирует строки 2D-массива `a` по возрастанию значений в столбце `k`. При равенстве элементов в столбце `k` исходный порядок строк сохраняйте (устойчивая сортировка). Исходный массив `a` не меняйте.',
    hint: 'Возьмите перестановку индексов через `np.argsort(arr[:, k], kind="stable")` и проиндексируйте ей строки.',
    explanation:
      'Флаг `kind="stable"` в `argsort` гарантирует, что строки с равным ключом не перемешаются случайным образом.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[2, 30], [1, 10], [3, 10], [4, 20]])
    snap = a.copy()
    res = solve(a, 1)
    exp = np.array([[1, 10], [3, 10], [4, 20], [2, 30]])
    assert isinstance(res, np.ndarray) and res.shape == (4, 2)
    assert np.array_equal(res, exp), f"Ожидалось {exp}, получили {res}"
    assert np.array_equal(a, snap), "Не изменяйте исходный массив a"

def _t2():
    a = np.array([[10, -1], [20, -5], [30, -1]])
    res = solve(a, -1)
    exp = np.array([[20, -5], [10, -1], [30, -1]])
    assert np.array_equal(res, exp), f"Отрицательный индекс столбца: {res}"

def _t3():
    a = np.empty((0, 3), dtype=np.int64)
    res = solve(a, 0)
    assert res.shape == (0, 3)

__sp_check("Сортировка с тай-брейком и защитой оригинала", _t1)
__sp_check("Отрицательный индекс столбца", _t2)
__sp_check("Пустой по строкам массив", _t3)`,
    sampleCases: [
      {
        label: 'Устойчивая сортировка по 2-му столбцу',
        input: 'solve(np.array([[2, 30], [1, 10], [3, 10]]), 1)',
        expected: '[[1, 10], [3, 10], [2, 30]]',
      },
      {
        label: 'Отрицательный индекс столбца',
        input: 'solve(np.array([[10, -1], [20, -5]]), -1)',
        expected: '[[20, -5], [10, -1]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> np.ndarray:
    arr = np.asarray(a)
    if arr.shape[0] == 0:
        return arr.copy()
    idx = np.argsort(arr[:, k], kind='stable')
    return arr[idx]`,
  },
  {
    id: 'np100-052',
    num: 52,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Топ-k индексов без полной сортировки',
    prompt:
      'Напишите функцию `solve(a, k)`, которая возвращает целочисленный 1D-массив индексов `k` наибольших элементов массива `a` так, чтобы значения `a[idx]` шли по невозрастанию. Для `k <= 0` верните пустой массив целых, а если `k >= len(a)`, отсортируйте все индексы. Используйте `np.argpartition` вместо полной сортировки там, где `0 < k < len(a)`.',
    hint: 'Для `0 < k < len(a)` возьмите `top = np.argpartition(arr, -k)[-k:]`, а затем отсортируйте только эти `k` позиций по убыванию `arr[top]`.',
    explanation:
      '`argpartition` находит границу топ-k элементов за линейное время O(n), а досортировать потом нужно только короткий хвост длины k.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([10.0, 50.0, 20.0, 40.0, 30.0])
    res = solve(a, 3)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [1, 3, 4]), f"Ожидалось [1, 3, 4], получили {res}"

def _t2():
    a = np.array([5, 1, 5, 3, 5])
    res = solve(a, 2)
    assert res.shape == (2,)
    assert len(np.unique(res)) == 2
    assert np.array_equal(a[res], [5, 5]), f"Значения по индексам должны быть [5, 5], получили {a[res]}"

def _t3():
    a = np.array([3, 1, 2])
    assert solve(a, 0).shape == (0,)
    assert solve(a, -2).shape == (0,)
    assert np.array_equal(solve(a, 10), [0, 2, 1])

__sp_check("Топ-3 индекса по убыванию значений", _t1)
__sp_check("Одинаковые максимумы без дублей индексов", _t2)
__sp_check("Граничные k <= 0 и k > len(a)", _t3)`,
    sampleCases: [
      {
        label: 'Топ-3 из пяти элементов',
        input: 'solve(np.array([10, 50, 20, 40, 30]), 3)',
        expected: 'array([1, 3, 4])',
      },
      {
        label: 'Нулевой k',
        input: 'solve(np.array([3, 1, 2]), 0)',
        expected: 'array([], dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> np.ndarray:
    arr = np.asarray(a)
    if k <= 0 or arr.size == 0:
        return np.empty(0, dtype=np.int64)
    if k >= arr.size:
        return np.argsort(-arr, kind='stable').astype(np.int64)
    top = np.argpartition(arr, -k)[-k:]
    order = np.argsort(-arr[top], kind='stable')
    return top[order].astype(np.int64)`,
  },
  {
    id: 'np100-053',
    num: 53,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Двухключевая сортировка через lexsort',
    prompt:
      'Даны два 1D числовых массива одинаковой длины: `group` и `score`. Напишите функцию `solve(group, score)`, которая возвращает массив индексов перестановки: сначала по возрастанию `group`, а внутри одинаковых групп по убыванию `score`. При полном совпадении обоих ключей сохраняйте исходный порядок.',
    hint: 'В `np.lexsort` главным считается последний ключ в кортеже, поэтому передайте `(-score, group)` (приведя `score` к `float64` на случай беззнаковых целых).',
    explanation:
      'В отличие от Python `sorted`, `lexsort` читает ключи справа налево: последний в кортеже задаёт основной порядок, предыдущий бьёт ничьи.',
    starterCode: `import numpy as np

def solve(group: np.ndarray, score: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    g = np.array([2, 1, 1, 2, 1])
    s = np.array([10, 50, 80, 30, 80])
    res = solve(g, s)
    assert isinstance(res, np.ndarray)
    assert np.array_equal(res, [2, 4, 1, 3, 0]), f"Ожидалось [2, 4, 1, 3, 0], получили {res}"

def _t2():
    g = np.array([0, 0, 0], dtype=np.uint8)
    s = np.array([1, 5, 3], dtype=np.uint8)
    res = solve(g, s)
    assert np.array_equal(res, [1, 2, 0]), f"Беззнаковые целые сломались: {res}"

def _t3():
    res = solve(np.array([]), np.array([]))
    assert res.shape == (0,)

__sp_check("Группа по возрастанию, балл по убыванию и тай-брейк", _t1)
__sp_check("Беззнаковые целые uint8", _t2)
__sp_check("Пустые массивы", _t3)`,
    sampleCases: [
      {
        label: 'Сортировка по группе и баллу',
        input: 'solve(np.array([2, 1, 1, 2]), np.array([10, 50, 80, 30]))',
        expected: 'array([2, 1, 3, 0])',
      },
      {
        label: 'Совпадение обоих ключей',
        input: 'solve(np.array([1, 1]), np.array([5, 5]))',
        expected: 'array([0, 1])',
      },
    ],
    solutionCode: `import numpy as np

def solve(group: np.ndarray, score: np.ndarray) -> np.ndarray:
    g = np.asarray(group)
    s = np.asarray(score, dtype=np.float64)
    if g.size == 0:
        return np.empty(0, dtype=np.int64)
    return np.lexsort((-s, g)).astype(np.int64)`,
  },
  {
    id: 'np100-054',
    num: 54,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Разбиение по корзинам через searchsorted',
    prompt:
      'Дан строго возрастающий массив границ `edges` длины `m >= 2` и 1D-массив значений `values`. Напишите функцию `solve(edges, values)`, которая относит каждое значение к интервалу `[edges[i], edges[i+1])` (индекс `i` от `0` до `m - 2`). Значения меньше `edges[0]` попадают в корзину `0`, а значения `>= edges[-1]` попадают в последнюю корзину `m - 2`.',
    hint: 'Используйте `np.searchsorted(edges, values, side="right") - 1` и обрежьте результат в `[0, len(edges) - 2]` через `np.clip`.',
    explanation:
      'Параметр `side="right"` включает левую границу в полуинтервал `[edges[i], edges[i+1])`, а `clip` аккуратно удерживает выбросы в крайних корзинах.',
    starterCode: `import numpy as np

def solve(edges: np.ndarray, values: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    edges = np.array([0.0, 10.0, 20.0, 30.0])
    vals = np.array([-5.0, 0.0, 9.9, 10.0, 20.0, 30.0, 100.0])
    res = solve(edges, vals)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [0, 0, 0, 1, 2, 2, 2]), f"Получили {res}"

def _t2():
    edges = np.array([0, 5])
    vals = np.array([-1, 0, 4, 5, 10])
    res = solve(edges, vals)
    assert np.array_equal(res, [0, 0, 0, 0, 0])

def _t3():
    edges = np.array([1.0, 2.0, 3.0])
    res = solve(edges, np.array([]))
    assert res.shape == (0,)

__sp_check("Границы полуинтервалов и выбросы по краям", _t1)
__sp_check("Одна корзина из двух границ", _t2)
__sp_check("Пустой массив значений", _t3)`,
    sampleCases: [
      {
        label: 'Три корзины [0, 10), [10, 20), [20, 30]',
        input: 'solve(np.array([0, 10, 20, 30]), np.array([-5, 0, 10, 35]))',
        expected: 'array([0, 0, 1, 2])',
      },
      {
        label: 'Одна корзина',
        input: 'solve(np.array([0, 5]), np.array([2, 10]))',
        expected: 'array([0, 0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(edges: np.ndarray, values: np.ndarray) -> np.ndarray:
    e = np.asarray(edges)
    v = np.asarray(values)
    idx = np.searchsorted(e, v, side='right') - 1
    return np.clip(idx, 0, e.size - 2).astype(np.int64)`,
  },
  {
    id: 'np100-055',
    num: 55,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Самое частое целое число',
    prompt:
      'Дан непустой 1D целочисленный массив `a` (возможны отрицательные и крупные числа). Напишите функцию `solve(a)`, которая находит самое часто встречающееся значение и возвращает его как Python `int`. При равенстве частот верните наименьшее по значению число.',
    hint: 'Вызовите `vals, counts = np.unique(a, return_counts=True)`: массив `vals` уже отсортирован по возрастанию, поэтому `np.argmax(counts)` при ничьей выберет меньшее значение.',
    explanation:
      'В отличие от `bincount`, `np.unique` без сдвигов работает и с отрицательными числами, и с разреженными большими идентификаторами.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> int:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([10, -5, 10, 3, -5, 10]))
    assert type(res) is int and res == 10, f"Ожидалось int 10, получили {res!r}"

def _t2():
    res = solve(np.array([7, -2, 7, -2, 3]))
    assert res == -2, f"При равенстве частот ждём меньшее число (-2), получили {res}"

def _t3():
    res = solve(np.array([1000000000]))
    assert res == 1000000000

__sp_check("Обычный случай с отрицательными числами", _t1)
__sp_check("Ничья по частоте", _t2)
__sp_check("Единственное большое число", _t3)`,
    sampleCases: [
      {
        label: 'Явный лидер',
        input: 'solve(np.array([10, -5, 10, 3, -5, 10]))',
        expected: '10',
      },
      {
        label: 'Ничья по частоте',
        input: 'solve(np.array([7, -2, 7, -2, 3]))',
        expected: '-2',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> int:
    vals, counts = np.unique(np.asarray(a), return_counts=True)
    return int(vals[np.argmax(counts)])`,
  },
  {
    id: 'np100-056',
    num: 56,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Уникальные строки с сохранением порядка',
    prompt:
      'Напишите функцию `solve(a)`, которая удаляет повторяющиеся строки из 2D целочисленного массива `a` формы `(n, m)`, сохраняя порядок их первого появления. Исходный массив не меняйте.',
    hint: 'Возьмите индексы первых вхождений `_, idx = np.unique(arr, axis=0, return_index=True)`, отсортируйте `idx` и выберите `arr[np.sort(idx)]`.',
    explanation:
      'Обычный `np.unique(..., axis=0)` сортирует строки лексикографически и ломает исходный порядок, а трюк с `return_index=True` восстанавливает порядок первого появления.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[3, 1], [1, 2], [3, 1], [0, 5], [1, 2]])
    snap = a.copy()
    res = solve(a)
    exp = np.array([[3, 1], [1, 2], [0, 5]])
    assert isinstance(res, np.ndarray) and np.array_equal(res, exp), f"Получили {res}"
    assert np.array_equal(a, snap), "Не изменяйте исходный массив"

def _t2():
    a = np.array([[1, 1, 1], [1, 1, 1]])
    assert np.array_equal(solve(a), [[1, 1, 1]])

def _t3():
    a = np.empty((0, 4), dtype=np.int64)
    res = solve(a)
    assert res.shape == (0, 4)

__sp_check("Сохранение порядка первого появления", _t1)
__sp_check("Все строки одинаковые", _t2)
__sp_check("Пустой по строкам массив", _t3)`,
    sampleCases: [
      {
        label: 'Порядок первого появления',
        input: 'solve(np.array([[3, 1], [1, 2], [3, 1], [0, 5]]))',
        expected: '[[3, 1], [1, 2], [0, 5]]',
      },
      {
        label: 'Все строки одинаковые',
        input: 'solve(np.array([[2, 2], [2, 2]]))',
        expected: '[[2, 2]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a)
    if arr.shape[0] == 0:
        return arr.copy()
    if arr.shape[1] == 0:
        return arr[:1].copy()
    _, idx = np.unique(arr, axis=0, return_index=True)
    return arr[np.sort(idx)].copy()`,
  },
  {
    id: 'np100-057',
    num: 57,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Взвешенная гистограмма через bincount',
    prompt:
      'Даны 1D-массив целых меток классов `classes` (значения от `0` до `num_classes - 1`), 1D-массив весов `weights` той же длины и целое `num_classes >= 0`. Напишите функцию `solve(classes, weights, num_classes)`, которая возвращает массив `float64` длины `num_classes` с суммой весов для каждого класса.',
    hint: 'Передайте в `np.bincount` аргументы `weights=...` и `minlength=num_classes`, чтобы хвостовые пустые классы не обрезались.',
    explanation:
      '`np.bincount` с весами заменяет группировку сумм по категориям за один проход по памяти и сразу задаёт нужную длину массива.',
    starterCode: `import numpy as np

def solve(classes: np.ndarray, weights: np.ndarray, num_classes: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    c = np.array([0, 2, 0, 1])
    w = np.array([1.5, 2.0, 0.5, 3.0])
    res = solve(c, w, 5)
    assert isinstance(res, np.ndarray) and res.shape == (5,)
    assert np.allclose(res, [2.0, 3.0, 2.0, 0.0, 0.0]), f"Получили {res}"

def _t2():
    c = np.array([], dtype=np.int64)
    w = np.array([], dtype=np.float64)
    res = solve(c, w, 3)
    assert res.shape == (3,) and np.allclose(res, [0.0, 0.0, 0.0])

def _t3():
    res = solve(np.array([], dtype=np.int64), np.array([], dtype=np.float64), 0)
    assert res.shape == (0,)

__sp_check("Сумма весов и хвост пустых классов", _t1)
__sp_check("Пустые входы при num_classes=3", _t2)
__sp_check("Нулевое число классов", _t3)`,
    sampleCases: [
      {
        label: 'Хвостовые классы без примеров',
        input: 'solve(np.array([0, 2, 0]), np.array([1.5, 2.0, 0.5]), 4)',
        expected: 'array([2.0, 0.0, 2.0, 0.0])',
      },
      {
        label: 'Пустые массивы',
        input: 'solve(np.array([], dtype=int), np.array([], dtype=float), 3)',
        expected: 'array([0.0, 0.0, 0.0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(classes: np.ndarray, weights: np.ndarray, num_classes: int) -> np.ndarray:
    c = np.asarray(classes, dtype=np.intp)
    w = np.asarray(weights, dtype=np.float64)
    return np.bincount(c, weights=w, minlength=num_classes).astype(np.float64)`,
  },
  {
    id: 'np100-058',
    num: 58,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Пересечение и разность массивов',
    prompt:
      'Даны два 1D целочисленных массива `a` и `b`. Напишите функцию `solve(a, b)`, которая возвращает кортеж `(common, only_a)`: отсортированные уникальные элементы, входящие в оба массива, и отсортированные уникальные элементы, которые есть в `a`, но отсутствуют в `b`.',
    hint: 'В NumPy 2.0 используйте `np.intersect1d(a, b)` и `np.setdiff1d(a, b)` (устаревшая `np.in1d` удалена).',
    explanation:
      'Обе функции сами убирают дубликаты и сортируют результат, поэтому готовые множества получаются без конвертации в Python `set`.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, b: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([3, 1, 2, 2, 5])
    b = np.array([2, 4, 5, 5])
    common, only_a = solve(a, b)
    assert isinstance(common, np.ndarray) and isinstance(only_a, np.ndarray)
    assert np.array_equal(common, [2, 5]), f"common={common}"
    assert np.array_equal(only_a, [1, 3]), f"only_a={only_a}"

def _t2():
    common, only_a = solve(np.array([1, 2]), np.array([3, 4]))
    assert common.size == 0 and np.array_equal(only_a, [1, 2])

def _t3():
    common, only_a = solve(np.array([], dtype=np.int64), np.array([1, 2]))
    assert common.size == 0 and only_a.size == 0

__sp_check("Повторы, пересечение и разность", _t1)
__sp_check("Непересекающиеся массивы", _t2)
__sp_check("Пустой первый массив", _t3)`,
    sampleCases: [
      {
        label: 'Обычное сравнение с повторами',
        input: 'solve(np.array([3, 1, 2, 2, 5]), np.array([2, 4, 5]))',
        expected: '(array([2, 5]), array([1, 3]))',
      },
      {
        label: 'Непересекающиеся',
        input: 'solve(np.array([1, 2]), np.array([3, 4]))',
        expected: '(array([], dtype=int64), array([1, 2]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, b: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    arr_a = np.asarray(a, dtype=np.int64)
    arr_b = np.asarray(b, dtype=np.int64)
    return np.intersect1d(arr_a, arr_b), np.setdiff1d(arr_a, arr_b)`,
  },
  {
    id: 'np100-059',
    num: 59,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Проверка монотонности массива',
    prompt:
      'Напишите функцию `solve(a)`, которая проверяет, монотонен ли 1D числовой массив `a` (без NaN) - то есть либо неубывает (`a[i] <= a[i+1]`), либо невозрастает (`a[i] >= a[i+1]`). Верните Python `bool`. Массивы из 0 или 1 элемента считаются монотонными.',
    hint: 'Посчитайте разности соседних элементов `d = np.diff(a)` и проверьте, что либо все `d >= 0`, либо все `d <= 0`.',
    explanation:
      'Один вызов `np.diff` сводит проверку порядка по всему ряду к паре быстрых векторных сравнений с нулём.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> bool:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    assert solve(np.array([1, 2, 2, 5])) is True
    assert solve(np.array([10, 10, 4, -1])) is True
    assert solve(np.array([7, 7, 7])) is True

def _t2():
    assert solve(np.array([1, 3, 2, 4])) is False
    assert solve(np.array([5, 1, 2])) is False

def _t3():
    assert solve(np.array([])) is True
    assert solve(np.array([42.0])) is True

__sp_check("Неубывающий, невозрастающий и константный", _t1)
__sp_check("Пики и впадины", _t2)
__sp_check("Пустой и одиночный массив", _t3)`,
    sampleCases: [
      {
        label: 'Неубывающий с повторами',
        input: 'solve(np.array([1, 2, 2, 5]))',
        expected: 'True',
      },
      {
        label: 'Есть разворот',
        input: 'solve(np.array([1, 3, 2]))',
        expected: 'False',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> bool:
    arr = np.asarray(a)
    if arr.size <= 1:
        return True
    d = np.diff(arr)
    return bool(np.all(d >= 0) or np.all(d <= 0))`,
  },
  {
    id: 'np100-060',
    num: 60,
    chapter: 'np-ch6',
    difficulty: 'mid',
    title: 'Поиск k-го по величине элемента за O(n)',
    prompt:
      'Напишите функцию `solve(a, k)`, которая возвращает `k`-е по величине значение в 1D-массиве `a` (`1 <= k <= len(a)`) как `float`, считая повторы отдельно. Например, для `[5, 5, 1]` 1-й максимум это `5.0`, 2-й это `5.0`, 3-й это `1.0`. Решите задачу через `np.partition` без полной сортировки.',
    hint: 'В отсортированном по возрастанию массиве длины `n` `k`-й с конца элемент стоял бы на индексе `n - k`, поэтому вызовите `np.partition(arr, n - k)[n - k]`.',
    explanation:
      '`np.partition` ставит элемент на его точное место как в отсортированном массиве за O(n), не тратя время на порядок остальных чисел.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> float:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([7.0, 2.0, 9.0, 4.0, 1.0])
    assert solve(a, 1) == 9.0
    assert solve(a, 2) == 7.0
    assert solve(a, 5) == 1.0

def _t2():
    a = np.array([5, 5, 1, -3])
    assert type(solve(a, 2)) is float
    assert solve(a, 2) == 5.0
    assert solve(a, 3) == 1.0
    assert solve(a, 4) == -3.0

__sp_check("Крайние и средние порядковые статистики", _t1)
__sp_check("Повторы и отрицательные значения", _t2)`,
    sampleCases: [
      {
        label: 'Второй максимум',
        input: 'solve(np.array([7, 2, 9, 4, 1]), 2)',
        expected: '7.0',
      },
      {
        label: 'Повтор максимума',
        input: 'solve(np.array([5, 5, 1]), 2)',
        expected: '5.0',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> float:
    arr = np.asarray(a, dtype=np.float64)
    idx = arr.size - k
    return float(np.partition(arr, idx)[idx])`,
  },

  // Глава 7 (np-ch7) — NaN, фильтрация и условная логика
  {
    id: 'np100-061',
    num: 61,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Заполнение NaN средним по столбцу',
    prompt:
      'Напишите функцию `solve(a)`, которая возвращает копию 2D-массива `a` (`float64`), где каждый `NaN` заменён на среднее непустых значений своего столбца. Если весь столбец состоит из `NaN`, заполните его нулями `0.0`. Исходный массив не меняйте.',
    hint: 'Посчитайте число конечных/не-NaN элементов `cnt = np.sum(~np.isnan(arr), axis=0)` и поделите `np.nansum` на `cnt` с защитой от деления на ноль через `np.divide(..., where=cnt > 0)`.',
    explanation:
      'Ручной `nansum / cnt` с флагом `where=cnt > 0` работает без предупреждений `Mean of empty slice` даже на полностью пустых признаках.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[1.0, np.nan, np.nan], [3.0, 10.0, np.nan], [np.nan, 20.0, np.nan]])
    snap = a.copy()
    res = solve(a)
    exp = np.array([[1.0, 15.0, 0.0], [3.0, 10.0, 0.0], [2.0, 20.0, 0.0]])
    assert isinstance(res, np.ndarray) and np.allclose(res, exp), f"Получили {res}"
    assert np.array_equal(a, snap, equal_nan=True), "Не изменяйте исходный массив"

def _t2():
    a = np.array([[1.0, 2.0], [3.0, 4.0]])
    assert np.allclose(solve(a), a)

def _t3():
    a = np.empty((0, 3), dtype=np.float64)
    assert solve(a).shape == (0, 3)

__sp_check("Обычные столбцы и столбец целиком из NaN", _t1)
__sp_check("Матрица без NaN", _t2)
__sp_check("Ноль строк", _t3)`,
    sampleCases: [
      {
        label: 'Обычный столбец и столбец из NaN',
        input: 'solve(np.array([[1.0, np.nan], [3.0, np.nan], [np.nan, np.nan]]))',
        expected: '[[1.0, 0.0], [3.0, 0.0], [2.0, 0.0]]',
      },
      {
        label: 'Без пропусков',
        input: 'solve(np.array([[1.0, 2.0], [3.0, 4.0]]))',
        expected: '[[1.0, 2.0], [3.0, 4.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64).copy()
    if arr.shape[0] == 0 or arr.shape[1] == 0:
        return arr
    valid = ~np.isnan(arr)
    cnt = np.sum(valid, axis=0)
    means = np.divide(np.nansum(arr, axis=0), cnt, out=np.zeros(arr.shape[1], dtype=np.float64), where=cnt > 0)
    r, c = np.where(~valid)
    arr[r, c] = means[c]
    return arr`,
  },
  {
    id: 'np100-062',
    num: 62,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Удаление строк с хотя бы одним NaN',
    prompt:
      'Напишите функцию `solve(a)`, которая удаляет из 2D-массива `a` (`float64`) все строки, содержащие хотя бы один `NaN`, сохраняя порядок оставшихся строк. Если отфильтрованы все строки, верните массив формы `(0, a.shape[1])`.',
    hint: 'Булева маска `~np.isnan(arr).any(axis=1)` сразу отфильтрует нужные строки без циклов.',
    explanation:
      'В отличие от `arr[~np.isnan(arr)]`, который сплющивает результат в 1D, маска по `axis=1` сохраняет двумерную форму матрицы.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[1.0, 2.0], [np.nan, 3.0], [4.0, 5.0], [6.0, np.nan]])
    snap = a.copy()
    res = solve(a)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[1.0, 2.0], [4.0, 5.0]])
    assert np.array_equal(a, snap, equal_nan=True)

def _t2():
    a = np.array([[np.nan, 1.0, 2.0], [3.0, np.nan, 4.0]])
    res = solve(a)
    assert res.shape == (0, 3), f"Ожидалась форма (0, 3), получили {res.shape}"

def _t3():
    a = np.array([[1.0], [2.0]])
    assert np.allclose(solve(a), a)

__sp_check("Фильтрация битых строк", _t1)
__sp_check("Все строки содержат NaN", _t2)
__sp_check("Один столбец без пропусков", _t3)`,
    sampleCases: [
      {
        label: 'Две целые строки из трёх',
        input: 'solve(np.array([[1.0, 2.0], [np.nan, 3.0], [4.0, 5.0]]))',
        expected: '[[1.0, 2.0], [4.0, 5.0]]',
      },
      {
        label: 'Все строки с NaN',
        input: 'solve(np.array([[np.nan, 1.0]]))',
        expected: 'array([], shape=(0, 2), dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64)
    mask = ~np.isnan(arr).any(axis=1)
    return arr[mask].copy()`,
  },
  {
    id: 'np100-063',
    num: 63,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Замена inf и -inf на конечные границы',
    prompt:
      'Напишите функцию `solve(a)` для массива с плавающей точкой произвольной формы. Замените `+inf` на максимум среди конечных значений массива, а `-inf` на минимум среди конечных значений. Если конечных чисел в массиве нет вообще, замените обе бесконечности на `0.0`. Значения `NaN` оставьте как есть. Исходный массив не меняйте.',
    hint: 'Отберите конечные элементы через `a[np.isfinite(a)]`, а позиции бесконечностей найдите через `np.isposinf` и `np.isneginf`.',
    explanation:
      '`np.nan_to_num` по умолчанию ставит вместо `inf` числа около `1e308`, что сразу ломает нормировку и градиенты; подстановка реальных границ массива намного безопаснее.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[1.0, np.inf, -5.0], [-np.inf, np.nan, 3.0]])
    snap = a.copy()
    res = solve(a)
    exp = np.array([[1.0, 3.0, -5.0], [-5.0, np.nan, 3.0]])
    assert isinstance(res, np.ndarray) and res.shape == (2, 3)
    assert np.allclose(res, exp, equal_nan=True), f"Получили {res}"
    assert np.array_equal(a, snap, equal_nan=True)

def _t2():
    a = np.array([np.inf, -np.inf, np.nan])
    res = solve(a)
    assert np.allclose(res, [0.0, 0.0, np.nan], equal_nan=True), f"Получили {res}"

def _t3():
    a = np.array([-2.0, 4.0])
    assert np.allclose(solve(a), a)

__sp_check("Замена +inf и -inf с сохранением NaN", _t1)
__sp_check("Нет конечных элементов", _t2)
__sp_check("Массив без бесконечностей", _t3)`,
    sampleCases: [
      {
        label: 'Конечные границы + NaN',
        input: 'solve(np.array([1.0, np.inf, -5.0, -np.inf, np.nan]))',
        expected: 'array([1.0, 1.0, -5.0, -5.0, nan])',
      },
      {
        label: 'Без конечных чисел',
        input: 'solve(np.array([np.inf, -np.inf, np.nan]))',
        expected: 'array([0.0, 0.0, nan])',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64).copy()
    finite = arr[np.isfinite(arr)]
    hi = float(finite.max()) if finite.size > 0 else 0.0
    lo = float(finite.min()) if finite.size > 0 else 0.0
    arr[np.isposinf(arr)] = hi
    arr[np.isneginf(arr)] = lo
    return arr`,
  },
  {
    id: 'np100-064',
    num: 64,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Кусочно-линейная функция через np.select',
    prompt:
      'Напишите функцию `solve(x)` для числового массива `x` произвольной формы, которая считает кусочное преобразование в `float64`: при `x < 0` возвращает `0.1 * x`, при `0 <= x <= 10` оставляет `x`, а при `x > 10` возвращает `10.0 + 0.5 * (x - 10.0)`.',
    hint: 'Передайте списки условий `[arr < 0, arr <= 10]` и веток `[0.1 * arr, arr]` в `np.select(..., default=...)`.',
    explanation:
      '`np.select` проверяет условия по порядку и избавляет от вложенных `np.where`, когда веток больше двух.',
    starterCode: `import numpy as np

def solve(x: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([-10.0, 0.0, 5.0, 10.0, 20.0])
    res = solve(x)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [-1.0, 0.0, 5.0, 10.0, 15.0]), f"Получили {res}"

def _t2():
    x = np.array([[-5, 12], [3, np.nan]])
    res = solve(x)
    assert res.shape == (2, 2)
    assert np.allclose(res, [[-0.5, 11.0], [3.0, np.nan]], equal_nan=True)

def _t3():
    assert solve(np.array([])).shape == (0,)

__sp_check("Все три ветки и граничные точки 0 и 10", _t1)
__sp_check("2D-массив и пропуск NaN", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Все три диапазона',
        input: 'solve(np.array([-10.0, 5.0, 20.0]))',
        expected: 'array([-1.0, 5.0, 15.0])',
      },
      {
        label: 'Граничные точки',
        input: 'solve(np.array([0.0, 10.0]))',
        expected: 'array([0.0, 10.0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray) -> np.ndarray:
    arr = np.asarray(x, dtype=np.float64)
    conds = [arr < 0.0, arr <= 10.0]
    choices = [0.1 * arr, arr]
    return np.select(conds, choices, default=10.0 + 0.5 * (arr - 10.0))`,
  },
  {
    id: 'np100-065',
    num: 65,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Вырезание подблока по bounding box маски',
    prompt:
      'Дан 2D числовой массив `a` и булева 2D-маска `mask` той же формы. Напишите функцию `solve(a, mask)`, которая вырезает минимальный прямоугольный подблок массива `a`, охватывающий все ячейки, где `mask == True`. Если в `mask` нет ни одного `True`, верните пустой массив формы `(0, 0)` того же типа.',
    hint: 'Найдите активные строки `np.flatnonzero(mask.any(axis=1))` и столбцы `np.flatnonzero(mask.any(axis=0))`, затем возьмите срез от первого до последнего индекса включительно.',
    explanation:
      'Так в компьютерном зрении быстро отрезают пустые поля вокруг объекта по его бинарной маске.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, mask: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.arange(20).reshape(4, 5)
    m = np.zeros((4, 5), dtype=bool)
    m[1, 3] = True
    m[2, 1] = True
    res = solve(a, m)
    exp = a[1:3, 1:4]
    assert isinstance(res, np.ndarray) and res.shape == (2, 3)
    assert np.array_equal(res, exp), f"Получили {res}"

def _t2():
    a = np.ones((3, 4), dtype=np.int64)
    m = np.zeros((3, 4), dtype=bool)
    res = solve(a, m)
    assert res.shape == (0, 0) and res.dtype == a.dtype

def _t3():
    a = np.array([[10, 20], [30, 40]])
    m = np.array([[False, False], [False, True]])
    assert np.array_equal(solve(a, m), [[40]])

__sp_check("Минимальный прямоугольник по разбросанным True", _t1)
__sp_check("Пустая маска", _t2)
__sp_check("Одиночная ячейка", _t3)`,
    sampleCases: [
      {
        label: 'Обрезка пустых краёв',
        input: 'solve(np.arange(12).reshape(3, 4), mask_with_true_at_(1,1)_and_(2,2))',
        expected: '[[5, 6], [9, 10]]',
      },
      {
        label: 'Пустая маска',
        input: 'solve(np.ones((3, 3)), np.zeros((3, 3), dtype=bool))',
        expected: 'array([], shape=(0, 0))',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, mask: np.ndarray) -> np.ndarray:
    arr = np.asarray(a)
    m = np.asarray(mask, dtype=bool)
    rows = np.flatnonzero(m.any(axis=1))
    cols = np.flatnonzero(m.any(axis=0))
    if rows.size == 0 or cols.size == 0:
        return np.empty((0, 0), dtype=arr.dtype)
    return arr[rows[0] : rows[-1] + 1, cols[0] : cols[-1] + 1].copy()`,
  },
  {
    id: 'np100-066',
    num: 66,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Первый индекс в строке выше порога',
    prompt:
      'Напишите функцию `solve(a, threshold)`, которая для каждой строки 2D-массива `a` находит индекс столбца первого элемента, строго большего `threshold`. Если в строке таких элементов нет, поставьте `-1`. Верните целочисленный 1D-массив.',
    hint: '`np.argmax(a > threshold, axis=1)` возвращает `0` и когда условие сработало в нулевом столбце, и когда не сработало нигде - отличить их поможет `(a > threshold).any(axis=1)`.',
    explanation:
      'Подводный камень `argmax` на булевой маске в том, что он не отличает «нашлось в позиции 0» от «ничего не нашлось», поэтому проверка `.any(axis=1)` обязательна.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, threshold: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([
        [5.0, 1.0, 2.0],
        [1.0, 3.0, 4.0],
        [1.0, 3.1, 2.0],
        [0.0, 5.0, 6.0],
    ])
    res = solve(a, 3.0)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [0, 2, 1, 1]), f"Получили {res}"

def _t2():
    a = np.array([[1.0, 3.0], [3.0, 2.0]])
    res = solve(a, 3.0)
    assert np.array_equal(res, [-1, -1]), f"Строгий порог нарушен: {res}"

def _t3():
    assert solve(np.empty((0, 4)), 0.0).shape == (0,)
    assert np.array_equal(solve(np.empty((3, 0)), 0.0), [-1, -1, -1])

__sp_check("Позиция 0 и строгий порог", _t1)
__sp_check("Строки без превышения", _t2)
__sp_check("Вырожденные формы (0, m) и (n, 0)", _t3)`,
    sampleCases: [
      {
        label: 'Порог 3.0',
        input: 'solve(np.array([[5, 1], [1, 3], [2, 4]]), 3)',
        expected: 'array([0, -1, 1])',
      },
      {
        label: 'Никто не превысил',
        input: 'solve(np.array([[1, 2], [3, 3]]), 3)',
        expected: 'array([-1, -1])',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, threshold: float) -> np.ndarray:
    arr = np.asarray(a)
    if arr.shape[0] == 0:
        return np.empty(0, dtype=np.int64)
    if arr.shape[1] == 0:
        return np.full(arr.shape[0], -1, dtype=np.int64)
    mask = arr > threshold
    has = mask.any(axis=1)
    idx = np.argmax(mask, axis=1)
    return np.where(has, idx, -1).astype(np.int64)`,
  },
  {
    id: 'np100-067',
    num: 67,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Длины подряд идущих серий нулей',
    prompt:
      'Дан 1D-массив чисел `a`. Напишите функцию `solve(a)`, которая находит все подряд идущие серии нулей и возвращает целочисленный 1D-массив с длиной каждой серии по порядку. Если нулей в массиве нет, верните пустой массив.',
    hint: 'Сделайте маску `z = (arr == 0).astype(np.int8)`, добавьте по нулю в начало и конец через `np.concatenate(([0], z, [0]))` и посмотрите на знаки `np.diff(...)`: `1` отмечает старт серии, `-1` - конец.',
    explanation:
      'Окаймление ненулями (в маске это `0` с обоих краёв) автоматически обрабатывает нулевые серии на самом начале и самом конце массива без отдельных `if`.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([0, 0, 3, 0, 0, 0, 1, 0])
    res = solve(a)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [2, 3, 1]), f"Получили {res}"

def _t2():
    assert np.array_equal(solve(np.array([0, 0, 0, 0])), [4])
    assert solve(np.array([1, 2, 3])).shape == (0,)

def _t3():
    assert solve(np.array([])).shape == (0,)

__sp_check("Серии по краям и в середине", _t1)
__sp_check("Одни нули или без нулей", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Несколько серий',
        input: 'solve(np.array([0, 0, 3, 0, 0, 0, 1, 0]))',
        expected: 'array([2, 3, 1])',
      },
      {
        label: 'Без нулей',
        input: 'solve(np.array([1, 2, 3]))',
        expected: 'array([], dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a)
    is_zero = (arr == 0).astype(np.int8)
    padded = np.concatenate(([0], is_zero, [0]))
    d = np.diff(padded)
    starts = np.flatnonzero(d == 1)
    ends = np.flatnonzero(d == -1)
    return (ends - starts).astype(np.int64)`,
  },
  {
    id: 'np100-068',
    num: 68,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Маскирование выбросов по правилу IQR',
    prompt:
      'Дан 1D числовой массив `a` (возможны `NaN`). Напишите функцию `solve(a)`, которая по непустым элементам вычисляет квартили `Q1` (0.25) и `Q3` (0.75), размах `IQR = Q3 - Q1`, а все значения строго за пределами `[Q1 - 1.5 * IQR, Q3 + 1.5 * IQR]` заменяет на `np.nan`. Исходный массив не меняйте; если все элементы `NaN` или массив пуст, верните его копию `float64`.',
    hint: 'Отберите непустые числа `valid = arr[~np.isnan(arr)]` и посчитайте `q1, q3 = np.quantile(valid, [0.25, 0.75])` только когда `valid.size > 0`.',
    explanation:
      'Правило 1.5 IQR Тьюки устойчиво к единичным аномалиям в десятки раз лучше, чем отсечка по среднему и стандартному отклонению.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([1.0, 2.0, 3.0, 4.0, 5.0, 100.0, -50.0, np.nan])
    snap = a.copy()
    res = solve(a)
    # Непустые: [-50, 1, 2, 3, 4, 5, 100] -> q1=1.5, q3=4.5, iqr=3.0 -> [-3.0, 9.0]
    exp = np.array([1.0, 2.0, 3.0, 4.0, 5.0, np.nan, np.nan, np.nan])
    assert isinstance(res, np.ndarray) and np.allclose(res, exp, equal_nan=True), f"Получили {res}"
    assert np.array_equal(a, snap, equal_nan=True)

def _t2():
    a = np.array([5.0, 5.0, 5.0, 5.0, 20.0])
    res = solve(a)
    assert np.allclose(res, [5.0, 5.0, 5.0, 5.0, np.nan], equal_nan=True)

def _t3():
    a = np.array([np.nan, np.nan])
    assert np.all(np.isnan(solve(a)))
    assert solve(np.array([])).shape == (0,)

__sp_check("Верхний и нижний выбросы по IQR", _t1)
__sp_check("Нулевой IQR", _t2)
__sp_check("Пустой массив и только NaN", _t3)`,
    sampleCases: [
      {
        label: 'Два выброса маскируются в NaN',
        input: 'solve(np.array([1, 2, 3, 4, 5, 100, -50]))',
        expected: 'array([1., 2., 3., 4., 5., nan, nan])',
      },
      {
        label: 'Все значения равны кроме одного',
        input: 'solve(np.array([5, 5, 5, 5, 20]))',
        expected: 'array([5., 5., 5., 5., nan])',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64).copy()
    valid = arr[~np.isnan(arr)]
    if valid.size == 0:
        return arr
    q1, q3 = np.quantile(valid, [0.25, 0.75])
    iqr = q3 - q1
    lo = q1 - 1.5 * iqr
    hi = q3 + 1.5 * iqr
    outliers = (arr < lo) | (arr > hi)
    arr[outliers] = np.nan
    return arr`,
  },
  {
    id: 'np100-069',
    num: 69,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Замена NaN медианой по столбцам',
    prompt:
      'Напишите функцию `solve(a)`, которая в копии 2D-массива `a` (`float64`) заменяет каждый `NaN` на медиану непустых значений своего столбца. Если весь столбец состоит из `NaN`, заполните его нулями `0.0`. Исходный массив не меняйте.',
    hint: 'Отделите полностью пустые столбцы маской `all_nan = np.all(np.isnan(arr), axis=0)`, а для остальных вычислите `np.nanmedian(arr[:, ~all_nan], axis=0)`.',
    explanation:
      'Изоляция столбцов из одних `NaN` перед вызовом `np.nanmedian` избавляет от предупреждений и гарантирует чистый `0.0` на выходе.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([
        [1.0, np.nan, np.nan],
        [2.0, 10.0, np.nan],
        [100.0, 30.0, np.nan],
        [np.nan, 20.0, np.nan],
    ])
    snap = a.copy()
    res = solve(a)
    exp = np.array([
        [1.0, 20.0, 0.0],
        [2.0, 10.0, 0.0],
        [100.0, 30.0, 0.0],
        [2.0, 20.0, 0.0],
    ])
    assert isinstance(res, np.ndarray) and np.allclose(res, exp), f"Получили {res}"
    assert np.array_equal(a, snap, equal_nan=True)

def _t2():
    a = np.array([[1.0, np.nan], [3.0, 4.0]])
    assert np.allclose(solve(a), [[1.0, 4.0], [3.0, 4.0]])

def _t3():
    assert solve(np.empty((0, 2))).shape == (0, 2)

__sp_check("Медиана столбца и полностью пустой столбец", _t1)
__sp_check("Чётное число элементов", _t2)
__sp_check("Ноль строк", _t3)`,
    sampleCases: [
      {
        label: 'Устойчивость к выбросу 100',
        input: 'solve(np.array([[1.0, np.nan], [2.0, np.nan], [100.0, np.nan], [np.nan, np.nan]]))',
        expected: '[[1.0, 0.0], [2.0, 0.0], [100.0, 0.0], [2.0, 0.0]]',
      },
      {
        label: 'Без выбросов',
        input: 'solve(np.array([[1.0, np.nan], [3.0, 4.0]]))',
        expected: '[[1.0, 4.0], [3.0, 4.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64).copy()
    if arr.shape[0] == 0 or arr.shape[1] == 0:
        return arr
    all_nan = np.all(np.isnan(arr), axis=0)
    med = np.zeros(arr.shape[1], dtype=np.float64)
    if np.any(~all_nan):
        med[~all_nan] = np.nanmedian(arr[:, ~all_nan], axis=0)
    r, c = np.where(np.isnan(arr))
    arr[r, c] = med[c]
    return arr`,
  },
  {
    id: 'np100-070',
    num: 70,
    chapter: 'np-ch7',
    difficulty: 'mid',
    title: 'Безопасный argmax при NaN в строках',
    prompt:
      'Дан 2D-массив `a` (`float64`), в строках которого могут попадаться `NaN` и даже `-inf`. Напишите функцию `solve(a)`, возвращающую целочисленный 1D-массив с индексом максимального не-NaN элемента в каждой строке (при ничьей выбирайте первый индекс). Если строка целиком состоит из `NaN`, верните `-1`.',
    hint: '`np.nanargmax` внутри подменяет `NaN` на `-inf`, поэтому на строке `[np.nan, -np.inf]` ошибочно вернёт `0` вместо `1`. Для строк, где среди не-NaN нет ничего больше `-inf`, берите первый не-NaN индекс `np.argmax(~np.isnan(arr), axis=1)`.',
    explanation:
      'Встроенный `np.nanargmax` путает `NaN` и `-inf`, а проверка через маску не-NaN честно отличает настоящий `-inf` от отсутствующего значения.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([
        [np.nan, 5.0, 5.0],
        [np.nan, np.nan, np.nan],
        [10.0, np.nan, 2.0],
    ])
    res = solve(a)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [1, -1, 0]), f"Получили {res}"

def _t2():
    a = np.array([[np.nan, -np.inf], [-np.inf, -np.inf]])
    res = solve(a)
    assert np.array_equal(res, [1, 0]), f"Смесь NaN и -inf сломалась: {res}"

def _t3():
    assert solve(np.empty((0, 3))).shape == (0,)
    assert np.array_equal(solve(np.empty((2, 0))), [-1, -1])

__sp_check("NaN, ничьи и полностью NaN-строка", _t1)
__sp_check("Строка с NaN и -inf", _t2)
__sp_check("Пустые размерности", _t3)`,
    sampleCases: [
      {
        label: 'Строки с пропусками',
        input: 'solve(np.array([[np.nan, 5.0, 5.0], [np.nan, np.nan, np.nan]]))',
        expected: 'array([1, -1])',
      },
      {
        label: 'NaN и -inf',
        input: 'solve(np.array([[np.nan, -np.inf]]))',
        expected: 'array([1])',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64)
    if arr.shape[0] == 0:
        return np.empty(0, dtype=np.intp)
    if arr.shape[1] == 0:
        return np.full(arr.shape[0], -1, dtype=np.intp)
    not_nan = ~np.isnan(arr)
    all_nan = ~not_nan.any(axis=1)
    safe = np.where(not_nan, arr, -np.inf)
    idx = np.argmax(safe, axis=1)
    only_neg_inf = np.all(safe == -np.inf, axis=1)
    idx = np.where(only_neg_inf, np.argmax(not_nan, axis=1), idx)
    return np.where(all_nan, -1, idx).astype(np.intp)`,
  },
  // Глава 8 (np-ch8) — Скользящие окна и структурные трюки
  {
    id: 'np100-071',
    num: 71,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Скользящее среднее через sliding_window_view',
    prompt:
      'Напишите функцию `solve(a, w)`, которая считает скользящее среднее (режим valid, без паддинга) с шириной окна `w >= 1` для 1D-массива `a`. Верните 1D-массив `float64` длины `max(0, len(a) - w + 1)`. Если `w > len(a)`, верните пустой массив `float64`.',
    hint: 'Импортируйте `sliding_window_view` из `np.lib.stride_tricks` и усредните окна по последней оси: `sliding_window_view(arr, w).mean(axis=-1)`.',
    explanation:
      '`sliding_window_view` создаёт матрицу окон без копирования памяти за счёт шагов (strides), а среднее потом берётся одной векторной операцией.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, w: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    res = solve(a, 3)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [2.0, 3.0, 4.0]), f"Получили {res}"

def _t2():
    a = np.array([2, 4, 6])
    assert np.allclose(solve(a, 1), [2.0, 4.0, 6.0])
    assert np.allclose(solve(a, 3), [4.0])

def _t3():
    res = solve(np.array([1.0, 2.0]), 5)
    assert res.shape == (0,) and res.dtype == np.float64

__sp_check("Окно ширины 3", _t1)
__sp_check("Граничные окна w=1 и w=len(a)", _t2)
__sp_check("Окно больше длины ряда", _t3)`,
    sampleCases: [
      {
        label: 'Окно ширины 3',
        input: 'solve(np.array([1, 2, 3, 4, 5]), 3)',
        expected: 'array([2.0, 3.0, 4.0])',
      },
      {
        label: 'Окно больше длины массива',
        input: 'solve(np.array([1, 2]), 5)',
        expected: 'array([], dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

def solve(a: np.ndarray, w: int) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64)
    if w <= 0:
        raise ValueError("w must be >= 1")
    if w > arr.size:
        return np.empty(0, dtype=np.float64)
    return sliding_window_view(arr, w).mean(axis=-1)`,
  },
  {
    id: 'np100-072',
    num: 72,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Блочное усреднение матрицы (mean pooling)',
    prompt:
      'Дана 2D-матрица `a` формы `(H, W)` и целое `k >= 1`, причём `H` и `W` делятся на `k` без остатка. Напишите функцию `solve(a, k)`, которая разбивает матрицу на непересекающиеся блоки `k x k` и возвращает матрицу `float64` формы `(H // k, W // k)` со средним значением в каждом блоке.',
    hint: 'Переформируйте матрицу через `arr.reshape(H // k, k, W // k, k)` и возьмите `.mean(axis=(1, 3))`.',
    explanation:
      'Разбиение двух осей на четыре в C-порядке укладывает каждый квадрат `k x k` в оси `(1, 3)`, так что пулинг работает без единого цикла и без копирования данных.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([
        [1, 3, 2, 4],
        [5, 7, 6, 8],
        [0, 2, 10, 12],
        [4, 6, 14, 16],
    ])
    res = solve(a, 2)
    assert isinstance(res, np.ndarray) and res.shape == (2, 2) and res.dtype == np.float64
    assert np.allclose(res, [[4.0, 5.0], [3.0, 13.0]]), f"Получили {res}"

def _t2():
    a = np.arange(12).reshape(2, 6)
    res = solve(a, 2)
    assert res.shape == (1, 3) and np.allclose(res, [[3.5, 5.5, 7.5]])

def _t3():
    a = np.array([[1, 2], [3, 4]])
    assert np.allclose(solve(a, 1), a)

__sp_check("Блоки 2x2 на матрице 4x4", _t1)
__sp_check("Прямоугольная матрица 2x6", _t2)
__sp_check("Тривиальный блок k=1", _t3)`,
    sampleCases: [
      {
        label: 'Пулинг 2x2',
        input: 'solve(np.array([[1,3,2,4],[5,7,6,8],[0,2,10,12],[4,6,14,16]]), 2)',
        expected: '[[4.0, 5.0], [3.0, 13.0]]',
      },
      {
        label: 'Пулинг с k=1',
        input: 'solve(np.array([[1, 2], [3, 4]]), 1)',
        expected: '[[1.0, 2.0], [3.0, 4.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, k: int) -> np.ndarray:
    arr = np.asarray(a, dtype=np.float64)
    h, w = arr.shape
    return arr.reshape(h // k, k, w // k, k).mean(axis=(1, 3))`,
  },
  {
    id: 'np100-073',
    num: 73,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: '2D-свёртка через sliding_window_view и einsum',
    prompt:
      'Даны 2D-матрица `img` формы `(H, W)` и 2D-ядро `kernel` формы `(kh, kw)` (`1 <= kh <= H`, `1 <= kw <= W`). Напишите функцию `solve(img, kernel)`, которая считает 2D кросс-корреляцию (поэлементное скалярное произведение каждого окна `kh x kw` с `kernel` без переворота ядра, режим valid) и возвращает матрицу `float64` формы `(H - kh + 1, W - kw + 1)`.',
    hint: '`win = sliding_window_view(img_arr, k_arr.shape)` даёт тензор окон формы `(H - kh + 1, W - kw + 1, kh, kw)`, который сворачивается с ядром через `np.einsum("ijkl,kl->ij", win, k_arr)`.',
    explanation:
      'Связка `sliding_window_view` + `einsum` описывает двумерный свёрточный слой в две строки без ручных циклов по пикселям.',
    starterCode: `import numpy as np

def solve(img: np.ndarray, kernel: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    img = np.arange(1, 17, dtype=np.float64).reshape(4, 4)
    ker = np.array([[1.0, 0.0], [0.0, -1.0]])
    res = solve(img, ker)
    # Окно [0,0]: 1*1 + 2*0 + 5*0 + 6*(-1) = -5 (всегда -5 для арифм. прогрессии!)
    assert isinstance(res, np.ndarray) and res.shape == (3, 3)
    assert np.allclose(res, np.full((3, 3), -5.0)), f"Получили {res}"

def _t2():
    img = np.array([[2.0, 1.0], [3.0, 4.0]])
    ker = np.array([[1.0, 2.0], [3.0, 4.0]])
    res = solve(img, ker)
    assert res.shape == (1, 1) and np.allclose(res, [[2*1 + 1*2 + 3*3 + 4*4]])

def _t3():
    img = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    ker = np.array([[1.0, -1.0]])
    res = solve(img, ker)
    assert res.shape == (2, 2) and np.allclose(res, [[-1.0, -1.0], [-1.0, -1.0]])

__sp_check("Разностное ядро 2x2 на матрице 4x4", _t1)
__sp_check("Ядро размером со всю картинку", _t2)
__sp_check("Одномерный фильтр формы (1, 2)", _t3)`,
    sampleCases: [
      {
        label: 'Фильтр 2x2',
        input: 'solve(np.arange(1, 17).reshape(4, 4), np.array([[1, 0], [0, -1]]))',
        expected: '[[-5., -5., -5.], [-5., -5., -5.], [-5., -5., -5.]]',
      },
      {
        label: 'Совпадение размеров img и kernel',
        input: 'solve(np.array([[2, 1], [3, 4]]), np.array([[1, 2], [3, 4]]))',
        expected: '[[29.0]]',
      },
    ],
    solutionCode: `import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

def solve(img: np.ndarray, kernel: np.ndarray) -> np.ndarray:
    a = np.asarray(img, dtype=np.float64)
    k = np.asarray(kernel, dtype=np.float64)
    win = sliding_window_view(a, k.shape)
    return np.einsum('ijkl,kl->ij', win, k)`,
  },
  {
    id: 'np100-074',
    num: 74,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Один шаг «Жизни» с нулевой границей',
    prompt:
      'Дана 2D-сетка `grid` из `0` и `1` для игры «Жизнь» Конвея (клетки за пределами матрицы считаются мёртвыми, то есть `0`). Напишите функцию `solve(grid)`, которая делает один шаг по классическим правилам: живая клетка выживает при 2 или 3 живых соседях из 8, мёртвая оживает ровно при 3 соседях. Верните целочисленную матрицу той же формы, не меняя `grid`.',
    hint: 'Окаймите сетку нулями через `p = np.pad(g, 1)` и сложите восемь сдвинутых срезов `p[:-2, :-2] + p[:-2, 1:-1] + ... + p[2:, 2:]`, чтобы получить число соседей для каждой клетки.',
    explanation:
      'Сумма восьми сдвинутых срезов заменяет вложенные циклы по клеткам и автоматически даёт нули за пределами поля благодаря `np.pad`.',
    starterCode: `import numpy as np

def solve(grid: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    # Осциллятор «мигалка» (blinker) на поле 5x5
    g = np.zeros((5, 5), dtype=np.int64)
    g[2, 1:4] = 1
    snap = g.copy()
    step1 = solve(g)
    exp1 = np.zeros((5, 5), dtype=np.int64)
    exp1[1:4, 2] = 1
    assert isinstance(step1, np.ndarray) and step1.dtype.kind in ('i', 'u')
    assert np.array_equal(step1, exp1), f"Шаг 1 неверен: {step1}"
    assert np.array_equal(solve(step1), g), "После 2 шагов мигалка должна вернуться"
    assert np.array_equal(g, snap)

def _t2():
    # Натюрморт «блок» 2x2 на нулевой границе
    g = np.array([[1, 1], [1, 1]], dtype=np.int64)
    assert np.array_equal(solve(g), g)

def _t3():
    assert np.array_equal(solve(np.array([[1]])), [[0]])
    assert solve(np.empty((0, 0), dtype=np.int64)).shape == (0, 0)

__sp_check("Осциллятор мигалка (период 2)", _t1)
__sp_check("Устойчивый блок 2x2", _t2)
__sp_check("Одиночная клетка и пустая сетка", _t3)`,
    sampleCases: [
      {
        label: 'Горизонтальная мигалка становится вертикальной',
        input: 'solve(np.array([[0,0,0],[1,1,1],[0,0,0]]))',
        expected: '[[0,1,0],[0,1,0],[0,1,0]]',
      },
      {
        label: 'Одиночная клетка умирает',
        input: 'solve(np.array([[1]]))',
        expected: '[[0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(grid: np.ndarray) -> np.ndarray:
    g = np.asarray(grid, dtype=np.int64)
    p = np.pad(g, 1, mode='constant', constant_values=0)
    nbrs = (
        p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:]
        + p[1:-1, :-2] + p[1:-1, 2:]
        + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]
    )
    return ((nbrs == 3) | ((g == 1) & (nbrs == 2))).astype(np.int64)`,
  },
  {
    id: 'np100-075',
    num: 75,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Симметричная ленточная матрица Тёплица',
    prompt:
      'Даны целое `n >= 0` и 1D-массив коэффициентов диагоналей `bands` (где `bands[0]` - главная диагональ, `bands[1]` - первые над- и поддиагональ и так далее). Напишите функцию `solve(n, bands)`, возвращающую матрицу `float64` формы `(n, n)` с элементами `T[i, j] = bands[abs(i - j)]`, если `abs(i - j) < len(bands)`, и `0.0` иначе.',
    hint: 'Постройте матрицу расстояний `dist = np.abs(idx[:, None] - idx[None, :])` для `idx = np.arange(n)` и заполните элементы по маске `dist < len(bands)`.',
    explanation:
      'Broadcasting координатной сетки сразу задаёт любую ленточную структуру без перебора диагоналей через `np.diag`.',
    starterCode: `import numpy as np

def solve(n: int, bands: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(4, np.array([2.0, -1.0]))
    exp = np.array([
        [2.0, -1.0, 0.0, 0.0],
        [-1.0, 2.0, -1.0, 0.0],
        [0.0, -1.0, 2.0, -1.0],
        [0.0, 0.0, -1.0, 2.0],
    ])
    assert isinstance(res, np.ndarray) and res.shape == (4, 4) and res.dtype == np.float64
    assert np.allclose(res, exp), f"Получили {res}"

def _t2():
    res = solve(3, np.array([1.0, 2.0, 3.0, 99.0]))
    exp = np.array([[1.0, 2.0, 3.0], [2.0, 1.0, 2.0], [3.0, 2.0, 1.0]])
    assert np.allclose(res, exp)

def _t3():
    assert solve(0, np.array([1.0])).shape == (0, 0)
    assert np.allclose(solve(2, np.array([])), np.zeros((2, 2)))

__sp_check("Трёхдиагональная матрица 4x4", _t1)
__sp_check("Длина bands больше n", _t2)
__sp_check("n=0 и пустой bands", _t3)`,
    sampleCases: [
      {
        label: 'Трёхдиагональная матрица 4x4',
        input: 'solve(4, np.array([2.0, -1.0]))',
        expected: '[[2,-1,0,0],[-1,2,-1,0],[0,-1,2,-1],[0,0,-1,2]]',
      },
      {
        label: 'Пустой массив диагоналей',
        input: 'solve(2, np.array([]))',
        expected: '[[0.0, 0.0], [0.0, 0.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(n: int, bands: np.ndarray) -> np.ndarray:
    b = np.asarray(bands, dtype=np.float64)
    out = np.zeros((n, n), dtype=np.float64)
    if n == 0 or b.size == 0:
        return out
    idx = np.arange(n)
    dist = np.abs(idx[:, None] - idx[None, :])
    mask = dist < b.size
    out[mask] = b[dist[mask]]
    return out`,
  },
  {
    id: 'np100-076',
    num: 76,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Кодирование серий одинаковых значений (RLE)',
    prompt:
      'Напишите функцию `solve(a)` для 1D целочисленного массива `a`, которая сжимает подряд идущие повторы (Run-Length Encoding) без циклов и возвращает кортеж `(values, counts)`: массив значений каждой серии и целочисленный массив с длиной каждой серии. На пустом массиве верните пару пустых 1D-массивов.',
    hint: 'Найдите границы смены значения `change = np.flatnonzero(arr[1:] != arr[:-1]) + 1`, склейте с `0` и `len(arr)` для получения `starts` и `ends`.',
    explanation:
      'Разница сдвинутых срезов `arr[1:] != arr[:-1]` находит все точки переключения за один проход, откуда сразу считаются и значения, и длины блоков.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    vals, cnts = solve(np.array([4, 4, 1, 2, 2, 2, 4]))
    assert isinstance(vals, np.ndarray) and isinstance(cnts, np.ndarray)
    assert cnts.dtype.kind in ('i', 'u')
    assert np.array_equal(vals, [4, 1, 2, 4]), f"vals={vals}"
    assert np.array_equal(cnts, [2, 1, 3, 1]), f"cnts={cnts}"

def _t2():
    vals, cnts = solve(np.array([7, 7, 7]))
    assert np.array_equal(vals, [7]) and np.array_equal(cnts, [3])

def _t3():
    vals, cnts = solve(np.array([], dtype=np.int64))
    assert vals.shape == (0,) and cnts.shape == (0,)

__sp_check("Обычный RLE с повторяющимися значениями", _t1)
__sp_check("Константный массив", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Несколько серий',
        input: 'solve(np.array([4, 4, 1, 2, 2, 2, 4]))',
        expected: '(array([4, 1, 2, 4]), array([2, 1, 3, 1]))',
      },
      {
        label: 'Пустой массив',
        input: 'solve(np.array([], dtype=int))',
        expected: '(array([], dtype=int64), array([], dtype=int64))',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    arr = np.asarray(a)
    if arr.size == 0:
        return arr.copy(), np.empty(0, dtype=np.int64)
    change = np.flatnonzero(arr[1:] != arr[:-1]) + 1
    starts = np.concatenate(([0], change))
    ends = np.concatenate((change, [arr.size]))
    return arr[starts].copy(), (ends - starts).astype(np.int64)`,
  },
  {
    id: 'np100-077',
    num: 77,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Блочно-диагональная матрица без SciPy',
    prompt:
      'Дан список 2D-массивов `blocks` (блоки могут быть прямоугольными, включая формы с нулём строк или столбцов). Напишите функцию `solve(blocks)`, которая собирает из них одну блочно-диагональную матрицу `float64` формы `(sum(h_i), sum(w_i))` с нулями вне диагональных блоков. Для пустого списка верните массив формы `(0, 0)`.',
    hint: 'Посчитайте суммарную высоту и ширину, выделите `out = np.zeros((H, W), dtype=np.float64)` и уложите каждый блок в свой срез `out[r:r+h, c:c+w]`.',
    explanation:
      'Предварительное выделение нулевой матрицы нужного размера и запись блоков по накопленным смещениям работает быстрее последовательной склейки `hstack`/`vstack`.',
    starterCode: `import numpy as np

def solve(blocks: list[np.ndarray]) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    b1 = np.array([[1.0, 2.0]])
    b2 = np.array([[3.0], [4.0]])
    b3 = np.array([[5.0, 6.0], [7.0, 8.0]])
    res = solve([b1, b2, b3])
    exp = np.array([
        [1.0, 2.0, 0.0, 0.0, 0.0],
        [0.0, 0.0, 3.0, 0.0, 0.0],
        [0.0, 0.0, 4.0, 0.0, 0.0],
        [0.0, 0.0, 0.0, 5.0, 6.0],
        [0.0, 0.0, 0.0, 7.0, 8.0],
    ])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, exp), f"Получили {res}"

def _t2():
    res = solve([np.ones((2, 2)), np.empty((0, 3)), np.full((1, 1), 9.0)])
    assert res.shape == (3, 6)
    assert res[2, 5] == 9.0 and np.sum(res) == 13.0

def _t3():
    res = solve([])
    assert res.shape == (0, 0) and res.dtype == np.float64

__sp_check("Прямоугольные блоки разной формы", _t1)
__sp_check("Блок с нулём строк", _t2)
__sp_check("Пустой список блоков", _t3)`,
    sampleCases: [
      {
        label: 'Два прямоугольных блока',
        input: 'solve([np.array([[1, 2]]), np.array([[3], [4]])])',
        expected: '[[1.,2.,0.], [0.,0.,3.], [0.,0.,4.]]',
      },
      {
        label: 'Пустой список',
        input: 'solve([])',
        expected: 'array([], shape=(0, 0), dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(blocks: list[np.ndarray]) -> np.ndarray:
    if not blocks:
        return np.empty((0, 0), dtype=np.float64)
    arrs = [np.asarray(b, dtype=np.float64) for b in blocks]
    total_h = sum(b.shape[0] for b in arrs)
    total_w = sum(b.shape[1] for b in arrs)
    out = np.zeros((total_h, total_w), dtype=np.float64)
    r, c = 0, 0
    for b in arrs:
        h, w = b.shape
        out[r : r + h, c : c + w] = b
        r += h
        c += w
    return out`,
  },
  {
    id: 'np100-078',
    num: 78,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Индексы строгих локальных максимумов',
    prompt:
      'Напишите функцию `solve(a)` для 1D числового массива `a`, которая возвращает отсортированный целочисленный массив с индексами строгих локальных максимумов: тех внутренних элементов `i` (`1 <= i <= len(a) - 2`), где одновременно `a[i] > a[i - 1]` и `a[i] > a[i + 1]`. Краевые элементы `0` и `len(a) - 1` в ответ не включаются.',
    hint: 'Сравните срез середины с левыми и правыми соседями `(arr[1:-1] > arr[:-2]) & (arr[1:-1] > arr[2:])`, возьмите `np.flatnonzero(...)` и прибавьте `1`.',
    explanation:
      'Смещение на `+ 1` восстанавливает индекс в исходном массиве после сдвига среза `arr[1:-1]`, а плато `[1, 3, 3, 1]` отсекается строгим знаком `>`.',
    starterCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([1, 3, 2, 4, 4, 1, 5, 2])
    res = solve(a)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [1, 6]), f"Получили {res}"

def _t2():
    assert solve(np.array([1, 2, 3, 4])).shape == (0,)
    assert solve(np.array([5, 1, 5])).shape == (0,)

def _t3():
    assert solve(np.array([10, 20])).shape == (0,)
    assert solve(np.array([])).shape == (0,)

__sp_check("Пики, плато и крайние элементы", _t1)
__sp_check("Монотонный ряд и яма без внутренних пиков", _t2)
__sp_check("Короткие массивы меньше 3 элементов", _t3)`,
    sampleCases: [
      {
        label: 'Два пика и плоское плато',
        input: 'solve(np.array([1, 3, 2, 4, 4, 1, 5, 2]))',
        expected: 'array([1, 6])',
      },
      {
        label: 'Менее 3 элементов',
        input: 'solve(np.array([10, 20]))',
        expected: 'array([], dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray) -> np.ndarray:
    arr = np.asarray(a)
    if arr.size < 3:
        return np.empty(0, dtype=np.int64)
    mask = (arr[1:-1] > arr[:-2]) & (arr[1:-1] > arr[2:])
    return (np.flatnonzero(mask) + 1).astype(np.int64)`,
  },
  {
    id: 'np100-079',
    num: 79,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Автокорреляционная функция для лагов 0..max_lag',
    prompt:
      'Дан 1D числовой ряд `x` длины `n >= 1` и целое `max_lag` (`0 <= max_lag < n`). Напишите функцию `solve(x, max_lag)`, которая считает выборочную автокорреляцию: центрируйте ряд `z = x - x.mean()`, знаменатель `denom = np.sum(z ** 2)`. Для лага `k = 0..max_lag` верните `np.sum(z[:-k] * z[k:]) / denom` (при `k = 0` это `1.0`). Если ряд константный (`denom == 0`), верните массив нулей `float64` длины `max_lag + 1`.',
    hint: 'Через `np.correlate(z, z, mode="full")` все сдвиги считаются за один проход: нужные лаги `0..max_lag` лежат в срезе `[n - 1 : n + max_lag]`.',
    explanation:
      'Одинаковая нормировка на общую сумму квадратов `denom` (а не только на перекрытие `n - k`) гарантирует положительную полуопределённость автокорреляционной матрицы.',
    starterCode: `import numpy as np

def solve(x: np.ndarray, max_lag: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([1.0, -1.0, 1.0, -1.0])
    res = solve(x, 2)
    assert isinstance(res, np.ndarray) and res.shape == (3,) and res.dtype == np.float64
    assert np.allclose(res, [1.0, -0.75, 0.5]), f"Получили {res}"

def _t2():
    res = solve(np.array([5.0, 5.0, 5.0]), 2)
    assert np.allclose(res, [0.0, 0.0, 0.0]), f"Константный ряд: {res}"

def _t3():
    x = np.array([2.0, 4.0, 6.0])
    assert np.allclose(solve(x, 0), [1.0])

__sp_check("Чередующийся ряд и лаги 0..2", _t1)
__sp_check("Константный ряд без деления на 0", _t2)
__sp_check("Нулевой max_lag", _t3)`,
    sampleCases: [
      {
        label: 'Чередующийся сигнал',
        input: 'solve(np.array([1.0, -1.0, 1.0, -1.0]), 2)',
        expected: 'array([1.0, -0.75, 0.5])',
      },
      {
        label: 'Константный ряд',
        input: 'solve(np.array([5.0, 5.0, 5.0]), 1)',
        expected: 'array([0.0, 0.0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray, max_lag: int) -> np.ndarray:
    arr = np.asarray(x, dtype=np.float64)
    z = arr - arr.mean()
    denom = float(np.sum(z * z))
    if denom == 0.0:
        return np.zeros(max_lag + 1, dtype=np.float64)
    full = np.correlate(z, z, mode='full')
    n = arr.size
    return full[n - 1 : n + max_lag] / denom`,
  },
  {
    id: 'np100-080',
    num: 80,
    chapter: 'np-ch8',
    difficulty: 'olymp',
    title: 'Декартово произведение произвольных 1D-массивов',
    prompt:
      'Дан список `arrays` из `k` одномерных числовых массивов. Напишите функцию `solve(arrays)`, которая строит их декартово произведение в виде 2D-массива формы `(len(a_0) * ... * len(a_{k-1}), k)` в лексикографическом порядке (последний массив меняется быстрее всего). Для пустого списка `[]` верните форму `(0, 0)`, а если хотя бы один массив пуст - форму `(0, k)`.',
    hint: 'Вызовите `grids = np.meshgrid(*arrays, indexing="ij")` и сложите их вдоль последней оси: `np.stack(grids, axis=-1).reshape(-1, len(arrays))`.',
    explanation:
      'Параметр `indexing="ij"` сохраняет порядок осей и лексикографическую сортировку строк (как `itertools.product`), в отличие от дефолтного `"xy"`, который меняет первые две оси местами.',
    starterCode: `import numpy as np

def solve(arrays: list[np.ndarray]) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve([np.array([1, 2]), np.array([10, 20, 30])])
    exp = np.array([[1, 10], [1, 20], [1, 30], [2, 10], [2, 20], [2, 30]])
    assert isinstance(res, np.ndarray) and res.shape == (6, 2)
    assert np.array_equal(res, exp), f"Получили {res}"

def _t2():
    res = solve([np.array([0, 1]), np.array([2]), np.array([3, 4])])
    assert res.shape == (4, 3)
    assert np.array_equal(res, [[0, 2, 3], [0, 2, 4], [1, 2, 3], [1, 2, 4]])

def _t3():
    assert solve([]).shape == (0, 0)
    assert solve([np.array([1, 2]), np.array([], dtype=np.int64)]).shape == (0, 2)

__sp_check("Пара массивов в правильном порядке осей", _t1)
__sp_check("Три массива разной длины", _t2)
__sp_check("Пустой список и пустой массив внутри", _t3)`,
    sampleCases: [
      {
        label: 'Два массива 2 x 3',
        input: 'solve([np.array([1, 2]), np.array([10, 20, 30])])',
        expected: '[[1,10],[1,20],[1,30],[2,10],[2,20],[2,30]]',
      },
      {
        label: 'Один из массивов пустой',
        input: 'solve([np.array([1, 2]), np.array([])])',
        expected: 'array([], shape=(0, 2))',
      },
    ],
    solutionCode: `import numpy as np

def solve(arrays: list[np.ndarray]) -> np.ndarray:
    if not arrays:
        return np.empty((0, 0), dtype=np.float64)
    arrs = [np.asarray(a) for a in arrays]
    grids = np.meshgrid(*arrs, indexing='ij')
    return np.stack(grids, axis=-1).reshape(-1, len(arrs))`,
  },

  // Глава 9 (np-ch9) — Линейная алгебра и einsum
  {
    id: 'np100-081',
    num: 81,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Построчные скалярные произведения через einsum',
    prompt:
      'Даны две 2D-матрицы `A` и `B` одинаковой формы `(N, D)`. Напишите функцию `solve(A, B)`, которая вычисляет скалярное произведение каждой пары соответствующих строк `dot(A[i], B[i])` без построения полной матрицы `N x N`, и возвращает 1D-массив `float64` формы `(N,)`.',
    hint: 'В нотации `np.einsum` повторяющийся индекс суммируется: `"nd,nd->n"`.',
    explanation:
      'Наивный `np.diag(A @ B.T)` тратит O(N²D) операций и памяти, а `einsum("nd,nd->n", A, B)` сразу считает только диагональ за O(ND).',
    starterCode: `import numpy as np

def solve(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    A = np.array([[1.0, 2.0, 3.0], [1.0, -1.0, 0.0]])
    B = np.array([[4.0, 5.0, 6.0], [2.0, 2.0, 9.0]])
    res = solve(A, B)
    assert isinstance(res, np.ndarray) and res.shape == (2,) and res.dtype == np.float64
    assert np.allclose(res, [32.0, 0.0]), f"Получили {res}"

def _t2():
    assert solve(np.empty((0, 3)), np.empty((0, 3))).shape == (0,)
    assert np.allclose(solve(np.empty((2, 0)), np.empty((2, 0))), [0.0, 0.0])

__sp_check("Обычные и ортогональные строки", _t1)
__sp_check("Нулевая размерность N=0 или D=0", _t2)`,
    sampleCases: [
      {
        label: 'Две пары векторов',
        input: 'solve(np.array([[1, 2, 3], [1, -1, 0]]), np.array([[4, 5, 6], [2, 2, 9]]))',
        expected: 'array([32.0, 0.0])',
      },
      {
        label: 'Пустой батч',
        input: 'solve(np.empty((0, 3)), np.empty((0, 3)))',
        expected: 'array([], dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    a = np.asarray(A, dtype=np.float64)
    b = np.asarray(B, dtype=np.float64)
    return np.einsum('nd,nd->n', a, b)`,
  },
  {
    id: 'np100-082',
    num: 82,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Билинейная форма x^T W y по батчу',
    prompt:
      'Даны батч векторов `X` формы `(N, D1)`, матрица весов `W` формы `(D1, D2)` и батч `Y` формы `(N, D2)`. Напишите функцию `solve(X, W, Y)`, которая для каждого `i` вычисляет билинейную форму `X[i]^T W Y[i]` и возвращает 1D-массив `float64` формы `(N,)`.',
    hint: 'Запишите индексы всех трёх сомножителей в одном вызове: `np.einsum("ni,ij,nj->n", X, W, Y)` (для ускорения больших матриц можно передать `optimize=True`).',
    explanation:
      'Один вызов `einsum` с тремя аргументами выражает батчевый attention-скоринг `q^T W k` или оценку сходства в метрическом обучении.',
    starterCode: `import numpy as np

def solve(X: np.ndarray, W: np.ndarray, Y: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    X = np.array([[1.0, 2.0], [-1.0, 3.0]])
    W = np.array([[2.0, 0.0, 1.0], [0.0, -1.0, 4.0]])
    Y = np.array([[1.0, 1.0, 1.0], [2.0, 0.0, -1.0]])
    res = solve(X, W, Y)
    exp = np.array([
        X[0] @ W @ Y[0],
        X[1] @ W @ Y[1],
    ])
    assert isinstance(res, np.ndarray) and res.shape == (2,) and res.dtype == np.float64
    assert np.allclose(res, exp), f"Получили {res}"

def _t2():
    res = solve(np.empty((0, 2)), np.eye(2, 3), np.empty((0, 3)))
    assert res.shape == (0,)

__sp_check("Несимметричная прямоугольная матрица W", _t1)
__sp_check("Пустой батч", _t2)`,
    sampleCases: [
      {
        label: 'Прямоугольная матрица W',
        input: 'solve(np.array([[1., 2.]]), np.array([[2., 0., 1.], [0., -1., 4.]]), np.array([[1., 1., 1.]]))',
        expected: 'array([9.0])',
      },
      {
        label: 'Пустой батч',
        input: 'solve(np.empty((0, 2)), np.eye(2, 3), np.empty((0, 3)))',
        expected: 'array([], dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(X: np.ndarray, W: np.ndarray, Y: np.ndarray) -> np.ndarray:
    x = np.asarray(X, dtype=np.float64)
    w = np.asarray(W, dtype=np.float64)
    y = np.asarray(Y, dtype=np.float64)
    return np.einsum('ni,ij,nj->n', x, w, y, optimize=True)`,
  },
  {
    id: 'np100-083',
    num: 83,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'След произведения батча матриц без перемножения',
    prompt:
      'Даны два батча матриц: `A` формы `(N, P, Q)` и `B` формы `(N, Q, P)`. Напишите функцию `solve(A, B)`, которая для каждого `n` находит след произведения `trace(A[n] @ B[n])` за `O(N * P * Q)` без явного вычисления матричных произведений `P x P`. Верните 1D-массив `float64` формы `(N,)`.',
    hint: 'След `tr(U V)` равен сумме произведений `U[i, j] * V[j, i]`, то есть `np.einsum("nij,nji->n", A, B)`.',
    explanation:
      'Чтобы найти след произведения, достаточно перемножить `A[n]` с транспонированным `B[n]` поэлементно и сложить, не строя квадратные матрицы `P x P`.',
    starterCode: `import numpy as np

def solve(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    A = np.array([
        [[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]],
        [[1.0, 0.0, -1.0], [0.0, 2.0, 1.0]],
    ])
    B = np.array([
        [[1.0, 0.0], [0.0, 1.0], [2.0, -1.0]],
        [[3.0, 1.0], [0.0, 0.5], [1.0, 0.0]],
    ])
    res = solve(A, B)
    exp = np.array([np.trace(A[0] @ B[0]), np.trace(A[1] @ B[1])])
    assert isinstance(res, np.ndarray) and res.shape == (2,) and res.dtype == np.float64
    assert np.allclose(res, exp), f"Получили {res}, ожидалось {exp}"

def _t2():
    res = solve(np.empty((0, 3, 2)), np.empty((0, 2, 3)))
    assert res.shape == (0,)

__sp_check("Батч неквадратных матриц 2x3 и 3x2", _t1)
__sp_check("Пустой батч", _t2)`,
    sampleCases: [
      {
        label: 'Прямоугольные матрицы 2x3 и 3x2',
        input: 'solve(np.ones((1, 2, 3)), np.ones((1, 3, 2)))',
        expected: 'array([6.0])',
      },
      {
        label: 'Пустой батч',
        input: 'solve(np.empty((0, 2, 3)), np.empty((0, 3, 2)))',
        expected: 'array([], dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    a = np.asarray(A, dtype=np.float64)
    b = np.asarray(B, dtype=np.float64)
    return np.einsum('nij,nji->n', a, b)`,
  },
  {
    id: 'np100-084',
    num: 84,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Низкоранговое приближение матрицы через SVD',
    prompt:
      'Дана 2D-матрица `A` формы `(M, N)` и целое `k >= 0`. Напишите функцию `solve(A, k)`, возвращающую лучшее приближение матрицы `A` ранга не выше `k` (по норме Фробениуса) через усечённое сингулярное разложение `np.linalg.svd(A, full_matrices=False)`. При `k == 0` верните матрицу из нулей `float64`.',
    hint: 'Оставьте первые `r = min(k, len(s))` компонент и соберите приближение как `(U[:, :r] * s[:r]) @ Vt[:r, :]`.',
    explanation:
      'Умножение столбцов `U[:, :r]` на вектор сингулярных чисел `s[:r]` через broadcasting заменяет создание диагональной матрицы `np.diag(s[:r])`.',
    starterCode: `import numpy as np

def solve(A: np.ndarray, k: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    # Матрица точного ранга 1 плюс малое возмущение
    u = np.array([[1.0], [2.0], [3.0]])
    v = np.array([[1.0, -1.0, 2.0, 0.5]])
    rank1 = u @ v
    noisy = rank1 + np.array([[0.01, -0.01, 0.0, 0.0], [0.0, 0.0, 0.01, 0.0], [-0.01, 0.0, 0.0, 0.01]])
    res = solve(noisy, 1)
    assert isinstance(res, np.ndarray) and res.shape == (3, 4)
    assert np.linalg.matrix_rank(res) <= 1
    assert np.linalg.norm(noisy - res, 'fro') < 0.03
    assert np.allclose(solve(rank1, 1), rank1)

def _t2():
    A = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])
    assert np.allclose(solve(A, 0), np.zeros((3, 2)))
    assert np.allclose(solve(A, 10), A)

__sp_check("Приближение ранга 1", _t1)
__sp_check("k=0 и k больше ранга матрицы", _t2)`,
    sampleCases: [
      {
        label: 'Точная матрица ранга 1',
        input: 'solve(np.array([[1., 2.], [2., 4.]]), 1)',
        expected: '[[1.0, 2.0], [2.0, 4.0]]',
      },
      {
        label: 'Нулевой ранг',
        input: 'solve(np.array([[1., 2.], [3., 4.]]), 0)',
        expected: '[[0.0, 0.0], [0.0, 0.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(A: np.ndarray, k: int) -> np.ndarray:
    arr = np.asarray(A, dtype=np.float64)
    if k <= 0:
        return np.zeros(arr.shape, dtype=np.float64)
    u, s, vt = np.linalg.svd(arr, full_matrices=False)
    r = min(k, s.size)
    return (u[:, :r] * s[:r]) @ vt[:r, :]`,
  },
  {
    id: 'np100-085',
    num: 85,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Гребневая регрессия через линейную систему',
    prompt:
      'Даны матрица признаков `A` формы `(N, D)`, вектор ответов `b` формы `(N,)` и коэффициент регуляризации `lam >= 0.0`. Напишите функцию `solve(A, b, lam)`, которая решает нормальное уравнение `(A^T A + lam * I) x = A^T b` через `np.linalg.solve` и возвращает вектор `x` формы `(D,)` типа `float64`.',
    hint: 'Сформируйте левую часть `A.T @ A + lam * np.eye(D)` и правую часть `A.T @ b`, после чего передайте их в `np.linalg.solve`.',
    explanation:
      'Добавка `lam * I` на диагональ делает матрицу строго положительно определённой даже при `N < D` или коллинеарных столбцах, и решение системы работает быстрее и точнее явного обращения `inv(...)`.',
    starterCode: `import numpy as np

def solve(A: np.ndarray, b: np.ndarray, lam: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    # Недоопределённая система (N=2 < D=3) с регуляризацией
    A = np.array([[1.0, 0.0, 0.0], [0.0, 2.0, 2.0]])
    b = np.array([2.0, 4.0])
    res = solve(A, b, 1.0)
    assert isinstance(res, np.ndarray) and res.shape == (3,)
    # Для диагонального/блочного случая можно проверить точное уравнение:
    assert np.allclose((A.T @ A + np.eye(3)) @ res, A.T @ b), f"Невязка велика: {res}"

def _t2():
    A = np.array([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]])
    true_x = np.array([3.0, -2.0])
    b = A @ true_x
    assert np.allclose(solve(A, b, 0.0), true_x)

__sp_check("Недоопределённая система с lam > 0", _t1)
__sp_check("Точный МНК при lam = 0", _t2)`,
    sampleCases: [
      {
        label: 'Недоопределённая система с lam=1',
        input: 'solve(np.array([[1., 0., 0.], [0., 2., 2.]]), np.array([2., 4.]), 1.0)',
        expected: 'array([1.0, 0.88888889, 0.88888889])',
      },
      {
        label: 'Обычный МНК без штрафа',
        input: 'solve(np.array([[1., 0.], [0., 1.], [1., 1.]]), np.array([3., -2., 1.]), 0.0)',
        expected: 'array([3.0, -2.0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(A: np.ndarray, b: np.ndarray, lam: float) -> np.ndarray:
    mat = np.asarray(A, dtype=np.float64)
    vec = np.asarray(b, dtype=np.float64)
    d = mat.shape[1]
    lhs = mat.T @ mat + lam * np.eye(d, dtype=np.float64)
    rhs = mat.T @ vec
    return np.linalg.solve(lhs, rhs)`,
  },
  {
    id: 'np100-086',
    num: 86,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Собственные значения и векторы в порядке убывания',
    prompt:
      'Дана вещественная симметричная матрица `A` формы `(D, D)` (`D >= 1`). Напишите функцию `solve(A)`, которая находит её собственные значения и единичные собственные векторы, отсортированные по убыванию собственных значений, и возвращает кортеж `(eigvals, eigvecs)`, где `eigvals` имеет форму `(D,)`, а столбцы `eigvecs` формы `(D, D)` ортонормированы.',
    hint: 'Для симметричных матриц берите `vals, vecs = np.linalg.eigh(A)`: она гарантирует вещественные значения и ортогональные столбцы, но возвращает их по возрастанию, так что разверните порядок срезами `[::-1]` и `[:, ::-1]`.',
    explanation:
      '`eigh` работает быстрее и точнее общего `eig`, а ещё не роняет вычисления в комплексные числа из-за ошибок округления.',
    starterCode: `import numpy as np

def solve(A: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    A = np.array([[2.0, 1.0, 0.0], [1.0, 2.0, 0.0], [0.0, 0.0, 5.0]])
    vals, vecs = solve(A)
    assert isinstance(vals, np.ndarray) and isinstance(vecs, np.ndarray)
    assert vals.shape == (3,) and vecs.shape == (3, 3)
    assert np.allclose(vals, [5.0, 3.0, 1.0]), f"Собственные значения неверны: {vals}"
    assert np.allclose(vecs.T @ vecs, np.eye(3)), "Столбцы должны быть ортонормированы"
    assert np.allclose(A @ vecs, vecs * vals), "Нарушено равенство A @ v = lambda * v"

def _t2():
    A = np.array([[4.0]])
    vals, vecs = solve(A)
    assert np.allclose(vals, [4.0]) and np.allclose(np.abs(vecs), [[1.0]])

__sp_check("Сортировка спектра и ортонормированный базис", _t1)
__sp_check("Матрица 1x1", _t2)`,
    sampleCases: [
      {
        label: 'Симметричная матрица 3x3',
        input: 'solve(np.array([[2.,1.,0.],[1.,2.,0.],[0.,0.,5.]]))',
        expected: '(array([5., 3., 1.]), ортонормированные столбцы)',
      },
      {
        label: 'Матрица 1x1',
        input: 'solve(np.array([[4.0]]))',
        expected: '(array([4.0]), array([[1.0]]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(A: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    mat = np.asarray(A, dtype=np.float64)
    vals, vecs = np.linalg.eigh(mat)
    return vals[::-1].copy(), vecs[:, ::-1].copy()`,
  },
  {
    id: 'np100-087',
    num: 87,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Ортогональная проекция на подпространство через QR',
    prompt:
      'Дана матрица `B` формы `(D, K)` с линейно независимыми столбцами (`0 <= K <= D`), задающими подпространство, и вектор `v` формы `(D,)`. Напишите функцию `solve(B, v)`, которая вычисляет ортогональную проекцию `v` на линейную оболочку столбцов `B` с помощью QR-разложения и возвращает вектор `float64` формы `(D,)`. При `K == 0` верните вектор нулей.',
    hint: 'Разложите матрицу `Q, _ = np.linalg.qr(B)`: ортонормированный базис в столбцах `Q` даёт проекцию формулой `Q @ (Q.T @ v)`.',
    explanation:
      'QR-разложение устойчивее к плохой обусловленности, чем явная формула `B @ inv(B.T @ B) @ B.T @ v`, потому что не возводит число обусловленности в квадрат.',
    starterCode: `import numpy as np

def solve(B: np.ndarray, v: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    B = np.array([[1.0, 1.0], [0.0, 1.0], [0.0, 0.0]])
    v = np.array([3.0, 4.0, 5.0])
    res = solve(B, v)
    assert isinstance(res, np.ndarray) and res.shape == (3,)
    # Подпространство — плоскость xy (z=0)
    assert np.allclose(res, [3.0, 4.0, 0.0]), f"Получили {res}"
    # Разность v - res ортогональна столбцам B
    assert np.allclose(B.T @ (v - res), 0.0)

def _t2():
    B = np.empty((4, 0), dtype=np.float64)
    v = np.array([1.0, 2.0, 3.0, 4.0])
    assert np.allclose(solve(B, v), np.zeros(4))

__sp_check("Проекция на плоскость, заданную неортогональным базисом", _t1)
__sp_check("Нульмерное подпространство K=0", _t2)`,
    sampleCases: [
      {
        label: 'Проекция на плоскость xy',
        input: 'solve(np.array([[1.,1.],[0.,1.],[0.,0.]]), np.array([3., 4., 5.]))',
        expected: 'array([3.0, 4.0, 0.0])',
      },
      {
        label: 'Пустой базис K=0',
        input: 'solve(np.empty((3, 0)), np.array([1., 2., 3.]))',
        expected: 'array([0.0, 0.0, 0.0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(B: np.ndarray, v: np.ndarray) -> np.ndarray:
    basis = np.asarray(B, dtype=np.float64)
    vec = np.asarray(v, dtype=np.float64)
    if basis.shape[1] == 0:
        return np.zeros(basis.shape[0], dtype=np.float64)
    q, _ = np.linalg.qr(basis)
    return q @ (q.T @ vec)`,
  },
  {
    id: 'np100-088',
    num: 88,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Матрица попарного косинусного сходства',
    prompt:
      'Даны две 2D-матрицы векторов-строк: `A` формы `(N, D)` и `B` формы `(M, D)`. Напишите функцию `solve(A, B)`, которая вычисляет матрицу косинусного сходства `S` формы `(N, M)` типа `float64`. Если строка в `A` или `B` имеет нулевую норму, все её сходства должны быть равны `0.0` без `NaN` и делений на ноль.',
    hint: 'Посчитайте нормы `na = np.linalg.norm(A, axis=1, keepdims=True)` и аккуратно нормируйте через `np.divide(A, na, out=np.zeros_like(A), where=na > 0)`, затем перемножьте `A_norm @ B_norm.T`.',
    explanation:
      'Безопасная нормировка строк с условием `where=na > 0` сводит вычисление всей матрицы сходства к одному быстрому матричному умножению.',
    starterCode: `import numpy as np

def solve(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    A = np.array([[1.0, 0.0], [1.0, 1.0], [0.0, 0.0]])
    B = np.array([[2.0, 0.0], [0.0, -3.0], [0.0, 0.0]])
    res = solve(A, B)
    s2 = 1.0 / np.sqrt(2.0)
    exp = np.array([
        [1.0, 0.0, 0.0],
        [s2, -s2, 0.0],
        [0.0, 0.0, 0.0],
    ])
    assert isinstance(res, np.ndarray) and res.shape == (3, 3)
    assert np.isfinite(res).all() and np.allclose(res, exp), f"Получили {res}"

def _t2():
    res = solve(np.empty((0, 4)), np.ones((2, 4)))
    assert res.shape == (0, 2)

__sp_check("Коллинеарные, ортогональные и нулевые векторы", _t1)
__sp_check("Пустой батч A", _t2)`,
    sampleCases: [
      {
        label: 'Нулевой вектор без NaN',
        input: 'solve(np.array([[1., 0.], [0., 0.]]), np.array([[2., 0.], [0., 1.]]))',
        expected: '[[1.0, 0.0], [0.0, 0.0]]',
      },
      {
        label: 'Противоположные векторы',
        input: 'solve(np.array([[1., 1.]]), np.array([[-2., -2.]]))',
        expected: '[[-1.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    a = np.asarray(A, dtype=np.float64)
    b = np.asarray(B, dtype=np.float64)
    na = np.linalg.norm(a, axis=1, keepdims=True)
    nb = np.linalg.norm(b, axis=1, keepdims=True)
    a_norm = np.divide(a, na, out=np.zeros_like(a), where=na > 0.0)
    b_norm = np.divide(b, nb, out=np.zeros_like(b), where=nb > 0.0)
    return a_norm @ b_norm.T`,
  },
  {
    id: 'np100-089',
    num: 89,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Проверка ортогональности матрицы по норме Фробениуса',
    prompt:
      'Дана квадратная матрица `Q` формы `(N, N)` (`N >= 1`) и допуск `tol`. Напишите функцию `solve(Q, tol=1e-6)`, которая считает норму Фробениуса невязки `err = ||Q^T Q - I_N||_F` и возвращает кортеж `(float(err), bool(err <= tol))`.',
    hint: 'Используйте `np.linalg.norm(Q.T @ Q - np.eye(n), ord="fro")`.',
    explanation:
      'Проверка `||Q^T Q - I||_F <= tol` в одну строчку ловит потерю ортогональности матриц поворота, QR-базисов и ортогональных слоёв.',
    starterCode: `import numpy as np

def solve(Q: np.ndarray, tol: float = 1e-6) -> tuple[float, bool]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    th = 0.7
    R = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])
    err, ok = solve(R)
    assert type(err) is float and type(ok) is bool
    assert err < 1e-12 and ok is True

def _t2():
    M = np.array([[1.0, 0.01], [0.0, 1.0]])
    err, ok = solve(M, tol=1e-4)
    assert np.isclose(err, np.linalg.norm(M.T @ M - np.eye(2), 'fro'))
    assert ok is False
    _, ok_loose = solve(M, tol=0.1)
    assert ok_loose is True

__sp_check("Матрица поворота", _t1)
__sp_check("Порог tol на возмущённой матрице", _t2)`,
    sampleCases: [
      {
        label: 'Отражение / перестановка',
        input: 'solve(np.array([[0., 1.], [-1., 0.]]))',
        expected: '(0.0, True)',
      },
      {
        label: 'Неортогональная матрица',
        input: 'solve(np.array([[2., 0.], [0., 1.]]))',
        expected: '(3.0, False)',
      },
    ],
    solutionCode: `import numpy as np

def solve(Q: np.ndarray, tol: float = 1e-6) -> tuple[float, bool]:
    mat = np.asarray(Q, dtype=np.float64)
    n = mat.shape[0]
    err = float(np.linalg.norm(mat.T @ mat - np.eye(n, dtype=np.float64), ord='fro'))
    return err, bool(err <= tol)`,
  },
  {
    id: 'np100-090',
    num: 90,
    chapter: 'np-ch9',
    difficulty: 'olymp',
    title: 'Расстояние Махаланобиса через разложение Холецкого',
    prompt:
      'Даны батч точек `X` формы `(N, D)`, вектор среднего `mu` формы `(D,)` и симметричная положительно определённая матрица ковариаций `cov` формы `(D, D)`. Напишите функцию `solve(X, mu, cov)`, которая считает расстояние Махаланобиса `sqrt((x - mu)^T cov^{-1} (x - mu))` для каждой строки `X` без явного вычисления обратной матрицы `inv(cov)`. Верните 1D-массив `float64` формы `(N,)`.',
    hint: 'Разложите ковариацию по Холецкому `L = np.linalg.cholesky(cov)` (`cov = L @ L.T`), решите треугольную систему `y = np.linalg.solve(L, (X - mu).T)` и возьмите норму `np.linalg.norm(y, axis=0)`.',
    explanation:
      'Подстановка `cov = L L^T` превращает квадратичную форму с обратной матрицей в обычную евклидову норму вектора `L^{-1}(x - mu)`, что точнее и быстрее `inv(cov)`.',
    starterCode: `import numpy as np

def solve(X: np.ndarray, mu: np.ndarray, cov: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    X = np.array([[2.0, 0.0], [0.0, 4.0], [0.0, 0.0]])
    mu = np.array([0.0, 0.0])
    cov = np.diag([4.0, 16.0])
    res = solve(X, mu, cov)
    assert isinstance(res, np.ndarray) and res.shape == (3,)
    assert np.allclose(res, [1.0, 1.0, 0.0]), f"Получили {res}"

def _t2():
    cov = np.array([[2.0, 1.0], [1.0, 2.0]])
    mu = np.array([1.0, -1.0])
    X = np.array([[3.0, 1.0], [1.0, -1.0], [0.0, 2.0]])
    res = solve(X, mu, cov)
    diff = X - mu
    exp = np.sqrt(np.einsum('ni,ij,nj->n', diff, np.linalg.inv(cov), diff))
    assert np.allclose(res, exp), f"Получили {res}, ожидалось {exp}"

def _t3():
    res = solve(np.empty((0, 2)), np.zeros(2), np.eye(2))
    assert res.shape == (0,)

__sp_check("Диагональная ковариация и нулевое расстояние", _t1)
__sp_check("Коррелированная SPD-матрица", _t2)
__sp_check("Пустой батч точек", _t3)`,
    sampleCases: [
      {
        label: 'Масштабированные оси',
        input: 'solve(np.array([[2., 0.], [0., 4.]]), np.zeros(2), np.diag([4., 16.]))',
        expected: 'array([1.0, 1.0])',
      },
      {
        label: 'Точка в центре',
        input: 'solve(np.array([[1., -1.]]), np.array([1., -1.]), np.eye(2))',
        expected: 'array([0.0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(X: np.ndarray, mu: np.ndarray, cov: np.ndarray) -> np.ndarray:
    pts = np.asarray(X, dtype=np.float64)
    if pts.shape[0] == 0:
        return np.empty(0, dtype=np.float64)
    m = np.asarray(mu, dtype=np.float64)
    c = np.asarray(cov, dtype=np.float64)
    L = np.linalg.cholesky(c)
    y = np.linalg.solve(L, (pts - m).T)
    return np.linalg.norm(y, axis=0)`,
  },

  // Глава 10 (np-ch10) — ML- и олимпиадные паттерны на NumPy
  {
    id: 'np100-091',
    num: 91,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Численно устойчивый softmax по строкам',
    prompt:
      'Дана 2D-матрица логитов `logits` формы `(N, C)` (`C >= 1`). Напишите функцию `solve(logits)`, которая считает softmax для каждой строки так, чтобы большие значения вроде `1000.0` или `-1000.0` не вызывали overflow и `NaN`. При `N == 0` верните массив `float64` формы `(0, C)`.',
    hint: 'Вычтите из каждой строки её максимум `x.max(axis=1, keepdims=True)` перед вызовом `np.exp`.',
    explanation:
      'Сдвиг на максимум делает самую большую экспоненту равной `exp(0) = 1.0`, поэтому сумма знаменателя всегда конечна и >= 1.',
    starterCode: `import numpy as np

def solve(logits: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([[0.0, 0.0, 0.0], [1.0, 2.0, 3.0]])
    res = solve(x)
    assert isinstance(res, np.ndarray) and res.shape == (2, 3)
    assert np.allclose(res[0], [1 / 3, 1 / 3, 1 / 3])
    e = np.exp([1.0, 2.0, 3.0])
    assert np.allclose(res[1], e / e.sum())

def _t2():
    big = np.array([[1000.0, 1001.0, 999.0], [-1000.0, -999.0, -1001.0]])
    res = solve(big)
    assert np.isfinite(res).all(), f"Overflow: {res}"
    assert np.allclose(res.sum(axis=1), [1.0, 1.0])
    assert np.allclose(res[0], res[1])

def _t3():
    assert solve(np.empty((0, 4))).shape == (0, 4)

__sp_check("Обычные логиты", _t1)
__sp_check("Экстремальные логиты ±1000 без NaN", _t2)
__sp_check("Пустой батч", _t3)`,
    sampleCases: [
      {
        label: 'Большие логиты',
        input: 'solve(np.array([[1000.0, 1001.0, 999.0]]))',
        expected: '[[0.24472847, 0.66524096, 0.09003057]]',
      },
      {
        label: 'Равные логиты',
        input: 'solve(np.array([[5.0, 5.0]]))',
        expected: '[[0.5, 0.5]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(logits: np.ndarray) -> np.ndarray:
    x = np.asarray(logits, dtype=np.float64)
    if x.shape[0] == 0:
        return x.copy()
    shifted = x - x.max(axis=1, keepdims=True)
    exps = np.exp(shifted)
    return exps / exps.sum(axis=1, keepdims=True)`,
  },
  {
    id: 'np100-092',
    num: 92,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Устойчивый logsumexp вдоль оси',
    prompt:
      'Напишите функцию `solve(x, axis=-1)`, которая численно устойчиво вычисляет `log(sum(exp(x)))` вдоль оси `axis` для непустого по этой оси массива `x` (`float64`). При `x.shape == (0, C)` и `axis=-1` верните пустой массив формы `(0,)`.',
    hint: 'Возьмите максимум `m = np.max(arr, axis=axis, keepdims=True)` и верните `np.squeeze(m, axis=axis) + np.log(np.sum(np.exp(arr - m), axis=axis))`.',
    explanation:
      '`logsumexp` нужен в логарифмическом пространстве вероятностей (CRF, HMM, логарифм функции правдоподобия), где прямое `exp` мигом уходит в ноль или бесконечность.',
    starterCode: `import numpy as np

def solve(x: np.ndarray, axis: int = -1) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([[1000.0, 1000.0], [-1000.0, -1000.0]])
    res = solve(x, axis=1)
    assert isinstance(res, np.ndarray) and res.shape == (2,)
    assert np.allclose(res, [1000.0 + np.log(2.0), -1000.0 + np.log(2.0)]), f"Получили {res}"

def _t2():
    x = np.array([[0.0, 1.0], [2.0, 3.0]])
    res0 = solve(x, axis=0)
    assert res0.shape == (2,) and np.allclose(res0, np.log(np.exp(x).sum(axis=0)))
    res1d = solve(np.array([500.0, 500.0]))
    assert np.allclose(res1d, 500.0 + np.log(2.0))

def _t3():
    res = solve(np.empty((0, 3)), axis=-1)
    assert res.shape == (0,)

__sp_check("Огромные положительные и отрицательные числа", _t1)
__sp_check("Произвольная ось и 1D-вход", _t2)
__sp_check("Пустой батч (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'Огромные логиты',
        input: 'solve(np.array([[1000.0, 1000.0]]), axis=1)',
        expected: 'array([1000.69314718])',
      },
      {
        label: '1D массив',
        input: 'solve(np.array([0.0, 0.0]))',
        expected: '0.69314718...',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray, axis: int = -1) -> np.ndarray:
    arr = np.asarray(x, dtype=np.float64)
    if arr.shape[axis] == 0:
        raise ValueError("Cannot compute logsumexp over empty axis")
    if arr.size == 0:
        out_shape = tuple(s for i, s in enumerate(arr.shape) if i != (axis % arr.ndim))
        return np.empty(out_shape, dtype=np.float64)
    m = np.max(arr, axis=axis, keepdims=True)
    return np.squeeze(m, axis=axis) + np.log(np.sum(np.exp(arr - m), axis=axis))`,
  },
  {
    id: 'np100-093',
    num: 93,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Кросс-энтропия с защитой от log(0)',
    prompt:
      'Дана матрица предсказанных вероятностей `probs` формы `(N, C)` (`N >= 1`) и массив целых истинных классов `targets` формы `(N,)` (`0 <= targets[i] < C`). Напишите функцию `solve(probs, targets, eps=1e-12)`, которая обрезает вероятности в `[eps, 1.0 - eps]` через `np.clip` и возвращает среднюю отрицательную логарифмическую ошибку `-mean(log(p_true))` как `float`.',
    hint: 'Выберите вероятность истинного класса в каждой строке индексацией `clipped[np.arange(n), targets]`, возьмите `-np.log(...)` и усредните.',
    explanation:
      'Без `np.clip` единичная уверенная ошибка с вероятностью `0.0` даёт `-log(0) = inf`, и весь градиент или метрика превращаются в мусор.',
    starterCode: `import numpy as np

def solve(probs: np.ndarray, targets: np.ndarray, eps: float = 1e-12) -> float:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    p = np.array([[0.8, 0.2], [0.1, 0.9]])
    y = np.array([0, 1])
    res = solve(p, y)
    exp = float(-0.5 * (np.log(0.8) + np.log(0.9)))
    assert type(res) is float and np.isclose(res, exp), f"Получили {res}"

def _t2():
    p = np.array([[0.0, 1.0], [1.0, 0.0]])
    y = np.array([0, 0])
    res = solve(p, y, eps=1e-6)
    exp = float(-0.5 * (np.log(1e-6) + np.log(1.0 - 1e-6)))
    assert np.isfinite(res) and np.isclose(res, exp), f"Клиппинг не сработал: {res}"

__sp_check("Обычные вероятности", _t1)
__sp_check("Граничные вероятности 0.0 и 1.0", _t2)`,
    sampleCases: [
      {
        label: 'Хорошие предсказания',
        input: 'solve(np.array([[0.8, 0.2], [0.1, 0.9]]), np.array([0, 1]))',
        expected: '0.16425203...',
      },
      {
        label: 'Уверенный промах с вероятностью 0',
        input: 'solve(np.array([[0.0, 1.0]]), np.array([0]), eps=1e-6)',
        expected: '13.81551055...',
      },
    ],
    solutionCode: `import numpy as np

def solve(probs: np.ndarray, targets: np.ndarray, eps: float = 1e-12) -> float:
    p = np.clip(np.asarray(probs, dtype=np.float64), eps, 1.0 - eps)
    t = np.asarray(targets, dtype=np.int64)
    chosen = p[np.arange(t.size), t]
    return float(-np.mean(np.log(chosen)))`,
  },
  {
    id: 'np100-094',
    num: 94,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'One-hot кодирование тензора меток любой размерности',
    prompt:
      'Дан целочисленный массив меток `labels` произвольной формы (например, 1D батч `(N,)` или 2D маска сегментации `(H, W)`) со значениями от `0` до `num_classes - 1`. Напишите функцию `solve(labels, num_classes)`, возвращающую one-hot массив `float64` формы `labels.shape + (num_classes,)`.',
    hint: 'Индексация единичной матрицы `np.eye(num_classes, dtype=np.float64)[labels]` сразу добавляет новую ось классов в конец для любой размерности `labels`.',
    explanation:
      'Этот трюк работает не только для табличного ML, но и для 2D-масок в семантической сегментации, добавляя каналы классов одной индексацией.',
    starterCode: `import numpy as np

def solve(labels: np.ndarray, num_classes: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([2, 0, 1]), 3)
    exp = np.array([[0., 0., 1.], [1., 0., 0.], [0., 1., 0.]])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert res.shape == (3, 3) and np.allclose(res, exp)

def _t2():
    mask = np.array([[0, 2], [1, 0]])
    res = solve(mask, 4)
    assert res.shape == (2, 2, 4)
    assert np.allclose(res[0, 1], [0., 0., 1., 0.])
    assert np.allclose(res[1, 0], [0., 1., 0., 0.])

def _t3():
    res = solve(np.array([], dtype=np.int64), 3)
    assert res.shape == (0, 3)

__sp_check("1D вектор меток", _t1)
__sp_check("2D маска сегментации", _t2)
__sp_check("Пустой массив меток", _t3)`,
    sampleCases: [
      {
        label: '1D метки',
        input: 'solve(np.array([2, 0, 1]), 3)',
        expected: '[[0.,0.,1.], [1.,0.,0.], [0.,1.,0.]]',
      },
      {
        label: '2D маска 2x2 на 3 класса',
        input: 'solve(np.array([[0, 2], [1, 0]]), 3)',
        expected: 'массив формы (2, 2, 3)',
      },
    ],
    solutionCode: `import numpy as np

def solve(labels: np.ndarray, num_classes: int) -> np.ndarray:
    idx = np.asarray(labels, dtype=np.int64)
    return np.eye(num_classes, dtype=np.float64)[idx]`,
  },
  {
    id: 'np100-095',
    num: 95,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Классификатор k-NN без sklearn',
    prompt:
      'Даны обучающая выборка `X_train` формы `(N, D)`, целые неотрицательные метки `y_train` формы `(N,)`, тестовая выборка `X_test` формы `(M, D)` и число соседей `k` (`1 <= k <= N`). Напишите функцию `solve(X_train, y_train, X_test, k)`, которая для каждой строки `X_test` находит `k` ближайших по евклидову расстоянию соседей из `X_train` и возвращает целочисленный массив предсказанных классов формы `(M,)`. При равенстве голосов среди `k` соседей выбирайте класс с меньшей меткой.',
    hint: 'Матрицу расстояний `(M, N)` посчитайте через broadcasting `X_test[:, None, :] - X_train[None, :, :]`, отберите `k` индексов через `np.argsort(..., axis=1, kind="stable")[:, :k]` и проголосуйте через `np.bincount(row).argmax()`.',
    explanation:
      '`np.bincount(row).argmax()` при равном числе голосов возвращает самый маленький индекс класса, что сразу даёт детерминированный тай-брейк.',
    starterCode: `import numpy as np

def solve(X_train: np.ndarray, y_train: np.ndarray, X_test: np.ndarray, k: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    X_tr = np.array([[0.0, 0.0], [0.1, 0.0], [10.0, 10.0], [10.2, 10.0]])
    y_tr = np.array([1, 1, 0, 0])
    X_te = np.array([[0.05, 0.1], [9.9, 10.1]])
    res = solve(X_tr, y_tr, X_te, k=3)
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert np.array_equal(res, [1, 0]), f"Получили {res}"

def _t2():
    # При k=2 по одному соседу из классов 2 и 0 -> побеждает меньшая метка 0
    X_tr = np.array([[0.0], [2.0], [10.0]])
    y_tr = np.array([2, 0, 5])
    X_te = np.array([[1.0]])
    assert np.array_equal(solve(X_tr, y_tr, X_te, k=2), [0])
    assert np.array_equal(solve(X_tr, y_tr, np.array([[9.0]]), k=1), [5])

def _t3():
    res = solve(np.array([[1.0, 2.0]]), np.array([0]), np.empty((0, 2)), k=1)
    assert res.shape == (0,) and res.dtype.kind in ('i', 'u')

__sp_check("Обычная классификация 3-NN", _t1)
__sp_check("Тай-брейк голосов и k=1", _t2)
__sp_check("Пустой X_test", _t3)`,
    sampleCases: [
      {
        label: 'Два кластера, k=3',
        input: 'solve([[0,0],[0.1,0],[10,10],[10.2,10]], [1,1,0,0], [[0.05,0.1],[9.9,10.1]], 3)',
        expected: 'array([1, 0])',
      },
      {
        label: 'Равенство голосов (выбор меньшей метки)',
        input: 'solve([[0],[2]], [2,0], [[1]], 2)',
        expected: 'array([0])',
      },
    ],
    solutionCode: `import numpy as np

def solve(X_train: np.ndarray, y_train: np.ndarray, X_test: np.ndarray, k: int) -> np.ndarray:
    x_tr = np.asarray(X_train, dtype=np.float64)
    y_tr = np.asarray(y_train, dtype=np.intp)
    x_te = np.asarray(X_test, dtype=np.float64)
    if x_te.shape[0] == 0:
        return np.empty(0, dtype=np.intp)
    dists = np.linalg.norm(x_te[:, None, :] - x_tr[None, :, :], axis=2)
    nn_idx = np.argsort(dists, axis=1, kind='stable')[:, :k]
    nn_labels = y_tr[nn_idx]
    return np.array([np.bincount(row).argmax() for row in nn_labels], dtype=np.intp)`,
  },
  {
    id: 'np100-096',
    num: 96,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Один шаг K-Means без деления на ноль',
    prompt:
      'Даны точки `X` формы `(N, D)` (`N >= 1`) и текущие центроиды `centroids` формы `(K, D)` (`K >= 1`). Напишите функцию `solve(X, centroids)`, выполняющую одну итерацию алгоритма Ллойда: соотнесите каждую точку с ближайшим по евклидову расстоянию центроидом (при ничьей выбирайте меньший индекс), затем пересчитайте новые центроиды как среднее точек каждого кластера. Если в какой-то кластер не попало ни одной точки, сохраните его старый центроид без `NaN`. Верните `(labels, new_centroids)`.',
    hint: 'Для шага обновления можно посчитать размеры кластеров `counts = np.bincount(labels, minlength=K)` и суммы через `np.add.at(sums, labels, X)`, а обновлять только строки с `counts > 0`.',
    explanation:
      'Защита пустого кластера через маску `counts > 0` спасает K-Means от деления `0 / 0` и появления `NaN` при неудачной инициализации центроидов.',
    starterCode: `import numpy as np

def solve(X: np.ndarray, centroids: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    X = np.array([[0.0, 0.0], [2.0, 0.0], [10.0, 10.0], [10.0, 12.0]])
    C = np.array([[0.0, 1.0], [9.0, 11.0]])
    labels, new_c = solve(X, C)
    assert isinstance(labels, np.ndarray) and labels.dtype.kind in ('i', 'u')
    assert np.array_equal(labels, [0, 0, 1, 1])
    assert np.allclose(new_c, [[1.0, 0.0], [10.0, 11.0]]), f"new_c={new_c}"

def _t2():
    # Третий центроид [100, 100] остаётся пустым и должен сохраниться
    X = np.array([[0.0, 0.0], [2.0, 2.0]])
    C = np.array([[0.0, 0.0], [100.0, 100.0]])
    labels, new_c = solve(X, C)
    assert np.array_equal(labels, [0, 0])
    assert np.isfinite(new_c).all()
    assert np.allclose(new_c, [[1.0, 1.0], [100.0, 100.0]]), f"Пустой кластер сломался: {new_c}"

def _t3():
    # При равном расстоянии до 0 и 1 выбирается индекс 0
    X = np.array([[1.0, 0.0]])
    C = np.array([[0.0, 0.0], [2.0, 0.0]])
    labels, _ = solve(X, C)
    assert np.array_equal(labels, [0])

__sp_check("Обычное разбиение и пересчёт центроидов", _t1)
__sp_check("Пустой кластер сохраняет старые координаты", _t2)
__sp_check("Тай-брейк расстояний выбирает меньший индекс", _t3)`,
    sampleCases: [
      {
        label: 'Два кластера',
        input: 'solve(np.array([[0.,0.],[2.,0.],[10.,10.]]), np.array([[0.,1.],[9.,11.]]))',
        expected: '(array([0, 0, 1]), array([[1., 0.], [10., 10.]]))',
      },
      {
        label: 'Пустой кластер',
        input: 'solve(np.array([[0.,0.],[2.,2.]]), np.array([[0.,0.],[100.,100.]]))',
        expected: '(array([0, 0]), array([[1., 1.], [100., 100.]]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(X: np.ndarray, centroids: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    pts = np.asarray(X, dtype=np.float64)
    C = np.asarray(centroids, dtype=np.float64)
    sq_dists = np.sum((pts[:, None, :] - C[None, :, :]) ** 2, axis=2)
    labels = np.argmin(sq_dists, axis=1).astype(np.intp)
    counts = np.bincount(labels, minlength=C.shape[0])
    sums = np.zeros_like(C)
    np.add.at(sums, labels, pts)
    new_C = C.copy()
    mask = counts > 0
    new_C[mask] = sums[mask] / counts[mask, None]
    return labels, new_C`,
  },
  {
    id: 'np100-097',
    num: 97,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Расчёт ROC-AUC на чистом NumPy (с учётом ничьих)',
    prompt:
      'Даны бинарные истинные метки `y_true` (содержит хотя бы по одному `0` и `1`) и предсказанные скоры `y_score` той же длины. Напишите функцию `solve(y_true, y_score)`, вычисляющую ROC-AUC как `float`. Одинаковые значения `y_score` должны обрабатываться корректно (вес `0.5` на совпадениях или группировка совпадающих порогов с `np.trapezoid`).',
    hint: 'Отсортируйте по `-y_score`, сгруппируйте накопленные `TP` и `FP` только на последних индексах каждого отдельного порога и интегрируйте через `np.trapezoid(tpr, fpr)` (в NumPy 2.0 заменила `np.trapz`).',
    explanation:
      'Группировка совпадающих скоров перед `np.trapezoid` строит на ROC-кривой честную диагональ вместо ступеньки и совпадает с `sklearn.metrics.roc_auc_score`.',
    starterCode: `import numpy as np

def solve(y_true: np.ndarray, y_score: np.ndarray) -> float:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    assert np.isclose(solve(np.array([0, 0, 1, 1]), np.array([0.1, 0.2, 0.8, 0.9])), 1.0)
    assert np.isclose(solve(np.array([0, 0, 1, 1]), np.array([0.9, 0.8, 0.2, 0.1])), 0.0)

def _t2():
    # Все скоры одинаковые -> AUC = 0.5
    assert np.isclose(solve(np.array([1, 0, 1, 0]), np.array([0.5, 0.5, 0.5, 0.5])), 0.5)
    # Частичные ничьи: pos=[0.5, 0.2], neg=[0.5, 0.1] -> (0.5 + 1 + 0 + 1) / 4 = 0.625
    res = solve(np.array([1, 0, 1, 0]), np.array([0.5, 0.5, 0.2, 0.1]))
    assert type(res) is float and np.isclose(res, 0.625), f"Получили {res}"

def _t3():
    # Несбалансированный случай: pos=[0.7], neg=[0.9, 0.4, 0.1] -> 2/3
    res = solve(np.array([0, 1, 0, 0]), np.array([0.4, 0.7, 0.9, 0.1]))
    assert np.isclose(res, 2.0 / 3.0), f"Получили {res}"

__sp_check("Идеальная и инвертированная разметка", _t1)
__sp_check("Ничьи в скорах y_score", _t2)
__sp_check("Несбалансированные классы", _t3)`,
    sampleCases: [
      {
        label: 'Совпадающие скоры (ничьи)',
        input: 'solve(np.array([1, 0, 1, 0]), np.array([0.5, 0.5, 0.2, 0.1]))',
        expected: '0.625',
      },
      {
        label: 'Идеальное ранжирование',
        input: 'solve(np.array([0, 0, 1, 1]), np.array([0.1, 0.2, 0.8, 0.9]))',
        expected: '1.0',
      },
    ],
    solutionCode: `import numpy as np

def solve(y_true: np.ndarray, y_score: np.ndarray) -> float:
    yt = np.asarray(y_true, dtype=np.int64)
    ys = np.asarray(y_score, dtype=np.float64)
    order = np.argsort(-ys, kind='mergesort')
    y_sorted = yt[order]
    s_sorted = ys[order]
    distinct = np.flatnonzero(np.diff(s_sorted))
    thresh_idx = np.concatenate((distinct, [s_sorted.size - 1]))
    tps = np.concatenate(([0], np.cumsum(y_sorted)[thresh_idx]))
    fps = np.concatenate(([0], (1 + thresh_idx) - tps[1:]))
    tpr = tps / tps[-1]
    fpr = fps / fps[-1]
    return float(np.trapezoid(tpr, fpr))`,
  },
  {
    id: 'np100-098',
    num: 98,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Матрица ошибок (confusion matrix) через bincount',
    prompt:
      'Даны 1D-массивы истинных меток `y_true` и предсказаний `y_pred` одинаковой длины со значениями в `0..num_classes - 1`. Напишите функцию `solve(y_true, y_pred, num_classes)`, возвращающую целочисленную матрицу ошибок `C` формы `(num_classes, num_classes)`, где `C[i, j]` равно числу объектов класса `i`, предсказанных как `j`.',
    hint: 'Закодируйте каждую пару в линейный индекс `y_true * num_classes + y_pred`, передайте в `np.bincount(..., minlength=num_classes * num_classes)` и переформируйте в квадрат.',
    explanation:
      'Сведение двумерного счётчика к одномерному `bincount` считает всю матрицу ошибок за один линейный проход в C.',
    starterCode: `import numpy as np

def solve(y_true: np.ndarray, y_pred: np.ndarray, num_classes: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    yt = np.array([0, 1, 2, 1, 0, 2])
    yp = np.array([0, 2, 2, 1, 1, 0])
    res = solve(yt, yp, 3)
    exp = np.array([[1, 1, 0], [0, 1, 1], [1, 0, 1]])
    assert isinstance(res, np.ndarray) and res.dtype.kind in ('i', 'u')
    assert res.shape == (3, 3) and np.array_equal(res, exp), f"Получили {res}"

def _t2():
    res = solve(np.array([0, 0]), np.array([1, 1]), 4)
    assert res.shape == (4, 4) and res[0, 1] == 2 and res.sum() == 2

def _t3():
    res = solve(np.array([], dtype=np.intp), np.array([], dtype=np.intp), 3)
    assert res.shape == (3, 3) and np.array_equal(res, np.zeros((3, 3), dtype=np.intp))

__sp_check("Мультикласс 3x3", _t1)
__sp_check("Неиспользованные хвостовые классы", _t2)
__sp_check("Пустые массивы", _t3)`,
    sampleCases: [
      {
        label: '3 класса',
        input: 'solve(np.array([0, 1, 2, 1]), np.array([0, 2, 2, 1]), 3)',
        expected: '[[1,0,0],[0,1,1],[0,0,1]]',
      },
      {
        label: 'Пустой вход',
        input: 'solve(np.array([], dtype=int), np.array([], dtype=int), 2)',
        expected: '[[0, 0], [0, 0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(y_true: np.ndarray, y_pred: np.ndarray, num_classes: int) -> np.ndarray:
    yt = np.asarray(y_true, dtype=np.intp)
    yp = np.asarray(y_pred, dtype=np.intp)
    idx = yt * num_classes + yp
    return np.bincount(idx, minlength=num_classes * num_classes).reshape(num_classes, num_classes)`,
  },
  {
    id: 'np100-099',
    num: 99,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Попарный IoU прямоугольных рамок (bounding boxes)',
    prompt:
      'Даны два набора прямоугольников в формате `[x1, y1, x2, y2]` (`x1 <= x2`, `y1 <= y2`): `boxes_a` формы `(N, 4)` и `boxes_b` формы `(M, 4)`. Напишите функцию `solve(boxes_a, boxes_b)`, которая возвращает матрицу IoU формы `(N, M)` типа `float64`. Для непересекающихся или вырожденных нулевых рамок возвращайте `0.0` без `NaN`.',
    hint: 'Вычислите границы пересечения через broadcasting `(N, 1)` и `(1, M)`: `inter_w = np.maximum(0.0, np.minimum(x2_a, x2_b) - np.maximum(x1_a, x1_b))`, а деление защитите проверкой `union > 0`.',
    explanation:
      'Векторная матрица IoU лежит в основе NMS (Non-Maximum Suppression) и матчинга предсказаний с разметкой в детекторах объектов.',
    starterCode: `import numpy as np

def solve(boxes_a: np.ndarray, boxes_b: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[0.0, 0.0, 2.0, 2.0], [10.0, 10.0, 12.0, 12.0]])
    b = np.array([[1.0, 1.0, 3.0, 3.0], [0.0, 0.0, 2.0, 2.0], [2.0, 0.0, 4.0, 2.0]])
    res = solve(a, b)
    # [0,0] vs [1,1,3,3]: inter=1, union=4+4-1=7 -> 1/7
    exp = np.array([
        [1.0 / 7.0, 1.0, 0.0],
        [0.0, 0.0, 0.0],
    ])
    assert isinstance(res, np.ndarray) and res.shape == (2, 3)
    assert np.allclose(res, exp), f"Получили {res}"

def _t2():
    a = np.array([[1.0, 1.0, 1.0, 1.0]])
    b = np.array([[1.0, 1.0, 1.0, 1.0], [0.0, 0.0, 2.0, 2.0]])
    res = solve(a, b)
    assert np.isfinite(res).all() and np.allclose(res, [[0.0, 0.0]])

def _t3():
    assert solve(np.empty((0, 4)), np.ones((2, 4))).shape == (0, 2)

__sp_check("Пересечение, совпадение и касание по границе", _t1)
__sp_check("Вырожденная рамка нулевой площади", _t2)
__sp_check("Пустой набор рамок", _t3)`,
    sampleCases: [
      {
        label: 'Перекрытие на 1/7 и полное совпадение',
        input: 'solve(np.array([[0.,0.,2.,2.]]), np.array([[1.,1.,3.,3.], [0.,0.,2.,2.]]))',
        expected: '[[0.14285714, 1.0]]',
      },
      {
        label: 'Нулевая рамка',
        input: 'solve(np.array([[1.,1.,1.,1.]]), np.array([[1.,1.,1.,1.]]))',
        expected: '[[0.0]]',
      },
    ],
    solutionCode: `import numpy as np

def solve(boxes_a: np.ndarray, boxes_b: np.ndarray) -> np.ndarray:
    a = np.asarray(boxes_a, dtype=np.float64)
    b = np.asarray(boxes_b, dtype=np.float64)
    if a.shape[0] == 0 or b.shape[0] == 0:
        return np.empty((a.shape[0], b.shape[0]), dtype=np.float64)
    ix1 = np.maximum(a[:, None, 0], b[None, :, 0])
    iy1 = np.maximum(a[:, None, 1], b[None, :, 1])
    ix2 = np.minimum(a[:, None, 2], b[None, :, 2])
    iy2 = np.minimum(a[:, None, 3], b[None, :, 3])
    inter = np.maximum(0.0, ix2 - ix1) * np.maximum(0.0, iy2 - iy1)
    area_a = np.maximum(0.0, a[:, 2] - a[:, 0]) * np.maximum(0.0, a[:, 3] - a[:, 1])
    area_b = np.maximum(0.0, b[:, 2] - b[:, 0]) * np.maximum(0.0, b[:, 3] - b[:, 1])
    union = area_a[:, None] + area_b[None, :] - inter
    return np.divide(inter, union, out=np.zeros_like(inter), where=union > 0.0)`,
  },
  {
    id: 'np100-100',
    num: 100,
    chapter: 'np-ch10',
    difficulty: 'olymp',
    title: 'Функция потерь Хьюбера и её градиент',
    prompt:
      'Для линейной модели `y_hat = X @ w` даны матрица признаков `X` формы `(N, D)` (`N >= 1`), целевой вектор `y` формы `(N,)`, веса `w` формы `(D,)` и порог `delta > 0`. Напишите функцию `solve(X, y, w, delta=1.0)`, которая считает средний Huber loss и его градиент по `w`, и возвращает `(float(loss), grad_w)` (`grad_w` формы `(D,)` типа `float64`). Для остатка `r = X @ w - y`: при `|r| <= delta` ошибка равна `0.5 * r^2`, иначе `delta * (|r| - 0.5 * delta)`.',
    hint: 'Производная потери Хьюбера по остатку `r` равна просто `np.clip(r, -delta, delta)`, поэтому градиент по весам `grad_w = X.T @ np.clip(r, -delta, delta) / N`.',
    explanation:
      'Потеря Хьюбера ведёт себя как MSE около нуля (гладкий минимум) и как MAE на больших выбросах, обрезая градиент в коридоре `[-delta, delta]`.',
    starterCode: `import numpy as np

def solve(X: np.ndarray, y: np.ndarray, w: np.ndarray, delta: float = 1.0) -> tuple[float, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    X = np.array([[1.0, 0.0], [0.0, 1.0], [2.0, -1.0]])
    w = np.array([1.0, 2.0])
    # Предсказания: [1, 2, 0]; y = [0.5, 2.0, 5.0] -> r = [0.5, 0.0, -5.0]
    y = np.array([0.5, 2.0, 5.0])
    loss, grad = solve(X, y, w, delta=1.0)
    # При delta=1: [0.5*0.25, 0.0, 1*(5 - 0.5)] -> mean = 4.625 / 3
    exp_loss = (0.125 + 0.0 + 4.5) / 3.0
    exp_grad = X.T @ np.array([0.5, 0.0, -1.0]) / 3.0
    assert type(loss) is float and isinstance(grad, np.ndarray) and grad.shape == (2,)
    assert np.isclose(loss, exp_loss), f"loss={loss}"
    assert np.allclose(grad, exp_grad), f"grad={grad}"

def _t2():
    # Проверка градиента конечными разностями в смешанной зоне
    X = np.array([[1.0, -2.0], [0.5, 1.5], [-1.0, 0.5]])
    y = np.array([0.2, -3.0, 4.0])
    w = np.array([0.4, -0.7])
    _, grad = solve(X, y, w, delta=1.5)
    eps = 1e-6
    num_grad = np.zeros_like(w)
    for j in range(w.size):
        dw = np.zeros_like(w)
        dw[j] = eps
        num_grad[j] = (solve(X, y, w + dw, 1.5)[0] - solve(X, y, w - dw, 1.5)[0]) / (2 * eps)
    assert np.allclose(grad, num_grad, atol=1e-6), f"grad={grad}, num={num_grad}"

__sp_check("Обе ветки Хьюбера и точный градиент", _t1)
__sp_check("Проверка градиента конечными разностями", _t2)`,
    sampleCases: [
      {
        label: 'Внутри и снаружи порога delta=1',
        input: 'solve(np.array([[1.,0.],[2.,-1.]]), np.array([0.5, 5.0]), np.array([1., 2.]), delta=1.0)',
        expected: '(2.3125, array([-0.75, 0.5]))',
      },
      {
        label: 'Все остатки в квадратичной зоне',
        input: 'solve(np.array([[1., 1.]]), np.array([1.5]), np.array([1., 1.]), delta=2.0)',
        expected: '(0.125, array([0.5, 0.5]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(X: np.ndarray, y: np.ndarray, w: np.ndarray, delta: float = 1.0) -> tuple[float, np.ndarray]:
    mat = np.asarray(X, dtype=np.float64)
    target = np.asarray(y, dtype=np.float64)
    weights = np.asarray(w, dtype=np.float64)
    r = mat @ weights - target
    abs_r = np.abs(r)
    losses = np.where(abs_r <= delta, 0.5 * (r * r), delta * (abs_r - 0.5 * delta))
    loss = float(np.mean(losses))
    grad_w = (mat.T @ np.clip(r, -delta, delta)) / mat.shape[0]
    return loss, grad_w`,
  },
];
