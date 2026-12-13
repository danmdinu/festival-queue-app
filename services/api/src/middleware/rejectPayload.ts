import { HttpError } from "../domain/httpError.js";

const FORBIDDEN_KEY =
  /(image|video|frame|face|biometric|embedding|base64|wristband|email|phone|vendor_id|pos_id|card_pan|guest_id|person_id)/i;

const MEDIA_VALUE = /data:(image|video)\//i;

function forbiddenKeys(value: unknown, found: string[]): void {
  if (Array.isArray(value)) {
    for (const item of value) forbiddenKeys(item, found);
    return;
  }
  if (!value || typeof value !== "object") {
    if (typeof value === "string" && MEDIA_VALUE.test(value)) found.push("inline media");
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    if (FORBIDDEN_KEY.test(key)) found.push(key);
    forbiddenKeys(nested, found);
  }
}

/** Vision and cashless bodies are counts and ids. Frames and guest identifiers are refused. */
export function assertNoForbiddenPayload(body: unknown): void {
  const found: string[] = [];
  forbiddenKeys(body, found);
  if (found.length === 0) return;
  throw new HttpError(
    400,
    "rejected_payload",
    "Image, video, and PII fields are not accepted",
    [...new Set(found)],
  );
}
