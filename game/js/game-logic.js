// game-logic.js — LETTERSHED rules: validation, scoring and puzzle state.
// Pure logic, no DOM: the same rules drive the campaign, the daily seed
// puzzle and Zen mode, and every rejection tells the player exactly why.

import { WORD_SET, isOneLetterLess, shedLetter, nextWords } from "./words.js";

export const MIN_WORD_LENGTH = 3;

// Judge one guess against the current word. Returns { ok, reason, shed }:
// reason is a player-readable sentence, never a hidden failure.
export function judgeGuess(currentWord, guessRaw) {
  const guess = (guessRaw || "").trim().toLowerCase();
  if (guess.length === 0) return { ok: false, reason: "Type a word first." };
  if (!/^[a-z]+$/.test(guess)) return { ok: false, reason: "Letters only — no spaces or symbols." };
  if (guess === currentWord) return { ok: false, reason: "That is the same word. Shed one letter and rearrange!" };
  if (guess.length > currentWord.length - 1) {
    return { ok: false, reason: `Too long: shed exactly one letter, so play a ${currentWord.length - 1}-letter word.` };
  }
  if (guess.length < currentWord.length - 1) {
    return { ok: false, reason: `Too short: shed exactly one letter, so play a ${currentWord.length - 1}-letter word.` };
  }
  if (!isOneLetterLess(currentWord, guess)) {
    const foreign = firstForeignLetter(currentWord, guess);
    return {
      ok: false,
      reason: foreign
        ? `The letter "${foreign.toUpperCase()}" is not in ${currentWord.toUpperCase()} — use only its letters, minus one.`
        : "Those letters cannot be made from the word above, minus one.",
    };
  }
  if (!WORD_SET.has(guess)) {
    return { ok: false, reason: `"${guess.toUpperCase()}" uses the right letters but is not in our word list. Try another arrangement!` };
  }
  return { ok: true, reason: "", shed: shedLetter(currentWord, guess), word: guess };
}

function firstForeignLetter(currentWord, guess) {
  const pool = new Map();
  for (const ch of currentWord) pool.set(ch, (pool.get(ch) || 0) + 1);
  for (const ch of guess) {
    const left = (pool.get(ch) || 0) - 1;
    if (left < 0) return ch;
    pool.set(ch, left);
  }
  return null;
}

// Score for one accepted step: longer words and fast play earn more.
export function stepScore(wordLength, secondsUsed, hintUsed) {
  const base = wordLength * 20;
  const speedBonus = Math.max(0, 30 - Math.floor(secondsUsed) * 2);
  const hintPenalty = hintUsed ? 25 : 0;
  return Math.max(10, base + speedBonus - hintPenalty);
}

// Stars for a finished puzzle: 3 = no hints and no mistakes, 2 = clean-ish, 1 = finished.
export function puzzleStars(mistakes, hintsUsed) {
  if (mistakes === 0 && hintsUsed === 0) return 3;
  if (mistakes <= 2 && hintsUsed <= 1) return 2;
  return 1;
}

// A hint: one legal next word, chosen deterministically from the seed so a
// puzzle always hints the same word.
export function hintWord(currentWord, seed = 1) {
  const options = nextWords(currentWord);
  if (options.length === 0) return null;
  return options[Math.abs(seed) % options.length];
}

// Puzzle state machine (no DOM): steps, mistakes, hints, score, timing.
export class Puzzle {
  constructor(startWord, chainSeed = 1) {
    this.startWord = startWord;
    this.chainSeed = chainSeed;
    this.current = startWord;
    this.trail = [startWord];
    this.shedPile = [];
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.score = 0;
    this.stepStartedAt = Date.now();
    this.finished = false;
  }

  get done() {
    return this.current.length <= MIN_WORD_LENGTH;
  }

  guess(raw, now = Date.now()) {
    const verdict = judgeGuess(this.current, raw);
    if (!verdict.ok) {
      this.mistakes += 1;
      return verdict;
    }
    const seconds = (now - this.stepStartedAt) / 1000;
    const gained = stepScore(verdict.word.length, seconds, false);
    this.score += gained;
    this.shedPile.push(verdict.shed);
    this.current = verdict.word;
    this.trail.push(verdict.word);
    this.stepStartedAt = now;
    if (this.done) this.finished = true;
    return { ...verdict, gained };
  }

  useHint() {
    const word = hintWord(this.current, this.chainSeed + this.trail.length);
    if (word) this.hintsUsed += 1;
    return word;
  }
}
