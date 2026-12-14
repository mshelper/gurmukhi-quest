export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ";

export function normalizeCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const compact = input.toUpperCase().replace(/[^A-Z]/g, "");
  if (compact.length !== 4) return null;
  if ([...compact].some((ch) => !CODE_ALPHABET.includes(ch))) return null;
  return compact;
}
