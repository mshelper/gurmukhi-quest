const NAME_RE = /^[\p{L}\p{M}\p{N} ]+$/u;

export function normalizeDisplayName(
  input: unknown,
): { display: string; key: string } | null {
  if (typeof input !== "string") return null;
  const display = input.normalize("NFKC").replace(/\s+/g, " ").trim();
  const count = Array.from(display).length;
  if (count < 2 || count > 18) return null;
  if (!NAME_RE.test(display)) return null;
  return { display, key: display.toLocaleLowerCase("en") };
}

export function cleanPersonName(input: unknown, max = 40): string | null {
  if (typeof input !== "string") return null;
  const name = input.normalize("NFKC").replace(/\s+/g, " ").trim();
  const count = Array.from(name).length;
  if (count < 2 || count > max) return null;
  return name;
}

export function cleanEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length > 120) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function cleanPassword(input: unknown): string | null {
  if (typeof input !== "string") return null;
  if (input.length < 8 || input.length > 72) return null;
  return input;
}

export function cleanTz(input: unknown): string {
  if (typeof input !== "string" || input.length < 1 || input.length > 80) return "UTC";
  try {
    Intl.DateTimeFormat("en-US", { timeZone: input }).format(new Date());
    return input;
  } catch {
    return "UTC";
  }
}

export const COMPANIONS = ["sunny", "sky", "berry"] as const;
export const HAIRS = ["patka", "braids", "turban", "bun", "short"] as const;
export const OUTFITS = ["ember", "river", "leaf", "plum", "royal"] as const;
export const SKINS = ["sand", "golden", "deep"] as const;

export type CompanionId = (typeof COMPANIONS)[number];
export type HairId = (typeof HAIRS)[number];
export type OutfitId = (typeof OUTFITS)[number];
export type SkinId = (typeof SKINS)[number];

export type Look = {
  companion: CompanionId;
  hair: HairId;
  outfit: OutfitId;
  skin: SkinId;
};

function oneOf<T extends string>(values: readonly T[], input: unknown): T | null {
  return typeof input === "string" && (values as readonly string[]).includes(input)
    ? (input as T)
    : null;
}

export function cleanLook(input: unknown): Look | null {
  if (!input || typeof input !== "object") return null;
  const body = input as Record<string, unknown>;
  const companion = oneOf(COMPANIONS, body.companion);
  const hair = oneOf(HAIRS, body.hair);
  const outfit = oneOf(OUTFITS, body.outfit);
  const skin = oneOf(SKINS, body.skin);
  if (!companion || !hair || !outfit || !skin) return null;
  return { companion, hair, outfit, skin };
}

export const OUTFIT_COLORS: Record<OutfitId, string> = {
  ember: "#e36a2f",
  river: "#2c7eb8",
  leaf: "#2f9d6a",
  plum: "#b14b78",
  royal: "#6d5bd0",
};

export const SKIN_COLORS: Record<SkinId, string> = {
  sand: "#f0c7a4",
  golden: "#d9a066",
  deep: "#8d5a3c",
};

export const COMPANION_LABELS: Record<CompanionId, string> = {
  sunny: "Sunny",
  sky: "Sky",
  berry: "Berry",
};

export const HAIR_LABELS: Record<HairId, string> = {
  patka: "Patka",
  braids: "Braids",
  turban: "Turban",
  bun: "Top bun",
  short: "Short hair",
};
