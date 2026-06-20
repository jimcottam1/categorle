/**
 * UI helpers — build and update DOM elements.
 */

import { resultToEmoji } from './game.js';

/**
 * Render a completed guess row into the grid.
 */
export function renderGuessRow(gridEl, feedback, isAnswer = false) {
  const row = document.createElement('div');
  row.className = 'guess-row' + (isAnswer ? ' guess-row--answer' : '');

  feedback.forEach((f) => {
    const cell = document.createElement('div');
    cell.className = `cell cell--${f.result}`;

    const label = document.createElement('div');
    label.className = 'cell-label';
    label.textContent = f.label;

    const value = document.createElement('div');
    value.className = 'cell-value';

    if (f.type === 'boolean') {
      value.textContent = f.guessValue ? 'Yes' : 'No';
    } else if (f.type === 'numeric') {
      value.textContent = formatNumeric(f.guessValue, f.key);
      if (f.result === 'higher') value.textContent += ' ⬆️';
      else if (f.result === 'lower') value.textContent += ' ⬇️';
    } else {
      value.textContent = String(f.guessValue ?? '—');
    }

    cell.appendChild(label);
    cell.appendChild(value);
    row.appendChild(cell);
  });

  gridEl.appendChild(row);
}

/**
 * Render an empty placeholder row (unfilled guesses).
 */
export function renderEmptyRow(gridEl, attributes) {
  const row = document.createElement('div');
  row.className = 'guess-row guess-row--empty';
  attributes.forEach((attr) => {
    const cell = document.createElement('div');
    cell.className = 'cell cell--empty';
    const label = document.createElement('div');
    label.className = 'cell-label';
    label.textContent = attr.label;
    const value = document.createElement('div');
    value.className = 'cell-value';
    value.textContent = '—';
    cell.appendChild(label);
    cell.appendChild(value);
    row.appendChild(cell);
  });
  gridEl.appendChild(row);
}

/**
 * Render the attribute header row.
 */
export function renderHeaderRow(gridEl, attributes) {
  const row = document.createElement('div');
  row.className = 'guess-row guess-row--header';
  // Blank leading cell for the guess name column
  const nameCell = document.createElement('div');
  nameCell.className = 'cell cell--header cell--name';
  nameCell.textContent = 'Guess';
  row.appendChild(nameCell);
  attributes.forEach((attr) => {
    const cell = document.createElement('div');
    cell.className = 'cell cell--header';
    cell.textContent = attr.label;
    row.appendChild(cell);
  });
  gridEl.appendChild(row);
}

/**
 * Build the autocomplete dropdown from matching items.
 */
export function buildDropdown(dropdownEl, matches, onSelect) {
  dropdownEl.innerHTML = '';
  dropdownEl.hidden = matches.length === 0;
  matches.slice(0, 8).forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item.name;
    li.setAttribute('role', 'option');
    li.addEventListener('mousedown', (e) => {
      e.preventDefault(); // prevent input blur before click fires
      onSelect(item);
    });
    dropdownEl.appendChild(li);
  });
}

/**
 * Show a transient toast message.
 */
export function showToast(message, durationMs = 2500) {
  const existing = document.getElementById('toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  // Trigger animation
  requestAnimationFrame(() => toast.classList.add('toast--visible'));
  setTimeout(() => {
    toast.classList.remove('toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, durationMs);
}

/**
 * Render the stats modal content.
 */
export function renderStats(stats) {
  const pct = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  return `
    <div class="stats-grid">
      <div class="stat"><div class="stat-num">${stats.played}</div><div class="stat-lbl">Played</div></div>
      <div class="stat"><div class="stat-num">${pct}%</div><div class="stat-lbl">Win %</div></div>
      <div class="stat"><div class="stat-num">${stats.streak}</div><div class="stat-lbl">Streak</div></div>
      <div class="stat"><div class="stat-num">${stats.maxStreak}</div><div class="stat-lbl">Best Streak</div></div>
    </div>
    <div class="dist-title">Guess Distribution</div>
    <div class="distribution">
      ${stats.distribution.map((n, i) => {
        const max = Math.max(...stats.distribution, 1);
        const w = Math.round((n / max) * 100);
        return `<div class="dist-row">
          <span class="dist-label">${i + 1}</span>
          <div class="dist-bar" style="width:${Math.max(w, n > 0 ? 8 : 0)}%">${n}</div>
        </div>`;
      }).join('')}
    </div>
  `;
}

function formatNumeric(val, key) {
  if (val === undefined || val === null) return '—';
  if (key === 'population') {
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + 'B';
    if (val >= 1_000_000)     return (val / 1_000_000).toFixed(0) + 'M';
    return val.toLocaleString();
  }
  if (key === 'area') return val.toLocaleString() + ' km²';
  if (key === 'listeners') return val + 'M';
  return val.toLocaleString();
}
