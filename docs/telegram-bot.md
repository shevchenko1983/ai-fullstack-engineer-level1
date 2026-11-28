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

2. Скопируй выданный HTTPS URL `trycloudflare.com` в `CLOUDFLARE_TUNNEL_URL` внутри `.env`.
3. Во втором терминале запусти сервер:

```sh
npm start
```

Когда `serve` начнёт слушать порт, он автоматически зарегистрирует `https://<адрес-туннеля>/telegram/webhook` в Telegram. Папка `scripts` и отдельная команда регистрации больше не нужны. Если Quick Tunnel выдаст новый адрес, обнови `CLOUDFLARE_TUNNEL_URL` и перезапусти сервер. Исходящие запросы к Telegram Bot API и внешним API идут напрямую.

## Команды

- `/start` — приветствие и список команд.
- `/convert 100 USD EUR` — укажи сумму (`100`), исходную валюту (`USD`) и целевую валюту (`EUR`); результат округляется до 2 знаков.
- `/weather London` — после команды укажи название города, чтобы получить текущую погоду.
- `/joke [категория]` — случайная шутка на английском; без категории выбирается любая. Категории: `Any`, `Misc`, `Programming`, `Dark`, `Pun`, `Spooky`, `Christmas`. Например: `/joke Programming`.
- `/dog` — случайное фото собаки.

В подсказке, которую бот отправляет после `/start`, команда `/start` не повторяется: пользователь уже вызвал её.

Пустой или неверный ввод получает подсказку. Неизвестная команда показывает список команд. Если внешний API вернул неуспешный HTTP-статус или недоступен по сети, бот отправляет понятное сообщение об ошибке.

## Проверка

```sh
npm test
```

Тесты подменяют сетевые ответы и не обращаются к Telegram, JokeAPI, Dog CEO, Open-Meteo или Frankfurter.

## Структура

- `src/presentation/telegram-message-router.mjs` — Hono webhook и маршрутизация.
- `src/application/` — сценарии команд.
- `src/adapters/` — Telegram, Frankfurter, Open-Meteo, JokeAPI и Dog CEO API-клиенты.
- `index.mjs` — запуск HTTP-сервера на порту `3002` и регистрация webhook после запуска `serve`.

## C4-схема компонентов

![C4-схема компонентов Telegram-бота](telegram-bot-components.svg)

Схема сохранена как масштабируемый SVG-файл.
