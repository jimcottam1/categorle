import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  evaluateGuess, isWin, buildShareText, resultToEmoji,
  loadState, saveState, loadStats, saveStats, updateStats,
  MAX_GUESSES,
} from '../js/game.js';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const ATTRS = [
  { key: 'continent', label: 'Continent', type: 'exact' },
  { key: 'population', label: 'Population', type: 'numeric' },
  { key: 'landlocked', label: 'Landlocked', type: 'boolean' },
];

const ANSWER = { name: 'France', continent: 'Europe', population: 68000000, landlocked: false };
const EXACT_GUESS  = { name: 'France',  continent: 'Europe',   population: 68000000,  landlocked: false };
const WRONG_GUESS  = { name: 'Brazil',  continent: 'Americas', population: 215000000, landlocked: false };
const CLOSE_GUESS  = { name: 'Germany', continent: 'Europe',   population: 77000000,  landlocked: false }; // pop within 20%

// ---------------------------------------------------------------------------
// evaluateGuess
// ---------------------------------------------------------------------------

describe('evaluateGuess', () => {
  it('returns correct for every attribute when guess === answer', () => {
    const fb = evaluateGuess(EXACT_GUESS, ANSWER, ATTRS);
    expect(fb.every(f => f.result === 'correct')).toBe(true);
  });

  it('marks exact-type mismatches as wrong', () => {
    const fb = evaluateGuess(WRONG_GUESS, ANSWER, ATTRS);
    const continent = fb.find(f => f.key === 'continent');
    expect(continent.result).toBe('wrong');
  });

  it('marks boolean match as correct', () => {
    const fb = evaluateGuess(EXACT_GUESS, ANSWER, ATTRS);
    const ll = fb.find(f => f.key === 'landlocked');
    expect(ll.result).toBe('correct');
  });

  it('marks boolean mismatch as wrong', () => {
    const guess = { ...ANSWER, landlocked: true };
    const fb = evaluateGuess(guess, ANSWER, ATTRS);
    const ll = fb.find(f => f.key === 'landlocked');
    expect(ll.result).toBe('wrong');
  });

  it('returns higher when answer population is greater', () => {
    const fb = evaluateGuess(CLOSE_GUESS, ANSWER, ATTRS);
    const pop = fb.find(f => f.key === 'population');
    // Germany ~77M, France 68M — answer is LOWER than guess
    expect(pop.result).toBe('lower');
  });

  it('returns lower when answer population is less', () => {
    const lowGuess = { ...ANSWER, population: 10000000 };
    const fb = evaluateGuess(lowGuess, ANSWER, ATTRS);
    const pop = fb.find(f => f.key === 'population');
    expect(pop.result).toBe('higher');
  });

  it('returns correct for exact numeric match', () => {
    const fb = evaluateGuess(EXACT_GUESS, ANSWER, ATTRS);
    const pop = fb.find(f => f.key === 'population');
    expect(pop.result).toBe('correct');
  });

  it('carries guessValue and answerValue in feedback', () => {
    const fb = evaluateGuess(WRONG_GUESS, ANSWER, ATTRS);
    const continent = fb.find(f => f.key === 'continent');
    expect(continent.guessValue).toBe('Americas');
    expect(continent.answerValue).toBe('Europe');
  });

  it('returns higher/lower even for values far outside 20% threshold', () => {
    const hugeGuess = { ...ANSWER, population: 1000000000 };
    const fb = evaluateGuess(hugeGuess, ANSWER, ATTRS);
    const pop = fb.find(f => f.key === 'population');
    expect(['higher', 'lower']).toContain(pop.result);
  });
});

// ---------------------------------------------------------------------------
// isWin
// ---------------------------------------------------------------------------

describe('isWin', () => {
  it('returns true when all results are correct', () => {
    const fb = evaluateGuess(EXACT_GUESS, ANSWER, ATTRS);
    expect(isWin(fb)).toBe(true);
  });

  it('returns false when any result is not correct', () => {
    const fb = evaluateGuess(WRONG_GUESS, ANSWER, ATTRS);
    expect(isWin(fb)).toBe(false);
  });

  it('returns false for a single wrong attribute', () => {
    const partialGuess = { ...ANSWER, continent: 'Asia' };
    const fb = evaluateGuess(partialGuess, ANSWER, ATTRS);
    expect(isWin(fb)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// resultToEmoji
// ---------------------------------------------------------------------------

describe('resultToEmoji', () => {
  it('maps correct → 🟩', () => expect(resultToEmoji('correct')).toBe('🟩'));
  it('maps higher  → ⬆️', () => expect(resultToEmoji('higher')).toBe('⬆️'));
  it('maps lower   → ⬇️', () => expect(resultToEmoji('lower')).toBe('⬇️'));
  it('maps wrong   → 🟥', () => expect(resultToEmoji('wrong')).toBe('🟥'));
  it('maps unknown → 🟥', () => expect(resultToEmoji('unknown')).toBe('🟥'));
});

// ---------------------------------------------------------------------------
// buildShareText
// ---------------------------------------------------------------------------

describe('buildShareText', () => {
  const category = { emoji: '🌍', label: 'Countries' };

  it('includes the category emoji and label', () => {
    const fb = [evaluateGuess(EXACT_GUESS, ANSWER, ATTRS)];
    const text = buildShareText(category, 1, true, fb, '20 Jun');
    expect(text).toContain('🌍');
    expect(text).toContain('Countries');
  });

  it('shows guessCount/MAX when won', () => {
    const fb = [evaluateGuess(EXACT_GUESS, ANSWER, ATTRS)];
    const text = buildShareText(category, 1, true, fb, '20 Jun');
    expect(text).toContain(`1/${MAX_GUESSES}`);
  });

  it('shows X/MAX when lost', () => {
    const fb = Array(6).fill(evaluateGuess(WRONG_GUESS, ANSWER, ATTRS));
    const text = buildShareText(category, 6, false, fb, '20 Jun');
    expect(text).toContain(`X/${MAX_GUESSES}`);
  });

  it('contains one emoji row per guess', () => {
    const rows = [
      evaluateGuess(WRONG_GUESS, ANSWER, ATTRS),
      evaluateGuess(EXACT_GUESS, ANSWER, ATTRS),
    ];
    const text = buildShareText(category, 2, true, rows, '20 Jun');
    const lines = text.trim().split('\n');
    // header line + 2 emoji rows + result line = 4 lines
    expect(lines.length).toBe(4);
  });
});

// ---------------------------------------------------------------------------
// MAX_GUESSES constant
// ---------------------------------------------------------------------------

describe('MAX_GUESSES', () => {
  it('is 6', () => expect(MAX_GUESSES).toBe(6));
});

// ---------------------------------------------------------------------------
// localStorage persistence
// ---------------------------------------------------------------------------

describe('first-visit detection', () => {
  beforeEach(() => localStorage.clear());

  it('no categorle_stats key when localStorage is empty', () => {
    expect(localStorage.getItem('categorle_stats')).toBeNull();
  });

  it('categorle_stats key exists after first saveStats call', () => {
    saveStats(loadStats());
    expect(localStorage.getItem('categorle_stats')).not.toBeNull();
  });
});

describe('state persistence', () => {
  beforeEach(() => localStorage.clear());

  it('loadState returns null when nothing saved', () => {
    expect(loadState()).toBeNull();
  });

  it('round-trips state through save/load', () => {
    saveState({ categoryId: 'countries', guesses: [], gameOver: false, won: false, shareText: '' });
    const state = loadState();
    expect(state).not.toBeNull();
    expect(state.categoryId).toBe('countries');
  });

  it('loadState returns null for a stale date', () => {
    // Save with yesterday's date key embedded
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const key = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;
    localStorage.setItem('categorle_state', JSON.stringify({ categoryId: 'countries', date: key }));
    expect(loadState()).toBeNull();
  });

  it('preserves guesses array through round-trip', () => {
    const guesses = [{ item: { name: 'Germany' }, feedback: [] }];
    saveState({ categoryId: 'countries', guesses, gameOver: false, won: false, shareText: '' });
    expect(loadState().guesses).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

describe('stats persistence', () => {
  beforeEach(() => localStorage.clear());

  it('loadStats returns defaults when nothing saved', () => {
    const stats = loadStats();
    expect(stats.played).toBe(0);
    expect(stats.won).toBe(0);
    expect(stats.streak).toBe(0);
    expect(stats.distribution).toHaveLength(6);
  });

  it('round-trips stats through save/load', () => {
    const stats = loadStats();
    const next = updateStats(stats, true, 3);
    saveStats(next);
    expect(loadStats().played).toBe(1);
  });
});

describe('updateStats', () => {
  const base = { played: 5, won: 3, streak: 2, maxStreak: 4, distribution: [0, 1, 2, 0, 0, 0] };

  it('increments played on every call', () => {
    expect(updateStats(base, true,  1).played).toBe(6);
    expect(updateStats(base, false, 1).played).toBe(6);
  });

  it('increments won and streak on a win', () => {
    const next = updateStats(base, true, 2);
    expect(next.won).toBe(4);
    expect(next.streak).toBe(3);
  });

  it('resets streak on a loss', () => {
    const next = updateStats(base, false, 6);
    expect(next.streak).toBe(0);
    expect(next.won).toBe(3); // unchanged
  });

  it('updates maxStreak when streak exceeds it', () => {
    const highStreak = { ...base, streak: 4 };
    const next = updateStats(highStreak, true, 1);
    expect(next.maxStreak).toBe(5);
  });

  it('does not update maxStreak below current', () => {
    const next = updateStats(base, true, 1);
    expect(next.maxStreak).toBe(4); // streak goes 2→3, still below maxStreak 4
  });

  it('increments the correct distribution bucket', () => {
    // base.distribution[1] starts at 1; after a win in 2 guesses → 2
    const next = updateStats(base, true, 2);
    expect(next.distribution[1]).toBe(2);
  });

  it('does not mutate the original stats object', () => {
    const distBefore = [...base.distribution];
    updateStats(base, true, 1);
    expect(base.played).toBe(5);
    expect(base.distribution).toEqual(distBefore);
  });
});
