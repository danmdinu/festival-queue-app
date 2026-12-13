import { describe, expect, it } from "vitest";
import { assessQueue, cashlessMatchesCapture } from "../src/domain/waitTimeEngine.js";

describe("waitTimeEngine", () => {
  it("uses the measured stand rate on day 1 when no cashless batch exists", () => {
    const result = assessQueue({ measuredServiceRatePerMin: 1.6, headCount: 36, cashless: null });
    expect(result).toMatchObject({
      estimatedWaitMin: 22.5,
      effectiveServiceRatePerMin: 1.6,
      estimationSource: "service_rate_day1",
      rateSource: "measured",
      blendWeight: 0,
      observedRatePerMin: null,
    });
  });

  it("returns zero wait for an empty queue", () => {
    const result = assessQueue({ measuredServiceRatePerMin: 2, headCount: 0, cashless: null });
    expect(result.estimatedWaitMin).toBe(0);
    expect(result.rateSource).toBe("measured");
  });

  it("keeps the measured rate when the cashless sample is too small", () => {
    const end = new Date("2026-08-01T18:10:00.000Z");
    const start = new Date(end.getTime() - 60_000);
    const result = assessQueue({
      measuredServiceRatePerMin: 1.6,
      headCount: 36,
      cashless: { servedCount: 3, windowStart: start, windowEnd: end },
    });
    expect(result.rateSource).toBe("measured");
    expect(result.estimatedWaitMin).toBe(22.5);
  });

  it("blends organizer cashless throughput into the measured rate", () => {
    const end = new Date("2026-08-01T18:10:00.000Z");
    const start = new Date(end.getTime() - 60_000);
    const result = assessQueue({
      measuredServiceRatePerMin: 1.6,
      headCount: 36,
      cashless: { servedCount: 4, windowStart: start, windowEnd: end },
    });
    expect(result.estimationSource).toBe("cashless_calibrated");
    expect(result.rateSource).toBe("cashless");
    expect(result.observedRatePerMin).toBe(4);
    expect(result.blendWeight).toBe(0.1);
    expect(result.effectiveServiceRatePerMin).toBe(1.84);
    expect(result.estimatedWaitMin).toBe(19.6);
    expect(result.effectiveServiceRatePerMin).toBeGreaterThan(1.6);
    expect(result.effectiveServiceRatePerMin).toBeLessThan(4);
  });

  it("lets a large cashless sample move the rate most of the way to observed throughput", () => {
    const end = new Date("2026-08-01T18:00:00.000Z");
    const start = new Date(end.getTime() - 15 * 60_000);
    const result = assessQueue({
      measuredServiceRatePerMin: 2,
      headCount: 24,
      cashless: { servedCount: 90, windowStart: start, windowEnd: end },
    });
    expect(result.rateSource).toBe("cashless");
    expect(result.blendWeight).toBe(0.75);
    expect(result.effectiveServiceRatePerMin).toBe(5);
    expect(result.estimatedWaitMin).toBe(4.8);
  });

  it("ignores an observed rate that is far outside the measured stand", () => {
    const end = new Date("2026-08-01T18:10:00.000Z");
    const start = new Date(end.getTime() - 60_000);
    const result = assessQueue({
      measuredServiceRatePerMin: 1.6,
      headCount: 36,
      cashless: { servedCount: 40, windowStart: start, windowEnd: end },
    });
    expect(result.rateSource).toBe("measured");
    expect(result.estimatedWaitMin).toBe(22.5);
    expect(result.observedRatePerMin).toBe(40);
  });

  it("treats a cashless window that ended long before the snapshot as inactive", () => {
    const captured = new Date("2026-08-01T18:10:00.000Z");
    const stale = new Date(captured.getTime() - 45 * 60_000);
    expect(cashlessMatchesCapture(stale, captured)).toBe(false);
    expect(cashlessMatchesCapture(captured, captured)).toBe(true);
  });
});
