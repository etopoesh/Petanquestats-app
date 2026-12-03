# Petanque Stats — Android / GitHub

Самостоятельная папка для разработки, Android-сборки и пуша в GitHub.

## Требования
- Node.js 18+ (рекомендуется актуальный LTS)
- npm
- Для Android: Android Studio / Android SDK + JDK (согласно требованиям Capacitor)

## Установка
```bash
npm install
```

## Веб-разработка
```bash
npm run dev
```

## Сборка web
```bash
npm run build
```

## Тесты
```bash
npm test
```

## Android (Capacitor)
После `npm run build` синхронизируйте проект Capacitor:
```bash
npx cap sync android
npx cap open android
```

## Git
В папке уже есть `.git`. Перед пушем проверьте `git status`, remote и ветку.
