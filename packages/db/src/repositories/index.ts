import type { Repositories } from "./contracts.js";
import { createMemoryRepositories } from "./memory.js";
import { createPostgresRepositories } from "./postgres.js";

export async function createRepositories(databaseUrl?: string): Promise<Repositories> {
  if (!databaseUrl) return createMemoryRepositories();
  return createPostgresRepositories(databaseUrl);
}

export { createMemoryRepositories } from "./memory.js";
export type {
  AlertListFilter,
  AlertRepository,
  CameraNodeRepository,
  CashlessRepository,
  FestivalPointRepository,
  PointFilter,
  QueueSnapshotRepository,
  Repositories,
  RepositoryMode,
  SavedAlert,
} from "./contracts.js";
