import { createHmac } from "crypto";
import { deflateSync, inflateSync } from "zlib";
import { DEMO_SECRET, safeEqual } from "./crypto";
import { emptyDb, type DemoDB } from "./models";

export function encodeDemo(db: DemoDB): string {
  const json = JSON.stringify({ v: 1, db: pruneDemo(db) });
  const packed = deflateSync(Buffer.from(json)).toString("base64url");
  const mac = createHmac("sha256", DEMO_SECRET).update(packed).digest("base64url");
  return `${mac}.${packed}`;
}

export function decodeDemo(payload: string): DemoDB {
  const dot = payload.indexOf(".");
  if (dot < 10) throw new Error("bad demo payload");
  const mac = payload.slice(0, dot);
  const packed = payload.slice(dot + 1);
  const expected = createHmac("sha256", DEMO_SECRET).update(packed).digest("base64url");
  if (!safeEqual(mac, expected)) throw new Error("bad demo signature");
  const json = inflateSync(Buffer.from(packed, "base64url")).toString("utf8");
  const parsed = JSON.parse(json) as { v?: number; db?: DemoDB };
  if (parsed.v !== 1 || !parsed.db) throw new Error("bad demo version");
  return parsed.db;
}

export function pruneDemo(db: DemoDB): DemoDB {
  const now = Date.now();
  db.gameRuns = db.gameRuns.filter((run) => run.status === "active");
  db.rateLimits = db.rateLimits.filter((hit) => now - hit.createdAt < 86400000);
  if (db.levelEvents.length > 240) db.levelEvents = db.levelEvents.slice(-240);
  return db;
}

export function emptyOrDecode(payload: string | null): DemoDB {
  if (!payload) return emptyDb();
  try {
    return decodeDemo(payload);
  } catch {
    return emptyDb();
  }
}
