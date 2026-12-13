import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { AlertStatus } from "@slownib/db";
import { HttpError } from "../domain/httpError.js";
import type { AppDeps } from "../deps.js";
import { parseOrThrow } from "../middleware/parse.js";
import { acknowledgeAlert, listAlerts } from "../services/alerts.js";

const querySchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved", "all"]).optional(),
});

export function registerAlertRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.get("/api/v1/alerts", async (request) => {
    const query = parseOrThrow(querySchema, request.query);
    const status: AlertStatus | "all" = query.status ?? "open";
    const data = await listAlerts(deps, status);
    return { data };
  });

  app.patch("/api/v1/alerts/:id/ack", async (request) => {
    const params = parseOrThrow(z.object({ id: z.string().min(1) }), request.params);
    const alert = await acknowledgeAlert(deps, params.id);
    if (!alert) throw new HttpError(404, "alert_not_found", `Unknown alert ${params.id}`);
    return alert;
  });
}
