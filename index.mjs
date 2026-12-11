import { serve } from "@hono/node-server";
import { telegramApiClient } from "./src/adapters/telegram-api-client.mjs";
import { telegramMessageRouter } from "./src/presentation/telegram-message-router.mjs";

const port = Number(process.env.PORT ?? 3002);

serve({ fetch: telegramMessageRouter.fetch, port }, (serverInfo) => {
  console.log(
    `Telegram webhook server listening on http://localhost:${serverInfo.port}`,
  );

  const CLOUDFLARE_TUNNEL_URL =
    "https://excellence-wesley-pepper-betting.trycloudflare.com";

  const webhookUrl = `${CLOUDFLARE_TUNNEL_URL}/telegram-webhook/${process.env.TELEGRAM_WEBHOOK_SECRET}`;

  if (!process.env.TELEGRAM_WEBHOOK_SECRET) {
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
