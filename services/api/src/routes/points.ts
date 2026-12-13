import type { PointCategory } from "@slownib/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { parsePointCategory } from "../domain/categories.js";
import { HttpError } from "../domain/httpError.js";
import type { AppDeps } from "../deps.js";
import { parseOrThrow } from "../middleware/parse.js";
import { listPoints } from "../services/points.js";

const querySchema = z.object({
  category: z.string().min(1).optional(),
  zone: z.string().min(1).optional(),
  walkZone: z.string().min(1).optional(),
  walk_zone: z.string().min(1).optional(),
});

export function registerPointRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.get("/api/v1/points", async (request) => {
    const query = parseOrThrow(querySchema, request.query);
    let category: PointCategory | undefined;
    if (query.category) {
      const parsed = parsePointCategory(query.category);
      if (!parsed) throw new HttpError(400, "validation_error", `Unknown category ${query.category}`);
      category = parsed;
    }
    const walkZone = query.walkZone ?? query.walk_zone;
    const data = await listPoints(deps, { category, zone: query.zone, walkZone });
    return { data };
  });
}
