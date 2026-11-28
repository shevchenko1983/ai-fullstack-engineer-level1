import { jokeApiClient } from "../adapters/joke-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const getJokeUseCase = {
  categories: [
    "Any",
    "Misc",
    "Programming",
    "Dark",
    "Pun",
    "Spooky",
    "Christmas",
  ],

  async execute(chatId, input = "") {
    const argumentsList = input.trim().split(/\s+/).filter(Boolean);

    if (argumentsList.length > 1) {
      return telegramApiClient.sendMessage(
        chatId,
        `Использование: /joke [категория]\nКатегории: ${this.categories.join(", ")}. Шутки на английском.`,
      );
    }

    const requestedCategory = argumentsList[0];

    const category = requestedCategory
      ? this.categories.find(
          (availableCategory) =>
            availableCategory.toLowerCase() === requestedCategory.toLowerCase(),
        )
      : "Any";

    if (!category) {
      return telegramApiClient.sendMessage(
        chatId,
        `Неизвестная категория. Доступные категории: ${this.categories.join(", ")}.`,
      );
    }

    let joke;
    try {
      joke = await jokeApiClient.getJoke(category);
    } catch {
      return telegramApiClient.sendMessage(
        chatId,
        "Не удалось получить шутку сейчас. Попробуй позже.",
      );
    }

    if (
      joke.type === "single" &&
      typeof joke.joke === "string" &&
      joke.joke.trim()
    ) {
      return telegramApiClient.sendMessage(chatId, joke.joke);
    }

    if (
      joke.type === "twopart" &&
      typeof joke.setup === "string" &&
      joke.setup.trim() &&
      typeof joke.delivery === "string" &&
      joke.delivery.trim()
    ) {
      return telegramApiClient.sendMessage(
        chatId,
        `${joke.setup}\n\n${joke.delivery}`,
      );
    }

    return telegramApiClient.sendMessage(
      chatId,
      "Не удалось получить шутку сейчас. Попробуй позже.",
    );
  },
};
