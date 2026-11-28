import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const showCommandsUseCase = {
  commandsText: [
    "Доступные команды:",
    "/convert — конвертация валюты: <сумма> <код_валюты_1> <код_валюты_2>. Пример: /convert 100 USD EUR",
    "/weather — чтобы узнать погоду, укажи название города (не более 100 символов).",
    "/joke [категория] — шутка на английском; без категории — любая. Категории: Any, Misc, Programming, Dark, Pun, Spooky, Christmas. Пример: /joke Programming",
    "/dog — случайное фото собаки.",
  ].join("\n"),

  async execute(chatId) {
    return telegramApiClient.sendMessage(chatId, this.commandsText);
  },
};
