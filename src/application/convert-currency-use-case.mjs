import { frankfurterApiClient } from "../adapters/frankfurter-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const convertCurrencyUseCase = {
  async execute(chatId, input = "") {
    const parts = input.trim().split(/\s+/);
    const amountText = parts[0] ?? "";
    const amount = Number(amountText.replace(",", "."));
    const baseCurrency = (parts[1] ?? "").toUpperCase();
    const quoteCurrency = (parts[2] ?? "").toUpperCase();
    const validAmount =
      /^\d+(?:[.,]\d{1,4})?$/.test(amountText) &&
      Number.isFinite(amount) &&
      amount > 0 &&
      amount <= 1_000_000_000_000;

    const validCurrencies =
      /^[A-Z]{3}$/.test(baseCurrency) &&
      /^[A-Z]{3}$/.test(quoteCurrency) &&
      parts.length === 3;

    if (!validAmount || !validCurrencies) {
      return telegramApiClient.sendMessage(
        chatId,
        "Использование: /convert \nСумма должна быть больше нуля, коды валют — по 3 буквы.",
      );
    }

    try {
      const rate =
        baseCurrency === quoteCurrency
          ? 1
          : await frankfurterApiClient.getRate(baseCurrency, quoteCurrency);

      const convertedAmount = new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        useGrouping: false,
      }).format(amount * rate);

      const enteredDecimals = amountText.split(/[.,]/)[1]?.length ?? 0;
      const formattedAmount = amount.toFixed(Math.max(2, enteredDecimals));

      return telegramApiClient.sendMessage(
        chatId,
        `${formattedAmount} ${baseCurrency} = ${convertedAmount} ${quoteCurrency} (курс: ${rate})`,
      );
    } catch (error) {
      const message =
        error.message === "CURRENCY_NOT_FOUND"
          ? "Не удалось найти одну из валют. Проверь трёхбуквенные коды и попробуй ещё раз."
          : "Сервис курсов валют временно недоступен. Попробуй позже.";

      return telegramApiClient.sendMessage(chatId, message);
    }
  },
};
