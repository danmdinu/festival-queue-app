import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

export async function applyMigrations(databaseUrl: string): Promise<void> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const sqlPath = path.join(here, "..", "migrations", "0001_init.sql");
  const sql = await readFile(sqlPath, "utf8");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to apply migrations.");
  }
  await applyMigrations(databaseUrl);
  console.log("Applied packages/db/migrations/0001_init.sql");
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("migrate.ts") || entry.endsWith("migrate.js")) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
