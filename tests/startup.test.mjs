import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

 test("startup fails before listening when required production settings are absent", () => {
  const child = spawnSync(process.execPath, ["index.mjs"], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 2_000,
    env: {
      ...process.env,
      NODE_ENV: "production",
      PUBLIC_URL: "",
      TELEGRAM_BOT_TOKEN: "",
      TELEGRAM_WEBHOOK_SECRET: "",
    },
  });

  assert.equal(child.status, 1, child.stderr);
  assert.match(child.stderr, /Missing required environment variables/);
  assert.match(child.stderr, /TELEGRAM_BOT_TOKEN/);
  assert.match(child.stderr, /TELEGRAM_WEBHOOK_SECRET/);
  assert.match(child.stderr, /PUBLIC_URL/);
  assert.doesNotMatch(child.stdout, /server listening/i);
});
