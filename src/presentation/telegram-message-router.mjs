import { Hono } from "hono";
import { config } from "../config.mjs";
import { convertCurrencyUseCase } from "../application/convert-currency-use-case.mjs";
import { getDogUseCase } from "../application/get-dog-use-case.mjs";
import { getJokeUseCase } from "../application/get-joke-use-case.mjs";
import { getWeatherUseCase } from "../application/get-weather-use-case.mjs";
import { showCommandsUseCase } from "../application/show-commands-use-case.mjs";
import { startUseCase } from "../application/start-use-case.mjs";

export const telegramMessageRouter = new Hono();

telegramMessageRouter.get("/health", (context) => context.json({ status: "ok" }));

telegramMessageRouter.post("/telegram/webhook", async (context) => {
  const expectedSecret = config.TELEGRAM_WEBHOOK_SECRET;
  const receivedSecret = context.req.header("x-telegram-bot-api-secret-token");

  if (!expectedSecret || receivedSecret !== expectedSecret) {
    return context.text("Unauthorized", 401);
  }

  let update;
  try {
    update = await context.req.json();
  } catch {
    return context.text("Invalid Telegram update", 400);
  }

  const message = update?.message;
  const chatId = message?.chat?.id;
  const text = message?.text?.trim();

  if (!chatId || !text?.startsWith("/")) {
    return context.json({ ok: true });
  }

  const [, command = "", argumentsText = ""] =
    text.match(/^\/([a-z]+)(?:@[a-z0-9_]+)?(?:\s+([\s\S]*))?$/i) ?? [];

  try {
    if (command.toLowerCase() === "start") {
      await startUseCase.execute(chatId);
    } else if (command.toLowerCase() === "convert") {
      await convertCurrencyUseCase.execute(chatId, argumentsText);
    } else if (command.toLowerCase() === "weather") {
      await getWeatherUseCase.execute(chatId, argumentsText);
    } else if (command.toLowerCase() === "joke") {
      await getJokeUseCase.execute(chatId, argumentsText);
    } else if (command.toLowerCase() === "dog") {
      await getDogUseCase.execute(chatId, argumentsText);
    } else {
      await showCommandsUseCase.execute(chatId);
    }

    return context.json({ ok: true });
  } catch {
    console.error("Telegram update could not be processed or replied to.");
    return context.text("Temporary processing error", 502);
  }
});
