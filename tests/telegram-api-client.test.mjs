import assert from "node:assert/strict";
import { test } from "node:test";
import { telegramApiClient } from "../src/adapters/telegram-api-client.mjs";

process.env.TELEGRAM_BOT_TOKEN = "test-token";

test("setWebhook appends the bot webhook path to the tunnel URL", async (t) => {
  let request;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = { url: String(url), payload: JSON.parse(options.body) };
    return Response.json({ ok: true, result: true });
  });

  await telegramApiClient.setWebhook("https://bot.trycloudflare.com", "test-secret");

  assert.equal(request.payload.url, "https://bot.trycloudflare.com/telegram/webhook");
  assert.equal(request.payload.secret_token, "test-secret");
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
