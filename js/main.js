/**
 * Categorle — main entry point.
 * Wires up the game engine, UI, and DOM events.
 */

import { CATEGORIES, getTodayCategory, getTodayAnswer } from '../data/categories.js';
import {
  evaluateGuess, isWin, buildShareText,
  loadState, saveState, loadStats, saveStats, updateStats,
  MAX_GUESSES,
} from './game.js';
import { renderGuessRow, renderEmptyRow, buildDropdown, showToast, renderStats } from './ui.js';

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const category = getTodayCategory();
const answer   = getTodayAnswer(category);
const { attributes } = category;

let guesses     = []; // array of { item, feedback }
let gameOver    = false;
let shareText   = '';

// ---------------------------------------------------------------------------
// DOM refs
// ---------------------------------------------------------------------------

const gridEl        = document.getElementById('grid');
const inputEl       = document.getElementById('guess-input');
const guessBtnEl    = document.getElementById('guess-btn');
const dropdownEl    = document.getElementById('autocomplete-list');
const endPanelEl    = document.getElementById('end-panel');
const endTitleEl    = document.getElementById('end-title');
const endAnswerEl   = document.getElementById('end-answer');
const inputAreaEl   = document.getElementById('input-area');

// Category banner
document.getElementById('category-emoji').textContent = category.emoji;
document.getElementById('category-name').textContent  = category.label;
document.getElementById('category-day').textContent   =
  new Date().toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });

// ---------------------------------------------------------------------------
// Restore saved state
// ---------------------------------------------------------------------------

const saved = loadState();
if (saved?.categoryId === category.id) {
  guesses  = saved.guesses ?? [];
  gameOver = saved.gameOver ?? false;
  shareText = saved.shareText ?? '';
  guesses.forEach(({ feedback }) => renderGuessRow(gridEl, feedback));
  if (gameOver) {
    renderRemainingEmpty(0);
    showEndPanel(saved.won);
    inputAreaEl.hidden = true;
    setTimeout(() => showToast('Already played today — come back tomorrow for a new category! 🎯', 4000), 800);
  } else {
    renderRemainingEmpty(MAX_GUESSES - guesses.length);
  }
} else {
  renderRemainingEmpty(MAX_GUESSES);
  // First ever visit — no stats record means never played
  if (!localStorage.getItem('categorle_stats')) {
    openModal('modal-how');
  }
}

// ---------------------------------------------------------------------------
// Input & autocomplete
// ---------------------------------------------------------------------------

inputEl.addEventListener('input', () => {
  if (gameOver) return;
  const q = inputEl.value.trim().toLowerCase();
  if (q.length < 1) { dropdownEl.hidden = true; return; }
  const matches = category.items.filter((item) =>
    item.name.toLowerCase().includes(q)
  );
  buildDropdown(dropdownEl, matches, selectItem);
});

inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitGuess();
  if (e.key === 'Escape') { dropdownEl.hidden = true; }
  // Arrow keys navigate dropdown
  if (e.key === 'ArrowDown') {
    const first = dropdownEl.querySelector('li');
    first?.focus();
    e.preventDefault();
  }
});

dropdownEl.addEventListener('keydown', (e) => {
  const items = [...dropdownEl.querySelectorAll('li')];
  const idx   = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' && idx < items.length - 1) items[idx + 1].focus();
  if (e.key === 'ArrowUp')   { idx > 0 ? items[idx - 1].focus() : inputEl.focus(); }
  if (e.key === 'Enter' && idx >= 0) items[idx].dispatchEvent(new MouseEvent('mousedown'));
  if (e.key === 'Escape') { dropdownEl.hidden = true; inputEl.focus(); }
});

document.addEventListener('click', (e) => {
  if (!dropdownEl.contains(e.target) && e.target !== inputEl) {
    dropdownEl.hidden = true;
  }
});

let selectedItem = null;

function selectItem(item) {
  selectedItem = item;
  inputEl.value = item.name;
  dropdownEl.hidden = true;
  inputEl.focus();
}

guessBtnEl.addEventListener('click', submitGuess);

// ---------------------------------------------------------------------------
// Core guess logic
// ---------------------------------------------------------------------------

function submitGuess() {
  if (gameOver) return;

  // Resolve: prefer selected item, else try exact name match
  let item = selectedItem;
  if (!item) {
    const q = inputEl.value.trim().toLowerCase();
    item = category.items.find((i) => i.name.toLowerCase() === q) ?? null;
  }

  if (!item) {
    showToast('Pick a valid option from the list');
    return;
  }

  if (guesses.some((g) => g.item.name === item.name)) {
    showToast('Already guessed that!');
    return;
  }

  selectedItem = null;
  inputEl.value = '';
  dropdownEl.hidden = true;

  const feedback = evaluateGuess(item, answer, attributes);
  guesses.push({ item, feedback });

  // Rebuild grid
  rebuildGrid();

  const won  = isWin(feedback);
  const lost = !won && guesses.length >= MAX_GUESSES;

  if (won || lost) {
    endGame(won);
  } else {
    persistState(false, false);
  }
}

function endGame(won) {
  gameOver = true;
  const today = new Date().toLocaleDateString('en-IE', { day: 'numeric', month: 'short' });
  shareText = buildShareText(category, guesses.length, won, guesses.map((g) => g.feedback), today);

  // Update stats
  const stats = loadStats();
  const next  = updateStats(stats, won, guesses.length);
  saveStats(next);

  persistState(won, true);

  setTimeout(() => {
    inputAreaEl.hidden = true;
    showEndPanel(won);
  }, 600);
}

function showEndPanel(won) {
  endTitleEl.textContent = won
    ? `🎉 You got it in ${guesses.length}/${MAX_GUESSES}!`
    : `Better luck tomorrow!`;
  endAnswerEl.innerHTML = won
    ? `The answer was <strong>${answer.name}</strong>`
    : `The answer was <strong>${answer.name}</strong>`;
  endPanelEl.hidden = false;
}

// ---------------------------------------------------------------------------
// Grid rendering
// ---------------------------------------------------------------------------

function rebuildGrid() {
  gridEl.innerHTML = '';
  guesses.forEach(({ feedback }) => renderGuessRow(gridEl, feedback));
  renderRemainingEmpty(Math.max(0, MAX_GUESSES - guesses.length));
}

function renderRemainingEmpty(count) {
  for (let i = 0; i < count; i++) renderEmptyRow(gridEl, attributes);
}

// ---------------------------------------------------------------------------
// Sharing
// ---------------------------------------------------------------------------

document.getElementById('btn-share').addEventListener('click', share);
document.getElementById('btn-stats-end').addEventListener('click', openStats);

function share() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareText)
      .then(() => showToast('Copied to clipboard!'))
      .catch(() => showToast(shareText));
  } else {
    showToast('Copy: ' + shareText);
  }
}

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------

function openModal(id)  { document.getElementById(id).hidden = false; }
function closeModal(id) { document.getElementById(id).hidden = true; }

document.getElementById('btn-how').addEventListener('click',      () => openModal('modal-how'));
document.getElementById('close-how').addEventListener('click',    () => closeModal('modal-how'));
document.getElementById('btn-stats').addEventListener('click',    openStats);
document.getElementById('close-stats').addEventListener('click',  () => closeModal('modal-stats'));
document.getElementById('btn-schedule').addEventListener('click', openSchedule);
document.getElementById('close-schedule').addEventListener('click', () => closeModal('modal-schedule'));

// Close modals on backdrop click
['modal-how', 'modal-stats', 'modal-schedule'].forEach((id) => {
  document.getElementById(id).addEventListener('click', (e) => {
    if (e.target.id === id) closeModal(id);
  });
});

function openStats() {
  document.getElementById('stats-content').innerHTML = renderStats(loadStats());
  openModal('modal-stats');
}

function openSchedule() {
  const days  = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const order = [6, 0, 1, 2, 3, 4, 5]; // Sun=Sports, Mon=Countries, …
  const today = new Date().getDay();

  const rows = days.map((day, i) => {
    const cat     = CATEGORIES[order[i]];
    const isToday = i === today;
    return `<div class="schedule-row${isToday ? ' today' : ''}">
      <span class="schedule-day">${day.slice(0, 3)}</span>
      <span>${cat.emoji}</span>
      <span>${cat.label}</span>
      ${isToday ? '<span style="margin-left:auto;font-size:0.75rem;color:var(--green-light)">Today</span>' : ''}
    </div>`;
  }).join('');

  document.getElementById('schedule-content').innerHTML = `<div class="schedule">${rows}</div>`;
  openModal('modal-schedule');
}

// ---------------------------------------------------------------------------
// Persist
// ---------------------------------------------------------------------------

function persistState(won, over) {
  saveState({ categoryId: category.id, guesses, gameOver: over, won, shareText });
}
