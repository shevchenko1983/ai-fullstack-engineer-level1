import { dogApiClient } from "../adapters/dog-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const getDogUseCase = {
  async execute(chatId, input = "") {
    if (input.trim()) {
      return telegramApiClient.sendMessage(chatId, "Использование: /dog");
    }

    let imageUrl;
    try {
      imageUrl = await dogApiClient.getRandomImageUrl();
    } catch {
      return telegramApiClient.sendMessage(
        chatId,
        "Не удалось получить фото собаки сейчас. Попробуй позже.",
      );
    }

    return telegramApiClient.sendPhoto(chatId, imageUrl);
  },
};
