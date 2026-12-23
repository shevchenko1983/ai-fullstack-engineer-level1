import { frankfurterApiClient } from "../adapters/frankfurter-api-client.mjs";

export const convertCurrencyUseCase = {
  async execute(input = "") {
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
      return { type: "convert.invalid-arguments" };
    }

    try {
      const rate =
        baseCurrency === quoteCurrency
          ? 1
          : await frankfurterApiClient.getRate(baseCurrency, quoteCurrency);

      return {
        type: "convert.result",
        amountText,
        amount,
        baseCurrency,
        quoteCurrency,
        rate,
      };
    } catch (error) {
      return {
        type:
          error.message === "CURRENCY_NOT_FOUND"
            ? "convert.currency-not-found"
            : "convert.service-unavailable",
      };
    }
  },
};
