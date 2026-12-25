/**
 * Character sets that are fixed and certain, so the model never decides which letters exist or how
 * they are romanized. The model only adds examples and tips. Pure data.
 */
export interface FixedChar {
  char: string;
  reading: string;
  /** Other romanizations accepted when typed. */
  accept: string[];
  /** Equal for characters that sound the same, so a listening question never offers both. */
  sound: string;
  /** What the voice reads. Hangul letters are read inside a syllable, not by their names. */
  say: string;
  /** False for signs with no sound of their own. */
  audible: boolean;
}

export interface FixedSet {
  id: string;
  title: string;
  language: "japanese" | "korean" | "russian";
  groups: FixedChar[][];
  /** Characters that are easy to confuse. */
  pairs: [string, string][];
}

interface Extra {
  accept?: string[];
  sound?: string;
  say?: string;
  audible?: boolean;
}

/** "a:x b:y" style rows: each cell is "char=reading". */
function rows(lines: string[], extras: Record<string, Extra> = {}): FixedChar[][] {
  return lines.map((line) =>
    line.split(" ").map((cell) => {
      const [char, reading] = cell.split("=");
      const spoken = reading.replaceAll("_", " ");
      const extra = extras[char] ?? {};
      return { char, reading: spoken, accept: extra.accept ?? [], sound: extra.sound ?? spoken, say: extra.say ?? char, audible: extra.audible ?? true };
    }),
  );
}

const KANA_ROMAJI = [
  "a i u e o", "ka ki ku ke ko", "sa shi su se so", "ta chi tsu te to", "na ni nu ne no",
  "ha hi fu he ho", "ma mi mu me mo", "ya yu yo", "ra ri ru re ro", "wa wo n",
];
const HIRAGANA = ["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの", "はひふへほ", "まみむめも", "やゆよ", "らりるれろ", "わをん"];
const KATAKANA = ["アイウエオ", "カキクケコ", "サシスセソ", "タチツテト", "ナニヌネノ", "ハヒフヘホ", "マミムメモ", "ヤユヨ", "ラリルレロ", "ワヲン"];
const KANA_ACCEPT: Record<string, string[]> = { shi: ["si"], chi: ["ti"], tsu: ["tu"], fu: ["hu"], wo: ["o"], n: ["nn"] };

function kana(chars: string[]): FixedChar[][] {
  return chars.map((row, r) => {
    const readings = KANA_ROMAJI[r].split(" ");
    return [...row].map((char, i) => {
      const reading = readings[i];
      return { char, reading, accept: KANA_ACCEPT[reading] ?? [], sound: reading === "wo" ? "o" : reading, say: char, audible: true };
    });
  });
}

export const FIXED_SETS: readonly FixedSet[] = [
  {
    id: "hiragana",
    title: "Hiragana",
    language: "japanese",
    groups: kana(HIRAGANA),
    pairs: [["ぬ", "め"], ["ね", "れ"], ["わ", "れ"], ["る", "ろ"], ["さ", "き"], ["さ", "ち"], ["は", "ほ"], ["い", "り"]],
  },
  {
    id: "katakana",
    title: "Katakana",
    language: "japanese",
    groups: kana(KATAKANA),
    pairs: [["シ", "ツ"], ["ソ", "ン"], ["ク", "タ"], ["ク", "ケ"], ["ウ", "ワ"], ["ア", "マ"], ["コ", "ユ"], ["チ", "テ"]],
  },
  {
    id: "hangul",
    title: "Hangul (basic letters)",
    language: "korean",
    groups: rows(
      ["ㅏ=a ㅓ=eo ㅗ=o ㅜ=u ㅡ=eu ㅣ=i", "ㅑ=ya ㅕ=yeo ㅛ=yo ㅠ=yu", "ㄱ=g ㄴ=n ㄷ=d ㄹ=r ㅁ=m", "ㅂ=b ㅅ=s ㅇ=ng ㅈ=j ㅎ=h", "ㅊ=ch ㅋ=k ㅌ=t ㅍ=p"],
      {
        "ㅏ": { say: "아" }, "ㅓ": { say: "어" }, "ㅗ": { say: "오" }, "ㅜ": { say: "우" }, "ㅡ": { say: "으" }, "ㅣ": { say: "이" },
        "ㅑ": { say: "야" }, "ㅕ": { say: "여" }, "ㅛ": { say: "요" }, "ㅠ": { say: "유" },
        "ㄱ": { say: "가", accept: ["k"] }, "ㄴ": { say: "나" }, "ㄷ": { say: "다", accept: ["t"] }, "ㄹ": { say: "라", accept: ["l"] }, "ㅁ": { say: "마" },
        "ㅂ": { say: "바", accept: ["p"] }, "ㅅ": { say: "사" }, "ㅇ": { say: "앙", accept: ["silent"] }, "ㅈ": { say: "자" }, "ㅎ": { say: "하" },
        "ㅊ": { say: "차" }, "ㅋ": { say: "카" }, "ㅌ": { say: "타" }, "ㅍ": { say: "파" },
      },
    ),
    pairs: [["ㅓ", "ㅗ"], ["ㅡ", "ㅜ"], ["ㅏ", "ㅑ"], ["ㄱ", "ㅋ"], ["ㄷ", "ㅌ"], ["ㅂ", "ㅍ"], ["ㅈ", "ㅊ"], ["ㅁ", "ㅇ"]],
  },
  {
    id: "cyrillic",
    title: "Russian alphabet",
    language: "russian",
    groups: rows(
      ["а=a б=b в=v г=g д=d", "е=ye ё=yo ж=zh з=z и=i", "й=j к=k л=l м=m н=n", "о=o п=p р=r с=s т=t", "у=u ф=f х=kh ц=ts ч=ch", "ш=sh щ=shch ъ=hard_sign ы=y ь=soft_sign", "э=e ю=yu я=ya"],
      { "ъ": { audible: false }, "ь": { audible: false }, "х": { accept: ["h"] } },
    ),
    pairs: [["ш", "щ"], ["и", "й"], ["е", "ё"], ["ь", "ъ"], ["б", "в"], ["ц", "ч"], ["э", "е"], ["ы", "и"]],
  },
];

export function fixedSetsFor(language: string): FixedSet[] {
  const words = language.toLowerCase().split(/[^a-z]+/);
  return FIXED_SETS.filter((set) => words.includes(set.language));
}
