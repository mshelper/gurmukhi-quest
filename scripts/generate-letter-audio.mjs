import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

// Placeholder clips, not native classroom recordings.
// edge-tts has no pa-IN voice in the current catalog, so this uses gTTS
// with language code pa (Punjabi) and the Gurmukhi letter name.
// Replace public/audio/letters/<id>.mp3 with your own recording. Keep the file name.
const letters = [
  ["oora", "ਊੜਾ"],
  ["aira", "ਐੜਾ"],
  ["eeri", "ਈੜੀ"],
  ["sussa", "ਸੱਸਾ"],
  ["haha", "ਹਾਹਾ"],
  ["kakka", "ਕੱਕਾ"],
  ["khukha", "ਖੱਖਾ"],
  ["gagga", "ਗੱਗਾ"],
  ["ghugga", "ਘੱਘਾ"],
  ["nganga", "ਙੰਙਾ"],
];

mkdirSync("public/audio/letters", { recursive: true });

const code = `
from gtts import gTTS
import sys
letter_id, text, out = sys.argv[1], sys.argv[2], sys.argv[3]
gTTS(text=text, lang="pa").save(out)
print("wrote", out)
`;

for (const [id, text] of letters) {
  const out = `public/audio/letters/${id}.mp3`;
  const result = spawnSync("python3", ["-c", code, id, text, out], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
