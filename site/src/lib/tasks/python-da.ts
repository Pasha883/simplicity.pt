import type { BankTask } from '../task-bank-types';

export const TASKS_PYTHON_DA: BankTask[] = [
  // Урок 1 — Python для данных: списки, словари и lambda
  {
    id: 'pda-01',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Частотный словарь без Counter',
    prompt:
      'Напишите функцию word_counts(words). На вход приходит список строк. Уберите пробелы по краям через strip(), приведите слова к нижнему регистру, отбросьте пустые строки и верните словарь {слово: сколько раз встретилось}.',
    hint: 'Удобно обновлять словарь через counts[w] = counts.get(w, 0) + 1 после проверки if not w: continue.',
    explanation:
      'Такой проход за O(n) превращает грязный список тегов или запросов в чистый частотный словарь без лишних импортов.',
    source: 'Курс «Анализ данных на Python» · Урок 1',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '1-python-dlya-dannyh', label: 'Урок 1 · Python' },
    code: {
      packages: [],
      starterCode: `def word_counts(words: list[str]) -> dict[str, int]:
    # ваш код
    pass`,
      testCode: `def _t1():
    res = word_counts(["Cat", "dog", " cat ", ""])
    assert res == {"cat": 2, "dog": 1}, f"Ожидалось {{'cat': 2, 'dog': 1}}, получили {res}"

def _t2():
    res = word_counts([" ", "\\t", "\\n", ""])
    assert res == {}, f"Пустые строки должны отбрасываться, получили {res}"

def _t3():
    res = word_counts([])
    assert res == {}, f"На пустом списке ждём {{}}, получили {res}"

def _t4():
    res = word_counts(["ML", "ml", "Ml", "Data", "data "])
    assert res == {"ml": 3, "data": 2}, f"Ожидалось {{'ml': 3, 'data': 2}}, получили {res}"

__sp_check("Обычный список с пробелами и регистром", _t1)
__sp_check("Только пустые и пробельные строки", _t2)
__sp_check("Пустой список", _t3)
__sp_check("Разный регистр нескольких слов", _t4)`,
      sampleCases: [
        {
          label: 'Базовый пример',
          input: 'word_counts(["Cat", "dog", " cat ", ""])',
          expected: '{"cat": 2, "dog": 1}',
        },
        {
          label: 'Пустые строки',
          input: 'word_counts([" ", "\\t"])',
          expected: '{}',
        },
      ],
      solutionCode: `def word_counts(words: list[str]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for raw in words:
        w = raw.strip().lower()
        if not w:
            continue
        counts[w] = counts.get(w, 0) + 1
    return counts`,
    },
  },
  {
    id: 'pda-02',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Топ-k студентов с тай-брейком',
    prompt:
      'Напишите функцию top_students(records, k), где records — список пар (name, score). Верните список имён первых k участников: сначала больше score, а при равенстве баллов — имя по алфавиту (A–Z). Если k <= 0, верните [].',
    hint: 'В key для sorted удобно вернуть кортеж (-score, name): минус развернёт баллы по убыванию, а строки пойдут по возрастанию.',
    explanation:
      'Кортеж (-item[1], item[0]) решает разнонаправленную сортировку в одну строчку и не портит исходный список records.',
    source: 'Курс «Анализ данных на Python» · Урок 1',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '1-python-dlya-dannyh', label: 'Урок 1 · Python' },
    code: {
      packages: [],
      starterCode: `def top_students(records: list[tuple[str, int]], k: int) -> list[str]:
    # ваш код
    pass`,
      testCode: `def _t1():
    res = top_students([("Boris", 90), ("Anna", 90), ("Zoe", 95), ("Max", 80)], 2)
    assert res == ["Zoe", "Anna"], f"Ожидалось ['Zoe', 'Anna'], получили {res}"

def _t2():
    res = top_students([("Boris", 90), ("Anna", 90)], 5)
    assert res == ["Anna", "Boris"], f"При равных баллах имя идёт по алфавиту: {res}"

def _t3():
    assert top_students([("Zoe", 95)], 0) == []
    assert top_students([("Zoe", 95)], -3) == []

def _t4():
    res = top_students([("A", -5), ("B", -1), ("C", -5)], 3)
    assert res == ["B", "A", "C"], f"Отрицательные баллы сломались: {res}"

__sp_check("Тай-брейк при равенстве баллов", _t1)
__sp_check("k больше длины списка", _t2)
__sp_check("k <= 0 возвращает []", _t3)
__sp_check("Отрицательные баллы", _t4)`,
      sampleCases: [
        {
          label: 'Равный балл (тай-брейк)',
          input: 'top_students([("Boris", 90), ("Anna", 90), ("Zoe", 95)], 2)',
          expected: '["Zoe", "Anna"]',
        },
        {
          label: 'Нулевой лимит',
          input: 'top_students([("Zoe", 95)], 0)',
          expected: '[]',
        },
      ],
      solutionCode: `def top_students(records: list[tuple[str, int]], k: int) -> list[str]:
    if k <= 0:
        return []
    ordered = sorted(records, key=lambda item: (-item[1], item[0]))
    return [name for name, _ in ordered[:k]]`,
    },
  },
  {
    id: 'pda-03',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Скользящее среднее за один проход',
    prompt:
      'Напишите функцию moving_avg(xs, w). Для списка чисел xs и ширины окна w верните список средних значений по каждому подряд идущему окну длины w. Если w <= 0 или w > len(xs), верните [].',
    hint: 'Посчитайте сумму первого окна sum(xs[:w]), а дальше на каждом шаге прибавляйте xs[i] и вычитайте xs[i - w].',
    explanation:
      'Поддержание бегущей суммы сокращает работу с O(n·w) до O(n), даже если окно занимает половину длинного ряда.',
    source: 'Курс «Анализ данных на Python» · Урок 1',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '1-python-dlya-dannyh', label: 'Урок 1 · Python' },
    code: {
      packages: [],
      starterCode: `def moving_avg(xs: list[float], w: int) -> list[float]:
    # ваш код
    pass`,
      testCode: `def _t1():
    res = moving_avg([1, 2, 3, 4, 5], 3)
    assert len(res) == 3 and all(abs(a - b) < 1e-9 for a, b in zip(res, [2.0, 3.0, 4.0])), res

def _t2():
    assert moving_avg([10, 20, 30], 1) == [10.0, 20.0, 30.0]
    assert moving_avg([10, 20, 30], 3) == [20.0]

def _t3():
    assert moving_avg([1, 2], 3) == []
    assert moving_avg([1, 2], 0) == []
    assert moving_avg([], 2) == []

def _t4():
    res = moving_avg([0.5, 1.5, 2.5, 3.5], 2)
    assert len(res) == 3 and all(abs(a - b) < 1e-9 for a, b in zip(res, [1.0, 2.0, 3.0])), res

__sp_check("Окно ширины 3", _t1)
__sp_check("Крайние окна w=1 и w=n", _t2)
__sp_check("Некорректное или слишком большое окно", _t3)
__sp_check("Дробные числа", _t4)`,
      sampleCases: [
        {
          label: 'Окно 3',
          input: 'moving_avg([1, 2, 3, 4, 5], 3)',
          expected: '[2.0, 3.0, 4.0]',
        },
        {
          label: 'Окно больше списка',
          input: 'moving_avg([1, 2], 5)',
          expected: '[]',
        },
      ],
      solutionCode: `def moving_avg(xs: list[float], w: int) -> list[float]:
    if w <= 0 or w > len(xs):
        return []
    win_sum = sum(xs[:w])
    res = [win_sum / w]
    for i in range(w, len(xs)):
        win_sum += xs[i] - xs[i - w]
        res.append(win_sum / w)
    return res`,
    },
  },

  // Урок 2 — NumPy: массивы, векторизация и маски
  {
    id: 'pda-04',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Клиппинг выбросов и z-нормировка',
    prompt:
      'Напишите функцию clip_and_norm(x, lo, hi) с помощью NumPy. Переведите список x в массив float, обрежьте значения в [lo, hi] через np.clip, а затем стандартизируйте: (arr - mean) / std. Если std == 0, верните нули той же длины. Результат верните как Python list[float].',
    hint: 'Проверьте arr.size == 0 до деления и std == 0.0 после clip; для возврата списка используйте .tolist().',
    explanation:
      'Сначала мы зажимаем экстремальные выбросы в [lo, hi], чтобы один аномальный пик не испортил среднее и разброс, и только потом нормируем.',
    source: 'Курс «Анализ данных на Python» · Урок 2',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '2-numpy-baza', label: 'Урок 2 · NumPy' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def clip_and_norm(x: list[float], lo: float, hi: float) -> list[float]:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    res = clip_and_norm([-100.0, 2.0, 4.0, 100.0], 0.0, 6.0)
    assert isinstance(res, list), f"Нужен list[float], получили {type(res).__name__}"
    s5 = np.sqrt(5.0)
    exp = [-3.0 / s5, -1.0 / s5, 1.0 / s5, 3.0 / s5]
    assert np.allclose(res, exp, atol=1e-7), f"Ожидалось {exp}, получили {res}"

def _t2():
    res = clip_and_norm([10.0, 20.0, 30.0], 0.0, 5.0)
    assert res == [0.0, 0.0, 0.0], f"При std == 0 ждём нули, получили {res}"

def _t3():
    assert clip_and_norm([], 0.0, 1.0) == []

def _t4():
    res = clip_and_norm([5.0], 0.0, 10.0)
    assert res == [0.0], f"Один элемент должен давать [0.0], получили {res}"

__sp_check("Клиппинг и z-нормировка", _t1)
__sp_check("Константный массив после обрезки", _t2)
__sp_check("Пустой вход", _t3)
__sp_check("Массив из одного числа", _t4)`,
      sampleCases: [
        {
          label: 'Выбросы обрезаны',
          input: 'clip_and_norm([-100, 2, 4, 100], 0, 6)',
          expected: '[-1.3416..., -0.4472..., 0.4472..., 1.3416...]',
        },
        {
          label: 'После клиппинга все равны',
          input: 'clip_and_norm([10, 20, 30], 0, 5)',
          expected: '[0.0, 0.0, 0.0]',
        },
      ],
      solutionCode: `import numpy as np

def clip_and_norm(x: list[float], lo: float, hi: float) -> list[float]:
    arr = np.asarray(x, dtype=float)
    if arr.size == 0:
        return []
    clipped = np.clip(arr, lo, hi)
    std = float(clipped.std())
    if std == 0.0:
        return [0.0] * arr.size
    return ((clipped - clipped.mean()) / std).tolist()`,
    },
  },
  {
    id: 'pda-05',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Булева маска с порогом без мутации',
    prompt:
      'Напишите функцию filter_and_scale(arr, threshold, factor). Отберите элементы NumPy-массива arr, которые строго больше threshold, и верните их умноженными на factor. Исходный массив arr менять нельзя.',
    hint: 'Масочная индексация arr[arr > threshold] * factor сразу создаёт новый массив и не трогает оригинал.',
    explanation:
      'Булева маска отбирает только нужные элементы и возвращает новый массив, не меняя исходные данные.',
    source: 'Курс «Анализ данных на Python» · Урок 2',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '2-numpy-baza', label: 'Урок 2 · NumPy' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def filter_and_scale(arr: np.ndarray, threshold: float, factor: float) -> np.ndarray:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    orig = np.array([1.0, 5.0, 3.0, 8.0])
    snap = orig.copy()
    res = filter_and_scale(orig, 3.0, 2.0)
    assert isinstance(res, np.ndarray)
    assert np.allclose(res, [10.0, 16.0]), f"Ожидалось [10.0, 16.0], получили {res}"
    assert np.array_equal(orig, snap), "Исходный массив arr изменён!"

def _t2():
    res = filter_and_scale(np.array([1.0, 2.0, 3.0]), 5.0, 10.0)
    assert res.size == 0, f"Должен быть пустой массив, получили {res}"

def _t3():
    mat = np.array([[1, 6], [4, 2]])
    res = filter_and_scale(mat, 3, -1)
    assert np.allclose(res, [-6.0, -4.0]), res

__sp_check("Строгий порог и защита от мутации", _t1)
__sp_check("Пустой отбор", _t2)
__sp_check("Работа на 2D массиве", _t3)`,
      sampleCases: [
        {
          label: 'Строго больше 3',
          input: 'filter_and_scale(np.array([1, 5, 3, 8]), 3, 2)',
          expected: 'array([10., 16.])',
        },
      ],
      solutionCode: `import numpy as np

def filter_and_scale(arr: np.ndarray, threshold: float, factor: float) -> np.ndarray:
    a = np.asarray(arr, dtype=float)
    return a[a > threshold] * factor`,
    },
  },
  {
    id: 'pda-06',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'One-Hot матрица без циклов',
    prompt:
      'Напишите функцию one_hot(labels, num_classes). По списку целых меток классов 0..num_classes-1 постройте 2D NumPy-массив float формы (len(labels), num_classes), где в строке i единица стоит на столбце labels[i], а остальные элементы нули.',
    hint: 'Создайте матрицу нулей out = np.zeros((len(labels), num_classes)) и выставьте единицы индексацией out[np.arange(len(labels)), labels] = 1.0.',
    explanation:
      'Парная индексация по строкам и столбцам строит one-hot матрицу за одно векторное присваивание без единого цикла for.',
    source: 'Курс «Анализ данных на Python» · Урок 2',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '2-numpy-baza', label: 'Урок 2 · NumPy' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def one_hot(labels: list[int], num_classes: int) -> np.ndarray:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    res = one_hot([0, 2, 1], 3)
    exp = np.array([[1., 0., 0.], [0., 0., 1.], [0., 1., 0.]])
    assert res.shape == (3, 3) and np.allclose(res, exp), res

def _t2():
    res = one_hot([1, 1], 4)
    exp = np.array([[0., 1., 0., 0.], [0., 1., 0., 0.]])
    assert np.allclose(res, exp), res

def _t3():
    res = one_hot([], 3)
    assert res.shape == (0, 3), f"Для пустого списка ждём форму (0, 3), получили {res.shape}"

__sp_check("Обычные метки классов", _t1)
__sp_check("Повторяющиеся классы и неиспользованные столбцы", _t2)
__sp_check("Пустой список меток", _t3)`,
      sampleCases: [
        {
          label: '3 класса',
          input: 'one_hot([0, 2, 1], 3)',
          expected: '[[1.,0.,0.], [0.,0.,1.], [0.,1.,0.]]',
        },
      ],
      solutionCode: `import numpy as np

def one_hot(labels: list[int], num_classes: int) -> np.ndarray:
    out = np.zeros((len(labels), num_classes), dtype=float)
    if len(labels) > 0:
        out[np.arange(len(labels)), labels] = 1.0
    return out`,
    },
  },

  // Урок 3 — Матрицы, axis и broadcasting
  {
    id: 'pda-07',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Нормировка строк матрицы в вероятности',
    prompt:
      'Напишите функцию row_normalize(X) для 2D матрицы неотрицательных чисел X. Разделите каждую строку на её сумму, чтобы сумма ненулевой строки стала 1.0. Нулевую строку (сумма равна 0) нужно оставить нулевой, без NaN.',
    hint: 'Возьмите sums = arr.sum(axis=1, keepdims=True) и через np.where аккуратно подставьте безопасный делитель там, где сумма равна 0.',
    explanation:
      'Флаг keepdims=True оставляет столбец формы (n, 1), чтобы NumPy через broadcasting корректно разделил каждую строку именно на её сумму.',
    source: 'Курс «Анализ данных на Python» · Урок 3',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '3-numpy-osy-i-matrizy', label: 'Урок 3 · Матрицы и axis' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def row_normalize(X: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    X = np.array([[1.0, 3.0], [2.0, 2.0]])
    snap = X.copy()
    res = row_normalize(X)
    assert np.allclose(res, [[0.25, 0.75], [0.5, 0.5]])
    assert np.array_equal(X, snap), "Не меняйте исходный X"

def _t2():
    X = np.array([[0.0, 0.0, 0.0], [3.0, 1.0, 0.0]])
    res = row_normalize(X)
    assert not np.isnan(res).any(), f"Появился NaN: {res}"
    assert np.allclose(res, [[0.0, 0.0, 0.0], [0.75, 0.25, 0.0]])

def _t3():
    X = np.array([[5.0], [0.0], [10.0]])
    res = row_normalize(X)
    assert np.allclose(res, [[1.0], [0.0], [1.0]])

__sp_check("Обычные строки", _t1)
__sp_check("Нулевая строка без NaN", _t2)
__sp_check("Матрица из одного столбца", _t3)`,
      sampleCases: [
        {
          label: 'С нулевой строкой',
          input: 'row_normalize(np.array([[0, 0], [3, 1]]))',
          expected: '[[0.0, 0.0], [0.75, 0.25]]',
        },
      ],
      solutionCode: `import numpy as np

def row_normalize(X: np.ndarray) -> np.ndarray:
    arr = np.asarray(X, dtype=float)
    sums = arr.sum(axis=1, keepdims=True)
    safe = np.where(sums == 0.0, 1.0, sums)
    return np.where(sums == 0.0, 0.0, arr / safe)`,
    },
  },
  {
    id: 'pda-08',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Попарные расстояния через broadcasting',
    prompt:
      'Напишите функцию pairwise_dist(A, B) без Python-циклов. На вход приходят две 2D матрицы: A формы (n, d) и B формы (m, d). Верните матрицу D формы (n, m), где D[i, j] равно евклидову расстоянию между строками A[i] и B[j].',
    hint: 'Вставьте фиктивные оси: A[:, None, :] - B[None, :, :] даст тензор разностей формы (n, m, d), после чего сложите квадраты по axis=2 и возьмите корень.',
    explanation:
      'Трёхмерный broadcasting (n, 1, d) - (1, m, d) классический трюк для kNN, кластеризации и матриц сходства.',
    source: 'Курс «Анализ данных на Python» · Урок 3',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '3-numpy-osy-i-matrizy', label: 'Урок 3 · Матрицы и axis' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def pairwise_dist(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    A = np.array([[0.0, 0.0], [3.0, 4.0]])
    B = np.array([[0.0, 0.0], [0.0, 4.0], [3.0, 0.0]])
    res = pairwise_dist(A, B)
    assert res.shape == (2, 3)
    assert np.allclose(res, [[0.0, 4.0, 3.0], [5.0, 3.0, 4.0]]), res

def _t2():
    A = np.array([[1.0, 2.0, 3.0], [-1.0, 0.0, 1.0]])
    B = np.array([[1.0, 2.0, 3.0]])
    res = pairwise_dist(A, B)
    exp = np.array([[0.0], [np.sqrt(4 + 4 + 4)]])
    assert res.shape == (2, 1) and np.allclose(res, exp), res

def _t3():
    A = np.zeros((0, 3))
    B = np.ones((2, 3))
    res = pairwise_dist(A, B)
    assert res.shape == (0, 2), f"Ждём (0, 2), получили {res.shape}"

__sp_check("Матрица расстояний (2x3)", _t1)
__sp_check("Трехмерные векторы", _t2)
__sp_check("Пустой батч A", _t3)`,
      sampleCases: [
        {
          label: 'Египетский треугольник 3-4-5',
          input: 'pairwise_dist([[0,0],[3,4]], [[0,0],[0,4],[3,0]])',
          expected: '[[0., 4., 3.], [5., 3., 4.]]',
        },
      ],
      solutionCode: `import numpy as np

def pairwise_dist(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    a = np.asarray(A, dtype=float)
    b = np.asarray(B, dtype=float)
    diff = a[:, None, :] - b[None, :, :]
    return np.sqrt(np.sum(diff * diff, axis=2))`,
    },
  },
  {
    id: 'pda-09',
    topic: 'python-da',
    difficulty: 'olymp',
    kind: 'code',
    title: 'Устойчивый softmax по строкам',
    prompt:
      'Напишите функцию row_softmax(logits) для 2D матрицы логитов формы (n, c). Вычислите softmax для каждой строки так, чтобы большие числа (например, 1000.0) не давали overflow и NaN.',
    hint: 'Вычтите x.max(axis=1, keepdims=True) из каждой строки перед np.exp() — математически результат не меняется, а максимальная экспонента становится равна 1.0.',
    explanation:
      'Log-sum-exp трюк со сдвигом на максимум строки обязателен в нейросетевых потерях, иначе exp(1000) переполнит float64.',
    source: 'Курс «Анализ данных на Python» · Урок 3',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '3-numpy-osy-i-matrizy', label: 'Урок 3 · Матрицы и axis' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def row_softmax(logits: np.ndarray) -> np.ndarray:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    x = np.array([[0.0, 0.0], [1.0, 2.0]])
    res = row_softmax(x)
    assert np.allclose(res[0], [0.5, 0.5])
    e1, e2 = np.exp(1.0), np.exp(2.0)
    assert np.allclose(res[1], [e1 / (e1 + e2), e2 / (e1 + e2)])

def _t2():
    big = np.array([[1000.0, 1001.0, 999.0], [-1000.0, -999.0, -1001.0]])
    res = row_softmax(big)
    assert np.isfinite(res).all(), f"Появились NaN/Inf: {res}"
    assert np.allclose(res.sum(axis=1), [1.0, 1.0])
    assert np.allclose(res[0], res[1]), "Сдвиг строки на константу не должен менять вероятности"

def _t3():
    empty = np.zeros((0, 4))
    assert row_softmax(empty).shape == (0, 4)

__sp_check("Малые логиты", _t1)
__sp_check("Огромные положительные и отрицательные логиты", _t2)
__sp_check("Пустая матрица логитов", _t3)`,
      sampleCases: [
        {
          label: 'Большие логиты без NaN',
          input: 'row_softmax([[1000.0, 1001.0, 999.0]])',
          expected: '[[0.2447..., 0.6652..., 0.0900...]]',
        },
      ],
      solutionCode: `import numpy as np

def row_softmax(logits: np.ndarray) -> np.ndarray:
    x = np.asarray(logits, dtype=float)
    if x.shape[0] == 0:
        return x.copy()
    shifted = x - x.max(axis=1, keepdims=True)
    exps = np.exp(shifted)
    return exps / exps.sum(axis=1, keepdims=True)`,
    },
  },

  // Урок 4 — Pandas: DataFrame, индексация и фильтрация
  {
    id: 'pda-10',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Фильтр крупных оплаченных заказов',
    prompt:
      'Напишите функцию high_value_paid(df). В таблице есть столбцы order_id, user_id, status, amount. Оставьте строки со status == "paid" и amount >= 1000, отсортируйте по убыванию amount (при равенстве — по возрастанию order_id), верните только столбцы ["order_id", "user_id", "amount"] со сброшенным индексом.',
    hint: 'В Pandas составное условие обязательно оборачивается в круглые скобки вокруг каждого сравнения и соединяется через &.',
    explanation:
      'Типичный первый шаг EDA: вычистить отменённые заказы, сфокусироваться на крупном чеке и сбросить старые индексы, чтобы не путаться дальше.',
    source: 'Курс «Анализ данных на Python» · Урок 4',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '4-pandas-tablicy', label: 'Урок 4 · Pandas старт' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def high_value_paid(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"order_id": 10, "user_id": 1, "status": "paid", "amount": 999},
        {"order_id": 12, "user_id": 2, "status": "paid", "amount": 1000},
        {"order_id": 11, "user_id": 3, "status": "paid", "amount": 1000},
        {"order_id": 13, "user_id": 4, "status": "cancel", "amount": 5000},
        {"order_id": 14, "user_id": 5, "status": "paid", "amount": 2500},
    ])
    res = high_value_paid(df)
    assert list(res.columns) == ["order_id", "user_id", "amount"], list(res.columns)
    assert list(res.index) == [0, 1, 2], list(res.index)
    assert list(res["order_id"]) == [14, 11, 12], list(res["order_id"])

def _t2():
    df = pd.DataFrame([
        {"order_id": 1, "user_id": 1, "status": "pending", "amount": 2000},
    ])
    res = high_value_paid(df)
    assert res.empty and list(res.columns) == ["order_id", "user_id", "amount"]

__sp_check("Фильтрация, граница 1000 и тай-брейк", _t1)
__sp_check("Пустой результат фильтрации", _t2)`,
      sampleCases: [
        {
          label: 'Сортировка и отбор',
          input: 'orders с paid 2500, paid 1000, cancel 5000',
          expected: 'Только paid >= 1000 по убыванию amount',
        },
      ],
      solutionCode: `import pandas as pd

def high_value_paid(df: pd.DataFrame) -> pd.DataFrame:
    sub = df[(df["status"] == "paid") & (df["amount"] >= 1000)]
    sub = sub.sort_values(["amount", "order_id"], ascending=[False, True])
    return sub[["order_id", "user_id", "amount"]].reset_index(drop=True)`,
    },
  },
  {
    id: 'pda-11',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Новые столбцы без iterrows',
    prompt:
      'Напишите функцию add_bmi_flag(df) для таблицы со столбцами weight_kg и height_cm. Не меняя исходный df, верните его копию с двумя новыми столбцами: bmi = weight_kg / (height_cm / 100) ** 2 и булевым is_high = (bmi >= 25.0).',
    hint: 'Сделайте out = df.copy(), затем работайте напрямую со столбцами как с векторами NumPy.',
    explanation:
      'Векторные операции над Series в десятки раз быстрее построчного iterrows и не требуют .apply().',
    source: 'Курс «Анализ данных на Python» · Урок 4',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '4-pandas-tablicy', label: 'Урок 4 · Pandas старт' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def add_bmi_flag(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"weight_kg": [100.0, 60.0], "height_cm": [200.0, 170.0]})
    orig_cols = list(df.columns)
    res = add_bmi_flag(df)
    assert list(df.columns) == orig_cols, "Исходный DataFrame мутирован!"
    assert abs(res.loc[0, "bmi"] - 25.0) < 1e-9
    assert bool(res.loc[0, "is_high"]) is True
    assert bool(res.loc[1, "is_high"]) is False

__sp_check("Расчёт BMI, флаг >= 25.0 и защита оригинала", _t1)`,
      sampleCases: [
        {
          label: 'Пограничный BMI 25.0',
          input: 'weight_kg=100, height_cm=200',
          expected: 'bmi=25.0, is_high=True',
        },
      ],
      solutionCode: `import pandas as pd

def add_bmi_flag(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["bmi"] = out["weight_kg"] / ((out["height_cm"] / 100.0) ** 2)
    out["is_high"] = out["bmi"] >= 25.0
    return out`,
    },
  },
  {
    id: 'pda-12',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Топ-N товаров категории по выручке',
    prompt:
      'Напишите функцию top_products(df, category, n). В таблице есть столбцы name, category, price, qty. Оставьте только заданную category, посчитайте выручку price * qty, отсортируйте по выручке по убыванию (при равенстве — по name по возрастанию) и верните список первых n названий name.',
    hint: 'Отберите строки нужной категории в копию, вычислите вспомогательный столбец выручки и верните sub["name"].head(n).tolist().',
    explanation:
      'Сочетание фильтрации, расчётной метрики и тай-брейк сортировки регулярно встречается в продуктовых и олимпиадных задачах по анализу логов.',
    source: 'Курс «Анализ данных на Python» · Урок 4',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '4-pandas-tablicy', label: 'Урок 4 · Pandas старт' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def top_products(df: pd.DataFrame, category: str, n: int) -> list[str]:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"name": "Mouse", "category": "tech", "price": 500, "qty": 2},
        {"name": "Cable", "category": "tech", "price": 250, "qty": 4},
        {"name": "Monitor", "category": "tech", "price": 3000, "qty": 1},
        {"name": "Desk", "category": "home", "price": 9000, "qty": 2},
    ])
    res = top_products(df, "tech", 3)
    assert isinstance(res, list)
    assert res == ["Monitor", "Cable", "Mouse"], f"При равной выручке 1000 Cable раньше Mouse: {res}"

def _t2():
    df = pd.DataFrame([{"name": "Pen", "category": "office", "price": 10, "qty": 1}])
    assert top_products(df, "tech", 2) == []
    assert top_products(df, "office", 0) == []

__sp_check("Выручка и тай-брейк по названию", _t1)
__sp_check("Нет категории или n <= 0", _t2)`,
      sampleCases: [
        {
          label: 'Категория tech',
          input: 'Monitor(3000*1), Cable(250*4), Mouse(500*2), Desk(home)',
          expected: '["Monitor", "Cable", "Mouse"]',
        },
      ],
      solutionCode: `import pandas as pd

def top_products(df: pd.DataFrame, category: str, n: int) -> list[str]:
    if n <= 0:
        return []
    sub = df[df["category"] == category].copy()
    sub["_rev"] = sub["price"] * sub["qty"]
    sub = sub.sort_values(["_rev", "name"], ascending=[False, True])
    return sub["name"].head(n).tolist()`,
    },
  },

  // Урок 5 — Пропуски, дубликаты, типы и выбросы
  {
    id: 'pda-13',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Флаг пропуска и заполнение медианой',
    prompt:
      'Напишите функцию impute_with_flag(df, col). Верните копию таблицы: добавьте целочисленный столбец f"{col}_isna" (1 где был NaN, 0 иначе) и заполните пропуски в col медианой этого столбца (если весь столбец из NaN — заполните 0.0).',
    hint: 'Сначала запомните маску out[col].isna() в столбец _isna, и только потом вызывайте fillna().',
    explanation:
      'Сам факт пропуска часто информативен для модели (например, не указанный доход коррелирует с риском). Флаг _isna сохраняет этот сигнал до заполнения.',
    source: 'Курс «Анализ данных на Python» · Урок 5',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '5-pandas-chistka', label: 'Урок 5 · Чистка данных' },
    code: {
      packages: ['pandas', 'numpy'],
      starterCode: `import pandas as pd

def impute_with_flag(df: pd.DataFrame, col: str) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"age": [10.0, np.nan, 30.0, 20.0], "city": ["A", "B", "C", "D"]})
    res = impute_with_flag(df, "age")
    assert df["age"].isna().sum() == 1, "Исходный df мутирован!"
    assert list(res["age_isna"]) == [0, 1, 0, 0]
    assert np.allclose(res["age"], [10.0, 20.0, 30.0, 20.0])

def _t2():
    df = pd.DataFrame({"x": [np.nan, np.nan]})
    res = impute_with_flag(df, "x")
    assert list(res["x_isna"]) == [1, 1]
    assert np.allclose(res["x"], [0.0, 0.0])

__sp_check("Флаг пропуска и медиана", _t1)
__sp_check("Столбец полностью из NaN", _t2)`,
      sampleCases: [
        {
          label: 'Один пропуск',
          input: 'age = [10.0, NaN, 30.0, 20.0]',
          expected: 'age=[10, 20, 30, 20], age_isna=[0, 1, 0, 0]',
        },
      ],
      solutionCode: `import pandas as pd

def impute_with_flag(df: pd.DataFrame, col: str) -> pd.DataFrame:
    out = df.copy()
    out[f"{col}_isna"] = out[col].isna().astype(int)
    med = out[col].median()
    fill_val = 0.0 if pd.isna(med) else float(med)
    out[col] = out[col].fillna(fill_val)
    return out`,
    },
  },
  {
    id: 'pda-14',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Свежее событие для каждого пользователя',
    prompt:
      'Напишите функцию latest_events(df) для логов со столбцами user_id, ts (числовой timestamp) и event. Строки могут идти в любом порядке. Для каждого user_id оставьте только самое свежее событие (максимальный ts), отсортируйте результат по user_id по возрастанию и уберите старые номера строк.',
    hint: 'Отсортируйте таблицу по ts по возрастанию, вызовите drop_duplicates(subset=["user_id"], keep="last"), а затем отсортируйте по user_id.',
    explanation:
      'Без предварительной сортировки по времени drop_duplicates сохранит просто физически первую или последнюю строку в файле, что ломает аналитику.',
    source: 'Курс «Анализ данных на Python» · Урок 5',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '5-pandas-chistka', label: 'Урок 5 · Чистка данных' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def latest_events(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 2, "ts": 500, "event": "buy"},
        {"user_id": 1, "ts": 100, "event": "view"},
        {"user_id": 2, "ts": 200, "event": "click"},
        {"user_id": 1, "ts": 300, "event": "cart"},
        {"user_id": 1, "ts": 150, "event": "scroll"},
    ])
    res = latest_events(df)
    assert list(res["user_id"]) == [1, 2]
    assert list(res["event"]) == ["cart", "buy"]
    assert list(res.index) == [0, 1]

def _t2():
    empty = pd.DataFrame(columns=["user_id", "ts", "event"])
    res = latest_events(empty)
    assert res.empty and list(res.columns) == ["user_id", "ts", "event"]

__sp_check("Свежие события при перемешанном времени", _t1)
__sp_check("Пустой лог", _t2)`,
      sampleCases: [
        {
          label: 'Неупорядоченный лог',
          input: 'user 1: ts=100,300,150; user 2: ts=500,200',
          expected: 'user 1 -> cart(300), user 2 -> buy(500)',
        },
      ],
      solutionCode: `import pandas as pd

def latest_events(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values("ts", ascending=True)
    out = out.drop_duplicates(subset=["user_id"], keep="last")
    return out.sort_values("user_id", ascending=True).reset_index(drop=True)`,
    },
  },
  {
    id: 'pda-15',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Отсев выбросов по правилу Тьюки (IQR)',
    prompt:
      'Напишите функцию drop_iqr_outliers(df, col). Посчитайте Q1 = quantile(0.25), Q3 = quantile(0.75) и IQR = Q3 - Q1 по столбцу col. Оставьте строки, попадающие в [Q1 - 1.5*IQR, Q3 + 1.5*IQR] включительно, верните копию со сброшенным индексом (не меняя исходный df).',
    hint: 'Маску (df[col] >= lo) & (df[col] <= hi) удобно передать в df.loc[mask].copy().reset_index(drop=True).',
    explanation:
      'Квантили Q1 и Q3 не сдвигаются от одного экстремального значения так сильно, как среднее и std, поэтому фильтр Тьюки надёжно отсекает ошибки ввода.',
    source: 'Курс «Анализ данных на Python» · Урок 5',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '5-pandas-chistka', label: 'Урок 5 · Чистка данных' },
    code: {
      packages: ['pandas', 'numpy'],
      starterCode: `import pandas as pd

def drop_iqr_outliers(df: pd.DataFrame, col: str) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"price": [10, 11, 12, 13, 14, 15, 1000]})
    orig_len = len(df)
    res = drop_iqr_outliers(df, "price")
    assert len(df) == orig_len
    assert list(res["price"]) == [10, 11, 12, 13, 14, 15]
    assert list(res.index) == [0, 1, 2, 3, 4, 5]

def _t2():
    df = pd.DataFrame({"price": [-500, 100, 102, 104, 106, 108]})
    res = drop_iqr_outliers(df, "price")
    assert list(res["price"]) == [100, 102, 104, 106, 108]

def _t3():
    df = pd.DataFrame({"price": [5, 5, 5, 5]})
    res = drop_iqr_outliers(df, "price")
    assert len(res) == 4

__sp_check("Верхний выброс 1000 удалён", _t1)
__sp_check("Нижний выброс -500 удалён", _t2)
__sp_check("IQR = 0 оставляет равные значения", _t3)`,
      sampleCases: [
        {
          label: 'Явный выброс',
          input: 'price = [10, 11, 12, 13, 14, 15, 1000]',
          expected: '[10, 11, 12, 13, 14, 15]',
        },
      ],
      solutionCode: `import pandas as pd

def drop_iqr_outliers(df: pd.DataFrame, col: str) -> pd.DataFrame:
    q1 = df[col].quantile(0.25)
    q3 = df[col].quantile(0.75)
    iqr = q3 - q1
    lo = q1 - 1.5 * iqr
    hi = q3 + 1.5 * iqr
    mask = (df[col] >= lo) & (df[col] <= hi)
    return df.loc[mask].copy().reset_index(drop=True)`,
    },
  },

  // Урок 6 — GroupBy, Merge и сводные таблицы
  {
    id: 'pda-16',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'Сводка по клиентам через groupby',
    prompt:
      'Напишите функцию user_summary(orders) для таблицы со столбцами order_id, user_id, amount. По каждому user_id посчитайте orders_cnt (число заказов), total_spent (сумма) и avg_check (средний чек). Отсортируйте по убыванию total_spent (при равенстве — по возрастанию user_id) и верните таблицу со столбцами ["user_id", "orders_cnt", "total_spent", "avg_check"] и индексом 0, 1, ...',
    hint: 'Используйте named aggregation: orders.groupby("user_id", as_index=False).agg(orders_cnt=("order_id", "count"), ...).',
    explanation:
      'Именованная агрегация в groupby позволяет сразу дать аккуратные названия столбцам и избежать двухуровневых заголовков.',
    source: 'Курс «Анализ данных на Python» · Урок 6',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '6-groupby-merge-pivot', label: 'Урок 6 · GroupBy и Merge' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def user_summary(orders: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    orders = pd.DataFrame([
        {"order_id": 1, "user_id": 10, "amount": 100.0},
        {"order_id": 2, "user_id": 20, "amount": 300.0},
        {"order_id": 3, "user_id": 10, "amount": 200.0},
        {"order_id": 4, "user_id": 30, "amount": 500.0},
    ])
    res = user_summary(orders)
    assert list(res.columns) == ["user_id", "orders_cnt", "total_spent", "avg_check"]
    assert list(res["user_id"]) == [30, 10, 20]
    row10 = res[res["user_id"] == 10].iloc[0]
    assert int(row10["orders_cnt"]) == 2
    assert abs(float(row10["total_spent"]) - 300.0) < 1e-9
    assert abs(float(row10["avg_check"]) - 150.0) < 1e-9

def _t2():
    empty = pd.DataFrame(columns=["order_id", "user_id", "amount"])
    res = user_summary(empty)
    assert res.empty and list(res.columns) == ["user_id", "orders_cnt", "total_spent", "avg_check"]

__sp_check("Агрегация и тай-брейк по user_id", _t1)
__sp_check("Пустая таблица заказов", _t2)`,
      sampleCases: [
        {
          label: 'Три пользователя',
          input: 'u10: 100+200, u20: 300, u30: 500',
          expected: 'u30 (500), u10 (cnt=2, 300, 150), u20 (300)',
        },
      ],
      solutionCode: `import pandas as pd

def user_summary(orders: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "orders_cnt", "total_spent", "avg_check"]
    if orders.empty:
        return pd.DataFrame(columns=cols)
    agg = (
        orders.groupby("user_id", as_index=False)
        .agg(
            orders_cnt=("order_id", "count"),
            total_spent=("amount", "sum"),
            avg_check=("amount", "mean"),
        )
        .sort_values(["total_spent", "user_id"], ascending=[False, True])
        .reset_index(drop=True)
    )
    return agg[cols]`,
    },
  },
  {
    id: 'pda-17',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Left Join без потери «спящих» клиентов',
    prompt:
      'Напишите функцию user_spend_with_zeros(users, orders). В users есть столбцы user_id и city; в orders — order_id, user_id, amount. Посчитайте сумму amount в orders по каждому user_id, сделайте left merge к users, замените NaN на 0.0 и верните ["user_id", "city", "total_spent"], отсортированные по user_id.',
    hint: 'Сначала сверните orders через groupby("user_id"), иначе при merge по пользователю размножатся строки, а затем сделайте how="left" и fillna(0.0).',
    explanation:
      'Внутренний inner join выкинул бы всех пользователей с нулевыми покупками, исказив среднюю выручку на клиента.',
    source: 'Курс «Анализ данных на Python» · Урок 6',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '6-groupby-merge-pivot', label: 'Урок 6 · GroupBy и Merge' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def user_spend_with_zeros(users: pd.DataFrame, orders: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    users = pd.DataFrame([
        {"user_id": 3, "city": "Kazan"},
        {"user_id": 1, "city": "Moscow"},
        {"user_id": 2, "city": "SPb"},
    ])
    orders = pd.DataFrame([
        {"order_id": 10, "user_id": 1, "amount": 200},
        {"order_id": 11, "user_id": 1, "amount": 300},
        {"order_id": 12, "user_id": 999, "amount": 9000},
    ])
    res = user_spend_with_zeros(users, orders)
    assert list(res.columns) == ["user_id", "city", "total_spent"]
    assert list(res["user_id"]) == [1, 2, 3]
    assert list(res["total_spent"]) == [500.0, 0.0, 0.0]

__sp_check("Left merge с нулями и неизвестным заказом", _t1)`,
      sampleCases: [
        {
          label: 'Спящие пользователи',
          input: 'users=[1,2,3], заказы только у 1 (200+300) и 999',
          expected: '1 -> 500.0, 2 -> 0.0, 3 -> 0.0',
        },
      ],
      solutionCode: `import pandas as pd

def user_spend_with_zeros(users: pd.DataFrame, orders: pd.DataFrame) -> pd.DataFrame:
    totals = (
        orders.groupby("user_id", as_index=False)["amount"]
        .sum()
        .rename(columns={"amount": "total_spent"})
    )
    merged = users[["user_id", "city"]].merge(totals, on="user_id", how="left")
    merged["total_spent"] = merged["total_spent"].fillna(0.0).astype(float)
    return merged.sort_values("user_id", ascending=True).reset_index(drop=True)`,
    },
  },
  {
    id: 'pda-18',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Сводная таблица «город × категория»',
    prompt:
      'Напишите функцию city_category_pivot(df) для таблицы со столбцами city, category, revenue. Постройте сводную таблицу (pd.pivot_table), где индекс — city, столбцы — category, значения — сумма revenue, а отсутствующие пары заполнены 0.0. В столбцах не должно быть MultiIndex.',
    hint: 'Передайте в pd.pivot_table параметры index="city", columns="category", values="revenue", aggfunc="sum", fill_value=0.0 и приведите значения к float.',
    explanation:
      'Матрица «объект × категория» быстро собирает признаки поведения вроде «сколько клиент потратил в каждой товарной ветке».',
    source: 'Курс «Анализ данных на Python» · Урок 6',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '6-groupby-merge-pivot', label: 'Урок 6 · GroupBy и Merge' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def city_category_pivot(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"city": "Moscow", "category": "tech", "revenue": 100},
        {"city": "Moscow", "category": "tech", "revenue": 200},
        {"city": "Kazan", "category": "books", "revenue": 50},
    ])
    res = city_category_pivot(df)
    assert not isinstance(res.columns, pd.MultiIndex)
    assert set(res.index) == {"Moscow", "Kazan"}
    assert set(res.columns) == {"tech", "books"}
    assert abs(float(res.loc["Moscow", "tech"]) - 300.0) < 1e-9
    assert abs(float(res.loc["Moscow", "books"]) - 0.0) < 1e-9
    assert abs(float(res.loc["Kazan", "tech"]) - 0.0) < 1e-9
    assert abs(float(res.loc["Kazan", "books"]) - 50.0) < 1e-9

__sp_check("Суммирование дублей и заполнение нулями", _t1)`,
      sampleCases: [
        {
          label: 'Пара городов и категорий',
          input: 'Moscow/tech=100+200, Kazan/books=50',
          expected: 'Таблица 2x2 с 0.0 на пустых пересечениях',
        },
      ],
      solutionCode: `import pandas as pd

def city_category_pivot(df: pd.DataFrame) -> pd.DataFrame:
    piv = pd.pivot_table(
        df,
        index="city",
        columns="category",
        values="revenue",
        aggfunc="sum",
        fill_value=0.0,
    )
    piv.columns.name = None
    return piv.astype(float)`,
    },
  },

  // Урок 7 — Временные ряды и Feature Engineering без утечки
  {
    id: 'pda-19',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Лаг продаж по магазинам без перетекания',
    prompt:
      'Напишите функцию add_prev_lag(df). В таблице есть store_id, day и sales (строки могут быть перемешаны). Отсортируйте таблицу по ["store_id", "day"] и добавьте столбец prev_sales — продажи прошлого дня ЭТОГО ЖЕ магазина (у первого дня магазина должно быть NaN). Индекс сбросьте.',
    hint: 'Сначала отсортируйте по ["store_id", "day"], а сдвиг берите строго через out.groupby("store_id")["sales"].shift(1).',
    explanation:
      'Голый df["sales"].shift(1) без groupby перенесёт вчерашнюю выручку последнего дня магазина A в первый день магазина B.',
    source: 'Курс «Анализ данных на Python» · Урок 7',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '7-time-series-i-fe', label: 'Урок 7 · Временные ряды и FE' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def add_prev_lag(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"store_id": "B", "day": 2, "sales": 40},
        {"store_id": "A", "day": 2, "sales": 20},
        {"store_id": "B", "day": 1, "sales": 30},
        {"store_id": "A", "day": 1, "sales": 10},
    ])
    res = add_prev_lag(df)
    assert list(res["store_id"]) == ["A", "A", "B", "B"]
    assert list(res["day"]) == [1, 2, 1, 2]
    assert pd.isna(res.loc[0, "prev_sales"])
    assert res.loc[1, "prev_sales"] == 10
    assert pd.isna(res.loc[2, "prev_sales"]), "Лаг не должен перетекать из магазина A в B!"
    assert res.loc[3, "prev_sales"] == 30

__sp_check("Сортировка по магазинам и изоляция границ", _t1)`,
      sampleCases: [
        {
          label: 'Магазины A и B',
          input: 'Перемешанные дни A(1,2) и B(1,2)',
          expected: 'prev_sales=[NaN, 10, NaN, 30]',
        },
      ],
      solutionCode: `import pandas as pd

def add_prev_lag(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values(["store_id", "day"], ascending=[True, True]).reset_index(drop=True)
    out["prev_sales"] = out.groupby("store_id")["sales"].shift(1)
    return out`,
    },
  },
  {
    id: 'pda-20',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Скользящее среднее только по прошлым дням',
    prompt:
      'Напишите функцию past_3d_mean(df). В таблице одного ряда есть столбцы day и sales. Отсортируйте по day и добавьте столбец prev_3d_avg — среднее продаж за три ПРЕДЫДУЩИХ дня (сегодняшний день не входит!). Для первого дня должно быть NaN, для 2-го и 3-го — среднее по доступным прошлым дням (min_periods=1).',
    hint: 'Сначала сделайте shift(1), а потом по сдвинутому ряду примените .rolling(3, min_periods=1).mean().',
    explanation:
      'Если применить rolling().mean() без shift(1), модель узнает сегодняшний целевой sales прямо внутри входного признака — это классический data leakage.',
    source: 'Курс «Анализ данных на Python» · Урок 7',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '7-time-series-i-fe', label: 'Урок 7 · Временные ряды и FE' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def past_3d_mean(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
      testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "day": [3, 1, 5, 2, 4],
        "sales": [30.0, 10.0, 100.0, 20.0, 40.0],
    })
    res = past_3d_mean(df)
    assert list(res["day"]) == [1, 2, 3, 4, 5]
    assert pd.isna(res.loc[0, "prev_3d_avg"]), "У первого дня нет прошлого -> NaN"
    assert np.allclose(res.loc[1:, "prev_3d_avg"], [10.0, 15.0, 20.0, 30.0])

__sp_check("Окно прошлых дней без утечки сегодняшнего", _t1)`,
      sampleCases: [
        {
          label: 'Продажи [10, 20, 30, 40, 100]',
          input: 'day = 1..5',
          expected: 'prev_3d_avg = [NaN, 10.0, 15.0, 20.0, 30.0]',
        },
      ],
      solutionCode: `import pandas as pd

def past_3d_mean(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values("day", ascending=True).reset_index(drop=True)
    out["prev_3d_avg"] = out["sales"].shift(1).rolling(3, min_periods=1).mean()
    return out`,
    },
  },
  {
    id: 'pda-21',
    topic: 'python-da',
    difficulty: 'olymp',
    kind: 'code',
    title: 'Target Encoding по train без утечки в val',
    prompt:
      'Напишите функцию fit_transform_te(train_df, val_df, cat_col, target_col, alpha=10.0). Посчитайте gmean = среднее target_col на train_df. Для каждой категории c из train_df вычислите (sum_y + alpha * gmean) / (cnt + alpha). Закодируйте train_df[cat_col] и val_df[cat_col] (незнакомые категории в val получают gmean) и верните кортеж Series (train_enc, val_enc).',
    hint: 'Агрегируйте ("sum", "count") строго по train_df, преобразуйте train и val через .map(mapping).fillna(gmean), вообще не читая val_df[target_col].',
    explanation:
      'Сглаживание к глобальному среднему спасает редкие категории от переобучения, а расчёт словаря строго на train не пропускает ответы валидации в признаки.',
    source: 'Курс «Анализ данных на Python» · Урок 7',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '7-time-series-i-fe', label: 'Урок 7 · Временные ряды и FE' },
    code: {
      packages: ['pandas'],
      starterCode: `import pandas as pd

def fit_transform_te(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    cat_col: str,
    target_col: str,
    alpha: float = 10.0,
) -> tuple[pd.Series, pd.Series]:
    # ваш код
    pass`,
      testCode: `import numpy as np
import pandas as pd

def _t1():
    tr = pd.DataFrame({"city": ["A", "A", "B", "B"], "y": [1.0, 1.0, 0.0, 0.0]})
    va1 = pd.DataFrame({"city": ["A", "C"], "y": [0.0, 1.0]})
    va2 = pd.DataFrame({"city": ["A", "C"], "y": [1e9, -1e9]})
    tr_enc, va_enc1 = fit_transform_te(tr, va1, "city", "y", alpha=2.0)
    _, va_enc2 = fit_transform_te(tr, va2, "city", "y", alpha=2.0)
    assert np.allclose(tr_enc, [0.75, 0.75, 0.25, 0.25]), list(tr_enc)
    assert np.allclose(va_enc1, [0.75, 0.5]), list(va_enc1)
    assert np.allclose(va_enc1, va_enc2), "Обнаружена утечка val_df[target_col]!"

__sp_check("Формула сглаживания, незнакомый val-класс и тест на утечку", _t1)`,
      sampleCases: [
        {
          label: 'Сглаженный TE (alpha=2)',
          input: 'train: A->[1,1], B->[0,0]; val: [A, C]',
          expected: 'val_enc = [0.75, 0.50]',
        },
      ],
      solutionCode: `import pandas as pd

def fit_transform_te(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    cat_col: str,
    target_col: str,
    alpha: float = 10.0,
) -> tuple[pd.Series, pd.Series]:
    gmean = float(train_df[target_col].mean())
    stats = train_df.groupby(cat_col)[target_col].agg(["sum", "count"])
    mapping = (stats["sum"] + alpha * gmean) / (stats["count"] + alpha)
    tr_enc = train_df[cat_col].map(mapping).fillna(gmean).astype(float)
    va_enc = val_df[cat_col].map(mapping).fillna(gmean).astype(float)
    return tr_enc, va_enc`,
    },
  },

  // Урок 8 — От EDA до бейзлайна: метрики и train/val
  {
    id: 'pda-22',
    topic: 'python-da',
    difficulty: 'base',
    kind: 'code',
    title: 'MAE, RMSE и R² на NumPy',
    prompt:
      'Напишите функцию regression_metrics(y_true, y_pred), которая возвращает словарь {"mae": float, "rmse": float, "r2": float}. Если y_true константный (ss_tot == 0), положите r2 = 1.0 при нулевой ошибке (ss_res == 0) и 0.0 иначе.',
    hint: 'Вычислите err = yt - yp, тогда mae = mean(|err|), rmse = sqrt(mean(err²)), r2 = 1 - sum(err²) / sum((yt - mean(yt))²).',
    explanation:
      'Проверка вырожденного знаменателя при ss_tot == 0 защищает пайплайн от NaN на маленьких фолдах валидации.',
    source: 'Курс «Анализ данных на Python» · Урок 8',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '8-eda-i-ml-pipeline', label: 'Урок 8 · ML-пайплайн' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    res = regression_metrics(np.array([1.0, 2.0, 3.0]), np.array([1.0, 4.0, 3.0]))
    assert abs(res["mae"] - (2.0 / 3.0)) < 1e-7
    assert abs(res["rmse"] - np.sqrt(4.0 / 3.0)) < 1e-7
    assert abs(res["r2"] - (-1.0)) < 1e-7

def _t2():
    res0 = regression_metrics(np.array([5.0, 5.0]), np.array([5.0, 5.0]))
    assert res0["r2"] == 1.0 and res0["mae"] == 0.0
    res1 = regression_metrics(np.array([5.0, 5.0]), np.array([4.0, 6.0]))
    assert res1["r2"] == 0.0

__sp_check("Точный расчёт MAE, RMSE и R²", _t1)
__sp_check("Константный y_true без ZeroDivisionError", _t2)`,
      sampleCases: [
        {
          label: 'Базовая проверка',
          input: 'y_true=[1,2,3], y_pred=[1,4,3]',
          expected: 'mae=0.6667, rmse=1.1547, r2=-1.0',
        },
      ],
      solutionCode: `import numpy as np

def regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    yt = np.asarray(y_true, dtype=float)
    yp = np.asarray(y_pred, dtype=float)
    err = yt - yp
    mae = float(np.mean(np.abs(err)))
    rmse = float(np.sqrt(np.mean(err ** 2)))
    ss_res = float(np.sum(err ** 2))
    ss_tot = float(np.sum((yt - yt.mean()) ** 2))
    if ss_tot == 0.0:
        r2 = 1.0 if ss_res == 0.0 else 0.0
    else:
        r2 = 1.0 - ss_res / ss_tot
    return {"mae": mae, "rmse": rmse, "r2": float(r2)}`,
    },
  },
  {
    id: 'pda-23',
    topic: 'python-da',
    difficulty: 'mid',
    kind: 'code',
    title: 'Бинарный F1-score через матрицу ошибок',
    prompt:
      'Напишите функцию binary_f1(y_true, y_pred) на NumPy для массивов из 0 и 1. Посчитайте TP, FP, FN и верните F1 = 2 * TP / (2 * TP + FP + FN). Если знаменатель равен 0, верните 0.0.',
    hint: 'Через логическое «И» в NumPy: tp = np.sum((yt == 1) & (yp == 1)), а дальше аналогично FP и FN.',
    explanation:
      'Именно 2·TP / (2·TP + FP + FN) совпадает с гармоническим средним precision и recall, но считается напрямую и быстрее.',
    source: 'Курс «Анализ данных на Python» · Урок 8',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '8-eda-i-ml-pipeline', label: 'Урок 8 · ML-пайплайн' },
    code: {
      packages: ['numpy'],
      starterCode: `import numpy as np

def binary_f1(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    # ваш код
    pass`,
      testCode: `import numpy as np

def _t1():
    # TP=2, FP=1, FN=1 -> 4 / (4+1+1) = 2/3
    res = binary_f1(np.array([1, 1, 1, 0, 0]), np.array([1, 1, 0, 1, 0]))
    assert abs(res - (2.0 / 3.0)) < 1e-9, res

def _t2():
    assert binary_f1(np.array([0, 0]), np.array([0, 0])) == 0.0
    assert binary_f1(np.array([1, 0, 1]), np.array([1, 0, 1])) == 1.0

__sp_check("TP=2, FP=1, FN=1", _t1)
__sp_check("Крайние случаи без нулей в знаменателе", _t2)`,
      sampleCases: [
        {
          label: 'TP=2, FP=1, FN=1',
          input: 'y_true=[1,1,1,0,0], y_pred=[1,1,0,1,0]',
          expected: '0.666666...',
        },
      ],
      solutionCode: `import numpy as np

def binary_f1(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    yt = np.asarray(y_true, dtype=int)
    yp = np.asarray(y_pred, dtype=int)
    tp = int(np.sum((yt == 1) & (yp == 1)))
    fp = int(np.sum((yt == 0) & (yp == 1)))
    fn = int(np.sum((yt == 1) & (yp == 0)))
    denom = 2 * tp + fp + fn
    return float(2 * tp / denom) if denom > 0 else 0.0`,
    },
  },
  {
    id: 'pda-24',
    topic: 'python-da',
    difficulty: 'olymp',
    kind: 'code',
    title: 'Честный препроцессинг train/val без утечки',
    prompt:
      'Напишите функцию clean_and_standardize(train_df, val_df, num_cols). На train_df[num_cols] посчитайте медианы столбцов (если весь столбец NaN — 0.0) и заполните ими пропуски в обеих выборках. Затем на заполненном train посчитайте среднее mu и std sd (где sd == 0 замените на 1.0) и стандартизируйте обе матрицы: (X - mu) / sd. Верните (X_train, X_val) типа float64.',
    hint: 'Используйте med = train_df[num_cols].median().fillna(0.0), затем переведите в numpy float, посчитайте mu и sd по axis=0 строго на train.',
    explanation:
      'Так выглядит миниатюрный sklearn Pipeline (SimpleImputer + StandardScaler) внутри: все статистики выучены строго по train и применены к val.',
    source: 'Курс «Анализ данных на Python» · Урок 8',
    sourceGroup: 'course',
    lesson: { course: 'python-da', slug: '8-eda-i-ml-pipeline', label: 'Урок 8 · ML-пайплайн' },
    code: {
      packages: ['pandas', 'numpy'],
      starterCode: `import numpy as np
import pandas as pd

def clean_and_standardize(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    num_cols: list[str],
) -> tuple[np.ndarray, np.ndarray]:
    # ваш код
    pass`,
      testCode: `import numpy as np
import pandas as pd

def _t1():
    tr = pd.DataFrame({"a": [10.0, np.nan, 30.0], "c": [5.0, 5.0, 5.0]})
    va1 = pd.DataFrame({"a": [np.nan, 40.0], "c": [5.0, 9.0]})
    va2 = pd.DataFrame({"a": [1e6, -1e6], "c": [5.0, 5.0]})
    x_tr1, x_va1 = clean_and_standardize(tr, va1, ["a", "c"])
    x_tr2, _ = clean_and_standardize(tr, va2, ["a", "c"])
    assert np.isfinite(x_tr1).all() and np.isfinite(x_va1).all()
    assert np.allclose(x_tr1, x_tr2), "val влияет на X_train!"
    # После заполнения tr['a'] -> [10, 20, 30], mu=20, sd=sqrt(200/3)
    sd = np.sqrt(200.0 / 3.0)
    assert np.allclose(x_tr1[:, 0], [-10.0 / sd, 0.0, 10.0 / sd])
    assert abs(x_va1[0, 0] - 0.0) < 1e-7, "Пропуск в val должен заполниться медианой train (20.0 -> 0.0)"
    assert np.allclose(x_va1[:, 1], [0.0, 4.0]), "Константный столбец в train: sd -> 1.0"

__sp_check("Медиана train, константный столбец и защита от утечки", _t1)`,
      sampleCases: [
        {
          label: 'Пропуск в val + константа в train',
          input: 'train: a=[10, NaN, 30], c=[5,5,5]; val: a=[NaN, 40], c=[5,9]',
          expected: 'val[0,a]=0.0, val[:,c]=[0.0, 4.0]',
        },
      ],
      solutionCode: `import numpy as np
import pandas as pd

def clean_and_standardize(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    num_cols: list[str],
) -> tuple[np.ndarray, np.ndarray]:
    med = train_df[num_cols].median().fillna(0.0)
    tr = train_df[num_cols].fillna(med).to_numpy(dtype=float)
    va = val_df[num_cols].fillna(med).to_numpy(dtype=float)
    mu = tr.mean(axis=0)
    sd = tr.std(axis=0)
    sd = np.where(sd == 0.0, 1.0, sd)
    return (tr - mu) / sd, (va - mu) / sd`,
    },
  },
];
