const commandList = [
  "Рад буду помочь, выбери команду:",
  "/start - приветствие",
  "/convert <сумма> <из валюты> <в валюту> - конвертация, например /convert 100 USD EUR",
  "/weather <город> - погода сейчас, например /weather Минск",
  "/joke [категория] - шутка, например /joke programming",
  "/dog - случайное фото собаки",
].join("\n");

const jokeHint = "Формат: /joke или /joke <категория>\nНапример: /joke programming";

const weatherCondition = (code) => {
  if (code === 0) return "ясно";
  if (code === 1 || code === 2) return "малооблачно";
  if (code === 3) return "облачно";
  if (code === 45 || code === 48) return "туман";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "дождь";
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "снег";
  if ([95, 96, 99].includes(code)) return "гроза";
  return "переменная облачность";
};

const presentConversion = ({ amountText, amount, baseCurrency, quoteCurrency, rate }) => {
  const convertedAmount = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(amount * rate);
  const enteredDecimals = amountText.split(/[.,]/)[1]?.length ?? 0;
  const formattedAmount = amount.toFixed(Math.max(2, enteredDecimals));

  return {
    method: "sendMessage",
    text: `${formattedAmount} ${baseCurrency} = ${convertedAmount} ${quoteCurrency} (курс: ${rate})`,
    fallbackText: "Сервис курсов валют временно недоступен. Попробуй позже.",
  };
};

const presentWeather = ({ weather }) => {
  const location = weather.country
    ? `${weather.city}, ${weather.country}`
    : weather.city;
  const text = [
    `Погода в ${location}: ${weather.temperature}°C, ${weatherCondition(weather.weatherCode)}.`,
    `Ощущается как ${weather.feelsLike}°C, ветер ${weather.windSpeed} км/ч.`,
  ].join("\n");
  return { method: "sendMessage", text };
};

export const telegramResponsePresenter = {
  present(result) {
    switch (result?.type) {
      case "start":
        return {
          method: "sendMessage",
          text: [
            "👋 Привет! Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.",
            "Попробуй, например:",
            "/convert 100 USD EUR",
            "/weather Минск",
            "/joke programming",
            "/dog",
          ].join("\n"),
        };
      case "commands":
        return { method: "sendMessage", text: commandList };
      case "convert.invalid-arguments":
        return {
          method: "sendMessage",
          text: "Использование: /convert \nСумма должна быть больше нуля, коды валют — по 3 буквы.",
        };
      case "convert.result":
        return presentConversion(result);
      case "convert.currency-not-found":
        return {
          method: "sendMessage",
          text: "Не удалось найти одну из валют. Проверь трёхбуквенные коды и попробуй ещё раз.",
        };
      case "convert.service-unavailable":
        return {
          method: "sendMessage",
          text: "Сервис курсов валют временно недоступен. Попробуй позже.",
        };
      case "weather.invalid-arguments":
        return {
          method: "sendMessage",
          text: "Использование: /weather \nУкажи название города (не более 100 символов).",
        };
      case "weather.not-found":
        return {
          method: "sendMessage",
          text: "Не нашёл такой город. Проверь название и попробуй ещё раз.",
        };
      case "weather.current":
        return presentWeather(result);
      case "weather.service-unavailable":
        return {
          method: "sendMessage",
          text: "Сервис погоды временно недоступен. Попробуй позже.",
        };
      case "joke.invalid-arguments":
        return {
          method: "sendMessage",
          text: `🤔 Не понял запрос.\n${jokeHint}`,
        };
      case "joke.category-not-found":
        return {
          method: "sendMessage",
          text: `❌ Не нашёл шуток в категории «${result.category}».\n${jokeHint}`,
        };
      case "joke.service-unavailable":
        return {
          method: "sendMessage",
          text: "⚠️ Сервис шуток сейчас недоступен, попробуй позже.",
        };
      case "joke.single":
        return { method: "sendMessage", text: result.joke };
      case "joke.twopart":
        return { method: "sendMessage", text: `${result.setup}\n\n${result.delivery}` };
      case "dog.service-unavailable":
        return {
          method: "sendMessage",
          text: "⚠️ Сервис с фото собак сейчас недоступен, попробуй позже.",
        };
      case "dog.photo":
        return {
          method: "sendPhoto",
          photo: result.photoUrl,
          fallbackText: "⚠️ Не получилось отправить фото, попробуй ещё раз.",
        };
      default:
        throw new Error(`Unsupported Telegram response type: ${result?.type}`);
    }
  },
};
