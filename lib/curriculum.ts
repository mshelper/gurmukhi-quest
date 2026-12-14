export type Letter = {
  id: string;
  glyph: string;
  name: string;
  namePa: string;
  sound: string;
  anchor: string;
  anchorEn: string;
  note: string;
};

export const LETTERS: Letter[] = [
  {
    id: "oora",
    glyph: "ੳ",
    name: "oora",
    namePa: "ਊੜਾ",
    sound: "oo",
    anchor: "ਊਠ",
    anchorEn: "camel",
    note: "This letter is oora. It says oo, the sound you hear in ਊਠ (camel).",
  },
  {
    id: "aira",
    glyph: "ਅ",
    name: "aira",
    namePa: "ਐੜਾ",
    sound: "a",
    anchor: "ਅੰਬ",
    anchorEn: "mango",
    note: "This letter is aira. It says a, like the start of ਅੰਬ (mango).",
  },
  {
    id: "eeri",
    glyph: "ੲ",
    name: "eeri",
    namePa: "ਈੜੀ",
    sound: "ee",
    anchor: "ਇੱਟ",
    anchorEn: "brick",
    note: "This letter is eeri. It says ee, the sound at the start of ਇੱਟ (brick).",
  },
  {
    id: "sussa",
    glyph: "ਸ",
    name: "sussa",
    namePa: "ਸੱਸਾ",
    sound: "sa",
    anchor: "ਸੇਬ",
    anchorEn: "apple",
    note: "This letter is sussa. It says sa, like the start of ਸੇਬ (apple).",
  },
  {
    id: "haha",
    glyph: "ਹ",
    name: "haha",
    namePa: "ਹਾਹਾ",
    sound: "ha",
    anchor: "ਹਾਥੀ",
    anchorEn: "elephant",
    note: "This letter is haha. It says ha, like the start of ਹਾਥੀ (elephant).",
  },
  {
    id: "kakka",
    glyph: "ਕ",
    name: "kukka",
    namePa: "ਕੱਕਾ",
    sound: "ka",
    anchor: "ਕੇਲਾ",
    anchorEn: "banana",
    note: "This letter is kukka. It says ka, like the start of ਕੇਲਾ (banana).",
  },
  {
    id: "khukha",
    glyph: "ਖ",
    name: "khukha",
    namePa: "ਖੱਖਾ",
    sound: "kha",
    anchor: "ਖੇਡ",
    anchorEn: "game",
    note: "This letter is khukha. It says kha, like the start of ਖੇਡ (game).",
  },
  {
    id: "gagga",
    glyph: "ਗ",
    name: "gugga",
    namePa: "ਗੱਗਾ",
    sound: "ga",
    anchor: "ਗਾਂ",
    anchorEn: "cow",
    note: "This letter is gugga. It says ga, like the start of ਗਾਂ (cow).",
  },
  {
    id: "ghugga",
    glyph: "ਘ",
    name: "ghugga",
    namePa: "ਘੱਘਾ",
    sound: "gha",
    anchor: "ਘਰ",
    anchorEn: "house",
    note: "This letter is ghugga. It says gha, like the start of ਘਰ (house).",
  },
  {
    id: "nganga",
    glyph: "ਙ",
    name: "nganga",
    namePa: "ਙੰਙਾ",
    sound: "ng",
    anchor: "ਸਿੰਘ",
    anchorEn: "Singh",
    note: "This letter is nganga. It says ng, like the end of sing. You can hear it inside ਸਿੰਘ (Singh).",
  },
];

const byId = new Map(LETTERS.map((letter) => [letter.id, letter]));

export function letterById(id: string): Letter | undefined {
  return byId.get(id);
}

export type Land = {
  level: number;
  name: string;
  namePa: string;
  blurb: string;
};

export const LANDS: Land[] = [
  { level: 1, name: "Village Gate", namePa: "ਪਿੰਡ ਦਾ ਦਰਵਾਜ਼ਾ", blurb: "The first ten letters." },
  { level: 2, name: "Mango Orchard", namePa: "ਅੰਬਾਂ ਦਾ ਬਾਗ਼", blurb: "Opens after Village Gate." },
  { level: 3, name: "River Crossing", namePa: "ਦਰਿਆ ਪਾਰ", blurb: "Still ahead." },
  { level: 4, name: "Mountain Fort", namePa: "ਪਹਾੜੀ ਕਿਲ੍ਹਾ", blurb: "Still ahead." },
  { level: 5, name: "Kite Festival", namePa: "ਪਤੰਗਾਂ ਦਾ ਮੇਲਾ", blurb: "Still ahead." },
  { level: 6, name: "Desert Caravan", namePa: "ਰੇਗਿਸਤਾਨੀ ਕਾਫ਼ਲਾ", blurb: "Still ahead." },
  { level: 7, name: "Golden Palace", namePa: "ਸੁਨਹਿਰੀ ਮਹਿਲ", blurb: "Still ahead." },
  { level: 8, name: "Forest of Echoes", namePa: "ਗੂੰਜ ਦਾ ਜੰਗਲ", blurb: "Still ahead." },
  { level: 9, name: "Market Day", namePa: "ਬਾਜ਼ਾਰ ਦਾ ਦਿਨ", blurb: "Still ahead." },
  { level: 10, name: "Storyteller's Tower", namePa: "ਕਹਾਣੀਕਾਰ ਦਾ ਮੀਨਾਰ", blurb: "The last land." },
];

const vowels = ["oora", "aira", "eeri"];
const saHa = ["sussa", "haha"];
const kaGroup = ["kakka", "khukha", "gagga"];
const ghaGroup = ["ghugga", "nganga"];
const throughSa = [...vowels, ...saHa];
const throughKa = [...throughSa, ...kaGroup];
const allLetters = [...throughKa, ...ghaGroup];

export type TeachSegment = {
  id: string;
  type: "teach";
  title: string;
  blurb: string;
  minutes: number;
  letters: string[];
};

export type GameSegment = {
  id: string;
  type: "pop" | "catch";
  title: string;
  blurb: string;
  minutes: number;
  pool: string[];
  rounds: number;
  choiceCount: number;
  distractorPool: string[];
};

export type CheckSegment = {
  id: string;
  type: "check";
  title: string;
  blurb: string;
  minutes: number;
  rounds: number;
};

export type Segment = TeachSegment | GameSegment | CheckSegment;

export const SEGMENTS: Segment[] = [
  {
    id: "teach-1",
    type: "teach",
    title: "Three vowel letters",
    blurb: "Meet the letters that carry oo, a, and ee.",
    minutes: 2,
    letters: vowels,
  },
  {
    id: "pop-1",
    type: "pop",
    title: "Sound Pop",
    blurb: "Hear the sound, then pop that letter.",
    minutes: 2,
    pool: vowels,
    rounds: 6,
    choiceCount: 3,
    distractorPool: vowels,
  },
  {
    id: "teach-2",
    type: "teach",
    title: "Sussa and haha",
    blurb: "Two consonants you will see everywhere.",
    minutes: 2,
    letters: saHa,
  },
  {
    id: "catch-2",
    type: "catch",
    title: "Letter Catch",
    blurb: "Catch the letter that matches the name.",
    minutes: 2,
    pool: saHa,
    rounds: 6,
    choiceCount: 3,
    distractorPool: throughSa,
  },
  {
    id: "teach-3",
    type: "teach",
    title: "The ka family",
    blurb: "Kukka, khukha, and gugga.",
    minutes: 2,
    letters: kaGroup,
  },
  {
    id: "pop-3",
    type: "pop",
    title: "Sound Pop",
    blurb: "These three sound close. Listen hard.",
    minutes: 2,
    pool: kaGroup,
    rounds: 6,
    choiceCount: 4,
    distractorPool: throughKa,
  },
  {
    id: "teach-4",
    type: "teach",
    title: "Ghugga and nganga",
    blurb: "The last two letters of Village Gate.",
    minutes: 2,
    letters: ghaGroup,
  },
  {
    id: "catch-4",
    type: "catch",
    title: "Letter Catch",
    blurb: "All ten letters are in the mix.",
    minutes: 2,
    pool: allLetters,
    rounds: 8,
    choiceCount: 3,
    distractorPool: allLetters,
  },
  {
    id: "check",
    type: "check",
    title: "Village Gate check",
    blurb: "Ten questions. Eight correct opens the next land.",
    minutes: 3,
    rounds: 10,
  },
];

export const PRACTICE_BREAKS = new Set(["pop-1", "catch-2", "pop-3", "catch-4"]);

export function segmentById(id: string): Segment | undefined {
  return SEGMENTS.find((segment) => segment.id === id);
}

export const CONFUSABLES: Record<string, string[]> = {
  oora: ["aira", "eeri"],
  aira: ["oora", "eeri"],
  eeri: ["oora", "aira"],
  sussa: ["haha"],
  haha: ["sussa"],
  kakka: ["khukha"],
  khukha: ["kakka"],
  gagga: ["ghugga", "nganga"],
  ghugga: ["gagga", "nganga"],
  nganga: ["gagga", "ghugga"],
};
