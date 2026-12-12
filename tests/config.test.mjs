import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

const originalPort = process.env.PORT;
const originalNodeEnv = process.env.NODE_ENV;
const originalPublicUrl = process.env.PUBLIC_URL;
const originalBotToken = process.env.TELEGRAM_BOT_TOKEN;
const originalWebhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
process.env.PORT = "4100";
process.env.NODE_ENV = "production";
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
if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
else process.env.NODE_ENV = originalNodeEnv;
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

function loadPublicUrl(env) {
  const output = execFileSync(
    process.execPath,
    ["--input-type=module", "-e", 'import { config } from "./src/config.mjs"; console.log(config.PUBLIC_URL)'],
    { env: { ...process.env, ...env }, encoding: "utf8" },
  );
  return output.trim();
}

test("development config uses the fixed Cloudflare URL", () => {
  assert.equal(
    loadPublicUrl({ NODE_ENV: "development", PUBLIC_URL: "https://different.test" }),
    "https://rarely-minutes-luxury-rosa.trycloudflare.com",
  );
});

test("config defaults to the fixed Cloudflare URL when NODE_ENV is absent", () => {
  const env = { ...process.env, PUBLIC_URL: "https://different.test" };
  delete env.NODE_ENV;
  assert.equal(
    loadPublicUrl(env),
    "https://rarely-minutes-luxury-rosa.trycloudflare.com",
  );
});

test("production config uses PUBLIC_URL from the environment", () => {
  assert.equal(
    loadPublicUrl({ NODE_ENV: "production", PUBLIC_URL: "https://production.test" }),
    "https://production.test",
  );
});

test("other environment modes fall back to PUBLIC_URL", () => {
  assert.equal(
    loadPublicUrl({ NODE_ENV: "test", PUBLIC_URL: "https://fallback.test" }),
    "https://fallback.test",
  );
});
