import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../deps.js";
import { parseCashlessBody } from "../domain/telemetry.js";
import { assertIngestAuth } from "../middleware/ingestAuth.js";
import { assertNoForbiddenPayload } from "../middleware/rejectPayload.js";
import { ingestCashless } from "../services/ingest.js";

export function registerCashlessRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.post("/api/v1/cashless/events", { bodyLimit: 8 * 1024 }, async (request, reply) => {
    assertIngestAuth(deps.config, request);
    assertNoForbiddenPayload(request.body);
    const body = parseCashlessBody(request.body);
    const result = await ingestCashless(deps, body);
    return reply.code(result.idempotent ? 200 : 201).send(result);
  });
}
