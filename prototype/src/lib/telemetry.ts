import type { CameraContract, CameraPayload, CameraStatus, Stand } from "../types";
import { computedWait, statusFromWait } from "./metrics";

const STATUSES = new Set<CameraStatus>(["green", "yellow", "red"]);

function num(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
}

function str(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function statusOf(value: unknown): CameraStatus | undefined {
  const text = str(value)?.toLowerCase();
  if (text && STATUSES.has(text as CameraStatus)) return text as CameraStatus;
  return undefined;
}

function iso(value: unknown): string | undefined {
  const text = str(value);
  if (!text) return undefined;
  if (Number.isNaN(Date.parse(text))) return undefined;
  return text;
}

function unwrap(input: unknown): unknown[] {
  if (Array.isArray(input)) return input;
  if (input && typeof input === "object") {
    const record = input as Record<string, unknown>;
    if (typeof record.stand_id === "string") return [input];
    for (const key of ["readings", "stands", "payloads", "cameras", "data"]) {
      if (Array.isArray(record[key])) return record[key];
    }
  }
  throw new Error("Aștept un obiect sau o listă de obiecte cu stand_id.");
}

function normalize(row: unknown, index: number): CameraPayload {
  if (!row || typeof row !== "object" || Array.isArray(row)) {
    throw new Error(`Intrarea ${index + 1} nu este un obiect.`);
  }
  const record = row as Record<string, unknown>;
  const standId = str(record.stand_id);
  if (!standId) throw new Error(`Intrarea ${index + 1} nu are stand_id.`);
  return {
    stand_id: standId,
    stand_name: str(record.stand_name),
    camera_id: str(record.camera_id),
    camera_angle: str(record.camera_angle),
    queue_count: num(record.queue_count),
    raw_detector_count: num(record.raw_detector_count),
    calibration_factor: num(record.calibration_factor),
    lambda_per_min: num(record.lambda_per_min),
    wait_minutes: num(record.wait_minutes),
    status: statusOf(record.status),
    confidence_note: str(record.confidence_note),
    detector: str(record.detector),
    updated_at: iso(record.updated_at),
  };
}

/** Accepts one camera object or a list, in the module's stable schema. */
export function parseCameraPayload(input: unknown): CameraPayload[] {
  const rows = unwrap(input);
  if (rows.length === 0) throw new Error("JSON-ul nu conține payload-uri de cameră.");
  return rows.map(normalize);
}

export function findStandIndex(stands: Stand[], reading: CameraPayload): number {
  const id = reading.stand_id.toLowerCase();
  const byId = stands.findIndex((stand) => stand.id.toLowerCase() === id || stand.name.toLowerCase() === id);
  if (byId >= 0) return byId;
  const name = reading.stand_name?.toLowerCase();
  if (!name) return -1;
  return stands.findIndex((stand) => stand.id.toLowerCase() === name || stand.name.toLowerCase() === name);
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function applyPayload(stand: Stand, reading: CameraPayload, now: string): { stand: Stand; clockFallback: boolean } {
  const live = {
    ...stand.live,
    camera: { ...stand.live.camera },
  };

  if (reading.calibration_factor != null && reading.calibration_factor > 0) {
    live.camera.calibrationFactor = reading.calibration_factor;
  }

  if (reading.queue_count != null) {
    live.queueCount = Math.max(0, Math.round(reading.queue_count));
  } else if (reading.raw_detector_count != null) {
    live.queueCount = Math.max(0, Math.round(reading.raw_detector_count * live.camera.calibrationFactor));
  }

  if (reading.lambda_per_min != null && reading.lambda_per_min > 0) {
    live.serviceRatePerMin = reading.lambda_per_min;
  } else if (reading.wait_minutes != null && reading.wait_minutes > 0 && live.queueCount > 0) {
    live.serviceRatePerMin = live.queueCount / reading.wait_minutes;
  }

  if (reading.raw_detector_count != null) {
    live.camera.rawDetectorCount = Math.max(0, Math.round(reading.raw_detector_count));
  } else {
    live.camera.rawDetectorCount = Math.max(
      0,
      Math.round(live.queueCount / Math.max(0.01, live.camera.calibrationFactor)),
    );
  }

  live.camera.reportedWait = reading.wait_minutes != null ? reading.wait_minutes : null;
  const waitForStatus = live.camera.reportedWait ?? (live.serviceRatePerMin > 0 ? live.queueCount / live.serviceRatePerMin : 0);
  live.camera.status = reading.status ?? statusFromWait(waitForStatus);

  if (reading.stand_name) live.camera.standName = reading.stand_name;
  if (reading.camera_id) live.camera.cameraId = reading.camera_id;
  if (reading.camera_angle) live.camera.cameraAngle = reading.camera_angle;
  if (reading.detector) live.camera.detector = reading.detector;
  if (reading.confidence_note) live.camera.confidenceNote = reading.confidence_note;

  const clockFallback = !reading.updated_at;
  live.camera.updatedAt = reading.updated_at ?? now;

  return { stand: { ...stand, live }, clockFallback };
}

export function standToContract(stand: Stand, fallbackUpdated: string): CameraContract {
  const camera = stand.live.camera;
  const wait = camera.reportedWait ?? computedWait(stand);
  return {
    stand_id: stand.id,
    stand_name: camera.standName || stand.name,
    camera_id: camera.cameraId,
    camera_angle: camera.cameraAngle,
    queue_count: stand.live.queueCount,
    raw_detector_count: camera.rawDetectorCount,
    calibration_factor: round(camera.calibrationFactor, 2),
    lambda_per_min: round(stand.live.serviceRatePerMin, 2),
    wait_minutes: round(wait, 1),
    status: camera.status,
    confidence_note: camera.confidenceNote,
    detector: camera.detector,
    updated_at: camera.updatedAt || fallbackUpdated,
  };
}

export function contractJson(stands: Stand[], fallbackUpdated: string): string {
  return JSON.stringify(stands.map((stand) => standToContract(stand, fallbackUpdated)), null, 2);
}
