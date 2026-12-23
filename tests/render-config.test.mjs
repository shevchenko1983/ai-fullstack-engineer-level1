import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const renderConfig = readFileSync(new URL("../render.yaml", import.meta.url), "utf8");

test("Render deploys only when runtime or service configuration files change", () => {
  assert.match(renderConfig, /buildFilter:\s*\n\s+paths:/);
  assert.match(renderConfig, /- index\.mjs/);
  assert.match(renderConfig, /- src\/\*\*/);
  assert.match(renderConfig, /- package\.json/);
  assert.match(renderConfig, /- package-lock\.json/);
});

test("Render probes the bot health endpoint", () => {
  assert.match(renderConfig, /healthCheckPath: \/health/);
});
