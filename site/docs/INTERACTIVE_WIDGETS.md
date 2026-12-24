# Интерактивные виджеты в уроках `simplicity.pt`

На `simplicity.pt` вместо статичных GIF-анимаций прямо в `.md`-файлах уроков используются нативные интерактивные песочницы и квизы. Они работают на десктопе, мобильных устройствах (сенсорное перетаскивание, 44px кнопки, светлая и тёмная темы) и в живом превью админки (`/admin/edit`).

## Синтаксис в Markdown

Вставь в любом месте урока fenced code block с языком `interactive`, `widget` или `sandbox`:

````markdown
```interactive
type: linreg-1d
title: Попробуй провести прямую сам!
queryX: 253
```
````

Поддерживаются как YAML-подобный формат (`ключ: значение`, списки `- ...`), так и чистый JSON `{ ... }`.

### Общие параметры любого блока

- `title` — заголовок в шапке окна (если не указан, берётся заголовок по умолчанию из `WIDGET_SPECS`).
- `badge` — текст плашки справа в шапке (по умолчанию `интерактив`, для `quiz` — `практика`; можно задать свой, например `badge: домашка`, `badge: тест`, `badge: песочница`).
- `open` — `true` или `false`. По умолчанию все виджеты рендерятся **свёрнутыми** (`open: false`), чтобы не перегружать чтение урока, и лениво инициализируются при клике. Задай `open: true`, если блок нужно показать развёрнутым сразу.

После правки уроков обязательно проверь все блоки командой:

```bash
npm run check:widgets
```

---

## Доступные виджеты (`WIDGET_SPECS` в `src/lib/widgets.ts`)

| `type` | Назначение | Ключевые параметры |
| --- | --- | --- |
| `linreg-1d` | Прямая $y = kx + b$, остатки, прогноз, МНК | `points`, `queryX`, `xLabel`, `yLabel`, `k`, `b` |
| `vector-2d` | Векторы на плоскости ($a+b$, $\alpha a+\beta b$, $a\cdot b$) | `mode` (`combo`/`add`/`dot`), `a`, `b`, `alpha`, `beta` |
| `matmul` | Умножение матриц и модель цен на квартиры | `mode` (`moscow`/`basic`), `a`, `b` |
| `limit-explorer` | Пределы, дырка $0/0$ и разрыв $1/x$ | `preset` (`hole`/`inv`/`sinc`/`homework`), `expr`, `x0`, `limitVal` |
| `rl-grid` | Принц, драконы и клад (Q-Learning + reward hacking) | `dragons`, `stepPenalty` |
| `kmeans` | Пошаговый K-Means и диаграмма Вороного | `k` (2..6), `preset` (`blobs`/`stretched`/`corners`) |
| `curse-dim` | Проклятие размерности ($d = 1..50$) | `d` |
| `overfit` | Обучение vs переобучение («дорогая зубрёжка») | `degree` (1..9), `noise` |
| `function-plot` | Произвольный график формулы + секущая/касательная | `expr`, `expr2`, `xRange`, `yRange`, `params`, `secant` |
| `two-pointers` | Алгоритм двух указателей (уникальная подстрока) | `text` |
| `quiz` | Квиз или числовая домашка с подсказками и сохранением | `id`, `questions` (`prompt`, `options`/`correct` или `answer`) |

---

## Готовые шаблоны для вставки

### 1. Универсальный график функции (`function-plot`)
Поддерживает `+ - * / ^`, `pi`, `e`, `sin, cos, tan, abs, sqrt, exp, log, ln, max, min, floor, ceil`. Без `eval`.

````markdown
```interactive
type: function-plot
title: Секущая превращается в касательную
expr: x^2
xRange: [-3, 4]
yRange: [-1, 10]
secant: { "x0Param": "x0", "hParam": "h" }
params:
  - { "name": "x0", "label": "Точка x₀", "min": -2, "max": 2.5, "step": 0.1, "value": 1 }
  - { "name": "h", "label": "Шаг Δx", "min": -1.5, "max": 2, "step": 0.05, "value": 1.2 }
```
````

### 2. Мини-квиз / домашка (`quiz`)
У каждого `quiz` внутри одного урока должен быть уникальный `id`.

````markdown
```interactive
type: quiz
id: my-check
title: Проверь себя
questions:
  - prompt: Предсказание веса животного в кг — это задача…
    options:
      - Регрессии
      - Классификации
    correct: 0
    explanation: Вес — непрерывное число, поэтому это регрессия.
  - prompt: Чему равен предел (x² - 4) / (x - 2) при x → 2?
    kind: numeric
    answer: 4
    tolerance: 0.001
    hint: Разложи числитель по разности квадратов.
    explanation: (x - 2)(x + 2) / (x - 2) = x + 2 → 4.
```
````

---

## Нативные статичные SVG-графики и схемы (```` ```diagram ````)

Для точных статичных графиков и схем без картинок/GIF и без клиентского JS используйте блок ```` ```diagram ```` (или ```` ```figure ````) — рендерится сервером Astro в адаптивный тематический SVG (`src/lib/diagrams.ts`):

- `type: plot` — точный математический график кривых (`curves`, `tangents`, `points`, `xRange`, `yRange`, `caption`).
- `type: product-area` — геометрическая схема прироста площади для правила произведения (`fLabel`, `gLabel`, `dfLabel`, `dgLabel`, `caption`).
- `type: chain-flow` — схема прямого и обратного прохода (`nodes`, `forward`, `backward`, `result`, `caption`).

Проверка `npm run check:widgets` автоматически валидирует и все блоки ```` ```diagram ````.

---

## Как добавить новый тип виджета (для разработчика/агента)
1. Добавить новый `WidgetType` и описание в `WIDGET_SPECS` в `src/lib/widgets.ts` (и при необходимости валидацию в `validateWidgetConfig`).
2. Создать рендерер в `src/scripts/widgets/<name>.ts`, используя `shared.ts` (`createCanvas`, `sliderRow`, `btn`, `metricCard`, обязательную мобильную адаптацию и `PointerEvent` для тача).
3. Зарегистрировать рендерер в `MOUNTERS` в `src/scripts/widgets/index.ts`.
4. Прогнать `npm run check:widgets` и `ASTRO_TELEMETRY_DISABLED=1 npm run build`, а также проверить мобильную ширину `390px` в браузере.
