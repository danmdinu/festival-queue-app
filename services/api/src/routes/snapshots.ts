import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../deps.js";
import { parseSnapshotBody } from "../domain/telemetry.js";
import { assertIngestAuth } from "../middleware/ingestAuth.js";
import { assertNoForbiddenPayload } from "../middleware/rejectPayload.js";
import { ingestSnapshot } from "../services/ingest.js";

export function registerSnapshotRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.post("/api/v1/snapshots/ingest", { bodyLimit: 8 * 1024 }, async (request, reply) => {
    assertIngestAuth(deps.config, request);
    assertNoForbiddenPayload(request.body);
    const body = parseSnapshotBody(request.body);
    const result = await ingestSnapshot(deps, body);
    request.log.info(
      { point_id: result.snapshot.point_id, head_count: result.snapshot.head_count, wait_minutes: result.snapshot.wait_minutes },
      "snapshot ingested",
    );
    return reply.code(201).send(result);
  });
}
