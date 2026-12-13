export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "SlowNib API",
    version: "1.0.0",
    summary: "Live queue waits, Nibi recommendations, and organizer alerts for NIBIRU 2026.",
    description:
      "Telemetry is JSON only. Snapshot and cashless writes require Authorization: Bearer INGEST_TOKEN. " +
      "Frames, faces, and guest identifiers are rejected. Day-1 wait is people_in_queue / measured stand service rate. " +
      "Centralized organizer cashless batches blend into that rate when a large enough sample is available.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "health" },
    { name: "points" },
    { name: "queues" },
    { name: "recommendations" },
    { name: "ingest" },
    { name: "alerts" },
  ],
  components: {
    securitySchemes: {
      ingestToken: { type: "http", scheme: "bearer" },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: {},
            },
          },
        },
      },
      SnapshotTelemetry: {
        type: "object",
        additionalProperties: false,
        required: ["camera_id", "point_id", "timestamp", "head_count", "density_score", "confidence"],
        properties: {
          camera_id: { type: "string" },
          point_id: { type: "string" },
          timestamp: { type: "string", format: "date-time" },
          head_count: { type: "integer", minimum: 0 },
          density_score: { type: "number", minimum: 0, maximum: 1 },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
      SnapshotStand: {
        type: "object",
        additionalProperties: false,
        required: ["camera_id", "captured_at", "stand_id", "people_in_queue"],
        properties: {
          camera_id: { type: "string" },
          captured_at: { type: "string", format: "date-time" },
          stand_id: { type: "string" },
          people_in_queue: { type: "integer", minimum: 0 },
          measured_stand_service_rate: { type: "number", exclusiveMinimum: 0 },
          density_score: { type: "number", minimum: 0, maximum: 1 },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
      CashlessBatch: {
        type: "object",
        additionalProperties: false,
        properties: {
          point_id: { type: "string" },
          stand_id: { type: "string" },
          window_start: { type: "string", format: "date-time" },
          window_end: { type: "string", format: "date-time" },
          occurred_at: { type: "string", format: "date-time" },
          window_seconds: { type: "integer", minimum: 1 },
          transaction_count: { type: "integer", minimum: 0 },
          served_count: { type: "integer", minimum: 0 },
          transactions: { type: "integer", minimum: 0 },
          gross_amount_ron: { type: "number", minimum: 0 },
          external_batch_id: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["health"],
        summary: "Process and database health",
        responses: { "200": { description: "Database reachable" }, "503": { description: "Database unreachable" } },
      },
    },
    "/api/v1/points": {
      get: {
        tags: ["points"],
        summary: "Festival points",
        parameters: [
          { name: "category", in: "query", schema: { type: "string", enum: ["food", "bar", "entry", "utilities", "food&beverage"] } },
          { name: "zone", in: "query", schema: { type: "string" } },
          { name: "walkZone", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "Matching points" } },
      },
    },
    "/api/v1/queues/live": {
      get: {
        tags: ["queues"],
        summary: "Live wait for every point, longest wait first. SSE when Accept is text/event-stream.",
        responses: {
          "200": {
            description: "JSON board, or event: queue frames",
            content: {
              "application/json": { schema: { type: "object" } },
              "text/event-stream": { schema: { type: "string" } },
            },
          },
        },
      },
    },
    "/api/v1/stream/queues": {
      get: {
        tags: ["queues"],
        summary: "Server-Sent Events. One event: queue frame per stand, then live updates.",
        responses: { "200": { description: "text/event-stream" } },
      },
    },
    "/api/v1/ws/queues": {
      get: {
        tags: ["queues"],
        summary: "WebSocket. Messages are JSON { event: queue, data }.",
        responses: { "101": { description: "Switching protocols" } },
      },
    },
    "/api/v1/recommendations": {
      get: {
        tags: ["recommendations"],
        summary: "Nibi recommendations ranked by walk plus wait",
        parameters: [
          { name: "pointId", in: "query", required: true, schema: { type: "string" } },
          { name: "lat", in: "query", schema: { type: "number" } },
          { name: "lng", in: "query", schema: { type: "number" } },
        ],
        responses: { "200": { description: "Ranked alternatives" }, "404": { description: "Unknown point" } },
      },
    },
    "/api/v1/snapshots/ingest": {
      post: {
        tags: ["ingest"],
        summary: "Vision Engine count. No image, video, or PII.",
        security: [{ ingestToken: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { oneOf: [{ $ref: "#/components/schemas/SnapshotTelemetry" }, { $ref: "#/components/schemas/SnapshotStand" }] },
            },
          },
        },
        responses: {
          "201": { description: "Stored" },
          "400": { description: "Invalid or rejected payload" },
          "401": { description: "Missing ingest token" },
          "404": { description: "Unknown point or camera" },
          "409": { description: "Camera is bound to a different point" },
        },
      },
    },
    "/api/v1/cashless/events": {
      post: {
        tags: ["ingest"],
        summary: "One organizer cashless system. Stand-level throughput only.",
        security: [{ ingestToken: [] }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CashlessBatch" } } },
        },
        responses: {
          "201": { description: "Stored" },
          "200": { description: "Duplicate external_batch_id" },
          "400": { description: "Invalid or rejected payload" },
          "401": { description: "Missing ingest token" },
        },
      },
    },
    "/api/v1/alerts": {
      get: {
        tags: ["alerts"],
        summary: "Organizer alerts. Defaults to open.",
        parameters: [
          { name: "status", in: "query", schema: { type: "string", enum: ["open", "acknowledged", "resolved", "all"] } },
        ],
        responses: { "200": { description: "Alerts" } },
      },
    },
    "/api/v1/alerts/{id}/ack": {
      patch: {
        tags: ["alerts"],
        summary: "Acknowledge an alert",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Acknowledged" }, "404": { description: "Unknown alert" } },
      },
    },
    "/api/v1/openapi.json": {
      get: {
        tags: ["health"],
        summary: "This document",
        responses: { "200": { description: "OpenAPI 3.1" } },
      },
    },
  },
} as const;
