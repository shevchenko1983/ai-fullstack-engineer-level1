import { serve } from "@hono/node-server";
import { config, validateConfig } from "./src/config.mjs";
import { telegramApiClient } from "./src/adapters/telegram-api-client.mjs";
import { telegramMessageRouter } from "./src/presentation/telegram-message-router.mjs";

validateConfig();

const port = Number(config.PORT);

serve({ fetch: telegramMessageRouter.fetch, port }, (serverInfo) => {
  console.log(
    `Telegram webhook server listening on http://localhost:${serverInfo.port}`,
  );

  telegramApiClient
    .setWebhook(config.PUBLIC_URL)
    .then(() => console.log("Telegram webhook registered."))
    .catch(() =>
      console.error(
        "Webhook registration failed. Check the tunnel URL, Telegram token, and network.",
      ),
    );
});
