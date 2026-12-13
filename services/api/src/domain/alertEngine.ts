import type { AlertDraft, AlertKind, AlertSeverity, PointCategory } from "@slownib/db";
import { roundTo } from "./round.js";

export const SURGE_HEAD_COUNT = 40;
export const SURGE_DENSITY = 0.85;
export const SURGE_CRITICAL_HEAD_COUNT = 80;

export type AlertPoint = {
  id: string;
  name: string;
  category: PointCategory;
  subcategory: string;
  zone: string;
  openLanes: number;
  waitWarningMin: number;
  waitCriticalMin: number;
};

export type AlertAlternative = {
  name: string;
  totalMinutes: number;
};

function severityFor(waitMin: number, perPost: number, point: AlertPoint): AlertSeverity | null {
  if (waitMin >= point.waitCriticalMin || perPost >= point.waitCriticalMin) return "critical";
  if (waitMin >= point.waitWarningMin || perPost >= point.waitWarningMin) return "warning";
  return null;
}

function recommendedAction(point: AlertPoint, alternative: AlertAlternative | null): string {
  const redirect = alternative
    ? `Redirect guests to ${alternative.name} (about ${alternative.totalMinutes} min total).`
    : "No faster stand is close enough to redirect guests.";
  if (point.category === "food" || point.category === "bar") {
    return `Staff +1 and open a window at ${point.name}. ${redirect}`;
  }
  if (point.category === "entry") {
    return `Open an additional gate at ${point.name}. ${redirect}`;
  }
  if (point.subcategory === "toalete") {
    return `Send 1 cleaner to ${point.name}. ${redirect}`;
  }
  return `Send 1 extra staff member to ${point.name}. ${redirect}`;
}

function draft(
  point: AlertPoint,
  kind: AlertKind,
  severity: AlertSeverity,
  title: string,
  message: string,
  headCount: number,
  estimatedWaitMin: number,
  alternative: AlertAlternative | null,
): AlertDraft {
  return {
    pointId: point.id,
    kind,
    severity,
    title,
    message,
    recommendedAction: recommendedAction(point, alternative),
    headCount,
    estimatedWaitMin: roundTo(estimatedWaitMin, 1),
  };
}

/** Threshold breaches for Nibi · Organizer: wait, people per open post, and crowd surge. */
export function detectAlerts(input: {
  point: AlertPoint;
  headCount: number;
  densityScore: number;
  estimatedWaitMin: number;
  alternative: AlertAlternative | null;
}): AlertDraft[] {
  const perPost = input.headCount / Math.max(1, input.point.openLanes);
  const perPostLabel = roundTo(perPost, 1);
  const waitLabel = roundTo(input.estimatedWaitMin, 1);
  const message =
    `${input.headCount} people at ${input.point.name} (${input.point.zone}), ` +
    `${perPostLabel} per open post. Estimated wait ${waitLabel} min.`;
  const alerts: AlertDraft[] = [];
  const waitSeverity = severityFor(input.estimatedWaitMin, perPost, input.point);
  if (waitSeverity) {
    alerts.push(
      draft(
        input.point,
        "wait_threshold",
        waitSeverity,
        `Wait ${waitLabel} min · ${input.point.name}`,
        message,
        input.headCount,
        input.estimatedWaitMin,
        input.alternative,
      ),
    );
  }

  if (input.headCount >= SURGE_HEAD_COUNT && input.densityScore >= SURGE_DENSITY) {
    const surgeSeverity: AlertSeverity =
      input.headCount >= SURGE_CRITICAL_HEAD_COUNT || waitSeverity === "critical" ? "critical" : "warning";
    alerts.push(
      draft(
        input.point,
        "crowd_surge",
        surgeSeverity,
        `Crowd surge · ${input.point.name}`,
        message,
        input.headCount,
        input.estimatedWaitMin,
        input.alternative,
      ),
    );
  }

  return alerts;
}
