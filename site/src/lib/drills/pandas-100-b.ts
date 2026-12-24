import type { DrillTask } from './types';

export const PANDAS_100_B: DrillTask[] = [
  // Глава 6 — transform, ранги и фильтрация групп (51–60)
  {
    id: 'pd100-051',
    num: 51,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Отклонение от среднего по группе',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами group и val. Не меняя исходный df, верните его копию с новым столбцом centered, где из каждого val вычтено среднее по его group. Пропуски NaN в val должны остаться NaN, но не мешать расчёту среднего по группе.',
    hint: 'Посчитайте групповое среднее через df.groupby("group")["val"].transform("mean") и вычтите его из столбца val.',
    explanation:
      'В отличие от agg, transform возвращает Series той же длины и с тем же индексом, что у исходной таблицы, поэтому результат сразу можно вычитать построчно.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "group": ["A", "A", "B", "B", "C"],
        "val": [10.0, 20.0, 5.0, 15.0, 7.0],
    })
    orig_cols = list(df.columns)
    res = solve(df)
    assert list(df.columns) == orig_cols, "Исходный df мутирован"
    assert np.allclose(res["centered"], [-5.0, 5.0, -5.0, 5.0, 0.0])

def _t2():
    df = pd.DataFrame({
        "group": ["A", "A", "A", "B"],
        "val": [10.0, np.nan, 30.0, np.nan],
    })
    res = solve(df)
    assert abs(float(res.loc[0, "centered"]) - (-10.0)) < 1e-9
    assert pd.isna(res.loc[1, "centered"])
    assert abs(float(res.loc[2, "centered"]) - 10.0) < 1e-9
    assert pd.isna(res.loc[3, "centered"])

def _t3():
    empty = pd.DataFrame(columns=["group", "val"])
    res = solve(empty)
    assert res.empty and "centered" in res.columns

__sp_check("Вычитание группового среднего и защита оригинала", _t1)
__sp_check("Работа с пропусками NaN", _t2)
__sp_check("Пустая таблица", _t3)`,
    sampleCases: [
      {
        label: 'Две группы и одиночка',
        input: 'A: [10, 20], B: [5, 15], C: [7]',
        expected: 'centered = [-5.0, 5.0, -5.0, 5.0, 0.0]',
      },
      {
        label: 'Пропуск внутри группы',
        input: 'A: [10, NaN, 30]',
        expected: 'centered = [-10.0, NaN, 10.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["centered"] = out["val"] - out.groupby("group")["val"].transform("mean")
    return out`,
  },
  {
    id: 'pd100-052',
    num: 52,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Z-нормализация внутри каждой категории',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами category и score. Не меняя исходный df, верните копию со столбцом z_score = (score - mean) / std внутри своей category, где std считается с ddof=0. Если все значения в группе равны (std == 0), ставьте 0.0; пропуски NaN в score должны оставаться NaN.',
    hint: 'Возьмите grp = out.groupby("category")["score"], посчитайте grp.transform("mean") и grp.transform("std", ddof=0), а нулевой std отсеките через np.where.',
    explanation:
      'Нормализация по группам ставит разномасштабные категории в одну шкалу (скажем, оценки фильмов и книг). Смещение ddof=0 гарантирует, что для группы из одного объекта получится 0.0 без деления на ноль.',
    starterCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "category": ["A", "A", "B", "B", "C"],
        "score": [10.0, 20.0, 5.0, 5.0, 9.0],
    })
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert np.allclose(res["z_score"], [-1.0, 1.0, 0.0, 0.0, 0.0])

def _t2():
    df = pd.DataFrame({
        "category": ["X", "X", "X"],
        "score": [2.0, np.nan, 6.0],
    })
    res = solve(df)
    assert np.allclose(res.loc[[0, 2], "z_score"], [-1.0, 1.0])
    assert pd.isna(res.loc[1, "z_score"])

def _t3():
    empty = pd.DataFrame(columns=["category", "score"])
    res = solve(empty)
    assert res.empty and "z_score" in res.columns

__sp_check("Разные группы и константный блок", _t1)
__sp_check("Пропуски остаются NaN", _t2)
__sp_check("Пустой вход", _t3)`,
    sampleCases: [
      {
        label: 'Обычная группа и константа',
        input: 'A: [10, 20], B: [5, 5], C: [9]',
        expected: 'z_score = [-1.0, 1.0, 0.0, 0.0, 0.0]',
      },
      {
        label: 'Группа с NaN',
        input: 'X: [2.0, NaN, 6.0]',
        expected: 'z_score = [-1.0, NaN, 1.0]',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    if out.empty:
        out["z_score"] = pd.Series(dtype=float)
        return out
    grp = out.groupby("category")["score"]
    mean = grp.transform("mean")
    std = grp.transform("std", ddof=0)
    z = (out["score"] - mean) / std.replace(0.0, np.nan)
    out["z_score"] = np.where(out["score"].isna(), np.nan, np.where(std == 0.0, 0.0, z))
    return out`,
  },
  {
    id: 'pd100-053',
    num: 53,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Плотный ранг зарплат по отделам',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами dept и salary (без NaN). Не меняя исходный df и не меняя порядок строк, верните копию с целым столбцом rank_in_dept: плотный ранг (method="dense") по убыванию salary внутри своего dept. Самая высокая зарплата в отделе получает ранг 1.',
    hint: 'Используйте out.groupby("dept")["salary"].rank(method="dense", ascending=False).astype(int).',
    explanation:
      'Плотный ранг при одинаковых значениях не оставляет дыр в нумерации: за двумя первыми местами сразу идёт второе, а не третье.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"dept": "IT", "salary": 100},
        {"dept": "HR", "salary": 80},
        {"dept": "IT", "salary": 200},
        {"dept": "IT", "salary": 200},
        {"dept": "HR", "salary": 90},
    ])
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert list(res["rank_in_dept"]) == [2, 2, 1, 1, 1]
    assert pd.api.types.is_integer_dtype(res["rank_in_dept"])

def _t2():
    empty = pd.DataFrame(columns=["dept", "salary"])
    res = solve(empty)
    assert res.empty and "rank_in_dept" in res.columns

__sp_check("Тай-брейк dense-рангом внутри отделов", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Равные максимальные зарплаты',
        input: 'IT: [100, 200, 200], HR: [80, 90]',
        expected: 'rank_in_dept = [2, 2, 1, 1, 1]',
      },
      {
        label: 'Один сотрудник в отделе',
        input: 'Sales: [150]',
        expected: 'rank_in_dept = [1]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    if out.empty:
        out["rank_in_dept"] = pd.Series(dtype=int)
        return out
    out["rank_in_dept"] = (
        out.groupby("dept")["salary"]
        .rank(method="dense", ascending=False)
        .astype(int)
    )
    return out`,
  },
  {
    id: 'pd100-054',
    num: 54,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Фильтрация мелких групп через groupby.filter',
    prompt:
      'Напишите функцию solve(df, min_rows) для таблицы со столбцами city и user_id. Оставьте только строки тех городов, которые встречаются в таблице минимум min_rows раз. Не меняйте исходный df, сохраните порядок отобранных строк и сбросьте индекс.',
    hint: 'Подойдёт df.groupby("city").filter(lambda g: len(g) >= min_rows) с последующим .reset_index(drop=True).',
    explanation:
      'groupby.filter проверяет условие целиком на подтаблице каждой группы и оставляет только подходящие фрагменты без ручного подсчёта словарей.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, min_rows: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"city": "Kazan", "user_id": 1},
        {"city": "Moscow", "user_id": 2},
        {"city": "Kazan", "user_id": 3},
        {"city": "SPb", "user_id": 4},
        {"city": "Moscow", "user_id": 5},
        {"city": "Moscow", "user_id": 6},
    ])
    orig = df.copy()
    res = solve(df, 2)
    pd.testing.assert_frame_equal(df, orig)
    assert list(res["user_id"]) == [1, 2, 3, 5, 6]
    assert list(res.index) == [0, 1, 2, 3, 4]

def _t2():
    df = pd.DataFrame([{"city": "A", "user_id": 1}, {"city": "B", "user_id": 2}])
    res = solve(df, 5)
    assert res.empty and list(res.columns) == ["city", "user_id"]

def _t3():
    empty = pd.DataFrame(columns=["city", "user_id"])
    res = solve(empty, 2)
    assert res.empty and list(res.columns) == ["city", "user_id"]

__sp_check("Отбор городов с >= 2 строками", _t1)
__sp_check("Ни одна группа не проходит порог", _t2)
__sp_check("Пустой вход", _t3)`,
    sampleCases: [
      {
        label: 'Порог min_rows = 2',
        input: 'Kazan (2), Moscow (3), SPb (1)',
        expected: 'Строки Kazan и Moscow в исходном порядке',
      },
      {
        label: 'Слишком высокий порог',
        input: 'Два города по 1 строке, min_rows = 5',
        expected: 'Пустой DataFrame со столбцами ["city", "user_id"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, min_rows: int) -> pd.DataFrame:
    if df.empty:
        return df.copy().reset_index(drop=True)
    filtered = df.groupby("city").filter(lambda g: len(g) >= min_rows)
    return filtered.copy().reset_index(drop=True)`,
  },
  {
    id: 'pd100-055',
    num: 55,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Нумерация событий пользователя через cumcount',
    prompt:
      'Напишите функцию solve(df) для логов со столбцами user_id, ts и event (строки перемешаны). Отсортируйте таблицу по ["user_id", "ts"] по возрастанию, сбросьте индекс и добавьте целый столбец event_num: порядковый номер события внутри каждого user_id, начиная с 1.',
    hint: 'После сортировки вызовите out.groupby("user_id").cumcount() + 1.',
    explanation:
      'cumcount выдаёт 0, 1, 2 для строк внутри группы в их текущем порядке, поэтому перед вызовом таблицу обязательно нужно отсортировать по времени.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 2, "ts": 30, "event": "buy"},
        {"user_id": 1, "ts": 20, "event": "click"},
        {"user_id": 1, "ts": 10, "event": "view"},
        {"user_id": 2, "ts": 15, "event": "view"},
        {"user_id": 1, "ts": 50, "event": "buy"},
    ])
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert list(res["user_id"]) == [1, 1, 1, 2, 2]
    assert list(res["event"]) == ["view", "click", "buy", "view", "buy"]
    assert list(res["event_num"]) == [1, 2, 3, 1, 2]

def _t2():
    empty = pd.DataFrame(columns=["user_id", "ts", "event"])
    res = solve(empty)
    assert res.empty and "event_num" in res.columns

__sp_check("Сортировка и нумерация с 1", _t1)
__sp_check("Пустой лог", _t2)`,
    sampleCases: [
      {
        label: 'Перемешанные события двух пользователей',
        input: 'u1: ts=[20,10,50], u2: ts=[30,15]',
        expected: 'u1 -> event_num [1,2,3], u2 -> [1,2]',
      },
      {
        label: 'Пустая таблица',
        input: '0 строк',
        expected: 'Пустой DataFrame с колонкой event_num',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values(["user_id", "ts"], ascending=True, kind="mergesort").reset_index(drop=True)
    out["event_num"] = out.groupby("user_id").cumcount() + 1
    return out`,
  },
  {
    id: 'pd100-056',
    num: 56,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Топ-N товаров в каждой категории',
    prompt:
      'Напишите функцию solve(df, n) для таблицы со столбцами category, item и revenue. Отсортируйте строки по category по возрастанию, затем по revenue по убыванию (при равенстве выручки - по item по возрастанию) и оставьте до n первых строк в каждой category. Если n <= 0, верните пустую таблицу с теми же столбцами. Индекс сбросьте.',
    hint: 'Сделайте sort_values с нужными направлениями и сразу вызовите .groupby("category", sort=False).head(n).',
    explanation:
      'Сортировка до группировки плюс groupby.head(n) работает заметно быстрее groupby.apply и не выводит предупреждений о будущем поведении Pandas.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, n: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"category": "tech", "item": "Mouse", "revenue": 500},
        {"category": "books", "item": "ML", "revenue": 300},
        {"category": "tech", "item": "Cable", "revenue": 500},
        {"category": "tech", "item": "Laptop", "revenue": 2000},
        {"category": "books", "item": "Python", "revenue": 700},
    ])
    res = solve(df, 2)
    assert list(res["category"]) == ["books", "books", "tech", "tech"]
    assert list(res["item"]) == ["Python", "ML", "Laptop", "Cable"]
    assert list(res.index) == [0, 1, 2, 3]

def _t2():
    df = pd.DataFrame([{"category": "a", "item": "x", "revenue": 10}])
    res = solve(df, 0)
    assert res.empty and list(res.columns) == ["category", "item", "revenue"]

__sp_check("Топ-2 с тай-брейком по имени товара", _t1)
__sp_check("Нулевое n возвращает пустую таблицу", _t2)`,
    sampleCases: [
      {
        label: 'Ничья по выручке (n=2)',
        input: 'tech: Laptop(2000), Mouse(500), Cable(500)',
        expected: 'Laptop, затем Cable (по алфавиту раньше Mouse)',
      },
      {
        label: 'Граничное n = 0',
        input: 'n = 0',
        expected: 'Пустой DataFrame с теми же столбцами',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, n: int) -> pd.DataFrame:
    if n <= 0 or df.empty:
        return df.iloc[0:0].copy().reset_index(drop=True)
    ordered = df.sort_values(
        ["category", "revenue", "item"],
        ascending=[True, False, True],
    )
    return ordered.groupby("category", sort=False).head(n).reset_index(drop=True)`,
  },
  {
    id: 'pd100-057',
    num: 57,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Прирост температуры относительно прошлого шага датчика',
    prompt:
      'Напишите функцию solve(df) для замеров со столбцами sensor_id, step и temp (строки могут быть перемешаны). Отсортируйте по ["sensor_id", "step"], сбросьте индекс и добавьте столбец delta_temp: разница между текущим temp и предыдущим значением этого же sensor_id (для первого шага каждого датчика - NaN).',
    hint: 'После сортировки сдвиньте значения внутри датчика через out.groupby("sensor_id")["temp"].shift(1) и вычтите из temp.',
    explanation:
      'Без groupby сдвиг shift(1) перетащит последнее измерение одного датчика на первый шаг следующего и испортит границу.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"sensor_id": "S2", "step": 2, "temp": 25.0},
        {"sensor_id": "S1", "step": 2, "temp": 14.5},
        {"sensor_id": "S2", "step": 1, "temp": 20.0},
        {"sensor_id": "S1", "step": 1, "temp": 10.0},
        {"sensor_id": "S1", "step": 3, "temp": 13.0},
    ])
    res = solve(df)
    assert list(res["sensor_id"]) == ["S1", "S1", "S1", "S2", "S2"]
    assert pd.isna(res.loc[0, "delta_temp"])
    assert np.allclose(res.loc[[1, 2], "delta_temp"], [4.5, -1.5])
    assert pd.isna(res.loc[3, "delta_temp"])
    assert abs(float(res.loc[4, "delta_temp"]) - 5.0) < 1e-9

def _t2():
    empty = pd.DataFrame(columns=["sensor_id", "step", "temp"])
    res = solve(empty)
    assert res.empty and "delta_temp" in res.columns

__sp_check("Сортировка и изоляция границ датчиков", _t1)
__sp_check("Пустая таблица замеров", _t2)`,
    sampleCases: [
      {
        label: 'Два датчика вперемешку',
        input: 'S1: step1=10, step2=14.5, step3=13; S2: step1=20, step2=25',
        expected: 'delta_temp = [NaN, 4.5, -1.5, NaN, 5.0]',
      },
      {
        label: 'Один замер',
        input: 'S1: step1=10',
        expected: 'delta_temp = [NaN]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values(["sensor_id", "step"]).reset_index(drop=True)
    out["delta_temp"] = out["temp"] - out.groupby("sensor_id")["temp"].shift(1)
    return out`,
  },
  {
    id: 'pd100-058',
    num: 58,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Отклонение цены от медианы района',
    prompt:
      'Напишите функцию solve(df) для таблицы объявлений со столбцами district и price. Не меняя исходный df, верните копию с двумя новыми столбцами: group_median (медиана price по своему district) и diff_from_median (price - group_median).',
    hint: 'Сохраните результат groupby("district")["price"].transform("median") в переменную и используйте для обоих новых столбцов.',
    explanation:
      'Сравнение с медианой района сразу показывает, завышена ли цена квартиры на фоне похожих предложений по соседству.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "district": ["Center", "Center", "Center", "North", "North"],
        "price": [100.0, 120.0, 500.0, 50.0, 70.0],
    })
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert np.allclose(res["group_median"], [120.0, 120.0, 120.0, 60.0, 60.0])
    assert np.allclose(res["diff_from_median"], [-20.0, 0.0, 380.0, -10.0, 10.0])

def _t2():
    df = pd.DataFrame({"district": ["West"], "price": [np.nan]})
    res = solve(df)
    assert pd.isna(res.loc[0, "group_median"]) and pd.isna(res.loc[0, "diff_from_median"])

__sp_check("Медиана и разность внутри района", _t1)
__sp_check("Пропуск в цене", _t2)`,
    sampleCases: [
      {
        label: 'Район с выбросом 500',
        input: 'Center: [100, 120, 500]',
        expected: 'group_median=120, diff=[-20, 0, 380]',
      },
      {
        label: 'Две квартиры в районе',
        input: 'North: [50, 70]',
        expected: 'group_median=60, diff=[-10, 10]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    med = out.groupby("district")["price"].transform("median")
    out["group_median"] = med
    out["diff_from_median"] = out["price"] - med
    return out`,
  },
  {
    id: 'pd100-059',
    num: 59,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Заполнение пропусков медианой группы с запасным вариантом',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами role и salary. Не меняя исходный df, верните копию, где пропуски в salary заполнены медианой своей role. Если у какой-то role вообще нет известных зарплат, заполните её пропуски общей медианой известных значений исходного столбца salary (а если вся таблица пуста или состоит из NaN - значением 0.0). Приведите salary к float.',
    hint: 'Заранее посчитайте global_med = df["salary"].median() до группового заполнения, затем последовательно вызовите fillna(group_med) и fillna(fallback).',
    explanation:
      'Двухступенчатое заполнение выручает, когда в редкой категории все строки оказались с пропусками и внутригрупповая медиана равна NaN.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "role": ["Dev", "Dev", "Dev", "QA", "Intern", "Intern"],
        "salary": [100.0, np.nan, 200.0, 120.0, np.nan, np.nan],
    })
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    # Dev median = 150.0, исходная общая медиана известных [100, 200, 120] = 120.0
    assert np.allclose(res["salary"], [100.0, 150.0, 200.0, 120.0, 120.0, 120.0])

def _t2():
    df = pd.DataFrame({"role": ["A", "B"], "salary": [np.nan, np.nan]})
    res = solve(df)
    assert np.allclose(res["salary"], [0.0, 0.0])

__sp_check("Групповая медиана и fallback к общей исходной", _t1)
__sp_check("Все значения NaN -> 0.0", _t2)`,
    sampleCases: [
      {
        label: 'Пустая группа Intern',
        input: 'Dev=[100, NaN, 200], QA=[120], Intern=[NaN, NaN]',
        expected: 'Dev->150.0, Intern->120.0 (общая медиана)',
      },
      {
        label: 'Одни пропуски',
        input: 'salary = [NaN, NaN]',
        expected: 'salary = [0.0, 0.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    if out.empty:
        out["salary"] = out["salary"].astype(float)
        return out
    valid = out["salary"].dropna()
    fallback = 0.0 if valid.empty else float(valid.median())
    group_med = out.groupby("role")["salary"].transform("median")
    out["salary"] = out["salary"].fillna(group_med).fillna(fallback).astype(float)
    return out`,
  },
  {
    id: 'pd100-060',
    num: 60,
    chapter: 'pd-ch6',
    difficulty: 'mid',
    title: 'Накопительные сумма и рекорд внутри группы',
    prompt:
      'Напишите функцию solve(df) для таблицы турнира со столбцами player_id, round и points. Отсортируйте строки по ["player_id", "round"], сбросьте индекс и добавьте два столбца внутри каждого player_id: cum_points (накопленная сумма points) и running_best (текущий рекорд игрока на этот раунд включительно).',
    hint: 'Отсортируйте таблицу, возьмите grp = out.groupby("player_id")["points"] и вызовите grp.cumsum() и grp.cummax().',
    explanation:
      'Встроенные cumsum и cummax внутри groupby работают в Cython без Python-циклов и не смешивают статистику разных игроков.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"player_id": "P2", "round": 2, "points": 3},
        {"player_id": "P1", "round": 3, "points": 4},
        {"player_id": "P1", "round": 1, "points": 5},
        {"player_id": "P2", "round": 1, "points": 8},
        {"player_id": "P1", "round": 2, "points": 2},
    ])
    res = solve(df)
    assert list(res["player_id"]) == ["P1", "P1", "P1", "P2", "P2"]
    assert list(res["cum_points"]) == [5, 7, 11, 8, 11]
    assert list(res["running_best"]) == [5, 5, 5, 8, 8]

def _t2():
    empty = pd.DataFrame(columns=["player_id", "round", "points"])
    res = solve(empty)
    assert res.empty and {"cum_points", "running_best"}.issubset(res.columns)

__sp_check("Накопительная сумма и максимум по раундам", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Очки игрока P1 по раундам',
        input: 'P1: (r1=5, r2=2, r3=4)',
        expected: 'cum_points=[5, 7, 11], running_best=[5, 5, 5]',
      },
      {
        label: 'Несортированные раунды',
        input: 'P2: (r2=3, r1=8)',
        expected: 'После сортировки: cum_points=[8, 11], running_best=[8, 8]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values(["player_id", "round"]).reset_index(drop=True)
    if out.empty:
        out["cum_points"] = pd.Series(dtype=float)
        out["running_best"] = pd.Series(dtype=float)
        return out
    grp = out.groupby("player_id")["points"]
    out["cum_points"] = grp.cumsum()
    out["running_best"] = grp.cummax()
    return out`,
  },

  // Глава 7 — merge, concat, pivot_table и melt (61–70)
  {
    id: 'pd100-061',
    num: 61,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Left merge с нулём для отсутствующих записей',
    prompt:
      'Напишите функцию solve(users, bonuses). В users есть user_id и name; в bonuses - user_id и bonus (на одного user_id не более одной записи, но есть лишние id). Сделайте left merge к users, заполните отсутствующие бонусы значением 0.0 (float), отсортируйте по user_id, сбросьте индекс и верните ["user_id", "name", "bonus"].',
    hint: 'Используйте users[["user_id", "name"]].merge(bonuses[["user_id", "bonus"]], on="user_id", how="left") и fillna(0.0).',
    explanation:
      'Left merge сохраняет всех клиентов из левой таблицы, даже если в правом справочнике про них ничего нет.',
    starterCode: `import pandas as pd

def solve(users: pd.DataFrame, bonuses: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    users = pd.DataFrame([
        {"user_id": 3, "name": "Оля"},
        {"user_id": 1, "name": "Аня"},
        {"user_id": 2, "name": "Боря"},
    ])
    bonuses = pd.DataFrame([
        {"user_id": 1, "bonus": 150},
        {"user_id": 99, "bonus": 5000},
    ])
    res = solve(users, bonuses)
    assert list(res.columns) == ["user_id", "name", "bonus"]
    assert list(res["user_id"]) == [1, 2, 3]
    assert np.allclose(res["bonus"], [150.0, 0.0, 0.0])

def _t2():
    users = pd.DataFrame([{"user_id": 1, "name": "Аня"}])
    empty_b = pd.DataFrame(columns=["user_id", "bonus"])
    res = solve(users, empty_b)
    assert list(res["bonus"]) == [0.0]

__sp_check("Left join и игнорирование лишнего id 99", _t1)
__sp_check("Пустая таблица бонусов", _t2)`,
    sampleCases: [
      {
        label: 'Не у всех есть бонусы',
        input: 'users=[1,2,3], bonuses={1: 150, 99: 5000}',
        expected: '1->150.0, 2->0.0, 3->0.0',
      },
      {
        label: 'Пустой справочник бонусов',
        input: 'users=[1], bonuses=[]',
        expected: '1->0.0',
      },
    ],
    solutionCode: `import pandas as pd

def solve(users: pd.DataFrame, bonuses: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "name", "bonus"]
    if users.empty:
        return pd.DataFrame(columns=cols)
    merged = users[["user_id", "name"]].merge(
        bonuses[["user_id", "bonus"]],
        on="user_id",
        how="left",
    )
    merged["bonus"] = pd.to_numeric(merged["bonus"], errors="coerce").fillna(0.0).astype(float)
    return merged[cols].sort_values("user_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-062',
    num: 62,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Inner join с суффиксами для одноимённых цен',
    prompt:
      'Напишите функцию solve(orders, items). В orders есть столбцы order_id, item_id и price (цена в чеке); в items - item_id и price (цена в каталоге). Объедините таблицы по item_id через inner join с suffixes=("_order", "_catalog"), добавьте price_diff = price_order - price_catalog, отсортируйте по order_id и верните ["order_id", "item_id", "price_order", "price_catalog", "price_diff"] со сброшенным индексом.',
    hint: 'Передайте suffixes=("_order", "_catalog") прямо в merge(..., on="item_id", how="inner").',
    explanation:
      'По умолчанию merge ставит суффиксы _x и _y, с которыми потом трудно читать код. Свои суффиксы сразу делают таблицу понятной.',
    starterCode: `import pandas as pd

def solve(orders: pd.DataFrame, items: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    orders = pd.DataFrame([
        {"order_id": 20, "item_id": 2, "price": 95.0},
        {"order_id": 10, "item_id": 1, "price": 120.0},
        {"order_id": 30, "item_id": 999, "price": 50.0},
    ])
    items = pd.DataFrame([
        {"item_id": 1, "price": 100.0},
        {"item_id": 2, "price": 100.0},
    ])
    res = solve(orders, items)
    assert list(res.columns) == ["order_id", "item_id", "price_order", "price_catalog", "price_diff"]
    assert list(res["order_id"]) == [10, 20]
    assert np.allclose(res["price_diff"], [20.0, -5.0])

def _t2():
    orders = pd.DataFrame([{"order_id": 1, "item_id": 5, "price": 10.0}])
    items = pd.DataFrame([{"item_id": 6, "price": 10.0}])
    res = solve(orders, items)
    assert res.empty and list(res.columns) == ["order_id", "item_id", "price_order", "price_catalog", "price_diff"]

__sp_check("Inner merge, суффиксы и разница цен", _t1)
__sp_check("Нет совпадений по item_id", _t2)`,
    sampleCases: [
      {
        label: 'Расхождение с каталогом',
        input: 'order 10: item 1 за 120 (каталог 100), order 20: item 2 за 95 (каталог 100)',
        expected: 'order 10 -> +20.0, order 20 -> -5.0',
      },
      {
        label: 'Неизвестный товар',
        input: 'order 30 с item_id=999, которого нет в каталоге',
        expected: 'Отбрасывается при inner join',
      },
    ],
    solutionCode: `import pandas as pd

def solve(orders: pd.DataFrame, items: pd.DataFrame) -> pd.DataFrame:
    cols = ["order_id", "item_id", "price_order", "price_catalog", "price_diff"]
    merged = orders[["order_id", "item_id", "price"]].merge(
        items[["item_id", "price"]],
        on="item_id",
        how="inner",
        suffixes=("_order", "_catalog"),
    )
    if merged.empty:
        return pd.DataFrame(columns=cols)
    merged["price_diff"] = merged["price_order"] - merged["price_catalog"]
    return merged[cols].sort_values("order_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-063',
    num: 63,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Anti-join: найти строки без пары через indicator=True',
    prompt:
      'Напишите функцию solve(all_users, paid_users). В all_users есть user_id и email, в paid_users - user_id (возможны дубликаты). Найдите пользователей из all_users, которых нет в paid_users, используя merge(..., how="left", indicator=True) и фильтр _merge == "left_only". Удалите столбец _merge, отсортируйте по user_id и верните ["user_id", "email"] со сброшенным индексом.',
    hint: 'Передайте drop_duplicates() для paid_users[["user_id"]], соедините с indicator=True и оставьте строки, где _merge == "left_only".',
    explanation:
      'Параметр indicator=True добавляет столбец _merge со статусом каждой строки и заменяет громоздкие проверки через ~isin().',
    starterCode: `import pandas as pd

def solve(all_users: pd.DataFrame, paid_users: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    all_u = pd.DataFrame([
        {"user_id": 3, "email": "c@example.invalid"},
        {"user_id": 1, "email": "a@example.invalid"},
        {"user_id": 2, "email": "b@example.invalid"},
    ])
    paid = pd.DataFrame({"user_id": [2, 2, 99]})
    res = solve(all_u, paid)
    assert list(res.columns) == ["user_id", "email"]
    assert list(res["user_id"]) == [1, 3]
    assert list(res["email"]) == ["a@example.invalid", "c@example.invalid"]

def _t2():
    all_u = pd.DataFrame([{"user_id": 1, "email": "a@example.invalid"}])
    paid = pd.DataFrame({"user_id": [1]})
    res = solve(all_u, paid)
    assert res.empty and list(res.columns) == ["user_id", "email"]

__sp_check("Anti-join при дублях в paid_users", _t1)
__sp_check("Все пользователи оплатили", _t2)`,
    sampleCases: [
      {
        label: 'Поиск неплативших',
        input: 'all_users=[1,2,3], paid_users=[2,2,99]',
        expected: 'Пользователи 1 и 3',
      },
      {
        label: 'Все оплатили',
        input: 'all_users=[1], paid_users=[1]',
        expected: 'Пустая таблица ["user_id", "email"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(all_users: pd.DataFrame, paid_users: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "email"]
    if all_users.empty:
        return pd.DataFrame(columns=cols)
    paid_unique = paid_users[["user_id"]].drop_duplicates()
    merged = all_users[cols].merge(paid_unique, on="user_id", how="left", indicator=True)
    res = merged[merged["_merge"] == "left_only"][cols]
    return res.sort_values("user_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-064',
    num: 64,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Безопасный merge через предагрегацию кликов',
    prompt:
      'Напишите функцию solve(campaigns, clicks). В campaigns каждая кампания (campaign_id, budget) встречается один раз; в clicks (click_id, campaign_id, cost) на одну кампанию приходится много кликов. Посчитайте по каждой кампании total_spend (сумма cost, 0.0 если кликов не было) и remaining = budget - total_spend. Сначала сверните clicks по campaign_id, чтобы при merge не размножить строки. Верните ["campaign_id", "budget", "total_spend", "remaining"] по возрастанию campaign_id со сброшенным индексом.',
    hint: 'Сначала агрегируйте clicks.groupby("campaign_id", as_index=False)["cost"].sum(), потом сделайте left merge к campaigns.',
    explanation:
      'Если объединить справочник с сырым логом до агрегации, при повторной сумме budget он умножится на число кликов и завысит бюджет в десятки раз.',
    starterCode: `import pandas as pd

def solve(campaigns: pd.DataFrame, clicks: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    camps = pd.DataFrame([
        {"campaign_id": 2, "budget": 500.0},
        {"campaign_id": 1, "budget": 1000.0},
    ])
    clicks = pd.DataFrame([
        {"click_id": 1, "campaign_id": 1, "cost": 200.0},
        {"click_id": 2, "campaign_id": 1, "cost": 150.0},
        {"click_id": 3, "campaign_id": 99, "cost": 999.0},
    ])
    res = solve(camps, clicks)
    assert len(res) == 2, "Не должно быть дублей кампаний!"
    assert list(res["campaign_id"]) == [1, 2]
    assert np.allclose(res["total_spend"], [350.0, 0.0])
    assert np.allclose(res["remaining"], [650.0, 500.0])

def _t2():
    camps = pd.DataFrame([{"campaign_id": 1, "budget": 100}])
    empty_clicks = pd.DataFrame(columns=["click_id", "campaign_id", "cost"])
    res = solve(camps, empty_clicks)
    assert np.allclose(res["total_spend"], [0.0]) and np.allclose(res["remaining"], [100.0])

__sp_check("Предагрегация без размножения строк", _t1)
__sp_check("Нет кликов вообще", _t2)`,
    sampleCases: [
      {
        label: 'Две кампании, клики только по одной',
        input: 'c1(budget=1000) с кликами 200+150, c2(budget=500) без кликов',
        expected: 'c1: spend=350, rem=650; c2: spend=0, rem=500',
      },
      {
        label: 'Лишние клики без кампании',
        input: 'click на campaign_id=99',
        expected: 'Игнорируется, итоговая таблица содержит только кампании из справочника',
      },
    ],
    solutionCode: `import pandas as pd

def solve(campaigns: pd.DataFrame, clicks: pd.DataFrame) -> pd.DataFrame:
    cols = ["campaign_id", "budget", "total_spend", "remaining"]
    if campaigns.empty:
        return pd.DataFrame(columns=cols)
    spend = (
        clicks.groupby("campaign_id", as_index=False)["cost"]
        .sum()
        .rename(columns={"cost": "total_spend"})
    )
    res = campaigns[["campaign_id", "budget"]].merge(spend, on="campaign_id", how="left")
    res["budget"] = res["budget"].astype(float)
    res["total_spend"] = pd.to_numeric(res["total_spend"], errors="coerce").fillna(0.0).astype(float)
    res["remaining"] = res["budget"] - res["total_spend"]
    return res[cols].sort_values("campaign_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-065',
    num: 65,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Вертикальная склейка таблиц с меткой источника',
    prompt:
      'Напишите функцию solve(sources), где sources - словарь {имя_источника: DataFrame}. В непустых таблицах есть столбцы id и amount (могут быть и лишние столбцы - их брать не надо). Не меняя исходные таблицы, добавьте каждой столбец source с её ключом и склейте вертикально через pd.concat(..., ignore_index=True). Верните ["source", "id", "amount"]. Пустые таблицы пропускайте; если данных нет, верните пустой DataFrame с этими столбцами.',
    hint: 'Соберите список копий непустых таблиц с добавленным столбцом source и передайте в pd.concat(parts, ignore_index=True).',
    explanation:
      'Пропуск пустых фреймов перед pd.concat спасает от предупреждений Pandas 2.2 о несовместимых типах столбцов в пустых таблицах.',
    starterCode: `import pandas as pd

def solve(sources: dict[str, pd.DataFrame]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df_a = pd.DataFrame([{"id": 1, "amount": 10, "extra": "x"}])
    df_b = pd.DataFrame([{"id": 2, "amount": 20}, {"id": 3, "amount": 30}])
    df_empty = pd.DataFrame(columns=["id", "amount"])
    res = solve({"web": df_a, "empty": df_empty, "app": df_b})
    assert "source" not in df_a.columns, "Исходный df мутирован"
    assert list(res.columns) == ["source", "id", "amount"]
    assert list(res["source"]) == ["web", "app", "app"]
    assert list(res["id"]) == [1, 2, 3]
    assert list(res.index) == [0, 1, 2]

def _t2():
    res = solve({"a": pd.DataFrame(columns=["id", "amount"])})
    assert res.empty and list(res.columns) == ["source", "id", "amount"]
    assert solve({}).empty

__sp_check("Склейка источников и отсев лишних колонок", _t1)
__sp_check("Только пустые таблицы или пустой словарь", _t2)`,
    sampleCases: [
      {
        label: 'Два источника и один пустой',
        input: '{"web": [id=1], "empty": [], "app": [id=2, id=3]}',
        expected: '3 строки со столбцами ["source", "id", "amount"] и индексом 0..2',
      },
      {
        label: 'Пустой словарь',
        input: '{}',
        expected: 'Пустой DataFrame ["source", "id", "amount"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(sources: dict[str, pd.DataFrame]) -> pd.DataFrame:
    cols = ["source", "id", "amount"]
    parts = []
    for name, frame in sources.items():
        if frame.empty:
            continue
        sub = frame[["id", "amount"]].copy()
        sub.insert(0, "source", name)
        parts.append(sub)
    if not parts:
        return pd.DataFrame(columns=cols)
    return pd.concat(parts, ignore_index=True)[cols]`,
  },
  {
    id: 'pd100-066',
    num: 66,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Сводная таблица с итогами по строкам и столбцам',
    prompt:
      'Напишите функцию solve(df) для таблицы продаж со столбцами region, channel и sales. Постройте сводную таблицу через pd.pivot_table: строки - region, столбцы - channel, значения - сумма sales, пустые пересечения заполнены 0.0, а также включите итоги margins=True, margins_name="Total". Все значения приведите к float.',
    hint: 'Вызовите pd.pivot_table(df, index="region", columns="channel", values="sales", aggfunc="sum", fill_value=0.0, margins=True, margins_name="Total").astype(float).',
    explanation:
      'margins=True сразу считает строку и столбец Total, а также общую сумму в правом нижнем углу без отдельного concat.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"region": "MSK", "channel": "web", "sales": 100},
        {"region": "MSK", "channel": "web", "sales": 50},
        {"region": "MSK", "channel": "app", "sales": 200},
        {"region": "SPB", "channel": "app", "sales": 300},
    ])
    res = solve(df)
    assert abs(float(res.loc["MSK", "web"]) - 150.0) < 1e-9
    assert abs(float(res.loc["SPB", "web"]) - 0.0) < 1e-9
    assert abs(float(res.loc["MSK", "Total"]) - 350.0) < 1e-9
    assert abs(float(res.loc["Total", "app"]) - 500.0) < 1e-9
    assert abs(float(res.loc["Total", "Total"]) - 650.0) < 1e-9

def _t2():
    df = pd.DataFrame([{"region": "R1", "channel": "c1", "sales": 42}])
    res = solve(df)
    assert abs(float(res.loc["Total", "Total"]) - 42.0) < 1e-9

__sp_check("Суммирование, нули и строка/столбец Total", _t1)
__sp_check("Одна запись", _t2)`,
    sampleCases: [
      {
        label: 'Два региона и два канала',
        input: 'MSK/web=150, MSK/app=200, SPB/app=300',
        expected: 'SPB/web=0.0, MSK/Total=350.0, Total/Total=650.0',
      },
      {
        label: 'Единственная продажа',
        input: 'R1/c1=42',
        expected: 'Total/Total=42.0',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    piv = pd.pivot_table(
        df,
        index="region",
        columns="channel",
        values="sales",
        aggfunc="sum",
        fill_value=0.0,
        margins=True,
        margins_name="Total",
    )
    return piv.astype(float)`,
  },
  {
    id: 'pd100-067',
    num: 67,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Перевод широкой таблицы в длинную через melt',
    prompt:
      'Напишите функцию solve(df). В таблице есть столбец product и произвольное число столбцов с месяцами (например, "2026-01", "2026-02"). Разверните месяцы в строки через pd.melt (id_vars=["product"], var_name="month", value_name="qty"), удалите строки с NaN в qty, отсортируйте по ["product", "month"] и сбросьте индекс.',
    hint: 'После df.melt(...) вызовите .dropna(subset=["qty"]).sort_values(["product", "month"]).reset_index(drop=True).',
    explanation:
      'Большинство операций groupby, merge и графиков ожидают длинный формат (tidy data), а выгрузки из Excel почти всегда приходят в широком.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"product": "B", "2026-02": 5.0, "2026-01": np.nan},
        {"product": "A", "2026-02": 20.0, "2026-01": 10.0},
    ])
    res = solve(df)
    assert list(res.columns) == ["product", "month", "qty"]
    assert list(res["product"]) == ["A", "A", "B"]
    assert list(res["month"]) == ["2026-01", "2026-02", "2026-02"]
    assert np.allclose(res["qty"], [10.0, 20.0, 5.0])

def _t2():
    df = pd.DataFrame([{"product": "A", "2026-01": np.nan}])
    res = solve(df)
    assert res.empty and list(res.columns) == ["product", "month", "qty"]

__sp_check("Melt, отсев NaN и сортировка", _t1)
__sp_check("Все значения пустые", _t2)`,
    sampleCases: [
      {
        label: 'Два товара и два месяца',
        input: 'A: (01=10, 02=20), B: (01=NaN, 02=5)',
        expected: '3 строки: (A,01,10), (A,02,20), (B,02,5)',
      },
      {
        label: 'Одни пропуски',
        input: 'A: (01=NaN)',
        expected: 'Пустой DataFrame ["product", "month", "qty"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    long_df = df.melt(id_vars=["product"], var_name="month", value_name="qty")
    long_df = long_df.dropna(subset=["qty"])
    return long_df.sort_values(["product", "month"]).reset_index(drop=True)`,
  },
  {
    id: 'pd100-068',
    num: 68,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Преобразование MultiIndex через unstack без лишних уровней',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами store, quarter, channel и revenue (тройки store-quarter-channel уникальны). Поместите ["store", "quarter", "channel"] в индекс, разверните уровень channel в столбцы через unstack("channel", fill_value=0.0), отсортируйте строки и столбцы по возрастанию, уберите имя оси столбцов (columns.name = None) и сбросьте индекс.',
    hint: 'Сделайте s = df.set_index(["store", "quarter", "channel"])["revenue"], затем wide = s.unstack("channel", fill_value=0.0).sort_index().sort_index(axis=1).',
    explanation:
      'unstack превращает внутренний уровень MultiIndex в столбцы, а сброс columns.name и reset_index возвращают обычную плоскую таблицу.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"store": "S2", "quarter": "Q1", "channel": "web", "revenue": 100.0},
        {"store": "S1", "quarter": "Q2", "channel": "app", "revenue": 50.0},
        {"store": "S1", "quarter": "Q1", "channel": "web", "revenue": 70.0},
        {"store": "S1", "quarter": "Q1", "channel": "app", "revenue": 30.0},
    ])
    res = solve(df)
    assert list(res.columns) == ["store", "quarter", "app", "web"]
    assert list(res["store"]) == ["S1", "S1", "S2"]
    assert list(res["quarter"]) == ["Q1", "Q2", "Q1"]
    assert np.allclose(res["app"], [30.0, 50.0, 0.0])
    assert np.allclose(res["web"], [70.0, 0.0, 100.0])

def _t2():
    empty = pd.DataFrame(columns=["store", "quarter", "channel", "revenue"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["store", "quarter"]

__sp_check("Unstack по channel, сортировка и плоские столбцы", _t1)
__sp_check("Пустой вход", _t2)`,
    sampleCases: [
      {
        label: 'Два канала по магазинам',
        input: 'S1/Q1: web=70, app=30; S1/Q2: app=50; S2/Q1: web=100',
        expected: 'Плоская таблица ["store", "quarter", "app", "web"] с 0.0 на пропусках',
      },
      {
        label: 'Пустая таблица',
        input: '0 строк',
        expected: 'Пустой DataFrame ["store", "quarter"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return pd.DataFrame(columns=["store", "quarter"])
    s = df.set_index(["store", "quarter", "channel"])["revenue"]
    wide = s.unstack("channel", fill_value=0.0).sort_index(axis=0).sort_index(axis=1).astype(float)
    wide.columns.name = None
    return wide.reset_index()`,
  },
  {
    id: 'pd100-069',
    num: 69,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Ближайшая прошлая котировка через merge_asof',
    prompt:
      'Напишите функцию solve(trades, quotes). В trades есть trade_id, ticker, ts, qty; в quotes - ticker, ts, bid_price. Для каждой сделки подтяните последнюю известную котировку того же ticker с временем quotes.ts <= trades.ts (direction="backward"). Приведите ts к datetime, отсортируйте обе таблицы по ts (это требование merge_asof), а результат отсортируйте по trade_id и верните ["trade_id", "ticker", "ts", "qty", "bid_price"] со сброшенным индексом.',
    hint: 'После pd.to_datetime отсортируйте обе таблицы строго по ["ts"] (без ticker впереди!), иначе merge_asof упадёт с ошибкой сортировки.',
    explanation:
      'Обычный merge требует точного совпадения времени, а merge_asof склеивает события из будущего с последним известным состоянием из прошлого.',
    starterCode: `import pandas as pd

def solve(trades: pd.DataFrame, quotes: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    trades = pd.DataFrame([
        {"trade_id": 2, "ticker": "AAA", "ts": "2026-01-01 10:05:00", "qty": 10},
        {"trade_id": 1, "ticker": "AAA", "ts": "2026-01-01 09:55:00", "qty": 5},
        {"trade_id": 3, "ticker": "BBB", "ts": "2026-01-01 10:05:00", "qty": 2},
    ])
    quotes = pd.DataFrame([
        {"ticker": "AAA", "ts": "2026-01-01 10:06:00", "bid_price": 120.0},
        {"ticker": "AAA", "ts": "2026-01-01 10:00:00", "bid_price": 100.0},
        {"ticker": "BBB", "ts": "2026-01-01 10:02:00", "bid_price": 50.0},
    ])
    res = solve(trades, quotes)
    assert list(res.columns) == ["trade_id", "ticker", "ts", "qty", "bid_price"]
    assert list(res["trade_id"]) == [1, 2, 3]
    assert pd.isna(res.loc[0, "bid_price"])
    assert np.allclose(res.loc[[1, 2], "bid_price"], [100.0, 50.0])

def _t2():
    trades = pd.DataFrame([{"trade_id": 1, "ticker": "AAA", "ts": "2026-01-01 10:00:00", "qty": 1}])
    empty_q = pd.DataFrame(columns=["ticker", "ts", "bid_price"])
    res = solve(trades, empty_q)
    assert len(res) == 1 and pd.isna(res.loc[0, "bid_price"])

__sp_check("Backward asof-поиск по времени и тикеру", _t1)
__sp_check("Пустая таблица котировок", _t2)`,
    sampleCases: [
      {
        label: 'Сделка до первой котировки и после',
        input: 'AAA quote 10:00=100, 10:06=120; trades 09:55, 10:05',
        expected: '09:55 -> NaN, 10:05 -> 100.0',
      },
      {
        label: 'Пустые котировки',
        input: 'trades=[1], quotes=[]',
        expected: 'bid_price = NaN',
      },
    ],
    solutionCode: `import pandas as pd

def solve(trades: pd.DataFrame, quotes: pd.DataFrame) -> pd.DataFrame:
    cols = ["trade_id", "ticker", "ts", "qty", "bid_price"]
    if trades.empty:
        return pd.DataFrame(columns=cols)
    tr = trades.copy()
    tr["ts"] = pd.to_datetime(tr["ts"])
    if quotes.empty:
        tr["bid_price"] = float("nan")
        return tr[cols].sort_values("trade_id").reset_index(drop=True)
    qu = quotes.copy()
    qu["ts"] = pd.to_datetime(qu["ts"])
    tr = tr.sort_values("ts")
    qu = qu.sort_values("ts")
    merged = pd.merge_asof(tr, qu[["ticker", "ts", "bid_price"]], on="ts", by="ticker", direction="backward")
    return merged[cols].sort_values("trade_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-070',
    num: 70,
    chapter: 'pd-ch7',
    difficulty: 'mid',
    title: 'Обновление каталога через combine_first',
    prompt:
      'Напишите функцию solve(base, patch). В обеих таблицах есть столбцы id, name и price (значения id внутри каждой таблицы уникальны). Нужно обновить base данными из patch: непустые поля из patch заменяют значения в base, пропуски NaN/None в patch сохраняют старые значения из base, а новые id из patch добавляются. Отсортируйте по id и верните ["id", "name", "price"] со сброшенным индексом.',
    hint: 'Поставьте id в индекс у обеих таблиц и вызовите patch_idx.combine_first(base_idx).',
    explanation:
      'В отличие от обычного merge, combine_first по индексам берёт каждое непустое поле из первой таблицы и подставляет недостающее из второй.',
    starterCode: `import pandas as pd

def solve(base: pd.DataFrame, patch: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    base = pd.DataFrame([
        {"id": 1, "name": "Старый стол", "price": 100.0},
        {"id": 2, "name": "Стул", "price": 50.0},
    ])
    patch = pd.DataFrame([
        {"id": 1, "name": None, "price": 120.0},
        {"id": 3, "name": "Лампа", "price": 30.0},
    ])
    res = solve(base, patch)
    assert list(res.columns) == ["id", "name", "price"]
    assert list(res["id"]) == [1, 2, 3]
    assert list(res["name"]) == ["Старый стол", "Стул", "Лампа"]
    assert np.allclose(res["price"], [120.0, 50.0, 30.0])

def _t2():
    base = pd.DataFrame([{"id": 1, "name": "А", "price": 10.0}])
    empty = pd.DataFrame(columns=["id", "name", "price"])
    res = solve(base, empty)
    assert list(res["id"]) == [1] and list(res["name"]) == ["А"]

__sp_check("Точечное обновление и добавление новой строки", _t1)
__sp_check("Пустой patch не ломает base", _t2)`,
    sampleCases: [
      {
        label: 'Обновление цены без затирания имени',
        input: 'base: id1=(Старый стол, 100), patch: id1=(None, 120), id3=(Лампа, 30)',
        expected: 'id1=(Старый стол, 120), id2=(Стул, 50), id3=(Лампа, 30)',
      },
      {
        label: 'Пустой патч',
        input: 'base=[id1], patch=[]',
        expected: 'Таблица равна base',
      },
    ],
    solutionCode: `import pandas as pd

def solve(base: pd.DataFrame, patch: pd.DataFrame) -> pd.DataFrame:
    cols = ["id", "name", "price"]
    if base.empty and patch.empty:
        return pd.DataFrame(columns=cols)
    if patch.empty:
        return base[cols].sort_values("id").reset_index(drop=True)
    if base.empty:
        return patch[cols].sort_values("id").reset_index(drop=True)
    b = base[cols].set_index("id")
    p = patch[cols].set_index("id")
    combined = p.combine_first(b).reset_index()
    return combined[cols].sort_values("id").reset_index(drop=True)`,
  },

  // Глава 8 — Даты, время и временные ряды (71–80; 71–75 mid, 76–80 olymp)
  {
    id: 'pd100-071',
    num: 71,
    chapter: 'pd-ch8',
    difficulty: 'mid',
    title: 'Парсинг разношёрстных дат и отсев битых строк',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцами event_id и raw_ts (в строках лежат даты вида "2026-03-01", "2026-03-02 14:30:00", а также мусор вроде "n/a" или None). Не меняя исходный df, добавьте столбец parsed_ts через pd.to_datetime(..., errors="coerce", format="mixed"), удалите строки с NaT в parsed_ts, отсортируйте по ["parsed_ts", "event_id"] и сбросьте индекс.',
    hint: 'Передайте format="mixed" вместе с errors="coerce", чтобы Pandas 2.2 спокойно принял и даты без времени, и полные таймстемпы в одном столбце.',
    explanation:
      'В Pandas 2.2 парсер по умолчанию требует единый формат у всех строк столбца. Флаг format="mixed" снимает это ограничение и превращает битый текст в NaT.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"event_id": 2, "raw_ts": "2026-05-10 09:00:00"},
        {"event_id": 1, "raw_ts": "bad-date"},
        {"event_id": 3, "raw_ts": "2026-05-09"},
        {"event_id": 4, "raw_ts": None},
    ])
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert list(res["event_id"]) == [3, 2]
    assert pd.api.types.is_datetime64_any_dtype(res["parsed_ts"])

def _t2():
    df = pd.DataFrame([{"event_id": 1, "raw_ts": "oops"}])
    res = solve(df)
    assert res.empty and "parsed_ts" in res.columns

__sp_check("Смешанные форматы и отсев NaT", _t1)
__sp_check("Только битые даты", _t2)`,
    sampleCases: [
      {
        label: 'Смесь дат и мусора',
        input: '["2026-05-10 09:00:00", "bad-date", "2026-05-09", None]',
        expected: 'Две валидные строки в хронологическом порядке',
      },
      {
        label: 'Невалидный столбец',
        input: '["oops"]',
        expected: 'Пустой DataFrame со столбцом parsed_ts',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["parsed_ts"] = pd.to_datetime(out["raw_ts"], errors="coerce", format="mixed")
    out = out.dropna(subset=["parsed_ts"])
    return out.sort_values(["parsed_ts", "event_id"]).reset_index(drop=True)`,
  },
  {
    id: 'pd100-072',
    num: 72,
    chapter: 'pd-ch8',
    difficulty: 'mid',
    title: 'Признаки часа, дня недели и выходного дня',
    prompt:
      'Напишите функцию solve(df) для таблицы со столбцом ts (строки или Timestamp). Не меняя исходный df, верните копию, где ts приведён к datetime и добавлены три целых столбца: hour (0..23), weekday (0 для понедельника .. 6 для воскресенья) и is_weekend (1 для субботы и воскресенья, иначе 0).',
    hint: 'Возьмите свойства аксессора .dt: .dt.hour, .dt.dayofweek и сравнение weekday >= 5.',
    explanation:
      'Активность в сервисах сильно зависит от времени суток и выходных, поэтому такие три колонки добавляют почти в любой табличный бейзлайн.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    # 2026-03-07 — суббота (weekday=5), 2026-03-09 — понедельник (weekday=0)
    df = pd.DataFrame({"ts": ["2026-03-07 23:15:00", "2026-03-09 08:00:00"]})
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert list(res["hour"]) == [23, 8]
    assert list(res["weekday"]) == [5, 0]
    assert list(res["is_weekend"]) == [1, 0]

def _t2():
    empty = pd.DataFrame(columns=["ts"])
    res = solve(empty)
    assert res.empty and {"hour", "weekday", "is_weekend"}.issubset(res.columns)

__sp_check("Извлечение часа, weekday и выходного", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Суббота и понедельник',
        input: '["2026-03-07 23:15:00", "2026-03-09 08:00:00"]',
        expected: 'hour=[23, 8], weekday=[5, 0], is_weekend=[1, 0]',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк',
        expected: 'Пустой DataFrame с колонками hour, weekday, is_weekend',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["ts"] = pd.to_datetime(out["ts"])
    out["hour"] = out["ts"].dt.hour.astype(int)
    out["weekday"] = out["ts"].dt.dayofweek.astype(int)
    out["is_weekend"] = (out["weekday"] >= 5).astype(int)
    return out`,
  },
  {
    id: 'pd100-073',
    num: 73,
    chapter: 'pd-ch8',
    difficulty: 'mid',
    title: 'Время в минутах с прошлого события пользователя',
    prompt:
      'Напишите функцию solve(df) для логов со столбцами user_id и ts. Приведите ts к datetime, отсортируйте по ["user_id", "ts"], сбросьте индекс и добавьте столбец mins_since_prev (float): сколько минут прошло с предыдущего события того же user_id (у первого события каждого пользователя - NaN).',
    hint: 'Посчитайте разницу через out.groupby("user_id")["ts"].diff() и переведите Timedelta в минуты через .dt.total_seconds() / 60.0.',
    explanation:
      'diff().dt.total_seconds() сразу даёт точный интервал в секундах независимо от того, перешли ли события через полночь или смену месяца.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 2, "ts": "2026-01-01 12:00:00"},
        {"user_id": 1, "ts": "2026-01-01 10:45:00"},
        {"user_id": 1, "ts": "2026-01-01 10:00:00"},
        {"user_id": 2, "ts": "2026-01-01 11:30:00"},
    ])
    res = solve(df)
    assert list(res["user_id"]) == [1, 1, 2, 2]
    assert pd.isna(res.loc[0, "mins_since_prev"])
    assert abs(float(res.loc[1, "mins_since_prev"]) - 45.0) < 1e-9
    assert pd.isna(res.loc[2, "mins_since_prev"])
    assert abs(float(res.loc[3, "mins_since_prev"]) - 30.0) < 1e-9

def _t2():
    empty = pd.DataFrame(columns=["user_id", "ts"])
    res = solve(empty)
    assert res.empty and "mins_since_prev" in res.columns

__sp_check("Сортировка и разность времени в минутах", _t1)
__sp_check("Пустой вход", _t2)`,
    sampleCases: [
      {
        label: 'События двух пользователей',
        input: 'u1: 10:00 и 10:45; u2: 11:30 и 12:00',
        expected: 'mins_since_prev = [NaN, 45.0, NaN, 30.0]',
      },
      {
        label: 'Одиночное событие',
        input: 'u1: 10:00',
        expected: 'mins_since_prev = [NaN]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["ts"] = pd.to_datetime(out["ts"])
    out = out.sort_values(["user_id", "ts"]).reset_index(drop=True)
    diff = out.groupby("user_id")["ts"].diff()
    out["mins_since_prev"] = (diff.dt.total_seconds() / 60.0).astype(float)
    return out`,
  },
  {
    id: 'pd100-074',
    num: 74,
    chapter: 'pd-ch8',
    difficulty: 'mid',
    title: 'Скользящие среднее и стандартное отклонение',
    prompt:
      'Напишите функцию solve(df, window) для одного временного ряда со столбцами day и value. Отсортируйте по day, сбросьте индекс и добавьте два столбца по окну ширины window с min_periods=1: roll_mean и roll_std (стандартное отклонение считайте с ddof=0).',
    hint: 'Создайте объект окна r = out["value"].rolling(window, min_periods=1) и вызовите r.mean() и r.std(ddof=0).',
    explanation:
      'Флаг min_periods=1 оставляет начало ряда без пропусков, а ddof=0 даёт предсказуемый 0.0 для окна из единственной точки.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, window: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "day": [3, 1, 2, 4],
        "value": [30.0, 10.0, 20.0, 40.0],
    })
    res = solve(df, 2)
    assert list(res["day"]) == [1, 2, 3, 4]
    assert np.allclose(res["roll_mean"], [10.0, 15.0, 25.0, 35.0])
    assert np.allclose(res["roll_std"], [0.0, 5.0, 5.0, 5.0])

def _t2():
    empty = pd.DataFrame(columns=["day", "value"])
    res = solve(empty, 3)
    assert res.empty and {"roll_mean", "roll_std"}.issubset(res.columns)

__sp_check("Окно ширины 2 на перемешанном ряде", _t1)
__sp_check("Пустой ряд", _t2)`,
    sampleCases: [
      {
        label: 'Окно 2 на [10, 20, 30, 40]',
        input: 'day=[1..4], value=[10, 20, 30, 40], window=2',
        expected: 'roll_mean=[10, 15, 25, 35], roll_std=[0, 5, 5, 5]',
      },
      {
        label: 'Пустой вход',
        input: '0 строк',
        expected: 'Пустой DataFrame со столбцами roll_mean и roll_std',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, window: int) -> pd.DataFrame:
    out = df.sort_values("day").reset_index(drop=True)
    r = out["value"].rolling(window, min_periods=1)
    out["roll_mean"] = r.mean().astype(float)
    out["roll_std"] = r.std(ddof=0).astype(float)
    return out`,
  },
  {
    id: 'pd100-075',
    num: 75,
    chapter: 'pd-ch8',
    difficulty: 'mid',
    title: 'Групповое скользящее среднее только по прошлым дням',
    prompt:
      'Напишите функцию solve(df, window) для продаж со столбцами store_id, date и sales. Приведите date к datetime, отсортируйте по ["store_id", "date"] и сбросьте индекс. Добавьте столбец prev_roll_mean: среднее sales этого же store_id по window предыдущим дням (текущий день не входит!), с min_periods=1. Для первого дня магазина должно получиться NaN.',
    hint: 'Внутри groupby("store_id")["sales"].transform(...) сначала примените .shift(1), и уже потом .rolling(window, min_periods=1).mean().',
    explanation:
      'Если не сдвинуть ряд на 1 перед rolling, модель увидит сегодняшнюю выручку прямо внутри признака и завысит качество на валидации.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, window: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"store_id": "B", "date": "2026-01-02", "sales": 100.0},
        {"store_id": "A", "date": "2026-01-03", "sales": 40.0},
        {"store_id": "A", "date": "2026-01-01", "sales": 10.0},
        {"store_id": "A", "date": "2026-01-02", "sales": 20.0},
        {"store_id": "B", "date": "2026-01-01", "sales": 50.0},
    ])
    res = solve(df, 2)
    assert list(res["store_id"]) == ["A", "A", "A", "B", "B"]
    assert pd.isna(res.loc[0, "prev_roll_mean"])
    assert np.allclose(res.loc[[1, 2], "prev_roll_mean"], [10.0, 15.0])
    assert pd.isna(res.loc[3, "prev_roll_mean"]), "Утечка между магазинами A и B!"
    assert abs(float(res.loc[4, "prev_roll_mean"]) - 50.0) < 1e-9

def _t2():
    empty = pd.DataFrame(columns=["store_id", "date", "sales"])
    res = solve(empty, 3)
    assert res.empty and "prev_roll_mean" in res.columns

__sp_check("Окно прошлых дней по магазинам без утечки", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Магазины A и B (окно 2)',
        input: 'A: [10, 20, 40], B: [50, 100]',
        expected: 'prev_roll_mean = [NaN, 10.0, 15.0, NaN, 50.0]',
      },
      {
        label: 'Изоляция границ',
        input: 'Первый день магазина B после дней магазина A',
        expected: 'Первый день каждого магазина всегда NaN',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, window: int) -> pd.DataFrame:
    out = df.copy()
    out["date"] = pd.to_datetime(out["date"])
    out = out.sort_values(["store_id", "date"]).reset_index(drop=True)
    if out.empty:
        out["prev_roll_mean"] = pd.Series(dtype=float)
        return out
    out["prev_roll_mean"] = out.groupby("store_id")["sales"].transform(
        lambda s: s.shift(1).rolling(window, min_periods=1).mean()
    )
    return out`,
  },
  {
    id: 'pd100-076',
    num: 76,
    chapter: 'pd-ch8',
    difficulty: 'olymp',
    title: 'Почасовая агрегация через resample("h")',
    prompt:
      'Напишите функцию solve(df) для логов транзакций со столбцами ts и amount. Приведите ts к datetime, перенесите в индекс и выполните часовой ресэмплинг resample("h")["amount"].sum() (без устаревшего "H"). Пустые часы без транзакций должны получить 0.0. Верните DataFrame со столбцами ["hour_ts", "total_amount"] с индексом 0, 1, ... (если вход пустой - пустой DataFrame с этими столбцами).',
    hint: 'Установите set_index("ts"), вызовите .resample("h")["amount"].sum(), а затем reset_index() и переименуйте столбцы.',
    explanation:
      'resample("h") автоматически вставляет недостающие часовые интервалы между первым и последним событием и заполняет пустые суммой 0.0.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"ts": "2026-01-01 10:15:00", "amount": 40.0},
        {"ts": "2026-01-01 12:05:00", "amount": 100.0},
        {"ts": "2026-01-01 10:50:00", "amount": 60.0},
    ])
    res = solve(df)
    assert list(res.columns) == ["hour_ts", "total_amount"]
    assert list(res["hour_ts"]) == list(pd.to_datetime([
        "2026-01-01 10:00:00",
        "2026-01-01 11:00:00",
        "2026-01-01 12:00:00",
    ]))
    assert np.allclose(res["total_amount"], [100.0, 0.0, 100.0])

def _t2():
    empty = pd.DataFrame(columns=["ts", "amount"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["hour_ts", "total_amount"]

__sp_check("Почасовой resample с пустым часом посередине", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Пропущенный час 11:00',
        input: '10:15 (40), 10:50 (60), 12:05 (100)',
        expected: '10:00->100.0, 11:00->0.0, 12:00->100.0',
      },
      {
        label: 'Пустой лог',
        input: '0 строк',
        expected: 'Пустой DataFrame ["hour_ts", "total_amount"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["hour_ts", "total_amount"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    tmp = df.copy()
    tmp["ts"] = pd.to_datetime(tmp["ts"])
    agg = (
        tmp.set_index("ts")["amount"]
        .resample("h")
        .sum()
        .reset_index()
        .rename(columns={"ts": "hour_ts", "amount": "total_amount"})
    )
    agg["total_amount"] = agg["total_amount"].astype(float)
    return agg[cols]`,
  },
  {
    id: 'pd100-077',
    num: 77,
    chapter: 'pd-ch8',
    difficulty: 'olymp',
    title: 'Расчёт текущей просадки капитала (drawdown)',
    prompt:
      'Напишите функцию solve(df) для кривой капитала со столбцами date и equity (значения > 0). Приведите date к datetime, отсортируйте по возрастанию date, сбросьте индекс и добавьте два столбца типа float: peak (исторический максимум на текущую дату через expanding().max()) и drawdown = (equity - peak) / peak.',
    hint: 'Вычислите peak = out["equity"].expanding(min_periods=1).max(), а затем разделите разность (equity - peak) на peak.',
    explanation:
      'Drawdown показывает, сколько процентов от своего лучшего результата портфель потерял к текущему моменту: в моменты новых рекордов он равен 0.0.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"date": "2026-01-03", "equity": 90.0},
        {"date": "2026-01-01", "equity": 100.0},
        {"date": "2026-01-02", "equity": 120.0},
        {"date": "2026-01-04", "equity": 150.0},
    ])
    res = solve(df)
    assert np.allclose(res["peak"], [100.0, 120.0, 120.0, 150.0])
    assert np.allclose(res["drawdown"], [0.0, 0.0, -0.25, 0.0])

def _t2():
    empty = pd.DataFrame(columns=["date", "equity"])
    res = solve(empty)
    assert res.empty and {"peak", "drawdown"}.issubset(res.columns)

__sp_check("Накопительный пик и относительная просадка", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Откат со 120 до 90',
        input: 'equity = [100, 120, 90, 150]',
        expected: 'peak=[100, 120, 120, 150], drawdown=[0.0, 0.0, -0.25, 0.0]',
      },
      {
        label: 'Монотонный рост',
        input: 'equity = [100, 110, 130]',
        expected: 'drawdown = [0.0, 0.0, 0.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["date"] = pd.to_datetime(out["date"])
    out = out.sort_values("date").reset_index(drop=True)
    if out.empty:
        out["peak"] = pd.Series(dtype=float)
        out["drawdown"] = pd.Series(dtype=float)
        return out
    out["peak"] = out["equity"].expanding(min_periods=1).max().astype(float)
    out["drawdown"] = ((out["equity"] - out["peak"]) / out["peak"]).astype(float)
    return out`,
  },
  {
    id: 'pd100-078',
    num: 78,
    chapter: 'pd-ch8',
    difficulty: 'olymp',
    title: 'Самая длинная серия дней активности пользователя',
    prompt:
      'Напишите функцию solve(df) для логов со столбцами user_id и ts. Для каждого пользователя найдите максимальную длину непрерывной серии календарных дней (max_streak, int), когда у него было хотя бы одно событие. Повторные события в один день считаются за один день. Верните ["user_id", "max_streak"], отсортировано по user_id со сброшенным индексом.',
    hint: 'Оставьте уникальные пары (user_id, нормализованная дата), отсортируйте и вычтите из даты порядковый номер строки внутри пользователя в днях: подряд идущие дни дадут одинаковую опорную дату.',
    explanation:
      'Вычитание порядкового номера строки из даты превращает поиск "островов" подряд идущих дней в обычный groupby.size() без циклов по датам.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 1, "ts": "2026-02-01 10:00:00"},
        {"user_id": 1, "ts": "2026-02-01 18:00:00"},
        {"user_id": 1, "ts": "2026-02-02 09:00:00"},
        {"user_id": 1, "ts": "2026-02-03 12:00:00"},
        {"user_id": 1, "ts": "2026-02-05 12:00:00"},
        {"user_id": 1, "ts": "2026-02-06 12:00:00"},
        {"user_id": 2, "ts": "2026-02-10 08:00:00"},
    ])
    res = solve(df)
    assert list(res.columns) == ["user_id", "max_streak"]
    assert list(res["user_id"]) == [1, 2]
    assert list(res["max_streak"]) == [3, 1]

def _t2():
    empty = pd.DataFrame(columns=["user_id", "ts"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["user_id", "max_streak"]

__sp_check("Серии с повторами в один день и разрывом", _t1)
__sp_check("Пустой лог", _t2)`,
    sampleCases: [
      {
        label: 'Две серии у пользователя 1',
        input: 'u1: 1, 1, 2, 3, 5, 6 февраля; u2: 10 февраля',
        expected: 'u1 -> 3, u2 -> 1',
      },
      {
        label: 'Повторы в один день',
        input: 'u1: два захода 1 февраля',
        expected: 'max_streak = 1',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "max_streak"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    days = df[["user_id"]].copy()
    days["day"] = pd.to_datetime(df["ts"]).dt.normalize()
    days = days.drop_duplicates(["user_id", "day"]).sort_values(["user_id", "day"])
    rank = days.groupby("user_id").cumcount()
    days["anchor"] = days["day"] - pd.to_timedelta(rank, unit="D")
    streaks = days.groupby(["user_id", "anchor"], as_index=False).size()
    res = (
        streaks.groupby("user_id", as_index=False)["size"]
        .max()
        .rename(columns={"size": "max_streak"})
    )
    res["max_streak"] = res["max_streak"].astype(int)
    return res[cols].sort_values("user_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-079',
    num: 79,
    chapter: 'pd-ch8',
    difficulty: 'olymp',
    title: 'Восстановление пропущенных календарных дней через reindex',
    prompt:
      'Напишите функцию solve(df, fill_value=0.0) для дневной статистики со столбцами date и visits (даты без повторов, но часть дней выпала). Постройте непрерывный календарный диапазон от минимальной до максимальной даты через pd.date_range(..., freq="D"), переиндексируйте таблицу и заполните пропущенные дни значением fill_value. Верните ["date", "visits"] с типом visits = float и индексом 0, 1, ...',
    hint: 'Нормализуйте date, поставьте её в индекс и вызовите .reindex(pd.date_range(start, end, freq="D"), fill_value=fill_value).',
    explanation:
      'Без явной вставки пропущенных дат лаги и скользящие окна будут прыгать через выходные и праздники как через обычные соседние дни.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, fill_value: float = 0.0) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"date": "2026-04-04", "visits": 40},
        {"date": "2026-04-01", "visits": 10},
    ])
    res = solve(df, fill_value=-1.0)
    assert list(res.columns) == ["date", "visits"]
    assert list(res["date"]) == list(pd.date_range("2026-04-01", "2026-04-04", freq="D"))
    assert np.allclose(res["visits"], [10.0, -1.0, -1.0, 40.0])

def _t2():
    empty = pd.DataFrame(columns=["date", "visits"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["date", "visits"]

__sp_check("Заполнение дыр в календаре", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Два дня через паузу',
        input: '2026-04-01 (10) и 2026-04-04 (40), fill_value=-1.0',
        expected: '4 дня: [10.0, -1.0, -1.0, 40.0]',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк',
        expected: 'Пустой DataFrame ["date", "visits"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, fill_value: float = 0.0) -> pd.DataFrame:
    cols = ["date", "visits"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    tmp = df.copy()
    tmp["date"] = pd.to_datetime(tmp["date"]).dt.normalize()
    tmp = tmp.sort_values("date").set_index("date")
    full_idx = pd.date_range(tmp.index.min(), tmp.index.max(), freq="D")
    out = tmp[["visits"]].reindex(full_idx, fill_value=fill_value)
    out.index.name = "date"
    out = out.reset_index()
    out["visits"] = out["visits"].astype(float)
    return out[cols]`,
  },
  {
    id: 'pd100-080',
    num: 80,
    chapter: 'pd-ch8',
    difficulty: 'olymp',
    title: 'Экспоненциальное сглаживание по тикерам (ewm)',
    prompt:
      'Напишите функцию solve(df, alpha=0.3) для котировок со столбцами ticker, date и price. Приведите date к datetime, отсортируйте по ["ticker", "date"], сбросьте индекс и добавьте столбец ewm_price: экспоненциально взвешенное среднее price внутри каждого ticker с параметрами alpha=alpha и adjust=False.',
    hint: 'Внутри groupby("ticker")["price"].transform(...) вызовите .ewm(alpha=alpha, adjust=False).mean().',
    explanation:
      'Экспоненциальное среднее даёт свежим точкам больший вес, чем старым, а параметр adjust=False задаёт классический рекуррентный расчёт s_t = alpha*x_t + (1 - alpha)*s_{t-1}.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, alpha: float = 0.3) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"ticker": "B", "date": "2026-01-01", "price": 50.0},
        {"ticker": "A", "date": "2026-01-02", "price": 20.0},
        {"ticker": "A", "date": "2026-01-01", "price": 10.0},
        {"ticker": "A", "date": "2026-01-03", "price": 30.0},
    ])
    res = solve(df, alpha=0.5)
    assert list(res["ticker"]) == ["A", "A", "A", "B"]
    # Для A: 10, 0.5*20 + 0.5*10 = 15, 0.5*30 + 0.5*15 = 22.5
    assert np.allclose(res["ewm_price"], [10.0, 15.0, 22.5, 50.0])

def _t2():
    empty = pd.DataFrame(columns=["ticker", "date", "price"])
    res = solve(empty)
    assert res.empty and "ewm_price" in res.columns

__sp_check("Изолированный EWM по тикерам", _t1)
__sp_check("Пустой вход", _t2)`,
    sampleCases: [
      {
        label: 'Рекуррентный расчёт (alpha=0.5)',
        input: 'A: [10, 20, 30], B: [50]',
        expected: 'ewm_price = [10.0, 15.0, 22.5, 50.0]',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк',
        expected: 'Пустой DataFrame с колонкой ewm_price',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, alpha: float = 0.3) -> pd.DataFrame:
    out = df.copy()
    out["date"] = pd.to_datetime(out["date"])
    out = out.sort_values(["ticker", "date"]).reset_index(drop=True)
    if out.empty:
        out["ewm_price"] = pd.Series(dtype=float)
        return out
    out["ewm_price"] = (
        out.groupby("ticker")["price"]
        .transform(lambda s: s.ewm(alpha=alpha, adjust=False).mean())
        .astype(float)
    )
    return out`,
  },

  // Глава 9 — Чистка реальных таблиц и бизнес-метрики (81–90)
  {
    id: 'pd100-081',
    num: 81,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Очистка грязных строк с ценами и валютами',
    prompt:
      'Напишите функцию solve(df) для прайс-листа со столбцом raw_price (примеры: "1 250 ₽", "$99.5", "1\\u00a0400,50 руб.", "1,299.50 USD", "N/A", None). Не меняя df, добавьте числовой столбец price (float): уберите пробелы (включая \\u00a0), валюту и текст; если в числе есть и запятая, и точка - запятую уберите как разделитель тысяч, иначе замените запятую на точку. Всё, что не переводится в число, превратите в NaN.',
    hint: 'Уберите пробелы, вытащите сам числовой фрагмент регуляркой r"(-?\\d[\\d.,]*\\d|-?\\d)" (чтобы точка после "руб." не попала в число), затем обработайте запятую и вызовите pd.to_numeric.',
    explanation:
      'В реальных выгрузках вместе встречаются тысячи через пробел, запятые из русской локали и точка в сокращении «руб.», которая мешает простым заменам.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "item": ["a", "b", "c", "d", "e", "f"],
        "raw_price": ["1 250 ₽", "$99.5", "1\\u00a0400,50 руб.", "1,299.50 USD", "N/A", None],
    })
    orig = df.copy()
    res = solve(df)
    pd.testing.assert_frame_equal(df, orig)
    assert np.allclose(res.loc[:3, "price"], [1250.0, 99.5, 1400.5, 1299.5])
    assert pd.isna(res.loc[4, "price"]) and pd.isna(res.loc[5, "price"])

def _t2():
    df = pd.DataFrame({"raw_price": ["-15,5 €", "бесплатно", "-"]})
    res = solve(df)
    assert abs(float(res.loc[0, "price"]) - (-15.5)) < 1e-9
    assert pd.isna(res.loc[1, "price"]) and pd.isna(res.loc[2, "price"])

__sp_check("Разные валюты, пробелы и десятичные разделители", _t1)
__sp_check("Отрицательная скидка и мусор без цифр", _t2)`,
    sampleCases: [
      {
        label: 'Русские и долларовые цены',
        input: '["1 250 ₽", "$99.5", "1\\u00a0400,50 руб.", "1,299.50 USD"]',
        expected: '[1250.0, 99.5, 1400.5, 1299.5]',
      },
      {
        label: 'Нечисловой мусор',
        input: '["N/A", None, "-"]',
        expected: '[NaN, NaN, NaN]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    if out.empty:
        out["price"] = pd.Series(dtype=float)
        return out
    s = out["raw_price"].astype("string")
    s = s.str.replace(r"[\\s\\xa0]+", "", regex=True)
    s = s.str.extract(r"(-?\\d[\\d.,]*\\d|-?\\d)", expand=False)
    both = s.str.contains(",", na=False) & s.str.contains(r"\\.", na=False)
    s = s.where(~both, s.str.replace(",", "", regex=False))
    s = s.str.replace(",", ".", regex=False)
    out["price"] = pd.to_numeric(s, errors="coerce").astype(float)
    return out`,
  },
  {
    id: 'pd100-082',
    num: 82,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Индикаторы по строке тегов (get_dummies)',
    prompt:
      'Напишите функцию solve(df) для таблицы статей со столбцами article_id и tags (например, "ML, python , pandas", "sql", "", None). Приведите теги к нижнему регистру, уберите пробелы вокруг запятых и пустые теги, превратите их в бинарные столбцы 0/1 (int), отсортированные по алфавиту, и верните ["article_id", ...теги] со сброшенным индексом.',
    hint: 'Очистите пробелы вокруг запятых регулярным выражением r"\\s*,\\s*", вызовите .str.get_dummies(sep=",") и удалите пустой столбец "", если он появился.',
    explanation:
      'str.get_dummies сразу разбирает строку тегов с разделителем и строит матрицу признаков без explode и pivot_table.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"article_id": 1, "tags": "ML, python , pandas"},
        {"article_id": 2, "tags": "SQL, Python"},
        {"article_id": 3, "tags": " , "},
        {"article_id": 4, "tags": None},
    ])
    res = solve(df)
    assert list(res.columns) == ["article_id", "ml", "pandas", "python", "sql"]
    assert list(res["article_id"]) == [1, 2, 3, 4]
    assert list(res["python"]) == [1, 1, 0, 0]
    assert list(res["ml"]) == [1, 0, 0, 0]
    assert list(res["sql"]) == [0, 1, 0, 0]

def _t2():
    df = pd.DataFrame([{"article_id": 10, "tags": ""}])
    res = solve(df)
    assert list(res.columns) == ["article_id"] and list(res["article_id"]) == [10]

__sp_check("Очистка тегов и сортировка колонок", _t1)
__sp_check("Нет непустых тегов", _t2)`,
    sampleCases: [
      {
        label: 'Смешанный регистр и пробелы',
        input: '1: "ML, python , pandas", 2: "SQL, Python"',
        expected: 'Колонки ["article_id", "ml", "pandas", "python", "sql"] с 0/1',
      },
      {
        label: 'Пустые теги и None',
        input: '3: " , ", 4: None',
        expected: 'Все индикаторы равны 0, пустой колонки "" нет',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df[["article_id"]].copy().reset_index(drop=True)
    if df.empty:
        return out
    cleaned = (
        df["tags"]
        .fillna("")
        .astype(str)
        .str.lower()
        .str.replace(r"\\s*,\\s*", ",", regex=True)
        .str.strip(" ,")
    )
    dummies = cleaned.str.get_dummies(sep=",")
    if "" in dummies.columns:
        dummies = dummies.drop(columns=[""])
    dummies = dummies.reindex(sorted(dummies.columns), axis=1).astype(int).reset_index(drop=True)
    return pd.concat([out, dummies], axis=1)`,
  },
  {
    id: 'pd100-083',
    num: 83,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Сборка самой свежей непустой анкеты при дедупликации',
    prompt:
      'Напишите функцию solve(df) для лога изменений профилей со столбцами user_id, updated_at, email, city. Приведите updated_at к datetime. Для каждого user_id оставьте одну запись: в столбцах email и city должно попасть самое свежее непустое значение (если в самой последней правке поле было NaN/None, берите предыдущее непустое), а в updated_at - максимальное время. Отсортируйте по user_id и верните ["user_id", "updated_at", "email", "city"] со сброшенным индексом.',
    hint: 'Отсортируйте по updated_at по убыванию и вызовите groupby("user_id", as_index=False).first() - этот метод в Pandas берёт первое не-NaN значение в каждом столбце.',
    explanation:
      'Обычный drop_duplicates удалит строку целиком и потеряет старый город, если в новом обновлении сменили только почту. Агрегация .first() после сортировки собирает поля по отдельности.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 2, "updated_at": "2026-01-01", "email": "b@example.invalid", "city": None},
        {"user_id": 1, "updated_at": "2026-01-01", "email": "old@example.invalid", "city": "Kazan"},
        {"user_id": 1, "updated_at": "2026-01-05", "email": "new@example.invalid", "city": None},
        {"user_id": 1, "updated_at": "2026-01-03", "email": None, "city": "Moscow"},
    ])
    res = solve(df)
    assert list(res.columns) == ["user_id", "updated_at", "email", "city"]
    assert list(res["user_id"]) == [1, 2]
    assert res.loc[0, "email"] == "new@example.invalid"
    assert res.loc[0, "city"] == "Moscow"
    assert res.loc[0, "updated_at"] == pd.Timestamp("2026-01-05")
    assert pd.isna(res.loc[1, "city"])

def _t2():
    empty = pd.DataFrame(columns=["user_id", "updated_at", "email", "city"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["user_id", "updated_at", "email", "city"]

__sp_check("Сборка свежих непустых полей по колонкам", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Неполные апдейты профиля',
        input: 'u1: 01.01(old, Kazan), 03.01(None, Moscow), 05.01(new, None)',
        expected: 'u1: updated_at=05.01, email=new, city=Moscow',
      },
      {
        label: 'Поле всегда было пустым',
        input: 'u2: city=None',
        expected: 'u2: city остаётся None/NaN',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["user_id", "updated_at", "email", "city"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    tmp = df[cols].copy()
    tmp["updated_at"] = pd.to_datetime(tmp["updated_at"])
    tmp = tmp.sort_values("updated_at", ascending=False)
    res = tmp.groupby("user_id", as_index=False).first()
    return res[cols].sort_values("user_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-084',
    num: 84,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Винзоризация выбросов по квантилям группы',
    prompt:
      'Напишите функцию solve(df, low_q=0.05, high_q=0.95) для таблицы со столбцами category и price. Не меняя исходный df, верните копию, в которой значения price внутри каждой category зажаты в границы её квантилей [q_low, q_high]. Пропуски NaN должны остаться NaN.',
    hint: 'Получите нижнюю и верхнюю границы через groupby("category")["price"].transform("quantile", q) и передайте их в .clip(lower=lo, upper=hi).',
    explanation:
      'Вместо того чтобы выкидывать строки с редкими ценами, винзоризация подтягивает хвосты распределения к заданным процентилям своей категории.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, low_q: float = 0.05, high_q: float = 0.95) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "category": ["A"] * 5 + ["B"] * 3,
        "price": [0.0, 10.0, 20.0, 30.0, 100.0, 1.0, 2.0, 1000.0],
    })
    orig = df.copy()
    res = solve(df, low_q=0.25, high_q=0.75)
    pd.testing.assert_frame_equal(df, orig)
    # Для A q25=10, q75=30 -> [10, 10, 20, 30, 30]
    assert np.allclose(res.loc[:4, "price"], [10.0, 10.0, 20.0, 30.0, 30.0])
    # Для B [1, 2, 1000] q25=1.5, q75=501.0
    assert np.allclose(res.loc[5:, "price"], [1.5, 2.0, 501.0])

def _t2():
    df = pd.DataFrame({"category": ["A", "A", "A"], "price": [10.0, np.nan, 20.0]})
    res = solve(df, low_q=0.0, high_q=1.0)
    assert pd.isna(res.loc[1, "price"])
    assert np.allclose(res.loc[[0, 2], "price"], [10.0, 20.0])

__sp_check("Клиппинг по квантилям внутри категории", _t1)
__sp_check("Пропуски остаются NaN", _t2)`,
    sampleCases: [
      {
        label: 'Категория A при q=(0.25, 0.75)',
        input: 'A: [0, 10, 20, 30, 100]',
        expected: 'Границы [10, 30] -> [10, 10, 20, 30, 30]',
      },
      {
        label: 'Пропуск внутри группы',
        input: 'A: [10, NaN, 20]',
        expected: 'NaN сохраняется на своей позиции',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, low_q: float = 0.05, high_q: float = 0.95) -> pd.DataFrame:
    out = df.copy()
    if out.empty:
        return out
    lo = out.groupby("category")["price"].transform("quantile", low_q)
    hi = out.groupby("category")["price"].transform("quantile", high_q)
    out["price"] = out["price"].clip(lower=lo, upper=hi).astype(float)
    return out`,
  },
  {
    id: 'pd100-085',
    num: 85,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Нарезка событий на сессии по таймауту',
    prompt:
      'Напишите функцию solve(df, gap_minutes=30) для кликстрима со столбцами user_id и ts. Приведите ts к datetime, отсортируйте по ["user_id", "ts"] и сбросьте индекс. Новая сессия пользователя начинается на первом его событии или если с предыдущего прошло строго больше gap_minutes минут. Добавьте целый столбец session_num (с 1 у каждого user_id) и строковый session_id вида "<user_id>_<session_num>".',
    hint: 'Проверьте gap.isna() | (gap > pd.Timedelta(minutes=gap_minutes)), затем просуммируйте этот флаг через cumsum() внутри каждого user_id.',
    explanation:
      'Флаг разрыва плюс накопительная сумма внутри пользователя раскладывают миллионы кликов по сессиям за один проход.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, gap_minutes: int = 30) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 1, "ts": "2026-01-01 10:00:00"},
        {"user_id": 1, "ts": "2026-01-01 10:30:00"},  # ровно 30 мин -> та же сессия!
        {"user_id": 1, "ts": "2026-01-01 11:01:00"},  # 31 мин -> новая сессия
        {"user_id": 2, "ts": "2026-01-01 09:00:00"},
        {"user_id": 2, "ts": "2026-01-01 10:00:00"},
    ])
    res = solve(df, gap_minutes=30)
    assert list(res["session_num"]) == [1, 1, 2, 1, 2]
    assert list(res["session_id"]) == ["1_1", "1_1", "1_2", "2_1", "2_2"]

def _t2():
    empty = pd.DataFrame(columns=["user_id", "ts"])
    res = solve(empty)
    assert res.empty and {"session_num", "session_id"}.issubset(res.columns)

__sp_check("Граница ровно 30 минут и две сессии", _t1)
__sp_check("Пустой кликстрим", _t2)`,
    sampleCases: [
      {
        label: 'Граница 30 минут',
        input: 'u1: 10:00, 10:30 (+30м), 11:01 (+31м)',
        expected: 'session_id = ["1_1", "1_1", "1_2"]',
      },
      {
        label: 'Два пользователя',
        input: 'u2: 09:00, 10:00',
        expected: 'session_id = ["2_1", "2_2"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, gap_minutes: int = 30) -> pd.DataFrame:
    out = df.copy()
    out["ts"] = pd.to_datetime(out["ts"])
    out = out.sort_values(["user_id", "ts"]).reset_index(drop=True)
    if out.empty:
        out["session_num"] = pd.Series(dtype=int)
        out["session_id"] = pd.Series(dtype=str)
        return out
    gap = out.groupby("user_id")["ts"].diff()
    is_new = gap.isna() | (gap > pd.Timedelta(minutes=gap_minutes))
    out["session_num"] = is_new.groupby(out["user_id"]).cumsum().astype(int)
    out["session_id"] = out["user_id"].astype(str) + "_" + out["session_num"].astype(str)
    return out`,
  },
  {
    id: 'pd100-086',
    num: 86,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Когортная таблица удержания (Cohort Retention)',
    prompt:
      'Напишите функцию solve(df) для логов активности со столбцами user_id и event_date. Переведите даты в месяц (.dt.to_period("M")). Для каждого пользователя когорта cohort_month - это его самый ранний месяц активности, а period_num - число месяцев от когорты (0, 1, 2...). Посчитайте число уникальных пользователей на пару (cohort_month, period_num) и разделите каждую строку на размер когорты в 0-й месяц. Верните таблицу retention (float от 0.0 до 1.0): индекс - строки вида "YYYY-MM" по возрастанию, столбцы - целые period_num по возрастанию, пустые ячейки равны 0.0.',
    hint: 'После расчёта уникальных user_id и unstack("period_num", fill_value=0) разделите строки таблицы на столбец counts[0] через .div(..., axis=0).',
    explanation:
      'Когортный анализ отделяет эффект новых привлечений от реального удержания старых пользователей по месяцам жизни.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 1, "event_date": "2026-01-05"},
        {"user_id": 1, "event_date": "2026-01-20"},  # повтор в 0-й месяц не удваивает
        {"user_id": 1, "event_date": "2026-02-10"},
        {"user_id": 2, "event_date": "2026-01-12"},
        {"user_id": 3, "event_date": "2026-02-01"},
        {"user_id": 3, "event_date": "2026-03-02"},
    ])
    res = solve(df)
    assert list(res.index) == ["2026-01", "2026-02"]
    assert list(res.columns) == [0, 1]
    assert np.allclose(res.loc["2026-01", [0, 1]], [1.0, 0.5])
    assert np.allclose(res.loc["2026-02", [0, 1]], [1.0, 1.0])

def _t2():
    empty = pd.DataFrame(columns=["user_id", "event_date"])
    res = solve(empty)
    assert res.empty

__sp_check("Уникальные пользователи когорт и доли retention", _t1)
__sp_check("Пустой лог", _t2)`,
    sampleCases: [
      {
        label: 'Январская когорта из 2 человек',
        input: 'u1: янв, янв, фев; u2: янв; u3: фев, мар',
        expected: '2026-01 -> [1.0, 0.5]; 2026-02 -> [1.0, 1.0]',
      },
      {
        label: 'Один заход',
        input: 'u1: 2026-05-10',
        expected: 'Таблица 1x1: index=["2026-05"], col=[0], value=1.0',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return pd.DataFrame()
    tmp = df[["user_id", "event_date"]].copy()
    tmp["event_month"] = pd.to_datetime(tmp["event_date"]).dt.to_period("M")
    tmp["cohort_month"] = tmp.groupby("user_id")["event_month"].transform("min")
    tmp["period_num"] = (
        (tmp["event_month"].dt.year - tmp["cohort_month"].dt.year) * 12
        + (tmp["event_month"].dt.month - tmp["cohort_month"].dt.month)
    ).astype(int)
    counts = (
        tmp.groupby(["cohort_month", "period_num"])["user_id"]
        .nunique()
        .unstack("period_num", fill_value=0)
        .sort_index(axis=0)
        .sort_index(axis=1)
    )
    retention = counts.div(counts[0], axis=0).astype(float)
    retention.index = retention.index.astype(str)
    retention.index.name = "cohort"
    retention.columns.name = None
    return retention`,
  },
  {
    id: 'pd100-087',
    num: 87,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Последовательная продуктовая воронка по времени',
    prompt:
      'Напишите функцию solve(df, steps) для событий со столбцами user_id, step и ts. Нужно посчитать прохождение воронки steps (например, ["view", "cart", "buy"]): пользователь засчитывается на шаге i >= 1, только если он уже прошёл шаг i - 1 и совершил шаг i с ts не раньше самого первого времени прохождения шага i - 1. Верните ["step", "users", "conv_from_first", "conv_from_prev"] (users - int, конверсии - float; при нуле на прошлом шаге конверсия 0.0; на первом шаге при users > 0 обе конверсии 1.0).',
    hint: 'Идите циклом по списку steps, храня таблицу с самым ранним временем прохождения предыдущего шага по каждому прошедшему user_id.',
    explanation:
      'Проверка хронологии защищает от ложных срабатываний, когда клиент сразу открыл ссылку на оплату или купил без просмотра шага.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, steps: list[str]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 1, "step": "view", "ts": "2026-01-01 10:00"},
        {"user_id": 1, "step": "cart", "ts": "2026-01-01 10:05"},
        {"user_id": 1, "step": "buy", "ts": "2026-01-01 10:10"},
        # user 2 положил в корзину ДО просмотра -> не засчитан дальше view
        {"user_id": 2, "step": "cart", "ts": "2026-01-01 09:00"},
        {"user_id": 2, "step": "view", "ts": "2026-01-01 10:00"},
        # user 3 пропустил cart -> не засчитан в buy
        {"user_id": 3, "step": "view", "ts": "2026-01-01 10:00"},
        {"user_id": 3, "step": "buy", "ts": "2026-01-01 10:20"},
        {"user_id": 4, "step": "view", "ts": "2026-01-01 10:00"},
        {"user_id": 4, "step": "cart", "ts": "2026-01-01 10:10"},
    ])
    res = solve(df, ["view", "cart", "buy"])
    assert list(res["step"]) == ["view", "cart", "buy"]
    assert list(res["users"]) == [4, 2, 1]
    assert np.allclose(res["conv_from_first"], [1.0, 0.5, 0.25])
    assert np.allclose(res["conv_from_prev"], [1.0, 0.5, 0.5])

def _t2():
    empty = pd.DataFrame(columns=["user_id", "step", "ts"])
    res = solve(empty, ["view", "buy"])
    assert list(res["users"]) == [0, 0]
    assert np.allclose(res["conv_from_first"], [0.0, 0.0])

__sp_check("Воронка с проверкой хронологии и пропуска шага", _t1)
__sp_check("Пустой лог", _t2)`,
    sampleCases: [
      {
        label: 'Нарушенный порядок и пропуск шага',
        input: 'u1: view->cart->buy; u2: cart до view; u3: view->buy; u4: view->cart',
        expected: 'users = [4, 2, 1], conv_from_first = [1.0, 0.5, 0.25]',
      },
      {
        label: 'Нет событий',
        input: 'Пустой df, steps=["view", "buy"]',
        expected: 'users=[0, 0], доли=0.0',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, steps: list[str]) -> pd.DataFrame:
    cols = ["step", "users", "conv_from_first", "conv_from_prev"]
    if not steps:
        return pd.DataFrame(columns=cols)
    tmp = df.copy()
    tmp["ts"] = pd.to_datetime(tmp["ts"])
    prev_min = None
    rows = []
    first_cnt = 0
    prev_cnt = 0
    for i, step_name in enumerate(steps):
        sub = tmp[tmp["step"] == step_name]
        if prev_min is not None:
            sub = sub.merge(prev_min, on="user_id", how="inner")
            sub = sub[sub["ts"] >= sub["_prev_ts"]]
        user_min = sub.groupby("user_id")["ts"].min()
        cnt = int(len(user_min))
        if i == 0:
            first_cnt = cnt
            conv_first = 1.0 if cnt > 0 else 0.0
            conv_prev = 1.0 if cnt > 0 else 0.0
        else:
            conv_first = cnt / first_cnt if first_cnt > 0 else 0.0
            conv_prev = cnt / prev_cnt if prev_cnt > 0 else 0.0
        rows.append({
            "step": step_name,
            "users": cnt,
            "conv_from_first": float(conv_first),
            "conv_from_prev": float(conv_prev),
        })
        prev_cnt = cnt
        prev_min = user_min.rename("_prev_ts").reset_index()
    return pd.DataFrame(rows, columns=cols)`,
  },
  {
    id: 'pd100-088',
    num: 88,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'RFM-таблица клиентов на заданную дату',
    prompt:
      'Напишите функцию solve(orders, as_of_date) для заказов со столбцами order_id, user_id, order_date и amount. Оставьте заказы с order_date <= as_of_date (как datetime) и посчитайте по каждому user_id три метрики: recency (целое число дней от последнего заказа до as_of_date), frequency (число уникальных order_id, int) и monetary (сумма amount, float). Верните ["user_id", "recency", "frequency", "monetary"], отсортировано по user_id со сброшенным индексом.',
    hint: 'Отфильтруйте заказы по as_of_date, агрегируйте max("order_date"), nunique("order_id"), sum("amount"), и возьмите .dt.days от разности дат.',
    explanation:
      'Отсечение по дате среза as_of_date обязательно при подготовке обучающих выборок, чтобы в прошлое не просочились будущие заказы.',
    starterCode: `import pandas as pd

def solve(orders: pd.DataFrame, as_of_date: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    orders = pd.DataFrame([
        {"order_id": 1, "user_id": 2, "order_date": "2026-03-01", "amount": 100},
        {"order_id": 2, "user_id": 1, "order_date": "2026-03-08", "amount": 250},
        {"order_id": 2, "user_id": 1, "order_date": "2026-03-08", "amount": 50},
        {"order_id": 3, "user_id": 1, "order_date": "2026-03-20", "amount": 9999},  # после среза!
    ])
    res = solve(orders, "2026-03-10")
    assert list(res.columns) == ["user_id", "recency", "frequency", "monetary"]
    assert list(res["user_id"]) == [1, 2]
    assert list(res["recency"]) == [2, 9]
    assert list(res["frequency"]) == [1, 1]
    assert np.allclose(res["monetary"], [300.0, 100.0])

def _t2():
    orders = pd.DataFrame([{"order_id": 1, "user_id": 1, "order_date": "2026-05-01", "amount": 10}])
    res = solve(orders, "2026-04-01")
    assert res.empty and list(res.columns) == ["user_id", "recency", "frequency", "monetary"]

__sp_check("RFM с отсечкой будущего и повтором order_id", _t1)
__sp_check("Все заказы позже as_of_date", _t2)`,
    sampleCases: [
      {
        label: 'Срез на 2026-03-10',
        input: 'u1: 03-08 (2 позиции заказа #2), 03-20 (после среза); u2: 03-01',
        expected: 'u1: R=2, F=1, M=300.0; u2: R=9, F=1, M=100.0',
      },
      {
        label: 'Заказов до среза нет',
        input: 'as_of_date раньше всех заказов',
        expected: 'Пустой DataFrame ["user_id", "recency", "frequency", "monetary"]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(orders: pd.DataFrame, as_of_date: str) -> pd.DataFrame:
    cols = ["user_id", "recency", "frequency", "monetary"]
    ref = pd.to_datetime(as_of_date)
    tmp = orders.copy()
    tmp["order_date"] = pd.to_datetime(tmp["order_date"])
    tmp = tmp[tmp["order_date"] <= ref]
    if tmp.empty:
        return pd.DataFrame(columns=cols)
    rfm = tmp.groupby("user_id", as_index=False).agg(
        last_date=("order_date", "max"),
        frequency=("order_id", "nunique"),
        monetary=("amount", "sum"),
    )
    rfm["recency"] = (ref - rfm["last_date"]).dt.days.astype(int)
    rfm["frequency"] = rfm["frequency"].astype(int)
    rfm["monetary"] = rfm["monetary"].astype(float)
    return rfm[cols].sort_values("user_id").reset_index(drop=True)`,
  },
  {
    id: 'pd100-089',
    num: 89,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Средневзвешенная цена и дневной сдвиг доли выручки',
    prompt:
      'Напишите функцию solve(df) для чеков со столбцами date, category, price и qty. Приведите date к datetime. По каждой паре (date, category) посчитайте revenue (сумма price * qty), средневзвешенную цену wavg_price = revenue / sum(qty) (0.0 при нулевом qty), долю категории в выручке дня rev_share (0.0 при нулевой выручке дня) и share_delta - изменение rev_share по сравнению с предыдущей датой этой же category (NaN в первый день). Отсортируйте по ["category", "date"] и верните ["date", "category", "revenue", "wavg_price", "rev_share", "share_delta"] со сброшенным индексом.',
    hint: 'Заведите вспомогательный столбец price * qty до groupby(["date", "category"]), затем поделите revenue на groupby("date")["revenue"].transform("sum").',
    explanation:
      'Обычное среднее по ценам в чеках обманывает: если дёшевого товара продали 1000 штук, а дорогого 1, реальная средняя цена ближе к дешёвому.',
    starterCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"date": "2026-01-01", "category": "A", "price": 100.0, "qty": 3},
        {"date": "2026-01-01", "category": "A", "price": 200.0, "qty": 1},
        {"date": "2026-01-01", "category": "B", "price": 500.0, "qty": 1},
        {"date": "2026-01-02", "category": "A", "price": 100.0, "qty": 4},
        {"date": "2026-01-02", "category": "B", "price": 100.0, "qty": 6},
    ])
    res = solve(df)
    assert list(res.columns) == ["date", "category", "revenue", "wavg_price", "rev_share", "share_delta"]
    # День 1: A rev=500, wavg=125, share=0.5; B rev=500, share=0.5
    # День 2: A rev=400, wavg=100, share=0.4 (delta=-0.1); B rev=600, share=0.6 (delta=+0.1)
    assert list(res["category"]) == ["A", "A", "B", "B"]
    assert np.allclose(res["wavg_price"], [125.0, 100.0, 500.0, 100.0])
    assert np.allclose(res["rev_share"], [0.5, 0.4, 0.5, 0.6])
    assert pd.isna(res.loc[0, "share_delta"]) and pd.isna(res.loc[2, "share_delta"])
    assert abs(float(res.loc[1, "share_delta"]) - (-0.1)) < 1e-9
    assert abs(float(res.loc[3, "share_delta"]) - 0.1) < 1e-9

def _t2():
    empty = pd.DataFrame(columns=["date", "category", "price", "qty"])
    res = solve(empty)
    assert res.empty and list(res.columns) == ["date", "category", "revenue", "wavg_price", "rev_share", "share_delta"]

__sp_check("Взвешенная цена, доля и сдвиг доли", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Категория A с разными ценами в день',
        input: 'День 1: A=(100*3 + 200*1), B=(500*1); День 2: A=(100*4), B=(100*6)',
        expected: 'A день 1: wavg=125, share=0.5; день 2: share=0.4, delta=-0.1',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк',
        expected: 'Пустой DataFrame с 6 нужными столбцами',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["date", "category", "revenue", "wavg_price", "rev_share", "share_delta"]
    if df.empty:
        return pd.DataFrame(columns=cols)
    tmp = df.copy()
    tmp["date"] = pd.to_datetime(tmp["date"])
    tmp["_rev"] = tmp["price"] * tmp["qty"]
    agg = tmp.groupby(["date", "category"], as_index=False).agg(
        revenue=("_rev", "sum"),
        total_qty=("qty", "sum"),
    )
    agg["revenue"] = agg["revenue"].astype(float)
    agg["wavg_price"] = np.where(agg["total_qty"] > 0, agg["revenue"] / agg["total_qty"], 0.0)
    day_rev = agg.groupby("date")["revenue"].transform("sum")
    agg["rev_share"] = np.where(day_rev > 0, agg["revenue"] / day_rev, 0.0)
    agg = agg.sort_values(["category", "date"]).reset_index(drop=True)
    agg["share_delta"] = agg.groupby("category")["rev_share"].diff()
    return agg[cols]`,
  },
  {
    id: 'pd100-090',
    num: 90,
    chapter: 'pd-ch9',
    difficulty: 'olymp',
    title: 'Приведение разношёрстных флагов к boolean',
    prompt:
      'Напишите функцию solve(df, col). В столбце col перемешаны True/False, 1/0 (и 1.0/0.0), строки "yes"/"no", "да"/"нет", "y"/"n", "true"/"false", "1"/"0" в разном регистре с пробелами, а также неизвестный текст или NaN. Не меняя исходный df, переведите col к nullable типу "boolean": истинные значения становятся True, ложные - False, а всё остальное (включая пропуски) - pd.NA.',
    hint: 'Переведите столбец через .astype("string").str.strip().str.lower(), примените .map(словарь_соответствий) и приведите к .astype("boolean").',
    explanation:
      'Обычный bool не умеет хранить пропуски и переводит NaN в True, а nullable-тип "boolean" честно различает False и pd.NA.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "flag": [True, " Да ", 1, "YES", False, "нет", 0, "NO", "maybe", np.nan, ""],
    })
    orig = df.copy()
    res = solve(df, "flag")
    pd.testing.assert_frame_equal(df, orig)
    assert str(res["flag"].dtype) == "boolean"
    expected = pd.Series([True, True, True, True, False, False, False, False, pd.NA, pd.NA, pd.NA], dtype="boolean", name="flag")
    pd.testing.assert_series_equal(res["flag"], expected)

def _t2():
    df = pd.DataFrame({"flag": [1.0, 0.0, np.nan]})
    res = solve(df, "flag")
    expected = pd.Series([True, False, pd.NA], dtype="boolean", name="flag")
    pd.testing.assert_series_equal(res["flag"], expected)

__sp_check("Смешанные русские/английские строки, числа и мусор", _t1)
__sp_check("Числовой столбец с NaN (1.0/0.0)", _t2)`,
    sampleCases: [
      {
        label: 'Грязный текстовый флаг',
        input: '[" Да ", 1, "нет", "maybe", NaN]',
        expected: '[True, True, False, <NA>, <NA>] (dtype="boolean")',
      },
      {
        label: 'Float с пропусками',
        input: '[1.0, 0.0, NaN]',
        expected: '[True, False, <NA>]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, col: str) -> pd.DataFrame:
    out = df.copy()
    mapping = {
        "true": True,
        "1": True,
        "1.0": True,
        "yes": True,
        "y": True,
        "да": True,
        "false": False,
        "0": False,
        "0.0": False,
        "no": False,
        "n": False,
        "нет": False,
    }
    s = out[col].astype("string").str.strip().str.lower()
    out[col] = s.map(mapping).astype("boolean")
    return out`,
  },

  // Глава 10 — ML-признаки без утечек данных (91–100)
  {
    id: 'pd100-091',
    num: 91,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Разбиение по времени без пересечения пользователей',
    prompt:
      'Напишите функцию solve(df, cutoff_date) для событий со столбцами user_id, ts и y. Приведите ts к datetime. В train должны попасть все строки с ts < cutoff_date. В val - только строки с ts >= cutoff_date для тех user_id, которые ни разу не встречались в train. Отсортируйте обе таблицы по ["ts", "user_id"], сбросьте индексы и верните (train, val). Исходный df не меняйте.',
    hint: 'Соберите множество seen_users = set(train["user_id"]) и отфильтруйте val условием (tmp["ts"] >= cut) & (~tmp["user_id"].isin(seen_users)).',
    explanation:
      'Когда одна и та же аудитория попадает и в train, и в валидацию будущего, модель запоминает конкретных людей вместо общих закономерностей.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame, cutoff_date: str) -> tuple[pd.DataFrame, pd.DataFrame]:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"user_id": 1, "ts": "2026-01-01", "y": 1},
        {"user_id": 1, "ts": "2026-01-15", "y": 0},  # пересечение -> выкидываем из val
        {"user_id": 2, "ts": "2026-01-12", "y": 1},
        {"user_id": 3, "ts": "2026-01-10", "y": 0},  # граница >= cutoff
    ])
    orig = df.copy()
    tr, va = solve(df, "2026-01-10")
    pd.testing.assert_frame_equal(df, orig)
    assert list(tr["user_id"]) == [1]
    assert list(va["user_id"]) == [3, 2]
    assert set(tr["user_id"]).isdisjoint(set(va["user_id"]))

def _t2():
    df = pd.DataFrame([{"user_id": 1, "ts": "2026-01-01", "y": 0}])
    tr, va = solve(df, "2026-02-01")
    assert len(tr) == 1 and va.empty

__sp_check("Исключение train-пользователей из val на границе даты", _t1)
__sp_check("Пустой val после разбиения", _t2)`,
    sampleCases: [
      {
        label: 'Граница 2026-01-10',
        input: 'u1: 01-01 и 01-15; u2: 01-12; u3: 01-10',
        expected: 'train=[u1(01-01)], val=[u3(01-10), u2(01-12)], u1 из val убран',
      },
      {
        label: 'Всё попало в train',
        input: 'Один пользователь до cutoff_date',
        expected: 'train на 1 строку, val пустой',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame, cutoff_date: str) -> tuple[pd.DataFrame, pd.DataFrame]:
    tmp = df.copy()
    tmp["ts"] = pd.to_datetime(tmp["ts"])
    cut = pd.to_datetime(cutoff_date)
    train = tmp[tmp["ts"] < cut].sort_values(["ts", "user_id"]).reset_index(drop=True)
    seen_users = set(train["user_id"])
    val = tmp[(tmp["ts"] >= cut) & (~tmp["user_id"].isin(seen_users))]
    val = val.sort_values(["ts", "user_id"]).reset_index(drop=True)
    return train, val`,
  },
  {
    id: 'pd100-092',
    num: 92,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Expanding Target Encoding строго по прошлым строкам',
    prompt:
      'Напишите функцию solve(df, cat_col, target_col, alpha=10.0). Отсортируйте таблицу по ts по возрастанию (с kind="mergesort") и сбросьте индекс. Добавьте признак te (float) по формуле (past_sum + alpha * past_gmean) / (past_cnt + alpha), где past_sum и past_cnt - сумма и число появлений категории cat_col строго в ПРЕДЫДУЩИХ строках, а past_gmean - глобальное среднее target_col по всем предыдущим строкам (для самой первой строки используйте 0.0).',
    hint: 'past_sum удобно получить как groupby(cat_col)[target_col].cumsum() - out[target_col], а past_cnt - через groupby(cat_col).cumcount().',
    explanation:
      'Expanding-кодирование имитирует реальное время: для строки i используются только те ответы, которые уже были известны до момента i.',
    starterCode: `import pandas as pd

def solve(
    df: pd.DataFrame,
    cat_col: str,
    target_col: str,
    alpha: float = 10.0,
) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"ts": 2, "city": "A", "y": 0.0},
        {"ts": 1, "city": "A", "y": 1.0},
        {"ts": 3, "city": "B", "y": 1.0},
        {"ts": 4, "city": "A", "y": 1.0},
    ])
    res = solve(df, "city", "y", alpha=2.0)
    # Порядок ts: 1(A,1), 2(A,0), 3(B,1), 4(A,1)
    # row 0: past_sum=0, past_cnt=0, gmean=0 -> 0.0
    # row 1: past_sum=1, past_cnt=1, gmean=1.0 -> (1 + 2*1)/(1 + 2) = 1.0
    # row 2: past_sum=0, past_cnt=0, gmean=0.5 -> (0 + 2*0.5)/(0 + 2) = 0.5
    # row 3: past_sum=1, past_cnt=2, gmean=2/3 -> (1 + 4/3)/4 = 7/12
    assert np.allclose(res["te"], [0.0, 1.0, 0.5, 7.0 / 12.0])

def _t2():
    df1 = pd.DataFrame([
        {"ts": 1, "city": "A", "y": 1.0},
        {"ts": 2, "city": "A", "y": 0.0},
        {"ts": 3, "city": "A", "y": 100.0},
    ])
    df2 = pd.DataFrame([
        {"ts": 1, "city": "A", "y": 1.0},
        {"ts": 2, "city": "A", "y": 0.0},
        {"ts": 3, "city": "A", "y": -9999.0},
    ])
    r1 = solve(df1, "city", "y", alpha=1.0)
    r2 = solve(df2, "city", "y", alpha=1.0)
    assert np.allclose(r1["te"], r2["te"]), "Утечка таргета текущей или будущей строки!"

__sp_check("Точная формула expanding TE", _t1)
__sp_check("Отсутствие утечки из текущей и будущих строк", _t2)`,
    sampleCases: [
      {
        label: 'Последовательность (A,1), (A,0), (B,1), (A,1) при alpha=2',
        input: 'ts=1..4, y=[1,0,1,1]',
        expected: 'te = [0.0, 1.0, 0.5, 0.5833...]',
      },
      {
        label: 'Изменение последнего таргета',
        input: 'Замена последнего y с 100 на -9999',
        expected: 'Значения te не меняются ни для одной строки',
      },
    ],
    solutionCode: `import pandas as pd

def solve(
    df: pd.DataFrame,
    cat_col: str,
    target_col: str,
    alpha: float = 10.0,
) -> pd.DataFrame:
    out = df.sort_values("ts", kind="mergesort").reset_index(drop=True)
    if out.empty:
        out["te"] = pd.Series(dtype=float)
        return out
    past_sum = out.groupby(cat_col)[target_col].cumsum() - out[target_col]
    past_cnt = out.groupby(cat_col).cumcount()
    past_gmean = out[target_col].shift(1).expanding().mean().fillna(0.0)
    out["te"] = ((past_sum + alpha * past_gmean) / (past_cnt + alpha)).astype(float)
    return out`,
  },
  {
    id: 'pd100-093',
    num: 93,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Робастное масштабирование (Median + IQR) по train',
    prompt:
      'Напишите функцию solve(train_df, val_df, cols). Не меняя исходные таблицы, верните копии (train_out, val_out): для каждого столбца c из cols посчитайте строго на train_df медиану med и размах iqr = q75 - q25. Заполните пропуски NaN в обоих наборах значением med (если весь столбец на train пуст - положите med=0.0, iqr=1.0), при iqr == 0 замените знаменатель на 1.0 и преобразуйте столбец как (x - med) / iqr.',
    hint: 'Сохраняйте параметры med и iqr в цикле по столбцам train_df[c], а затем применяйте одну и ту же пару (med, iqr) к копиям train и val.',
    explanation:
      'Скейлинг по медиане и IQR устойчив к тяжёлым выбросам, но при расчёте на всём датасете сразу он незаметно сливает распределение валидации.',
    starterCode: `import pandas as pd

def solve(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    cols: list[str],
) -> tuple[pd.DataFrame, pd.DataFrame]:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    tr = pd.DataFrame({"x": [10.0, 20.0, np.nan, 40.0], "c": [5.0, 5.0, 5.0, 5.0]})
    va1 = pd.DataFrame({"x": [np.nan, 50.0], "c": [5.0, 8.0]})
    va2 = pd.DataFrame({"x": [1e9, -1e9], "c": [5.0, 8.0]})
    orig_tr = tr.copy()
    orig_va = va1.copy()
    tr_out, va_out = solve(tr, va1, ["x", "c"])
    tr_out2, _ = solve(tr, va2, ["x", "c"])
    pd.testing.assert_frame_equal(tr, orig_tr)
    pd.testing.assert_frame_equal(va1, orig_va)
    pd.testing.assert_frame_equal(tr_out, tr_out2)
    # tr['x'] из [10, 20, 40] -> med=20.0, q25=15.0, q75=30.0 -> iqr=15.0
    assert np.allclose(tr_out["x"], [-10.0 / 15.0, 0.0, 0.0, 20.0 / 15.0])
    assert np.allclose(va_out["x"], [0.0, 2.0])
    assert np.allclose(va_out["c"], [0.0, 3.0])

def _t2():
    tr = pd.DataFrame({"z": [np.nan, np.nan]})
    va = pd.DataFrame({"z": [np.nan, 4.0]})
    tr_out, va_out = solve(tr, va, ["z"])
    assert np.allclose(tr_out["z"], [0.0, 0.0])
    assert np.allclose(va_out["z"], [0.0, 4.0])

__sp_check("Медиана/IQR на train, константа и тест на утечку", _t1)
__sp_check("Полностью пустой столбец в train", _t2)`,
    sampleCases: [
      {
        label: 'Пропуск в val + константа в train',
        input: 'train: x=[10,20,NaN,40], c=[5,5,5,5]; val: x=[NaN,50], c=[5,8]',
        expected: 'val.x=[0.0, 2.0], val.c=[0.0, 3.0]',
      },
      {
        label: 'Полный NaN в train',
        input: 'train: z=[NaN, NaN]; val: z=[NaN, 4.0]',
        expected: 'med=0.0, iqr=1.0 -> val.z=[0.0, 4.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    cols: list[str],
) -> tuple[pd.DataFrame, pd.DataFrame]:
    tr = train_df.copy()
    va = val_df.copy()
    for c in cols:
        valid = tr[c].dropna()
        if valid.empty:
            med_val = 0.0
            iqr_val = 1.0
        else:
            med_val = float(valid.median())
            iqr_val = float(valid.quantile(0.75) - valid.quantile(0.25))
            if iqr_val == 0.0:
                iqr_val = 1.0
        tr[c] = ((tr[c].fillna(med_val) - med_val) / iqr_val).astype(float)
        va[c] = ((va[c].fillna(med_val) - med_val) / iqr_val).astype(float)
    return tr, va`,
  },
  {
    id: 'pd100-094',
    num: 94,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Объединение редких категорий в __rare__ по train',
    prompt:
      'Напишите функцию solve(train_df, val_df, col, min_count). Не меняя исходные таблицы, верните копии (train_out, val_out): замените NaN в col строкой "__missing__", затем оставьте только те категории, которые встретились в train_df не реже min_count раз. Все редкие категории в train_df, а также редкие или незнакомые категории в val_df замените на "__rare__".',
    hint: 'Посчитайте counts = tr_s.value_counts(), соберите множество keep = set(counts[counts >= min_count].index) и примените .where(s.isin(keep), "__rare__") к обоим наборам.',
    explanation:
      'Список допустимых категорий должен фиксироваться строго на train, иначе редкая категория, зачастившая в val, внезапно станет отдельной.',
    starterCode: `import pandas as pd

def solve(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    col: str,
    min_count: int,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    tr = pd.DataFrame({"city": ["MSK", "MSK", "SPB", None, None]})
    va = pd.DataFrame({"city": ["MSK", "SPB", "Omsk", None]})
    orig_tr = tr.copy()
    orig_va = va.copy()
    tr_out, va_out = solve(tr, va, "city", min_count=2)
    pd.testing.assert_frame_equal(tr, orig_tr)
    pd.testing.assert_frame_equal(va, orig_va)
    assert list(tr_out["city"]) == ["MSK", "MSK", "__rare__", "__missing__", "__missing__"]
    assert list(va_out["city"]) == ["MSK", "__rare__", "__rare__", "__missing__"]

def _t2():
    tr = pd.DataFrame({"city": ["A", "B"]})
    va = pd.DataFrame({"city": ["C", "C", "C"]})
    tr_out, va_out = solve(tr, va, "city", min_count=2)
    assert list(tr_out["city"]) == ["__rare__", "__rare__"]
    assert list(va_out["city"]) == ["__rare__", "__rare__", "__rare__"]

__sp_check("Порог min_count, пропуски __missing__ и новый класс в val", _t1)
__sp_check("Частый класс в val не утекает в словарь", _t2)`,
    sampleCases: [
      {
        label: 'Порог min_count = 2',
        input: 'train: [MSK, MSK, SPB, None, None]; val: [MSK, SPB, Omsk, None]',
        expected: 'SPB и Omsk -> "__rare__", None -> "__missing__"',
      },
      {
        label: 'Новая категория в val',
        input: 'train: [A, B]; val: [C, C, C], min_count=2',
        expected: 'Вся val -> "__rare__"',
      },
    ],
    solutionCode: `import pandas as pd

def solve(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    col: str,
    min_count: int,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    tr = train_df.copy()
    va = val_df.copy()
    tr_s = tr[col].fillna("__missing__").astype(str)
    va_s = va[col].fillna("__missing__").astype(str)
    counts = tr_s.value_counts()
    keep = set(counts[counts >= min_count].index)
    tr[col] = tr_s.where(tr_s.isin(keep), "__rare__")
    va[col] = va_s.where(va_s.isin(keep), "__rare__")
    return tr, va`,
  },
  {
    id: 'pd100-095',
    num: 95,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Частотное кодирование (Frequency Encoding) по train',
    prompt:
      'Напишите функцию solve(train_df, val_df, col, normalize=True). Посчитайте частоты значений столбца col строго на train_df через value_counts(normalize=normalize, dropna=True). Закодируйте train_df[col] и val_df[col] с помощью этой карты, а незнакомые категории и NaN замените на 0.0. Верните кортеж Series (train_freq, val_freq) типа float.',
    hint: 'Постройте freq_map = train_df[col].value_counts(normalize=normalize, dropna=True), затем примените .map(freq_map).fillna(0.0).astype(float).',
    explanation:
      'Frequency encoding полезен для деревьев: модель сразу видит, массовая это категория или редкий хвост, без раздувания матрицы one-hot.',
    starterCode: `import pandas as pd

def solve(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    col: str,
    normalize: bool = True,
) -> tuple[pd.Series, pd.Series]:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    tr = pd.DataFrame({"brand": ["A", "A", "A", "B", None]})
    va = pd.DataFrame({"brand": ["A", "B", "Z", None]})
    tr_f, va_f = solve(tr, va, "brand", normalize=True)
    # Не-NaN в train: 4 штуки (A=3 -> 0.75, B=1 -> 0.25)
    assert np.allclose(tr_f, [0.75, 0.75, 0.75, 0.25, 0.0])
    assert np.allclose(va_f, [0.75, 0.25, 0.0, 0.0])

def _t2():
    tr = pd.DataFrame({"brand": ["X", "X", "Y"]})
    va = pd.DataFrame({"brand": ["Y", "Z"]})
    tr_c, va_c = solve(tr, va, "brand", normalize=False)
    assert np.allclose(tr_c, [2.0, 2.0, 1.0])
    assert np.allclose(va_c, [1.0, 0.0])

__sp_check("Доли частот с NaN и новым классом в val", _t1)
__sp_check("Абсолютные счётчики при normalize=False", _t2)`,
    sampleCases: [
      {
        label: 'Нормированные частоты (normalize=True)',
        input: 'train=[A, A, A, B, None], val=[A, B, Z, None]',
        expected: 'val_freq = [0.75, 0.25, 0.0, 0.0]',
      },
      {
        label: 'Сырые счётчики (normalize=False)',
        input: 'train=[X, X, Y], val=[Y, Z]',
        expected: 'val_freq = [1.0, 0.0]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    col: str,
    normalize: bool = True,
) -> tuple[pd.Series, pd.Series]:
    freq_map = train_df[col].value_counts(normalize=normalize, dropna=True)
    tr_freq = train_df[col].map(freq_map).fillna(0.0).astype(float)
    va_freq = val_df[col].map(freq_map).fillna(0.0).astype(float)
    return tr_freq, va_freq`,
  },
  {
    id: 'pd100-096',
    num: 96,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Лаг-1 и прошлое скользящее среднее-3 по сущности',
    prompt:
      'Напишите функцию solve(df) для панельных данных со столбцами entity_id, step и target. Отсортируйте таблицу по ["entity_id", "step"], сбросьте индекс и добавьте два признака без утечки текущего шага: lag_1 (target на прошлом шаге этого же entity_id) и roll_3 (среднее target за 3 предыдущих шага этого же entity_id с min_periods=1). Для первого шага каждого entity_id оба столбца равны NaN.',
    hint: 'Внутри groupby("entity_id")["target"] возьмите .shift(1) для lag_1 и .transform(lambda s: s.shift(1).rolling(3, min_periods=1).mean()) для roll_3.',
    explanation:
      'Пара из вчерашнего значения и короткого скользящего среднего по прошлому чаще всего даёт основной прирост качества на временных панелях.',
    starterCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        {"entity_id": "E2", "step": 2, "target": 200.0},
        {"entity_id": "E1", "step": 4, "target": 40.0},
        {"entity_id": "E1", "step": 2, "target": 20.0},
        {"entity_id": "E1", "step": 1, "target": 10.0},
        {"entity_id": "E1", "step": 3, "target": 30.0},
        {"entity_id": "E2", "step": 1, "target": 100.0},
    ])
    res = solve(df)
    assert list(res["entity_id"]) == ["E1", "E1", "E1", "E1", "E2", "E2"]
    assert pd.isna(res.loc[0, "lag_1"]) and pd.isna(res.loc[0, "roll_3"])
    assert np.allclose(res.loc[1:3, "lag_1"], [10.0, 20.0, 30.0])
    assert np.allclose(res.loc[1:3, "roll_3"], [10.0, 15.0, 20.0])
    assert pd.isna(res.loc[4, "lag_1"]) and pd.isna(res.loc[4, "roll_3"])
    assert abs(float(res.loc[5, "lag_1"]) - 100.0) < 1e-9
    assert abs(float(res.loc[5, "roll_3"]) - 100.0) < 1e-9

def _t2():
    empty = pd.DataFrame(columns=["entity_id", "step", "target"])
    res = solve(empty)
    assert res.empty and {"lag_1", "roll_3"}.issubset(res.columns)

__sp_check("Лаг-1 и прошлое окно-3 без перетекания между сущностями", _t1)
__sp_check("Пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Четыре шага E1 и два шага E2',
        input: 'E1: [10, 20, 30, 40]; E2: [100, 200]',
        expected: 'E1 roll_3=[NaN, 10, 15, 20], E2 roll_3=[NaN, 100]',
      },
      {
        label: 'Пустой DataFrame',
        input: '0 строк',
        expected: 'Пустой DataFrame с колонками lag_1 и roll_3',
      },
    ],
    solutionCode: `import pandas as pd

def solve(df: pd.DataFrame) -> pd.DataFrame:
    out = df.sort_values(["entity_id", "step"]).reset_index(drop=True)
    if out.empty:
        out["lag_1"] = pd.Series(dtype=float)
        out["roll_3"] = pd.Series(dtype=float)
        return out
    grp = out.groupby("entity_id")["target"]
    out["lag_1"] = grp.shift(1).astype(float)
    out["roll_3"] = grp.transform(
        lambda s: s.shift(1).rolling(3, min_periods=1).mean()
    ).astype(float)
    return out`,
  },
  {
    id: 'pd100-097',
    num: 97,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Косинусное сходство пар пользователей по взаимодействиям',
    prompt:
      'Напишите функцию solve(interactions, pairs). В interactions есть user_id, item_id и weight (повторные пары user-item суммируются); pairs - список кортежей (u1, u2). Постройте матрицу user_id x item_id через pivot_table (пропуски 0.0) и для каждой пары из pairs посчитайте косинусное сходство векторов u1 и u2. Если пользователя нет в таблице или его норма равна 0.0, верните 0.0. Результат - DataFrame ["u1", "u2", "cosine"] в порядке списка pairs.',
    hint: 'Соберите плотную матрицу pivot_table(..., aggfunc="sum", fill_value=0.0), заранее посчитайте нормы строк и берите np.dot(v1, v2) / (n1 * n2).',
    explanation:
      'Косинусное сходство по разреженной матрице просмотров или покупок работает как базовый item/user-CF признак в рекомендательных системах.',
    starterCode: `import numpy as np
import pandas as pd

def solve(interactions: pd.DataFrame, pairs: list[tuple]) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    inter = pd.DataFrame([
        {"user_id": 1, "item_id": "A", "weight": 1.0},
        {"user_id": 1, "item_id": "A", "weight": 1.0},  # сумма -> 2.0
        {"user_id": 2, "item_id": "A", "weight": 1.0},
        {"user_id": 2, "item_id": "B", "weight": 1.0},
        {"user_id": 3, "item_id": "C", "weight": 0.0},  # нулевая норма
    ])
    pairs = [(1, 2), (1, 1), (1, 3), (1, 999)]
    res = solve(inter, pairs)
    assert list(res.columns) == ["u1", "u2", "cosine"]
    # u1=(2,0,0), u2=(1,1,0) -> dot=2 / (2 * sqrt(2)) = 1/sqrt(2)
    assert np.allclose(res["cosine"], [1.0 / np.sqrt(2.0), 1.0, 0.0, 0.0])

def _t2():
    empty = pd.DataFrame(columns=["user_id", "item_id", "weight"])
    res = solve(empty, [(1, 2)])
    assert list(res["cosine"]) == [0.0]
    assert solve(empty, []).empty

__sp_check("Косинус для дублей, нулевой нормы и незнакомого id", _t1)
__sp_check("Пустые взаимодействия или пустой список пар", _t2)`,
    sampleCases: [
      {
        label: 'Пара похожих пользователей',
        input: 'u1: A=2, u2: A=1, B=1; pair=(1, 2)',
        expected: 'cosine = 0.7071...',
      },
      {
        label: 'Незнакомый пользователь 999',
        input: 'pair=(1, 999)',
        expected: 'cosine = 0.0',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(interactions: pd.DataFrame, pairs: list[tuple]) -> pd.DataFrame:
    cols = ["u1", "u2", "cosine"]
    if not pairs:
        return pd.DataFrame(columns=cols)
    if interactions.empty:
        return pd.DataFrame([(u1, u2, 0.0) for u1, u2 in pairs], columns=cols)
    mat = interactions.pivot_table(
        index="user_id",
        columns="item_id",
        values="weight",
        aggfunc="sum",
        fill_value=0.0,
    ).astype(float)
    norms = np.sqrt((mat ** 2).sum(axis=1))
    rows = []
    for u1, u2 in pairs:
        if u1 not in mat.index or u2 not in mat.index:
            sim = 0.0
        else:
            n1 = float(norms.loc[u1])
            n2 = float(norms.loc[u2])
            if n1 == 0.0 or n2 == 0.0:
                sim = 0.0
            else:
                v1 = mat.loc[u1].to_numpy()
                v2 = mat.loc[u2].to_numpy()
                sim = float(np.dot(v1, v2) / (n1 * n2))
        rows.append({"u1": u1, "u2": u2, "cosine": sim})
    return pd.DataFrame(rows, columns=cols)`,
  },
  {
    id: 'pd100-098',
    num: 98,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Отбор топ-K признаков по корреляции с целевой переменной',
    prompt:
      'Напишите функцию solve(train_df, target_col, k). Выберите числовые признаки из train_df кроме target_col (строковые столбцы игнорируйте). Отбросьте константные столбцы (где стандартное отклонение равно 0 или NaN), посчитайте модуль корреляции Пирсона с target_col через corrwith().abs(), отсортируйте по убыванию модуля (при равенстве - по названию столбца по возрастанию) и верните список первых k имён. При k <= 0 или константном target_col верните [].',
    hint: 'Отфильтруйте числовые столбцы через select_dtypes(include="number"), уберите колонки с std == 0, затем вызовите .corrwith(train_df[target_col]).abs().',
    explanation:
      'Предварительный отсев константных колонок спасает от деления на ноль и предупреждений в NumPy, а сортировка по названию при ничьей делает выбор воспроизводимым.',
    starterCode: `import pandas as pd

def solve(train_df: pd.DataFrame, target_col: str, k: int) -> list[str]:
    # ваш код
    pass`,
    testCode: `import pandas as pd

def _t1():
    df = pd.DataFrame({
        "f_neg": [-1.0, -2.0, -3.0, -4.0],     # |corr| = 1.0
        "f_pos": [1.0, 2.0, 3.0, 4.0],         # |corr| = 1.0 (по алфавиту f_neg < f_pos)
        "f_mid": [1.0, 2.0, 1.0, 4.0],         # слабее
        "f_const": [5.0, 5.0, 5.0, 5.0],       # константа -> отсеяна
        "cat": ["a", "b", "c", "d"],           # строка -> отсеяна
        "y": [10.0, 20.0, 30.0, 40.0],
    })
    assert solve(df, "y", 2) == ["f_neg", "f_pos"]
    assert solve(df, "y", 10) == ["f_neg", "f_pos", "f_mid"]

def _t2():
    df = pd.DataFrame({"a": [1.0, 2.0], "y": [5.0, 5.0]})
    assert solve(df, "y", 1) == []
    assert solve(df, "y", 0) == []

__sp_check("Топ-K по модулю корреляции, константы и тай-брейк", _t1)
__sp_check("Константный таргет или k <= 0", _t2)`,
    sampleCases: [
      {
        label: 'Обратная и прямая линейная связь (k=2)',
        input: 'f_neg=-x, f_pos=+x, f_mid, f_const, y=[10,20,30,40]',
        expected: '["f_neg", "f_pos"]',
      },
      {
        label: 'Константный таргет',
        input: 'y = [5, 5]',
        expected: '[]',
      },
    ],
    solutionCode: `import pandas as pd

def solve(train_df: pd.DataFrame, target_col: str, k: int) -> list[str]:
    if k <= 0 or train_df.empty:
        return []
    y = train_df[target_col]
    y_std = y.std()
    if pd.isna(y_std) or y_std == 0:
        return []
    num_df = train_df.select_dtypes(include="number").drop(columns=[target_col], errors="ignore")
    if num_df.empty:
        return []
    stds = num_df.std()
    valid_cols = stds[stds > 0].index.tolist()
    if not valid_cols:
        return []
    corrs = num_df[valid_cols].corrwith(y).abs().dropna()
    if corrs.empty:
        return []
    ranked = (
        corrs.rename("score")
        .reset_index()
        .rename(columns={"index": "feature"})
        .sort_values(["score", "feature"], ascending=[False, True])
    )
    return ranked["feature"].head(k).tolist()`,
  },
  {
    id: 'pd100-099',
    num: 99,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Безопасные отношения признаков с обрезкой бесконечностей',
    prompt:
      'Напишите функцию solve(df, pairs, clip_limit=1e4), где pairs - список троек (new_col, num_col, den_col). Не меняя исходный df, верните его копию с новыми float-столбцами: для каждой тройки посчитайте num_col / den_col. Нули в знаменателе (и значения +-inf) замените на NaN, а конечные значения обрежьте в диапазон [-clip_limit, clip_limit].',
    hint: 'Замените нули в знаменателе через .replace(0.0, np.nan) до деления, затем подстрахуйтесь .replace([np.inf, -np.inf], np.nan) и вызовите .clip(-clip_limit, clip_limit).',
    explanation:
      'Отношения признаков вроде цены за квадратный метр резко помогают моделям, но одно деление на ноль ломает обучение линейной модели или нейросети.',
    starterCode: `import numpy as np
import pandas as pd

def solve(
    df: pd.DataFrame,
    pairs: list[tuple[str, str, str]],
    clip_limit: float = 1e4,
) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame({
        "rev": [100.0, 50.0, -50.0, np.inf],
        "cnt": [4.0, 0.0, 1e-6, 2.0],
    })
    orig = df.copy()
    res = solve(df, [("avg_check", "rev", "cnt")], clip_limit=1000.0)
    pd.testing.assert_frame_equal(df, orig)
    assert abs(float(res.loc[0, "avg_check"]) - 25.0) < 1e-9
    assert pd.isna(res.loc[1, "avg_check"])
    assert abs(float(res.loc[2, "avg_check"]) - (-1000.0)) < 1e-9
    assert pd.isna(res.loc[3, "avg_check"])

def _t2():
    df = pd.DataFrame({"a": [1.0], "b": [2.0]})
    res = solve(df, [])
    pd.testing.assert_frame_equal(res, df)

__sp_check("Деление на ноль, обрезка выброса и +-inf", _t1)
__sp_check("Пустой список пар", _t2)`,
    sampleCases: [
      {
        label: 'Нулевой и крошечный знаменатель (clip_limit=1000)',
        input: 'rev=[100, 50, -50], cnt=[4, 0, 1e-6]',
        expected: 'avg_check = [25.0, NaN, -1000.0]',
      },
      {
        label: 'Бесконечность в числителе',
        input: 'rev=inf, cnt=2',
        expected: 'NaN',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(
    df: pd.DataFrame,
    pairs: list[tuple[str, str, str]],
    clip_limit: float = 1e4,
) -> pd.DataFrame:
    out = df.copy()
    for new_col, num_col, den_col in pairs:
        den = out[den_col].astype(float).replace(0.0, np.nan)
        ratio = out[num_col].astype(float) / den
        ratio = ratio.replace([np.inf, -np.inf], np.nan)
        out[new_col] = ratio.clip(lower=-clip_limit, upper=clip_limit).astype(float)
    return out`,
  },
  {
    id: 'pd100-100',
    num: 100,
    chapter: 'pd-ch10',
    difficulty: 'olymp',
    title: 'Метрики ранжирования Precision@k, Recall@k и Hit@k по запросам',
    prompt:
      'Напишите функцию solve(df, k) для таблицы предсказаний ранжирования со столбцами query_id, doc_id, score и label (0 или 1). Для каждого query_id отсортируйте документы по убыванию score (при равенстве - по возрастанию doc_id) и возьмите до k первых документов. Посчитайте по каждому query_id: precision_at_k (число релевантных label==1 в топ-k, делённое на k), recall_at_k (число релевантных в топ-k, делённое на общее число релевантных по этому query_id; 0.0 если релевантных нет) и hit_at_k (1 если в топ-k есть хоть один релевантный документ, иначе 0). Верните ["query_id", "precision_at_k", "recall_at_k", "hit_at_k"], отсортировано по query_id со сброшенным индексом (при k <= 0 или пустом df - пустую таблицу).',
    hint: 'Посчитайте total_rel через groupby("query_id")["label"].sum(), затем отберите топ-k через sort_values и .groupby("query_id", sort=False).head(k).',
    explanation:
      'В задачах поиска и рекомендаций важно оценивать качество не в среднем по строкам, а отдельно внутри каждого запроса по первым k позициям выдачи.',
    starterCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame, k: int) -> pd.DataFrame:
    # ваш код
    pass`,
    testCode: `import numpy as np
import pandas as pd

def _t1():
    df = pd.DataFrame([
        # query 1: 3 релевантных всего; топ-2 по score (doc 20 и doc 10 при тай-брейке) -> оба релевантны!
        {"query_id": 1, "doc_id": 30, "score": 0.9, "label": 1},
        {"query_id": 1, "doc_id": 10, "score": 0.9, "label": 1},
        {"query_id": 1, "doc_id": 20, "score": 0.5, "label": 1},
        {"query_id": 1, "doc_id": 40, "score": 0.1, "label": 0},
        # query 2: 0 релевантных -> все метрики 0
        {"query_id": 2, "doc_id": 1, "score": 0.8, "label": 0},
        # query 3: 1 релевантный, но только 1 документ в выдаче, k=2 -> P@2 = 1/2 = 0.5, R@2 = 1.0
        {"query_id": 3, "doc_id": 5, "score": 0.7, "label": 1},
    ])
    res = solve(df, k=2)
    assert list(res.columns) == ["query_id", "precision_at_k", "recall_at_k", "hit_at_k"]
    assert list(res["query_id"]) == [1, 2, 3]
    assert np.allclose(res["precision_at_k"], [1.0, 0.0, 0.5])
    assert np.allclose(res["recall_at_k"], [2.0 / 3.0, 0.0, 1.0])
    assert list(res["hit_at_k"]) == [1, 0, 1]

def _t2():
    df = pd.DataFrame([{"query_id": 1, "doc_id": 1, "score": 1.0, "label": 1}])
    assert solve(df, k=0).empty
    assert solve(df.iloc[0:0], k=2).empty

__sp_check("Precision@2, Recall@2, Hit@2 и запрос без релевантных", _t1)
__sp_check("Граничные k <= 0 и пустая таблица", _t2)`,
    sampleCases: [
      {
        label: 'Топ-2 при 3 релевантных документах',
        input: 'q1: 4 документа (3 релевантных, в топ-2 оба с label=1); k=2',
        expected: 'precision@2=1.0, recall@2=0.6667, hit@2=1',
      },
      {
        label: 'Запрос без релевантных документов',
        input: 'q2: 1 документ с label=0; k=2',
        expected: 'precision@2=0.0, recall@2=0.0, hit@2=0',
      },
    ],
    solutionCode: `import numpy as np
import pandas as pd

def solve(df: pd.DataFrame, k: int) -> pd.DataFrame:
    cols = ["query_id", "precision_at_k", "recall_at_k", "hit_at_k"]
    if df.empty or k <= 0:
        return pd.DataFrame(columns=cols)
    total_rel = df.groupby("query_id")["label"].sum().rename("total_rel")
    ordered = df.sort_values(
        ["query_id", "score", "doc_id"],
        ascending=[True, False, True],
    )
    topk = ordered.groupby("query_id", sort=False).head(k)
    hits_in_k = topk.groupby("query_id")["label"].sum().rename("hits_in_k")
    res = pd.concat([total_rel, hits_in_k], axis=1).fillna(0.0).reset_index()
    res["precision_at_k"] = (res["hits_in_k"] / float(k)).astype(float)
    res["recall_at_k"] = np.where(
        res["total_rel"] > 0,
        res["hits_in_k"] / res["total_rel"],
        0.0,
    ).astype(float)
    res["hit_at_k"] = (res["hits_in_k"] > 0).astype(int)
    return res[cols].sort_values("query_id").reset_index(drop=True)`,
  },
];
