# STATUS TZ — Petanque Stats (v tz11)

Дата: 2026-12-01  
База: `version-current` + доработки по ТЗ `ТЗ_режим_«Тренировка»,_навигация,_история_—_Petanque_Stats.docx` и дополнению `ТЗ_режим_«Тренировка»,_навигация,_история_—_Petanque_Stats_1.docx` (§11–§12).

## Проверка

```powershell
npm install
npm test        # 81 passed (19 files)
npm run build   # vite build OK
npm run dev     # проверка веб-приложения
```

## Закрыто / реализовано

- **SPEC:** `docs/SPEC.md` обновлён как общий SPEC (партия + тренировка), включает эталон UI/ThrowGrid, модели данных, навигацию, §11–§12.
- **§12.3 Этапы партии:** отображение в статистике/истории/ThrowGrid — `Начало/Середина/Завершение` (`0-<7`, `7-<10`, `>=10`), метры в JSON/вводе сохранены. Старые `zone_*`/`by_distance` заменены на `stage_*`/`by_stage`.
- **§11.3 Общие UI:** `components/ui/ThrowLog.jsx`, `ThrowStrip.jsx`, `PlayerInput.jsx`, `SectionLabel.jsx`, `ChoiceButton.jsx`. `LogScreen` переведён на `ThrowLog`. `StatCell.pctVal` опционален.
- **§11.2 Лексика/i18n:** тренировка использует `train_*` ключи (Спортсмен/Тренировка/Текущие броски/Последовательность/Дистанция и т.д.), ru/fr/en. Добавлены stage/import/delete training keys.
- **§11.4 Дистанция:** кнопки 6–10, toggle-off, сохраняется между бросками, пишется в `action.distance`.
- **§12.2 Binary stats:** 2x2 — Попал, Коэффициент меткости, Серия попаданий, Серия промахов; без «Не попал». Показ в live-статистике, истории, share. `utils/trainingStats.js`.
- **§11.5 Библиотека упражнений (база):** `EXERCISES_KEY`, load/save exercises, backup v2 включает `exercises`; UI выбора/сохранения/обновления/сохранения как нового/удаления с подтверждением; `exerciseId` в TrainingRecord.
- **§11.6 История тренировок:** раскрытие карточки, описание, ThrowStrip по спортсменам и итого, confirm удаления, export, import.
- **§11.7 Язык:** LangSwitcher только на `modePick`.
- **§11.8/частично:** контролируемые phase/tab в TrainingScreen, back из live через nav BACK, reset через ConfirmPanel, нижняя панель на live/stats.
- **§11.9/частично:** нормализация training history (`normalizeTrainingRecord`), производные не пишутся в новые записи; backup v2 с trainingHistory/exercises; импорт v1 без этих полей не затирает; `addRecordToHistory` меняет id только при коллизии.

## Осталось / проверить вручную

- **Ручной чек-лист §9/§11.12:** Android back, 3 языка, полный регресс партии до 13, тренировка (создать/броски/дистанция/сброс/завершить/история/раскрыть/удалить/export/import/share), backup round-trip v1/v2, продолжение партии/тренировки с modePick.
- **§11.10 тесты не все:** добавить запрещённые слова в training history карточке/всех состояниях, проверку отсутствия хардкод-кириллицы в `.jsx` вне словаря, сценарии библиотеки упражнений, nav/app интеграционные кейсы back+continue.
- **LogScreen:** переведён на `ThrowLog`, но нужна визуальная сверка до/после на реальном устройстве/экране.
- **TrainingScreen:** большая компонента; при дальнейшем развитии желательно разделить на setup/live/stats подкомпоненты без изменения поведения.

## Ограничения соблюдены

- Формат Match и `kind:"match"` не менялись.
- Новые зависимости — только тестовые и `@capacitor/app` (уже был).
- Новые тексты добавлены в ru/fr/en.