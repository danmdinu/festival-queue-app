import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../deps.js";
import { buildLiveBoard } from "../services/liveQueue.js";
import { pipeQueueSse } from "../ws/queueStream.js";

export function registerQueueRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.get("/api/v1/queues/live", async (request, reply) => {
    const accept = request.headers.accept ?? "";
    if (accept.includes("text/event-stream")) {
      await pipeQueueSse(request, reply, deps);
      return;
    }
    reply.header("cache-control", "no-store");
    const data = await buildLiveBoard(deps);
    return { generated_at: deps.clock().toISOString(), data };
  });
}
