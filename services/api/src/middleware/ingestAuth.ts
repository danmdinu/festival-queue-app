import { timingSafeEqual } from "node:crypto";
import type { FastifyRequest } from "fastify";
import type { AppConfig } from "../config/env.js";
import { HttpError } from "../domain/httpError.js";

function readPresentedToken(request: FastifyRequest): string | undefined {
  const header = request.headers["x-ingest-token"];
  if (typeof header === "string" && header.length > 0) return header;
  const authorization = request.headers.authorization;
  if (authorization?.startsWith("Bearer ")) return authorization.slice("Bearer ".length);
  return undefined;
}

function tokensMatch(expected: string, presented: string): boolean {
  const left = Buffer.from(expected);
  const right = Buffer.from(presented);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function assertIngestAuth(config: AppConfig, request: FastifyRequest): void {
  if (!config.ingestToken) {
    throw new HttpError(401, "unauthorized", "INGEST_TOKEN is not configured");
  }
  const presented = readPresentedToken(request);
  if (!presented || !tokensMatch(config.ingestToken, presented)) {
    throw new HttpError(401, "unauthorized", "Invalid ingest token");
  }
}
