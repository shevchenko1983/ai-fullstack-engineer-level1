export const frankfurterApiClient = {
  async getRate(baseCurrency, quoteCurrency) {
    const query = new URLSearchParams({
      base: baseCurrency,
      symbols: quoteCurrency,
    });

    const response = await fetch(
      `https://api.frankfurter.dev/v1/latest?${query}`,
      {
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (response.status === 404) {
      throw new Error("CURRENCY_NOT_FOUND");
    }
    if (!response.ok) {
      throw new Error("CURRENCY_API_UNAVAILABLE");
    }

    const result = await response.json();
    const rate = result.rates?.[quoteCurrency];

    if (!Number.isFinite(rate)) {
      throw new Error("CURRENCY_NOT_FOUND");
    }

    return rate;
  },
};
