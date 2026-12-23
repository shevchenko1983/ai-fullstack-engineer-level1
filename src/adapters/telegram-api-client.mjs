import { config } from "../config.mjs";

export const telegramApiClient = {
  async request(method, payload) {
    const response = await fetch(
      `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/${method}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      throw new Error(`Telegram API returned HTTP ${response.status}`);
    }

    const result = await response.json();
    if (!result.ok) {
      throw new Error("Telegram API rejected the request");
    }

    return result;
  },

  async sendMessage(chatId, text) {
    return this.request("sendMessage", { chat_id: chatId, text });
  },

  async sendPhoto(chatId, photoUrl) {
    return this.request("sendPhoto", { chat_id: chatId, photo: photoUrl });
  },

  async setWebhook(webHookUrl) {
    const publicUrl = new URL(webHookUrl);
    if (publicUrl.protocol !== "https:") {
      throw new Error("Webhook URL must use HTTPS");
    }

    publicUrl.pathname = "/telegram/webhook";
    publicUrl.search = "";
    publicUrl.hash = "";

    return this.request("setWebhook", {
      url: publicUrl.toString(),
      secret_token: config.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ["message"],
    });
  },
};
