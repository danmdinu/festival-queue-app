import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import { applyMigrations, createRepositories, seedAll, type Repositories } from "@slownib/db";
import Fastify, { type FastifyInstance } from "fastify";
import { loadConfig, type AppConfig } from "./config/env.js";
import type { AppDeps } from "./deps.js";
import { registerErrorHandler } from "./middleware/errorHandler.js";
import { registerRequestId } from "./middleware/requestId.js";
import { openApiSpec } from "./openapi/spec.js";
import { registerAlertRoutes } from "./routes/alerts.js";
import { registerCashlessRoutes } from "./routes/cashless.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerPointRoutes } from "./routes/points.js";
import { registerQueueRoutes } from "./routes/queues.js";
import { registerRecommendationRoutes } from "./routes/recommendations.js";
import { registerSnapshotRoutes } from "./routes/snapshots.js";
import { reconcileAll } from "./services/alerts.js";
import type { LiveQueueDto } from "./services/liveQueue.js";
import { QueueHub } from "./ws/hub.js";
import { registerQueueStreams } from "./ws/queueStream.js";

export type CreateAppOptions = {
  config?: AppConfig;
  repos?: Repositories;
  seed?: boolean;
  resetTelemetry?: boolean;
  migrate?: boolean;
  logger?: boolean;
  clock?: () => Date;
};

async function openRepositories(config: AppConfig, migrate: boolean | undefined): Promise<Repositories> {
  const shouldMigrate = migrate ?? (Boolean(config.databaseUrl) && config.migrateOnBoot);
  if (config.databaseUrl && shouldMigrate) await applyMigrations(config.databaseUrl);
  return createRepositories(config.databaseUrl);
}

export async function createApp(options: CreateAppOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig();
  const repos = options.repos ?? (await openRepositories(config, options.migrate));
  const deps: AppDeps = {
    config,
    repos,
    hub: new QueueHub<LiveQueueDto>(),
    clock: options.clock ?? (() => new Date()),
  };
  const shouldSeed =
    options.seed !== undefined ? options.seed : options.repos ? false : config.seedOnBoot || !config.databaseUrl;
  if (shouldSeed) {
    await seedAll(repos, { resetTelemetry: options.resetTelemetry ?? false });
    await reconcileAll(deps);
  }

  const app = Fastify({
    logger: options.logger === false ? false : { level: config.logLevel },
    genReqId: (request) => {
      const header = request.headers["x-request-id"];
      return typeof header === "string" && header.length > 0 ? header : randomUUID();
    },
    bodyLimit: 1024 * 1024,
  });

  const origin = config.corsOrigin === "*" ? true : config.corsOrigin.split(",").map((item) => item.trim());
  await app.register(cors, {
    origin,
    methods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Ingest-Token", "X-Request-Id"],
    exposedHeaders: ["x-request-id"],
  });

  registerRequestId(app);
  registerErrorHandler(app);
  registerHealthRoutes(app, deps);
  registerPointRoutes(app, deps);
  registerQueueRoutes(app, deps);
  registerRecommendationRoutes(app, deps);
  registerSnapshotRoutes(app, deps);
  registerCashlessRoutes(app, deps);
  registerAlertRoutes(app, deps);
  app.get("/api/v1/openapi.json", async () => openApiSpec);
  await registerQueueStreams(app, deps);

  app.addHook("onClose", async () => {
    await repos.close();
  });
  return app;
}
