# Локальный Telegram-бот

Бот принимает Telegram webhook через Hono и отвечает на `/start`, `/convert`, `/weather`, `/joke` и `/dog`. Валюты берутся из Frankfurter, погода и поиск города — из Open-Meteo, шутки — из JokeAPI, фотографии собак — из Dog CEO API. Данные пользователя не сохраняются.

## Настройка

1. Скопируй `.env.example` в `.env`, затем укажи `TELEGRAM_BOT_TOKEN` и случайное значение `TELEGRAM_WEBHOOK_SECRET`. Файл `.env` исключён из Git.
2. Установи `cloudflared` и зависимости проекта: `npm install`.

Telegram присылает `TELEGRAM_WEBHOOK_SECRET` в заголовке каждого webhook-запроса.

## Запуск

1. В первом терминале запусти туннель:

```sh
npm run tunnel
```

2. Для локальной разработки оставь `NODE_ENV=development`. В этом режиме приложение использует захардкоженный Cloudflare Tunnel URL из `developmentPublicUrl` в `src/config.mjs` и игнорирует `PUBLIC_URL` из `.env`. URL в коде должен совпадать с активным адресом туннеля; если hostname изменился, обнови `developmentPublicUrl`. Quick Tunnel может выдавать новый hostname при перезапуске. Для остальных значений `NODE_ENV` приложение берёт адрес из `PUBLIC_URL`.
3. Во втором терминале запусти локальный сервер:

```sh
npm start
```

Команда `npm start` загружает переменные из локального `.env`. В development `PUBLIC_URL` из `.env` не используется: адресом webhook становится захардкоженный `developmentPublicUrl`. Если `NODE_ENV` отсутствует, приложение считает окружение development. При любом другом значении `NODE_ENV` `PUBLIC_URL` берётся из окружения. Для production запускай `npm run prod`: команда не загружает `.env` и использует переменные окружения, предоставленные хостингом. В Render `NODE_ENV=production`, `PUBLIC_URL` задаётся через настройки окружения Render, сервер запускается командой `node index.mjs`.

До вызова `serve` приложение проверяет наличие эффективного `PUBLIC_URL` (в development это захардкоженный адрес туннеля, в остальных окружениях — значение из переменной окружения), `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET`. При отсутствующей настройке ошибка перечисляет только имя; для некорректного или не-HTTPS адреса выводится отдельная ошибка без значения URL. После старта сервер регистрирует в Telegram адрес с путём `/telegram/webhook`. Папка `scripts` и отдельная команда регистрации не нужны. Исходящие запросы к Telegram Bot API и внешним API идут напрямую.

## Команды

- `/start` — приветствие и список команд.
- `/convert 100 USD EUR` — укажи сумму (`100`), исходную валюту (`USD`) и целевую валюту (`EUR`); результат округляется до 2 знаков.
- `/weather London` — после команды укажи название города, чтобы получить текущую погоду.
- `/joke [категория]` — случайная шутка на английском; без категории выбирается любая. Категории: `Any`, `Misc`, `Programming`, `Dark`, `Pun`, `Spooky`, `Christmas`. Например: `/joke Programming`.
- `/dog` — случайное фото собаки.

Приветствие `/start` перечисляет все пять команд и даёт примеры `/convert`, `/weather`, `/joke` и `/dog`. Любой обычный текст и неизвестная slash-команда получают список команд, начинающийся с «Рад буду помочь, выбери команду:».

Пустой или неверный ввод получает подсказку; лишние слова после `/dog` игнорируются, и бот всё равно запрашивает фото. Для неизвестной категории или категории без безопасных шуток `/joke` показывает категорию и подсказку формата. Ошибка JokeAPI с `internalError: true` или без явного `internalError: false` считается недоступностью сервиса. Ошибка Dog CEO и ошибка отправки фото имеют отдельные ответы; остальные ошибки внешних API также обрабатываются без падения бота.

## Проверка

```sh
npm test
```

Тесты подменяют сетевые ответы и не обращаются к Telegram, JokeAPI, Dog CEO, Open-Meteo или Frankfurter.

## Структура

- `src/presentation/telegram-message-router.mjs` — Hono webhook, маршрутизация и доставка результатов.
- `src/presentation/telegram-response-presenter.mjs` — преобразование структурированных результатов use case в Telegram-текст или фото payload.
- `src/application/` — сценарии команд; возвращают результаты и не форматируют/отправляют ответы Telegram.
- `src/adapters/` — Telegram, Frankfurter, Open-Meteo, JokeAPI и Dog CEO API-клиенты.
- `index.mjs` — проверка настроек до запуска HTTP-сервера и регистрация webhook через Telegram.

## Архитектурные и deployment-диаграммы

Исходники PlantUML:

- [C4 System Context](telegram-bot-context.puml)
- [C4 Containers](telegram-bot-containers.puml)
- [C4 Components](telegram-bot-components.puml)
- [Локальный deployment](deployment-local.puml)
- [Production deployment](deployment-production.puml)
- [Динамические сценарии use case'ов](use-cases/)

Источники `.puml` являются актуальными. Существующие SVG — устаревшие экспорты; не используй их как актуальные диаграммы. Перегенерировать их не удалось: локального PlantUML renderer нет, а отправлять архитектуру проекта стороннему онлайн-рендереру нельзя.
