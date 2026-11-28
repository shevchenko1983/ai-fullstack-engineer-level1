import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { showCommandsUseCase } from "./show-commands-use-case.mjs";

export const startUseCase = {
  async execute(chatId) {
    return telegramApiClient.sendMessage(
      chatId,
      `Привет! Я бот для погоды и конвертации валют.\n\n${showCommandsUseCase.commandsText}`,
    );
  },
};
