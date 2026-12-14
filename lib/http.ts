import { hashToken } from "./crypto";
import type { Store } from "./store/memory";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = await req.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim() ?? "";
    if (first) return first.slice(0, 80);
  }
  const real = req.headers.get("x-real-ip")?.trim();
  return real ? real.slice(0, 80) : "local";
}

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin) return true;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function cookieSecure(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return false;
  const { headers } = await import("next/headers");
  const headerList = await headers();
  const proto = headerList.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0]?.trim() === "https";
  const host = headerList.get("host") ?? "";
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return false;
  return true;
}

export async function cookieBase(maxAge?: number) {
  return {
    httpOnly: true,
    secure: await cookieSecure(),
    sameSite: "lax" as const,
    path: "/",
    ...(typeof maxAge === "number" ? { maxAge } : {}),
  };
}

export async function limited(store: Store, bucket: string, key: string, limit: number, windowMs: number) {
  const keyHash = hashToken(`${bucket}:${key}`);
  const count = await store.countRecent(bucket, keyHash, Date.now() - windowMs);
  return count >= limit;
}

export async function markHit(store: Store, bucket: string, key: string) {
  await store.addHit(bucket, hashToken(`${bucket}:${key}`));
}

export const TEN_MINUTES = 10 * 60 * 1000;
export const ONE_HOUR = 60 * 60 * 1000;
