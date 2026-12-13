import { z } from "zod";
import { HttpError } from "./httpError.js";
import { parseOrThrow } from "../middleware/parse.js";

const isoTime = z.string().datetime({ offset: true });

const userSnapshot = z
  .object({
    camera_id: z.string().min(1).max(64),
    point_id: z.string().min(1).max(64),
    timestamp: isoTime,
    head_count: z.number().int().nonnegative().max(100_000),
    density_score: z.number().finite().min(0).max(1),
    confidence: z.number().finite().min(0).max(1),
  })
  .strict();

const readmeSnapshot = z
  .object({
    camera_id: z.string().min(1).max(64),
    captured_at: isoTime,
    stand_id: z.string().min(1).max(64),
    people_in_queue: z.number().int().nonnegative().max(100_000),
    measured_stand_service_rate: z.number().finite().positive().max(100).optional(),
    density_score: z.number().finite().min(0).max(1).optional(),
    confidence: z.number().finite().min(0).max(1).optional(),
  })
  .strict();

export type NormalizedSnapshot = {
  cameraId: string;
  pointId: string;
  capturedAt: Date;
  headCount: number;
  densityScore: number;
  confidence: number;
};

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "validation_error", "JSON object required");
  }
  return body as Record<string, unknown>;
}

export function parseSnapshotBody(body: unknown): NormalizedSnapshot {
  const record = asRecord(body);
  const userShape = "head_count" in record || "point_id" in record || "timestamp" in record;
  const readmeShape = "people_in_queue" in record || "stand_id" in record || "captured_at" in record;
  if (userShape && readmeShape) {
    throw new HttpError(400, "validation_error", "Use one snapshot contract, not a mix of the two");
  }
  if (userShape) {
    const parsed = parseOrThrow(userSnapshot, body);
    return {
      cameraId: parsed.camera_id,
      pointId: parsed.point_id,
      capturedAt: new Date(parsed.timestamp),
      headCount: parsed.head_count,
      densityScore: parsed.density_score,
      confidence: parsed.confidence,
    };
  }
  if (readmeShape) {
    const parsed = parseOrThrow(readmeSnapshot, body);
    return {
      cameraId: parsed.camera_id,
      pointId: parsed.stand_id,
      capturedAt: new Date(parsed.captured_at),
      headCount: parsed.people_in_queue,
      densityScore: parsed.density_score ?? Math.round(Math.min(1, parsed.people_in_queue / 50) * 100) / 100,
      confidence: parsed.confidence ?? 1,
    };
  }
  throw new HttpError(400, "validation_error", "Unrecognized snapshot payload");
}

const cashlessBody = z
  .object({
    point_id: z.string().min(1).max(64).optional(),
    stand_id: z.string().min(1).max(64).optional(),
    window_start: isoTime.optional(),
    window_end: isoTime.optional(),
    occurred_at: isoTime.optional(),
    window_seconds: z.number().int().positive().max(86_400).optional(),
    transaction_count: z.number().int().nonnegative().optional(),
    served_count: z.number().int().nonnegative().optional(),
    transactions: z.number().int().nonnegative().optional(),
    gross_amount_ron: z.number().finite().nonnegative().max(1_000_000_000).optional(),
    external_batch_id: z.string().min(1).max(80).optional(),
  })
  .strict();

export type NormalizedCashless = {
  pointId: string;
  windowStart: Date;
  windowEnd: Date;
  transactionCount: number;
  servedCount: number;
  grossAmountRon: number | null;
  externalBatchId: string | null;
};

export function parseCashlessBody(body: unknown): NormalizedCashless {
  const parsed = parseOrThrow(cashlessBody, asRecord(body));
  const pointId = parsed.point_id ?? parsed.stand_id;
  if (!pointId) throw new HttpError(400, "validation_error", "point_id or stand_id is required");
  if (parsed.point_id && parsed.stand_id && parsed.point_id !== parsed.stand_id) {
    throw new HttpError(400, "validation_error", "point_id and stand_id must match");
  }

  let windowStart: Date;
  let windowEnd: Date;
  if (parsed.window_start && parsed.window_end) {
    windowStart = new Date(parsed.window_start);
    windowEnd = new Date(parsed.window_end);
  } else if (parsed.occurred_at && parsed.window_seconds) {
    windowEnd = new Date(parsed.occurred_at);
    windowStart = new Date(windowEnd.getTime() - parsed.window_seconds * 1000);
  } else {
    throw new HttpError(
      400,
      "validation_error",
      "Provide window_start and window_end, or occurred_at and window_seconds",
    );
  }
  if (!(windowEnd > windowStart)) {
    throw new HttpError(400, "validation_error", "Cashless window must end after it starts");
  }
  const windowMs = windowEnd.getTime() - windowStart.getTime();
  if (windowMs > 3 * 60 * 60 * 1000) {
    throw new HttpError(400, "validation_error", "Cashless window cannot exceed 3 hours");
  }

  const servedCount = parsed.served_count ?? parsed.transactions;
  const transactionCount = parsed.transaction_count ?? parsed.transactions ?? servedCount;
  if (servedCount === undefined || transactionCount === undefined) {
    throw new HttpError(400, "validation_error", "served_count or transactions is required");
  }
  if (servedCount > transactionCount) {
    throw new HttpError(400, "validation_error", "served_count cannot exceed transaction_count");
  }

  return {
    pointId,
    windowStart,
    windowEnd,
    transactionCount,
    servedCount,
    grossAmountRon: parsed.gross_amount_ron ?? null,
    externalBatchId: parsed.external_batch_id ?? null,
  };
}
