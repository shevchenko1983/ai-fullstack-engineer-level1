import assert from "node:assert/strict";
import { test } from "node:test";

const originalPort = process.env.PORT;
const originalPublicUrl = process.env.PUBLIC_URL;
const originalBotToken = process.env.TELEGRAM_BOT_TOKEN;
const originalWebhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

process.env.PORT = "4100";
process.env.PUBLIC_URL = "https://example.test";
process.env.TELEGRAM_BOT_TOKEN = "snapshot-token";
process.env.TELEGRAM_WEBHOOK_SECRET = "snapshot-secret";

const { config } = await import("../src/config.mjs");

process.env.PORT = "4200";
process.env.PUBLIC_URL = "https://changed.test";
process.env.TELEGRAM_BOT_TOKEN = "changed-token";
process.env.TELEGRAM_WEBHOOK_SECRET = "changed-secret";

// Restore process-wide environment immediately; assertions use the imported snapshot.
if (originalPort === undefined) delete process.env.PORT;
else process.env.PORT = originalPort;
if (originalPublicUrl === undefined) delete process.env.PUBLIC_URL;
else process.env.PUBLIC_URL = originalPublicUrl;
if (originalBotToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
else process.env.TELEGRAM_BOT_TOKEN = originalBotToken;
if (originalWebhookSecret === undefined) delete process.env.TELEGRAM_WEBHOOK_SECRET;
else process.env.TELEGRAM_WEBHOOK_SECRET = originalWebhookSecret;

test("config captures environment values when imported", () => {
  assert.deepEqual(config, {
    PORT: "4100",
    PUBLIC_URL: "https://example.test",
    TELEGRAM_BOT_TOKEN: "snapshot-token",
    TELEGRAM_WEBHOOK_SECRET: "snapshot-secret",
  });
});
