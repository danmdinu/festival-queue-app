import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../deps.js";

export function registerHealthRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.get("/health", async (_request, reply) => {
    try {
      await deps.repos.ping();
      return {
        status: "ok",
        service: "slownib-api",
        database: deps.repos.mode,
        time: deps.clock().toISOString(),
      };
    } catch {
      return reply.code(503).send({
        status: "degraded",
        service: "slownib-api",
        database: deps.repos.mode,
        time: deps.clock().toISOString(),
      });
    }
  });
}
