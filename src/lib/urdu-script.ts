/**
 * Hindi off, Urdu on.
 *
 * Anam detects the spoken language on its own, which is what lets an avatar
 * switch languages mid-call. But its multi-language speech recognition has no
 * Urdu, so Urdu speech comes back written in Hindi (Devanagari) script. Ruhana
 * serves Pakistan, not India, so Hindi script is never shown, sent to the AI
 * as-is or saved. This file is the instant letter-by-letter conversion. The
 * properly spelled version comes from the server (see urdu-convert.ts), and
 * this one fills in until it arrives, or if it fails.
 */

const DEVANAGARI = /[ऀ-ॿ]/;

export function hasHindiScript(text: string): boolean {
  return DEVANAGARI.test(text);
}

const CONSONANTS: Record<string, string> = {
  "क": "ک", "ख": "کھ", "ग": "گ", "घ": "گھ", "ङ": "ن",
  "च": "چ", "छ": "چھ", "ज": "ج", "झ": "جھ", "ञ": "ن",
  "ट": "ٹ", "ठ": "ٹھ", "ड": "ڈ", "ढ": "ڈھ", "ण": "ن",
  "त": "ت", "थ": "تھ", "द": "د", "ध": "دھ", "न": "ن",
  "प": "پ", "फ": "پھ", "ब": "ب", "भ": "بھ", "म": "م",
  "य": "ی", "र": "ر", "ल": "ل", "ळ": "ل", "व": "و",
  "श": "ش", "ष": "ش", "स": "س", "ह": "ہ",
};

// The same consonant with a nukta dot: the sounds Urdu takes from Arabic and Persian.
const WITH_NUKTA: Record<string, string> = {
  "क": "ق", "ख": "خ", "ग": "غ", "ज": "ز", "ड": "ڑ", "ढ": "ڑھ", "फ": "ف", "य": "ی",
};

// Vowel signs written after a consonant. Short i and u are left unwritten, as in Urdu.
const VOWEL_SIGNS: Record<string, string> = {
  "ा": "ا", "ी": "ی", "ू": "و", "ृ": "ر", "ो": "و", "ौ": "و", "ॉ": "ا", "ॅ": "", "ि": "", "ु": "",
};

const NUKTA = "़";
const VIRAMA = "्";
const NASALS = new Set(["ं", "ँ"]); // anusvara, chandrabindu
const isDevanagariLetter = (c?: string) => !!c && /[ऀ-ॣॱ-ॿ]/.test(c);
const isIndependentVowel = (c?: string) => !!c && /[ऄ-औ]/.test(c);

function independentVowel(c: string, wordStart: boolean, carried: boolean, wordEnd: boolean): string {
  if (wordStart) {
    const start: Record<string, string> = {
      "अ": "ا", "आ": "آ", "इ": "ا", "ई": "ای", "उ": "ا", "ऊ": "او", "ऋ": "ر",
      "ए": "ای", "ऐ": "ای", "ऑ": "آ", "ओ": "او", "औ": "او",
    };
    return start[c] ?? "";
  }
  if (carried) {
    // The previous short i or u is already written as ی or و (چاہیے، ہوا).
    const after: Record<string, string> = { "आ": "ا", "ए": wordEnd ? "ے" : "ی", "ऐ": wordEnd ? "ے" : "ی" };
    return after[c] ?? "";
  }
  // After a consonant or a long vowel, Urdu carries the vowel on a hamza (گئے، بھائی، جاؤ).
  const middle: Record<string, string> = {
    "अ": "ا", "आ": "آ", "इ": "ئ", "ई": "ئی", "उ": "ؤ", "ऊ": "ؤ", "ऋ": "ر",
    "ए": wordEnd ? "ئے" : "ئی", "ऐ": wordEnd ? "ئے" : "ئی", "ऑ": "آ", "ओ": "ؤ", "औ": "ؤ",
  };
  return middle[c] ?? "";
}

// Common words whose Urdu spelling the letter rules can't guess.
const WORDS: Record<string, string> = {
  "रूहाना": "روحانہ", "रुहाना": "روحانہ", "वो": "وہ", "वह": "وہ", "यह": "یہ", "ये": "یہ",
  "शुक्रिया": "شکریہ", "बिज़नेस": "بزنس", "बिजनेस": "بزنس", "पैसा": "پیسہ", "पैसे": "پیسے",
  "सलाम": "سلام", "अस्सलाम": "السلام", "अलैकुम": "علیکم", "इंशाअल्लाह": "ان شاء اللہ",
  "अल्लाह": "اللہ", "ज़रूरत": "ضرورت", "जरूरत": "ضرورت", "साहब": "صاحب", "तरह": "طرح",
  "सही": "صحیح", "ख़ुश": "خوش", "मसला": "مسئلہ", "मदद": "مدد", "वक़्त": "وقت", "वक्त": "وقت",
};

// Nukta letters (ज़) have two encodings, so compare words in one form.
const WORD_MAP = new Map(Object.entries(WORDS).map(([hindi, urdu]) => [hindi.normalize("NFD"), urdu]));

/** Rewrites any Hindi (Devanagari) script in the text as Urdu script, letter by letter. */
export function hindiToUrdu(input: string): string {
  if (!hasHindiScript(input)) return input;
  const withWords = input
    .normalize("NFD")
    .replace(/[ऀ-ॣॱ-ॿ]+/g, (word) => WORD_MAP.get(word) ?? word);
  const chars = Array.from(withWords);
  const wordEndsAfter = (index: number) => {
    let k = index + 1;
    while (NASALS.has(chars[k] ?? "")) k += 1;
    return !isDevanagariLetter(chars[k]);
  };

  let out = "";
  for (let i = 0; i < chars.length; i += 1) {
    const c = chars[i];
    const next = chars[i + 1];
    const prev = chars[i - 1];

    if (CONSONANTS[c] !== undefined) {
      if (next === NUKTA) {
        out += WITH_NUKTA[c] ?? CONSONANTS[c];
        i += 1;
      } else {
        out += CONSONANTS[c];
      }
      continue;
    }
    if (c === NUKTA || c === VIRAMA) continue;
    if (c === "ि") {
      out += isIndependentVowel(next) ? "ی" : "";
      continue;
    }
    if (c === "ु") {
      out += isIndependentVowel(next) ? "و" : "";
      continue;
    }
    if (c === "े" || c === "ै") {
      // میں، ہیں: before a nasal the vowel is ی; at the end of a word it is ے.
      out += wordEndsAfter(i) && !NASALS.has(next ?? "") ? "ے" : "ی";
      continue;
    }
    if (NASALS.has(c)) {
      out += isDevanagariLetter(next) ? "ن" : "ں";
      continue;
    }
    if (c === "ः") {
      out += "ہ";
      continue;
    }
    if (VOWEL_SIGNS[c] !== undefined) {
      out += VOWEL_SIGNS[c];
      continue;
    }
    if (isIndependentVowel(c)) {
      out += independentVowel(c, !isDevanagariLetter(prev), prev === "ि" || prev === "ु", wordEndsAfter(i));
      continue;
    }
    if (c === "।" || c === "॥") {
      out += "۔";
      continue;
    }
    if (c >= "०" && c <= "९") {
      out += String(c.charCodeAt(0) - 0x0966);
      continue;
    }
    out += c === "?" ? "؟" : c === "," ? "،" : c;
  }
  return out.normalize("NFC");
}
