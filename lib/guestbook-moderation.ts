import crypto from "node:crypto";

export interface ModerationResult {
  ok: boolean;
  reason?: string;
}

export interface SanitizedGuestbookInput {
  name: string;
  message: string;
}

// Indonesian & English profanity, slurs, vulgarities, and spam keywords.
// Checked against normalized tokens (after diacritic/zero-width/leetspeak cleanup)
// with careful boundaries to avoid false positives on normal words (e.g. "kontak", "konten", "analisis").
const BLOCKED_EXACT_WORDS = new Set([
  // Indonesian vulgar / profanity
  "anjing",
  "anjir",
  "anjay",
  "anjg",
  "njing",
  "njir",
  "asu",
  "babi",
  "bangsat",
  "bgst",
  "bajingan",
  "brengsek",
  "bedebah",
  "bejad",
  "bencong",
  "banci",
  "bego",
  "bloon",
  "bodoh",
  "bokep",
  "bacot",
  "bacod",
  "bacotlu",
  "cacat",
  "celeng",
  "cibai",
  "cok",
  "cuk",
  "dancok",
  "dancuk",
  "jancok",
  "jancuk",
  "jnck",
  "entot",
  "ewe",
  "ewean",
  "goblok",
  "gblk",
  "goblog",
  "geblek",
  "idiot",
  "jablay",
  "jalang",
  "jembut",
  "jmb",
  "kampret",
  "kampang",
  "kaparat",
  "keparat",
  "kimak",
  "kntl",
  "kontol",
  "kntol",
  "kontl",
  "kunyuk",
  "lonte",
  "lonthe",
  "memek",
  "mmk",
  "meki",
  "monyet",
  "mampus",
  "ngentot",
  "ngentod",
  "ngtd",
  "ngewe",
  "nyepong",
  "sepong",
  "colmek",
  "coli",
  "onani",
  "pantek",
  "panteq",
  "perek",
  "pecun",
  "pepek",
  "peler",
  "pler",
  "pentil",
  "puki",
  "pukimak",
  "setan",
  "sialan",
  "sinting",
  "sompret",
  "sundal",
  "tai",
  "taik",
  "taek",
  "telek",
  "tempik",
  "tetek",
  "toket",
  "tolol",
  "tll",
  "titit",
  "tytyd",
  "udik",
  "vagina",
  "penis",
  "porno",
  "porn",
  "mesum",
  "sange",
  "sangean",
  "horny",
  "pelacur",
  "sundala",
  "telaso",
  "laso",
  "bujanginam",

  // English profanity / slurs / explicit
  "fuck",
  "fucker",
  "fucking",
  "fucked",
  "fck",
  "fuk",
  "motherfucker",
  "mf",
  "shit",
  "bullshit",
  "shitty",
  "bitch",
  "bitches",
  "bastard",
  "asshole",
  "dick",
  "dickhead",
  "cock",
  "pussy",
  "cunt",
  "whore",
  "slut",
  "wanker",
  "prick",
  "boobs",
  "tits",
  "nude",
  "nudes",
  "hentai",
  "nsfw",
  "rape",
  "rapist",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "retarded",
  "kys",

  // Indonesian gambling / spam keywords
  "judol",
  "togel",
  "slotgacor",
  "maxwin",
  "sbobet",
  "pragmatic",
  "gacor",
  "zeus",
  "scatter",
  "jpmaxwin",
  "boonline",
  "bandartogel",
]);

// High-confidence compound roots that are vulgar even when joined without spaces
// (carefully chosen to NEVER collide with legitimate ID/EN words)
const BLOCKED_SUBSTRINGS = [
  "kontol",
  "memek",
  "ngentot",
  "ngentod",
  "jancok",
  "jancuk",
  "dancok",
  "dancuk",
  "bangsat",
  "bajingan",
  "pukimak",
  "perek",
  "lonte",
  "jembut",
  "bokep",
  "colmek",
  "ngewe",
  "nyepong",
  "motherfuck",
  "fuckyou",
  "asshole",
  "nigger",
  "faggot",
  "slotgacor",
  "judionline",
  "situsslot",
  "linkslot",
  "depositpulsa",
  "bojudol",
];

// URL / spam promo detector
const SPAM_URL_REGEX =
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|id|xyz|site|online|vip|bet|win|top|club|info|link|gg|me)\b|t\.me\/|wa\.me\/|bit\.ly\/)/i;

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "6": "g",
  "7": "t",
  "8": "b",
  "@": "a",
  "$": "s",
  "!": "i",
  "|": "i",
  "+": "t",
};

function stripZeroWidthAndControl(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

function foldRepeatedChars(word: string): string {
  // Collapse 2+ identical consecutive letters into 1 for obfuscated profanity checks
  // e.g. "anjiiiiing" -> "anjing", "kooonntool" -> "kontol"
  return word.replace(/(.)\1+/g, "$1");
}

function normalizeForModeration(input: string): {
  tokens: string[];
  compact: string;
  compactFolded: string;
} {
  const cleaned = stripZeroWidthAndControl(input).toLowerCase();

  let mapped = "";
  for (const ch of cleaned) {
    mapped += LEET_MAP[ch] ?? ch;
  }

  // Split by non-alphanumeric into word tokens
  const tokens = mapped
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  // Also collapse single-letter spacing tricks like "k o n t o l" or "a.n.j.i.n.g"
  const compact = mapped.replace(/[^a-z]/g, "");
  const compactFolded = foldRepeatedChars(compact);

  return { tokens, compact, compactFolded };
}

export function sanitizePlainText(input: string, maxLength: number): string {
  return stripZeroWidthAndControl(input)
    .replace(/[<>]/g, "") // Prevent raw HTML tags
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
}

export function checkTextModeration(
  rawText: string,
  fieldLabel: "Nama" | "Pesan"
): ModerationResult {
  if (SPAM_URL_REGEX.test(rawText)) {
    return {
      ok: false,
      reason: `${fieldLabel} tidak diperbolehkan mengandung tautan/URL.`,
    };
  }

  const { tokens, compact, compactFolded } = normalizeForModeration(rawText);

  // 1. Exact token match (standard + folded elongation)
  for (const token of tokens) {
    if (
      BLOCKED_EXACT_WORDS.has(token) ||
      BLOCKED_EXACT_WORDS.has(foldRepeatedChars(token))
    ) {
      return {
        ok: false,
        reason: `${fieldLabel} mengandung kata yang tidak diperbolehkan.`,
      };
    }
  }

  // 2. Spaced-letter obfuscation check (e.g. "a n j i n g", "k.o.n.t.o.l")
  // Join adjacent 1-2 character tokens into candidate words
  let singleRun = "";
  const joinedSingles: string[] = [];
  for (const token of tokens) {
    if (token.length <= 2) {
      singleRun += token;
    } else {
      if (singleRun.length >= 3) joinedSingles.push(singleRun);
      singleRun = "";
    }
  }
  if (singleRun.length >= 3) joinedSingles.push(singleRun);

  for (const candidate of joinedSingles) {
    if (
      BLOCKED_EXACT_WORDS.has(candidate) ||
      BLOCKED_EXACT_WORDS.has(foldRepeatedChars(candidate))
    ) {
      return {
        ok: false,
        reason: `${fieldLabel} mengandung kata yang tidak diperbolehkan.`,
      };
    }
  }

  // 3. High-confidence vulgar/gambling substring check across compact string
  for (const sub of BLOCKED_SUBSTRINGS) {
    const foldedSub = foldRepeatedChars(sub);
    if (compact.includes(sub) || compactFolded.includes(foldedSub)) {
      return {
        ok: false,
        reason: `${fieldLabel} mengandung kata yang tidak diperbolehkan.`,
      };
    }
  }

  return { ok: true };
}

export function validateAndModerateInput(
  rawName: unknown,
  rawMessage: unknown
):
  | { ok: true; data: SanitizedGuestbookInput }
  | { ok: false; error: string } {
  if (typeof rawName !== "string" || typeof rawMessage !== "string") {
    return { ok: false, error: "Format nama dan pesan tidak valid." };
  }

  const name = sanitizePlainText(rawName, 32).replace(/\n+/g, " ").trim();
  const message = sanitizePlainText(rawMessage, 280);

  if (name.length < 2) {
    return { ok: false, error: "Nama minimal 2 karakter." };
  }

  if (message.length < 2) {
    return { ok: false, error: "Pesan minimal 2 karakter." };
  }

  // Reject keyboard-mash / spammy excessive repetition (e.g. "aaaaaaaaaaaa")
  if (/(.)\1{9,}/u.test(message)) {
    return {
      ok: false,
      error: "Pesan terdeteksi sebagai pengulangan karakter spam.",
    };
  }

  const nameCheck = checkTextModeration(name, "Nama");
  if (!nameCheck.ok) {
    return { ok: false, error: nameCheck.reason || "Nama tidak diperbolehkan." };
  }

  const messageCheck = checkTextModeration(message, "Pesan");
  if (!messageCheck.ok) {
    return {
      ok: false,
      error: messageCheck.reason || "Pesan tidak diperbolehkan.",
    };
  }

  return { ok: true, data: { name, message } };
}

export function hashClientIp(ip: string): string {
  const salt =
    process.env.GUESTBOOK_IP_SALT ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) ||
    "portfolio-guestbook-local-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
