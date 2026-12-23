export const jokeApiClient = {
  async getJoke(category) {
    const url = `https://v2.jokeapi.dev/joke/${encodeURIComponent(category)}?safe-mode&lang=en`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      throw new Error("JOKE_API_UNAVAILABLE");
    }

    const result = await response.json();

    if (result.error) {
      throw new Error(
        result.internalError === false
          ? "JOKE_API_REJECTED"
          : "JOKE_API_UNAVAILABLE",
      );
    }

    return result;
  },
};
