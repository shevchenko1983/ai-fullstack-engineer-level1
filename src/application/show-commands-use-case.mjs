import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const showCommandsUseCase = {
  commandsText: [
    "Доступные команды:",
    "/convert — конвертация валюты: <сумма> <код_валюты_1> <код_валюты_2>. Пример: /convert 100 USD EUR",
    "/weather — чтобы узнать погоду, укажи название города (не более 100 символов).",
  ].join("\n"),

  async execute(chatId) {
    return telegramApiClient.sendMessage(chatId, this.commandsText);
  },
};
