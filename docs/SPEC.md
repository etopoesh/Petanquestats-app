# SPEC — Petanque Stats

Версия кода: `version-training-nav` / рабочая копия (01.12.2026).  
Стек: React 19 + Vite 8 + Tailwind 4 + Capacitor 9 (`@capacitor/app`, `@capacitor/core`, `@capacitor/filesystem`, `@capacitor/share`).  
Тесты: Vitest + jsdom + React Testing Library.

Этот документ — источник истины для продукта и реализации. При расхождении: код чинится под SPEC, либо SPEC меняется отдельным коммитом с обоснованием.

## 1. Обзор и словарь

- **Партия (match)** — игра в петанк по формату `triplet | doublet | tete`. Фиксируются гейм/энд, счёт, броски (`point`/`tir`), дистанция в метрах.
- **Гейм / энд (end/geim)** — отрезок партии. Счёт фиксируется после гейма; партия обычно до 13.
- **Тренировка (training)** — отдельный режим упражнений. Не является партией, не использует формат Match.
- **Действие (action)** — один записанный результат броска/попытки в тренировке.
- **Спортсмен (athlete)** — участник тренировки. Термины партии («игрок», «команда», «тир/пойнт/карро», «кошонет») в UI тренировки не используются.
- **Шкала (scale)** — система оценки тренировки: `binary` («Попал / не попал») или `five` («Шкала 0–5», значения 0..5).
- **Эталон UI** — экраны партии (`screens/LogScreen.jsx`, `screens/SetupScreen.jsx`) и их компоненты. Внешний вид/логику партии не менять без явной причины; новые экраны тренировки должны быть визуально согласованы с партией.

## 2. Структура проекта (ключевые файлы)

| Область | Файлы |
|---|---|
| Точка входа | `App.jsx`, `main.jsx`, `index.html` |
| Константы/палитра | `constants.js` |
| Навигация | `utils/nav.js` |
| Матч-логика | `utils/match.js`, `utils/stats.js` |
| Тренировка-логика | `utils/trainingStats.js` *(целевое, §11.9)*, `services/storage.js`, `services/backup.js`, `services/share.js` |
| i18n | `i18n/dictionary.js`, `i18n/LangContext.jsx` |
| Экраны партии | `screens/SetupScreen.jsx`, `screens/LogScreen.jsx` |
| Экран тренировки | `screens/TrainingScreen.jsx` |
| Общие компоненты | `components/*`, `components/ui/*` |
| Тесты | `tests/unit/*`, `tests/ui/*`, `tests/setup.js` |

## 3. Визуальный эталон и дизайн-токены

### 3.1 Палитра (`constants.js`)

| Токен | Значение | Назначение |
|---|---:|---|
| `INK` | `#262421` | основной текст |
| `PAPER` | `#E9E4D8` | фон приложения |
| `PINE` | `#2F5233` | primary action, active tab, выбранная кнопка |
| `PINE_DARK` | `#1F3A24` | выделение игрока/выбора |
| `BRONZE` | `#B07A3E` | kicker/accent |
| `GOOD` | `#3C7A4B` | успех/попал |
| `BAD` | `#A23B32` | неуспех/промах/удаление |
| `YELLOW` | `#C8860D` | предупреждение/шкала |
| `CARD` | `#F1EEE5` | фон карточек/строк/сеток |
| `BORDER` | `#c9c2b0` | обычная рамка |

Шкала 0–5 (`SCALE_COLORS`): `0:#A23B32 (BAD), 1:#B4592F, 2:#B07A3E (BRONZE), 3:#C8860D (YELLOW), 4:#7F8F3E, 5:#3C7A4B (GOOD)`. Текст на цветных кнопках/квадратах шкалы — белый.

### 3.2 Базовые паттерны партии (не ломать)

- **Фон/контейнер**: `backgroundColor: PAPER, minHeight: 100vh, color: INK`; контент обычно `max-w-md mx-auto px-4/px-5 pt-5/pt-8`.
- **Kicker**: `text-[11px] tracking-[0.2em] uppercase`, цвет `BRONZE`.
- **Заголовок экрана**: `text-2xl font-black`, `letterSpacing: -0.02em`.
- **Подпись блока/SectionLabel**: `text-xs font-semibold uppercase tracking-wide mb-1.5 opacity-70`.
- **Поле ввода (LabeledInput)**: `w-full mt-1 px-2 py-2 rounded-md border-2 bg-white text-sm`, `borderColor: BORDER`.
- **Поле игрока/спортсмена (PlayerInput, эталон SetupScreen)**: `w-full px-3 py-2 rounded-md border-2 bg-white text-sm`, `borderColor: BORDER`, placeholder `player_placeholder`/`train_athlete_placeholder`. Без `font-bold`, без `text-center`.
- **Choice/selection button**: выбранная — `PINE` фон, белый текст, рамка `PINE`; невыбранная — белый фон, `INK` текст, рамка `BORDER`; класс обычно `py-2.5 rounded-md font-bold text-sm border-2`.
- **Primary action**: `w-full py-3 rounded-md font-bold text-white text-sm border-2`, `backgroundColor: PINE, borderColor: PINE`; disabled — `#c9c2b0`.
- **Confirm panel**: рамка `PINE`, фон `#dfe6df`, кнопки «Да…» (`PINE`, белый текст) и «Отмена» (рамка `BORDER`).
- **Back button**: слева сверху, `ChevronLeft size=14`, `text-xs font-semibold opacity-70`, текст `t("back")`.
- **Нижняя панель**: `fixed bottom-0 left-0 right-0 border-t-2 bg-white`, `max-w-md mx-auto grid grid-cols-3`, активный цвет `PINE`, неактивный `#8a8375`.

### 3.3 Графическая последовательность бросков (эталон партии)

`components/ThrowGrid.jsx` — канонический визуал для партии:
- Контейнер: `rounded-lg p-2`, `backgroundColor: CARD`.
- Колонка = бросок в хронологическом порядке. Заголовок колонки — номер гейма/счёт/дистанция или этап (см. §8.3). Подзаголовок — `text-[9px] font-bold`, цвет `BRONZE`/`opacity-60`.
- Клетка: `w-4 h-4 rounded-sm text-[9px] font-bold`.
- Пойнт и тир — отдельные строки; пустая ячейка помечена буквой своей строки (`letter_point`/`letter_tir`).
- Цвета результата: `point success = GOOD`, `point fail = BAD`, `tir hit/carreau = GOOD`, `tir miss = BAD`, `tirAuBut success = YELLOW`, `tirAuBut fail = BAD`.
- Если гейм закончен раньше, чем разыграны все шары, достраиваются пунктирные клетки на несыгранные шары (`border border-dashed`, `borderColor: BORDER`).
- Для тренировки используется `ThrowStrip` (§6.4), визуально родственный ThrowGrid: квадраты, без текстовых «попал/не попал».

## 4. Навигация

Навигация — единый стек экранов, reducer в `utils/nav.js` (чистая функция, тестируется без React).

### 4.1 Экраны

| Экран | Назначение |
|---|---|
| `modePick` | Выбор режима, продолжение активной партии/тренировки, LangSwitcher |
| `matchSetup` | Настройка новой партии |
| `matchLive` | Активная партия; табы `log/stats/history` |
| `trainSetup` | Настройка тренировки |
| `trainLive` | Активная тренировка; табы `train/stats/history` |
| `history(kind)` | Экран истории; `kind = matches | trainings` |

Внутри `matchLive` и `trainLive` нижние вкладки — состояние активного режима, не отдельные push-экраны.

### 4.2 Правила

- `BackButton` есть на каждом экране/вкладке, кроме `modePick`. Один компонент, одно место.
- `BACK` из вложенной вкладки live-экрана возвращает на primary tab (`log`/`train`), не выходит из режима.
- `BACK` из primary tab `matchLive/trainLive` ведёт в `modePick`, состояние сохраняется.
- `BACK` из `history(kind)` возвращает туда, откуда история открыта, и не уводит в чужой режим.
- `BACK` из `matchSetup/trainSetup` ведёт в `modePick`.
- На `modePick` аппаратная Android-кнопка назад запрашивает выход из приложения (`@capacitor/app`, `exitRequested`).
- `BACK` ничего не стирает. Сброс/завершение — отдельные действия с подтверждением.
- Нижняя панель тренировки видна на всех экранах `trainLive`, включая подтверждение завершения.

### 4.3 Целевые доработки навигации (§11.8)

- `BACK` из `trainLive` (вкладка «Тренировка») ведёт в `modePick`, не в `trainSetup/describe`; тренировка сохраняется и предлагается «Продолжить тренировку».
- `phase` и `tab` тренировки — один источник состояния в nav/App; локальные `useState` в `TrainingScreen` убрать.
- `BACK` со вкладок «Статистика»/«История» тренировки возвращает на вкладку «Тренировка».
- Сброс тренировки — через `ConfirmPanel`.

## 5. Модель данных: партия (Match) — не менять формат

### 5.1 Match / current match

Текущая партия хранится в `localStorage` под `CUR_KEY = petanque_current_v2` как:

```js
{ match, geimState, throws, gameScores }
```

`match` (draft после старта): `format`, `date`, `event`, `team1Name`, `team2Name`, `team1Players[]`, `team2Players[]`.  
`geimState`: `{ geim, team1Score, team2Score, distance }`.  
`gameScores[]`: `{ geim, team1Score, team2Score }`.  
`throws[]` (match throw): `{ id, geim, distance, team, player, type, result, firstPoint, tirAuBut, ...extra }`.

`type`: `point | tir`.  
`result`: для point — `success | fail`; для tir — `hit | miss | carreau`; для tirAuBut используются `success/fail` (см. `utils/stats.js`).

### 5.2 Match history / backup

История партий: `HIST_KEY = petanque_history_v2`, массив MatchRecord.  
MatchRecord = `{ id, ...match, throws, gameScores, finalTeam1Score, finalTeam2Score, finishedAt }`.

Полный бэкап: `backupVersion: 2, kind: "full", exportedAt, current, history, trainingHistory, exercises?`.  
Импорт v1 без `trainingHistory/exercises` не стирает локальные данные этих разделов.  
Файл партии: `kind:"match", match`.  
`readMatchFile` отклоняет `kind:"training"` кодом `import_error_is_training`.

Совместимость: `kind:"match"`, формат MatchRecord и поля `throws/gameScores/team*/format/date/event` не менять. Windows-редактор бэкапов читает только history/match; неизвестные поля верхнего уровня backup он должен пробрасывать (внешняя задача).

## 6. Модель данных: тренировка (Training)

### 6.1 TrainingRecord (schema v2)

```js
{
  schemaVersion: 2,
  kind: "training",
  id,
  date,                 // YYYY-MM-DD
  startedAt, finishedAt, durationSec,
  title,                // название упражнения (обязательно)
  description,          // описание (опционально)
  exerciseId?,          // целевое: ссылка на библиотеку упражнений, может быть null
  scale,                // "binary" | "five"
  players: [{ id, name }],
  actions: [{
    id, playerId, player, // player хранится копией для отображения; статистика по playerId
    value,                // binary: 1/0; five: 0..5
    distance,             // строка "6".."10" или "" (целевое §11.4)
    ts
  }]
}
```

Производные величины (`success`, `finalSuccesses/finalFails`, `totalScore`, проценты, средние, серии, ratio) не хранятся — считаются в `utils/trainingStats.js` (целевое §11.9; текущее состояние может содержать legacy поля, их надо игнорировать/удалять при нормализации).

### 6.2 Текущая тренировка

`TRAIN_CUR_KEY = petanque_training_current_v1`. Сохраняет активное состояние (debounce ~150ms): минимум `title/description`, `scale`, `players`, `actions`, `startedAt`, `distance/selDistance`, `selPlayerId/currentIdx`, `phase/tab/running` по итоговой модели навигации. Таймер считается от `startedAt`, не сбрасывается при уходе с экрана. `durationSec` фиксируется при завершении.

### 6.3 Миграция / нормализация

`loadTrainingHistory()` должен возвращать нормализованные записи v2 (чистая идемпотентная миграция). Старые записи без `schemaVersion`:
- `title = description || event || ""`, `description` сохранять как есть где возможно;
- `players` из `team1Players`/старых players; id генерируются;
- `actions`: `value = score ?? (success ? 1 : 0)`, `distance = ""`, `playerId` сопоставляется;
- `scale = five`, если у любого действия есть score/value в шкале five, иначе `binary`;
- убрать legacy Match-поля/производные, не потерять игроков и броски.

Миграцию применять при загрузке и можно сохранять нормализованный результат. `TRAIN_HIST_KEY` (`petanque_training_history_v2`) не менять.

### 6.4 Библиотека упражнений (целевое §11.5)

`Exercise`: `{ id, name, description, scale, createdAt, updatedAt, scheme? }`.  
Хранилище `petanque_exercises_v1`. Backup v2 добавляет `exercises: []`; импорт без `exercises` не стирает локальные упражнения.  
`TrainingRecord.exerciseId` может быть `null`; `title/description` в записи — копия, правка/удаление упражнения историю не меняет.  
`scheme` зарезервировано для будущих схем (§12.4), не блокирует модель.

## 7. Экраны партии (эталон)

### 7.1 SetupScreen

Структура: back, kicker `setup_kicker`, h1 `setup_title`, блок формата, дата/событие, две команды, игроки по команде, `start_match`, ссылка на историю.  
Формат: `FORMATS = { triplet:3/3/2, doublet:2/2/3, tete:1/1/3 }`. `balls` — бросков на игрока за гейм.  
Игроки — массив строк, одно поле на игрока, пробелы разрешены; пустые имена при старте заменяются на `Игрок N`.

### 7.2 LogScreen

Сверху: Back, kicker, заголовок `Команда vs Команда`, LangSwitcher compact, reset.  
Карточка гейма: 3 колонки `geim/score/distance`, поле дистанции с `unit_m`, подсказка `distance_hint`.  
Кнопки: `Конец гейма` (PINE), `Конец партии` (BORDER).  
Выбор команды — 2 кнопки, выбранная цветом команды (`PINE`/`BRONZE`).  
Выбор игрока — кнопки на всю ширину; недоступные (все шары сыграны) серые.  
Тип броска: `point/tir`.  
Результат: point — success/fail; tir — miss/hit/carreau; отдельный toggle `tirAuBut`.  
Текущие броски: ThrowLog-паттерн; undo last (RotateCcw), delete row (X), reverse chronological, max-h, `no_throws`.

### 7.3 StatsPanel / StatsBlock / PlayerCard / ThrowGrid

- PlayerCard: кликабельный заголовок со шевроном, 2 колонки StatCell (`tir`, `carreau`, `point`, `1st point`), при наличии tirAuBut — пятая ячейка.
- Раскрытие показывает ThrowGrid.
- StatsBlock: team header + total StatCells + per-player cards + distance/stage block (`By distance` / `По этапам партии` после §12.3).
- ThrowGrid — см. §3.3 и §8.3.

### 7.4 HistoryPanel (партии)

Свёрнутая карточка: дата, формат, событие, счёт, команды, иконки share/file/delete/chevron.  
Развёрнутая: StatsPanel + total throws. Удаление через ConfirmPanel. Export одной партии — `exportMatchRecord`. Import — `readMatchFile/addRecordToHistory`.

## 8. Статистика и формулы

### 8.1 Партия (`utils/stats.js`, не менять семантику)

- `pct(n,d) = d ? Math.round(n/d*100)+'%' : '—'`.
- `tir` в % тира: только `type==="tir" && !tirAuBut`. `tirAuBut` — отдельная категория.
- `carreau`: tir, не tirAuBut, `result==="carreau"`.
- `point`: `type==="point"`.
- `firstPoint`: броски с `firstPoint===true`.
- `startScoreFor(gameScores, teamTag, geim)` возвращает счёт до гейма.
- `sumStats` суммирует по полям.

### 8.2 Этапы партии по счёту (§12.3)

Метры в данных не меняются: `throws[].distance`, Match JSON, backup совместимы. Ввод дистанции и список бросков на экране записи партии остаются с метрами.

Этап определяется по счёту на **начало гэйма** (`startScoreFor(geim, gameScores)`, `max(team1,team2)`):

| Этап | Условие | Ключ |
|---|---|---|
| Начало | `max < 7` (ни одна команда не набрала 7) | `start` |
| Середина | `7 <= max < 10` (одна набрала 7, никто не набрал 10) | `middle` |
| Завершение | `max >= 10` (одна команда набрала 10+) | `finish` |

`STAGES`/`stageForScore`/`stageForGeim` в `constants.js` и `utils/stats.js`. `calcDistanceZones(throws, teamTag, gameScores)` группирует броски по этапу гэйма. `DIST_ZONES` сохранён как alias `STAGES` для совместимости.
ThrowGrid в партии показывает название этапа в заголовке гейма (короткая форма при нехватке места: `stage_*_short`). StatsBlock: «По этапам партии» (`by_stage`).

### 8.3 Тренировка (`utils/trainingStats.js`, целевое)

Все производные считаются из `actions`, группировка по `playerId`.

**Binary (`scale==="binary"`)**:
- `hit = value===1/success===true`; `miss = total-hit`.
- `hitRatePct = pct(hit,total)`.
- `ratio = miss===0 ? (hit>0 ? Infinity : null) : hit/miss`. Формат: один знак после запятой, RU/FR запятая, EN точка; `∞` при Infinity; `—` при null/нет бросков.
- `streakHit/streakMiss` — максимальная серия подряд в хронологическом порядке. Для «Итого» — по общей хронологии всех действий.
- Карточка 2x2: Попал, Коэффициент меткости, Серия попаданий, Серия промахов. Ячейки «Не попал» нет.

**Five (`scale==="five"`)**:
- `sum = Σvalue`, max = `total*5`.
- `avg = total ? sum/total : null`, формат 1 знак, локаль RU/FR запятая.
- `distribution[0..5]` — счётчики.
- Процент успеха не показывать. Коэффициент/серии для five не показывать.

**Общее**: при нуле бросков — `—`/пустые значения, без деления на ноль.

## 9. Экраны тренировки (целевое состояние по §3, §11, §12)

### 9.1 Настройка (`trainSetup`)

- BackButton, kicker `train_kicker` («Новая тренировка»), h1.
- Блок упражнения: название (обязательно, `LabeledInput`) и описание (textarea, необязательно). Без названия `start_exercise` disabled.
- Библиотека упражнений (§11.5): сохранённые строки-кнопки, выбор подставляет name/description/scale; кнопки «Сохранить/Обновить/Сохранить как новое/Удалить»; ConfirmPanel при замене/удалении. Пустая библиотека — только поля.
- Спортсмены: `PlayerInput × N`, начально 1, `+ Добавить спортсмена`, удалить крестиком, минимум один. Имя — одно поле, пробелы разрешены, placeholder `train_athlete_placeholder`. Запасное имя при сохранении/отображении — `Спортсмен {n}` / локализованный эквивалент.
- Система оценки: два `ChoiceButton` — `scale_binary` и `scale_five`.
- Кнопка `start_exercise` (PINE) и ссылка `train_history_count_btn`.

### 9.2 Live (`trainLive`, вкладка «Тренировка»)

- Верх: BackButton слева; справа сброс (ConfirmPanel) и только нужные элементы. LangSwitcher здесь нет (§11.7).
- Карточка: 2 колонки `Время / Броски`; ниже блок `train_distance` с 5 кнопками `6 7 8 9 10` (`grid-cols-5 gap-2`, toggle-off, значение сохраняется между бросками, по умолчанию не выбрано). В `action.distance` строка `"6".."10"` или `""`.
- Кнопка `end_train` (PINE, full width) открывает ConfirmPanel.
- Спортсмен: список кнопок на всю ширину, active `PINE_DARK + #dfe6df`. Один спортсмен — выбран автоматически. Запись без выбранного спортсмена невозможна.
- Результат: binary — 2 кнопки `train_hit(GOOD)/train_miss(BAD)`; five — 6 кнопок 0–5, цвет `SCALE_COLORS[n]`.
- `ThrowLog` (§11.3): заголовок `train_throws_current`, Undo `RotateCcw`, строка CARD с цветным текстом результата, дистанция `[8 м]`, крестик `X` (не корзина). Всегда раскрыт.

### 9.3 Live stats

- Нет «Неуспех». Binary: 2x2 StatCell (§12.2). Five: сумма, среднее, распределение.
- Карточка спортсмена кликабельна (шеврон, как PlayerCard), по умолчанию свёрнута; раскрывает `ThrowStrip` под заголовком `train_sequence`.
- «Итого» раскрывается так же; серии/итоговая хронология — по всем действиям.
- Среднее форматируется по локали; `StatCell.pctVal` опционален (без лишнего `—`).

### 9.4 Завершение

`end_train` открывает `ConfirmPanel`: «Закончить тренировку и сохранить в историю?» / «Да, закончить» / «Отмена». Отмена не теряет данные. Да — нормализованный TrainingRecord в `trainHistory`, очистка current training, переход в `history(trainings)`; назад оттуда — `modePick`.

### 9.5 История тренировок

Отдельный список `trainHistory`, отдельные обработчики delete/export/import/share.  
`TrainingHistoryCard`: свёрнуто — дата, длительность, число спортсменов, название, итог; справа share/file/delete/chevron. Развёрнуто — описание, по спортсменам итог + stat-карточки. Для `binary` показывается `TrainingBinaryViz`: карточки (%, макс. серии), горизонтальная лента бросков по дистанциям, график попаданий, скользящий график попаданий (окно 6 бросков, статично), гистограммы серий (только длины с count>0). Для `five` — `ThrowStrip`. Затем «Итого». Удаление через ConfirmPanel.  
Share: `buildTrainingShareText` — название, дата, длительность, scale, total, по спортсменам итоги; для binary включать ratio/streaks (§12.2).

## 10. Общие компоненты (целевой набор)

| Компонент | Статус | Назначение |
|---|---|---|
| `ui/BackButton` | есть | единая кнопка назад |
| `ui/ConfirmPanel` | есть | подтверждение действий |
| `ui/SectionLabel` | целевое | подпись блока |
| `ui/ChoiceButton` | целевое | выбор опции PINE/BORDER |
| `ui/PlayerInput` | целевое | единое поле имени игрока/спортсмена |
| `ui/ThrowLog` | целевое | список текущих бросков, общий для партии и тренировки |
| `ui/ThrowStrip` | целевое | графическая последовательность квадратов, горизонтальный скролл |
| `TrainingBinaryViz` | есть | визуал бинарной тренировки в истории (лента, графики, гистограммы серий) |
| `ThrowGrid` | есть | графическая сетка партии, не менять визуал без причины |
| `StatCell` | есть | метрика; `pctVal` сделать опциональным (§12.2) |

При рефакторинге LogScreen/SetupScreen на общие компоненты внешний вид партии должен быть сверяем до/после.

## 11. История, backup, share

- Два отдельных списка: партии (`HIST_KEY`) и тренировки (`TRAIN_HIST_KEY`).
- Backup v2: `history + trainingHistory + exercises + testHistory + current`.
- Импорт полного бэкапа: v1 без trainingHistory/exercises не затирает соответствующие локальные данные.
- Импорт одной записи: `readAnyBackupFile` определяет full/match/training по kind; `addRecordToHistory` меняет id только при коллизии.
- Export training: `kind:"training"`, имя `petanque-training-<date>-<id>.json`.
- Share match: существующий `buildShareText` не ломать. Share training: полный текст по §13.3.
- Блок «Резервная копия» — только на modePick: сохранить, загрузить одним файлом, статус с числами и датой (`petanque_last_backup_at`). В историях общих кнопок нет.

## 12. i18n правила

- Все новые тексты сразу в `ru`, `fr`, `en`; наборы ключей должны совпадать.
- Нет дублей ключей в объекте языка. Тест: парсинг/проверка на дубли.
- Ключи тренировки — префикс `train_*`; шкалы — `scale_*`; история — `hist_*`; этапы партии — `stage_*`.
- Запрещено в UI тренировки: RU `парти/матч/гейм/команд/кошонет/игрок/карро`; FR `partie/match/mène/équipe/cochonnet/joueur`; EN `match/end/team/jack/player` (в соответствующем контексте тренировки; тесты по §11.2). «Тир» и «Пойнт» теперь названия типов упражнений.
- В `.jsx` вне `i18n/dictionary.js` не должно быть хардкод-кириллицы пользовательских строк (комментарии можно отдельно оговорить; цель — строки UI).
- LangSwitcher (целевое §11.7): единственный экземпляр на `modePick`, над карточкой выбора. `localStorage` ключ прежний (`petanque_lang`).

## 12.1 Дополнение 3 (ТЗ §13)

- Шкала 0–5: 0 — неуспех, 1–5 — успех. `successOf(action, scale)` — единственный источник истины для процента, коэффициента меткости (`успехи ÷ нули`, `∞`, `—`) и серий. В статистике 2 колонки: успешные, коэффициент, серии, сумма `s/(n×5)`, среднее `x,x`. «Распределения» нет.
- «Итого» — только при ≥2 спортсменах, без полосы последовательности. «Попал»/«Успешных» — первая ячейка. В раскрытой карточке: имя → ячейки → полоса; сводка остаётся одной строкой в свёрнутой шапке.
- Share тренировки: без `%` и коэффициента, без описания упражнения; строка спортсмена `попал a из b` (binary) или `сумма s из m · среднее x,x · успешных a из b` (five) плюс серии. «Итого» только при ≥2.
- Библиотека упражнений: аккордеон с счётчиком, поиск, фильтры «Все · Тир · Пойнт · Тактика», недавно использованные сверху. Тип (`tir/point/tactic`) обязателен для сохранения в библиотеку, необязателен для разовой тренировки; копируется в TrainingRecord и показывается в шапке истории.
- Подписи «Дистанция» и «Описание»; поля названия/описания/спортсменов в одном стиле. Количество спортсменов склоняется через `Intl.PluralRules` (`_one/_few/_many/_other`).
- Резервная копия — один блок внизу modePick; импорт full v1/v2 заменяет данные после подтверждения, одиночные match/training добавляются в свои истории.

## 13. Тесты и приёмка

### 13.1 Инфраструктура

Vitest/jsdom/RTL уже настроены. `tests/setup.js` чистит localStorage, мокает Capacitor, fake timers по необходимости. UI-тексты в тестах брать через `translate("ru", key)` где возможно.

### 13.2 Обязательные проверки

```powershell
npm test
npm run build
```

### 13.3 Критические регрессии/кейсы

- `confirmEndGeim` не вызывает отсутствующий setter; при 13 появляется вопрос завершения партии.
- Нет дублей i18n; ru/fr/en key sets совпадают.
- Текущая тренировка сохраняется/восстанавливается, не теряется при переходах.
- `BACK`/Android back следуют §4; на modePick — выход.
- Match формат/backup kind:"match" не сломан.
- Training history нормализуется из старых записей; производные не хранятся.
- Backup v2 содержит trainingHistory/exercises; импорт v1 их не стирает; collision id только при коллизии.
- Training UI: нет терминов партии, ThrowLog/ThrowStrip единый стиль, дистанция 6–10, библиотека упражнений, раскрытие истории, подтверждения удаления/сброса.
- Match stats/history: этапы начало/середина/завершение в отображении, метры в JSON сохранены.
- Training binary stats: нет «Не попал», есть hit/ratio/streak hit/streak miss.
- Training five stats: 0 — неуспех; успешные, коэффициент, серии, сумма, среднее; нет «Распределения».
- История/статистика: «Попал» первой, «Итого» только при ≥2 и без полосы; share без `%`/коэффициента.
- Упражнения: аккордеон, поиск, фильтры, обязательный тип; импорт/экспорт копий на modePick.

### 13.4 Ручной чек-лист

Android back, три языка, регрессия партии (полный сценарий до 13), тренировка (создать/броски/дистанция/сброс/завершить/история/раскрыть/удалить/export/import/share), backup round-trip v1/v2, продолжение партии/тренировки с modePick.

## 14. Статус реализации (синхронизировать при изменениях)

Актуальный срез — `STATUS_TZ.md` и git history. На момент обновления SPEC:

- Выполнено: §11–§13, включая шкалу 0–5, коэффициент/серии/сумму/среднее, «Итого» только при ≥2, share без процентов, библиотеку упражнений с типами и аккордеоном, склонение спортсменов, LangSwitcher и единый блок копии на modePick. Ручной чек-лист §13.10 пройден в браузере (modePick, тренировка, статистика, история, подтверждения).
- Долги/дельта: поддерживать зелёными `npm test`/`npm run build`; внешняя синхронизация (веб-версия) — по §13.8.

При закрытии пунктов обновлять этот раздел или `STATUS_TZ.md` в том же PR/коммите.