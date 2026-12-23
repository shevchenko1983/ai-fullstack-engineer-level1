import { Hono } from "hono";
import { config } from "../config.mjs";
import { convertCurrencyUseCase } from "../application/convert-currency-use-case.mjs";
import { getDogUseCase } from "../application/get-dog-use-case.mjs";
import { getJokeUseCase } from "../application/get-joke-use-case.mjs";
import { getWeatherUseCase } from "../application/get-weather-use-case.mjs";
import { showCommandsUseCase } from "../application/show-commands-use-case.mjs";
import { startUseCase } from "../application/start-use-case.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { telegramResponsePresenter } from "./telegram-response-presenter.mjs";

export const telegramMessageRouter = new Hono();

telegramMessageRouter.get("/health", (context) => context.json({ status: "ok" }));

const sendTelegramResponse = async (chatId, outcome) => {
  const response = telegramResponsePresenter.present(outcome);

  if (response.method === "sendPhoto") {
    try {
      return await telegramApiClient.sendPhoto(chatId, response.photo);
    } catch (error) {
      if (!response.fallbackText) throw error;
      return telegramApiClient.sendMessage(chatId, response.fallbackText);
    }
  }

  try {
    return await telegramApiClient.sendMessage(chatId, response.text);
  } catch (error) {
    if (!response.fallbackText) throw error;
    return telegramApiClient.sendMessage(chatId, response.fallbackText);
  }
};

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

  if (!chatId || typeof text !== "string" || !text) {
    return context.json({ ok: true });
  }

  const [, command = "", argumentsText = ""] =
    text.match(/^\/([a-z]+)(?:@[a-z0-9_]+)?(?:\s+([\s\S]*))?$/i) ?? [];

  try {
    let outcome;
    if (!text.startsWith("/")) {
      outcome = await showCommandsUseCase.execute();
    } else if (command.toLowerCase() === "start") {
      outcome = await startUseCase.execute();
    } else if (command.toLowerCase() === "convert") {
      outcome = await convertCurrencyUseCase.execute(argumentsText);
    } else if (command.toLowerCase() === "weather") {
      outcome = await getWeatherUseCase.execute(argumentsText);
    } else if (command.toLowerCase() === "joke") {
      outcome = await getJokeUseCase.execute(argumentsText);
    } else if (command.toLowerCase() === "dog") {
      outcome = await getDogUseCase.execute(argumentsText);
    } else {
      outcome = await showCommandsUseCase.execute();
    }

    await sendTelegramResponse(chatId, outcome);
    return context.json({ ok: true });
  } catch {
    console.error("Telegram update could not be processed or replied to.");
    return context.text("Temporary processing error", 502);
  }
});
