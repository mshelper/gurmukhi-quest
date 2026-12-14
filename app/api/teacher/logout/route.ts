import { cookies } from "next/headers";
import { COOKIE_TEACHER } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { cookieBase, json, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const jar = await cookies();
  const token = jar.get(COOKIE_TEACHER)?.value;
  if (token) {
    await withStore((store) => store.deleteSession(hashToken(token)));
  }
  jar.set(COOKIE_TEACHER, "", await cookieBase(0));
  return json({ ok: true });
}
