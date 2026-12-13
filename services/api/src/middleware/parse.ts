import type { ZodType } from "zod";
import { HttpError } from "../domain/httpError.js";

export function parseOrThrow<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new HttpError(
    400,
    "validation_error",
    "Invalid request",
    result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
  );
}
