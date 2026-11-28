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
