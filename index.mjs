import { serve } from "@hono/node-server";
import { config } from "./src/config.mjs";
import { telegramApiClient } from "./src/adapters/telegram-api-client.mjs";
import { telegramMessageRouter } from "./src/presentation/telegram-message-router.mjs";

const port = Number(config.PORT);

serve({ fetch: telegramMessageRouter.fetch, port }, (serverInfo) => {
  console.log(
    `Telegram webhook server listening on http://localhost:${serverInfo.port}`,
  );

  const webhookUrl = `${config.PUBLIC_URL}/telegram-webhook/${config.TELEGRAM_WEBHOOK_SECRET}`;

  if (!config.TELEGRAM_WEBHOOK_SECRET) {
    console.error(
      "Set TELEGRAM_WEBHOOK_SECRET in .env to register the webhook.",
    );
    return;
  }

  telegramApiClient
    .setWebhook(webhookUrl)
    .then(() => console.log("Telegram webhook registered."))
    .catch(() =>
      console.error(
        "Webhook registration failed. Check the tunnel URL, Telegram token, and network.",
      ),
    );
});
