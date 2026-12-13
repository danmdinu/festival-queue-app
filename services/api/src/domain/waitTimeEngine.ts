import type { EstimationSource } from "@slownib/db";
import { roundTo } from "./round.js";

/** Ignore cashless batches smaller than this. The documented 60s example sends 4. */
export const CASHLESS_MIN_SERVED = 4;
export const CASHLESS_FULL_WEIGHT_SERVED = 40;
/** Day-1 measured rate always keeps at least 25% of the blend. */
export const CASHLESS_MAX_WEIGHT = 0.75;
export const CASHLESS_MAX_AGE_MS = 30 * 60 * 1000;
export const CASHLESS_FUTURE_SKEW_MS = 2 * 60 * 1000;
const MEASURED_RATE_FLOOR = 0.2;

export type RateSource = "measured" | "cashless";

export type CashlessObservation = {
  servedCount: number;
  windowStart: Date;
  windowEnd: Date;
};

export type WaitAssessment = {
  estimatedWaitMin: number;
  effectiveServiceRatePerMin: number;
  estimationSource: EstimationSource;
  rateSource: RateSource;
  blendWeight: number;
  observedRatePerMin: number | null;
};

export function cashlessMatchesCapture(windowEnd: Date, capturedAt: Date): boolean {
  const end = windowEnd.getTime();
  const captured = capturedAt.getTime();
  return end <= captured + CASHLESS_FUTURE_SKEW_MS && end >= captured - CASHLESS_MAX_AGE_MS;
}

/**
 * Live wait is people in queue divided by the effective service rate.
 * Day 1 uses the measured stand rate with zero POS integration.
 * A centralized cashless batch blends into that rate when the sample is large enough
 * and the observed throughput is not an outlier. The rate is stand-level: open lanes
 * are already inside the measured rate and are not applied again.
 */
export function assessQueue(input: {
  measuredServiceRatePerMin: number;
  headCount: number;
  cashless: CashlessObservation | null;
}): WaitAssessment {
  const measured = input.measuredServiceRatePerMin > 0 ? input.measuredServiceRatePerMin : MEASURED_RATE_FLOOR;
  const dayOne = (observed: number | null): WaitAssessment => ({
    estimatedWaitMin: input.headCount <= 0 ? 0 : roundTo(input.headCount / measured, 1),
    effectiveServiceRatePerMin: roundTo(measured, 2),
    estimationSource: "service_rate_day1",
    rateSource: "measured",
    blendWeight: 0,
    observedRatePerMin: observed === null ? null : roundTo(observed, 2),
  });

  const cashless = input.cashless;
  if (!cashless) return dayOne(null);

  const windowMin = (cashless.windowEnd.getTime() - cashless.windowStart.getTime()) / 60_000;
  if (!(windowMin > 0) || cashless.servedCount < CASHLESS_MIN_SERVED) return dayOne(null);

  const observed = cashless.servedCount / windowMin;
  if (observed > measured * 5 || observed < measured * 0.15) return dayOne(observed);

  const weight = Math.min(CASHLESS_MAX_WEIGHT, cashless.servedCount / CASHLESS_FULL_WEIGHT_SERVED);
  const blended = measured * (1 - weight) + observed * weight;
  return {
    estimatedWaitMin: input.headCount <= 0 ? 0 : roundTo(input.headCount / blended, 1),
    effectiveServiceRatePerMin: roundTo(blended, 2),
    estimationSource: "cashless_calibrated",
    rateSource: "cashless",
    blendWeight: roundTo(weight, 2),
    observedRatePerMin: roundTo(observed, 2),
  };
}
