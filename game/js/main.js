// main.js — LETTERSHED screen flow and input.
// Menu (with how-to-play + settings) -> Play (type or tap tiles, Enter sheds)
// -> End (stars, chain recap) -> next puzzle. Progress lives in localStorage.

import { buildChain, chainStartWords } from "./words.js";
import { Puzzle, puzzleStars } from "./game-logic.js";
import { unlockAudio, setMuted, isMuted, playKey, playShed, playError, playWin } from "./audio.js";

const SAVE_KEY = "lettershed-save-v1";
const CAMPAIGN_COUNT = 12;

const el = (id) => document.getElementById(id);
const screens = { menu: el("screen-menu"), play: el("screen-play"), end: el("screen-end") };

let save = loadSave();
let puzzle = null;
let puzzleIndex = 0; // campaign index, or -1 daily, -2 zen
let guess = "";
let timerId = null;
let puzzleStartedAt = 0;
let lastFrame = 0;

function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
    return {
      stars: Array.isArray(raw.stars) ? raw.stars : [],
      unlocked: Number.isInteger(raw.unlocked) ? raw.unlocked : 1,
      best: raw.best || 0,
      graphics: raw.graphics || defaultGraphics(),
      muted: !!raw.muted,
      zenBest: raw.zenBest || 0,
    };
  } catch {
    return { stars: [], unlocked: 1, best: 0, graphics: defaultGraphics(), muted: false, zenBest: 0 };
  }
}

function defaultGraphics() {
  return window.innerWidth < 760 ? "medium" : "high";
}

function storeSave() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

function showScreen(name) {
  for (const [key, node] of Object.entries(screens)) node.classList.toggle("hidden", key !== name);
}

// ---------- menu ----------

function renderMenu() {
  const map = el("campaign-map");
  map.innerHTML = "";
  const starts = chainStartWords();
  for (let i = 0; i < CAMPAIGN_COUNT; i++) {
    const btn = document.createElement("button");
    btn.className = "puzzle-btn" + (i < save.unlocked ? "" : " locked");
    const stars = save.stars[i] || 0;
    btn.innerHTML = `<span>${i + 1}</span><span class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span>`;
    btn.disabled = i >= save.unlocked;
    btn.title = i < save.unlocked ? `Puzzle ${i + 1}: shed ${starts[i % starts.length].toUpperCase()}` : "Finish the previous puzzle to unlock";
    btn.addEventListener("click", () => startCampaignPuzzle(i));
    map.appendChild(btn);
  }
  const totalStars = save.stars.reduce((a, b) => a + (b || 0), 0);
  el("progress-line").textContent =
    `Campaign: ${totalStars}★ of ${CAMPAIGN_COUNT * 3} · Best score ${save.best}` +
    (save.zenBest ? ` · Longest Zen chain ${save.zenBest} words` : "");
  document.querySelectorAll(".seg-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.preset === save.graphics));
  applyGraphics();
}

function applyGraphics() {
  el("app").dataset.graphics = save.graphics;
}

// ---------- starting puzzles ----------

function seededStart(index, extraSeed = 0) {
  const starts = chainStartWords();
  return starts[(index * 5 + extraSeed) % starts.length];
}

function startCampaignPuzzle(index) {
  puzzleIndex = index;
  const start = seededStart(index);
  const chain = buildChain(start, 1000 + index * 37);
  beginPuzzle(start, chain ? chain.length - 1 : 6, `Puzzle ${index + 1}`);
}

function startDaily() {
  puzzleIndex = -1;
  const now = new Date();
  const daySeed = now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();
  const starts = chainStartWords();
  const start = starts[daySeed % starts.length];
  beginPuzzle(start, 8, "Daily Shed");
}

function startZen() {
  puzzleIndex = -2;
  const starts = chainStartWords();
  const start = starts[Math.floor(Math.random() * starts.length)];
  beginPuzzle(start, 8, "Zen");
}

function beginPuzzle(startWord, _par, label) {
  unlockAudio();
  puzzle = new Puzzle(startWord, 500 + puzzleIndex * 13 + startWord.length);
  guess = "";
  puzzleStartedAt = performance.now();
  el("stat-puzzle").textContent = label.replace("Puzzle ", "#");
  showScreen("play");
  renderPlay(`Shed one letter from ${startWord.toUpperCase()} — rearrange the rest into a new word!`);
  startTimer();
}

// ---------- play screen ----------

function startTimer() {
  stopTimer();
  lastFrame = performance.now();
  const loop = (now) => {
    // Clamped delta: the clock only ever advances in small, honest steps.
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (puzzle && !puzzle.finished) {
      const elapsed = Math.floor((now - puzzleStartedAt) / 1000);
      el("stat-time").textContent = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
    }
    if (dt >= 0) timerId = requestAnimationFrame(loop);
  };
  timerId = requestAnimationFrame(loop);
}

function stopTimer() {
  if (timerId) cancelAnimationFrame(timerId);
  timerId = null;
}

function renderPlay(feedbackText, feedbackKind = "") {
  // Trail of finished words.
  const trail = el("trail");
  trail.innerHTML = "";
  puzzle.trail.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.textContent = "→";
      trail.appendChild(arrow);
    }
    const chip = document.createElement("span");
    chip.className = "chip" + (i === puzzle.trail.length - 1 ? " current" : "");
    chip.textContent = word;
    trail.appendChild(chip);
  });
  // Current word tiles.
  const current = el("current-word");
  current.innerHTML = "";
  for (const ch of puzzle.current) {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.textContent = ch;
    current.appendChild(tile);
  }
  el("shed-pile").textContent = puzzle.shedPile.length ? puzzle.shedPile.join(" ").toUpperCase() : "—";
  el("stat-score").textContent = puzzle.score;
  renderGuess();
  renderTileKeyboard();
  const fb = el("feedback");
  fb.textContent = feedbackText;
  fb.className = "feedback " + feedbackKind;
}

function renderGuess() {
  const zone = el("guess-tiles");
  zone.innerHTML = "";
  const targetLength = puzzle.current.length - 1;
  for (let i = 0; i < targetLength; i++) {
    const tile = document.createElement("div");
    tile.className = "tile" + (guess[i] ? " filled" : "");
    tile.textContent = guess[i] || "·";
    zone.appendChild(tile);
  }
}

function renderTileKeyboard() {
  // Tap targets: one button per distinct letter of the current word.
  const kb = el("tile-keyboard");
  kb.innerHTML = "";
  const pool = {};
  for (const ch of puzzle.current) pool[ch] = (pool[ch] || 0) + 1;
  for (const ch of guess) pool[ch] -= 1;
  for (const ch of Object.keys(pool).sort()) {
    const btn = document.createElement("button");
    btn.className = "key-btn";
    btn.textContent = ch;
    btn.disabled = pool[ch] <= 0;
    btn.addEventListener("click", () => addLetter(ch));
    kb.appendChild(btn);
  }
}

function addLetter(ch) {
  if (!puzzle || puzzle.finished) return;
  if (guess.length >= puzzle.current.length - 1) return;
  guess += ch;
  playKey();
  renderGuess();
  renderTileKeyboard();
}

function removeLetter() {
  guess = guess.slice(0, -1);
  renderGuess();
  renderTileKeyboard();
}

function submitGuess() {
  if (!puzzle || puzzle.finished) return;
  const before = puzzle.current;
  const verdict = puzzle.guess(guess);
  if (!verdict.ok) {
    playError();
    renderPlay(verdict.reason, "bad");
    return;
  }
  guess = "";
  playShed(0.4);
  if (puzzle.finished) {
    finishPuzzle();
  } else {
    renderPlay(
      `✓ ${before.toUpperCase()} → ${verdict.word.toUpperCase()} — you shed "${verdict.shed.toUpperCase()}" and earned +${verdict.gained}. ${puzzle.current.length - 3} shed${puzzle.current.length - 3 === 1 ? "" : "s"} to go!`,
      "good",
    );
  }
}

function useHint() {
  if (!puzzle || puzzle.finished) return;
  const word = puzzle.useHint();
  if (!word) {
    renderPlay("No hint available — this word is a dead end, but a chain was guaranteed… try Clear and another arrangement.", "bad");
    return;
  }
  puzzle.score = Math.max(0, puzzle.score - 25);
  guess = word;
  renderPlay(`Hint: "${word.toUpperCase()}" works — it sheds "${puzzle.current.toUpperCase().split("").find((c) => !word.includes(c)) || "?"}". Press “Shed it!” to play it (−25 points).`, "");
}

// ---------- end screen ----------

function finishPuzzle() {
  stopTimer();
  playWin();
  const stars = puzzleStars(puzzle.mistakes, puzzle.hintsUsed);
  const elapsed = Math.floor((performance.now() - puzzleStartedAt) / 1000);
  if (puzzleIndex >= 0) {
    save.stars[puzzleIndex] = Math.max(save.stars[puzzleIndex] || 0, stars);
    save.unlocked = Math.min(CAMPAIGN_COUNT, Math.max(save.unlocked, puzzleIndex + 2));
  }
  if (puzzleIndex === -2) save.zenBest = Math.max(save.zenBest, puzzle.trail.length);
  save.best = Math.max(save.best, puzzle.score);
  storeSave();
  el("end-title").textContent = puzzleIndex === -2 ? "Zen chain complete! 🌿" : "Puzzle complete! 🎉";
  el("end-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
  el("end-score").textContent = `Score ${puzzle.score} · ${elapsed}s · ${puzzle.mistakes} mistake${puzzle.mistakes === 1 ? "" : "s"} · ${puzzle.hintsUsed} hint${puzzle.hintsUsed === 1 ? "" : "s"}`;
  const chain = el("end-chain");
  chain.innerHTML = "";
  puzzle.trail.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.textContent = "→";
      chain.appendChild(arrow);
    }
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = word;
    chain.appendChild(chip);
  });
  el("end-note").textContent =
    `You shed ${puzzle.shedPile.join(", ").toUpperCase()} — one letter at a time — and landed on ${puzzle.current.toUpperCase()}.`;
  el("next-btn").style.display = puzzleIndex >= 0 && puzzleIndex < CAMPAIGN_COUNT - 1 ? "" : "none";
  showScreen("end");
}

// ---------- wiring ----------

function init() {
  setMuted(save.muted);
  el("sound-btn").textContent = save.muted ? "🔇 Muted" : "🔊 Sound";
  el("sound-btn").addEventListener("click", () => {
    save.muted = !save.muted;
    setMuted(save.muted);
    el("sound-btn").textContent = save.muted ? "🔇 Muted" : "🔊 Sound";
    storeSave();
    if (!isMuted()) unlockAudio();
  });
  document.querySelectorAll(".seg-btn").forEach((b) =>
    b.addEventListener("click", () => {
      save.graphics = b.dataset.preset;
      storeSave();
      renderMenu();
    }));
  el("daily-btn").addEventListener("click", startDaily);
  el("zen-btn").addEventListener("click", startZen);
  el("quit-btn").addEventListener("click", () => { stopTimer(); renderMenu(); showScreen("menu"); });
  el("play-btn").addEventListener("click", submitGuess);
  el("clear-btn").addEventListener("click", () => { guess = ""; renderGuess(); renderTileKeyboard(); });
  el("hint-btn").addEventListener("click", useHint);
  el("next-btn").addEventListener("click", () => startCampaignPuzzle(puzzleIndex + 1));
  el("replay-btn").addEventListener("click", () => {
    if (puzzleIndex >= 0) startCampaignPuzzle(puzzleIndex);
    else if (puzzleIndex === -1) startDaily();
    else startZen();
  });
  el("end-menu-btn").addEventListener("click", () => { renderMenu(); showScreen("menu"); });

  document.addEventListener("keydown", (event) => {
    unlockAudio();
    if (screens.play.classList.contains("hidden")) return;
    if (/^[a-zA-Z]$/.test(event.key)) addLetter(event.key.toLowerCase());
    else if (event.key === "Backspace") { event.preventDefault(); removeLetter(); }
    else if (event.key === "Enter") submitGuess();
    else if (event.key.toLowerCase() === "h" && event.key.length === 1 && guess.length === 0) useHint();
  });
  document.addEventListener("pointerdown", unlockAudio, { once: true });
  window.addEventListener("resize", applyGraphics);

  renderMenu();
  stageScreenshotScene();
}

// Screenshot staging: ?shot=play / ?shot=end open the real game in a real
// mid-game / finished state, so the maker's screenshots are honest renders
// of actual play (the same states a player reaches by playing).
function stageScreenshotScene() {
  const shot = new URLSearchParams(location.search).get("shot");
  if (!shot) return;
  if (shot === "play" || shot === "end") {
    puzzleIndex = 0;
    puzzle = new Puzzle("startling", 513);
    puzzle.guess("starting");
    puzzle.guess("staring");
    guess = "strin";
    puzzleStartedAt = performance.now() - 47000;
    el("stat-puzzle").textContent = "#1";
    if (shot === "play") {
      showScreen("play");
      renderPlay('Type a 6-letter word using STARING\'s letters, minus one. "STRING" would shed the A!', "");
      startTimer();
    } else {
      puzzle.guess("string");
      puzzle.guess("sting");
      puzzle.guess("sing");
      puzzle.guess("sin");
      finishPuzzle();
    }
  }
}

init();
