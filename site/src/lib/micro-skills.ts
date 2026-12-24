import {
  DIFFICULTY_WEIGHT,
  TASK_BANK,
  type DifficultyBreakdown,
  type SkillTier,
} from './task-bank';
import type { BankTask, TaskDifficulty } from './task-bank-types';
import type { UserProgressData } from './user-auth';

export type SkillClusterId =
  | 'ml-core'
  | 'data-prep'
  | 'linear-models'
  | 'math-opt'
  | 'prob-stats'
  | 'dl-olymp';

export interface SkillClusterMeta {
  id: SkillClusterId;
  col: number;
  title: string;
  shortTitle: string;
}

export const SKILL_CLUSTERS: SkillClusterMeta[] = [
  { id: 'ml-core', col: 0, title: 'Основы ML и метрики', shortTitle: 'Основы ML' },
  { id: 'data-prep', col: 1, title: 'Признаки и очистка', shortTitle: 'Признаки' },
  { id: 'linear-models', col: 2, title: 'Линейные модели и потери', shortTitle: 'Линейные' },
  { id: 'math-opt', col: 3, title: 'Векторы, матрицы и спуск', shortTitle: 'Матбаза' },
  { id: 'prob-stats', col: 4, title: 'Вероятность и информация', shortTitle: 'Тервер' },
  { id: 'dl-olymp', col: 5, title: 'Деревья, DL и олимпиады', shortTitle: 'DL и олимп.' },
];

export const SKILL_CLUSTER_MAP: Record<SkillClusterId, SkillClusterMeta> = Object.fromEntries(
  SKILL_CLUSTERS.map((c) => [c.id, c]),
) as Record<SkillClusterId, SkillClusterMeta>;

export type MicroSkillId =
  // Col 0: ml-core (5)
  | 'ml-paradigms'
  | 'ml-splits'
  | 'ml-fit-reg'
  | 'cls-confusion'
  | 'cls-ranking'
  // Col 1: data-prep (7)
  | 'data-encoding'
  | 'data-scaling'
  | 'data-leakage'
  | 'data-fe'
  | 'data-robust'
  | 'py-numpy'
  | 'py-pandas'
  // Col 2: linear-models (5)
  | 'lin-pred'
  | 'lin-reg-loss'
  | 'lin-r2-fit'
  | 'lin-reg-pen'
  | 'lin-logreg'
  // Col 3: math-opt (6)
  | 'la-tensors'
  | 'la-dot-norm'
  | 'la-matrix-ops'
  | 'calc-derivs'
  | 'calc-chain-grad'
  | 'grad-descent'
  // Col 4: prob-stats (5)
  | 'prob-events'
  | 'prob-comb'
  | 'cond-bayes'
  | 'stat-moments'
  | 'info-entropy'
  // Col 5: dl-olymp (6)
  | 'trees-ensemble'
  | 'nn-blocks'
  | 'dl-cnn-attn'
  | 'alg-complexity'
  | 'alg-search-dp'
  | 'alg-logic-inv';

export interface MicroSkillDef {
  id: MicroSkillId;
  cluster: SkillClusterId;
  col: number;
  row: number;
  title: string;
  shortTitle: string;
  description: string;
  prereqs: MicroSkillId[];
}

export const MICRO_SKILLS: MicroSkillDef[] = [
  // Col 0 — Основы ML и метрики
  {
    id: 'ml-paradigms',
    cluster: 'ml-core',
    col: 0,
    row: 0,
    title: 'Типы задач, X, y и базовый прогноз',
    shortTitle: 'Типы задач ML',
    description: 'Отличать регрессию от классификации, собирать матрицу X и вектор целей y.',
    prereqs: [],
  },
  {
    id: 'ml-splits',
    cluster: 'ml-core',
    col: 0,
    row: 1,
    title: 'Train / Val / Test и кросс-валидация',
    shortTitle: 'Train / Val / Test',
    description: 'Честно делить выборку, гонять K-Fold и проверять модель на невиданных примерах.',
    prereqs: ['ml-paradigms'],
  },
  {
    id: 'ml-fit-reg',
    cluster: 'ml-core',
    col: 0,
    row: 2,
    title: 'Недообучение и переобучение',
    shortTitle: 'Переобучение',
    description: 'Ловить момент, когда модель зазубрила шум, и подкручивать её сложность.',
    prereqs: ['ml-splits'],
  },
  {
    id: 'cls-confusion',
    cluster: 'ml-core',
    col: 0,
    row: 3,
    title: 'Матрица ошибок, Precision и Recall',
    shortTitle: 'Precision и Recall',
    description: 'Разбирать TP, FP, FN, TN, специфичность и цену каждой ошибки.',
    prereqs: ['ml-paradigms'],
  },
  {
    id: 'cls-ranking',
    cluster: 'ml-core',
    col: 0,
    row: 4,
    title: 'F-мера, ROC-AUC и дисбаланс классов',
    shortTitle: 'F1 и ROC-AUC',
    description: 'Оценивать ранжирование, выбирать F-beta под цену ошибки и не верить голой accuracy.',
    prereqs: ['cls-confusion', 'ml-splits'],
  },

  // Col 1 — Признаки и очистка
  {
    id: 'data-encoding',
    cluster: 'data-prep',
    col: 1,
    row: 0,
    title: 'Кодирование категориальных признаков',
    shortTitle: 'OHE и категории',
    description: 'Переводить категории в числа через One-Hot, избегать фиктивных порядков и лишних столбцов.',
    prereqs: ['ml-paradigms'],
  },
  {
    id: 'data-scaling',
    cluster: 'data-prep',
    col: 1,
    row: 1,
    title: 'Масштабирование: Z-score, Min-Max и робастность',
    shortTitle: 'Скейлинг фич',
    description: 'Приводить признаки к одному масштабу для KNN и линейных моделей, не ломаясь о выбросы.',
    prereqs: ['ml-paradigms'],
  },
  {
    id: 'data-leakage',
    cluster: 'data-prep',
    col: 1,
    row: 2,
    title: 'Утечки данных, время и дрейф',
    shortTitle: 'Утечка данных',
    description: 'Не пускать тестовую статистику и будущее время в обучение скейлеров и энкодеров.',
    prereqs: ['ml-splits', 'data-scaling'],
  },
  {
    id: 'data-fe',
    cluster: 'data-prep',
    col: 1,
    row: 3,
    title: 'Генерация признаков и нелинейные фичи',
    shortTitle: 'Генерация фич',
    description: 'Кодировать циклический час, брать логарифмы от перекоса и строить полиномы.',
    prereqs: ['data-encoding', 'data-scaling'],
  },
  {
    id: 'data-robust',
    cluster: 'data-prep',
    col: 1,
    row: 4,
    title: 'Пропуски, выбросы и константные столбцы',
    shortTitle: 'Чистка данных',
    description: 'Считать IQR, добавлять флаг пропуска и выкидывать мусорные нулевые признаки.',
    prereqs: ['ml-fit-reg', 'data-scaling'],
  },
  {
    id: 'py-numpy',
    cluster: 'data-prep',
    col: 1,
    row: 5,
    title: 'Python и NumPy: векторы, маски и оси',
    shortTitle: 'Python и NumPy',
    description: 'Писать чистые циклы и векторизованные выражения, булевы маски и broadcasting.',
    prereqs: ['ml-paradigms'],
  },
  {
    id: 'py-pandas',
    cluster: 'data-prep',
    col: 1,
    row: 6,
    title: 'Pandas: таблицы, groupby и merge',
    shortTitle: 'Pandas и таблицы',
    description: 'Фильтровать DataFrame, агрегировать метрики в groupby и соединять таблицы без потерь.',
    prereqs: ['py-numpy', 'data-robust'],
  },

  // Col 2 — Линейные модели и потери
  {
    id: 'lin-pred',
    cluster: 'linear-models',
    col: 2,
    row: 0,
    title: 'Линейный прогноз w·x + b и веса',
    shortTitle: 'Формула w·x + b',
    description: 'Считать прогноз по весам и сдвигу, понимать смысл знака и границ линейной модели.',
    prereqs: ['ml-paradigms', 'data-scaling'],
  },
  {
    id: 'lin-reg-loss',
    cluster: 'linear-models',
    col: 2,
    row: 1,
    title: 'Ошибки регрессии: MAE, MSE, RMSE и Huber',
    shortTitle: 'Функции потерь',
    description: 'Считать SSE, MAE и RMSE руками, сравнивать их реакцию на редкие крупные промахи.',
    prereqs: ['lin-pred', 'ml-fit-reg'],
  },
  {
    id: 'lin-r2-fit',
    cluster: 'linear-models',
    col: 2,
    row: 2,
    title: 'Коэффициент детерминации R²',
    shortTitle: 'Метрика R²',
    description: 'Сравнивать модель с константным прогнозом по среднему и читать долю объяснённой дисперсии.',
    prereqs: ['lin-reg-loss'],
  },
  {
    id: 'lin-reg-pen',
    cluster: 'linear-models',
    col: 2,
    row: 3,
    title: 'Регуляризация L1 / L2 и коллинеарность',
    shortTitle: 'L1 / L2 штраф',
    description: 'Сжимать веса штрафом Ridge и обнулять лишние признаки через Lasso при корреляциях.',
    prereqs: ['lin-reg-loss', 'ml-fit-reg'],
  },
  {
    id: 'lin-logreg',
    cluster: 'linear-models',
    col: 2,
    row: 4,
    title: 'Сигмоида, логиты, шансы и LogLoss',
    shortTitle: 'Логрег и LogLoss',
    description: 'Переводить логит z в вероятность, двигать порог решения и считать кросс-энтропию.',
    prereqs: ['lin-pred', 'cls-ranking'],
  },

  // Col 3 — Векторы, матрицы и градиентный спуск
  {
    id: 'la-tensors',
    cluster: 'math-opt',
    col: 3,
    row: 0,
    title: 'Формы матриц, тензоров и умножение X·W',
    shortTitle: 'Формы и X·W',
    description: 'Проверять размерности при перемножении таблиц, транспонировании и батчах.',
    prereqs: ['data-encoding'],
  },
  {
    id: 'la-dot-norm',
    cluster: 'math-opt',
    col: 3,
    row: 1,
    title: 'Скалярное произведение, нормы и косинус',
    shortTitle: 'Нормы и косинус',
    description: 'Вычислять длину вектора в L1/L2, расстояние между точками, нормировку и ортогональность.',
    prereqs: ['la-tensors', 'lin-pred'],
  },
  {
    id: 'la-matrix-ops',
    cluster: 'math-opt',
    col: 3,
    row: 2,
    title: 'Ранг, след, определитель и собственные числа',
    shortTitle: 'Ранг, след, det',
    description: 'Находить ранг при линейной зависимости, след, det 2×2 и свойства единичной матрицы.',
    prereqs: ['la-tensors', 'la-dot-norm'],
  },
  {
    id: 'calc-derivs',
    cluster: 'math-opt',
    col: 3,
    row: 3,
    title: 'Пределы и производные функций',
    shortTitle: 'Производные',
    description: 'Искать пределы, производные полиномов и экспоненты, проверять минимумы через f′ и f″.',
    prereqs: ['lin-reg-loss'],
  },
  {
    id: 'calc-chain-grad',
    cluster: 'math-opt',
    col: 3,
    row: 4,
    title: 'Цепное правило, частные производные и градиент',
    shortTitle: 'Градиент и цепь',
    description: 'Раскладывать сложные функции, собирать вектор градиента и считать его длину.',
    prereqs: ['calc-derivs', 'la-dot-norm'],
  },
  {
    id: 'grad-descent',
    cluster: 'math-opt',
    col: 3,
    row: 5,
    title: 'Градиентный спуск, learning rate и momentum',
    shortTitle: 'Град. спуск и шаг',
    description: 'Обновлять веса по антиградиенту, ловить расходимость шага, седловые точки и импульс.',
    prereqs: ['calc-chain-grad', 'lin-reg-pen'],
  },

  // Col 4 — Вероятность и статистика
  {
    id: 'prob-events',
    cluster: 'prob-stats',
    col: 4,
    row: 0,
    title: 'События, дополнение и независимость',
    shortTitle: 'События и P(A)',
    description: 'Считать вероятности через дополнение «хотя бы один» и отличать зависимые исходы.',
    prereqs: ['ml-splits'],
  },
  {
    id: 'prob-comb',
    cluster: 'prob-stats',
    col: 4,
    row: 1,
    title: 'Перестановки, сочетания и подсчёт исходов',
    shortTitle: 'Комбинаторика',
    description: 'Считать биномиальные коэффициенты C(n, k), анаграммы и число пар без перебора.',
    prereqs: ['prob-events'],
  },
  {
    id: 'cond-bayes',
    cluster: 'prob-stats',
    col: 4,
    row: 2,
    title: 'Условная вероятность и формула Байеса',
    shortTitle: 'Условная и Байес',
    description: 'Обновлять веру после результата теста и понимать логику наивного байесовского классификатора.',
    prereqs: ['prob-events', 'cls-confusion'],
  },
  {
    id: 'stat-moments',
    cluster: 'prob-stats',
    col: 4,
    row: 3,
    title: 'Матожидание, дисперсия и сдвиг выборок',
    shortTitle: 'E[X] и Var(X)',
    description: 'Вычислять E[X] и Var(X), знать, как сдвиг и масштаб меняют среднее и разброс.',
    prereqs: ['prob-events', 'lin-reg-loss'],
  },
  {
    id: 'info-entropy',
    cluster: 'prob-stats',
    col: 4,
    row: 4,
    title: 'Энтропия Шеннона и примесь Gini',
    shortTitle: 'Энтропия и Gini',
    description: 'Измерять неопределённость распределения и чистоту листа при разбиении дерева.',
    prereqs: ['cond-bayes', 'lin-logreg'],
  },

  // Col 5 — Деревья, DL и олимпиады
  {
    id: 'trees-ensemble',
    cluster: 'dl-olymp',
    col: 5,
    row: 0,
    title: 'Решающие деревья, Random Forest и GBDT',
    shortTitle: 'Деревья и бустинг',
    description: 'Считать глубину и листья, отличать бэггинг от бустинга и знать нечувствительность к скейлу.',
    prereqs: ['info-entropy', 'ml-fit-reg'],
  },
  {
    id: 'nn-blocks',
    cluster: 'dl-olymp',
    col: 5,
    row: 1,
    title: 'Нейросети: MLP, ReLU, Softmax и Dropout',
    shortTitle: 'MLP и активации',
    description: 'Считать параметры линейных слоёв, понимать роль активаций, skip-связей и мёртвых ReLU.',
    prereqs: ['grad-descent', 'lin-logreg'],
  },
  {
    id: 'dl-cnn-attn',
    cluster: 'dl-olymp',
    col: 5,
    row: 2,
    title: 'Свёртки, пулинг и Scaled Attention',
    shortTitle: 'CNN и Attention',
    description: 'Вычислять размер карты признаков после Conv/Pool, число весов ядра и матрицу внимания.',
    prereqs: ['nn-blocks', 'la-tensors'],
  },
  {
    id: 'alg-complexity',
    cluster: 'dl-olymp',
    col: 5,
    row: 3,
    title: 'Сложность O(n), два указателя и префиксные суммы',
    shortTitle: 'O(n) и префиксы',
    description: 'Оценивать асимптотику, двигать скользящее окно и отвечать на запросы по отрезкам за O(1).',
    prereqs: ['la-tensors'],
  },
  {
    id: 'alg-search-dp',
    cluster: 'dl-olymp',
    col: 5,
    row: 4,
    title: 'Бинпоиск, динамика и обход графов',
    shortTitle: 'Бинпоиск, ДП, BFS',
    description: 'Считать переходы ДП на сетке, логарифмическое число шагов и выбирать между BFS и DFS.',
    prereqs: ['alg-complexity', 'prob-comb'],
  },
  {
    id: 'alg-logic-inv',
    cluster: 'dl-olymp',
    col: 5,
    row: 5,
    title: 'Логика, чётность, Дирихле и жадные алгоритмы',
    shortTitle: 'Инварианты и логика',
    description: 'Находить инвариант чётности, применять XOR, принцип Дирихле и ловить сбои жадности.',
    prereqs: ['prob-comb', 'cond-bayes'],
  },
];

export const MICRO_SKILL_MAP: Record<MicroSkillId, MicroSkillDef> = Object.fromEntries(
  MICRO_SKILLS.map((s) => [s.id, s]),
) as Record<MicroSkillId, MicroSkillDef>;

/**
 * Явная привязка каждой из 160 задач к 2–4 атомарным микронавыкам.
 */
export const TASK_MICRO_SKILLS: Record<string, MicroSkillId[]> = {
  // ml-basics (20)
  'mlb-yhat': ['ml-paradigms', 'lin-pred'],
  'mlb-overfit': ['ml-fit-reg', 'ml-splits'],
  'mlb-types': ['ml-paradigms', 'lin-logreg'],
  'mlb-test-acc': ['ml-splits', 'cls-confusion'],
  'mlb-precision': ['cls-confusion', 'cls-ranking'],
  'mlb-recall': ['cls-confusion', 'cls-ranking'],
  'mlb-f1': ['cls-ranking', 'cls-confusion'],
  'mlb-acc-trap': ['cls-confusion', 'data-robust', 'cls-ranking'],
  'mlb-roc-auc': ['cls-ranking', 'prob-events', 'lin-logreg'],
  'mlb-kfold': ['ml-splits', 'data-leakage', 'ml-fit-reg'],
  'mlb-au-train-val-test': ['ml-splits', 'ml-fit-reg'],
  'mlb-au-baseline-mae': ['lin-reg-loss', 'lin-r2-fit', 'stat-moments', 'ml-paradigms'],
  'mlb-au-pr-tradeoff': ['cls-confusion', 'cls-ranking', 'lin-logreg'],
  'mlb-au-confusion-fn': ['cls-confusion', 'cond-bayes'],
  'mlb-au-specificity': ['cls-confusion', 'prob-events'],
  'mlb-au-fbeta': ['cls-ranking', 'cls-confusion'],
  'mlb-au-underfit': ['ml-fit-reg', 'data-fe'],
  'mlb-au-roc-perfect': ['cls-ranking', 'alg-complexity'],
  'mlb-au-macro-f1': ['cls-ranking', 'data-robust'],
  'mlb-au-drift': ['data-leakage', 'ml-splits', 'stat-moments'],

  // features-tasks (20)
  'ft-cat': ['data-encoding', 'ml-paradigms'],
  'ft-task-type': ['ml-paradigms', 'data-encoding'],
  'ft-onehot': ['data-encoding', 'la-tensors'],
  'ft-leakage': ['data-leakage', 'ml-splits'],
  'ft-zscore': ['data-scaling', 'stat-moments'],
  'ft-minmax': ['data-scaling', 'data-robust'],
  'ft-median-outlier': ['data-scaling', 'stat-moments', 'data-robust'],
  'ft-scaler-leak': ['data-leakage', 'data-scaling', 'ml-splits'],
  'ft-knn-scale': ['data-scaling', 'la-dot-norm'],
  'ft-ordinal-trap': ['data-encoding', 'lin-pred', 'data-fe'],
  'ft-au-cyclic-hour': ['data-fe', 'la-dot-norm'],
  'ft-au-ohe-drop': ['data-encoding', 'la-matrix-ops', 'lin-pred'],
  'ft-au-iqr': ['data-scaling', 'data-robust', 'stat-moments'],
  'ft-au-log-skew': ['data-fe', 'data-scaling', 'stat-moments'],
  'ft-au-missing-flag': ['data-robust', 'data-fe'],
  'ft-au-time-split': ['data-leakage', 'ml-splits'],
  'ft-au-target-enc': ['data-encoding', 'data-leakage', 'ml-splits'],
  'ft-au-const-col': ['data-robust', 'la-matrix-ops'],
  'ft-au-poly-deg2': ['data-fe', 'ml-fit-reg', 'lin-pred'],
  'ft-au-corr-sign': ['stat-moments', 'data-fe', 'la-dot-norm'],

  // linreg (20)
  'lr-predict': ['lin-pred', 'la-dot-norm'],
  'lr-bias': ['lin-pred', 'ml-paradigms'],
  'lr-sse': ['lin-reg-loss', 'lin-pred'],
  'lr-linear-limit': ['lin-pred', 'ml-fit-reg', 'data-fe'],
  'lr-mae': ['lin-reg-loss', 'la-dot-norm'],
  'lr-rmse': ['lin-reg-loss', 'stat-moments'],
  'lr-r2': ['lin-r2-fit', 'lin-reg-loss', 'stat-moments'],
  'lr-l1-l2': ['lin-reg-pen', 'la-dot-norm', 'ml-fit-reg'],
  'lr-sigmoid': ['lin-logreg', 'prob-events'],
  'lr-logloss': ['lin-logreg', 'info-entropy', 'prob-events'],
  'lr-au-slope-sign': ['lin-pred', 'calc-derivs'],
  'lr-au-zero-residual': ['lin-reg-loss', 'lin-r2-fit'],
  'lr-au-mae-vs-mse': ['lin-reg-loss', 'data-scaling', 'stat-moments'],
  'lr-au-r2-zero': ['lin-r2-fit', 'stat-moments'],
  'lr-au-logit-sign': ['lin-logreg', 'lin-pred'],
  'lr-au-threshold': ['lin-logreg', 'cls-confusion', 'cls-ranking'],
  'lr-au-l2-penalty': ['lin-reg-pen', 'la-dot-norm', 'grad-descent'],
  'lr-au-collinear': ['la-matrix-ops', 'lin-reg-pen', 'data-robust'],
  'lr-au-odds': ['lin-logreg', 'prob-events', 'cond-bayes'],
  'lr-au-huber': ['lin-reg-loss', 'calc-derivs', 'data-robust'],

  // linalg (20)
  'la-shape': ['la-tensors', 'ml-paradigms'],
  'la-dot': ['la-dot-norm', 'lin-pred'],
  'la-matmul-shape': ['la-tensors', 'nn-blocks'],
  'la-apartment': ['lin-pred', 'la-dot-norm', 'la-tensors'],
  'la-l2-norm': ['la-dot-norm', 'lin-reg-pen'],
  'la-l1-norm': ['la-dot-norm', 'lin-reg-pen'],
  'la-cosine': ['la-dot-norm', 'dl-cnn-attn'],
  'la-ortho': ['la-dot-norm', 'la-matrix-ops'],
  'la-det2': ['la-matrix-ops', 'la-tensors'],
  'la-transpose-prod': ['la-tensors', 'la-matrix-ops', 'dl-cnn-attn'],
  'la-au-zero-dot': ['la-dot-norm', 'la-matrix-ops'],
  'la-au-scale-vec': ['la-dot-norm', 'data-scaling'],
  'la-au-trace': ['la-matrix-ops', 'la-tensors'],
  'la-au-identity': ['la-matrix-ops', 'la-tensors'],
  'la-au-unit-vec': ['la-dot-norm', 'data-scaling'],
  'la-au-batch-matmul': ['la-tensors', 'dl-cnn-attn', 'nn-blocks'],
  'la-au-diag-eig': ['la-matrix-ops', 'la-dot-norm'],
  'la-au-rank-dup': ['la-matrix-ops', 'data-robust'],
  'la-au-euclid-dist': ['la-dot-norm', 'data-scaling'],
  'la-au-non-commute': ['la-tensors', 'la-matrix-ops'],

  // calculus (20)
  'calc-limit': ['calc-derivs', 'alg-complexity'],
  'calc-zero-deriv': ['calc-derivs', 'grad-descent'],
  'calc-poly': ['calc-derivs', 'calc-chain-grad'],
  'calc-chain': ['calc-chain-grad', 'calc-derivs', 'nn-blocks'],
  'calc-limit-inf': ['calc-derivs', 'alg-complexity'],
  'calc-product': ['calc-derivs', 'calc-chain-grad'],
  'calc-partial': ['calc-chain-grad', 'la-dot-norm'],
  'calc-gd-step': ['grad-descent', 'calc-chain-grad'],
  'calc-quad-min': ['calc-derivs', 'grad-descent', 'lin-reg-loss'],
  'calc-lr-diverge': ['grad-descent', 'calc-derivs'],
  'calc-au-const-deriv': ['calc-derivs', 'lin-pred'],
  'calc-au-line-slope': ['calc-derivs', 'lin-pred'],
  'calc-au-second-deriv': ['calc-derivs', 'grad-descent'],
  'calc-au-exp-deriv': ['calc-derivs', 'lin-logreg'],
  'calc-au-grad-norm': ['calc-chain-grad', 'la-dot-norm', 'grad-descent'],
  'calc-au-antigrad': ['grad-descent', 'calc-chain-grad'],
  'calc-au-sigmoid-deriv': ['calc-chain-grad', 'lin-logreg', 'nn-blocks'],
  'calc-au-saddle': ['calc-derivs', 'grad-descent', 'nn-blocks'],
  'calc-au-momentum': ['grad-descent', 'nn-blocks'],
  'calc-au-local-min': ['grad-descent', 'calc-derivs', 'ml-fit-reg'],

  // prob-stats (20)
  'ps-dice-both': ['prob-events', 'prob-comb'],
  'ps-comb-olymp': ['prob-comb', 'alg-logic-inv'],
  'ps-choose': ['prob-comb', 'prob-events'],
  'ps-cond-prob': ['cond-bayes', 'prob-events'],
  'ps-bayes-test': ['cond-bayes', 'cls-confusion'],
  'ps-expectation': ['stat-moments', 'prob-events'],
  'ps-variance': ['stat-moments', 'data-scaling'],
  'ps-indep-fail': ['prob-events', 'cond-bayes'],
  'ps-naive-bayes': ['cond-bayes', 'lin-logreg', 'cls-confusion'],
  'ps-entropy': ['info-entropy', 'prob-events'],
  'ps-au-complement': ['prob-events', 'alg-logic-inv'],
  'ps-au-two-coins': ['prob-events', 'prob-comb'],
  'ps-au-at-least-one': ['prob-events', 'prob-comb'],
  'ps-au-anagrams': ['prob-comb', 'alg-logic-inv'],
  'ps-au-mean-shift': ['stat-moments', 'data-scaling'],
  'ps-au-std-shift': ['stat-moments', 'data-scaling'],
  'ps-au-bernoulli-var': ['stat-moments', 'prob-events', 'lin-logreg'],
  'ps-au-law-large': ['stat-moments', 'ml-splits'],
  'ps-au-pure-entropy': ['info-entropy', 'trees-ensemble'],
  'ps-au-birthday-pair': ['prob-comb', 'prob-events', 'cond-bayes'],

  // trees-dl (20)
  'td-gini': ['info-entropy', 'trees-ensemble'],
  'td-tree-leaves': ['trees-ensemble', 'prob-comb'],
  'td-rf-vs-gbdt': ['trees-ensemble', 'ml-fit-reg'],
  'td-relu': ['nn-blocks', 'calc-derivs'],
  'td-softmax-sum': ['nn-blocks', 'lin-logreg', 'prob-events'],
  'td-linear-params': ['nn-blocks', 'la-tensors'],
  'td-conv-out': ['dl-cnn-attn', 'la-tensors'],
  'td-conv-params': ['dl-cnn-attn', 'nn-blocks', 'la-tensors'],
  'td-pool-out': ['dl-cnn-attn', 'la-tensors'],
  'td-attn-scale': ['dl-cnn-attn', 'la-dot-norm', 'stat-moments'],
  'td-au-pure-gini': ['info-entropy', 'trees-ensemble'],
  'td-au-tree-depth-overfit': ['trees-ensemble', 'ml-fit-reg'],
  'td-au-tree-scale': ['trees-ensemble', 'data-scaling'],
  'td-au-dropout': ['nn-blocks', 'ml-fit-reg', 'prob-events'],
  'td-au-relu-dead': ['nn-blocks', 'grad-descent', 'calc-derivs'],
  'td-au-mlp-no-act': ['nn-blocks', 'la-tensors', 'lin-pred'],
  'td-au-conv-same': ['dl-cnn-attn', 'la-tensors'],
  'td-au-attn-matrix': ['dl-cnn-attn', 'la-tensors', 'alg-complexity'],
  'td-au-batch-size': ['nn-blocks', 'grad-descent', 'ml-splits'],
  'td-au-residual': ['nn-blocks', 'dl-cnn-attn', 'grad-descent'],

  // olymp (20)
  'ol-two-ptr': ['alg-complexity', 'alg-search-dp'],
  'ol-complexity': ['alg-complexity', 'alg-logic-inv'],
  'ol-knights': ['alg-logic-inv', 'prob-events'],
  'ol-window': ['alg-complexity', 'alg-search-dp'],
  'ol-sum-error': ['alg-logic-inv', 'alg-complexity'],
  'ol-prefix-sum': ['alg-complexity', 'alg-search-dp'],
  'ol-binsearch-steps': ['alg-search-dp', 'alg-complexity', 'prob-comb'],
  'ol-dp-stairs': ['alg-search-dp', 'prob-comb'],
  'ol-grid-paths': ['alg-search-dp', 'prob-comb'],
  'ol-pigeonhole': ['alg-logic-inv', 'prob-comb'],
  'ol-au-xor-single': ['alg-logic-inv', 'alg-complexity'],
  'ol-au-missing-num': ['alg-complexity', 'alg-logic-inv'],
  'ol-au-greedy-coins': ['alg-logic-inv', 'alg-search-dp'],
  'ol-au-greedy-trap': ['alg-logic-inv', 'alg-search-dp'],
  'ol-au-tree-edges': ['alg-search-dp', 'trees-ensemble', 'alg-logic-inv'],
  'ol-au-handshakes': ['prob-comb', 'alg-logic-inv'],
  'ol-au-bfs-vs-dfs': ['alg-search-dp', 'alg-complexity'],
  'ol-au-parity-inv': ['alg-logic-inv', 'prob-events'],
  'ol-au-two-sum-sort': ['alg-complexity', 'alg-search-dp'],
  'ol-au-merge-cost': ['alg-complexity', 'alg-search-dp'],

  // python-da (24)
  'pda-01': ['py-numpy'],
  'pda-02': ['py-numpy', 'alg-complexity'],
  'pda-03': ['py-numpy', 'alg-complexity'],
  'pda-04': ['py-numpy', 'data-scaling'],
  'pda-05': ['py-numpy'],
  'pda-06': ['py-numpy', 'data-encoding', 'la-tensors'],
  'pda-07': ['py-numpy', 'la-tensors'],
  'pda-08': ['py-numpy', 'la-dot-norm'],
  'pda-09': ['py-numpy', 'nn-blocks'],
  'pda-10': ['py-pandas'],
  'pda-11': ['py-pandas', 'data-fe'],
  'pda-12': ['py-pandas'],
  'pda-13': ['data-robust', 'py-pandas'],
  'pda-14': ['py-pandas', 'data-robust'],
  'pda-15': ['data-robust', 'data-scaling'],
  'pda-16': ['py-pandas'],
  'pda-17': ['py-pandas'],
  'pda-18': ['py-pandas'],
  'pda-19': ['data-fe', 'py-pandas'],
  'pda-20': ['data-fe', 'data-leakage'],
  'pda-21': ['data-leakage', 'data-encoding'],
  'pda-22': ['lin-reg-loss', 'lin-r2-fit', 'py-numpy'],
  'pda-23': ['cls-confusion', 'cls-ranking', 'py-numpy'],
  'pda-24': ['data-leakage', 'data-scaling', 'data-robust', 'py-pandas'],
};

export function getTaskMicroSkills(taskId: string): MicroSkillId[] {
  return TASK_MICRO_SKILLS[taskId] || [];
}

export interface MicroSkillStat extends MicroSkillDef {
  unlocks: MicroSkillId[];
  taskIds: string[];
  solved: number;
  total: number;
  pct: number;
  weightedPoints: number;
  weightedMax: number;
  weightedPct: number;
  byDiff: DifficultyBreakdown;
  skillTier: SkillTier;
  recommendedDiff: TaskDifficulty;
}

function tierFromWeightedPct(solved: number, weightedPct: number): SkillTier {
  if (solved === 0) return 'empty';
  if (weightedPct < 30) return 'start';
  if (weightedPct < 65) return 'mid';
  if (weightedPct < 90) return 'strong';
  return 'master';
}

export function computeMicroSkillStats(progress?: UserProgressData | null): MicroSkillStat[] {
  const tasksProg = progress?.tasks || {};

  const unlocksById = new Map<MicroSkillId, MicroSkillId[]>();
  const tasksBySkill = new Map<MicroSkillId, BankTask[]>();
  for (const s of MICRO_SKILLS) {
    unlocksById.set(s.id, []);
    tasksBySkill.set(s.id, []);
  }
  for (const s of MICRO_SKILLS) {
    for (const p of s.prereqs) {
      unlocksById.get(p)?.push(s.id);
    }
  }
  for (const task of TASK_BANK) {
    for (const sid of getTaskMicroSkills(task.id)) {
      tasksBySkill.get(sid)?.push(task);
    }
  }

  return MICRO_SKILLS.map((skill) => {
    const tasks = tasksBySkill.get(skill.id) || [];
    const byDiff: DifficultyBreakdown = {
      base: { solved: 0, total: 0 },
      mid: { solved: 0, total: 0 },
      olymp: { solved: 0, total: 0 },
    };

    let solved = 0;
    let weightedPoints = 0;
    let weightedMax = 0;

    for (const task of tasks) {
      const w = DIFFICULTY_WEIGHT[task.difficulty];
      weightedMax += w;
      byDiff[task.difficulty].total += 1;
      if (tasksProg[task.id]?.solved) {
        solved += 1;
        weightedPoints += w;
        byDiff[task.difficulty].solved += 1;
      }
    }

    const total = tasks.length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    const weightedPct = weightedMax > 0 ? Math.round((weightedPoints / weightedMax) * 100) : 0;
    const skillTier = tierFromWeightedPct(solved, weightedPct);

    const diffOrder: TaskDifficulty[] = ['base', 'mid', 'olymp'];
    const recommendedDiff =
      diffOrder.find((d) => byDiff[d].solved < byDiff[d].total) || 'olymp';

    return {
      ...skill,
      unlocks: unlocksById.get(skill.id) || [],
      taskIds: tasks.map((t) => t.id),
      solved,
      total,
      pct,
      weightedPoints,
      weightedMax,
      weightedPct,
      byDiff,
      skillTier,
      recommendedDiff,
    };
  });
}
