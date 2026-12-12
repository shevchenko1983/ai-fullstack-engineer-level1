import assert from "node:assert/strict";
import { after, test } from "node:test";
import { config } from "../src/config.mjs";

const originalWebhookSecret = config.TELEGRAM_WEBHOOK_SECRET;
config.TELEGRAM_WEBHOOK_SECRET = "test-secret";
after(() => {
  config.TELEGRAM_WEBHOOK_SECRET = originalWebhookSecret;
});
const { telegramMessageRouter } = await import("../src/presentation/telegram-message-router.mjs");

const makeUpdate = (text) => ({
  update_id: 1,
  message: {
    chat: { id: 42 },
    text,
  },
});

const postUpdate = (update, secret = "test-secret") => telegramMessageRouter.request(
  "/telegram/webhook",
  {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": secret,
    },
    body: JSON.stringify(update),
  },
);

const telegramSuccess = () => Response.json({ ok: true, result: {} });

test("GET /health returns a healthy response without secrets or external calls", async (t) => {
  let fetchCalled = false;
  t.mock.method(globalThis, "fetch", async () => {
    fetchCalled = true;
    return telegramSuccess();
  });

  const response = await telegramMessageRouter.request("/health", { method: "GET" });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
  assert.equal(fetchCalled, false);
});

const captureTelegramMessages = (t, respondToService) => {
  const sentMessages = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    const requestUrl = String(url);
    if (requestUrl.includes("api.telegram.org")) {
      sentMessages.push(JSON.parse(options.body));
      return telegramSuccess();
    }
    return respondToService(requestUrl);
  });
  return sentMessages;
};

const captureTelegramCalls = (t, respondToService) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    const requestUrl = String(url);
    if (requestUrl.includes("api.telegram.org")) {
      calls.push({
        method: new URL(requestUrl).pathname.split("/").at(-1),
        payload: JSON.parse(options.body),
      });
      return telegramSuccess();
    }
    return respondToService(requestUrl);
  });
  return calls;
};

test("rejects webhook requests with an invalid secret", async (t) => {
  let fetchCalled = false;
  t.mock.method(globalThis, "fetch", async () => {
    fetchCalled = true;
    return telegramSuccess();
  });

  const response = await postUpdate(makeUpdate("/start"), "wrong-secret");

  assert.equal(response.status, 401);
  assert.equal(fetchCalled, false);
});

test("/start greets the user and lists the supported commands", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => telegramSuccess());

  const response = await postUpdate(makeUpdate("/start"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /Привет/);
  assert.match(sentMessages[0].text, /\/convert/);
  assert.match(sentMessages[0].text, /\/weather/);
});

test("/convert converts the amount using the Frankfurter rate", async (t) => {
  const sentMessages = captureTelegramMessages(t, (url) => {
    assert.match(url, /api\.frankfurter\.dev\/v1\/latest\?base=USD&symbols=EUR/);
    return Response.json({ amount: 1, base: "USD", rates: { EUR: 0.92 } });
  });

  const response = await postUpdate(makeUpdate("/convert 100 USD EUR"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /100\.00 USD/);
  assert.match(sentMessages[0].text, /92\.00 EUR/);
});

test("/convert explains invalid command arguments", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => {
    assert.fail("currency API must not be called for invalid input");
  });

  const response = await postUpdate(makeUpdate("/convert 100 USD"));

  assert.equal(response.status, 200);
  assert.match(
    sentMessages[0].text,
    /Использование: \/convert\s+Сумма должна быть больше нуля, коды валют — по 3 буквы\./,
  );
});

test("/convert tells the user when the currency API is unavailable", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => new Response("unavailable", { status: 503 }));

  const response = await postUpdate(makeUpdate("/convert 100 USD EUR"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /временно недоступен/);
});

test("/weather responds with the current weather for the requested city", async (t) => {
  const sentMessages = captureTelegramMessages(t, (url) => {
    if (url.includes("geocoding-api.open-meteo.com")) {
      assert.match(url, /name=London/);
      return Response.json({ results: [{ name: "London", country: "United Kingdom", latitude: 51.5, longitude: -0.1 }] });
    }
    assert.match(url, /api\.open-meteo\.com\/v1\/forecast/);
    return Response.json({
      current: {
        temperature_2m: 18.5,
        apparent_temperature: 18,
        weather_code: 0,
        wind_speed_10m: 4.2,
      },
    });
  });

  const response = await postUpdate(makeUpdate("/weather London"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /London/);
  assert.match(sentMessages[0].text, /18\.5/);
});

test("/weather tells the user when the weather API is unavailable", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => new Response("unavailable", { status: 503 }));

  const response = await postUpdate(makeUpdate("/weather London"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /временно недоступен/);
});

test("shows the command list for unknown commands", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => telegramSuccess());

  const response = await postUpdate(makeUpdate("/unknown"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /Доступные команды/);
  assert.doesNotMatch(sentMessages[0].text, /\/start/);
  assert.match(
    sentMessages[0].text,
    /\/convert — конвертация валюты: <сумма> <код_валюты_1> <код_валюты_2>\. Пример: \/convert 100 USD EUR/,
  );
  assert.match(
    sentMessages[0].text,
    /\/weather — чтобы узнать погоду, укажи название города \(не более 100 символов\)\./,
  );
  assert.match(sentMessages[0].text, /\/joke \[категория\]/);
  assert.match(sentMessages[0].text, /английском/);
  assert.match(sentMessages[0].text, /\/dog — случайное фото собаки/);
});

test("/convert gives a friendly reply when the network request fails", async (t) => {
  const sentMessages = captureTelegramMessages(t, async () => {
    throw new TypeError("fetch failed");
  });

  const response = await postUpdate(makeUpdate("/convert 100 USD EUR"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /временно недоступен/);
});

test("/weather gives a friendly reply when the network request fails", async (t) => {
  const sentMessages = captureTelegramMessages(t, async () => {
    throw new TypeError("fetch failed");
  });

  const response = await postUpdate(makeUpdate("/weather London"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /временно недоступен/);
});

test("/weather explains when the city search returns no result", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => Response.json({ results: [] }));

  const response = await postUpdate(makeUpdate("/weather Nowhere"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /Не нашёл такой город/);
});

test("/weather asks for a city when the argument is empty", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => {
    assert.fail("weather API must not be called without a city");
  });

  const response = await postUpdate(makeUpdate("/weather"));

  assert.equal(response.status, 200);
  assert.match(
    sentMessages[0].text,
    /Использование: \/weather\s+Укажи название города \(не более 100 символов\)\./,
  );
});

test("/convert preserves entered precision for small amounts", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => {
    return Response.json({ amount: 1, base: "USD", rates: { EUR: 0.92 } });
  });

  const response = await postUpdate(makeUpdate("/convert 0.0001 USD EUR"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /0\.0001 USD = 0\.00 EUR/);
});

test("/convert rounds a half-cent up to the nearest cent", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => {
    return Response.json({ amount: 1, base: "USD", rates: { EUR: 1.005 } });
  });

  const response = await postUpdate(makeUpdate("/convert 1 USD EUR"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /1\.00 USD = 1\.01 EUR/);
});

test("/joke sends a single joke from the safe Any category", async (t) => {
  const sentMessages = captureTelegramMessages(t, (url) => {
    assert.match(url, /v2\.jokeapi\.dev\/joke\/Any\?safe-mode&lang=en$/);
    return Response.json({ error: false, type: "single", joke: "A sample joke." });
  });

  const response = await postUpdate(makeUpdate("/joke"));

  assert.equal(response.status, 200);
  assert.equal(sentMessages[0].text, "A sample joke.");
});

test("/joke sends both parts of a category joke", async (t) => {
  const sentMessages = captureTelegramMessages(t, (url) => {
    assert.match(url, /v2\.jokeapi\.dev\/joke\/Programming\?safe-mode&lang=en$/);
    return Response.json({
      error: false,
      type: "twopart",
      setup: "Why do programmers prefer dark mode?",
      delivery: "Because light attracts bugs.",
    });
  });

  const response = await postUpdate(makeUpdate("/joke programming"));

  assert.equal(response.status, 200);
  assert.equal(
    sentMessages[0].text,
    "Why do programmers prefer dark mode?\n\nBecause light attracts bugs.",
  );
});

test("/joke explains invalid categories without calling the joke API", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => {
    assert.fail("joke API must not be called for an invalid category");
  });

  const response = await postUpdate(makeUpdate("/joke NotACategory"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /категория/i);
  assert.match(sentMessages[0].text, /Programming/);
});

test("/joke handles an API error response", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => {
    return Response.json({ error: true, message: "No joke found" });
  });

  const response = await postUpdate(makeUpdate("/joke"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /Не удалось получить шутку/);
});

test("/joke handles a non-2xx API response", async (t) => {
  const sentMessages = captureTelegramMessages(t, () => new Response("unavailable", { status: 503 }));

  const response = await postUpdate(makeUpdate("/joke"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /Не удалось получить шутку/);
});

test("/joke handles a network failure", async (t) => {
  const sentMessages = captureTelegramMessages(t, async () => {
    throw new TypeError("fetch failed");
  });

  const response = await postUpdate(makeUpdate("/joke"));

  assert.equal(response.status, 200);
  assert.match(sentMessages[0].text, /Не удалось получить шутку/);
});

test("/dog sends the image through Telegram sendPhoto, not as a text link", async (t) => {
  const imageUrl = "https://images.dog.ceo/breeds/retriever/golden/n02099601_100.jpg";
  const calls = captureTelegramCalls(t, (url) => {
    assert.equal(url, "https://dog.ceo/api/breeds/image/random");
    return Response.json({ message: imageUrl, status: "success" });
  });

  const response = await postUpdate(makeUpdate("/dog"));

  assert.equal(response.status, 200);
  assert.equal(calls[0].method, "sendPhoto");
  assert.equal(calls[0].payload.chat_id, 42);
  assert.equal(calls[0].payload.photo, imageUrl);
  assert.equal("text" in calls[0].payload, false);
});

test("/dog explains an API error response", async (t) => {
  const calls = captureTelegramCalls(t, () => {
    return Response.json({ message: "No dogs found", status: "error" });
  });

  const response = await postUpdate(makeUpdate("/dog"));

  assert.equal(response.status, 200);
  assert.equal(calls[0].method, "sendMessage");
  assert.match(calls[0].payload.text, /Не удалось получить фото собаки/);
});

test("/dog explains a network failure", async (t) => {
  const calls = captureTelegramCalls(t, async () => {
    throw new TypeError("fetch failed");
  });

  const response = await postUpdate(makeUpdate("/dog"));

  assert.equal(response.status, 200);
  assert.equal(calls[0].method, "sendMessage");
  assert.match(calls[0].payload.text, /Не удалось получить фото собаки/);
});

test("/dog rejects unsupported arguments without calling Dog CEO", async (t) => {
  const calls = captureTelegramCalls(t, () => {
    assert.fail("Dog CEO must not be called with extra arguments");
  });

  const response = await postUpdate(makeUpdate("/dog collie"));

  assert.equal(response.status, 200);
  assert.equal(calls[0].method, "sendMessage");
  assert.match(calls[0].payload.text, /Использование: \/dog/);
});
