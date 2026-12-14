import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { authSecret, databaseUrl } from "./env";

export const DEMO_SECRET = "gurmukhi-quest-demo-v1";

export function appSecret(): string {
  if (databaseUrl()) {
    const secret = authSecret();
    if (!secret || secret.length < 16) {
      throw new Error(
        "AUTH_SECRET is required when DATABASE_URL is set. Use a long random string.",
      );
    }
    return secret;
  }
  return DEMO_SECRET;
}

export function hashToken(token: string): string {
  return createHmac("sha256", appSecret()).update(token).digest("hex");
}

export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export const DAY = 24 * 60 * 60;
export const DEVICE_MAX_AGE = 180 * DAY;
export const TEACHER_MAX_AGE = 14 * DAY;
export const DEMO_MAX_AGE = 180 * DAY;
export const STUDENT_SESSION_MS = 7 * DAY * 1000;
