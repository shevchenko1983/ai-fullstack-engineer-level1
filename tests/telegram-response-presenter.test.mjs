import assert from "node:assert/strict";
import { test } from "node:test";
import { telegramResponsePresenter } from "../src/presentation/telegram-response-presenter.mjs";

test("presents a joke outcome as a Telegram text message", () => {
  assert.deepEqual(
    telegramResponsePresenter.present({
      type: "joke.single",
      joke: "A sample joke.",
    }),
    { method: "sendMessage", text: "A sample joke." },
  );
});

test("presents a dog outcome as a Telegram photo with delivery fallback copy", () => {
  assert.deepEqual(
    telegramResponsePresenter.present({
      type: "dog.photo",
      photoUrl: "https://images.dog.ceo/sample.jpg",
    }),
    {
      method: "sendPhoto",
      photo: "https://images.dog.ceo/sample.jpg",
      fallbackText: "⚠️ Не получилось отправить фото, попробуй ещё раз.",
    },
  );
});

test("rejects unknown response types instead of creating an invalid Telegram payload", () => {
  assert.throws(
    () => telegramResponsePresenter.present({ type: "unknown" }),
    /Unsupported Telegram response type/,
  );
});
