export const weatherApiClient = {
  async getCurrentWeather(city) {
    const search = new URLSearchParams({
      name: city,
      count: "1",
      language: "en",
      format: "json",
    });

    const searchResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${search}`,
      {
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (!searchResponse.ok) {
      throw new Error("WEATHER_API_UNAVAILABLE");
    }

    const searchResult = await searchResponse.json();
    const location = searchResult.results?.[0];

    if (!location) {
      return null;
    }

    const forecast = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      current:
        "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
      timezone: "auto",
    });

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?${forecast}`,
      {
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (!weatherResponse.ok) {
      throw new Error("WEATHER_API_UNAVAILABLE");
    }

    const weatherResult = await weatherResponse.json();
    if (!weatherResult.current) {
      throw new Error("WEATHER_API_UNAVAILABLE");
    }

    return {
      city: location.name,
      country: location.country,
      temperature: weatherResult.current.temperature_2m,
      feelsLike: weatherResult.current.apparent_temperature,
      weatherCode: weatherResult.current.weather_code,
      windSpeed: weatherResult.current.wind_speed_10m,
    };
  },
};
