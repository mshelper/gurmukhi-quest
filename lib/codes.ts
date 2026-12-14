import { randomBytes } from "crypto";
import { CODE_ALPHABET } from "./code-alphabet";

export { CODE_ALPHABET, normalizeCode } from "./code-alphabet";

export function randomCode(): string {
  const bytes = randomBytes(4);
  let code = "";
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return code;
}
