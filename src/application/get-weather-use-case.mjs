import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { weatherApiClient } from "../adapters/weather-api-client.mjs";

export const getWeatherUseCase = {
  async execute(chatId, cityInput = "") {
    const city = cityInput.trim();

    if (!city || city.length > 100) {
      return telegramApiClient.sendMessage(
        chatId,
        "Использование: /weather \nУкажи название города (не более 100 символов).",
      );
    }

    try {
      const weather = await weatherApiClient.getCurrentWeather(city);
      if (!weather) {
        return telegramApiClient.sendMessage(
          chatId,
          "Не нашёл такой город. Проверь название и попробуй ещё раз.",
        );
      }

      let condition = "переменная облачность";
      if (weather.weatherCode === 0) condition = "ясно";
      if (weather.weatherCode === 1 || weather.weatherCode === 2)
        condition = "малооблачно";
      if (weather.weatherCode === 3) condition = "облачно";
      if (weather.weatherCode === 45 || weather.weatherCode === 48)
        condition = "туман";
      if (
        [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(
          weather.weatherCode,
        )
      ) {
        condition = "дождь";
      }

      if ([71, 73, 75, 77, 85, 86].includes(weather.weatherCode))
        condition = "снег";

      if ([95, 96, 99].includes(weather.weatherCode)) condition = "гроза";

      const location = weather.country
        ? `${weather.city}, ${weather.country}`
        : weather.city;

      const text = [
        `Погода в ${location}: ${weather.temperature}°C, ${condition}.`,
        `Ощущается как ${weather.feelsLike}°C, ветер ${weather.windSpeed} км/ч.`,
      ].join("\n");

      return telegramApiClient.sendMessage(chatId, text);
    } catch {
      return telegramApiClient.sendMessage(
        chatId,
        "Сервис погоды временно недоступен. Попробуй позже.",
      );
    }
  },
};
