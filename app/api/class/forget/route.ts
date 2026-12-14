import { cookies } from "next/headers";
import { COOKIE_DEVICE, COOKIE_STUDENT } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { cookieBase, json, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const jar = await cookies();
  const device = jar.get(COOKIE_DEVICE)?.value;
  const student = jar.get(COOKIE_STUDENT)?.value;
  await withStore(async (store) => {
    if (device) await store.deleteDevice(hashToken(device));
    if (student) await store.deleteSession(hashToken(student));
  });
  const clear = await cookieBase(0);
  jar.set(COOKIE_DEVICE, "", clear);
  jar.set(COOKIE_STUDENT, "", clear);
  return json({ ok: true });
}
