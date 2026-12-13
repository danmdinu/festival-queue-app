import { buildSeedDataset } from "./catalog.js";
import { applyMigrations } from "./migrate.js";
import { createRepositories } from "./repositories/index.js";
import type { Repositories } from "./repositories/contracts.js";

export type SeedSummary = {
  points: number;
  cameras: number;
  snapshotsInserted: number;
  batchesInserted: number;
};

export async function seedAll(
  repos: Repositories,
  options?: { resetTelemetry?: boolean },
): Promise<SeedSummary> {
  const data = buildSeedDataset();
  if (data.points.length !== 60) {
    throw new Error(`Refusing to seed ${data.points.length} points; NIBIRU 2026 has 60.`);
  }
  if (options?.resetTelemetry) await repos.deleteTelemetry();
  await repos.points.upsertMany(data.points);
  await repos.cameras.upsertMany(data.cameras);

  let snapshotsInserted = 0;
  for (const snapshot of data.snapshots) {
    const result = await repos.snapshots.insertIfAbsent(snapshot);
    if (result === "inserted") snapshotsInserted += 1;
  }

  let batchesInserted = 0;
  for (const batch of data.batches) {
    const result = await repos.cashless.insertIfAbsent(batch);
    if (result === "inserted") batchesInserted += 1;
  }

  return {
    points: data.points.length,
    cameras: data.cameras.length,
    snapshotsInserted,
    batchesInserted,
  };
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    const repos = await createRepositories();
    const summary = await seedAll(repos, { resetTelemetry: true });
    console.log(
      `Seeded in-memory catalog (${summary.points} points, ${summary.cameras} cameras). Set DATABASE_URL to persist to PostgreSQL.`,
    );
    return;
  }
  await applyMigrations(databaseUrl);
  const repos = await createRepositories(databaseUrl);
  try {
    const summary = await seedAll(repos, { resetTelemetry: true });
    console.log(
      `Seeded PostgreSQL (${summary.points} festival points, ${summary.cameras} cameras, ${summary.snapshotsInserted} snapshots, ${summary.batchesInserted} cashless batches).`,
    );
  } finally {
    await repos.close();
  }
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("seed.ts") || entry.endsWith("seed.js")) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
