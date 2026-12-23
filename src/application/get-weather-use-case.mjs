import { weatherApiClient } from "../adapters/weather-api-client.mjs";

export const getWeatherUseCase = {
  async execute(cityInput = "") {
    const city = cityInput.trim();

    if (!city || city.length > 100) {
      return { type: "weather.invalid-arguments" };
    }

    try {
      const weather = await weatherApiClient.getCurrentWeather(city);
      if (!weather) {
        return { type: "weather.not-found" };
      }

      return { type: "weather.current", weather };
    } catch {
      return { type: "weather.service-unavailable" };
    }
  },
};
