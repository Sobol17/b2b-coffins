# Локальный запуск и проверки

Открывай это руководство при настройке окружения или запуске проверок.
Правила работы находятся в [AGENTS.md](../AGENTS.md), тестовая политика в
[§10 ядра](../tech.md#10-стратегия-тестов), поставка в [deploy.md](deploy.md).

## Локальный запуск

Нужны Node.js 22 или новее и pnpm 10.11.0 (`package.json`).
Установи зависимости `pnpm install --frozen-lockfile`. Для e2e один раз выполни
`pnpm exec playwright install chromium`; на Linux могут потребоваться системные
зависимости: `pnpm exec playwright install --with-deps chromium`.

Скрипты CLI читают экспортированное окружение через `config.ts`, сами `.env`
не загружают. Для локальной работы с фейковыми драйверами в отдельном терминале:

```bash
export NODE_ENV=development
export ORIGIN=http://localhost:5173
export DATABASE_PATH=./data/app.db
export FILES_DIR=./data/files
export SESSION_SECRET=local-development-secret-at-least-32-chars
export MAIL_DRIVER=fake
export PUSH_DRIVER=fake
pnpm db:migrate
pnpm seed
pnpm dev --port 5173 --strictPort
```

Этот секрет подходит только для локальных фикстур. Для стенда используй его
настройки по `docs/deploy.md`. Существующую `.env` не перезаписывай.
Перед сидом или CLI проверяй целевые `DATABASE_PATH` и `FILES_DIR`.
Демо-данные добавляет отдельная `pnpm seed:demo`; гейт её не вызывает.

## Проверки

- `pnpm test` быстро проверяет расчёты и ключевые операции с данными. Браузер не нужен.
- `pnpm verify` запускай локально перед мёрджем по [§11.1](../tech.md#111-ci). Команда уже включает `pnpm test`, проверку типов, сборку и основные браузерные сценарии.
- Для изменённого раздела добавь точечную проверку, например `pnpm test:unit tests/unit/profile.spec.ts` или `pnpm test:e2e tests/e2e/crm-shop.e2e.ts`.
- Полные наборы доступны отдельно через `pnpm test:unit` и `pnpm test:e2e`. Формат и ESLint проверяет `pnpm lint`.

Состав команд задан в [package.json](../package.json). GitHub Actions для тестов не используется.

Vitest изолирует SQLite по файлам тестов. Playwright создаёт временную папку для базы и вложений, запускает миграции, обычный сид и собранный сервер с тестовыми драйверами. Вручную задавать секрет или создавать базу не нужно. Порт 4173 должен быть свободен. Не запускай сборку и Playwright одновременно, оба используют `build/`.

При изменении схемы дополнительно проверь миграции на копии дев-базы (§13.5), сохраняя исходник.
