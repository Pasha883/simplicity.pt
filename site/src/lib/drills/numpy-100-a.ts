import type { DrillTask } from './types';

export const NUMPY_100_A: DrillTask[] = [
  // Глава 1 (np-ch1): Создание массивов и базовые свойства
  {
    id: 'np100-001',
    num: 1,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Нулевой вектор типа float32',
    prompt:
      'Напишите функцию solve(n), которая возвращает одномерный NumPy-массив из n нулей типа np.float32. Если n <= 0, верните пустой массив формы (0,) с типом np.float32.',
    hint: 'Передайте max(0, n) и dtype=np.float32 в np.zeros.',
    explanation:
      'В нейросетевых расчётах и таблицах часто заранее выделяют буфер нужного типа, например float32 экономит вдвое больше памяти по сравнению с float64.',
    starterCode: `import numpy as np

def solve(n: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(5)
    assert isinstance(res, np.ndarray)
    assert res.shape == (5,), f"Ожидалась форма (5,), получили {res.shape}"
    assert res.dtype == np.float32, f"Ожидался dtype float32, получили {res.dtype}"
    assert np.array_equal(res, np.zeros(5, dtype=np.float32))

def _t2():
    res = solve(0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.float32

def _t3():
    res = solve(-4)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.float32

__sp_check("Вектор из пяти нулей float32", _t1)
__sp_check("Нулевая длина n=0", _t2)
__sp_check("Отрицательное n", _t3)`,
    sampleCases: [
      {
        label: 'Длина 4',
        input: 'solve(4)',
        expected: 'array([0., 0., 0., 0.], dtype=float32)',
      },
      {
        label: 'Пустой результат',
        input: 'solve(0)',
        expected: 'array([], dtype=float32)',
      },
    ],
    solutionCode: `import numpy as np

def solve(n: int) -> np.ndarray:
    return np.zeros(max(0, n), dtype=np.float32)`,
  },
  {
    id: 'np100-002',
    num: 2,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Матрица единиц типа int64',
    prompt:
      'Напишите функцию solve(rows, cols), которая создаёт 2D матрицу из единиц формы (rows, cols) и типа np.int64. Если rows или cols меньше нуля, замените отрицательный размер на 0.',
    hint: 'Функция np.ones((r, c), dtype=np.int64) принимает форму кортежем первым аргументом.',
    explanation:
      'По умолчанию np.ones создаёт float64, поэтому для счётчиков, масок и индексов тип int64 лучше задавать явно.',
    starterCode: `import numpy as np

def solve(rows: int, cols: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(2, 3)
    assert isinstance(res, np.ndarray)
    assert res.shape == (2, 3) and res.dtype == np.int64
    assert np.array_equal(res, np.array([[1, 1, 1], [1, 1, 1]], dtype=np.int64))

def _t2():
    res = solve(1, 1)
    assert isinstance(res, np.ndarray)
    assert res.shape == (1, 1) and res.dtype == np.int64 and res[0, 0] == 1

def _t3():
    res = solve(0, 4)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 4) and res.dtype == np.int64
    res_neg = solve(-2, 3)
    assert res_neg.shape == (0, 3) and res_neg.dtype == np.int64

__sp_check("Обычная матрица 2x3", _t1)
__sp_check("Матрица 1x1", _t2)
__sp_check("Пустые оси и отрицательный размер", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 2 на 3',
        input: 'solve(2, 3)',
        expected: 'array([[1, 1, 1], [1, 1, 1]], dtype=int64)',
      },
      {
        label: 'Нулевое число строк',
        input: 'solve(0, 2)',
        expected: 'array([], shape=(0, 2), dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(rows: int, cols: int) -> np.ndarray:
    return np.ones((max(0, rows), max(0, cols)), dtype=np.int64)`,
  },
  {
    id: 'np100-003',
    num: 3,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Массив по шаблону с заданным значением',
    prompt:
      'Напишите функцию solve(arr, fill_value), которая создаёт новый массив с точно такими же формой и dtype, как у arr, и заполняет его значением fill_value. Исходный массив arr менять нельзя.',
    hint: 'Для этой задачи в NumPy есть готовая функция np.full_like(arr, fill_value).',
    explanation:
      'Семейство *_like (zeros_like, ones_like, full_like) избавляет от ручного копирования shape и dtype и сохраняет совместимость типов.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, fill_value: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    orig = np.zeros((2, 2), dtype=np.int32)
    snap = orig.copy()
    res = solve(orig, 7)
    assert isinstance(res, np.ndarray)
    assert res.shape == (2, 2) and res.dtype == np.int32
    assert np.array_equal(res, np.full((2, 2), 7, dtype=np.int32))
    assert np.array_equal(orig, snap)

def _t2():
    orig = np.array([1.0, 2.0, 3.0], dtype=np.float64)
    res = solve(orig, -2.5)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64 and np.allclose(res, [-2.5, -2.5, -2.5])

def _t3():
    empty = np.empty((0, 3), dtype=np.float32)
    res = solve(empty, 1.0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 3) and res.dtype == np.float32

__sp_check("Сохранение int32 и исходного массива", _t1)
__sp_check("Вещественный массив float64", _t2)
__sp_check("Пустой шаблон (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'Целочисленный шаблон',
        input: 'solve(np.zeros((2, 2), dtype=np.int32), 7)',
        expected: 'array([[7, 7], [7, 7]], dtype=int32)',
      },
      {
        label: 'Дробный шаблон',
        input: 'solve(np.array([1.0, 2.0]), -0.5)',
        expected: 'array([-0.5, -0.5])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, fill_value: float) -> np.ndarray:
    return np.full_like(arr, fill_value)`,
  },
  {
    id: 'np100-004',
    num: 4,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Целочисленная сетка через arange',
    prompt:
      'Напишите функцию solve(start, stop, step), которая строит 1D массив типа np.int64 от start (включительно) до stop (не включительно) с шагом step. Если step == 0, верните пустой массив типа np.int64.',
    hint: 'Проверьте step == 0 отдельно, а иначе вызовите np.arange(start, stop, step, dtype=np.int64).',
    explanation:
      'Функция np.arange работает как встроенный range, но сразу выдаёт массив и понимает как положительный, так и отрицательный шаг.',
    starterCode: `import numpy as np

def solve(start: int, stop: int, step: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(2, 10, 2)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.int64
    assert np.array_equal(res, np.array([2, 4, 6, 8], dtype=np.int64))

def _t2():
    res = solve(5, 0, -2)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.int64
    assert np.array_equal(res, np.array([5, 3, 1], dtype=np.int64))

def _t3():
    res_zero = solve(0, 5, 0)
    res_empty = solve(5, 1, 1)
    assert isinstance(res_zero, np.ndarray) and res_zero.shape == (0,) and res_zero.dtype == np.int64
    assert isinstance(res_empty, np.ndarray) and res_empty.shape == (0,) and res_empty.dtype == np.int64

__sp_check("Возрастающая последовательность", _t1)
__sp_check("Отрицательный шаг", _t2)
__sp_check("Нулевой шаг и пустой интервал", _t3)`,
    sampleCases: [
      {
        label: 'Чётные числа',
        input: 'solve(2, 10, 2)',
        expected: 'array([2, 4, 6, 8])',
      },
      {
        label: 'Обратный шаг',
        input: 'solve(5, 0, -2)',
        expected: 'array([5, 3, 1])',
      },
    ],
    solutionCode: `import numpy as np

def solve(start: int, stop: int, step: int) -> np.ndarray:
    if step == 0:
        return np.empty(0, dtype=np.int64)
    return np.arange(start, stop, step, dtype=np.int64)`,
  },
  {
    id: 'np100-005',
    num: 5,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Равномерная сетка на отрезке',
    prompt:
      'Напишите функцию solve(start, stop, num), которая возвращает num равномерно расставленных точек типа np.float64 на отрезке [start, stop] включительно. При num <= 0 верните пустой массив типа np.float64.',
    hint: 'Используйте np.linspace(start, stop, num, dtype=np.float64) после проверки num <= 0.',
    explanation:
      'Когда нужно ровно N точек вместе с правым концом отрезка (например, для графика функции или подбора порога), np.linspace надёжнее np.arange с дробным шагом.',
    starterCode: `import numpy as np

def solve(start: float, stop: float, num: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(0.0, 1.0, 5)
    assert isinstance(res, np.ndarray)
    assert res.shape == (5,) and res.dtype == np.float64
    assert np.allclose(res, [0.0, 0.25, 0.5, 0.75, 1.0])

def _t2():
    res = solve(3.0, 10.0, 1)
    assert isinstance(res, np.ndarray)
    assert res.shape == (1,) and res.dtype == np.float64
    assert np.allclose(res, [3.0])

def _t3():
    res = solve(0.0, 5.0, 0)
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float64
    res_neg = solve(0.0, 5.0, -3)
    assert res_neg.shape == (0,) and res_neg.dtype == np.float64

__sp_check("Сетка из 5 точек на [0, 1]", _t1)
__sp_check("Одна точка num=1", _t2)
__sp_check("Пустая сетка при num <= 0", _t3)`,
    sampleCases: [
      {
        label: 'Отрезок [0, 1]',
        input: 'solve(0.0, 1.0, 5)',
        expected: 'array([0.  , 0.25, 0.5 , 0.75, 1.  ])',
      },
      {
        label: 'Одна точка',
        input: 'solve(3.0, 10.0, 1)',
        expected: 'array([3.])',
      },
    ],
    solutionCode: `import numpy as np

def solve(start: float, stop: float, num: int) -> np.ndarray:
    if num <= 0:
        return np.empty(0, dtype=np.float64)
    return np.linspace(start, stop, num, dtype=np.float64)`,
  },
  {
    id: 'np100-006',
    num: 6,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Единичная матрица со сдвигом диагонали',
    prompt:
      'Напишите функцию solve(n, k=0), которая строит квадратную матрицу размера n x n типа np.float64 с единицами на диагонали со сдвигом k (k > 0 сдвигает вверх вправо, k < 0 вниз влево) и нулями в остальных клетках. При n <= 0 верните матрицу формы (0, 0).',
    hint: 'Подойдёт np.eye(max(0, n), k=k, dtype=np.float64).',
    explanation:
      'Сдвинутая единичная матрица работает как оператор сдвига или основа для разностных схем (например, I - eye(n, k=1) сразу даёт матрицу первых разностей).',
    starterCode: `import numpy as np

def solve(n: int, k: int = 0) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(3)
    assert isinstance(res, np.ndarray)
    assert res.shape == (3, 3) and res.dtype == np.float64
    assert np.array_equal(res, np.array([[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]))

def _t2():
    res_up = solve(3, 1)
    exp_up = np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0], [0.0, 0.0, 0.0]])
    assert isinstance(res_up, np.ndarray) and np.array_equal(res_up, exp_up)
    res_dn = solve(3, -1)
    exp_dn = np.array([[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0]])
    assert np.array_equal(res_dn, exp_dn)

def _t3():
    res = solve(-2, 1)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 0) and res.dtype == np.float64

__sp_check("Главная диагональ k=0", _t1)
__sp_check("Сдвиги k=1 и k=-1", _t2)
__sp_check("Отрицательный размер n", _t3)`,
    sampleCases: [
      {
        label: 'Главная диагональ',
        input: 'solve(3)',
        expected: 'array([[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]])',
      },
      {
        label: 'Наддиагональ k=1',
        input: 'solve(3, 1)',
        expected: 'array([[0., 1., 0.], [0., 0., 1.], [0., 0., 0.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(n: int, k: int = 0) -> np.ndarray:
    return np.eye(max(0, n), k=k, dtype=np.float64)`,
  },
  {
    id: 'np100-007',
    num: 7,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Диагональная матрица из вектора',
    prompt:
      'Напишите функцию solve(values), которая принимает одномерную последовательность чисел values и строит квадратную матрицу типа np.float64 с элементами values на главной диагонали и нулями вне её. Для пустой последовательности верните матрицу формы (0, 0).',
    hint: 'Приведите values к 1D массиву np.float64 и передайте его в np.diag.',
    explanation:
      'Функция np.diag удобнее ручного выделения буфера через np.empty и заполнения нулями, потому что сразу задаёт всю матрицу за один вызов без риска оставить мусор в памяти.',
    starterCode: `import numpy as np

def solve(values: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([2, -5, 4]))
    assert isinstance(res, np.ndarray)
    assert res.shape == (3, 3) and res.dtype == np.float64
    exp = np.array([[2.0, 0.0, 0.0], [0.0, -5.0, 0.0], [0.0, 0.0, 4.0]])
    assert np.allclose(res, exp)

def _t2():
    res = solve([3.5])
    assert isinstance(res, np.ndarray)
    assert res.shape == (1, 1) and res.dtype == np.float64
    assert np.allclose(res, [[3.5]])

def _t3():
    res = solve([])
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 0) and res.dtype == np.float64

__sp_check("Матрица 3x3 из целых чисел", _t1)
__sp_check("Один элемент", _t2)
__sp_check("Пустой вход", _t3)`,
    sampleCases: [
      {
        label: 'Три числа',
        input: 'solve([2, -5, 4])',
        expected: 'array([[ 2.,  0.,  0.], [ 0., -5.,  0.], [ 0.,  0.,  4.]])',
      },
      {
        label: 'Пустой список',
        input: 'solve([])',
        expected: 'array([], shape=(0, 0), dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(values: np.ndarray) -> np.ndarray:
    v = np.asarray(values, dtype=np.float64).ravel()
    return np.diag(v)`,
  },
  {
    id: 'np100-008',
    num: 8,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Форма, тип и размер массива в байтах',
    prompt:
      'Напишите функцию solve(arr), которая возвращает кортеж из трёх характеристик NumPy-массива arr: (shape, dtype_str, nbytes), где shape - кортеж размеров, dtype_str - строковое имя типа str(arr.dtype), nbytes - число байт в памяти как обычный Python int.',
    hint: 'Возьмите атрибуты arr.shape, str(arr.dtype) и int(arr.nbytes).',
    explanation:
      'Атрибут nbytes сразу показывает, сколько памяти занимает буфер массива (shape.size * itemsize), что удобно при проверке размера больших батчей.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[tuple[int, ...], str, int]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.zeros((2, 3), dtype=np.float32)
    res = solve(a)
    assert isinstance(res, tuple) and len(res) == 3
    assert res == ((2, 3), 'float32', 24)
    assert type(res[2]) is int

def _t2():
    a = np.arange(10, dtype=np.int64)
    res = solve(a)
    assert isinstance(res, tuple)
    assert res == ((10,), 'int64', 80)

def _t3():
    a = np.empty((0, 5), dtype=np.uint8)
    res = solve(a)
    assert isinstance(res, tuple)
    assert res == ((0, 5), 'uint8', 0)

__sp_check("Матрица float32 2x3", _t1)
__sp_check("Вектор int64 длины 10", _t2)
__sp_check("Пустой массив uint8", _t3)`,
    sampleCases: [
      {
        label: 'Матрица float32',
        input: 'solve(np.zeros((2, 3), dtype=np.float32))',
        expected: "((2, 3), 'float32', 24)",
      },
      {
        label: 'Пустой массив',
        input: 'solve(np.empty((0, 5), dtype=np.uint8))',
        expected: "((0, 5), 'uint8', 0)",
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[tuple[int, ...], str, int]:
    a = np.asarray(arr)
    return (a.shape, str(a.dtype), int(a.nbytes))`,
  },
  {
    id: 'np100-009',
    num: 9,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Шахматная матрица из нулей и единиц',
    prompt:
      'Напишите функцию solve(n), которая строит квадратную матрицу размера n x n типа np.int64 с шахматным узором из 0 и 1. В клетке [0, 0] стоит 0, а соседние по горизонтали и вертикали клетки имеют противоположные значения. При n <= 0 верните форму (0, 0).',
    hint: 'Создайте матрицу нулей через np.zeros((n, n), dtype=np.int64) и присвойте единицы срезами с шагом 2: [::2, 1::2] и [1::2, ::2].',
    explanation:
      'Срезы с шагом 2 меняют нужные клетки напрямую без вложенных циклов и лишних временных массивов.',
    starterCode: `import numpy as np

def solve(n: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(4)
    exp = np.array([
        [0, 1, 0, 1],
        [1, 0, 1, 0],
        [0, 1, 0, 1],
        [1, 0, 1, 0],
    ], dtype=np.int64)
    assert isinstance(res, np.ndarray)
    assert res.shape == (4, 4) and res.dtype == np.int64
    assert np.array_equal(res, exp)

def _t2():
    res1 = solve(1)
    assert isinstance(res1, np.ndarray) and np.array_equal(res1, np.array([[0]], dtype=np.int64))
    res3 = solve(3)
    exp3 = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]], dtype=np.int64)
    assert np.array_equal(res3, exp3)

def _t3():
    res = solve(0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 0) and res.dtype == np.int64

__sp_check("Шахматная доска 4x4", _t1)
__sp_check("Нечётные размеры 1x1 и 3x3", _t2)
__sp_check("Пустой размер n=0", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 3x3',
        input: 'solve(3)',
        expected: 'array([[0, 1, 0], [1, 0, 1], [0, 1, 0]])',
      },
      {
        label: 'Одна клетка',
        input: 'solve(1)',
        expected: 'array([[0]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(n: int) -> np.ndarray:
    m = max(0, n)
    out = np.zeros((m, m), dtype=np.int64)
    out[::2, 1::2] = 1
    out[1::2, ::2] = 1
    return out`,
  },
  {
    id: 'np100-010',
    num: 10,
    chapter: 'np-ch1',
    difficulty: 'base',
    title: 'Воспроизводимая случайная матрица',
    prompt:
      'Напишите функцию solve(n, seed), которая создаёт генератор np.random.default_rng(seed) и с помощью метода rng.random((n, n)) возвращает квадратную матрицу размера n x n типа np.float64 со случайными числами из [0.0, 1.0). При n <= 0 верните форму (0, 0).',
    hint: 'Создайте rng = np.random.default_rng(seed) и вызовите rng.random((n, n)).',
    explanation:
      'Локальный объект default_rng(seed) не трогает глобальное состояние генератора случайных чисел, поэтому тесты и эксперименты остаются воспроизводимыми.',
    starterCode: `import numpy as np

def solve(n: int, seed: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = solve(4, 42)
    b = solve(4, 42)
    c = solve(4, 7)
    assert isinstance(a, np.ndarray)
    assert a.shape == (4, 4) and a.dtype == np.float64
    assert np.all((a >= 0.0) & (a < 1.0))
    assert np.array_equal(a, b), "Одинаковый seed должен давать одинаковую матрицу"
    assert not np.array_equal(a, c), "Разные seed должны давать разные матрицы"

def _t2():
    res = solve(3, 123)
    expected = np.random.default_rng(123).random((3, 3))
    assert isinstance(res, np.ndarray)
    assert np.allclose(res, expected)

def _t3():
    res = solve(0, 42)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 0) and res.dtype == np.float64

__sp_check("Воспроизводимость и диапазон [0, 1)", _t1)
__sp_check("Совпадение с default_rng(123)", _t2)
__sp_check("Пустая матрица при n=0", _t3)`,
    sampleCases: [
      {
        label: 'Воспроизводимый seed=42',
        input: 'solve(2, 42)',
        expected: 'array([[0.77395605, 0.43887844], [0.85859792, 0.69736803]])',
      },
      {
        label: 'Нулевой размер',
        input: 'solve(0, 42)',
        expected: 'array([], shape=(0, 0), dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(n: int, seed: int) -> np.ndarray:
    m = max(0, n)
    rng = np.random.default_rng(seed)
    return rng.random((m, m))`,
  },

  // Глава 2 (np-ch2): Индексация, срезы и булевы маски
  {
    id: 'np100-011',
    num: 11,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Разворот массива без мутации',
    prompt:
      'Напишите функцию solve(arr), которая возвращает новый одномерный массив с элементами arr в обратном порядке (исходный массив менять нельзя, возвращённый результат должен быть независимой копией).',
    hint: 'Срез arr[::-1] переворачивает массив, а .copy() отвязывает его память от оригинала.',
    explanation:
      'В NumPy срез arr[::-1] возвращает view на ту же память. Вызов .copy() защищает от случайной порчи исходного массива при дальнейших правках.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    orig = np.array([10, 20, 30, 40])
    res = solve(orig)
    assert isinstance(res, np.ndarray)
    assert np.array_equal(res, [40, 30, 20, 10])
    res[0] = 999
    assert np.array_equal(orig, [10, 20, 30, 40]), "Результат не должен разделять память с orig"

def _t2():
    res = solve(np.array([5.5]))
    assert isinstance(res, np.ndarray)
    assert np.allclose(res, [5.5])

def _t3():
    empty = np.array([], dtype=np.int64)
    res = solve(empty)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.int64

__sp_check("Разворот и независимость копии", _t1)
__sp_check("Массив из одного элемента", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Обычный вектор',
        input: 'solve(np.array([1, 2, 3, 4]))',
        expected: 'array([4, 3, 2, 1])',
      },
      {
        label: 'Пустой вектор',
        input: 'solve(np.array([], dtype=np.int64))',
        expected: 'array([], dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    return np.asarray(arr)[::-1].copy()`,
  },
  {
    id: 'np100-012',
    num: 12,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Индексы ненулевых элементов',
    prompt:
      'Напишите функцию solve(arr), которая для одномерного массива arr находит индексы всех элементов, не равных нулю, и возвращает их как 1D массив типа np.int64.',
    hint: 'Используйте np.flatnonzero(arr) или np.nonzero(arr)[0].',
    explanation:
      'Функция np.nonzero всегда возвращает кортеж из массивов индексов по каждой оси, поэтому для 1D массива удобно либо взять нулевой элемент кортежа, либо сразу вызвать np.flatnonzero.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([1, 2, 0, 0, 4, 0]))
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.int64
    assert np.array_equal(res, [0, 1, 4])

def _t2():
    res = solve(np.array([0.0, 0.0, 0.0]))
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.int64

def _t3():
    res = solve(np.array([-3.0, 0.0, 0.5]))
    assert isinstance(res, np.ndarray)
    assert np.array_equal(res, [0, 2]) and res.dtype == np.int64

__sp_check("Смесь нулей и ненулевых", _t1)
__sp_check("Одни нули", _t2)
__sp_check("Отрицательные и дробные значения", _t3)`,
    sampleCases: [
      {
        label: 'Смесь значений',
        input: 'solve(np.array([1, 2, 0, 0, 4, 0]))',
        expected: 'array([0, 1, 4])',
      },
      {
        label: 'Только нули',
        input: 'solve(np.array([0, 0, 0]))',
        expected: 'array([], dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    return np.flatnonzero(np.asarray(arr)).astype(np.int64)`,
  },
  {
    id: 'np100-013',
    num: 13,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Матрица с рамкой из единиц',
    prompt:
      'Напишите функцию solve(rows, cols), которая строит 2D матрицу размера rows x cols типа np.int64 с единицами по внешней границе и нулями строго внутри. Для матриц шириной или высотой меньше 3 все клетки считаются граничными. При rows <= 0 или cols <= 0 замените отрицательный размер на 0.',
    hint: 'Создайте матрицу единиц и обнулите внутренность срезом out[1:-1, 1:-1] = 0 при rows > 2 и cols > 2.',
    explanation:
      'Срез [1:-1, 1:-1] отступает по одному элементу со всех четырёх сторон и остаётся пустым на маленьких матрицах.',
    starterCode: `import numpy as np

def solve(rows: int, cols: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(4, 5)
    exp = np.array([
        [1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1],
        [1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1],
    ], dtype=np.int64)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.int64 and np.array_equal(res, exp)

def _t2():
    res = solve(2, 3)
    assert isinstance(res, np.ndarray)
    assert np.array_equal(res, np.ones((2, 3), dtype=np.int64))

def _t3():
    res = solve(0, 4)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 4) and res.dtype == np.int64

__sp_check("Рамка в матрице 4x5", _t1)
__sp_check("Маленькая матрица 2x3 без середины", _t2)
__sp_check("Пустой размер rows=0", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 4x4',
        input: 'solve(4, 4)',
        expected: 'array([[1, 1, 1, 1], [1, 0, 0, 1], [1, 0, 0, 1], [1, 1, 1, 1]])',
      },
      {
        label: 'Матрица 2x2',
        input: 'solve(2, 2)',
        expected: 'array([[1, 1], [1, 1]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(rows: int, cols: int) -> np.ndarray:
    r = max(0, rows)
    c = max(0, cols)
    out = np.ones((r, c), dtype=np.int64)
    if r > 2 and c > 2:
        out[1:-1, 1:-1] = 0
    return out`,
  },
  {
    id: 'np100-014',
    num: 14,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Заполнение границ через np.pad',
    prompt:
      'Напишите функцию solve(mat, pad_width, value=0.0), которая окружает 2D матрицу mat со всех сторон рамкой шириной pad_width из чисел value и возвращает матрицу типа np.float64. Если pad_width <= 0, верните копию mat типа np.float64 без рамки.',
    hint: 'Приведите матрицу к np.float64 и используйте np.pad(..., pad_width=pad_width, mode="constant", constant_values=float(value)).',
    explanation:
      'Функция np.pad часто используется в свёрточных слоях и обработке изображений, когда картинку нужно расширить перед фильтром без изменения исходной сетки.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray, pad_width: int, value: float = 0.0) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1, 2], [3, 4]])
    snap = m.copy()
    res = solve(m, 1, 0.0)
    exp = np.array([
        [0.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 2.0, 0.0],
        [0.0, 3.0, 4.0, 0.0],
        [0.0, 0.0, 0.0, 0.0],
    ])
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64 and np.allclose(res, exp)
    assert np.array_equal(m, snap)

def _t2():
    m = np.array([[5.0]])
    res = solve(m, 2, -1.0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (5, 5)
    assert res[2, 2] == 5.0 and res[0, 0] == -1.0

def _t3():
    m = np.array([[1.0, 2.0]])
    res = solve(m, 0, 9.0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (1, 2) and np.allclose(res, [[1.0, 2.0]])

__sp_check("Рамка ширины 1 из нулей", _t1)
__sp_check("Рамка ширины 2 из -1", _t2)
__sp_check("Нулевая ширина pad_width=0", _t3)`,
    sampleCases: [
      {
        label: 'Нулевая рамка ширины 1',
        input: 'solve(np.array([[1, 2], [3, 4]]), 1)',
        expected: 'array([[0., 0., 0., 0.], [0., 1., 2., 0.], [0., 3., 4., 0.], [0., 0., 0., 0.]])',
      },
      {
        label: 'Без рамки',
        input: 'solve(np.array([[1, 2]]), 0, 9.0)',
        expected: 'array([[1., 2.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray, pad_width: int, value: float = 0.0) -> np.ndarray:
    a = np.asarray(mat, dtype=np.float64)
    if pad_width <= 0:
        return a.copy()
    return np.pad(a, pad_width=pad_width, mode='constant', constant_values=float(value))`,
  },
  {
    id: 'np100-015',
    num: 15,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Выборка строк по списку индексов',
    prompt:
      'Напишите функцию solve(mat, indices), которая выбирает из 2D матрицы mat строки в порядке, указанном в списке или массиве целых индексов indices (включая отрицательные индексы и повторы). При пустом indices верните матрицу формы (0, mat.shape[1]) с тем же dtype.',
    hint: 'Переведите indices в массив np.int64 и примените индексную выборку mat[idx].',
    explanation:
      'Индексация списком индексов (fancy indexing) всегда создаёт новый массив с копией строк, поэтому переставлять и дублировать объекты батча можно в одну строку.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray, indices: list[int]) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[10, 11], [20, 21], [30, 31]], dtype=np.int64)
    res = solve(m, [2, 0, 2, -1])
    exp = np.array([[30, 31], [10, 11], [30, 31], [30, 31]], dtype=np.int64)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.int64 and np.array_equal(res, exp)

def _t2():
    m = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    res = solve(m, [])
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 3) and res.dtype == m.dtype

def _t3():
    m = np.array([[1, 2], [3, 4]])
    res = solve(m, [1])
    res[0, 0] = 99
    assert m[1, 0] == 3, "Исходная матрица не должна меняться"

__sp_check("Повторы и отрицательные индексы", _t1)
__sp_check("Пустой список индексов", _t2)
__sp_check("Независимость от исходной матрицы", _t3)`,
    sampleCases: [
      {
        label: 'Перестановка и повтор',
        input: 'solve(np.array([[1, 2], [3, 4], [5, 6]]), [2, 0, 2])',
        expected: 'array([[5, 6], [1, 2], [5, 6]])',
      },
      {
        label: 'Пустой отбор',
        input: 'solve(np.array([[1, 2], [3, 4]]), [])',
        expected: 'array([], shape=(0, 2), dtype=int64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray, indices: list[int]) -> np.ndarray:
    a = np.asarray(mat)
    idx = np.asarray(indices, dtype=np.int64)
    return a[idx].copy()`,
  },
  {
    id: 'np100-016',
    num: 16,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Отбор элементов по двойному условию',
    prompt:
      'Напишите функцию solve(arr, lo, hi), которая выбирает из массива arr (любой размерности) все элементы строго больше lo и строго меньше hi. Верните одномерный массив типа np.float64 в порядке обхода по строкам.',
    hint: 'Оба условия берите в круглые скобки и соединяйте побитовым оператором &: a[(a > lo) & (a < hi)].',
    explanation:
      'Python-оператор and в NumPy не работает на массивах, а оператор & имеет более высокий приоритет, чем > и <, поэтому скобки вокруг каждого сравнения обязательны.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, lo: float, hi: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([0, 3, 5, 8, 10, 6])
    res = solve(a, 3, 8)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64
    assert np.allclose(res, [5.0, 6.0]), "Границы lo и hi не должны включаться"

def _t2():
    m = np.array([[1.0, 4.5], [2.5, 9.0]])
    res = solve(m, 2.0, 5.0)
    assert isinstance(res, np.ndarray)
    assert res.ndim == 1 and np.allclose(res, [4.5, 2.5])

def _t3():
    res = solve(np.array([1.0, 2.0, 3.0]), 5.0, 2.0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.float64

__sp_check("Строгий интервал на 1D массиве", _t1)
__sp_check("Работа на 2D матрице", _t2)
__sp_check("Пустой отбор при lo >= hi", _t3)`,
    sampleCases: [
      {
        label: 'Строго между 3 и 8',
        input: 'solve(np.array([0, 3, 5, 8, 10, 6]), 3, 8)',
        expected: 'array([5., 6.])',
      },
      {
        label: 'Нет подходящих',
        input: 'solve(np.array([1, 2, 3]), 5, 10)',
        expected: 'array([], dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, lo: float, hi: float) -> np.ndarray:
    a = np.asarray(arr, dtype=np.float64)
    return a[(a > lo) & (a < hi)].copy()`,
  },
  {
    id: 'np100-017',
    num: 17,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Ограничение значений на копии массива',
    prompt:
      'Напишите функцию solve(arr, lo, hi), которая возвращает копию массива arr типа np.float64, где все значения меньше lo заменены на lo, а больше hi - на hi. Исходный массив arr менять нельзя.',
    hint: 'Сделайте копию out = np.array(arr, dtype=np.float64, copy=True) и обрежьте края через маски out[out < lo] = lo и out[out > hi] = hi (либо через np.where / np.clip).',
    explanation:
      'Присваивание по маске на копии работает быстрее пошагового цикла и наглядно показывает, как устроен клиппинг признаков перед обучением модели.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, lo: float, hi: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    orig = np.array([-5.0, 0.5, 2.0, 12.0])
    snap = orig.copy()
    res = solve(orig, 0.0, 10.0)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64 and np.allclose(res, [0.0, 0.5, 2.0, 10.0])
    assert np.array_equal(orig, snap), "Исходный массив изменён"

def _t2():
    m = np.array([[1, 8], [3, -2]])
    res = solve(m, 0, 5)
    assert isinstance(res, np.ndarray)
    assert res.shape == (2, 2) and np.allclose(res, [[1.0, 5.0], [3.0, 0.0]])

def _t3():
    empty = np.array([], dtype=np.float64)
    res = solve(empty, -1.0, 1.0)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.float64

__sp_check("Клиппинг и защита оригинала", _t1)
__sp_check("2D матрица целых чисел", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Отрезок [0, 10]',
        input: 'solve(np.array([-5, 0.5, 2, 12]), 0, 10)',
        expected: 'array([ 0. ,  0.5,  2. , 10. ])',
      },
      {
        label: '2D матрица',
        input: 'solve(np.array([[1, 8], [3, -2]]), 0, 5)',
        expected: 'array([[1., 5.], [3., 0.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, lo: float, hi: float) -> np.ndarray:
    out = np.array(arr, dtype=np.float64, copy=True)
    out[out < lo] = lo
    out[out > hi] = hi
    return out`,
  },
  {
    id: 'np100-018',
    num: 18,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Замена диагонали со сдвигом',
    prompt:
      'Напишите функцию solve(mat, k, value), которая возвращает копию 2D матрицы mat типа np.float64, где все элементы диагонали со сдвигом k заменены на value. Если диагональ со сдвигом k не пересекает матрицу, верните её копию без изменений. Исходную матрицу не меняйте.',
    hint: 'Диапазон строк на k-й диагонали: rows = np.arange(max(0, -k), min(r, c - k)), а столбцы равны rows + k.',
    explanation:
      'Индексация пары массивов out[rows, rows + k] = value без условий и циклов работает и для прямоугольных матриц, и для сдвигов за пределы границ.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray, k: int, value: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.zeros((3, 4))
    snap = m.copy()
    res = solve(m, 1, 9.0)
    exp = np.array([
        [0.0, 9.0, 0.0, 0.0],
        [0.0, 0.0, 9.0, 0.0],
        [0.0, 0.0, 0.0, 9.0],
    ])
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64 and np.allclose(res, exp)
    assert np.array_equal(m, snap)

def _t2():
    m = np.ones((3, 3))
    res = solve(m, -1, -2.0)
    exp = np.array([
        [1.0, 1.0, 1.0],
        [-2.0, 1.0, 1.0],
        [1.0, -2.0, 1.0],
    ])
    assert isinstance(res, np.ndarray) and np.allclose(res, exp)

def _t3():
    m = np.array([[1.0, 2.0], [3.0, 4.0]])
    res = solve(m, 5, 99.0)
    assert isinstance(res, np.ndarray) and np.allclose(res, m)

__sp_check("Наддиагональ k=1 в матрице 3x4", _t1)
__sp_check("Поддиагональ k=-1", _t2)
__sp_check("Сдвиг за пределы матрицы", _t3)`,
    sampleCases: [
      {
        label: 'Сдвиг k=1',
        input: 'solve(np.zeros((3, 4)), 1, 9.0)',
        expected: 'array([[0., 9., 0., 0.], [0., 0., 9., 0.], [0., 0., 0., 9.]])',
      },
      {
        label: 'Сдвиг k=-1',
        input: 'solve(np.ones((3, 3)), -1, -2.0)',
        expected: 'array([[ 1.,  1.,  1.], [-2.,  1.,  1.], [ 1., -2.,  1.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray, k: int, value: float) -> np.ndarray:
    out = np.array(mat, dtype=np.float64, copy=True)
    if out.ndim != 2 or out.size == 0:
        return out
    r, c = out.shape
    rows = np.arange(max(0, -k), min(r, c - k))
    out[rows, rows + k] = value
    return out`,
  },
  {
    id: 'np100-019',
    num: 19,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Шахматная замена по индексам',
    prompt:
      'Напишите функцию solve(mat, fill_value), которая возвращает копию 2D матрицы mat типа np.float64, заменяя в ней все элементы с нечётной суммой индексов (i + j) % 2 == 1 на fill_value. Исходную матрицу менять нельзя.',
    hint: 'На копии матрицы запишите fill_value в два среза: out[::2, 1::2] и out[1::2, ::2].',
    explanation:
      'Позиции с нечётным i + j распадаются на чётные строки с нечётными столбцами и нечётные строки с чётными столбцами, поэтому срез работает даже для прямоугольных и пустых матриц.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray, fill_value: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1, 2, 3], [4, 5, 6]])
    snap = m.copy()
    res = solve(m, -1.0)
    exp = np.array([[1.0, -1.0, 3.0], [-1.0, 5.0, -1.0]])
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64 and np.allclose(res, exp)
    assert np.array_equal(m, snap)

def _t2():
    m = np.array([[7.0]])
    res = solve(m, 0.0)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[7.0]])

def _t3():
    m = np.empty((0, 0), dtype=np.float64)
    res = solve(m, 5.0)
    assert isinstance(res, np.ndarray) and res.shape == (0, 0)

__sp_check("Прямоугольная матрица 2x3", _t1)
__sp_check("Матрица 1x1 без замен", _t2)
__sp_check("Пустая матрица 0x0", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 2x3',
        input: 'solve(np.array([[1, 2, 3], [4, 5, 6]]), -1.0)',
        expected: 'array([[ 1., -1.,  3.], [-1.,  5., -1.]])',
      },
      {
        label: 'Одна клетка',
        input: 'solve(np.array([[7.0]]), 0.0)',
        expected: 'array([[7.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray, fill_value: float) -> np.ndarray:
    out = np.array(mat, dtype=np.float64, copy=True)
    out[::2, 1::2] = fill_value
    out[1::2, ::2] = fill_value
    return out`,
  },
  {
    id: 'np100-020',
    num: 20,
    chapter: 'np-ch2',
    difficulty: 'base',
    title: 'Подсчёт и извлечение по порогу',
    prompt:
      'Напишите функцию solve(arr, threshold), которая для числового массива arr находит все элементы строго больше threshold. Верните кортеж (count, extracted), где count - число найденных элементов как обычный Python int, а extracted - одномерный массив этих элементов типа np.float64.',
    hint: 'Сохраните булеву маску mask = a > threshold, затем используйте int(np.count_nonzero(mask)) и a[mask].',
    explanation:
      'Если сохранить булеву маску в переменную, её можно переиспользовать и для быстрого подсчёта без лишнего обхода, и для выборки значений.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, threshold: float) -> tuple[int, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[1, 5, 3], [8, 2, 6]])
    res = solve(a, 3.0)
    assert isinstance(res, tuple) and len(res) == 2
    cnt, vals = res
    assert type(cnt) is int and cnt == 3
    assert isinstance(vals, np.ndarray) and vals.dtype == np.float64
    assert np.allclose(vals, [5.0, 8.0, 6.0])

def _t2():
    res = solve(np.array([1.0, 2.0, 3.0]), 3.0)
    assert isinstance(res, tuple)
    cnt, vals = res
    assert type(cnt) is int and cnt == 0
    assert isinstance(vals, np.ndarray) and vals.shape == (0,) and vals.dtype == np.float64

def _t3():
    res = solve(np.array([], dtype=np.float64), 0.0)
    assert isinstance(res, tuple)
    cnt, vals = res
    assert cnt == 0 and vals.shape == (0,)

__sp_check("Матрица 2x3 со строгим порогом", _t1)
__sp_check("Граничные значения не проходят", _t2)
__sp_check("Пустой вход", _t3)`,
    sampleCases: [
      {
        label: 'Порог 3.0',
        input: 'solve(np.array([[1, 5, 3], [8, 2, 6]]), 3.0)',
        expected: '(3, array([5., 8., 6.]))',
      },
      {
        label: 'Никто не прошёл',
        input: 'solve(np.array([1, 2, 3]), 3.0)',
        expected: '(0, array([], dtype=float64))',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, threshold: float) -> tuple[int, np.ndarray]:
    a = np.asarray(arr, dtype=np.float64)
    mask = a > threshold
    return (int(np.count_nonzero(mask)), a[mask].copy())`,
  },

  // Глава 3 (np-ch3): Векторная арифметика и базовые статистики
  {
    id: 'np100-021',
    num: 21,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Центрирование массива по среднему',
    prompt:
      'Напишите функцию solve(arr), которая вычитает из каждого элемента массива arr его общее среднее арифметическое и возвращает результат типа np.float64 той же формы. Для пустого массива верните пустой массив той же формы типа np.float64 без предупреждений.',
    hint: 'Проверьте a.size == 0 до вызова a.mean(), иначе NumPy выдаст предупреждение о пустом срезе и вернёт NaN.',
    explanation:
      'Центрирование сдвигает облако точек в начало координат, сохраняя разброс. В линейной регрессии и PCA это базовый шаг перед расчётом ковариаций.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([2, 4, 6, 8])
    res = solve(a)
    assert isinstance(res, np.ndarray)
    assert res.dtype == np.float64 and np.allclose(res, [-3.0, -1.0, 1.0, 3.0])

def _t2():
    m = np.array([[1.0, 3.0], [5.0, 7.0]])
    res = solve(m)
    assert isinstance(res, np.ndarray)
    assert res.shape == (2, 2) and np.allclose(res, [[-3.0, -1.0], [1.0, 3.0]])

def _t3():
    empty = np.empty((0, 3), dtype=np.float64)
    res = solve(empty)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 3) and res.dtype == np.float64

__sp_check("Одномерный вектор", _t1)
__sp_check("Матрица 2x2", _t2)
__sp_check("Пустой массив (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'Вектор целых чисел',
        input: 'solve(np.array([2, 4, 6, 8]))',
        expected: 'array([-3., -1.,  1.,  3.])',
      },
      {
        label: 'Одинаковые элементы',
        input: 'solve(np.array([5.0, 5.0]))',
        expected: 'array([0., 0.])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    a = np.asarray(arr, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    return a - a.mean()`,
  },
  {
    id: 'np100-022',
    num: 22,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Безопасная z-нормировка',
    prompt:
      'Напишите функцию solve(arr), которая стандартизирует массив arr в np.float64 по формуле (arr - mean) / std. Если массив пустой или его стандартное отклонение std равно 0, верните массив нулей той же формы и типа np.float64 без NaN.',
    hint: 'Вычислите std = float(a.std()) после проверки a.size == 0; если std == 0.0, верните np.zeros_like(a).',
    explanation:
      'Константный признак с нулевым разбросом в реальных выгрузках встречается часто. Защита от деления на ноль спасает градиентный спуск от NaN.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([1.0, 3.0, 5.0, 7.0])
    res = solve(a)
    s5 = np.sqrt(5.0)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [-3.0 / s5, -1.0 / s5, 1.0 / s5, 3.0 / s5])
    assert np.isclose(res.mean(), 0.0) and np.isclose(res.std(), 1.0)

def _t2():
    const = np.array([[4.0, 4.0], [4.0, 4.0]])
    res = solve(const)
    assert isinstance(res, np.ndarray) and not np.isnan(res).any()
    assert np.allclose(res, np.zeros((2, 2)))

def _t3():
    empty = np.array([], dtype=np.float64)
    res = solve(empty)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0,) and res.dtype == np.float64

__sp_check("Z-нормировка вектора", _t1)
__sp_check("Константный массив без NaN", _t2)
__sp_check("Пустой вход", _t3)`,
    sampleCases: [
      {
        label: 'Простой вектор',
        input: 'solve(np.array([1.0, 3.0, 5.0, 7.0]))',
        expected: 'array([-1.34164079, -0.4472136 ,  0.4472136 ,  1.34164079])',
      },
      {
        label: 'Все значения равны',
        input: 'solve(np.array([4.0, 4.0, 4.0]))',
        expected: 'array([0., 0., 0.])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> np.ndarray:
    a = np.asarray(arr, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    std = float(a.std())
    if std == 0.0:
        return np.zeros_like(a)
    return (a - a.mean()) / std`,
  },
  {
    id: 'np100-023',
    num: 23,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Смена знака на отрезке',
    prompt:
      'Напишите функцию solve(arr, lo, hi), которая возвращает копию массива arr типа np.float64, изменив знак на противоположный у всех элементов из закрытого отрезка [lo, hi]. Исходный массив менять нельзя.',
    hint: 'Сделайте копию out и примените out[(out >= lo) & (out <= hi)] *= -1.',
    explanation:
      'Обычное умножение с условием на копии меняет только нужные элементы за один проход и оставляет исходные массивы нетронутыми.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, lo: float, hi: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    orig = np.arange(10)
    snap = orig.copy()
    res = solve(orig, 3, 8)
    exp = np.array([0., 1., 2., -3., -4., -5., -6., -7., -8., 9.])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, exp)
    assert np.array_equal(orig, snap)

def _t2():
    a = np.array([[-2.0, 0.0, 2.0]])
    res = solve(a, -1.0, 1.0)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[-2.0, 0.0, 2.0]])

def _t3():
    res = solve(np.array([]), 0.0, 5.0)
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float64

__sp_check("Смена знака на [3, 8] и защита оригинала", _t1)
__sp_check("Отрицательный ноль равен нулю", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Отрезок [3, 8]',
        input: 'solve(np.arange(10), 3, 8)',
        expected: 'array([ 0.,  1.,  2., -3., -4., -5., -6., -7., -8.,  9.])',
      },
      {
        label: 'Границы включаются',
        input: 'solve(np.array([1.0, 3.0, 5.0]), 3.0, 5.0)',
        expected: 'array([ 1., -3., -5.])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, lo: float, hi: float) -> np.ndarray:
    out = np.array(arr, dtype=np.float64, copy=True)
    mask = (out >= lo) & (out <= hi)
    out[mask] *= -1
    return out`,
  },
  {
    id: 'np100-024',
    num: 24,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Накопленная сумма и разности',
    prompt:
      'Напишите функцию solve(arr), которая для одномерного числового массива arr возвращает кортеж (cumsum, diff) из двух массивов типа np.float64: накопленных сумм и первых разностей соседних элементов (arr[i + 1] - arr[i]). Для массива длины 1 diff пуст, для пустого массива оба результата пусты.',
    hint: 'Приведите вход к np.float64 и верните (np.cumsum(a), np.diff(a)).',
    explanation:
      'Функции cumsum и diff взаимно обратны с точностью до первого элемента: так переводят дневные приращения в общую выручку и обратно.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([1, 3, 6, 2]))
    assert isinstance(res, tuple) and len(res) == 2
    cs, df = res
    assert isinstance(cs, np.ndarray) and isinstance(df, np.ndarray)
    assert cs.dtype == np.float64 and df.dtype == np.float64
    assert np.allclose(cs, [1.0, 4.0, 10.0, 12.0])
    assert np.allclose(df, [2.0, 3.0, -4.0])

def _t2():
    cs, df = solve(np.array([5.0]))
    assert isinstance(cs, np.ndarray) and isinstance(df, np.ndarray)
    assert np.allclose(cs, [5.0]) and df.shape == (0,)

def _t3():
    cs, df = solve(np.array([]))
    assert isinstance(cs, np.ndarray) and isinstance(df, np.ndarray)
    assert cs.shape == (0,) and df.shape == (0,)

__sp_check("Обычный ряд из 4 чисел", _t1)
__sp_check("Один элемент", _t2)
__sp_check("Пустой ряд", _t3)`,
    sampleCases: [
      {
        label: 'Ряд из 4 чисел',
        input: 'solve(np.array([1, 3, 6, 2]))',
        expected: '(array([ 1.,  4., 10., 12.]), array([ 2.,  3., -4.]))',
      },
      {
        label: 'Один элемент',
        input: 'solve(np.array([5.0]))',
        expected: '(array([5.]), array([], dtype=float64))',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    a = np.asarray(arr, dtype=np.float64)
    return (np.cumsum(a), np.diff(a))`,
  },
  {
    id: 'np100-025',
    num: 25,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Целая и дробная части чисел',
    prompt:
      'Напишите функцию solve(arr), которая раскладывает каждое число массива arr (в np.float64) на целую часть с отбрасыванием дроби к нулю и дробную часть так, чтобы int_part + frac_part == arr. Например, для -2.75 целая часть равна -2.0, дробная -0.75. Верните пару (int_part, frac_part).',
    hint: 'Используйте np.modf(a) (осторожно с порядком: она возвращает (frac, whole)) или np.trunc(a) и a - np.trunc(a).',
    explanation:
      'Функции floor и ceil сдвигают отрицательные числа в фиксированную сторону, а trunc и modf отрезают дробь строго к нулю, сохраняя знак исходного числа.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([3.25, -2.75, 4.0, -0.5])
    res = solve(a)
    assert isinstance(res, tuple) and len(res) == 2
    whole, frac = res
    assert isinstance(whole, np.ndarray) and isinstance(frac, np.ndarray)
    assert whole.dtype == np.float64 and frac.dtype == np.float64
    assert np.allclose(whole, [3.0, -2.0, 4.0, 0.0])
    assert np.allclose(frac, [0.25, -0.75, 0.0, -0.5])

def _t2():
    m = np.array([[1.5, -1.5]])
    whole, frac = solve(m)
    assert isinstance(whole, np.ndarray) and whole.shape == (1, 2)
    assert np.allclose(whole + frac, m)

def _t3():
    whole, frac = solve(np.array([]))
    assert isinstance(whole, np.ndarray) and whole.shape == (0,) and frac.shape == (0,)

__sp_check("Положительные и отрицательные числа", _t1)
__sp_check("Сумма частей на 2D массиве", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Смешанные знаки',
        input: 'solve(np.array([3.25, -2.75]))',
        expected: '(array([ 3., -2.]), array([ 0.25, -0.75]))',
      },
      {
        label: 'Целые числа',
        input: 'solve(np.array([4.0, -1.0]))',
        expected: '(array([ 4., -1.]), array([ 0., -0.]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    a = np.asarray(arr, dtype=np.float64)
    frac, whole = np.modf(a)
    return (whole, frac)`,
  },
  {
    id: 'np100-026',
    num: 26,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Минимум, максимум и их индексы',
    prompt:
      'Напишите функцию solve(arr), которая для непустого числового массива arr возвращает кортеж (min_val, min_idx, max_val, max_idx): минимальное значение, плоский индекс первого минимума, максимальное значение и плоский индекс первого максимума. Значения приведите к Python float, а индексы к Python int.',
    hint: 'В связке работают a.min(), a.argmin(), a.max() и a.argmax().',
    explanation:
      'Методы argmin и argmax на многомерном массиве без указания axis возвращают плоский индекс первого вхождения, а обёртки float(...) и int(...) убирают скалярные обёртки NumPy.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[float, int, float, int]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([4, -3, 9, -3, 9]))
    assert isinstance(res, tuple) and len(res) == 4
    mn, imn, mx, imx = res
    assert type(mn) is float and type(imn) is int
    assert type(mx) is float and type(imx) is int
    assert res == (-3.0, 1, 9.0, 2)

def _t2():
    m = np.array([[5.5, 1.5], [10.0, 2.0]])
    res = solve(m)
    assert isinstance(res, tuple) and res == (1.5, 1, 10.0, 2)

def _t3():
    res = solve(np.array([7.0]))
    assert isinstance(res, tuple) and res == (7.0, 0, 7.0, 0)

__sp_check("Вектор с повторами экстремумов", _t1)
__sp_check("Плоские индексы на 2D матрице", _t2)
__sp_check("Один элемент", _t3)`,
    sampleCases: [
      {
        label: 'Повторяющиеся значения',
        input: 'solve(np.array([4, -3, 9, -3, 9]))',
        expected: '(-3.0, 1, 9.0, 2)',
      },
      {
        label: 'Матрица 2x2',
        input: 'solve(np.array([[5.5, 1.5], [10.0, 2.0]]))',
        expected: '(1.5, 1, 10.0, 2)',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[float, int, float, int]:
    a = np.asarray(arr, dtype=np.float64)
    return (float(a.min()), int(a.argmin()), float(a.max()), int(a.argmax()))`,
  },
  {
    id: 'np100-027',
    num: 27,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Квартили и медиана массива',
    prompt:
      'Напишите функцию solve(arr), которая для непустого массива чисел вычисляет 25-й процентиль, медиану (50-й процентиль) и 75-й процентиль со стандартной линейной интерполяцией. Верните кортеж (q25, q50, q75) из трёх чисел Python float.',
    hint: 'Можно сразу передать список уровней в np.percentile(a, [25, 50, 75]).',
    explanation:
      'Вызов percentile со списком [25, 50, 75] сортирует массив один раз вместо трёх, а разность q75 - q25 сразу даёт межквартильный размах (IQR) для поиска выбросов.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[float, float, float]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([1, 2, 3, 4, 5]))
    assert isinstance(res, tuple) and len(res) == 3
    assert all(type(x) is float for x in res)
    assert np.allclose(res, (2.0, 3.0, 4.0))

def _t2():
    res = solve(np.array([10.0, 2.0, 4.0, 8.0]))
    assert isinstance(res, tuple) and len(res) == 3
    assert np.allclose(res, (3.5, 6.0, 8.5))

def _t3():
    res = solve(np.array([42]))
    assert isinstance(res, tuple) and np.allclose(res, (42.0, 42.0, 42.0))

__sp_check("Нечётное число элементов", _t1)
__sp_check("Чётное число и несортированный вход", _t2)
__sp_check("Один элемент", _t3)`,
    sampleCases: [
      {
        label: 'Пять чисел',
        input: 'solve(np.array([1, 2, 3, 4, 5]))',
        expected: '(2.0, 3.0, 4.0)',
      },
      {
        label: 'Чётная длина',
        input: 'solve(np.array([10, 2, 4, 8]))',
        expected: '(3.5, 6.0, 8.5)',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray) -> tuple[float, float, float]:
    q25, q50, q75 = np.percentile(np.asarray(arr, dtype=np.float64), [25, 50, 75])
    return (float(q25), float(q50), float(q75))`,
  },
  {
    id: 'np100-028',
    num: 28,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Скалярное и векторное произведения',
    prompt:
      'Напишите функцию solve(a, b), которая для двух 3D векторов a и b формы (3,) вычисляет их скалярное произведение (Python float) и векторное произведение (массив формы (3,) типа np.float64). Верните пару (dot_val, cross_vec).',
    hint: 'Подойдут np.dot(va, vb) и np.cross(va, vb).',
    explanation:
      'Скалярное произведение измеряет сонаправленность (и равно нулю у ортогональных векторов), а векторное даёт нормаль к плоскости двух векторов.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, b: np.ndarray) -> tuple[float, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(np.array([1, 0, 0]), np.array([0, 1, 0]))
    assert isinstance(res, tuple) and len(res) == 2
    d, c = res
    assert type(d) is float and np.isclose(d, 0.0)
    assert isinstance(c, np.ndarray) and c.dtype == np.float64
    assert np.allclose(c, [0.0, 0.0, 1.0])

def _t2():
    d, c = solve(np.array([1.0, 2.0, 3.0]), np.array([4.0, 5.0, 6.0]))
    assert type(d) is float and np.isclose(d, 32.0)
    assert np.allclose(c, [-3.0, 6.0, -3.0])

def _t3():
    v = np.array([2.0, -1.0, 4.0])
    d, c = solve(v, 2.0 * v)
    assert np.isclose(d, 42.0) and np.allclose(c, [0.0, 0.0, 0.0])

__sp_check("Ортонормированный базис", _t1)
__sp_check("Произвольные 3D векторы", _t2)
__sp_check("Коллинеарные векторы", _t3)`,
    sampleCases: [
      {
        label: 'Базисные векторы i и j',
        input: 'solve(np.array([1, 0, 0]), np.array([0, 1, 0]))',
        expected: '(0.0, array([0., 0., 1.]))',
      },
      {
        label: 'Произвольные векторы',
        input: 'solve(np.array([1, 2, 3]), np.array([4, 5, 6]))',
        expected: '(32.0, array([-3.,  6., -3.]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, b: np.ndarray) -> tuple[float, np.ndarray]:
    va = np.asarray(a, dtype=np.float64)
    vb = np.asarray(b, dtype=np.float64)
    return (float(np.dot(va, vb)), np.cross(va, vb))`,
  },
  {
    id: 'np100-029',
    num: 29,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'Клиппинг снизу и log1p',
    prompt:
      'Напишите функцию solve(x), которая сначала ограничивает элементы массива x снизу нулём (отрицательные заменяются на 0.0), а затем вычисляет ln(1 + x) для каждого элемента. Верните массив типа np.float64 той же формы, не меняя x.',
    hint: 'Используйте связку np.log1p(np.clip(a, 0.0, None)).',
    explanation:
      'Функция log1p точнее обычного log(1 + x) вблизи нуля и вместе с отсечкой отрицательных значений регулярно применяется при сглаживании цен, просмотров и числа кликов.',
    starterCode: `import numpy as np

def solve(x: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([-5.0, 0.0, np.e - 1.0, 10.0])
    snap = x.copy()
    res = solve(x)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [0.0, 0.0, 1.0, np.log(11.0)])
    assert np.array_equal(x, snap)

def _t2():
    m = np.array([[0.0, 1e-12], [-1.0, 3.0]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and res.shape == (2, 2)
    assert np.allclose(res[0, 1], 1e-12, rtol=1e-9)
    assert np.isclose(res[1, 0], 0.0) and np.isclose(res[1, 1], np.log(4.0))

def _t3():
    res = solve(np.array([], dtype=np.float64))
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float64

__sp_check("Отрицательные значения и точные точки", _t1)
__sp_check("Точность около нуля на 2D массиве", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'С выбросами меньше нуля',
        input: 'solve(np.array([-5.0, 0.0, 1.0]))',
        expected: 'array([0.        , 0.        , 0.69314718])',
      },
      {
        label: 'Пустой вектор',
        input: 'solve(np.array([]))',
        expected: 'array([], dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray) -> np.ndarray:
    a = np.asarray(x, dtype=np.float64)
    return np.log1p(np.clip(a, 0.0, None))`,
  },
  {
    id: 'np100-030',
    num: 30,
    chapter: 'np-ch3',
    difficulty: 'base',
    title: 'L2-нормировка вектора',
    prompt:
      'Напишите функцию solve(v), которая делит одномерный вектор v на его евклидову (L2) длину и возвращает нормированный вектор типа np.float64. Если вектор нулевой (длина равна 0.0) или пустой, верните нулевой вектор той же формы без NaN.',
    hint: 'Посчитайте norm = float(np.linalg.norm(a)); при norm == 0.0 верните np.zeros_like(a).',
    explanation:
      'После деления на L2-норму скалярное произведение двух векторов превращается в косинусное сходство, что постоянно нужно в эмбеддингах и поиске похожих текстов.',
    starterCode: `import numpy as np

def solve(v: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    v = np.array([3, 4])
    res = solve(v)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [0.6, 0.8])
    assert np.isclose(np.linalg.norm(res), 1.0)

def _t2():
    res = solve(np.array([0.0, 0.0, 0.0]))
    assert isinstance(res, np.ndarray)
    assert not np.isnan(res).any() and np.allclose(res, [0.0, 0.0, 0.0])

def _t3():
    res = solve(np.array([], dtype=np.float64))
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float64

__sp_check("Египетский треугольник 3-4-5", _t1)
__sp_check("Нулевой вектор без NaN", _t2)
__sp_check("Пустой вектор", _t3)`,
    sampleCases: [
      {
        label: 'Вектор (3, 4)',
        input: 'solve(np.array([3, 4]))',
        expected: 'array([0.6, 0.8])',
      },
      {
        label: 'Нулевой вектор',
        input: 'solve(np.array([0.0, 0.0]))',
        expected: 'array([0., 0.])',
      },
    ],
    solutionCode: `import numpy as np

def solve(v: np.ndarray) -> np.ndarray:
    a = np.asarray(v, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    norm = float(np.linalg.norm(a))
    if norm == 0.0:
        return np.zeros_like(a)
    return a / norm`,
  },

  // Глава 4 (np-ch4): Формы, матрицы и перестановки
  {
    id: 'np100-031',
    num: 31,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Преобразование 1D массива в матрицу',
    prompt:
      'Напишите функцию solve(arr, cols), которая превращает 1D массив arr в 2D матрицу с заданным числом столбцов cols > 0, вычисляя число строк автоматически через -1. Гарантируется, что длина arr делится на cols. Верните копию массива.',
    hint: 'Используйте np.asarray(arr).reshape(-1, cols).copy().',
    explanation:
      'Размер -1 в reshape позволяет не считать длину вручную (в том числе для пустого массива длины 0, который превратится в матрицу формы (0, cols)).',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, cols: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.arange(6)
    res = solve(a, 3)
    assert isinstance(res, np.ndarray)
    assert res.shape == (2, 3) and res.dtype == a.dtype
    assert np.array_equal(res, [[0, 1, 2], [3, 4, 5]])
    res[0, 0] = 99
    assert a[0] == 0, "Результат не должен делить память с исходным массивом"

def _t2():
    res = solve(np.array([10.0, 20.0, 30.0]), 1)
    assert isinstance(res, np.ndarray)
    assert res.shape == (3, 1) and np.allclose(res, [[10.0], [20.0], [30.0]])

def _t3():
    empty = np.array([], dtype=np.int64)
    res = solve(empty, 4)
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 4) and res.dtype == np.int64

__sp_check("Разбиение 6 элементов по 3 столбца", _t1)
__sp_check("Вектор-столбец (cols=1)", _t2)
__sp_check("Пустой вход -> (0, 4)", _t3)`,
    sampleCases: [
      {
        label: 'Шесть элементов в 2x3',
        input: 'solve(np.arange(6), 3)',
        expected: 'array([[0, 1, 2], [3, 4, 5]])',
      },
      {
        label: 'Столбец ширины 1',
        input: 'solve(np.array([10, 20, 30]), 1)',
        expected: 'array([[10], [20], [30]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, cols: int) -> np.ndarray:
    return np.asarray(arr).reshape(-1, cols).copy()`,
  },
  {
    id: 'np100-032',
    num: 32,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Транспонирование и развёртка по столбцам',
    prompt:
      'Напишите функцию solve(mat), которая транспонирует 2D матрицу mat и разворачивает её в одномерный массив в построчном порядке транспонированной матрицы (то есть исходная матрица обходится по столбцам). Верните копию того же dtype.',
    hint: 'Вызовите a.T.flatten() (или a.ravel(order="F").copy()).',
    explanation:
      'Метод flatten() всегда возвращает независимую копию в памяти, в отличие от ravel(), который при возможности возвращает view.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1, 2, 3], [4, 5, 6]])
    res = solve(m)
    assert isinstance(res, np.ndarray)
    assert res.shape == (6,) and res.dtype == m.dtype
    assert np.array_equal(res, [1, 4, 2, 5, 3, 6])
    res[0] = -1
    assert m[0, 0] == 1

def _t2():
    m = np.array([[7.5, 8.5]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and np.allclose(res, [7.5, 8.5])

def _t3():
    empty = np.empty((0, 3), dtype=np.float32)
    res = solve(empty)
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float32

__sp_check("Обход матрицы 2x3 по столбцам", _t1)
__sp_check("Матрица из одной строки", _t2)
__sp_check("Пустая матрица (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 2x3',
        input: 'solve(np.array([[1, 2, 3], [4, 5, 6]]))',
        expected: 'array([1, 4, 2, 5, 3, 6])',
      },
      {
        label: 'Матрица 1x2',
        input: 'solve(np.array([[7.5, 8.5]]))',
        expected: 'array([7.5, 8.5])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    return np.asarray(mat).T.flatten()`,
  },
  {
    id: 'np100-033',
    num: 33,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Перестановка двух строк матрицы',
    prompt:
      'Напишите функцию solve(mat, i, j), которая возвращает копию 2D матрицы mat, поменяв в ней местами строки с индексами i и j. Исходную матрицу менять нельзя.',
    hint: 'Скопируйте матрицу в out и выполните одновременное присваивание out[[i, j]] = out[[j, i]].',
    explanation:
      'В отличие от поэлементного обмена, парная индексация out[[i, j]] = out[[j, i]] в NumPy сначала читает правую часть во временный буфер, поэтому даже i == j работает без затирания строки.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray, i: int, j: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1, 2], [3, 4], [5, 6]])
    snap = m.copy()
    res = solve(m, 0, 2)
    assert isinstance(res, np.ndarray)
    assert np.array_equal(res, [[5, 6], [3, 4], [1, 2]])
    assert np.array_equal(m, snap)

def _t2():
    m = np.array([[1.0, 2.0], [3.0, 4.0]])
    res_same = solve(m, 1, 1)
    res_neg = solve(m, 0, -1)
    assert isinstance(res_same, np.ndarray) and np.allclose(res_same, m)
    assert np.allclose(res_neg, [[3.0, 4.0], [1.0, 2.0]])

def _t3():
    m = np.array([[9]])
    res = solve(m, 0, 0)
    assert isinstance(res, np.ndarray) and np.array_equal(res, [[9]])

__sp_check("Обмен строк 0 и 2", _t1)
__sp_check("Одинаковые и отрицательные индексы", _t2)
__sp_check("Матрица 1x1", _t3)`,
    sampleCases: [
      {
        label: 'Строки 0 и 2',
        input: 'solve(np.array([[1, 2], [3, 4], [5, 6]]), 0, 2)',
        expected: 'array([[5, 6], [3, 4], [1, 2]])',
      },
      {
        label: 'Последняя с первой',
        input: 'solve(np.array([[1, 2], [3, 4]]), 0, -1)',
        expected: 'array([[3, 4], [1, 2]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray, i: int, j: int) -> np.ndarray:
    out = np.array(mat, copy=True)
    out[[i, j]] = out[[j, i]]
    return out`,
  },
  {
    id: 'np100-034',
    num: 34,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Отражение матрицы по обеим осям',
    prompt:
      'Напишите функцию solve(mat), которая отражает 2D матрицу mat одновременно сверху вниз и слева направо (поворот на 180 градусов). Верните независимую копию того же dtype.',
    hint: 'Подойдёт np.flip(mat).copy() или срез a[::-1, ::-1].copy().',
    explanation:
      'Вызов np.flip(arr) без аргумента axis переворачивает порядок элементов сразу вдоль всех осей, а .copy() отвязывает память результата от оригинала.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1, 2, 3], [4, 5, 6]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and res.dtype == m.dtype
    assert np.array_equal(res, [[6, 5, 4], [3, 2, 1]])
    res[0, 0] = -99
    assert m[1, 2] == 6

def _t2():
    m = np.array([[3.5]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[3.5]])

def _t3():
    empty = np.empty((0, 2), dtype=np.int32)
    res = solve(empty)
    assert isinstance(res, np.ndarray) and res.shape == (0, 2) and res.dtype == np.int32

__sp_check("Поворот матрицы 2x3 на 180 градусов", _t1)
__sp_check("Матрица 1x1", _t2)
__sp_check("Пустая матрица (0, 2)", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 2x3',
        input: 'solve(np.array([[1, 2, 3], [4, 5, 6]]))',
        expected: 'array([[6, 5, 4], [3, 2, 1]])',
      },
      {
        label: 'Одна клетка',
        input: 'solve(np.array([[3.5]]))',
        expected: 'array([[3.5]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    return np.flip(np.asarray(mat)).copy()`,
  },
  {
    id: 'np100-035',
    num: 35,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Склейка двух признаков в матрицу',
    prompt:
      'Напишите функцию solve(x, y), которая принимает два одномерных массива одинаковой длины n и объединяет их как два столбца в 2D матрицу формы (n, 2) типа np.float64.',
    hint: 'Функция np.column_stack((vx, vy)) как раз собирает 1D векторы в столбцы 2D матрицы.',
    explanation:
      'В отличие от hstack (который склеил бы два 1D вектора в один длины 2n), column_stack автоматически трактует каждый 1D вектор как столбец матрицы признаков X.',
    starterCode: `import numpy as np

def solve(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([1, 2, 3])
    y = np.array([10, 20, 30])
    res = solve(x, y)
    assert isinstance(res, np.ndarray)
    assert res.shape == (3, 2) and res.dtype == np.float64
    assert np.allclose(res, [[1.0, 10.0], [2.0, 20.0], [3.0, 30.0]])

def _t2():
    res = solve(np.array([5.5]), np.array([-2.5]))
    assert isinstance(res, np.ndarray)
    assert res.shape == (1, 2) and np.allclose(res, [[5.5, -2.5]])

def _t3():
    res = solve(np.array([]), np.array([]))
    assert isinstance(res, np.ndarray)
    assert res.shape == (0, 2) and res.dtype == np.float64

__sp_check("Склейка двух векторов длины 3", _t1)
__sp_check("Векторы длины 1", _t2)
__sp_check("Пустые векторы -> (0, 2)", _t3)`,
    sampleCases: [
      {
        label: 'Два признака',
        input: 'solve(np.array([1, 2, 3]), np.array([10, 20, 30]))',
        expected: 'array([[ 1., 10.], [ 2., 20.], [ 3., 30.]])',
      },
      {
        label: 'Пустые массивы',
        input: 'solve(np.array([]), np.array([]))',
        expected: 'array([], shape=(0, 2), dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    vx = np.asarray(x, dtype=np.float64)
    vy = np.asarray(y, dtype=np.float64)
    return np.column_stack((vx, vy))`,
  },
  {
    id: 'np100-036',
    num: 36,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Повтор всего массива и каждого элемента',
    prompt:
      'Напишите функцию solve(arr, reps), которая для 1D массива arr (типа np.int64) и целого reps >= 0 возвращает пару (tiled, repeated): первый массив повторяет весь вектор arr целиком reps раз, а второй повторяет каждый элемент подряд по reps раз.',
    hint: 'Используйте np.tile(a, reps) и np.repeat(a, reps).',
    explanation:
      'tile дублирует весь блок целиком ([1, 2, 1, 2]), а repeat размножает каждый элемент по очереди ([1, 1, 2, 2]). Обе функции часто путают при сборке сеток.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, reps: int) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([1, 2, 3], dtype=np.int64)
    res = solve(a, 2)
    assert isinstance(res, tuple) and len(res) == 2
    t, r = res
    assert isinstance(t, np.ndarray) and isinstance(r, np.ndarray)
    assert t.dtype == np.int64 and r.dtype == np.int64
    assert np.array_equal(t, [1, 2, 3, 1, 2, 3])
    assert np.array_equal(r, [1, 1, 2, 2, 3, 3])

def _t2():
    t, r = solve(np.array([7, 8], dtype=np.int64), 0)
    assert isinstance(t, np.ndarray) and isinstance(r, np.ndarray)
    assert t.shape == (0,) and r.shape == (0,)

def _t3():
    t, r = solve(np.array([], dtype=np.int64), 3)
    assert isinstance(t, np.ndarray) and isinstance(r, np.ndarray)
    assert t.shape == (0,) and r.shape == (0,)

__sp_check("Повтор [1, 2, 3] 2 раза", _t1)
__sp_check("Нулевой повтор reps=0", _t2)
__sp_check("Пустой исходный массив", _t3)`,
    sampleCases: [
      {
        label: 'Повтор 2 раза',
        input: 'solve(np.array([1, 2, 3]), 2)',
        expected: '(array([1, 2, 3, 1, 2, 3]), array([1, 1, 2, 2, 3, 3]))',
      },
      {
        label: 'Ноль повторов',
        input: 'solve(np.array([7, 8]), 0)',
        expected: '(array([], dtype=int64), array([], dtype=int64))',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, reps: int) -> tuple[np.ndarray, np.ndarray]:
    a = np.asarray(arr, dtype=np.int64)
    k = max(0, reps)
    return (np.tile(a, k), np.repeat(a, k))`,
  },
  {
    id: 'np100-037',
    num: 37,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Координатная сетка через meshgrid',
    prompt:
      'Напишите функцию solve(x, y), которая по двум 1D векторам x (длины nx) и y (длины ny) строит координатную сетку в декартовом режиме indexing="xy" и возвращает пару (X, Y) матриц формы (ny, nx) типа np.float64. В X значения x идут вдоль строк, а в Y значения y идут вдоль столбцов.',
    hint: 'Передайте массивы np.float64 в np.meshgrid(vx, vy, indexing="xy").',
    explanation:
      'Режим indexing="xy" удобен для построения графиков 2D функций, тепловых карт и контурных линий, где первая координата x откладывается по горизонтали.',
    starterCode: `import numpy as np

def solve(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([1, 2, 3])
    y = np.array([10, 20])
    res = solve(x, y)
    assert isinstance(res, tuple) and len(res) == 2
    gx, gy = res
    assert isinstance(gx, np.ndarray) and isinstance(gy, np.ndarray)
    assert gx.shape == (2, 3) and gy.shape == (2, 3)
    assert gx.dtype == np.float64 and gy.dtype == np.float64
    assert np.allclose(gx, [[1.0, 2.0, 3.0], [1.0, 2.0, 3.0]])
    assert np.allclose(gy, [[10.0, 10.0, 10.0], [20.0, 20.0, 20.0]])

def _t2():
    gx, gy = solve(np.array([5.0]), np.array([-1.0, 0.0, 1.0]))
    assert isinstance(gx, np.ndarray) and gx.shape == (3, 1) and gy.shape == (3, 1)

def _t3():
    gx, gy = solve(np.array([]), np.array([1.0, 2.0]))
    assert isinstance(gx, np.ndarray) and gx.shape == (2, 0) and gy.shape == (2, 0)

__sp_check("Сетка 2x3 (nx=3, ny=2)", _t1)
__sp_check("Один столбец x", _t2)
__sp_check("Пустой вектор x", _t3)`,
    sampleCases: [
      {
        label: 'Сетка 2 на 3',
        input: 'solve(np.array([1, 2, 3]), np.array([10, 20]))',
        expected: '(array([[1., 2., 3.], [1., 2., 3.]]), array([[10., 10., 10.], [20., 20., 20.]]))',
      },
      {
        label: 'Один x, три y',
        input: 'solve(np.array([5.0]), np.array([-1.0, 0.0, 1.0]))',
        expected: '(array([[5.], [5.], [5.]]), array([[-1.], [ 0.], [ 1.]]))',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    vx = np.asarray(x, dtype=np.float64)
    vy = np.asarray(y, dtype=np.float64)
    return np.meshgrid(vx, vy, indexing='xy')`,
  },
  {
    id: 'np100-038',
    num: 38,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Координаты максимума в 2D матрице',
    prompt:
      'Напишите функцию solve(mat), которая находит координаты (row, col) максимального элемента в непустой 2D матрице mat. При нескольких одинаковых максимумах верните первый в построчном обходе. Результат верните как кортеж из двух обычных Python int.',
    hint: 'Передайте плоский индекс np.argmax(a) и форму a.shape в np.unravel_index.',
    explanation:
      'В отличие от ручного деления через // и %, функция np.unravel_index работает для массивов любой размерности (хоть 3D тензоров картинок).',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> tuple[int, int]:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1.0, 7.0, 3.0], [9.5, 4.0, 9.5]])
    res = solve(m)
    assert isinstance(res, tuple) and len(res) == 2
    assert type(res[0]) is int and type(res[1]) is int
    assert res == (1, 0)

def _t2():
    m = np.array([[-10, -3, -5]])
    res = solve(m)
    assert isinstance(res, tuple) and res == (0, 1)

def _t3():
    m = np.array([[42.0]])
    res = solve(m)
    assert isinstance(res, tuple) and res == (0, 0)

__sp_check("Повтор максимума и типы int", _t1)
__sp_check("Отрицательные числа в одной строке", _t2)
__sp_check("Матрица 1x1", _t3)`,
    sampleCases: [
      {
        label: 'Матрица 2x3',
        input: 'solve(np.array([[1, 7, 3], [9.5, 4, 9.5]]))',
        expected: '(1, 0)',
      },
      {
        label: 'Отрицательные значения',
        input: 'solve(np.array([[-10, -3, -5]]))',
        expected: '(0, 1)',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> tuple[int, int]:
    a = np.asarray(mat)
    r, c = np.unravel_index(np.argmax(a), a.shape)
    return (int(r), int(c))`,
  },
  {
    id: 'np100-039',
    num: 39,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Блочно-диагональная матрица из двух блоков',
    prompt:
      'Напишите функцию solve(a, b), которая собирает из двух 2D матриц a формы (r1, c1) и b формы (r2, c2) блочно-диагональную матрицу типа np.float64 формы (r1 + r2, c1 + c2), где a стоит в левом верхнем углу, b в правом нижнем, а оставшиеся два блока заполнены нулями.',
    hint: 'Удобно собрать её одним вызовом np.block([[a, z12], [z21, b]]) с нулевыми матрицами подходящих размеров.',
    explanation:
      'Блочно-диагональные матрицы регулярно встречаются в графах из несвязанных компонент, линейных системах и составных матрицах признаков.',
    starterCode: `import numpy as np

def solve(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([[1, 2], [3, 4]])
    b = np.array([[5, 6, 7]])
    res = solve(a, b)
    exp = np.array([
        [1., 2., 0., 0., 0.],
        [3., 4., 0., 0., 0.],
        [0., 0., 5., 6., 7.],
    ])
    assert isinstance(res, np.ndarray)
    assert res.shape == (3, 5) and res.dtype == np.float64
    assert np.allclose(res, exp)

def _t2():
    a = np.array([[9.0]])
    b = np.array([[8.0]])
    res = solve(a, b)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[9.0, 0.0], [0.0, 8.0]])

def _t3():
    a = np.empty((0, 2), dtype=np.float64)
    b = np.array([[1.0, 2.0]])
    res = solve(a, b)
    assert isinstance(res, np.ndarray)
    assert res.shape == (1, 4) and np.allclose(res, [[0.0, 0.0, 1.0, 2.0]])

__sp_check("Прямоугольные блоки 2x2 и 1x3", _t1)
__sp_check("Два блока 1x1", _t2)
__sp_check("Блок с нулевым числом строк", _t3)`,
    sampleCases: [
      {
        label: 'Блоки 2x2 и 1x3',
        input: 'solve(np.array([[1, 2], [3, 4]]), np.array([[5, 6, 7]]))',
        expected: 'array([[1., 2., 0., 0., 0.], [3., 4., 0., 0., 0.], [0., 0., 5., 6., 7.]])',
      },
      {
        label: 'Блоки 1x1',
        input: 'solve(np.array([[9]]), np.array([[8]]))',
        expected: 'array([[9., 0.], [0., 8.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    ma = np.asarray(a, dtype=np.float64)
    mb = np.asarray(b, dtype=np.float64)
    r1, c1 = ma.shape
    r2, c2 = mb.shape
    return np.block([
        [ma, np.zeros((r1, c2), dtype=np.float64)],
        [np.zeros((r2, c1), dtype=np.float64), mb],
    ])`,
  },
  {
    id: 'np100-040',
    num: 40,
    chapter: 'np-ch4',
    difficulty: 'mid',
    title: 'Циклический сдвиг элементов',
    prompt:
      'Напишите функцию solve(arr, shift), которая циклически сдвигает элементы 1D массива arr вправо на shift позиций (при отрицательном shift - влево). Верните новый массив с тем же dtype, не меняя arr.',
    hint: 'В NumPy циклический сдвиг делает функция np.roll(arr, shift).',
    explanation:
      'В отличие от сдвига со срезами и заполнением NaN, np.roll переносит вылетевшие с конца элементы в начало, что пригодится для периодических границ и временных признаков.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, shift: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([10, 20, 30, 40, 50], dtype=np.int64)
    snap = a.copy()
    res = solve(a, 2)
    assert isinstance(res, np.ndarray) and res.dtype == np.int64
    assert np.array_equal(res, [40, 50, 10, 20, 30])
    assert np.array_equal(a, snap)

def _t2():
    a = np.array([1.0, 2.0, 3.0, 4.0])
    res_left = solve(a, -1)
    res_big = solve(a, 6)
    assert isinstance(res_left, np.ndarray) and np.allclose(res_left, [2.0, 3.0, 4.0, 1.0])
    assert np.allclose(res_big, [3.0, 4.0, 1.0, 2.0])

def _t3():
    empty = np.array([], dtype=np.float64)
    res = solve(empty, 3)
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float64

__sp_check("Сдвиг вправо на 2", _t1)
__sp_check("Отрицательный и большой сдвиг", _t2)
__sp_check("Пустой массив", _t3)`,
    sampleCases: [
      {
        label: 'Вправо на 2',
        input: 'solve(np.array([10, 20, 30, 40, 50]), 2)',
        expected: 'array([40, 50, 10, 20, 30])',
      },
      {
        label: 'Влево на 1',
        input: 'solve(np.array([1, 2, 3, 4]), -1)',
        expected: 'array([2, 3, 4, 1])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, shift: int) -> np.ndarray:
    return np.roll(np.asarray(arr), shift)`,
  },

  // Глава 5 (np-ch5): Broadcasting без циклов
  {
    id: 'np100-041',
    num: 41,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Таблица умножения без циклов',
    prompt:
      'Напишите функцию solve(n), которая без циклов строит квадратную таблицу умножения размера n x n типа np.int64, где на позиции [i, j] (для i, j от 0 до n - 1) записано (i + 1) * (j + 1). При n <= 0 верните матрицу формы (0, 0).',
    hint: 'Возьмите вектор v = np.arange(1, max(0, n) + 1, dtype=np.int64) и перемножьте v[:, None] * v[None, :].',
    explanation:
      'Внешнее произведение столбца (n, 1) на строку (1, n) через broadcasting превращает пару 1D осей в полную матрицу без единого цикла for.',
    starterCode: `import numpy as np

def solve(n: int) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(3)
    exp = np.array([[1, 2, 3], [2, 4, 6], [3, 6, 9]], dtype=np.int64)
    assert isinstance(res, np.ndarray)
    assert res.shape == (3, 3) and res.dtype == np.int64
    assert np.array_equal(res, exp)

def _t2():
    res = solve(1)
    assert isinstance(res, np.ndarray) and np.array_equal(res, np.array([[1]], dtype=np.int64))

def _t3():
    res = solve(0)
    assert isinstance(res, np.ndarray) and res.shape == (0, 0) and res.dtype == np.int64

__sp_check("Таблица умножения 3x3", _t1)
__sp_check("Размер 1x1", _t2)
__sp_check("Нулевой размер", _t3)`,
    sampleCases: [
      {
        label: 'Таблица 3 на 3',
        input: 'solve(3)',
        expected: 'array([[1, 2, 3], [2, 4, 6], [3, 6, 9]])',
      },
      {
        label: 'Размер 1 на 1',
        input: 'solve(1)',
        expected: 'array([[1]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(n: int) -> np.ndarray:
    v = np.arange(1, max(0, n) + 1, dtype=np.int64)
    return v[:, None] * v[None, :]`,
  },
  {
    id: 'np100-042',
    num: 42,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Центрирование строк матрицы',
    prompt:
      'Напишите функцию solve(mat), которая вычитает из каждой строки 2D матрицы mat её среднее по этой строке и возвращает результат типа np.float64. Исходную матрицу не меняйте. Для пустой матрицы (когда число строк или столбцов равно 0) верните пустую матрицу той же формы без предупреждений.',
    hint: 'Используйте axis=1 и keepdims=True: a - a.mean(axis=1, keepdims=True) после проверки a.size == 0.',
    explanation:
      'Параметр keepdims=True сохраняет форму столбца (n, 1) вместо плоского вектора (n,), без него broadcasting попытался бы вычесть средние из столбцов и сломался на квадратной матрице.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1.0, 2.0, 3.0], [10.0, 20.0, 30.0]])
    snap = m.copy()
    res = solve(m)
    exp = np.array([[-1.0, 0.0, 1.0], [-10.0, 0.0, 10.0]])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, exp)
    assert np.array_equal(m, snap)

def _t2():
    sq = np.array([[2.0, 4.0], [10.0, 20.0]])
    res = solve(sq)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[-1.0, 1.0], [-5.0, 5.0]])

def _t3():
    empty = np.empty((0, 3), dtype=np.float64)
    res = solve(empty)
    assert isinstance(res, np.ndarray) and res.shape == (0, 3)

__sp_check("Матрица 2x3 и защита оригинала", _t1)
__sp_check("Квадратная матрица 2x2 (проверка keepdims)", _t2)
__sp_check("Пустая матрица (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'Две строки',
        input: 'solve(np.array([[1, 2, 3], [10, 20, 30]]))',
        expected: 'array([[ -1.,   0.,   1.], [-10.,   0.,  10.]])',
      },
      {
        label: 'Квадратная матрица',
        input: 'solve(np.array([[2, 4], [10, 20]]))',
        expected: 'array([[-1.,  1.], [-5.,  5.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    a = np.asarray(mat, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    return a - a.mean(axis=1, keepdims=True)`,
  },
  {
    id: 'np100-043',
    num: 43,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Центрирование столбцов матрицы',
    prompt:
      'Напишите функцию solve(mat), которая вычитает из каждого столбца 2D матрицы mat его среднее значение и возвращает результат типа np.float64. Исходную матрицу не меняйте. Для пустой матрицы верните копию той же формы без предупреждений.',
    hint: 'Примените a - a.mean(axis=0, keepdims=True) после проверки a.size == 0.',
    explanation:
      'Среднее по axis=0 сжимает строки и оставляет строку формы (1, m), которая через broadcasting вычитается из каждого объекта таблицы признаков.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[1.0, 10.0], [3.0, 20.0], [5.0, 30.0]])
    snap = m.copy()
    res = solve(m)
    exp = np.array([[-2.0, -10.0], [0.0, 0.0], [2.0, 10.0]])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, exp)
    assert np.array_equal(m, snap)

def _t2():
    m = np.array([[4.0, 7.0]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and np.allclose(res, [[0.0, 0.0]])

def _t3():
    empty = np.empty((2, 0), dtype=np.float64)
    res = solve(empty)
    assert isinstance(res, np.ndarray) and res.shape == (2, 0)

__sp_check("Три строки, два признака", _t1)
__sp_check("Одна строка -> нули", _t2)
__sp_check("Пустая матрица (2, 0)", _t3)`,
    sampleCases: [
      {
        label: 'Таблица 3x2',
        input: 'solve(np.array([[1, 10], [3, 20], [5, 30]]))',
        expected: 'array([[ -2., -10.], [  0.,   0.], [  2.,  10.]])',
      },
      {
        label: 'Одна строка',
        input: 'solve(np.array([[4.0, 7.0]]))',
        expected: 'array([[0., 0.]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    a = np.asarray(mat, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    return a - a.mean(axis=0, keepdims=True)`,
  },
  {
    id: 'np100-044',
    num: 44,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Min-max нормировка по столбцам',
    prompt:
      'Напишите функцию solve(mat), которая масштабирует каждый столбец 2D матрицы mat в отрезок [0.0, 1.0] по формуле (x - col_min) / (col_max - col_min). Если в столбце все значения одинаковые (размах равен 0), замените весь такой столбец на 0.0 без NaN. Для пустой матрицы верните копию той же формы типа np.float64.',
    hint: 'Посчитайте mn = a.min(axis=0, keepdims=True) и span = a.max(axis=0, keepdims=True) - mn, затем обработайте span == 0 через np.where.',
    explanation:
      'Подмена нулевого знаменателя через safe = np.where(span == 0, 1.0, span) убирает предупреждение деления на ноль даже внутри ветвей np.where, которые вычисляются целиком.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[0.0, 10.0], [5.0, 20.0], [10.0, 40.0]])
    res = solve(m)
    exp = np.array([[0.0, 0.0], [0.5, 1.0 / 3.0], [1.0, 1.0]])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, exp)

def _t2():
    m = np.array([[3.0, 1.0], [3.0, 5.0], [3.0, 9.0]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and not np.isnan(res).any()
    assert np.allclose(res, [[0.0, 0.0], [0.0, 0.5], [0.0, 1.0]])

def _t3():
    empty = np.empty((0, 2), dtype=np.float64)
    res = solve(empty)
    assert isinstance(res, np.ndarray) and res.shape == (0, 2)

__sp_check("Обычная min-max нормировка столбцов", _t1)
__sp_check("Константный столбец без NaN", _t2)
__sp_check("Пустая матрица (0, 2)", _t3)`,
    sampleCases: [
      {
        label: 'Два разных столбца',
        input: 'solve(np.array([[0, 10], [5, 20], [10, 40]]))',
        expected: 'array([[0.        , 0.        ], [0.5       , 0.33333333], [1.        , 1.        ]])',
      },
      {
        label: 'Первый столбец константный',
        input: 'solve(np.array([[3, 1], [3, 5], [3, 9]]))',
        expected: 'array([[0. , 0. ], [0. , 0.5], [0. , 1. ]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    a = np.asarray(mat, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    mn = a.min(axis=0, keepdims=True)
    span = a.max(axis=0, keepdims=True) - mn
    safe = np.where(span == 0.0, 1.0, span)
    return np.where(span == 0.0, 0.0, (a - mn) / safe)`,
  },
  {
    id: 'np100-045',
    num: 45,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Попарные евклидовы расстояния',
    prompt:
      'Напишите функцию solve(X, Y) без циклов Python. На вход приходят матрицы X формы (n, d) и Y формы (m, d). Верните матрицу D формы (n, m) типа np.float64, где D[i, j] равно евклидову расстоянию между векторами X[i] и Y[j].',
    hint: 'Разность a[:, None, :] - b[None, :, :] имеет форму (n, m, d); сложите квадраты по axis=2 и возьмите квадратный корень.',
    explanation:
      'Трёхмерный broadcasting (n, 1, d) - (1, m, d) вычисляет все пары разностей сразу и лежит в основе kNN, k-means и радиальных ядер.',
    starterCode: `import numpy as np

def solve(X: np.ndarray, Y: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    X = np.array([[0.0, 0.0], [3.0, 4.0]])
    Y = np.array([[0.0, 0.0], [0.0, 4.0], [3.0, 0.0]])
    res = solve(X, Y)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert res.shape == (2, 3)
    assert np.allclose(res, [[0.0, 4.0, 3.0], [5.0, 3.0, 4.0]])

def _t2():
    X = np.array([[1.0, 2.0, 3.0], [-1.0, 0.0, 1.0]])
    Y = np.array([[1.0, 2.0, 3.0]])
    res = solve(X, Y)
    assert isinstance(res, np.ndarray) and res.shape == (2, 1)
    assert np.allclose(res, [[0.0], [np.sqrt(12.0)]])

def _t3():
    X = np.zeros((0, 3))
    Y = np.ones((2, 3))
    res = solve(X, Y)
    assert isinstance(res, np.ndarray) and res.shape == (0, 2) and res.dtype == np.float64

__sp_check("Матрица расстояний 2x3", _t1)
__sp_check("Трёхмерные векторы", _t2)
__sp_check("Пустой батч X", _t3)`,
    sampleCases: [
      {
        label: 'Прямоугольный треугольник 3-4-5',
        input: 'solve(np.array([[0, 0], [3, 4]]), np.array([[0, 0], [0, 4], [3, 0]]))',
        expected: 'array([[0., 4., 3.], [5., 3., 4.]])',
      },
      {
        label: 'Пустой X',
        input: 'solve(np.zeros((0, 3)), np.ones((2, 3)))',
        expected: 'array([], shape=(0, 2), dtype=float64)',
      },
    ],
    solutionCode: `import numpy as np

def solve(X: np.ndarray, Y: np.ndarray) -> np.ndarray:
    a = np.asarray(X, dtype=np.float64)
    b = np.asarray(Y, dtype=np.float64)
    diff = a[:, None, :] - b[None, :, :]
    return np.sqrt(np.sum(diff * diff, axis=2))`,
  },
  {
    id: 'np100-046',
    num: 46,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Ближайшее значение для каждого запроса',
    prompt:
      'Напишите функцию solve(arr, targets) без циклов. Даны непустой 1D массив значений arr и 1D массив запросов targets (может быть пустым). Для каждого элемента t из targets найдите ближайшее к нему значение из arr по минимуму |arr - t| (при равном расстоянии берите первый по порядку элемент arr). Верните 1D массив типа np.float64.',
    hint: 'Матрица расстояний np.abs(a[None, :] - t[:, None]) имеет форму (len(targets), len(arr)); найдите индексы через .argmin(axis=1) и выберите a[idx].',
    explanation:
      'Комбинация broadcasting и argmin по оси словаря мгновенно находит ближайшие центры бинов, уровни квантования или якоря для всего батча запросов сразу.',
    starterCode: `import numpy as np

def solve(arr: np.ndarray, targets: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    a = np.array([10.0, 2.0, 6.0])
    t = np.array([5.5, 9.0, 1.0])
    res = solve(a, t)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [6.0, 10.0, 2.0])

def _t2():
    a = np.array([10.0, 2.0])
    t = np.array([6.0])
    res = solve(a, t)
    assert isinstance(res, np.ndarray) and np.allclose(res, [10.0])

def _t3():
    a = np.array([1.0, 2.0, 3.0])
    t = np.array([])
    res = solve(a, t)
    assert isinstance(res, np.ndarray) and res.shape == (0,) and res.dtype == np.float64

__sp_check("Несколько запросов", _t1)
__sp_check("Ничья по расстоянию (берём первый)", _t2)
__sp_check("Пустой список запросов", _t3)`,
    sampleCases: [
      {
        label: 'Три запроса',
        input: 'solve(np.array([10, 2, 6]), np.array([5.5, 9.0, 1.0]))',
        expected: 'array([ 6., 10.,  2.])',
      },
      {
        label: 'Равное расстояние',
        input: 'solve(np.array([10, 2]), np.array([6.0]))',
        expected: 'array([10.])',
      },
    ],
    solutionCode: `import numpy as np

def solve(arr: np.ndarray, targets: np.ndarray) -> np.ndarray:
    a = np.asarray(arr, dtype=np.float64)
    t = np.asarray(targets, dtype=np.float64)
    if t.size == 0:
        return np.empty(0, dtype=np.float64)
    idx = np.abs(a[None, :] - t[:, None]).argmin(axis=1)
    return a[idx]`,
  },
  {
    id: 'np100-047',
    num: 47,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Матрица Коши через broadcasting',
    prompt:
      'Напишите функцию solve(x, y), которая по двум 1D массивам x (длины n) и y (длины m) строит матрицу Коши C формы (n, m) типа np.float64, где C[i, j] = 1.0 / (x[i] - y[j]). Гарантируется, что все разности x[i] - y[j] не равны нулю.',
    hint: 'Поделите 1.0 на разность столбца и строки: 1.0 / (vx[:, None] - vy[None, :]).',
    explanation:
      'Классическая матрица Коши из NumPy-100 показывает силу осей None (newaxis): вместо вложенных циклов получается одна лаконичная формула.',
    starterCode: `import numpy as np

def solve(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    x = np.array([2.0, 4.0])
    y = np.array([1.0, 0.0, -1.0])
    res = solve(x, y)
    exp = np.array([[1.0, 0.5, 1.0 / 3.0], [1.0 / 3.0, 0.25, 0.2]])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert res.shape == (2, 3) and np.allclose(res, exp)

def _t2():
    res = solve(np.array([5]), np.array([3]))
    assert isinstance(res, np.ndarray) and res.shape == (1, 1) and np.allclose(res, [[0.5]])

def _t3():
    res = solve(np.array([]), np.array([1.0, 2.0]))
    assert isinstance(res, np.ndarray) and res.shape == (0, 2) and res.dtype == np.float64

__sp_check("Матрица 2x3", _t1)
__sp_check("Один элемент", _t2)
__sp_check("Пустой x -> (0, 2)", _t3)`,
    sampleCases: [
      {
        label: 'Векторы длины 2 и 3',
        input: 'solve(np.array([2, 4]), np.array([1, 0, -1]))',
        expected: 'array([[1.        , 0.5       , 0.33333333], [0.33333333, 0.25      , 0.2       ]])',
      },
      {
        label: 'Два скаляра',
        input: 'solve(np.array([5]), np.array([3]))',
        expected: 'array([[0.5]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    vx = np.asarray(x, dtype=np.float64)
    vy = np.asarray(y, dtype=np.float64)
    return 1.0 / (vx[:, None] - vy[None, :])`,
  },
  {
    id: 'np100-048',
    num: 48,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'L2-нормировка строк с нулевыми строками',
    prompt:
      'Напишите функцию solve(mat), которая нормирует каждую ненулевую строку 2D матрицы mat по L2-норме (евклидова длина строки становится 1.0). Строки, состоящие целиком из нулей, нужно оставить нулевыми без NaN. Верните новый массив типа np.float64.',
    hint: 'Возьмите norms = np.linalg.norm(a, axis=1, keepdims=True) и через np.where замените нулевые нормы на безопасную единицу перед делением.',
    explanation:
      'После такой построчной нормировки матрицу эмбеддингов можно умножить саму на себя (X @ X.T) и сразу получить всю матрицу косинусных сходств.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.array([[3.0, 4.0], [0.0, 5.0]])
    snap = m.copy()
    res = solve(m)
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, [[0.6, 0.8], [0.0, 1.0]])
    assert np.array_equal(m, snap)

def _t2():
    m = np.array([[0.0, 0.0, 0.0], [1.0, 2.0, 2.0]])
    res = solve(m)
    assert isinstance(res, np.ndarray) and not np.isnan(res).any()
    assert np.allclose(res, [[0.0, 0.0, 0.0], [1.0 / 3.0, 2.0 / 3.0, 2.0 / 3.0]])

def _t3():
    empty = np.empty((0, 3), dtype=np.float64)
    res = solve(empty)
    assert isinstance(res, np.ndarray) and res.shape == (0, 3)

__sp_check("Ненулевые строки", _t1)
__sp_check("Нулевая строка без NaN", _t2)
__sp_check("Пустая матрица (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'С нулевой строкой',
        input: 'solve(np.array([[0, 0, 0], [1, 2, 2]]))',
        expected: 'array([[0.        , 0.        , 0.        ], [0.33333333, 0.66666667, 0.66666667]])',
      },
      {
        label: 'Обычная матрица',
        input: 'solve(np.array([[3, 4], [0, 5]]))',
        expected: 'array([[0.6, 0.8], [0. , 1. ]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray) -> np.ndarray:
    a = np.asarray(mat, dtype=np.float64)
    if a.size == 0:
        return a.copy()
    norms = np.linalg.norm(a, axis=1, keepdims=True)
    safe = np.where(norms == 0.0, 1.0, norms)
    return np.where(norms == 0.0, 0.0, a / safe)`,
  },
  {
    id: 'np100-049',
    num: 49,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Сдвиг матрицы на строковый и столбцовый векторы',
    prompt:
      'Напишите функцию solve(mat, row_bias, col_bias), которая к каждому элементу mat[i, j] матрицы формы (n, m) прибавляет row_bias[i] + col_bias[j], где row_bias имеет длину n, а col_bias - длину m. Исходные массивы не меняйте, верните результат типа np.float64.',
    hint: 'Выровняйте векторы осями None: m + r[:, None] + c[None, :].',
    explanation:
      'Прибавление строкового и столбцового смещений через broadcasting заменяет явное размножение матриц в рекомендательных системах (user bias + item bias) и таблицах внимания.',
    starterCode: `import numpy as np

def solve(mat: np.ndarray, row_bias: np.ndarray, col_bias: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    m = np.zeros((2, 3))
    r = np.array([10.0, 20.0])
    c = np.array([1.0, 2.0, 3.0])
    snap = m.copy()
    res = solve(m, r, c)
    exp = np.array([[11.0, 12.0, 13.0], [21.0, 22.0, 23.0]])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert np.allclose(res, exp)
    assert np.array_equal(m, snap)

def _t2():
    m = np.array([[1, -1], [2, -2]])
    res = solve(m, np.array([0.5, -0.5]), np.array([10.0, 20.0]))
    assert isinstance(res, np.ndarray) and np.allclose(res, [[11.5, 19.5], [11.5, 17.5]])

def _t3():
    m = np.empty((0, 3))
    res = solve(m, np.array([]), np.array([1.0, 2.0, 3.0]))
    assert isinstance(res, np.ndarray) and res.shape == (0, 3) and res.dtype == np.float64

__sp_check("Внешняя сумма на нулевой матрице", _t1)
__sp_check("Добавление к ненулевой матрице 2x2", _t2)
__sp_check("Пустая матрица (0, 3)", _t3)`,
    sampleCases: [
      {
        label: 'Сдвиг нулевой матрицы',
        input: 'solve(np.zeros((2, 3)), np.array([10, 20]), np.array([1, 2, 3]))',
        expected: 'array([[11., 12., 13.], [21., 22., 23.]])',
      },
      {
        label: 'Ненулевая матрица',
        input: 'solve(np.array([[1, -1], [2, -2]]), np.array([0.5, -0.5]), np.array([10, 20]))',
        expected: 'array([[11.5, 19.5], [11.5, 17.5]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(mat: np.ndarray, row_bias: np.ndarray, col_bias: np.ndarray) -> np.ndarray:
    m = np.asarray(mat, dtype=np.float64)
    r = np.asarray(row_bias, dtype=np.float64)
    c = np.asarray(col_bias, dtype=np.float64)
    return m + r[:, None] + c[None, :]`,
  },
  {
    id: 'np100-050',
    num: 50,
    chapter: 'np-ch5',
    difficulty: 'mid',
    title: 'Карта расстояний от точки на сетке',
    prompt:
      'Напишите функцию solve(h, w, cy, cx) без циклов, которая строит 2D карту расстояний формы (h, w) типа np.float64: в клетке [i, j] записано евклидово расстояние sqrt((i - cy)^2 + (j - cx)^2) от точки (cy, cx) до (i, j), где i от 0 до h - 1, j от 0 до w - 1. Отрицательные h или w замените на 0.',
    hint: 'Выстройте оси yi = np.arange(max(0, h), dtype=np.float64)[:, None] и xj = np.arange(max(0, w), dtype=np.float64)[None, :] и передайте их разности с cy, cx в np.hypot.',
    explanation:
      'Карта расстояний до центра на сетке нужна для круговых масок в компьютерном зрении, гауссовых ядер и сглаживания частотных спектров.',
    starterCode: `import numpy as np

def solve(h: int, w: int, cy: float, cx: float) -> np.ndarray:
    # ваш код
    pass`,
    testCode: `import numpy as np

def _t1():
    res = solve(3, 3, 1.0, 1.0)
    s2 = np.sqrt(2.0)
    exp = np.array([
        [s2, 1.0, s2],
        [1.0, 0.0, 1.0],
        [s2, 1.0, s2],
    ])
    assert isinstance(res, np.ndarray) and res.dtype == np.float64
    assert res.shape == (3, 3) and np.allclose(res, exp)

def _t2():
    res = solve(4, 5, 0.0, 0.0)
    assert isinstance(res, np.ndarray) and res.shape == (4, 5)
    assert np.isclose(res[3, 4], 5.0)
    assert np.isclose(res[0, 0], 0.0)

def _t3():
    res = solve(0, 4, 1.0, 1.0)
    assert isinstance(res, np.ndarray) and res.shape == (0, 4) and res.dtype == np.float64

__sp_check("Сетка 3x3 с центром (1, 1)", _t1)
__sp_check("Египетский треугольник на (3, 4)", _t2)
__sp_check("Пустая высота h=0", _t3)`,
    sampleCases: [
      {
        label: 'Сетка 3x3 от центра (1, 1)',
        input: 'solve(3, 3, 1.0, 1.0)',
        expected: 'array([[1.41421356, 1.        , 1.41421356], [1.        , 0.        , 1.        ], [1.41421356, 1.        , 1.41421356]])',
      },
      {
        label: 'Сетка 2x3 от угла (0, 0)',
        input: 'solve(2, 3, 0.0, 0.0)',
        expected: 'array([[0.        , 1.        , 2.        ], [1.        , 1.41421356, 2.23606798]])',
      },
    ],
    solutionCode: `import numpy as np

def solve(h: int, w: int, cy: float, cx: float) -> np.ndarray:
    yi = np.arange(max(0, h), dtype=np.float64)[:, None]
    xj = np.arange(max(0, w), dtype=np.float64)[None, :]
    return np.hypot(yi - cy, xj - cx)`,
  },
];
