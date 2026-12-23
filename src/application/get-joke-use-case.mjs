import { jokeApiClient } from "../adapters/joke-api-client.mjs";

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

  async execute(input = "") {
    const argumentsList = input.trim().split(/\s+/).filter(Boolean);

    if (argumentsList.length > 1) {
      return { type: "joke.invalid-arguments" };
    }

    const requestedCategory = argumentsList[0];
    const category = requestedCategory
      ? this.categories.find(
          (availableCategory) =>
            availableCategory.toLowerCase() === requestedCategory.toLowerCase(),
        )
      : "Any";

    if (!category) {
      return { type: "joke.category-not-found", category: requestedCategory };
    }

    let joke;
    try {
      joke = await jokeApiClient.getJoke(category);
    } catch (error) {
      return error.message === "JOKE_API_REJECTED"
        ? { type: "joke.category-not-found", category: requestedCategory ?? category }
        : { type: "joke.service-unavailable" };
    }

    if (
      joke.type === "single" &&
      typeof joke.joke === "string" &&
      joke.joke.trim()
    ) {
      return { type: "joke.single", joke: joke.joke };
    }

    if (
      joke.type === "twopart" &&
      typeof joke.setup === "string" &&
      joke.setup.trim() &&
      typeof joke.delivery === "string" &&
      joke.delivery.trim()
    ) {
      return {
        type: "joke.twopart",
        setup: joke.setup,
        delivery: joke.delivery,
      };
    }

    return { type: "joke.service-unavailable" };
  },
};
