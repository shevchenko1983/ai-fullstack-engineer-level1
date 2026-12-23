import assert from "node:assert/strict";
import { after, test } from "node:test";
import { config } from "../src/config.mjs";

const originalBotToken = config.TELEGRAM_BOT_TOKEN;
const originalWebhookSecret = config.TELEGRAM_WEBHOOK_SECRET;
config.TELEGRAM_BOT_TOKEN = "test-token";
config.TELEGRAM_WEBHOOK_SECRET = "test-secret";
after(() => {
  config.TELEGRAM_BOT_TOKEN = originalBotToken;
  config.TELEGRAM_WEBHOOK_SECRET = originalWebhookSecret;
});
const { telegramApiClient } = await import("../src/adapters/telegram-api-client.mjs");

test("setWebhook never logs the webhook secret", async (t) => {
  let request;
  let loggedText = "";
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = { url: String(url), payload: JSON.parse(options.body) };
    return Response.json({ ok: true, result: true });
  });
  t.mock.method(console, "log", (...args) => {
    loggedText += args.join(" ");
  });

  await telegramApiClient.setWebhook(
    "https://bot.trycloudflare.com/telegram-webhook/test-secret",
  );

  assert.equal(request.payload.url, "https://bot.trycloudflare.com/telegram/webhook");
  assert.equal(request.payload.secret_token, "test-secret");
  assert.doesNotMatch(request.payload.url, /test-secret/);
  assert.doesNotMatch(loggedText, /test-secret/);
});

test("setWebhook rejects non-HTTPS tunnel addresses", async (t) => {
  let fetchCalled = false;
  t.mock.method(globalThis, "fetch", async () => {
    fetchCalled = true;
    return Response.json({ ok: true, result: true });
  });

  await assert.rejects(
    telegramApiClient.setWebhook("http://localhost:3002", "test-secret"),
    /HTTPS/,
  );
  assert.equal(fetchCalled, false);
});

test("sendPhoto submits the photo URL to Telegram's sendPhoto method", async (t) => {
  let request;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = { url: String(url), payload: JSON.parse(options.body) };
    return Response.json({ ok: true, result: {} });
  });

  await telegramApiClient.sendPhoto(42, "https://images.dog.ceo/dogs/sample.jpg");

  assert.match(request.url, /api\.telegram\.org\/bottest-token\/sendPhoto$/);
  assert.equal(request.payload.chat_id, 42);
  assert.equal(request.payload.photo, "https://images.dog.ceo/dogs/sample.jpg");
  assert.equal("text" in request.payload, false);
});
