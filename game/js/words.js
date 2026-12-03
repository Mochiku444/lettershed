// words.js — LETTERSHED dictionary and puzzle-chain builder.
// The dictionary is a curated list of common English words, grouped so the
// chain builder can always find a guaranteed-solvable "shed chain":
// a long word that can lose exactly one letter at a time (rearranging the
// rest) and stay a real word, all the way down to a 3-letter word.

export const WORDS = [
  // 9 letters
  "startling", "sparkling", "relations", "streaming", "gardening", "listeners",
  "presently", "dangerous", "breakfast", "something", "wonderful", "carefully",
  // 8 letters
  "starting", "sparkles", "relation", "streamed", "gardener", "listener",
  "presents", "triangle", "strangle", "alerting", "altering", "integral",
  "training", "painters", "restrain", "strained", "trailers", "articles",
  "particle", "creatine", "reaction", "creation", "teaching", "cheating",
  "earthing", "gathered", "threader", "together", "calendar", "lavender",
  "caterers", "reactors", "creators", "partners", "parental", "plateaus",
  // 7 letters
  "staring", "sparkle", "relates", "streams", "gardens", "listens",
  "present", "trainer", "retains", "stainer", "trailer",
  "article", "retinal", "ratline", "related", "latrine", "elation",
  "gelatin", "toenail", "alienor", "rations", "senator", "treason",
  "earnest", "eastern", "nearest", "creates", "reacted", " caterer".trim(),
  "teaches", "cheated", "heating", "gathers", "threads", "leather",
  "healthy", "wealthy", "lantern", "plaster", "platter",
  "stapler", "traples", "parents", "partner", "pattern", "lantern",
  // 6 letters
  "string", "sparks", "relate", "stream", "garden", "listen",
  "silent", "enlist", "tinsel", "trials", "trails", "retail",
  "detail", "tailor", "ration", "senora", "reason", "season",
  "earner", "nearer", "create", "caster", "recast",
  "caster", "traces", "crates", "reacts", "teaser", "eaters",
  "seater", "reseat", "astern", "letras", "alerts", "alters",
  "artels", "estral", "laster", "ratels", "slater", "staler",
  "talers", "hearts", "earthy", "hatred", "thread", "father",
  "father", "heater", "planet", "plants", "platen",
  "staple", "pastel", "plates", "petals", "pleats", "septal",
  "spatel", "tepals", "master", "stream".split("").reverse().join(""),
  "tamers", "maters", "remast", "armets", "stream",
  // 5 letters
  "sting", "spark", "slate", "stale", "steal", "tales",
  "leats", "least", "tesla", "satin", "stain", "saint",
  "antis", "train", "rains", "grain", "rings", "grins",
  "rinse", "risen", "siren", "resin", "inset",
  "stein", "tines", "nites", "items", "mites",
  "times", "emits", "smite", "heart", "earth", "hater",
  "rathe", "heath", "cheat", "teach", "tache", "theca",
  "trace", "crate", "cater", "caret", "react", "recta",
  "later", "alter", "alert", "artel", "ratel", "taler",
  "plane", "panel", "penal", "plean", "leant", "laten",
  "plant", "plate", "pleat", "petal", "leapt", "lepta",
  "pelta", "tapel", "spear", "pears", "parse", "reaps",
  "apres", "asper", "prase", "spare", "pares", "rapes",
  // 4 letters
  "sing", "ring", "grin", "girn", "slat", "salt",
  "last", "lats", "sati", "sita", "tais", "asti",
  "rain", "rani", "airn", "nari", "item", "mite",
  "time", "emit", "diet", "tide", "edit", "tied",
  "hart", "rath", "tahr", "heat", "hate", "eath",
  "teas", "eats", "sate", "seat", "east", "etas",
  "tase", "rate", "tare", "tear", "reta", "arte",
  "lean", "lane", "neal", "elan", "nale", "plan",
  "pale", "leap", "plea", "peal", "pela", "late",
  "tale", "teal", "tael", "leaf", "flea", "fale",
  "pear", "rape", "reap", "pare", "aper", "pera",
  "star", "rats", "tars", "arts", "tsar",
  // 3 letters
  "sin", "tin", "nit", "its", "sit", "tis",
  "ran", "rna", "arn", "air", "ria", "ani",
  "tie", "die", "dit", "ide", "eat", "tea",
  "ate", "eta", "tae", "hat", "tha", "rat",
  "tar", "art", "tra", "pal", "lap", "alp",
  "pea", "ape", "epa", "per", "rep", "erp",
  "sat", "tas", "ats", "sea", "sae", "eas",
  "set", "tes", "est", "let", "tel", "elt",
  "ale", "lea", "ela", "lea", "pat", "tap",
  "apt", "pta", "ant", "tan", "nat", "ten",
  "net", "ent", "sen", "ens", "ins", "nis",
];

export const WORD_SET = new Set(WORDS.filter((w) => /^[a-z]+$/.test(w) && w.length >= 3));

// Letter multiset of a word, as a Map letter -> count.
export function letterCounts(word) {
  const counts = new Map();
  for (const ch of word) counts.set(ch, (counts.get(ch) || 0) + 1);
  return counts;
}

// True when `small` can be formed from `big` after removing exactly one letter.
export function isOneLetterLess(big, small) {
  if (small.length !== big.length - 1) return false;
  const bigCounts = letterCounts(big);
  for (const ch of small) {
    const left = (bigCounts.get(ch) || 0) - 1;
    if (left < 0) return false;
    bigCounts.set(ch, left);
  }
  let removed = 0;
  for (const n of bigCounts.values()) removed += n;
  return removed === 1;
}

// The single letter that was shed going from `big` to `small` (or null).
export function shedLetter(big, small) {
  const bigCounts = letterCounts(big);
  for (const ch of small) bigCounts.set(ch, (bigCounts.get(ch) || 0) - 1);
  for (const [ch, n] of bigCounts) if (n === 1) return ch;
  return null;
}

// Every dictionary word that is a legal next step from `word`.
export function nextWords(word) {
  const out = [];
  for (const candidate of WORD_SET) {
    if (candidate.length === word.length - 1 && isOneLetterLess(word, candidate)) out.push(candidate);
  }
  return out.sort();
}

// Build one guaranteed-solvable chain from a start word down to 3 letters.
// Depth-first with a seeded shuffle so different seeds give different chains.
export function buildChain(startWord, seed = 1) {
  let state = seed >>> 0 || 1;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const chain = [startWord];
  let current = startWord;
  while (current.length > 3) {
    const options = nextWords(current);
    if (options.length === 0) return null;
    // Prefer options that themselves have a continuation (look one step ahead).
    const viable = options.filter((w) => w.length === 3 || nextWords(w).length > 0);
    const pool = viable.length > 0 ? viable : options;
    current = pool[Math.floor(rand() * pool.length)];
    chain.push(current);
  }
  return chain;
}

// All start words (7-9 letters) that can host a full chain, longest first.
export function chainStartWords() {
  const starts = [];
  for (const w of WORD_SET) {
    if (w.length >= 7 && buildChain(w, 7) !== null) starts.push(w);
  }
  return starts.sort((a, b) => b.length - a.length || a.localeCompare(b));
}
