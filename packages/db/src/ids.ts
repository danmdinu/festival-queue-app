import { createHash } from "node:crypto";

/** Stable UUID so reseeding the same camera or batch updates one row. */
export function deterministicUuid(key: string): string {
  const hex = createHash("sha256").update(`slownib:${key}`).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `a${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}
