import type { DrillTask } from './types';

export const PANDAS_100_A: DrillTask[] = [
  // Глава 1 (pd-ch1) — Создание Series/DataFrame и базовый осмотр (1–10)
  {
    id: 'pd100-001',
    num: 1,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Таблица из словаря с кастомным индексом',
    prompt:
      'Напишите функцию solve(data, index), которая собирает DataFrame из словаря списков data и ставит переданный список index в качестве меток строк. Исходный словарь и список не изменяйте.',
    hint: 'Передайте оба аргумента в конструктор pd.DataFrame(data, index=list(index)).',
    explanation:
      'Собственный индекс из ID пользователей или артикулов сразу делает строки осмысленными: потом к ним удобно обращаться по имени через loc.',
    starterCode: `import pandas as pd

def solve(data: dict, index: list) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    data = {"city": ["Moscow", "Kazan", "Perm"], "orders": [12, 5, 8]}
    idx = ["u10", "u20", "u30"]
    res = solve(data, idx)
    exp = pd.DataFrame({"city": ["Moscow", "Kazan", "Perm"], "orders": [12, 5, 8]}, index=["u10", "u20", "u30"])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    data = {"score": [9.5], "passed": [True]}
    idx = ["row_a"]
    res = solve(data, idx)
    assert list(res.index) == ["row_a"]
    assert list(res.columns) == ["score", "passed"]
    assert bool(res.loc["row_a", "passed"]) is True

def _t3():
    data = {"a": [], "b": []}
    res = solve(data, [])
    assert res.empty
    assert list(res.columns) == ["a", "b"]

__sp_check("Сборка таблицы и проверка меток индекса", _t1)
__sp_check("Одна строка и логический столбец", _t2)
__sp_check("Пустые списки и пустой индекс", _t3)`,
    sampleCases: [
      {
        label: 'Три пользователя',
        input: 'data={"city": ["Moscow", "Kazan"], "orders": [12, 5]}, index=["u1", "u2"]',
        expected: 'DataFrame с индексом ["u1", "u2"]',
      },
      {
        label: 'Пустые данные',
        input: 'data={"a": [], "b": []}, index=[]',
        expected: 'Пустой DataFrame со столбцами ["a", "b"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(data: dict, index: list) -> pd.DataFrame:
    return pd.DataFrame(data, index=list(index))`,
  },
  {
    id: 'pd100-002',
    num: 2,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Доли значений через value_counts',
    prompt:
      'Напишите функцию solve(s) для Series s. Посчитайте доли каждого непустого значения в убывающем порядке через value_counts(normalize=True) и верните полученную Series. Пропуски NaN в расчёт включать не нужно.',
    hint: 'У Series есть метод s.value_counts(normalize=True): по умолчанию он уже игнорирует NaN и сортирует по убыванию.',
    explanation:
      'Относительные частоты сразу показывают перекос классов в таргете или доминирующие категории в логах без деления вручную на длину ряда.',
    starterCode: `import pandas as pd

def solve(s: pd.Series) -> pd.Series:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    s = pd.Series(["ok", "err", "ok", "ok", "warn"])
    res = solve(s)
    exp = pd.Series([0.6, 0.2, 0.2], index=["ok", "err", "warn"])
    pd.testing.assert_series_equal(res, exp, check_names=False, check_dtype=False)

def _t2():
    s = pd.Series(["click", np.nan, "buy", "click", None])
    res = solve(s)
    exp = pd.Series([2 / 3, 1 / 3], index=["click", "buy"])
    pd.testing.assert_series_equal(res, exp, check_names=False, check_dtype=False)

def _t3():
    s = pd.Series([], dtype="object")
    res = solve(s)
    assert isinstance(res, pd.Series)
    assert len(res) == 0

__sp_check("Доли без пропусков", _t1)
__sp_check("Исключение NaN и None из знаменателя", _t2)
__sp_check("Пустая Series", _t3)`,
    sampleCases: [
      {
        label: 'Статусы ответов',
        input: 'Series(["ok", "err", "ok", "ok", "warn"])',
        expected: 'ok: 0.6, err: 0.2, warn: 0.2',
      },
      {
        label: 'Ряд с пропусками',
        input: 'Series(["click", NaN, "buy", "click"])',
        expected: 'click: 0.6667, buy: 0.3333',
      },
    ],
    solutionCode: `import pandas as pd

def solve(s: pd.Series) -> pd.Series:
    return s.value_counts(normalize=True)`,
  },
  {
    id: 'pd100-003',
    num: 3,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Срез начала, хвоста и чётных строк',
    prompt:
      'Напишите функцию solve(df, n), которая возвращает словарь из трёх независимых копий: "head" - первые n строк, "tail" - последние n строк, "even" - строки на чётных позициях (0, 2, 4, ...). Исходные индексы сохраните, саму таблицу df не меняйте.',
    hint: 'Используйте df.head(n).copy(), df.tail(n).copy() и позиционный шаг df.iloc[::2].copy().',
    explanation:
      'При первом знакомстве с новой выгрузкой полезно смотреть не только шапку, но и хвост файла, а заодно разреженную выборку по всей длине.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, n: int) -> dict[str, pd.DataFrame]:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"val": [10, 20, 30, 40, 50]}, index=["a", "b", "c", "d", "e"])
    res = solve(df, 2)
    assert set(res.keys()) == {"head", "tail", "even"}
    pd.testing.assert_frame_equal(res["head"], df.iloc[:2])
    pd.testing.assert_frame_equal(res["tail"], df.iloc[-2:])
    pd.testing.assert_frame_equal(res["even"], df.iloc[[0, 2, 4]])
    res["head"].iloc[0, 0] = -999
    assert df.loc["a", "val"] == 10

def _t2():
    df = pd.DataFrame({"val": [1, 2, 3]})
    res = solve(df, 0)
    assert res["head"].empty and list(res["head"].columns) == ["val"]
    assert res["tail"].empty and list(res["tail"].columns) == ["val"]
    pd.testing.assert_frame_equal(res["even"], df.iloc[[0, 2]])

def _t3():
    df = pd.DataFrame({"val": [7, 8]})
    res = solve(df, 10)
    pd.testing.assert_frame_equal(res["head"], df)
    pd.testing.assert_frame_equal(res["tail"], df)

__sp_check("Срезы head, tail, even и изоляция копий", _t1)
__sp_check("n = 0 даёт пустые head и tail", _t2)
__sp_check("n больше числа строк", _t3)`,
    sampleCases: [
      {
        label: 'Таблица из 5 строк, n=2',
        input: 'val=[10, 20, 30, 40, 50], n=2',
        expected: 'head=[10,20], tail=[40,50], even=[10,30,50]',
      },
      {
        label: 'Нулевой размер окна',
        input: 'val=[1, 2, 3], n=0',
        expected: 'head и tail пустые, even=[1, 3]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, n: int) -> dict[str, pd.DataFrame]:
    return {
        "head": df.head(n).copy(),
        "tail": df.tail(n).copy(),
        "even": df.iloc[::2].copy(),
    }`,
  },
  {
    id: 'pd100-004',
    num: 4,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Отбор только числовых столбцов',
    prompt:
      'Напишите функцию solve(df), которая возвращает копию таблицы только с числовыми столбцами (целые и вещественные числа, без bool, строк и дат) в исходном порядке.',
    hint: 'Вызовите df.select_dtypes(include="number").copy() - ключевое слово "number" само исключает булевы признаки.',
    explanation:
      'Перед расчётом корреляций или передачей признаков в скейлер нужно отделить числа от текста и дат, причём булевы флаги обычно обрабатывают отдельно.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({
        "name": ["Ann", "Bob"],
        "age": [25, 31],
        "vip": [True, False],
        "score": [4.5, 3.8],
        "dt": pd.to_datetime(["2025-01-01", "2025-01-02"]),
    })
    res = solve(df)
    pd.testing.assert_frame_equal(res, df[["age", "score"]], check_dtype=False)
    res.iloc[0, 0] = 99
    assert df.loc[0, "age"] == 25

def _t2():
    df = pd.DataFrame({"city": ["A", "B"], "flag": [True, False]})
    res = solve(df)
    assert res.shape == (2, 0)

__sp_check("Оставлены только int и float", _t1)
__sp_check("Нет числовых столбцов", _t2)`,
    sampleCases: [
      {
        label: 'Смешанные типы',
        input: 'столбцы name(str), age(int), vip(bool), score(float)',
        expected: 'Остались только ["age", "score"]',
      },
      {
        label: 'Без чисел',
        input: 'столбцы city(str), flag(bool)',
        expected: 'Таблица размера (2, 0)',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    return df.select_dtypes(include="number").copy()`,
  },
  {
    id: 'pd100-005',
    num: 5,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Переименование и новый порядок столбцов',
    prompt:
      'Напишите функцию solve(df, rename_map, order). Переименуйте столбцы по словарю rename_map, затем оставьте только столбцы из списка order в заданном там порядке и верните копию. Исходную таблицу df не изменяйте.',
    hint: 'Сначала сделайте df.rename(columns=rename_map), а потом выберите нужный порядок через [order].',
    explanation:
      'После выгрузки из базы названия столбцов часто приходят вразнобой, поэтому их сразу приводят к единому виду и оставляют только нужные поля.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, rename_map: dict[str, str], order: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"User ID": [1, 2], "Amt": [100, 200], "tmp": [0, 1]})
    orig_cols = list(df.columns)
    res = solve(df, {"User ID": "user_id", "Amt": "amount", "missing": "x"}, ["amount", "user_id"])
    assert list(df.columns) == orig_cols
    exp = pd.DataFrame({"amount": [100, 200], "user_id": [1, 2]})
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    df = pd.DataFrame({"b": [1], "a": [2]})
    res = solve(df, {}, ["a", "b"])
    assert list(res.columns) == ["a", "b"]
    assert res.iloc[0].tolist() == [2, 1]

__sp_check("Переименование, отбор и перестановка", _t1)
__sp_check("Пустой словарь замен, только перестановка", _t2)`,
    sampleCases: [
      {
        label: 'Очистка имён и отбор',
        input: 'cols=["User ID", "Amt", "tmp"], order=["amount", "user_id"]',
        expected: 'Таблица со столбцами ["amount", "user_id"]',
      },
      {
        label: 'Только порядок',
        input: 'cols=["b", "a"], rename_map={}, order=["a", "b"]',
        expected: 'Столбцы ["a", "b"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, rename_map: dict[str, str], order: list[str]) -> pd.DataFrame:
    return df.rename(columns=rename_map)[list(order)].copy()`,
  },
  {
    id: 'pd100-006',
    num: 6,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Число уникальных значений по столбцам',
    prompt:
      'Напишите функцию solve(df, include_na=False), которая возвращает Series с количеством уникальных значений в каждом столбце. Если include_na=False, пропуски NaN не учитываются; если include_na=True, сам факт пропуска считается за одно уникальное значение.',
    hint: 'В df.nunique(...) за это отвечает параметр dropna=not include_na.',
    explanation:
      'Проверка числа уникальных значений сразу выдаёт константные признаки (1 значение) и ID-столбцы, где все строки разные.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, include_na: bool = False) -> pd.Series:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "city": ["A", "A", np.nan, "B"],
        "const": [5, 5, 5, 5],
        "empty": [np.nan, np.nan, np.nan, np.nan],
    })
    res = solve(df, include_na=False)
    exp = pd.Series([2, 1, 0], index=["city", "const", "empty"])
    pd.testing.assert_series_equal(res, exp, check_dtype=False)

def _t2():
    df = pd.DataFrame({
        "city": ["A", "A", np.nan, "B"],
        "empty": [np.nan, np.nan, np.nan, np.nan],
    })
    res = solve(df, include_na=True)
    exp = pd.Series([3, 1], index=["city", "empty"])
    pd.testing.assert_series_equal(res, exp, check_dtype=False)

__sp_check("Подсчёт без NaN", _t1)
__sp_check("Подсчёт с учётом NaN", _t2)`,
    sampleCases: [
      {
        label: 'include_na=False',
        input: 'city=["A", "A", NaN, "B"]',
        expected: 'city -> 2',
      },
      {
        label: 'include_na=True',
        input: 'city=["A", "A", NaN, "B"]',
        expected: 'city -> 3',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, include_na: bool = False) -> pd.Series:
    return df.nunique(dropna=not include_na)`,
  },
  {
    id: 'pd100-007',
    num: 7,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Столбец с наибольшим числом пропусков',
    prompt:
      'Напишите функцию solve(df), которая возвращает имя столбца с самым большим числом пропусков NaN. При равенстве выберите первый по порядку столбец. Если пропусков нет вообще или в таблице нет столбцов, верните None.',
    hint: 'Посчитайте na_counts = df.isna().sum(). Если na_counts.empty или na_counts.max() == 0, верните None, иначе na_counts.idxmax().',
    explanation:
      'Быстрый поиск самого «дырявого» столбца помогает сразу решить, выкинуть ли признак целиком или разобраться, почему он не пишется в лог.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> str | None:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "a": [1.0, np.nan, 3.0],
        "b": [np.nan, np.nan, 2.0],
        "c": [np.nan, np.nan, 5.0],
    })
    assert solve(df) == "b"

def _t2():
    df_clean = pd.DataFrame({"x": [1, 2], "y": ["a", "b"]})
    assert solve(df_clean) is None
    df_one = pd.DataFrame({"x": [1, 2], "y": ["a", None]})
    assert solve(df_one) == "y"

def _t3():
    assert solve(pd.DataFrame()) is None
    df_all_na = pd.DataFrame({"z": [np.nan, np.nan], "a": [1.0, np.nan]})
    assert solve(df_all_na) == "z"

__sp_check("Максимум пропусков и тай-брейк в пользу первого столбца", _t1)
__sp_check("Таблица без пропусков и с одним пропуском", _t2)
__sp_check("Пустая таблица и столбец целиком из NaN", _t3)`,
    sampleCases: [
      {
        label: 'Больше всего NaN в b',
        input: 'a: 1 NaN, b: 2 NaN, c: 2 NaN',
        expected: '"b"',
      },
      {
        label: 'Чистая таблица',
        input: 'x=[1, 2], y=["a", "b"]',
        expected: 'None',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> str | None:
    if df.empty and len(df.columns) == 0:
        return None
    na_counts = df.isna().sum()
    if na_counts.empty or int(na_counts.max()) == 0:
        return None
    return str(na_counts.idxmax())`,
  },
  {
    id: 'pd100-008',
    num: 8,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Размер таблицы и расход памяти',
    prompt:
      'Напишите функцию solve(df), которая возвращает словарь с тремя целыми числами (Python int): "rows" - число строк, "cols" - число столбцов и "memory_bytes" - полный объём памяти таблицы в байтах, посчитанный через df.memory_usage(deep=True).sum().',
    hint: 'Число строк и столбцов лежит в df.shape, а память с учётом реальных размеров строк даёт параметр deep=True.',
    explanation:
      'Обычный memory_usage() показывает только размер указателей на строковые объекты, а с deep=True видно настоящую цену текстовых столбцов в RAM.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> dict[str, int]:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"id": [1, 2, 3], "name": ["alpha", "beta", "gamma"]})
    res = solve(df)
    assert type(res["rows"]) is int
    assert type(res["cols"]) is int
    assert type(res["memory_bytes"]) is int
    assert res["rows"] == 3
    assert res["cols"] == 2
    assert res["memory_bytes"] == int(df.memory_usage(deep=True).sum())

def _t2():
    df = pd.DataFrame({"a": pd.Series(dtype="float64")})
    res = solve(df)
    assert res["rows"] == 0 and res["cols"] == 1
    assert res["memory_bytes"] == int(df.memory_usage(deep=True).sum())

__sp_check("Строки, столбцы и deep memory_usage", _t1)
__sp_check("Пустая таблица с одним столбцом", _t2)`,
    sampleCases: [
      {
        label: 'Таблица 3x2',
        input: 'id=[1,2,3], name=["alpha","beta","gamma"]',
        expected: '{"rows": 3, "cols": 2, "memory_bytes": ...}',
      },
      {
        label: '0 строк, 1 столбец',
        input: 'DataFrame со столбцом a без строк',
        expected: '{"rows": 0, "cols": 1, "memory_bytes": ...}',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> dict[str, int]:
    rows, cols = df.shape
    return {
        "rows": int(rows),
        "cols": int(cols),
        "memory_bytes": int(df.memory_usage(deep=True).sum()),
    }`,
  },
  {
    id: 'pd100-009',
    num: 9,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'MultiIndex из списка кортежей',
    prompt:
      'Напишите функцию solve(records) для списка кортежей вида (city, category, revenue). Соберите DataFrame с двухуровневым индексом (MultiIndex) с именами уровней ["city", "category"] и одним столбцом "revenue" в исходном порядке записей.',
    hint: 'Проще всего собрать обычный DataFrame со столбцами ["city", "category", "revenue"] и вызвать .set_index(["city", "category"]).',
    explanation:
      'Двухуровневый индекс часто получается после группировок и помогает доставать срез по паре ключей без лишних фильтров.',
    starterCode: `import pandas as pd

def solve(records: list[tuple[str, str, float]]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    records = [
        ("Moscow", "tech", 120.0),
        ("Moscow", "food", 50.0),
        ("Kazan", "tech", 80.0),
    ]
    res = solve(records)
    assert isinstance(res.index, pd.MultiIndex)
    assert list(res.index.names) == ["city", "category"]
    assert list(res.columns) == ["revenue"]
    assert float(res.loc[("Moscow", "food"), "revenue"]) == 50.0
    assert list(res["revenue"]) == [120.0, 50.0, 80.0]

def _t2():
    res = solve([])
    assert res.empty
    assert isinstance(res.index, pd.MultiIndex)
    assert list(res.index.names) == ["city", "category"]
    assert list(res.columns) == ["revenue"]

__sp_check("Построение MultiIndex и порядок строк", _t1)
__sp_check("Пустой список кортежей", _t2)`,
    sampleCases: [
      {
        label: 'Продажи по городам',
        input: '[("Moscow", "tech", 120.0), ("Kazan", "tech", 80.0)]',
        expected: 'MultiIndex ("city", "category") -> столбец "revenue"',
      },
      {
        label: 'Пустой вход',
        input: '[]',
        expected: 'Пустой DataFrame с тем же MultiIndex и столбцом revenue',
      },
    ],
    solutionCode: `import pandas as pd

def solve(records: list[tuple[str, str, float]]) -> pd.DataFrame:
    return pd.DataFrame(records, columns=["city", "category", "revenue"]).set_index(["city", "category"])`,
  },
  {
    id: 'pd100-010',
    num: 10,
    chapter: 'pd-ch1',
    difficulty: 'base',
    title: 'Сортировка индекса и имён столбцов',
    prompt:
      'Напишите функцию solve(df), которая возвращает копию таблицы с отсортированным по возрастанию индексом строк и отсортированными по алфавиту названиями столбцов. Исходный DataFrame df не изменяйте.',
    hint: 'Вызовите подряд .sort_index(axis=0).sort_index(axis=1).',
    explanation:
      'При сверке двух таблиц или склейке выгрузок из разных источников порядок строк и столбцов часто сбит, а двойной sort_index сразу ставит всё на место.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"c": [1, 2], "a": [3, 4], "b": [5, 6]}, index=[20, 10])
    res = solve(df)
    exp = pd.DataFrame({"a": [4, 3], "b": [6, 5], "c": [2, 1]}, index=[10, 20])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)
    assert list(df.columns) == ["c", "a", "b"]
    assert list(df.index) == [20, 10]

def _t2():
    df = pd.DataFrame({"z": [9], "m": [1]}, index=["row2"])
    res = solve(df)
    assert list(res.columns) == ["m", "z"]
    assert list(res.index) == ["row2"]

__sp_check("Сортировка и строк, и столбцов", _t1)
__sp_check("Таблица из одной строки", _t2)`,
    sampleCases: [
      {
        label: 'Перемешанные оси',
        input: 'index=[20, 10], columns=["c", "a", "b"]',
        expected: 'index=[10, 20], columns=["a", "b", "c"]',
      },
      {
        label: 'Одна строка',
        input: 'index=["row2"], columns=["z", "m"]',
        expected: 'index=["row2"], columns=["m", "z"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    return df.sort_index(axis=0).sort_index(axis=1).copy()`,
  },

  // Глава 2 (pd-ch2) — Выбор данных, маски и сортировка (11–20)
  {
    id: 'pd100-011',
    num: 11,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Срез по меткам строк и диапазону столбцов',
    prompt:
      'Напишите функцию solve(df, row_labels, start_col, end_col), которая выбирает строки по списку меток row_labels и все столбцы от start_col до end_col включительно через loc. Верните копию среза.',
    hint: 'В индексаторе .loc[row_labels, start_col:end_col] правая граница диапазона столбцов включается целиком.',
    explanation:
      'В отличие от обычных срезов Python, loc включает оба конца диапазона. Это выручает, когда нужно забрать блок соседних признаков по их именам.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, row_labels: list, start_col: str, end_col: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame(
        {"id": [1, 2, 3], "a": [10, 20, 30], "b": [40, 50, 60], "c": [70, 80, 90], "tail": [0, 0, 0]},
        index=["r1", "r2", "r3"],
    )
    res = solve(df, ["r3", "r1"], "a", "c")
    exp = df.loc[["r3", "r1"], "a":"c"]
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)
    res.iloc[0, 0] = -1
    assert df.loc["r3", "a"] == 30

def _t2():
    df = pd.DataFrame({"x": [5, 6], "y": [7, 8]}, index=["i0", "i1"])
    res = solve(df, ["i1"], "x", "x")
    assert list(res.columns) == ["x"]
    assert list(res.index) == ["i1"]
    assert res.loc["i1", "x"] == 6

__sp_check("Несколько меток и срез столбцов", _t1)
__sp_check("Одинаковые границы start_col и end_col", _t2)`,
    sampleCases: [
      {
        label: 'Блок признаков a:c',
        input: 'row_labels=["r3", "r1"], start_col="a", end_col="c"',
        expected: 'Строки r3, r1 и столбцы ["a", "b", "c"]',
      },
      {
        label: 'Один столбец',
        input: 'row_labels=["i1"], start_col="x", end_col="x"',
        expected: 'DataFrame 1x1 со значением столбца x',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, row_labels: list, start_col: str, end_col: str) -> pd.DataFrame:
    return df.loc[row_labels, start_col:end_col].copy()`,
  },
  {
    id: 'pd100-012',
    num: 12,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Каждая k-я строка по позиции',
    prompt:
      'Напишите функцию solve(df, k, offset=1), которая отбирает строки по позициям, начиная с offset и с шагом k (offset, offset + k, ...). Сохраните исходные индексы и верните копию.',
    hint: 'Для позиционных срезов с шагом подойдёт df.iloc[offset::k].copy().',
    explanation:
      'Так удобно прореживать высокочастотные датчики или вытаскивать чётные/нечётные строки, не оглядываясь на дырки в индексе.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, k: int, offset: int = 1) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"x": [10, 20, 30, 40, 50, 60]}, index=[100, 101, 102, 103, 104, 105])
    res = solve(df, k=2, offset=1)
    pd.testing.assert_frame_equal(res, df.iloc[[1, 3, 5]], check_dtype=False)
    res.iloc[0, 0] = -1
    assert df.loc[101, "x"] == 20

def _t2():
    df = pd.DataFrame({"x": [1, 2, 3, 4, 5, 6, 7]})
    res = solve(df, k=3, offset=0)
    pd.testing.assert_frame_equal(res, df.iloc[[0, 3, 6]], check_dtype=False)

def _t3():
    df = pd.DataFrame({"x": [1, 2]})
    res = solve(df, k=2, offset=5)
    assert res.empty and list(res.columns) == ["x"]

__sp_check("Нечётные позиции с шагом 2", _t1)
__sp_check("Шаг 3 от нуля", _t2)
__sp_check("offset больше длины таблицы", _t3)`,
    sampleCases: [
      {
        label: 'Нечётные строки',
        input: '6 строк, k=2, offset=1',
        expected: 'Строки на позициях 1, 3, 5',
      },
      {
        label: 'Шаг 3 с начала',
        input: '7 строк, k=3, offset=0',
        expected: 'Строки на позициях 0, 3, 6',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, k: int, offset: int = 1) -> pd.DataFrame:
    return df.iloc[offset::k].copy()`,
  },
  {
    id: 'pd100-013',
    num: 13,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Фильтрация диапазона через between',
    prompt:
      'Напишите функцию solve(df, col, low, high), которая оставляет строки со значениями столбца col в отрезке [low, high] включительно. Строки с NaN в col должны отсеиваться. Сбросьте индекс (reset_index(drop=True)) и не меняйте исходную таблицу.',
    hint: 'Маска df[col].between(low, high, inclusive="both") короче двойного сравнения и сама возвращает False для NaN.',
    explanation:
      'between заменяет громоздкое (col >= low) & (col <= high) и сразу читается как обычная проверка интервала.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, low: float, high: float) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"id": [1, 2, 3, 4, 5], "price": [99.0, 100.0, 250.0, 500.0, 500.1]})
    res = solve(df, "price", 100.0, 500.0)
    assert list(res["id"]) == [2, 3, 4]
    assert list(res.index) == [0, 1, 2]
    assert len(df) == 5

def _t2():
    df = pd.DataFrame({"id": [1, 2, 3], "price": [np.nan, 150.0, 10.0]})
    res = solve(df, "price", 100.0, 200.0)
    assert list(res["id"]) == [2]
    assert list(res.index) == [0]

__sp_check("Обе границы включены", _t1)
__sp_check("NaN отсеивается, индекс сбрасывается", _t2)`,
    sampleCases: [
      {
        label: 'Граничные значения',
        input: 'price=[99, 100, 250, 500, 501], [100, 500]',
        expected: 'Строки со значениями 100, 250, 500',
      },
      {
        label: 'Строки с NaN',
        input: 'price=[NaN, 150, 10], [100, 200]',
        expected: 'Только строка со значением 150',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, low: float, high: float) -> pd.DataFrame:
    mask = df[col].between(low, high, inclusive="both")
    return df.loc[mask].copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-014',
    num: 14,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Белый и чёрный списки через isin',
    prompt:
      'Напишите функцию solve(df, allowed_statuses, blocked_countries) для таблицы со столбцами status и country. Оставьте строки, где status входит в allowed_statuses, а country НЕ входит в blocked_countries. Сбросьте индекс и верните копию.',
    hint: 'Объедините df["status"].isin(allowed_statuses) и ~df["country"].isin(blocked_countries) через оператор &.',
    explanation:
      'Отрицание тильдой ~ превращает любой положительный фильтр isin в чёрный список без циклов по строкам.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, allowed_statuses: list[str], blocked_countries: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"id": 1, "status": "paid", "country": "RU"},
        {"id": 2, "status": "paid", "country": "XX"},
        {"id": 3, "status": "pending", "country": "KZ"},
        {"id": 4, "status": "cancel", "country": "RU"},
    ])
    res = solve(df, ["paid", "pending"], ["XX"])
    assert list(res["id"]) == [1, 3]
    assert list(res.index) == [0, 1]

def _t2():
    df = pd.DataFrame([{"id": 1, "status": "paid", "country": "RU"}])
    res1 = solve(df, [], ["XX"])
    assert res1.empty and list(res1.columns) == ["id", "status", "country"]
    res2 = solve(df, ["paid"], [])
    assert list(res2["id"]) == [1]

__sp_check("Допустимые статусы без заблокированных стран", _t1)
__sp_check("Пустой белый или чёрный список", _t2)`,
    sampleCases: [
      {
        label: 'Фильтр заказов',
        input: 'allowed=["paid", "pending"], blocked=["XX"]',
        expected: 'Заказы с paid/pending, кроме country=="XX"',
      },
      {
        label: 'Пустой белый список',
        input: 'allowed=[], blocked=["XX"]',
        expected: 'Пустой DataFrame с теми же столбцами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, allowed_statuses: list[str], blocked_countries: list[str]) -> pd.DataFrame:
    mask = df["status"].isin(allowed_statuses) & ~df["country"].isin(blocked_countries)
    return df.loc[mask].copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-015',
    num: 15,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Составное логическое условие с & и |',
    prompt:
      'Напишите функцию solve(df) для таблицы с полями plan, spent и is_active. Оставьте только активных пользователей (is_active == True), у которых либо spent >= 1000, либо plan == "enterprise". Верните копию со сброшенным индексом.',
    hint: 'Не забудьте обернуть каждое сравнение и блок с | в круглые скобки, иначе оператор & перехватит приоритет.',
    explanation:
      'Побитовые операторы & и | в Python имеют более высокий приоритет, чем == и >=, поэтому без скобок вокруг каждого подусловия Pandas упадёт с TypeError.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"id": 1, "plan": "free", "spent": 1200.0, "is_active": True},
        {"id": 2, "plan": "enterprise", "spent": 0.0, "is_active": True},
        {"id": 3, "plan": "enterprise", "spent": 5000.0, "is_active": False},
        {"id": 4, "plan": "pro", "spent": 999.0, "is_active": True},
        {"id": 5, "plan": "pro", "spent": 1000.0, "is_active": True},
    ])
    res = solve(df)
    assert list(res["id"]) == [1, 2, 5]
    assert list(res.index) == [0, 1, 2]

def _t2():
    df = pd.DataFrame([{"id": 1, "plan": "free", "spent": 100.0, "is_active": False}])
    res = solve(df)
    assert res.empty and list(res.columns) == ["id", "plan", "spent", "is_active"]

__sp_check("Проверка приоритета скобок при & и |", _t1)
__sp_check("Никто не прошёл фильтр", _t2)`,
    sampleCases: [
      {
        label: 'Отбор платящих и enterprise',
        input: 'active+free+1200, active+enterprise+0, inactive+enterprise+5000',
        expected: 'Первые две строки',
      },
      {
        label: 'Неактивный клиент',
        input: 'active=False, spent=100, plan="free"',
        expected: 'Пустой DataFrame',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    mask = (df["is_active"] == True) & ((df["spent"] >= 1000) | (df["plan"] == "enterprise"))
    return df.loc[mask].copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-016',
    num: 16,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Топ-n строк с сохранением ничьих',
    prompt:
      'Напишите функцию solve(df, col, n), которая выбирает n самых больших строк по столбцу col, но при равенстве значений на нижней границе оставляет всех совпавших претендентов. Если n <= 0, верните пустую таблицу с теми же столбцами. Сбросьте индекс.',
    hint: 'Метод df.nlargest(n, columns=col, keep="all") сам тянет все строки на пограничном значении.',
    explanation:
      'Когда в топ-3 на третьем месте сразу два товара с одинаковыми продажами, отрезать одного по порядку строк в файле несправедливо. Параметр keep="all" решает это штатно.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, n: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"item": "A", "score": 40},
        {"item": "B", "score": 50},
        {"item": "C", "score": 40},
        {"item": "D", "score": 10},
    ])
    res = solve(df, "score", 2)
    assert list(res["item"]) == ["B", "A", "C"]
    assert list(res.index) == [0, 1, 2]

def _t2():
    df = pd.DataFrame([{"item": "A", "score": 10}, {"item": "B", "score": 20}])
    res0 = solve(df, "score", 0)
    assert res0.empty and list(res0.columns) == ["item", "score"]
    res_big = solve(df, "score", 5)
    assert list(res_big["item"]) == ["B", "A"]

__sp_check("Ничья на границе n=2 расширяет выдачу", _t1)
__sp_check("n=0 и n больше числа строк", _t2)`,
    sampleCases: [
      {
        label: 'Ничья на втором месте',
        input: 'scores=[40, 50, 40, 10], n=2',
        expected: '3 строки: 50, 40, 40',
      },
      {
        label: 'Нулевой лимит',
        input: 'n=0',
        expected: 'Пустая таблица с исходными столбцами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, n: int) -> pd.DataFrame:
    if n <= 0:
        return df.iloc[0:0].copy().reset_index(drop=True)
    return df.nlargest(n, columns=col, keep="all").reset_index(drop=True)`,
  },
  {
    id: 'pd100-017',
    num: 17,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Сортировка по трём столбцам в разные стороны',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами department, score и name. Отсортируйте строки по department по возрастанию, затем по score по убыванию, а при равенстве баллов - по name по алфавиту. Сбросьте индекс и не меняйте исходный df.',
    hint: 'Передайте в sort_values списки столбцов и флагов ascending=[True, False, True].',
    explanation:
      'Разнонаправленная сортировка с запасным ключом (тай-брейком) гарантирует, что порядок строк не зависит от случайного порядка записи в исходном файле.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"department": "sales", "score": 80, "name": "Boris"},
        {"department": "eng", "score": 70, "name": "Zoe"},
        {"department": "sales", "score": 80, "name": "Anna"},
        {"department": "eng", "score": 95, "name": "Max"},
        {"department": "sales", "score": 90, "name": "Oleg"},
    ])
    res = solve(df)
    assert list(res["name"]) == ["Max", "Zoe", "Oleg", "Anna", "Boris"]
    assert list(res.index) == [0, 1, 2, 3, 4]
    assert df.loc[0, "name"] == "Boris"

def _t2():
    empty = pd.DataFrame(columns=["department", "score", "name"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["department", "score", "name"]

__sp_check("Смешанное направление сортировки и тай-брейк", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Два отдела и равный score',
        input: 'sales:(80,Boris), (80,Anna), (90,Oleg); eng:(70,Zoe), (95,Max)',
        expected: 'Max, Zoe, Oleg, Anna, Boris',
      },
      {
        label: 'Пустая таблица',
        input: '0 строк',
        expected: 'Пустой DataFrame с теми же столбцами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    return df.sort_values(
        by=["department", "score", "name"],
        ascending=[True, False, True],
    ).reset_index(drop=True)`,
  },
  {
    id: 'pd100-018',
    num: 18,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Лучшая строка в каждой группе через idxmax',
    prompt:
      'Напишите функцию solve(df, group_col, val_col). Для каждого значения group_col выберите ровно одну строку с максимальным val_col (при равенстве - первую по порядку, пропуски NaN в val_col не учитываются; если в группе одни NaN, пропустите её). Отсортируйте результат по group_col по возрастанию и сбросьте индекс.',
    hint: 'Сначала отбросьте строки с NaN в [group_col, val_col], затем найдите индексы максимумов через groupby(group_col)[val_col].idxmax() и заберите их через df.loc[idx].',
    explanation:
      'groupby.max() возвращает только число, теряя остальные столбцы строки (например, название модели или дату пика), а idxmax() сразу даёт позицию нужной записи.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, group_col: str, val_col: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"team": "B", "model": "rf", "f1": 0.81},
        {"team": "A", "model": "lr", "f1": 0.75},
        {"team": "B", "model": "gbdt", "f1": 0.81},
        {"team": "A", "model": "xgb", "f1": 0.88},
    ])
    res = solve(df, "team", "f1")
    assert list(res["team"]) == ["A", "B"]
    assert list(res["model"]) == ["xgb", "rf"]
    assert list(res.index) == [0, 1]

def _t2():
    df = pd.DataFrame([
        {"team": "C", "model": "m1", "f1": np.nan},
        {"team": "A", "model": "m2", "f1": np.nan},
        {"team": "A", "model": "m3", "f1": 0.65},
    ])
    res = solve(df, "team", "f1")
    assert list(res["team"]) == ["A"]
    assert list(res["model"]) == ["m3"]

__sp_check("Максимум по группе и сохранение первой ничьей", _t1)
__sp_check("Группа целиком из NaN пропускается без ошибки", _t2)`,
    sampleCases: [
      {
        label: 'Две команды и ничья у B',
        input: 'A:(lr 0.75, xgb 0.88), B:(rf 0.81, gbdt 0.81)',
        expected: 'A -> xgb (0.88), B -> rf (0.81)',
      },
      {
        label: 'Группа с одними NaN',
        input: 'C:[NaN], A:[NaN, 0.65]',
        expected: 'Только A (0.65)',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, group_col: str, val_col: str) -> pd.DataFrame:
    valid = df.dropna(subset=[group_col, val_col])
    if valid.empty:
        return df.iloc[0:0].copy().reset_index(drop=True)
    idx = valid.groupby(group_col)[val_col].idxmax()
    return df.loc[idx].sort_values(group_col, ascending=True).reset_index(drop=True)`,
  },
  {
    id: 'pd100-019',
    num: 19,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Поиск по регулярному выражению через str.contains',
    prompt:
      'Напишите функцию solve(df, col, pattern), которая отбирает строки, где столбец col подходит под регулярное выражение pattern без учёта регистра. Строки с NaN не должны вызывать ошибку и в результат не попадают. Сбросьте индекс и верните копию.',
    hint: 'Вызовите df[col].astype("string").str.contains(pattern, case=False, na=False, regex=True).',
    explanation:
      'Без na=False маска получает NaN на пустых ячейках, и Pandas запрещает подставлять её в df[...]. А приведение к "string" спасает, даже если весь столбец оказался пустым.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, pattern: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "id": [1, 2, 3, 4],
        "msg": ["ERROR: timeout", None, "warn: retry", "Fatal Error 502"],
    })
    res = solve(df, "msg", r"error")
    assert list(res["id"]) == [1, 4]
    assert list(res.index) == [0, 1]

def _t2():
    df = pd.DataFrame({"id": [1, 2, 3], "msg": ["code-12", "code-abc", "id-99"]})
    res = solve(df, "msg", r"^code-\\d+$")
    assert list(res["id"]) == [1]

def _t3():
    df = pd.DataFrame({"id": [1, 2], "msg": [np.nan, np.nan]})
    res = solve(df, "msg", r"err")
    assert res.empty and list(res.columns) == ["id", "msg"]

__sp_check("Регистронезависимый поиск и защита от None", _t1)
__sp_check("Регулярное выражение со спецсимволами", _t2)
__sp_check("Столбец целиком из NaN", _t3)`,
    sampleCases: [
      {
        label: 'Поиск error в логах',
        input: 'msg=["ERROR: timeout", None, "Fatal Error 502"], pattern="error"',
        expected: 'Строки 1 и 4',
      },
      {
        label: 'Regex с цифрами',
        input: 'msg=["code-12", "code-abc"], pattern=r"^code-\\d+$"',
        expected: 'Только "code-12"',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, pattern: str) -> pd.DataFrame:
    mask = df[col].astype("string").str.contains(pattern, case=False, na=False, regex=True)
    return df.loc[mask].copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-020',
    num: 20,
    chapter: 'pd-ch2',
    difficulty: 'base',
    title: 'Отбор столбцов по порогу заполненности',
    prompt:
      'Напишите функцию solve(df, min_valid), которая оставляет только те столбцы, где число непустых (не-NaN) значений не меньше min_valid. Верните копию таблицы в исходном порядке столбцов.',
    hint: 'Посчитайте число заполненных ячеек в столбцах через df.notna().sum() >= min_valid и выберите их через df.loc[:, ...].',
    explanation:
      'Если в выгрузке есть столбцы, заполненные на 2% строк, проще отсечь их по порогу перед обучением модели, чем гадать, чем заполнить пустоту.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, min_valid: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "a": [1.0, 2.0, 3.0, 4.0],
        "b": [1.0, np.nan, np.nan, np.nan],
        "c": [10.0, np.nan, 30.0, np.nan],
    })
    res = solve(df, 2)
    pd.testing.assert_frame_equal(res, df[["a", "c"]], check_dtype=False)
    res.iloc[0, 0] = -9
    assert df.loc[0, "a"] == 1.0

def _t2():
    df = pd.DataFrame({"a": [1.0, np.nan], "b": [np.nan, np.nan]})
    res = solve(df, 3)
    assert res.shape == (2, 0)
    res0 = solve(df, 0)
    assert list(res0.columns) == ["a", "b"]

__sp_check("Отбор столбцов с >= 2 непустых значений", _t1)
__sp_check("Порог выше числа строк и порог 0", _t2)`,
    sampleCases: [
      {
        label: 'Порог 2 из 4 строк',
        input: 'a(4 валидных), b(1), c(2), min_valid=2',
        expected: 'Столбцы ["a", "c"]',
      },
      {
        label: 'Завышенный порог',
        input: '2 строки, min_valid=3',
        expected: 'Таблица с 0 столбцов',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, min_valid: int) -> pd.DataFrame:
    keep = df.notna().sum(axis=0) >= min_valid
    return df.loc[:, keep].copy()`,
  },

  // Глава 3 (pd-ch3) — Пропуски NaN, дубликаты и типы (21–30)
  {
    id: 'pd100-021',
    num: 21,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Отбор строк с числом пропусков не больше k',
    prompt:
      'Напишите функцию solve(df, max_na), которая оставляет строки, содержащие не более max_na пропусков NaN по всем столбцам. Сбросьте индекс и верните копию.',
    hint: 'Количество пропусков в каждой строке даёт df.isna().sum(axis=1).',
    explanation:
      'Когда в анкете из 10 полей человек заполнил только одно, восстанавливать остальные 9 медианами бессмысленно - такую строку лучше отбросить.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, max_na: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "a": [1.0, np.nan, np.nan, 4.0],
        "b": [10.0, 20.0, np.nan, np.nan],
        "c": [5.0, 6.0, 7.0, 8.0],
    })
    res = solve(df, 1)
    assert list(res["c"]) == [5.0, 6.0, 8.0]
    assert list(res.index) == [0, 1, 2]

def _t2():
    df = pd.DataFrame({"a": [1.0, np.nan], "b": [2.0, 3.0]})
    res = solve(df, 0)
    assert len(res) == 1 and res.loc[0, "a"] == 1.0

__sp_check("Допустимо до 1 пропуска в строке", _t1)
__sp_check("max_na = 0 оставляет только полные строки", _t2)`,
    sampleCases: [
      {
        label: 'Не более 1 пропуска',
        input: 'строки с 0, 1, 2 и 1 пропусками, max_na=1',
        expected: '3 строки (строка с 2 NaN удалена)',
      },
      {
        label: 'Только полные строки',
        input: 'max_na=0',
        expected: 'Строки без единого NaN',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, max_na: int) -> pd.DataFrame:
    mask = df.isna().sum(axis=1) <= max_na
    return df.loc[mask].copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-022',
    num: 22,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Заполнение пропусков медианами по словарю',
    prompt:
      'Напишите функцию solve(df, cols), которая заполняет пропуски в указанных числовых столбцах cols их медианами (если весь столбец состоит из NaN - заполните 0.0). Передайте словарь значений в fillna без inplace=True и верните копию, не меняя df.',
    hint: 'Соберите словарь df[cols].median().fillna(0.0).to_dict() и передайте его в out.fillna(...).',
    explanation:
      'В Pandas 2.2 inplace-вызовы на срезах столбцов часто не работают из-за Copy-on-Write и вызывают предупреждения. Передача словаря в fillna меняет сразу все нужные столбцы одним чистым вызовом.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, cols: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "a": [10.0, np.nan, 30.0, 20.0],
        "b": [np.nan, 5.0, 15.0, np.nan],
        "untouched": [1.0, np.nan, 3.0, 4.0],
    })
    res = solve(df, ["a", "b"])
    assert df["a"].isna().sum() == 1
    assert np.allclose(res["a"], [10.0, 20.0, 30.0, 20.0])
    assert np.allclose(res["b"], [10.0, 5.0, 15.0, 10.0])
    assert pd.isna(res.loc[1, "untouched"])

def _t2():
    df = pd.DataFrame({"all_na": [np.nan, np.nan], "x": [1.0, 2.0]})
    res = solve(df, ["all_na"])
    assert np.allclose(res["all_na"], [0.0, 0.0])

__sp_check("Заполнение медианами только выбранных столбцов", _t1)
__sp_check("Столбец целиком из NaN заполняется 0.0", _t2)`,
    sampleCases: [
      {
        label: 'Два числовых столбца',
        input: 'a=[10, NaN, 30, 20], b=[NaN, 5, 15, NaN], cols=["a", "b"]',
        expected: 'a->20.0 на месте NaN, b->10.0 на месте NaN',
      },
      {
        label: 'Пустой столбец',
        input: 'all_na=[NaN, NaN], cols=["all_na"]',
        expected: 'all_na=[0.0, 0.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, cols: list[str]) -> pd.DataFrame:
    out = df.copy()
    if not cols:
        return out
    medians = out[cols].median().fillna(0.0).to_dict()
    return out.fillna(medians)`,
  },
  {
    id: 'pd100-023',
    num: 23,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Протяжка значений вперёд и назад (.ffill / .bfill)',
    prompt:
      'Напишите функцию solve(s) для Series s. Сначала протяните последнее известное значение вперёд через .ffill(), а затем закройте оставшиеся пропуски в самом начале ряда через .bfill(). Верните новую Series, не меняя s.',
    hint: 'В Pandas 2.2 вместо устаревшего fillna(method="ffill") используйте цепочку s.ffill().bfill().',
    explanation:
      'Сенсоры или курсы валют в выходные приходят с дырками: протяжка вперёд берёт вчерашнее значение, а bfill закрывает первые дни до первого измерения.',
    starterCode: `import pandas as pd

def solve(s: pd.Series) -> pd.Series:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    s = pd.Series([np.nan, 10.0, np.nan, np.nan, 25.0, np.nan])
    res = solve(s)
    assert s.isna().sum() == 4
    exp = pd.Series([10.0, 10.0, 10.0, 10.0, 25.0, 25.0])
    pd.testing.assert_series_equal(res, exp, check_dtype=False)

def _t2():
    s = pd.Series([np.nan, np.nan])
    res = solve(s)
    assert res.isna().all()

__sp_check("Протяжка в начале, середине и конце ряда", _t1)
__sp_check("Ряд целиком из NaN остаётся NaN", _t2)`,
    sampleCases: [
      {
        label: 'Дырки со всех сторон',
        input: '[NaN, 10.0, NaN, 25.0, NaN]',
        expected: '[10.0, 10.0, 10.0, 25.0, 25.0]',
      },
      {
        label: 'Одни пропуски',
        input: '[NaN, NaN]',
        expected: '[NaN, NaN]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(s: pd.Series) -> pd.Series:
    return s.ffill().bfill()`,
  },
  {
    id: 'pd100-024',
    num: 24,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Линейная интерполяция ряда',
    prompt:
      'Напишите функцию solve(s) для числовой Series s, которая заполняет пропуски линейной интерполяцией в прямом направлении (параметры interpolate по умолчанию: method="linear", limit_direction="forward"). Верните новую Series.',
    hint: 'Вызовите s.interpolate(method="linear") - внутренние разрывы заполнятся равномерными шагами, а хвостовые NaN возьмут последнее известное значение.',
    explanation:
      'Если температура или трафик плавно меняются во времени, ступенька от ffill даёт скачок, а линейная интерполяция аккуратно соединяет соседние точки.',
    starterCode: `import pandas as pd

def solve(s: pd.Series) -> pd.Series:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    s = pd.Series([10.0, np.nan, np.nan, 40.0])
    res = solve(s)
    assert np.allclose(res, [10.0, 20.0, 30.0, 40.0])
    assert s.isna().sum() == 2

def _t2():
    s = pd.Series([np.nan, 2.0, np.nan, 6.0, np.nan])
    res = solve(s)
    assert pd.isna(res.iloc[0])
    assert np.allclose(res.iloc[1:], [2.0, 4.0, 6.0, 6.0])

__sp_check("Равномерные шаги между 10 и 40", _t1)
__sp_check("Начальный NaN не заполняется, хвостовой протягивается", _t2)`,
    sampleCases: [
      {
        label: 'Внутренний разрыв',
        input: '[10.0, NaN, NaN, 40.0]',
        expected: '[10.0, 20.0, 30.0, 40.0]',
      },
      {
        label: 'Пропуски на краях',
        input: '[NaN, 2.0, NaN, 6.0, NaN]',
        expected: '[NaN, 2.0, 4.0, 6.0, 6.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(s: pd.Series) -> pd.Series:
    return s.astype(float).interpolate(method="linear")`,
  },
  {
    id: 'pd100-025',
    num: 25,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Удаление строк с пропусками в обязательных полях',
    prompt:
      'Напишите функцию solve(df, required_cols), которая удаляет только те строки, где есть пропуск хотя бы в одном из столбцов required_cols. Пропуски в остальных столбцах удалять не нужно. Сбросьте индекс и верните копию.',
    hint: 'Параметр subset=required_cols в методе dropna проверяет только указанные столбцы.',
    explanation:
      'Голый df.dropna() без subset часто выкидывает половину таблицы из-за необязательного комментария в последнем столбце.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, required_cols: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"id": 1, "email": "a@x", "note": np.nan},
        {"id": 2, "email": np.nan, "note": "ok"},
        {"id": 3, "email": "b@x", "note": "vip"},
    ])
    res = solve(df, ["id", "email"])
    assert list(res["id"]) == [1, 3]
    assert list(res.index) == [0, 1]
    assert pd.isna(res.loc[0, "note"])

def _t2():
    df = pd.DataFrame({"a": [1.0, np.nan]})
    res = solve(df, [])
    assert len(res) == 2

__sp_check("Удаляются пропуски только из required_cols", _t1)
__sp_check("Пустой список required_cols сохраняет все строки", _t2)`,
    sampleCases: [
      {
        label: 'Необязательный note с NaN',
        input: 'required=["id", "email"], note может быть NaN',
        expected: 'Строка с NaN в note остаётся, с NaN в email - удалена',
      },
      {
        label: 'Нет обязательных полей',
        input: 'required=[]',
        expected: 'Все строки сохранены',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, required_cols: list[str]) -> pd.DataFrame:
    if not required_cols:
        return df.copy().reset_index(drop=True)
    return df.dropna(subset=required_cols).copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-026',
    num: 26,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Последняя запись по ключу без сортировки',
    prompt:
      'Напишите функцию solve(df, key_cols), которая убирает дубликаты по столбцам key_cols, оставляя последнее вхождение в исходном порядке таблицы. Сбросьте индекс и не меняйте df.',
    hint: 'Передайте в drop_duplicates параметры subset=key_cols и keep="last".',
    explanation:
      'Если таблица уже приходит отсортированной по времени лога, keep="last" сразу оставляет актуальное состояние каждого заказа или профиля.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, key_cols: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user": 1, "city": "A", "ver": 1},
        {"user": 2, "city": "B", "ver": 1},
        {"user": 1, "city": "A", "ver": 2},
        {"user": 1, "city": "C", "ver": 1},
    ])
    res = solve(df, ["user", "city"])
    assert list(res["ver"]) == [1, 2, 1]
    assert list(res["city"]) == ["B", "A", "C"]
    assert list(res.index) == [0, 1, 2]
    assert len(df) == 4

def _t2():
    df = pd.DataFrame(columns=["user", "val"])
    res = solve(df, ["user"])
    assert res.empty and list(res.columns) == ["user", "val"]

__sp_check("keep='last' сохраняет порядок последних вхождений", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Обновление версии записи',
        input: '(1,A,v1), (2,B,v1), (1,A,v2)',
        expected: '(2,B,v1), (1,A,v2)',
      },
      {
        label: 'Составной ключ',
        input: 'key_cols=["user", "city"]',
        expected: '(1, A) и (1, C) считаются разными ключами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, key_cols: list[str]) -> pd.DataFrame:
    return df.drop_duplicates(subset=key_cols, keep="last").copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-027',
    num: 27,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Подсчёт повторяющихся групп',
    prompt:
      'Напишите функцию solve(df, key_cols), которая находит комбинации значений в key_cols, встречающиеся минимум 2 раза. Верните DataFrame со столбцами [*key_cols, "count"], отсортированный по count по убыванию и по key_cols по возрастанию, со сброшенным индексом.',
    hint: 'Сгруппируйте по key_cols через .groupby(key_cols, as_index=False).size(), переименуйте "size" в "count" и оставьте count >= 2.',
    explanation:
      'Обычный .duplicated() лишь помечает лишние строки, а сводка с числом повторов сразу показывает масштаб проблемы и самые частые коллизии.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, key_cols: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user": 2, "day": "mon"},
        {"user": 1, "day": "mon"},
        {"user": 2, "day": "mon"},
        {"user": 3, "day": "tue"},
        {"user": 1, "day": "mon"},
        {"user": 1, "day": "mon"},
        {"user": 2, "day": "tue"},
    ])
    res = solve(df, ["user", "day"])
    exp = pd.DataFrame([
        {"user": 1, "day": "mon", "count": 3},
        {"user": 2, "day": "mon", "count": 2},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False, check_index_type=False)

def _t2():
    df = pd.DataFrame([{"user": 1, "day": "mon"}, {"user": 2, "day": "mon"}])
    res = solve(df, ["user", "day"])
    assert res.empty and list(res.columns) == ["user", "day", "count"]

__sp_check("Подсчёт и сортировка дублирующихся ключей", _t1)
__sp_check("Нет повторов -> пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Повторные события',
        input: '(1,mon) x3, (2,mon) x2, (3,tue) x1',
        expected: '[(1,mon,3), (2,mon,2)]',
      },
      {
        label: 'Все ключи уникальны',
        input: '(1,mon), (2,mon)',
        expected: 'Пустой DataFrame со столбцами ["user", "day", "count"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, key_cols: list[str]) -> pd.DataFrame:
    cols = [*key_cols, "count"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    counts = df.groupby(key_cols, as_index=False).size().rename(columns={"size": "count"})
    dups = counts[counts["count"] >= 2]
    if dups.empty:
        return pd.DataFrame(columns=cols)
    return dups.sort_values(
        by=["count", *key_cols],
        ascending=[False, *([True] * len(key_cols))],
    ).reset_index(drop=True)[cols]`,
  },
  {
    id: 'pd100-028',
    num: 28,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Преобразование грязных строк в числа',
    prompt:
      'Напишите функцию solve(df, col), которая приводит столбец col к числовому типу через pd.to_numeric(..., errors="coerce"). Нечитаемые строки вроде "N/A" или "--" должны превратиться в NaN. Верните копию, не меняя исходный df.',
    hint: 'Скопируйте таблицу и запишите out[col] = pd.to_numeric(out[col], errors="coerce").',
    explanation:
      'В реальных CSV достаточно одной строки "нет данных" в середине столбца, чтобы весь столбец загрузился как object и сломал среднее и графики.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"price": ["10", " 25.5 ", "N/A", "--", "-3"]})
    res = solve(df, "price")
    assert df["price"].dtype == object
    assert pd.api.types.is_numeric_dtype(res["price"])
    assert np.isclose(res.loc[0, "price"], 10.0)
    assert np.isclose(res.loc[1, "price"], 25.5)
    assert pd.isna(res.loc[2, "price"]) and pd.isna(res.loc[3, "price"])
    assert np.isclose(res.loc[4, "price"], -3.0)

def _t2():
    df = pd.DataFrame({"price": ["1", "2", "3"]})
    res = solve(df, "price")
    assert pd.api.types.is_numeric_dtype(res["price"])
    assert list(res["price"]) == [1, 2, 3]

__sp_check("Мусорные строки становятся NaN", _t1)
__sp_check("Чистые целые строки становятся числами", _t2)`,
    sampleCases: [
      {
        label: 'Числа и мусор',
        input: 'price=["10", " 25.5 ", "N/A", "-3"]',
        expected: '[10.0, 25.5, NaN, -3.0]',
      },
      {
        label: 'Строковые числа без мусора',
        input: 'price=["1", "2", "3"]',
        expected: '[1, 2, 3] (числовой dtype)',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    out = df.copy()
    out[col] = pd.to_numeric(out[col], errors="coerce")
    return out`,
  },
  {
    id: 'pd100-029',
    num: 29,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Обрезка выбросов через clip',
    prompt:
      'Напишите функцию solve(df, col, lower, upper), которая ограничивает значения столбца col отрезком [lower, upper]: всё меньше lower становится равно lower, всё больше upper - равно upper, а NaN остаются на месте. Верните копию, не меняя df.',
    hint: 'Используйте out[col] = out[col].clip(lower=lower, upper=upper) на копии таблицы.',
    explanation:
      'В отличие от удаления строк с выбросами, клиппинг сохраняет размер выборки и просто прижимает ошибки датчика или отрицательные чеки к разумным границам.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, lower: float, upper: float) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"qty": [-5.0, 0.0, 3.0, 100.0, np.nan]})
    res = solve(df, "qty", 0.0, 10.0)
    assert df.loc[0, "qty"] == -5.0
    assert np.allclose(res["qty"].iloc[:4], [0.0, 0.0, 3.0, 10.0])
    assert pd.isna(res.loc[4, "qty"])

def _t2():
    df = pd.DataFrame({"qty": [1, 2, 3]})
    res = solve(df, "qty", 1, 3)
    assert list(res["qty"]) == [1, 2, 3]

__sp_check("Прижатие к границам и сохранение NaN", _t1)
__sp_check("Значения внутри диапазона не меняются", _t2)`,
    sampleCases: [
      {
        label: 'Отрицательные и выброс',
        input: 'qty=[-5, 0, 3, 100, NaN], [0, 10]',
        expected: '[0, 0, 3, 10, NaN]',
      },
      {
        label: 'Без выбросов',
        input: 'qty=[1, 2, 3], [1, 3]',
        expected: '[1, 2, 3]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, lower: float, upper: float) -> pd.DataFrame:
    out = df.copy()
    out[col] = out[col].clip(lower=lower, upper=upper)
    return out`,
  },
  {
    id: 'pd100-030',
    num: 30,
    chapter: 'pd-ch3',
    difficulty: 'base',
    title: 'Безопасная замена по условию через mask',
    prompt:
      'Напишите функцию solve(df, col, threshold, replacement). В копии таблицы замените все значения в col, которые строго больше threshold, на replacement. Пропуски NaN менять не нужно. Исходную таблицу df не изменяйте.',
    hint: 'Метод out[col].mask(out[col] > threshold, replacement) меняет ячейки только там, где условие True, поэтому NaN останутся нетронутыми.',
    explanation:
      'Цепное присваивание вида df[cond][col] = val в новых версиях Pandas ломается из-за Copy-on-Write, а mask обновляет столбец целиком и без побочных эффектов.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, threshold: float, replacement: float) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"latency": [10.0, 50.0, 120.0, np.nan, 50.1]})
    res = solve(df, "latency", 50.0, 50.0)
    assert df.loc[2, "latency"] == 120.0
    assert np.allclose(res.loc[[0, 1, 2, 4], "latency"], [10.0, 50.0, 50.0, 50.0])
    assert pd.isna(res.loc[3, "latency"])

def _t2():
    df = pd.DataFrame({"latency": [1.0, 2.0]})
    res = solve(df, "latency", 10.0, -1.0)
    assert list(res["latency"]) == [1.0, 2.0]

__sp_check("Замена выше порога и сохранение NaN", _t1)
__sp_check("Никто не превышает порог", _t2)`,
    sampleCases: [
      {
        label: 'Порог 50.0',
        input: 'latency=[10, 50, 120, NaN], threshold=50, replacement=50',
        expected: '[10, 50, 50, NaN]',
      },
      {
        label: 'Превышений нет',
        input: 'latency=[1, 2], threshold=10, replacement=-1',
        expected: '[1, 2]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, threshold: float, replacement: float) -> pd.DataFrame:
    out = df.copy()
    out[col] = out[col].mask(out[col] > threshold, replacement)
    return out`,
  },

  // Глава 4 (pd-ch4) — Новые столбцы, строки и биннинг (31–35 base, 36–40 mid)
  {
    id: 'pd100-031',
    num: 31,
    chapter: 'pd-ch4',
    difficulty: 'base',
    title: 'Новые столбцы через assign без мутации',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами price, cost и qty. Не изменяя исходный df, верните новую таблицу с добавленными столбцами revenue = price * qty и margin = (price - cost) * qty.',
    hint: 'Метод df.assign(revenue=..., margin=...) сразу возвращает новую копию таблицы с вычисленными столбцами.',
    explanation:
      'В отличие от прямого присваивания out["col"] = ..., метод assign удобно встраивается в длинные цепочки преобразований и гарантирует сохранность исходной таблицы.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"price": [100.0, 50.0], "cost": [60.0, 35.0], "qty": [2, 4]})
    orig_cols = list(df.columns)
    res = solve(df)
    assert list(df.columns) == orig_cols
    assert np.allclose(res["revenue"], [200.0, 200.0])
    assert np.allclose(res["margin"], [80.0, 60.0])

def _t2():
    df = pd.DataFrame(columns=["price", "cost", "qty"])
    res = solve(df)
    assert res.empty and list(res.columns) == ["price", "cost", "qty", "revenue", "margin"]

__sp_check("Расчёт выручки и маржи без изменения df", _t1)
__sp_check("Пустая таблица сохраняет схему", _t2)`,
    sampleCases: [
      {
        label: 'Два товара',
        input: 'price=[100, 50], cost=[60, 35], qty=[2, 4]',
        expected: 'revenue=[200, 200], margin=[80, 60]',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк с price, cost, qty',
        expected: '0 строк с добавленными revenue и margin',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    return df.assign(
        revenue=df["price"] * df["qty"],
        margin=(df["price"] - df["cost"]) * df["qty"],
    )`,
  },
  {
    id: 'pd100-032',
    num: 32,
    chapter: 'pd-ch4',
    difficulty: 'base',
    title: 'Отношение без деления на ноль (np.where)',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами clicks и impressions. Верните копию с добавленным вещественным столбцом ctr: если impressions > 0, то clicks / impressions, иначе 0.0. Исходный df не меняйте.',
    hint: 'Векторная конструкция np.where(out["impressions"] > 0, out["clicks"] / out["impressions"], 0.0) не порождает inf и NaN на нулевых показах.',
    explanation:
      'Деление двух столбцов Series при нуле в знаменателе даёт inf или NaN, что ломает среднее и обучение моделей. Безопасная развилка через np.where убирает проблему на месте.',
    starterCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"clicks": [5, 0, 10], "impressions": [100, 0, 0]})
    res = solve(df)
    assert "ctr" not in df.columns
    assert np.isfinite(res["ctr"]).all()
    assert np.allclose(res["ctr"], [0.05, 0.0, 0.0])

def _t2():
    df = pd.DataFrame({"clicks": [1, 3], "impressions": [4, 6]})
    res = solve(df)
    assert np.allclose(res["ctr"], [0.25, 0.5])

__sp_check("Нули в знаменателе дают 0.0 без inf", _t1)
__sp_check("Обычные положительные показы", _t2)`,
    sampleCases: [
      {
        label: 'Нулевые показы',
        input: 'clicks=[5, 0, 10], impressions=[100, 0, 0]',
        expected: 'ctr=[0.05, 0.0, 0.0]',
      },
      {
        label: 'Обычный трафик',
        input: 'clicks=[1, 3], impressions=[4, 6]',
        expected: 'ctr=[0.25, 0.5]',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    denom = out["impressions"]
    safe_denom = denom.where(denom > 0)
    out["ctr"] = np.where(denom > 0, out["clicks"] / safe_denom, 0.0)
    return out`,
  },
  {
    id: 'pd100-033',
    num: 33,
    chapter: 'pd-ch4',
    difficulty: 'base',
    title: 'Чистка строк (пробелы и регистр)',
    prompt:
      'Напишите функцию solve(df, col), которая в копии таблицы очищает строковый столбец col: убирает пробелы по краям, сжимает повторяющиеся пробельные символы внутри в один обычный пробел и переводит всё в нижний регистр. Значения NaN/None оставьте пропусками.',
    hint: 'Через строковый аксессор можно выстроить цепочку: .str.strip().str.replace(r"\\s+", " ", regex=True).str.lower().',
    explanation:
      'После ручного ввода в формах «Москва», « москва » и «  МОСКВА» разъезжаются в три разные категории при группировке, пока текст не нормализуют.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"city": ["  Saint   Petersburg ", "MOSCOW\\t", None, "  kazan  "]})
    res = solve(df, "city")
    assert df.loc[1, "city"] == "MOSCOW\\t"
    assert res.loc[0, "city"] == "saint petersburg"
    assert res.loc[1, "city"] == "moscow"
    assert pd.isna(res.loc[2, "city"])
    assert res.loc[3, "city"] == "kazan"

def _t2():
    df = pd.DataFrame({"city": [np.nan, np.nan]})
    res = solve(df, "city")
    assert res["city"].isna().all()

__sp_check("Очистка пробелов, табов и регистра", _t1)
__sp_check("Полностью пустой столбец не падает", _t2)`,
    sampleCases: [
      {
        label: 'Грязные города',
        input: '["  Saint   Petersburg ", "MOSCOW\\t", None]',
        expected: '["saint petersburg", "moscow", NaN]',
      },
      {
        label: 'Одни пропуски',
        input: '[NaN, NaN]',
        expected: '[NaN, NaN]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    out = df.copy()
    cleaned = (
        out[col]
        .astype("string")
        .str.strip()
        .str.replace(r"\\s+", " ", regex=True)
        .str.lower()
    )
    out[col] = cleaned
    return out`,
  },
  {
    id: 'pd100-034',
    num: 34,
    chapter: 'pd-ch4',
    difficulty: 'base',
    title: 'Разбиение столбца на два поля через str.split',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцом full_name. Уберите крайние пробелы и разбейте строку по первому пробелу на два новых столбца last_name и first_name (если пробела в строке нет, в first_name должен попасть пропуск None/NaN). Верните копию, не меняя df.',
    hint: 'Вызовите str.strip().str.split(" ", n=1, expand=True). Если во всей таблице нет ни одного пробела, дополните столбцы с помощью .reindex(columns=[0, 1]).',
    explanation:
      'Ограничение n=1 важно: двойное имя вроде "Анна Мария" останется в одном столбце first_name, а не уедет в третий лишний столбец.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({"full_name": ["Ivanov Petr", "Smirnova Anna Maria", "  Volkov Igor "]})
    res = solve(df)
    assert "last_name" not in df.columns
    assert list(res["last_name"]) == ["Ivanov", "Smirnova", "Volkov"]
    assert list(res["first_name"]) == ["Petr", "Anna Maria", "Igor"]

def _t2():
    df = pd.DataFrame({"full_name": ["Cher", "Madonna"]})
    res = solve(df)
    assert list(res["last_name"]) == ["Cher", "Madonna"]
    assert res["first_name"].isna().all()

__sp_check("Разбиение строго по первому пробелу", _t1)
__sp_check("Строки без пробела дают пропуск в first_name", _t2)`,
    sampleCases: [
      {
        label: 'Двойное имя',
        input: '["Ivanov Petr", "Smirnova Anna Maria"]',
        expected: 'last_name=["Ivanov","Smirnova"], first_name=["Petr","Anna Maria"]',
      },
      {
        label: 'Без пробела',
        input: '["Cher"]',
        expected: 'last_name="Cher", first_name=NaN',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    parts = out["full_name"].astype("string").str.strip().str.split(" ", n=1, expand=True)
    parts = parts.reindex(columns=[0, 1])
    out["last_name"] = parts[0]
    out["first_name"] = parts[1]
    return out`,
  },
  {
    id: 'pd100-035',
    num: 35,
    chapter: 'pd-ch4',
    difficulty: 'base',
    title: 'Извлечение числа из текста через str.extract',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцом sku_raw. Вытащите первое целое число (последовательность цифр) из каждой строки с помощью str.extract, приведите к числовому типу и запишите в новый столбец sku_num (если цифр нет - NaN). Верните копию, не меняя df.',
    hint: 'Регулярка r"(\\d+)" в str.extract(..., expand=False) вернёт найденные фрагменты, после чего pd.to_numeric переведёт их в числа.',
    explanation:
      'Регулярный extract за один проход вынимает номера заказов, вес из заголовков товаров или порты из логов без медленных циклов и apply.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"sku_raw": ["ID-42 (old)", "item #108 v2", "no digits", None]})
    res = solve(df)
    assert "sku_num" not in df.columns
    assert pd.api.types.is_numeric_dtype(res["sku_num"])
    assert np.isclose(res.loc[0, "sku_num"], 42)
    assert np.isclose(res.loc[1, "sku_num"], 108)
    assert pd.isna(res.loc[2, "sku_num"]) and pd.isna(res.loc[3, "sku_num"])

def _t2():
    df = pd.DataFrame({"sku_raw": ["007", "99"]})
    res = solve(df)
    assert list(res["sku_num"]) == [7, 99]

__sp_check("Извлечение первого числа и NaN при отсутствии", _t1)
__sp_check("Только цифры с ведущими нулями", _t2)`,
    sampleCases: [
      {
        label: 'Сырые артикулы',
        input: '["ID-42 (old)", "item #108 v2", "no digits"]',
        expected: 'sku_num=[42.0, 108.0, NaN]',
      },
      {
        label: 'Ведущие нули',
        input: '["007", "99"]',
        expected: 'sku_num=[7, 99]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    extracted = out["sku_raw"].astype("string").str.extract(r"(\\d+)", expand=False)
    out["sku_num"] = pd.to_numeric(extracted, errors="coerce")
    return out`,
  },
  {
    id: 'pd100-036',
    num: 36,
    chapter: 'pd-ch4',
    difficulty: 'mid',
    title: 'Разбиение на возрастные корзины через pd.cut',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцом age. Добавьте столбец age_group через pd.cut со стандартными полуинтервалами (0, 18], (18, 60], (60, 150] и метками ["child", "adult", "senior"]. Значения вне диапазона или NaN должны давать NaN. Верните копию, не меняя df.',
    hint: 'Передайте в pd.cut аргументы bins=[0, 18, 60, 150], labels=["child", "adult", "senior"], right=True.',
    explanation:
      'Перевод возраста или чека в корзины часто помогает простым линейным моделям ловить нелинейные зависимости.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"age": [10, 18, 19, 60, 61, 150, 0, np.nan]})
    res = solve(df)
    assert "age_group" not in df.columns
    assert list(res["age_group"].iloc[:6].astype(str)) == ["child", "child", "adult", "adult", "senior", "senior"]
    assert pd.isna(res.loc[6, "age_group"])
    assert pd.isna(res.loc[7, "age_group"])

def _t2():
    df = pd.DataFrame({"age": [25]})
    res = solve(df)
    assert str(res.loc[0, "age_group"]) == "adult"

__sp_check("Границы полуинтервалов и выход за пределы", _t1)
__sp_check("Одно значение", _t2)`,
    sampleCases: [
      {
        label: 'Граничные возрасты',
        input: 'age=[18, 19, 60, 61, 0]',
        expected: '["child", "adult", "adult", "senior", NaN]',
      },
      {
        label: 'Пропуск в возрасте',
        input: 'age=[25, NaN]',
        expected: '["adult", NaN]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["age_group"] = pd.cut(
        out["age"],
        bins=[0, 18, 60, 150],
        labels=["child", "adult", "senior"],
        right=True,
    )
    return out`,
  },
  {
    id: 'pd100-037',
    num: 37,
    chapter: 'pd-ch4',
    difficulty: 'mid',
    title: 'Квантильные корзины с duplicates="drop"',
    prompt:
      'Напишите функцию solve(s, q=4) для числовой Series s. Разбейте значения на квантильные группы через pd.qcut(s, q=q, labels=False, duplicates="drop"), чтобы повторяющиеся границы не вызывали ошибку, и верните полученную Series с номерами корзин (0, 1, ...).',
    hint: 'Параметр duplicates="drop" сбрасывает совпадающие квантили в распределениях с длинным хвостом нулей или одинаковых значений.',
    explanation:
      'В реальных данных о покупках 60% пользователей могут иметь чек 0, из-за чего 25-й и 50-й процентили совпадают. Без duplicates="drop" qcut сразу падает.',
    starterCode: `import pandas as pd

def solve(s: pd.Series, q: int = 4) -> pd.Series:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    s = pd.Series([10, 20, 30, 40, 50, 60, 70, 80])
    res = solve(s, q=4)
    exp = pd.Series([0, 0, 1, 1, 2, 2, 3, 3])
    pd.testing.assert_series_equal(res, exp, check_dtype=False)

def _t2():
    s = pd.Series([0, 0, 0, 0, 0, 10, 20, 30])
    res = solve(s, q=4)
    assert res.iloc[:5].nunique() == 1
    assert res.iloc[0] == 0
    assert res.iloc[-1] > res.iloc[0]

def _t3():
    s = pd.Series([1.0, np.nan, 2.0, 3.0, 4.0])
    res = solve(s, q=2)
    assert pd.isna(res.iloc[1])
    assert res.iloc[0] == 0.0 and res.iloc[4] == 1.0

__sp_check("Равномерное разбиение на квартили", _t1)
__sp_check("Повторяющиеся нули без ValueError", _t2)
__sp_check("Сохранение NaN на своих местах", _t3)`,
    sampleCases: [
      {
        label: '8 различных чисел, q=4',
        input: '[10, 20, 30, 40, 50, 60, 70, 80]',
        expected: '[0, 0, 1, 1, 2, 2, 3, 3]',
      },
      {
        label: 'Перекос в нули',
        input: '[0, 0, 0, 0, 0, 10, 20, 30], q=4',
        expected: 'Все нули в корзине 0, ошибка не возникает',
      },
    ],
    solutionCode: `import pandas as pd

def solve(s: pd.Series, q: int = 4) -> pd.Series:
    return pd.qcut(s, q=q, labels=False, duplicates="drop")`,
  },
  {
    id: 'pd100-038',
    num: 38,
    chapter: 'pd-ch4',
    difficulty: 'mid',
    title: 'Кодирование категорий по словарю через map',
    prompt:
      'Напишите функцию solve(df, col, mapping, default="other"). Замените значения в столбце col по словарю mapping с помощью .map(), а всё, чего нет в словаре (включая NaN), заполните значением default. Верните копию таблицы, не меняя df.',
    hint: 'Цепочка out[col] = out[col].map(mapping).fillna(default) сразу сводит все редкие и незнакомые категории в одну общую метку.',
    explanation:
      'В отличие от .replace(), который оставляет неизвестные классы как есть, .map().fillna() гарантирует фиксированный набор категорий перед подачей в модель.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, mapping: dict, default: str = "other") -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({"os": ["ios", "android", "windows", None, "linux"]})
    mapping = {"ios": "mobile", "android": "mobile", "windows": "desktop"}
    res = solve(df, "os", mapping, default="other")
    assert df.loc[4, "os"] == "linux"
    assert list(res["os"]) == ["mobile", "mobile", "desktop", "other", "other"]

def _t2():
    df = pd.DataFrame({"code": [1, 2, 99]})
    res = solve(df, "code", {1: "ok", 2: "warn"}, default="unknown")
    assert list(res["code"]) == ["ok", "warn", "unknown"]

__sp_check("Маппинг с фолбэком для редких значений и NaN", _t1)
__sp_check("Маппинг числовых кодов в строки", _t2)`,
    sampleCases: [
      {
        label: 'Платформы устройств',
        input: 'os=["ios", "linux", None], mapping={"ios": "mobile"}',
        expected: '["mobile", "other", "other"]',
      },
      {
        label: 'Числовые коды',
        input: 'code=[1, 99], mapping={1: "ok"}, default="unknown"',
        expected: '["ok", "unknown"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str, mapping: dict, default: str = "other") -> pd.DataFrame:
    out = df.copy()
    out[col] = out[col].map(mapping).fillna(default)
    return out`,
  },
  {
    id: 'pd100-039',
    num: 39,
    chapter: 'pd-ch4',
    difficulty: 'mid',
    title: 'Разметка тарифов по правилам через np.select',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами spent и orders_cnt. Добавьте столбец tier по первому сработавшему правилу: "vip", если spent >= 10000 и orders_cnt >= 5; "regular", если spent >= 2000 или orders_cnt >= 3; иначе "new". Верните копию, не меняя df.',
    hint: 'Положите два булевых условия в список conds, строки ["vip", "regular"] в choices и передайте всё в np.select(conds, choices, default="new").',
    explanation:
      'np.select заменяет громоздкие вложенные тернарники и медленный apply(..., axis=1) читаемой таблицей правил.',
    starterCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"spent": 12000.0, "orders_cnt": 5},
        {"spent": 15000.0, "orders_cnt": 2},
        {"spent": 500.0, "orders_cnt": 3},
        {"spent": 1999.0, "orders_cnt": 2},
    ])
    res = solve(df)
    assert "tier" not in df.columns
    assert list(res["tier"]) == ["vip", "regular", "regular", "new"]

def _t2():
    df = pd.DataFrame([{"spent": 10000.0, "orders_cnt": 5}, {"spent": 2000.0, "orders_cnt": 1}])
    res = solve(df)
    assert list(res["tier"]) == ["vip", "regular"]

__sp_check("Приоритет условий vip -> regular -> new", _t1)
__sp_check("Точные границы порогов", _t2)`,
    sampleCases: [
      {
        label: 'Четыре клиента',
        input: '(12000,5), (15000,2), (500,3), (1999,2)',
        expected: '["vip", "regular", "regular", "new"]',
      },
      {
        label: 'Пограничные значения',
        input: '(10000,5), (2000,1)',
        expected: '["vip", "regular"]',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    conds = [
        (out["spent"] >= 10000) & (out["orders_cnt"] >= 5),
        (out["spent"] >= 2000) | (out["orders_cnt"] >= 3),
    ]
    out["tier"] = np.select(conds, ["vip", "regular"], default="new")
    return out`,
  },
  {
    id: 'pd100-040',
    num: 40,
    chapter: 'pd-ch4',
    difficulty: 'mid',
    title: 'Разворачивание столбца со списками (explode)',
    prompt:
      'Напишите функцию solve(df, col), где ячейки столбца col содержат списки (например, теги). Разверните каждый элемент списка в отдельную строку с сохранением порядка, сбросьте индекс и верните копию. Пустой список [] при разворачивании должен превращаться в NaN.',
    hint: 'Метод df.explode(col).reset_index(drop=True) делает именно это - включая превращение [] в NaN.',
    explanation:
      'После парсинга JSON списки тегов или товаров в чеке часто лежат внутри одной ячейки. Перед подсчётом частоты каждого тега их разворачивают через explode.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"id": 1, "tags": ["ml", "py"]},
        {"id": 2, "tags": []},
        {"id": 3, "tags": ["sql"]},
    ])
    res = solve(df, "tags")
    assert len(df) == 3
    assert list(res["id"]) == [1, 1, 2, 3]
    assert res.loc[0, "tags"] == "ml" and res.loc[1, "tags"] == "py"
    assert pd.isna(res.loc[2, "tags"])
    assert res.loc[3, "tags"] == "sql"
    assert list(res.index) == [0, 1, 2, 3]

def _t2():
    df = pd.DataFrame(columns=["id", "tags"])
    res = solve(df, "tags")
    assert res.empty and list(res.columns) == ["id", "tags"]

__sp_check("Разворачивание списков и пустого [] в NaN", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Статьи и теги',
        input: 'id=1:["ml","py"], id=2:[], id=3:["sql"]',
        expected: '4 строки: (1,"ml"), (1,"py"), (2,NaN), (3,"sql")',
      },
      {
        label: 'Пустой вход',
        input: '0 строк',
        expected: 'Пустой DataFrame со столбцами ["id", "tags"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    return df.explode(col).reset_index(drop=True).copy()`,
  },

  // Глава 5 (pd-ch5) — Агрегации и groupby (41–50, все mid)
  {
    id: 'pd100-041',
    num: 41,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Суммарная и средняя выручка по категориям',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами category и amount. По каждой категории посчитайте total_amount (сумма) и mean_amount (среднее). Отсортируйте по убыванию total_amount (при равенстве - по category по алфавиту), верните таблицу со столбцами ["category", "total_amount", "mean_amount"] и сброшенным индексом.',
    hint: 'Удобнее всего вызвать df.groupby("category", as_index=False).agg(total_amount=("amount", "sum"), mean_amount=("amount", "mean")).',
    explanation:
      'Именованная агрегация с as_index=False избавляет от ручного reset_index после группировки и сразу даёт понятные заголовки для отчёта.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"category": "tech", "amount": 300.0},
        {"category": "books", "amount": 100.0},
        {"category": "home", "amount": 150.0},
        {"category": "books", "amount": 200.0},
    ])
    res = solve(df)
    exp = pd.DataFrame([
        {"category": "books", "total_amount": 300.0, "mean_amount": 150.0},
        {"category": "tech", "total_amount": 300.0, "mean_amount": 300.0},
        {"category": "home", "total_amount": 150.0, "mean_amount": 150.0},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    empty = pd.DataFrame(columns=["category", "amount"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["category", "total_amount", "mean_amount"]

__sp_check("Сумма, среднее и тай-брейк по категории", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Три категории',
        input: 'books:[100, 200], tech:[300], home:[150]',
        expected: 'books(300, 150), tech(300, 300), home(150, 150)',
      },
      {
        label: 'Пустая таблица',
        input: '0 строк',
        expected: 'Пустой DataFrame со столбцами ["category", "total_amount", "mean_amount"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["category", "total_amount", "mean_amount"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = (
        df.groupby("category", as_index=False)
        .agg(total_amount=("amount", "sum"), mean_amount=("amount", "mean"))
        .sort_values(["total_amount", "category"], ascending=[False, True])
        .reset_index(drop=True)
    )
    return out[cols]`,
  },
  {
    id: 'pd100-042',
    num: 42,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Несколько метрик через named aggregation',
    prompt:
      'Напишите функцию solve(df) для лога заказов со столбцами user_id, price и qty. По каждому user_id вычислите orders (число непустых price), min_price, max_price и total_qty (сумма qty). Отсортируйте по user_id по возрастанию и верните столбцы ["user_id", "orders", "min_price", "max_price", "total_qty"] со сброшенным индексом.',
    hint: 'В .agg(...) передавайте кортежи вида orders=("price", "count"), min_price=("price", "min"), и т.д.',
    explanation:
      'Собирать минимум, максимум и сумму за один проход через named aggregation намного чище, чем плодить двухуровневые шапки столбцов или делать три отдельных groupby.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 20, "price": 50.0, "qty": 3},
        {"user_id": 10, "price": 100.0, "qty": 1},
        {"user_id": 10, "price": 250.0, "qty": 2},
    ])
    res = solve(df)
    exp = pd.DataFrame([
        {"user_id": 10, "orders": 2, "min_price": 100.0, "max_price": 250.0, "total_qty": 3},
        {"user_id": 20, "orders": 1, "min_price": 50.0, "max_price": 50.0, "total_qty": 3},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    empty = pd.DataFrame(columns=["user_id", "price", "qty"])
    res = solve(empty)
    assert res.empty
    assert list(res.columns) == ["user_id", "orders", "min_price", "max_price", "total_qty"]

__sp_check("Именованная агрегация по пользователям", _t1)
__sp_check("Пустой лог заказов", _t2)`,
    sampleCases: [
      {
        label: 'Два клиента',
        input: 'u10: (100,1)+(250,2); u20: (50,3)',
        expected: 'u10: orders=2, min=100, max=250, qty=3; u20: 1, 50, 50, 3',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк',
        expected: 'Пустая таблица с 5 целевыми столбцами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "orders", "min_price", "max_price", "total_qty"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = (
        df.groupby("user_id", as_index=False)
        .agg(
            orders=("price", "count"),
            min_price=("price", "min"),
            max_price=("price", "max"),
            total_qty=("qty", "sum"),
        )
        .sort_values("user_id", ascending=True)
        .reset_index(drop=True)
    )
    return out[cols]`,
  },
  {
    id: 'pd100-043',
    num: 43,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Взвешенное среднее внутри группы',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами group, val и weight. По каждой группе посчитайте взвешенное среднее wmean = sum(val * weight) / sum(weight) (если сумма весов равна 0, поставьте NaN). Отсортируйте по group по возрастанию и верните столбцы ["group", "wmean"] со сброшенным индексом.',
    hint: 'Считайте без groupby.apply: создайте временный столбец val * weight, просуммируйте его и weight внутри groupby("group"), а затем разделите суммы.',
    explanation:
      'Отсутствие groupby.apply делает расчёт в разы быстрее и обходит предупреждение include_groups, которое появилось в Pandas 2.2.',
    starterCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"group": "B", "val": 10.0, "weight": 1.0},
        {"group": "A", "val": 100.0, "weight": 3.0},
        {"group": "B", "val": 30.0, "weight": 3.0},
        {"group": "A", "val": 20.0, "weight": 1.0},
    ])
    res = solve(df)
    assert list(res.columns) == ["group", "wmean"]
    assert list(res["group"]) == ["A", "B"]
    assert np.allclose(res["wmean"], [80.0, 25.0])

def _t2():
    df = pd.DataFrame([
        {"group": "Z", "val": 10.0, "weight": 0.0},
        {"group": "Z", "val": 20.0, "weight": 0.0},
        {"group": "A", "val": 5.0, "weight": 2.0},
    ])
    res = solve(df)
    assert list(res["group"]) == ["A", "Z"]
    assert np.isclose(res.loc[0, "wmean"], 5.0)
    assert pd.isna(res.loc[1, "wmean"])

__sp_check("Векторное взвешенное среднее", _t1)
__sp_check("Нулевой суммарный вес даёт NaN", _t2)`,
    sampleCases: [
      {
        label: 'Две группы',
        input: 'A:(100*3 + 20*1)/4, B:(10*1 + 30*3)/4',
        expected: 'A -> 80.0, B -> 25.0',
      },
      {
        label: 'Нулевые веса',
        input: 'Z: weights=[0, 0]',
        expected: 'Z -> NaN',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["group", "wmean"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    tmp = df.assign(_wv=df["val"] * df["weight"])
    agg = tmp.groupby("group", as_index=False)[["_wv", "weight"]].sum()
    agg["wmean"] = np.where(agg["weight"] != 0, agg["_wv"] / agg["weight"], np.nan)
    return agg[cols].sort_values("group", ascending=True).reset_index(drop=True)`,
  },
  {
    id: 'pd100-044',
    num: 44,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Число уникальных товаров на пользователя',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами user_id и item_id. Посчитайте для каждого пользователя количество различных непустых товаров unique_items (игнорируя NaN в item_id). Отсортируйте по убыванию unique_items (при равенстве - по user_id по возрастанию) и верните столбцы ["user_id", "unique_items"] со сброшенным индексом.',
    hint: 'Используйте агрегацию unique_items=("item_id", "nunique") в groupby("user_id", as_index=False).',
    explanation:
      'Пользователь мог десять раз открыть одну и ту же карточку товара - обычный count засчитает 10, а nunique покажет реальный охват ассортимента.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 2, "item_id": "a"},
        {"user_id": 1, "item_id": "x"},
        {"user_id": 2, "item_id": "b"},
        {"user_id": 1, "item_id": "x"},
        {"user_id": 1, "item_id": "y"},
        {"user_id": 3, "item_id": np.nan},
    ])
    res = solve(df)
    exp = pd.DataFrame([
        {"user_id": 1, "unique_items": 2},
        {"user_id": 2, "unique_items": 2},
        {"user_id": 3, "unique_items": 0},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    empty = pd.DataFrame(columns=["user_id", "item_id"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["user_id", "unique_items"]

__sp_check("Подсчёт уникальных item_id и игнор NaN", _t1)
__sp_check("Пустой лог", _t2)`,
    sampleCases: [
      {
        label: 'Повторные просмотры',
        input: 'u1:[x, x, y], u2:[a, b], u3:[NaN]',
        expected: 'u1:2, u2:2, u3:0',
      },
      {
        label: 'Пустая таблица',
        input: '0 строк',
        expected: 'Пустой DataFrame ["user_id", "unique_items"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "unique_items"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = (
        df.groupby("user_id", as_index=False)
        .agg(unique_items=("item_id", "nunique"))
        .sort_values(["unique_items", "user_id"], ascending=[False, True])
        .reset_index(drop=True)
    )
    return out[cols]`,
  },
  {
    id: 'pd100-045',
    num: 45,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Конверсия по каналам трафика',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами channel и converted (значения 0/1 или True/False). По каждому каналу посчитайте users (число записей) и conv_rate (доля сконвертировавшихся от 0.0 до 1.0). Отсортируйте по убыванию conv_rate (при равенстве - по channel по алфавиту) и верните ["channel", "users", "conv_rate"] со сброшенным индексом.',
    hint: 'Для бинарного флага 0/1 или True/False среднее значение (mean) совпадает с долей единиц.',
    explanation:
      'Среднее по булевой колонке или 0/1 - самый короткий способ считать конверсии, CTR и долю оттока без ручного деления суммы на count.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"channel": "ads", "converted": True},
        {"channel": "ads", "converted": False},
        {"channel": "seo", "converted": 1},
        {"channel": "seo", "converted": 0},
        {"channel": "email", "converted": 1},
        {"channel": "email", "converted": 1},
    ])
    res = solve(df)
    exp = pd.DataFrame([
        {"channel": "email", "users": 2, "conv_rate": 1.0},
        {"channel": "ads", "users": 2, "conv_rate": 0.5},
        {"channel": "seo", "users": 2, "conv_rate": 0.5},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    empty = pd.DataFrame(columns=["channel", "converted"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["channel", "users", "conv_rate"]

__sp_check("Конверсия и тай-брейк по каналу", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Три канала',
        input: 'email:[1,1], ads:[True,False], seo:[1,0]',
        expected: 'email:1.0, ads:0.5, seo:0.5',
      },
      {
        label: 'Пустой лог',
        input: '0 строк',
        expected: 'Пустой DataFrame ["channel", "users", "conv_rate"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["channel", "users", "conv_rate"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = (
        df.groupby("channel", as_index=False)
        .agg(users=("converted", "count"), conv_rate=("converted", "mean"))
        .sort_values(["conv_rate", "channel"], ascending=[False, True])
        .reset_index(drop=True)
    )
    out["conv_rate"] = out["conv_rate"].astype(float)
    return out[cols]`,
  },
  {
    id: 'pd100-046',
    num: 46,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Группировка без потери NaN (dropna=False)',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами region (возможны NaN/None) и sales. Посчитайте сумму sales в столбец total_sales для каждого региона, не выбрасывая группу с пропущенным region. Отсортируйте по region по возрастанию так, чтобы NaN оказался в самом конце (na_position="last"), и сбросьте индекс.',
    hint: 'По умолчанию groupby отбрасывает строки с NaN в ключе - передайте dropna=False в groupby("region", as_index=False, dropna=False).',
    explanation:
      'Если в логе у трети заказов не определился регион, обычный groupby молча спрячет эту треть выручки, и сумма по отчёту не сойдётся с кассой.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"region": "North", "sales": 100.0},
        {"region": None, "sales": 40.0},
        {"region": "East", "sales": 70.0},
        {"region": np.nan, "sales": 60.0},
    ])
    res = solve(df)
    assert list(res.columns) == ["region", "total_sales"]
    assert list(res["region"].iloc[:2]) == ["East", "North"]
    assert pd.isna(res.loc[2, "region"])
    assert np.allclose(res["total_sales"], [70.0, 100.0, 100.0])

def _t2():
    df = pd.DataFrame([{"region": np.nan, "sales": 15.0}])
    res = solve(df)
    assert len(res) == 1 and pd.isna(res.loc[0, "region"])
    assert float(res.loc[0, "total_sales"]) == 15.0

__sp_check("Сохранение NaN-группы и сортировка в конец", _t1)
__sp_check("Только одна группа с NaN", _t2)`,
    sampleCases: [
      {
        label: 'Неизвестный регион',
        input: 'North:100, East:70, None:40, NaN:60',
        expected: 'East:70, North:100, NaN:100',
      },
      {
        label: 'Только пропуски в ключе',
        input: 'region=[NaN], sales=[15]',
        expected: 'Одна строка (NaN, 15.0)',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["region", "total_sales"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = (
        df.groupby("region", as_index=False, dropna=False)
        .agg(total_sales=("sales", "sum"))
        .sort_values("region", ascending=True, na_position="last")
        .reset_index(drop=True)
    )
    return out[cols]`,
  },
  {
    id: 'pd100-047',
    num: 47,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Любимая категория пользователя (мода в группе)',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами user_id и category. Для каждого пользователя найдите самую частую непустую категорию и положите в столбец top_category (при равной частоте берите первую по алфавиту; пользователей, у которых одни NaN в category, пропустите). Отсортируйте по user_id по возрастанию и сбросьте индекс.',
    hint: 'Вместо медленного groupby.apply можно посчитать пары через groupby(["user_id", "category"], as_index=False).size(), отсортировать по размеру по убыванию и категории по возрастанию, а затем убрать дубликаты по user_id.',
    explanation:
      'Расчёт моды через двойной groupby + drop_duplicates обходит медленные Python-коллбэки внутри групп и всегда однозначно решает ничьи.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 2, "category": "books"},
        {"user_id": 1, "category": "tech"},
        {"user_id": 2, "category": "audio"},
        {"user_id": 1, "category": "food"},
        {"user_id": 1, "category": "tech"},
        {"user_id": 3, "category": np.nan},
    ])
    res = solve(df)
    exp = pd.DataFrame([
        {"user_id": 1, "top_category": "tech"},
        {"user_id": 2, "top_category": "audio"},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    df = pd.DataFrame([{"user_id": 5, "category": None}])
    res = solve(df)
    assert res.empty and list(res.columns) == ["user_id", "top_category"]

__sp_check("Поиск моды, алфавитный тай-брейк и пропуск NaN", _t1)
__sp_check("Нет валидных категорий", _t2)`,
    sampleCases: [
      {
        label: 'Ничья у user 2',
        input: 'u1:[tech, food, tech], u2:[books, audio]',
        expected: 'u1 -> "tech", u2 -> "audio"',
      },
      {
        label: 'Одни NaN',
        input: 'u5:[None]',
        expected: 'Пустая таблица ["user_id", "top_category"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "top_category"]
    valid = df.dropna(subset=["user_id", "category"])
    if valid.empty:
        return pd.DataFrame(columns=cols)
    counts = (
        valid.groupby(["user_id", "category"], as_index=False)
        .size()
        .sort_values(["user_id", "size", "category"], ascending=[True, False, True])
        .drop_duplicates(subset=["user_id"], keep="first")
        .rename(columns={"category": "top_category"})
        .reset_index(drop=True)
    )
    return counts[cols]`,
  },
  {
    id: 'pd100-048',
    num: 48,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Накопительная доля выручки (анализ Парето)',
    prompt:
      'Напишите функцию solve(df) для таблицы уникальных товаров со столбцами product и revenue. Отсортируйте строки по убыванию revenue (при равенстве - по product по алфавиту), сбросьте индекс и добавьте столбец cum_share - накопительную долю от общей суммы revenue (если общая сумма равна 0, заполните 0.0). Верните копию со столбцами ["product", "revenue", "cum_share"].',
    hint: 'После сортировки накопительную сумму считают через out["revenue"].cumsum(), а затем делят на общую сумму out["revenue"].sum().',
    explanation:
      'Кривая Парето сразу отвечает на вопрос бизнеса, сколько процентов ассортимента приносят первые 80% всей выручки.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"product": "C", "revenue": 100.0},
        {"product": "A", "revenue": 500.0},
        {"product": "B", "revenue": 400.0},
    ])
    res = solve(df)
    assert list(res.columns) == ["product", "revenue", "cum_share"]
    assert list(res["product"]) == ["A", "B", "C"]
    assert np.allclose(res["cum_share"], [0.5, 0.9, 1.0])
    assert df.loc[0, "product"] == "C"

def _t2():
    df = pd.DataFrame([{"product": "B", "revenue": 0.0}, {"product": "A", "revenue": 0.0}])
    res = solve(df)
    assert list(res["product"]) == ["A", "B"]
    assert np.allclose(res["cum_share"], [0.0, 0.0])

__sp_check("Сортировка по убыванию и накопительная доля", _t1)
__sp_check("Нулевая суммарная выручка и тай-брейк", _t2)`,
    sampleCases: [
      {
        label: 'Вклад 500 + 400 + 100',
        input: 'C:100, A:500, B:400',
        expected: 'A(0.5), B(0.9), C(1.0)',
      },
      {
        label: 'Нулевая выручка',
        input: 'B:0, A:0',
        expected: 'A(0.0), B(0.0)',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["product", "revenue", "cum_share"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = df[["product", "revenue"]].sort_values(
        ["revenue", "product"],
        ascending=[False, True],
    ).reset_index(drop=True)
    total = float(out["revenue"].sum())
    if total == 0.0:
        out["cum_share"] = 0.0
    else:
        out["cum_share"] = out["revenue"].cumsum() / total
    return out[cols]`,
  },
  {
    id: 'pd100-049',
    num: 49,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Таблица строковых долей через pd.crosstab',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами segment и churned. Постройте таблицу сопряжённости с нормировкой по строкам через pd.crosstab(df["segment"], df["churned"], normalize="index"), чтобы в каждой строке сумма долей равнялась 1.0. Верните полученный DataFrame.',
    hint: 'Параметр normalize="index" превращает абсолютные счётчики в доли внутри каждого сегмента.',
    explanation:
      'Когда в одном тарифе 10 тысяч клиентов, а в другом 200, сравнивать сырые количества бесполезно - нормировка по строкам сразу выравнивает масштаб.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"segment": "pro", "churned": "no"},
        {"segment": "pro", "churned": "no"},
        {"segment": "pro", "churned": "yes"},
        {"segment": "free", "churned": "yes"},
        {"segment": "free", "churned": "no"},
        {"segment": "pro", "churned": "no"},
    ])
    res = solve(df)
    exp = pd.DataFrame(
        {"no": [0.5, 0.75], "yes": [0.5, 0.25]},
        index=["free", "pro"],
    )
    pd.testing.assert_frame_equal(res, exp, check_names=False, check_dtype=False)
    assert np.allclose(res.sum(axis=1), [1.0, 1.0])

def _t2():
    df = pd.DataFrame([{"segment": "vip", "churned": 0}, {"segment": "vip", "churned": 0}])
    res = solve(df)
    assert res.shape == (1, 1)
    assert np.isclose(res.iloc[0, 0], 1.0)

__sp_check("Доли оттока внутри каждого сегмента", _t1)
__sp_check("Один сегмент и одно значение churned", _t2)`,
    sampleCases: [
      {
        label: 'Два тарифа',
        input: 'free:(1 no, 1 yes), pro:(3 no, 1 yes)',
        expected: 'free->[0.5, 0.5], pro->[0.75, 0.25]',
      },
      {
        label: 'Однородная группа',
        input: 'vip:[0, 0]',
        expected: 'Таблица 1x1 со значением 1.0',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    return pd.crosstab(df["segment"], df["churned"], normalize="index")`,
  },
  {
    id: 'pd100-050',
    num: 50,
    chapter: 'pd-ch5',
    difficulty: 'mid',
    title: 'Группировка по двум ключам с плоской шапкой',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами city, channel, revenue и orders. Сгруппируйте данные по паре ["city", "channel"] и посчитайте rev_sum (сумма revenue), rev_mean (среднее revenue) и orders_sum (сумма orders). У результата не должно быть MultiIndex ни в строках, ни в столбцах. Отсортируйте по ["city", "channel"] по возрастанию и сбросьте индекс.',
    hint: 'Самый чистый способ без двухуровневых заголовков - использовать groupby(["city", "channel"], as_index=False).agg(rev_sum=..., rev_mean=..., orders_sum=...).',
    explanation:
      'Классический agg({"revenue": ["sum", "mean"]}) рождает двухуровневую шапку столбцов, с которой неудобно обращаться дальше. Плоская схема готова к merge и экспорту сразу.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"city": "SPb", "channel": "seo", "revenue": 100.0, "orders": 2},
        {"city": "Moscow", "channel": "ads", "revenue": 300.0, "orders": 3},
        {"city": "Moscow", "channel": "ads", "revenue": 100.0, "orders": 1},
        {"city": "Moscow", "channel": "seo", "revenue": 50.0, "orders": 1},
    ])
    res = solve(df)
    assert not isinstance(res.index, pd.MultiIndex)
    assert not isinstance(res.columns, pd.MultiIndex)
    exp = pd.DataFrame([
        {"city": "Moscow", "channel": "ads", "rev_sum": 400.0, "rev_mean": 200.0, "orders_sum": 4},
        {"city": "Moscow", "channel": "seo", "rev_sum": 50.0, "rev_mean": 50.0, "orders_sum": 1},
        {"city": "SPb", "channel": "seo", "rev_sum": 100.0, "rev_mean": 100.0, "orders_sum": 2},
    ])
    pd.testing.assert_frame_equal(res, exp, check_dtype=False)

def _t2():
    empty = pd.DataFrame(columns=["city", "channel", "revenue", "orders"])
    res = solve(empty)
    assert res.empty
    assert list(res.columns) == ["city", "channel", "rev_sum", "rev_mean", "orders_sum"]

__sp_check("Плоские столбцы и сортировка по паре ключей", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Города и каналы',
        input: 'Moscow/ads:(300,3)+(100,1), Moscow/seo:(50,1), SPb/seo:(100,2)',
        expected: 'Плоская таблица с rev_sum, rev_mean, orders_sum',
      },
      {
        label: 'Пустой вход',
        input: '0 строк',
        expected: 'Пустой DataFrame с 5 плоскими столбцами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["city", "channel", "rev_sum", "rev_mean", "orders_sum"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    out = (
        df.groupby(["city", "channel"], as_index=False)
        .agg(
            rev_sum=("revenue", "sum"),
            rev_mean=("revenue", "mean"),
            orders_sum=("orders", "sum"),
        )
        .sort_values(["city", "channel"], ascending=[True, True])
        .reset_index(drop=True)
    )
    return out[cols]`,
  },
];
