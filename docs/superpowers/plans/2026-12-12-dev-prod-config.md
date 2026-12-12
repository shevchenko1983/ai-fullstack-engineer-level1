# Dev and production configuration Implementation Plan

> **For agentic workers:** Follow the requested TDD workflow: add focused config tests, verify the expected failures, then implement the environment selection and verify the full suite.

**Goal:** Select the webhook URL source by `NODE_ENV`: local development uses the fixed Cloudflare URL, while production uses the host-provided `PUBLIC_URL`.

**Architecture:** Keep `config.PUBLIC_URL` as the setting consumed by the application. When `NODE_ENV` is `development` or absent, use exactly `https://rarely-minutes-luxury-rosa.trycloudflare.com`, regardless of `process.env.PUBLIC_URL`. For `production`, use `process.env.PUBLIC_URL`. Other environment values fall back to `process.env.PUBLIC_URL`. Local `.env.example` declares development; Render declares production and injects `PUBLIC_URL` with `sync: false`.

**Tech Stack:** Node.js ES modules, npm scripts, Render YAML, Node built-in `--env-file`.

**Global Constraints**

- Do not change the existing `dev` or `prod` npm scripts.
- Keep `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` in environment variables, never in source control.
- Keep Render's production start independent of the local `.env` file.
- Do not direct developers to copy an arbitrary Quick Tunnel URL into `PUBLIC_URL`; local development uses the specified fixed Cloudflare URL.
- Preserve the existing webhook test unchanged.

**Review Focus**

- Focused tests prove the development and absent-`NODE_ENV` cases select the fixed URL even when `PUBLIC_URL` differs, and production selects the environment value.
- Other non-development modes fall back to `process.env.PUBLIC_URL`.
- `.env.example` declares `NODE_ENV=development`; Render declares `NODE_ENV=production` and retains `PUBLIC_URL` as a Render-injected variable (`sync: false`).
- Documentation clearly explains the selector and fixed local URL.
- Existing config properties and npm scripts remain unchanged apart from the `PUBLIC_URL` source selection.

---

### Task: Select config URL source by environment

**Files:**
- Modify: `src/config.mjs`
- Modify: `.env.example`
- Modify: `render.yaml`
- Modify: `docs/telegram-bot.md`
- Modify: `docs/superpowers/plans/2026-12-12-dev-prod-config.md`
- Test: `tests/config.test.mjs`

**Steps:**

1. Add focused tests for development, absent `NODE_ENV`, and production URL selection.
2. Run `node --test tests/config.test.mjs` and confirm development and default fail for the expected URL mismatch before changing production code.
3. Implement `NODE_ENV` selection, defaulting an absent mode to development; use the fixed Cloudflare URL in development and environment `PUBLIC_URL` otherwise.
4. Add `NODE_ENV=development` to `.env.example` and `NODE_ENV=production` to Render, retaining `PUBLIC_URL` with `sync: false`.
5. Update the runbook to describe the selector and specified local URL; keep npm scripts unchanged.
6. Run `node --test tests/config.test.mjs`, then `npm test`; report the known unrelated webhook test failure without weakening its assertion.
7. Run `git diff --check` and inspect the complete diff, including staged and unstaged changes, for scope and accidental secrets.
