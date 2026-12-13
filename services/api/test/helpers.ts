import { createMemoryRepositories, type Repositories } from "@slownib/db";
import type { FastifyInstance } from "fastify";
import { createApp } from "../src/app.js";
import type { AppConfig } from "../src/config/env.js";

export const TEST_NOW = new Date("2026-08-01T18:10:00.000Z");
export const TEST_TOKEN = "test-ingest-token";

export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    host: "127.0.0.1",
    port: 0,
    logLevel: "silent",
    databaseUrl: undefined,
    ingestToken: TEST_TOKEN,
    corsOrigin: "*",
    seedOnBoot: false,
    migrateOnBoot: false,
    ...overrides,
  };
}

export function ingestHeaders(token = TEST_TOKEN): { authorization: string } {
  return { authorization: `Bearer ${token}` };
}

export async function createTestApp(options?: {
  repos?: Repositories;
  clock?: () => Date;
  config?: Partial<AppConfig>;
}): Promise<FastifyInstance> {
  const repos = options?.repos ?? createMemoryRepositories();
  return createApp({
    repos,
    config: testConfig(options?.config),
    seed: true,
    logger: false,
    clock: options?.clock ?? (() => TEST_NOW),
  });
}
