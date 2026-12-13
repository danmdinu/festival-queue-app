import { describe, expect, it } from "vitest";
import { detectAlerts, type AlertPoint } from "../src/domain/alertEngine.js";

const pizza: AlertPoint = {
  id: "food-pizzamafia",
  name: "Pizza Mafia · Music Spot",
  category: "food",
  subcategory: "stand",
  zone: "Music Spot",
  openLanes: 2,
  waitWarningMin: 12,
  waitCriticalMin: 20,
};

describe("alertEngine", () => {
  it("stays quiet under the wait and surge thresholds", () => {
    expect(
      detectAlerts({
        point: pizza,
        headCount: 10,
        densityScore: 0.2,
        estimatedWaitMin: 11.9,
        alternative: null,
      }),
    ).toEqual([]);
  });

  it("opens a warning at the 12 minute threshold", () => {
    const alerts = detectAlerts({
      point: pizza,
      headCount: 10,
      densityScore: 0.2,
      estimatedWaitMin: 12,
      alternative: null,
    });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ kind: "wait_threshold", severity: "warning" });
  });

  it("marks a 20 minute wait critical and tells the organizer to staff, open a window, and redirect", () => {
    const alerts = detectAlerts({
      point: pizza,
      headCount: 36,
      densityScore: 0.72,
      estimatedWaitMin: 22.5,
      alternative: { name: "Music Spot · Food", totalMinutes: 6.2 },
    });
    expect(alerts.map((alert) => alert.kind)).toEqual(["wait_threshold"]);
    expect(alerts[0]?.severity).toBe("critical");
    expect(alerts[0]?.recommendedAction).toContain("Staff +1");
    expect(alerts[0]?.recommendedAction).toContain("open a window");
    expect(alerts[0]?.recommendedAction).toContain("Redirect guests to Music Spot · Food");
  });

  it("raises a crowd surge when the queue is dense even if service is fast", () => {
    const gate: AlertPoint = {
      id: "gate-est",
      name: "Acces Food Corner Est",
      category: "entry",
      subcategory: "poarta",
      zone: "Food Corner Est",
      openLanes: 10,
      waitWarningMin: 12,
      waitCriticalMin: 20,
    };
    const warning = detectAlerts({
      point: gate,
      headCount: 40,
      densityScore: 0.9,
      estimatedWaitMin: 2,
      alternative: null,
    });
    expect(warning.map((alert) => alert.kind)).toEqual(["crowd_surge"]);
    expect(warning[0]?.severity).toBe("warning");
    expect(warning[0]?.recommendedAction).toContain("additional gate");

    const critical = detectAlerts({
      point: gate,
      headCount: 80,
      densityScore: 0.95,
      estimatedWaitMin: 2,
      alternative: null,
    });
    expect(critical.find((alert) => alert.kind === "crowd_surge")?.severity).toBe("critical");
  });

  it("sends a cleaner when a toilet block breaches", () => {
    const toilets: AlertPoint = {
      id: "wc-arena",
      name: "Toalete NIBIRU Arena",
      category: "utilities",
      subcategory: "toalete",
      zone: "NIBIRU Arena",
      openLanes: 2,
      waitWarningMin: 12,
      waitCriticalMin: 20,
    };
    const alerts = detectAlerts({
      point: toilets,
      headCount: 40,
      densityScore: 0.8,
      estimatedWaitMin: 20,
      alternative: { name: "Toalete Berăria Nibiru", totalMinutes: 4 },
    });
    expect(alerts[0]?.recommendedAction).toContain("cleaner");
    expect(alerts[0]?.recommendedAction).toContain("Redirect guests to Toalete Berăria Nibiru");
  });
});
