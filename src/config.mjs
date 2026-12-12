const nodeEnv = process.env.NODE_ENV ?? "development";
const developmentPublicUrl = "https://rarely-minutes-luxury-rosa.trycloudflare.com";

export const config = {
  PORT: process.env.PORT ?? 3002,
  PUBLIC_URL: nodeEnv === "development" ? developmentPublicUrl : process.env.PUBLIC_URL,
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
};
