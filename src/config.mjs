const nodeEnv = process.env.NODE_ENV ?? "development";
const developmentPublicUrl =
  "https://tested-clicking-foot-tone.trycloudflare.com";

export const config = {
  PORT: process.env.PORT?.trim() || 3002,
  PUBLIC_URL:
    nodeEnv === "development" ? developmentPublicUrl : process.env.PUBLIC_URL,
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
};

export const validateConfig = (settings = config) => {
  const missing = [
    "PUBLIC_URL",
    "TELEGRAM_BOT_TOKEN",
    "TELEGRAM_WEBHOOK_SECRET",
  ].filter((key) => typeof settings[key] !== "string" || !settings[key].trim());

  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }

  let publicUrl;
  try {
    publicUrl = new URL(settings.PUBLIC_URL);
  } catch {
    throw new Error("PUBLIC_URL must be a valid HTTPS URL");
  }

  if (publicUrl.protocol !== "https:") {
    throw new Error("PUBLIC_URL must use HTTPS");
  }

  return settings;
};
