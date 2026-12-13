import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, ingestHeaders, TEST_NOW, TEST_TOKEN } from "./helpers.js";

describe("SlowNib API", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it("reports an in-memory database when DATABASE_URL is unset", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: "ok", service: "slownib-api", database: "memory" });
  });

  it("lists all 60 points and filters by category and zone", async () => {
    const all = await app.inject({ method: "GET", url: "/api/v1/points" });
    expect(all.statusCode).toBe(200);
    expect(all.json().data).toHaveLength(60);

    const food = await app.inject({
      method: "GET",
      url: "/api/v1/points?category=" + encodeURIComponent("food&beverage"),
    });
    expect(food.json().data).toHaveLength(15);
    expect(food.json().data.every((point: { category: string }) => point.category === "food")).toBe(true);

    const music = await app.inject({
      method: "GET",
      url: "/api/v1/points?zone=" + encodeURIComponent("Music Spot"),
    });
    const names = music.json().data.map((point: { name: string }) => point.name);
    expect(names).toContain("Pizza Mafia · Music Spot");
    expect(names).toContain("Music Spot · Food");
  });

  it("returns live waits for every point, longest first, with day-1 and cashless rates", async () => {
    const response = await app.inject({ method: "GET", url: "/api/v1/queues/live" });
    expect(response.statusCode).toBe(200);
    const data = response.json().data as Array<{
      stand_id: string;
      wait_minutes: number;
      people_in_queue: number;
      rate_source: string;
      estimation_source: string;
      measured_stand_service_rate: number;
    }>;
    expect(data).toHaveLength(60);
    const waits = data.map((row) => row.wait_minutes);
    expect(waits).toEqual([...waits].sort((a, b) => b - a));

    const pizza = data.find((row) => row.stand_id === "food-pizzamafia");
    expect(pizza).toMatchObject({
      people_in_queue: 36,
      measured_stand_service_rate: 1.6,
      wait_minutes: 22.5,
      rate_source: "measured",
      estimation_source: "service_rate_day1",
    });

    const kfc = data.find((row) => row.stand_id === "food-kfc");
    expect(kfc?.rate_source).toBe("cashless");
    expect(kfc?.estimation_source).toBe("cashless_calibrated");
    expect(kfc?.wait_minutes).toBeLessThan(12);
  });

  it("recommends Music Spot · Food over the Pizza Mafia queue", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/recommendations?pointId=food-pizzamafia",
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.from_stand_id).toBe("food-pizzamafia");
    expect(body.to_stand_id).toBe("food-music-2");
    expect(body.from_wait_minutes).toBe(22.5);
    expect(body.to_wait_minutes).toBe(6);
    expect(body.reason).toBe("same zone, shorter wait");
    expect(body.recommendations[0].explanation).toContain("min saved");
    expect(body.recommendations[0].minutes_saved).toBeGreaterThan(10);
    expect(body.recommendations.every((item: { category: string }) => item.category === "food")).toBe(true);
  });

  it("recommends other toilets, not water, and other bars, not food", async () => {
    const toilets = await app.inject({ method: "GET", url: "/api/v1/recommendations?pointId=wc-arena" });
    expect(toilets.statusCode).toBe(200);
    expect(toilets.json().recommendations.length).toBeGreaterThan(0);
    expect(
      toilets.json().recommendations.every((item: { subcategory: string }) => item.subcategory === "toalete"),
    ).toBe(true);

    const bars = await app.inject({ method: "GET", url: "/api/v1/recommendations?pointId=bar-arena" });
    expect(bars.json().recommendations.every((item: { category: string }) => item.category === "bar")).toBe(true);
    expect(bars.json().recommendations[0].minutes_saved).toBeGreaterThan(0);
  });

  it("rejects snapshot ingest without the shared token", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      payload: {
        camera_id: "cam-food-pizzamafia",
        point_id: "food-pizzamafia",
        timestamp: TEST_NOW.toISOString(),
        head_count: 10,
        density_score: 0.2,
        confidence: 0.9,
      },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("unauthorized");
  });

  it("ingests a vision count and the stand contract, and refuses images or extra fields", async () => {
    const accepted = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-parc",
        point_id: "food-parc",
        timestamp: TEST_NOW.toISOString(),
        head_count: 4,
        density_score: 0.1,
        confidence: 0.93,
      },
    });
    expect(accepted.statusCode).toBe(201);
    expect(accepted.json().snapshot).toMatchObject({
      stand_id: "food-parc",
      people_in_queue: 4,
      wait_minutes: 2,
      rate_source: "measured",
      estimation_source: "service_rate_day1",
    });

    const readme = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-pizzamafia",
        captured_at: TEST_NOW.toISOString(),
        stand_id: "food-pizzamafia",
        people_in_queue: 36,
        measured_stand_service_rate: 1.6,
      },
    });
    expect(readme.statusCode).toBe(201);
    expect(readme.json().snapshot.wait_minutes).toBe(22.5);
    expect(readme.json().snapshot.rate_source).toBe("measured");

    const image = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-parc",
        point_id: "food-parc",
        timestamp: TEST_NOW.toISOString(),
        head_count: 4,
        density_score: 0.1,
        confidence: 0.9,
        image_base64: "aaaa",
      },
    });
    expect(image.statusCode).toBe(400);
    expect(image.json().error.code).toBe("rejected_payload");

    const extra = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-parc",
        point_id: "food-parc",
        timestamp: TEST_NOW.toISOString(),
        head_count: 4,
        density_score: 0.1,
        confidence: 0.9,
        note: "hello",
      },
    });
    expect(extra.statusCode).toBe(400);
    expect(extra.json().error.code).toBe("validation_error");
  });

  it("rejects a camera that is bound to a different point", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-parc",
        point_id: "food-pizzamafia",
        timestamp: TEST_NOW.toISOString(),
        head_count: 4,
        density_score: 0.1,
        confidence: 0.9,
      },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("camera_point_mismatch");
  });

  it("blends a centralized cashless batch into the next live wait", async () => {
    const posted = await app.inject({
      method: "POST",
      url: "/api/v1/cashless/events",
      headers: { "x-ingest-token": TEST_TOKEN },
      payload: {
        stand_id: "food-pizzamafia",
        occurred_at: TEST_NOW.toISOString(),
        transactions: 4,
        window_seconds: 60,
      },
    });
    expect(posted.statusCode).toBe(201);
    expect(posted.json().batch.source_system).toBe("nibiru-organizer-cashless");

    const vendor = await app.inject({
      method: "POST",
      url: "/api/v1/cashless/events",
      headers: ingestHeaders(),
      payload: {
        stand_id: "food-pizzamafia",
        occurred_at: TEST_NOW.toISOString(),
        transactions: 4,
        window_seconds: 60,
        vendor_id: "pos-12",
      },
    });
    expect(vendor.statusCode).toBe(400);
    expect(vendor.json().error.code).toBe("rejected_payload");

    const snapshot = await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-pizzamafia",
        point_id: "food-pizzamafia",
        timestamp: TEST_NOW.toISOString(),
        head_count: 36,
        density_score: 0.72,
        confidence: 0.9,
      },
    });
    expect(snapshot.statusCode).toBe(201);
    expect(snapshot.json().snapshot.rate_source).toBe("cashless");
    expect(snapshot.json().snapshot.estimation_source).toBe("cashless_calibrated");
    expect(snapshot.json().snapshot.wait_minutes).toBeLessThan(22.5);

    const live = await app.inject({ method: "GET", url: "/api/v1/queues/live" });
    const pizza = live.json().data.find((row: { stand_id: string }) => row.stand_id === "food-pizzamafia");
    expect(pizza.rate_source).toBe("cashless");
    expect(pizza.wait_minutes).toBe(snapshot.json().snapshot.wait_minutes);
  });

  it("acknowledges an organizer alert without opening a duplicate while the queue is still long", async () => {
    const open = await app.inject({ method: "GET", url: "/api/v1/alerts" });
    const pizza = open
      .json()
      .data.find(
        (alert: { point_id: string; kind: string }) =>
          alert.point_id === "food-pizzamafia" && alert.kind === "wait_threshold",
      );
    expect(pizza.severity).toBe("critical");
    expect(pizza.recommended_action).toMatch(/Staff|Redirect|window/);

    const acked = await app.inject({ method: "PATCH", url: `/api/v1/alerts/${pizza.id}/ack` });
    expect(acked.statusCode).toBe(200);
    expect(acked.json().status).toBe("acknowledged");

    const again = await app.inject({ method: "PATCH", url: `/api/v1/alerts/${pizza.id}/ack` });
    expect(again.json().status).toBe("acknowledged");

    await app.inject({
      method: "POST",
      url: "/api/v1/snapshots/ingest",
      headers: ingestHeaders(),
      payload: {
        camera_id: "cam-food-pizzamafia",
        point_id: "food-pizzamafia",
        timestamp: TEST_NOW.toISOString(),
        head_count: 36,
        density_score: 0.72,
        confidence: 0.9,
      },
    });
    const stillOpen = await app.inject({ method: "GET", url: "/api/v1/alerts" });
    expect(
      stillOpen
        .json()
        .data.find(
          (alert: { point_id: string; kind: string }) =>
            alert.point_id === "food-pizzamafia" && alert.kind === "wait_threshold",
        ),
    ).toBeUndefined();

    const missing = await app.inject({ method: "PATCH", url: "/api/v1/alerts/not-an-alert/ack" });
    expect(missing.statusCode).toBe(404);
  });

  it("serves an OpenAPI 3.1 document for the public routes", async () => {
    const response = await app.inject({ method: "GET", url: "/api/v1/openapi.json" });
    expect(response.statusCode).toBe(200);
    const spec = response.json();
    expect(spec.openapi).toBe("3.1.0");
    for (const path of [
      "/health",
      "/api/v1/points",
      "/api/v1/queues/live",
      "/api/v1/stream/queues",
      "/api/v1/ws/queues",
      "/api/v1/recommendations",
      "/api/v1/snapshots/ingest",
      "/api/v1/cashless/events",
      "/api/v1/alerts",
      "/api/v1/alerts/{id}/ack",
      "/api/v1/openapi.json",
    ]) {
      expect(spec.paths).toHaveProperty(path);
    }
  });
});

describe("live queue stream", () => {
  it("pushes queue events over SSE and WebSocket", async () => {
    const app = await createTestApp();
    await app.listen({ port: 0, host: "127.0.0.1" });
    const address = app.server.address();
    if (!address || typeof address === "string") throw new Error("expected a TCP port");
    const port = address.port;

    const response = await fetch(`http://127.0.0.1:${port}/api/v1/stream/queues`);
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body?.getReader();
    if (!reader) throw new Error("missing stream body");
    let text = "";
    const decoder = new TextDecoder();
    for (let attempt = 0; attempt < 5 && !text.includes("food-pizzamafia"); attempt += 1) {
      const chunk = await reader.read();
      if (chunk.done) break;
      text += decoder.decode(chunk.value);
    }
    expect(text).toContain("event: queue");
    expect(text).toContain("food-pizzamafia");
    await reader.cancel();

    const message = await new Promise<string>((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/api/v1/ws/queues`);
      const timer = setTimeout(() => {
        ws.close();
        reject(new Error("websocket timed out"));
      }, 5_000);
      ws.addEventListener("message", (event) => {
        clearTimeout(timer);
        resolve(String(event.data));
        ws.close();
      });
      ws.addEventListener("error", () => {
        clearTimeout(timer);
        reject(new Error("websocket failed"));
      });
    });
    expect(message).toContain('"event":"queue"');
    await app.close();
  });
});
