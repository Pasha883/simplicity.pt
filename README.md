<p align="center">
  <a href="https://simplicity.pt">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/night.png">
      <img src=".github/assets/day.png" width="100%" alt="simplicity.pt — машинное обучение простым языком">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://simplicity.pt/courses"><b>Курсы</b></a> &nbsp;·&nbsp;
  <a href="https://simplicity.pt/competitions"><b>Соревнования</b></a> &nbsp;·&nbsp;
  <a href="https://t.me/simplicity_pt"><b>Telegram</b></a> &nbsp;·&nbsp;
  <a href="#локальный-запуск"><b>Запуск</b></a>
</p>

**[simplicity.pt](https://simplicity.pt)** — бесплатная платформа для изучения машинного обучения на русском языке. В уроках можно двигать прямую регрессии, следить за тем, как меняются кластеры, и сразу проверять свои идеи на Python. Код выполняется в браузере.

В банке **184 задачи по 9 темам** с подсказками и разборами. В тренажёрах NumPy и pandas ещё по 100 упражнений с автопроверкой. Начать можно без регистрации.

<p align="center">
  <a href="https://simplicity.pt/tasks"><img src=".github/assets/tasks.png" width="32%" alt="Банк задач"></a>
  <a href="https://simplicity.pt/tasks/numpy-100"><img src=".github/assets/numpy.png" width="32%" alt="Тренажёр NumPy 100"></a>
  <a href="https://simplicity.pt/tasks/pandas-100"><img src=".github/assets/pandas.png" width="32%" alt="Тренажёр Pandas 100"></a>
</p>

## Задача на минуту

Фильтр поймал 18 писем со спамом и пропустил ещё 2. В папку «Спам» по ошибке попали и 6 обычных писем. Какая доля писем в этой папке оказалась там по делу?

<details>
<summary><b>Показать подсказку</b></summary>

Для расчёта *precision* важны только письма, которые фильтр пометил как спам. Сколько их?

</details>

<details>
<summary><b>Сверить ответ</b></summary>

**75 %**. Из 24 писем в папке спамом оказались 18. Это и есть *precision*. Два пропущенных письма остались во входящих. Они понадобятся при расчёте [полноты фильтра](https://simplicity.pt/tasks?task=mlb-recall).

[Открыть задачу на сайте](https://simplicity.pt/tasks?task=mlb-precision) · [Посмотреть исходник](site/src/lib/tasks/ml-basics.ts)

</details>

## Локальный запуск

Понадобятся **Node.js 24** и **npm**. Откройте терминал в корне репозитория и запустите сервер разработки.

```bash
cd site
npm ci
npm run dev
```

На [главной](http://127.0.0.1:4321/) можно сразу перейти в [банк задач](http://127.0.0.1:4321/tasks) и [тренажёры](http://127.0.0.1:4321/tasks/numpy-100).

### Деморейтинг IAIO

Откройте [таблицу результатов](http://127.0.0.1:4321/iaio-quals) и найдите участника `DEMO-01`. Переключите показ по задачам или дням, отсортируйте столбец и сравните прибавки после апелляций. Все 20 участников, их ID и баллы [вымышлены](site/src/data/iaio-quals/).

> [!NOTE]
> Банк задач и тренажёры входят в репозиторий. Курсы, пользовательские данные и загруженные файлы хранятся отдельно. Каталог курсов при первом запуске пуст. [Как добавить урок](site/README.md#как-добавить-урок).

Чтобы запускать Python локально, один раз выполните `npm run fetch:pyodide` в папке `site/`. Команда скачает Pyodide, NumPy и pandas в `content/pyodide/`.

<details>
<summary><b>Админка, проверки и сборка</b></summary>

Все команды выполняются из `site/`.

| Команда | Что делает |
| --- | --- |
| `npm run set-password` | Создаёт ключ сессий и пароль для [локальной админки](http://127.0.0.1:4321/admin) |
| `npm run check:widgets` | Проверяет виджеты и диаграммы в локальных уроках |
| `npm run check:code` | Проверяет задачи на Python после загрузки Pyodide |
| `npm run build` | Собирает сервер и клиент в `dist/` |
| `npm start` | Запускает сборку с настроенным `SESSION_SECRET` |

</details>

## Как устроен проект

Сайт работает на **Astro 7** и **TypeScript** с серверным рендерингом в Node.js. Уроки написаны в Markdown. Формулы отображает KaTeX, подсветку кода даёт Shiki, а за редактор Python отвечает CodeMirror.

| Раздел | Где смотреть |
| --- | --- |
| Уроки и графики | [Обработка Markdown](site/src/lib/markdown.ts) · [12 виджетов](site/docs/INTERACTIVE_WIDGETS.md) · [Диаграммы](site/src/lib/diagrams.ts) |
| Практика | [Банк задач](site/src/lib/tasks/) · [Тренажёры](site/src/lib/drills/) · [Редактор](site/src/scripts/py-editor.ts) · [Запуск Python](site/public/py-worker.js) |
| Прогресс | [Карта 34 навыков](site/src/lib/micro-skills.ts) · [Уровни](site/src/lib/task-bank.ts) · [Награды](site/docs/cosmetics/README.md) |
| Соревнования | [Разборы](site/src/data/competitions/breakdowns/) · [Рейтинг IAIO](site/src/lib/iaio.ts) |
| Оформление | [8 тем](site/src/lib/themes.ts) · [Иконки](site/docs/icons/README.md) · [Сигма-чан](site/docs/sigma/README.md) |

<p align="center">
  <img src="site/public/ranks/lvl-1.png" width="32" alt="">
  <img src="site/public/ranks/lvl-2.png" width="32" alt="">
  <img src="site/public/ranks/lvl-3.png" width="32" alt="">
  <img src="site/public/ranks/lvl-4.png" width="32" alt="">
  <img src="site/public/ranks/lvl-5.png" width="32" alt="">
  <img src="site/public/ranks/lvl-6.png" width="32" alt="">
  <br>
  <a href="https://simplicity.pt">simplicity.pt</a> · <a href="site/README.md">Руководство разработчика</a>
</p>
