import { loadConfig } from "./config/env.js";
import { createApp } from "./app.js";

const config = loadConfig();
const app = await createApp({ config });

const shutdown = async (signal: string) => {
  app.log.info({ signal }, "shutting down");
  await app.close();
};

process.on("SIGINT", () => {
  void shutdown("SIGINT").then(() => process.exit(0));
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM").then(() => process.exit(0));
});

await app.listen({ port: config.port, host: config.host });
