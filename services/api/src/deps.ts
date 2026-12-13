import type { Repositories } from "@slownib/db";
import type { AppConfig } from "./config/env.js";
import type { QueueHub } from "./ws/hub.js";
import type { LiveQueueDto } from "./services/liveQueue.js";

export type AppDeps = {
  config: AppConfig;
  repos: Repositories;
  hub: QueueHub<LiveQueueDto>;
  clock: () => Date;
};
