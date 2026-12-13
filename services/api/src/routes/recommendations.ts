import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { HttpError } from "../domain/httpError.js";
import type { AppDeps } from "../deps.js";
import { parseOrThrow } from "../middleware/parse.js";
import { recommendForPoint } from "../services/recommendations.js";

const querySchema = z.object({
  pointId: z.string().min(1).optional(),
  standId: z.string().min(1).optional(),
  lat: z.coerce.number().gte(-90).lte(90).optional(),
  lng: z.coerce.number().gte(-180).lte(180).optional(),
});

export function registerRecommendationRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.get("/api/v1/recommendations", async (request) => {
    const query = parseOrThrow(querySchema, request.query);
    const pointId = query.pointId ?? query.standId;
    if (!pointId) throw new HttpError(400, "validation_error", "pointId is required");
    if (query.pointId && query.standId && query.pointId !== query.standId) {
      throw new HttpError(400, "validation_error", "pointId and standId must match");
    }
    if ((query.lat === undefined) !== (query.lng === undefined)) {
      throw new HttpError(400, "validation_error", "lat and lng must be provided together");
    }
    return recommendForPoint(deps, { pointId, latitude: query.lat, longitude: query.lng });
  });
}
