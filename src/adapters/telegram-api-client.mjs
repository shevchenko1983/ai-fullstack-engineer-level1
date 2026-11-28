export const telegramApiClient = {
  async request(method, payload) {
    const response = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`,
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

  async setWebhook(tunnelUrl, secretToken) {
    const publicUrl = new URL(tunnelUrl);

    if (publicUrl.protocol !== "https:") {
      throw new Error("The Cloudflare tunnel URL must use HTTPS.");
    }
    if (!secretToken) {
      throw new Error("TELEGRAM_WEBHOOK_SECRET is required.");
    }

    publicUrl.pathname = "/telegram/webhook";
    publicUrl.search = "";
    publicUrl.hash = "";

    return this.request("setWebhook", {
      url: publicUrl.toString(),
      secret_token: secretToken,
      allowed_updates: ["message"],
    });
  },
};
