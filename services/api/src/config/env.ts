import { z } from "zod";

const emptyToUndefined = (value: unknown) => (value === "" || value === undefined ? undefined : value);

const EnvSchema = z.object({
  API_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  HOST: z.string().min(1).default("0.0.0.0"),
  LOG_LEVEL: z.string().min(1).default("info"),
  DATABASE_URL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  INGEST_TOKEN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  CORS_ORIGIN: z.string().min(1).default("*"),
  SEED_ON_BOOT: z.enum(["true", "false"]).default("true"),
  MIGRATE_ON_BOOT: z.enum(["true", "false"]).default("true"),
});

export type AppConfig = {
  host: string;
  port: number;
  logLevel: string;
  databaseUrl?: string;
  ingestToken?: string;
  corsOrigin: string;
  seedOnBoot: boolean;
  migrateOnBoot: boolean;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = EnvSchema.parse(env);
  return {
    host: parsed.HOST,
    port: parsed.API_PORT ?? parsed.PORT ?? 3000,
    logLevel: parsed.LOG_LEVEL,
    databaseUrl: parsed.DATABASE_URL,
    ingestToken: parsed.INGEST_TOKEN,
    corsOrigin: parsed.CORS_ORIGIN,
    seedOnBoot: parsed.SEED_ON_BOOT === "true",
    migrateOnBoot: parsed.MIGRATE_ON_BOOT === "true",
  };
}
