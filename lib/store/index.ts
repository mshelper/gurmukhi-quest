import "server-only";
import { cookies } from "next/headers";
import { DEMO_MAX_AGE } from "../crypto";
import { cookieSecure } from "../http";
import { decodeDemo, encodeDemo } from "../demo-codec";
import { databaseUrl } from "../env";
import { emptyDb } from "../models";
import { createMemoryStore, type Store } from "./memory";
import { createPostgresStore, migrate, neonClient } from "./postgres";

const CHUNK = 3000;
const CHUNK_COUNT = 12;

async function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: await cookieSecure(),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function loadDemoState() {
  const jar = await cookies();
  let payload = "";
  for (let i = 0; i < CHUNK_COUNT; i += 1) {
    const part = jar.get(`gq_d${i}`)?.value;
    if (!part) break;
    payload += part;
  }
  if (!payload) return emptyDb();
  try {
    return decodeDemo(payload);
  } catch {
    return emptyDb();
  }
}

async function saveDemoState(db: ReturnType<typeof emptyDb>) {
  const payload = encodeDemo(db);
  const jar = await cookies();
  const parts: string[] = [];
  for (let i = 0; i < payload.length; i += CHUNK) parts.push(payload.slice(i, i + CHUNK));
  if (parts.length > CHUNK_COUNT) {
    throw new Error("This demo browser is full. Remove a reader, or connect a database for real saving.");
  }
  const keep = await cookieOptions(DEMO_MAX_AGE);
  const clear = await cookieOptions(0);
  for (let i = 0; i < CHUNK_COUNT; i += 1) {
    if (i < parts.length) jar.set(`gq_d${i}`, parts[i], keep);
    else if (jar.get(`gq_d${i}`)) jar.set(`gq_d${i}`, "", clear);
  }
}

export async function withStore<T>(fn: (store: Store) => Promise<T>): Promise<T> {
  const url = databaseUrl();
  if (url) {
    try {
      const sql = neonClient(url);
      await migrate(sql);
      return await fn(createPostgresStore(sql));
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("AUTH_SECRET")) throw error;
      if (error instanceof Error && error.message.includes("demo browser is full")) throw error;
      const message = error instanceof Error ? error.message : "";
      if (message.includes("fetch") || message.includes("connect") || message.includes("ECONN") || message.includes("getaddrinfo")) {
        throw new Error("Could not reach the database. Check DATABASE_URL.");
      }
      throw error;
    }
  }
  const db = await loadDemoState();
  let dirty = false;
  const store = createMemoryStore(db, () => {
    dirty = true;
  });
  try {
    return await fn(store);
  } finally {
    if (dirty) await saveDemoState(db);
  }
}

export type { Store };
