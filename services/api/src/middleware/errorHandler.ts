import type { FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { HttpError } from "../domain/httpError.js";

export function registerErrorHandler(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    return reply.code(404).send({
      error: { code: "not_found", message: `No route ${request.method} ${request.url}` },
    });
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      const body: { error: { code: string; message: string; details?: unknown } } = {
        error: { code: error.code, message: error.message },
      };
      if (error.details !== undefined) body.error.details = error.details;
      return reply.code(error.statusCode).send(body);
    }
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: {
          code: "validation_error",
          message: "Invalid request",
          details: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      });
    }
    const statusCode =
      typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 500;
    if (statusCode >= 400 && statusCode < 500) {
      const message = error instanceof Error ? error.message : "Bad request";
      return reply.code(statusCode).send({
        error: { code: "bad_request", message },
      });
    }
    request.log.error(error);
    return reply.code(500).send({ error: { code: "internal_error", message: "Internal error" } });
  });
}
