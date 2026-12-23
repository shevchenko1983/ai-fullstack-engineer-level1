import assert from "node:assert/strict";
import { test } from "node:test";
import { getJokeUseCase } from "../src/application/get-joke-use-case.mjs";

test("getJokeUseCase returns a structured outcome without sending a Telegram message", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(String(url));
    return Response.json({ error: false, type: "single", joke: "A sample joke." });
  });

  const outcome = await getJokeUseCase.execute("Programming");

  assert.deepEqual(outcome, { type: "joke.single", joke: "A sample joke." });
  assert.equal(requests.length, 1);
  assert.match(requests[0], /v2\.jokeapi\.dev\/joke\/Programming/);
});
