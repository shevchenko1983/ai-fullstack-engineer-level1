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

const { config, validateConfig } = await import("../src/config.mjs");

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

test("development config uses the current Quick Tunnel URL from PUBLIC_URL", () => {
  assert.equal(
    loadPublicUrl({ NODE_ENV: "development", PUBLIC_URL: "https://current-tunnel.trycloudflare.com" }),
    "https://current-tunnel.trycloudflare.com",
  );
});

test("development config does not invent a URL when NODE_ENV is absent", () => {
  const env = { ...process.env, PUBLIC_URL: "https://current-tunnel.trycloudflare.com" };
  delete env.NODE_ENV;
  assert.equal(loadPublicUrl(env), "https://current-tunnel.trycloudflare.com");
});

test("development config leaves PUBLIC_URL unset when no tunnel URL is configured", () => {
  assert.equal(loadPublicUrl({ NODE_ENV: "development", PUBLIC_URL: "" }), "");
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

test("config defaults a blank PORT from .env.example to 3002", () => {
  const output = execFileSync(
    process.execPath,
    ["--input-type=module", "-e", 'import { config } from "./src/config.mjs"; console.log(config.PORT)'],
    {
      env: { ...process.env, NODE_ENV: "development", PORT: "" },
      encoding: "utf8",
    },
  );

  assert.equal(output.trim(), "3002");
});

test("validateConfig reports missing variable names without exposing values", () => {
  assert.throws(
    () =>
      validateConfig({
        ...config,
        PUBLIC_URL: "",
        TELEGRAM_BOT_TOKEN: "private-token-value",
        TELEGRAM_WEBHOOK_SECRET: "",
      }),
    (error) => {
      assert.match(error.message, /PUBLIC_URL/);
      assert.match(error.message, /TELEGRAM_WEBHOOK_SECRET/);
      assert.doesNotMatch(error.message, /private-token-value/);
      return true;
    },
  );
});
