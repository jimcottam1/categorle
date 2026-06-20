/**
 * Core game logic — no DOM dependencies.
 * Handles guesses, feedback generation, state persistence, and sharing.
 */

const MAX_GUESSES = 6;
const NUMERIC_CLOSE_PCT = 0.2; // within 20% = yellow for numeric attributes

/**
 * Evaluate a single guess against the answer.
 * Returns an array of feedback objects, one per attribute.
 *
 * Feedback result values:
 *   'correct'  — exact match              → 🟩
 *   'close'    — numeric within 20%       → 🟨
 *   'higher'   — answer is higher         → ⬆️
 *   'lower'    — answer is lower          → ⬇️
 *   'wrong'    — no match                 → 🟥
 */
export function evaluateGuess(guess, answer, attributes) {
  return attributes.map((attr) => {
    const gVal = guess[attr.key];
    const aVal = answer[attr.key];

    if (attr.type === 'exact' || attr.type === 'boolean') {
      return { key: attr.key, label: attr.label, type: attr.type,
               guessValue: gVal, answerValue: aVal,
               result: gVal === aVal ? 'correct' : 'wrong' };
    }

    // numeric
    if (gVal === aVal) {
      return { key: attr.key, label: attr.label, type: attr.type,
               guessValue: gVal, answerValue: aVal, result: 'correct' };
    }
    const diff = Math.abs(gVal - aVal);
    const pct  = aVal !== 0 ? diff / aVal : diff;
    if (pct <= NUMERIC_CLOSE_PCT) {
      return { key: attr.key, label: attr.label, type: attr.type,
               guessValue: gVal, answerValue: aVal,
               result: aVal > gVal ? 'higher' : 'lower' };
    }
    return { key: attr.key, label: attr.label, type: attr.type,
             guessValue: gVal, answerValue: aVal,
             result: aVal > gVal ? 'higher' : 'lower' };
  });
}

/** True when all attribute feedback results are 'correct'. */
export function isWin(feedback) {
  return feedback.every((f) => f.result === 'correct');
}

/** Map a result string to an emoji for sharing. */
export function resultToEmoji(result) {
  switch (result) {
    case 'correct': return '🟩';
    case 'higher':  return '⬆️';
    case 'lower':   return '⬇️';
    default:        return '🟥';
  }
}

/**
 * Build the shareable emoji grid text.
 */
export function buildShareText(category, guessCount, won, allFeedback, dateStr) {
  const header = `Categorle ${dateStr} ${category.emoji} ${category.label}`;
  const result = won ? `${guessCount}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  const rows = allFeedback.map((row) => row.map((f) => resultToEmoji(f.result)).join('')).join('\n');
  return `${header}\n${rows}\n${result}`;
}

// ---------------------------------------------------------------------------
// State persistence (localStorage)
// ---------------------------------------------------------------------------

const STATE_KEY = 'categorle_state';

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (state.date !== todayKey()) return null; // stale — new day
    return state;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ ...state, date: todayKey() }));
  } catch { /* storage full or unavailable */ }
}

export function loadStats() {
  try {
    return JSON.parse(localStorage.getItem('categorle_stats') ?? 'null') ?? defaultStats();
  } catch {
    return defaultStats();
  }
}

function defaultStats() {
  return { played: 0, won: 0, streak: 0, maxStreak: 0, distribution: [0, 0, 0, 0, 0, 0] };
}

export function saveStats(stats) {
  try {
    localStorage.setItem('categorle_stats', JSON.stringify(stats));
  } catch { /* ignore */ }
}

export function updateStats(stats, won, guessCount) {
  const next = { ...stats, distribution: [...stats.distribution] };
  next.played++;
  if (won) {
    next.won++;
    next.streak++;
    next.maxStreak = Math.max(next.maxStreak, next.streak);
    next.distribution[guessCount - 1]++;
  } else {
    next.streak = 0;
  }
  return next;
}

export { MAX_GUESSES };
