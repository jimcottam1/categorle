import { describe, it, expect, beforeEach } from 'vitest';
import { renderGuessRow, renderEmptyRow, buildDropdown, showToast, renderStats } from '../js/ui.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeGrid() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

function makeDropdown() {
  const el = document.createElement('ul');
  document.body.appendChild(el);
  return el;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const ATTRS = [
  { key: 'continent', label: 'Continent', type: 'exact' },
  { key: 'population', label: 'Population', type: 'numeric' },
  { key: 'landlocked', label: 'Landlocked', type: 'boolean' },
];

const WIN_FEEDBACK = [
  { key: 'continent', label: 'Continent', type: 'exact',    guessValue: 'Europe',   result: 'correct' },
  { key: 'population', label: 'Population', type: 'numeric', guessValue: 68000000,  result: 'correct' },
  { key: 'landlocked', label: 'Landlocked', type: 'boolean', guessValue: false,     result: 'correct' },
];

const MIX_FEEDBACK = [
  { key: 'continent', label: 'Continent', type: 'exact',    guessValue: 'Americas', result: 'wrong'   },
  { key: 'population', label: 'Population', type: 'numeric', guessValue: 50000000,  result: 'higher'  },
  { key: 'landlocked', label: 'Landlocked', type: 'boolean', guessValue: true,      result: 'wrong'   },
];

// ---------------------------------------------------------------------------
// renderGuessRow
// ---------------------------------------------------------------------------

describe('renderGuessRow', () => {
  it('appends one row to the grid', () => {
    const grid = makeGrid();
    renderGuessRow(grid, WIN_FEEDBACK);
    expect(grid.querySelectorAll('.guess-row')).toHaveLength(1);
  });

  it('creates one cell per feedback entry', () => {
    const grid = makeGrid();
    renderGuessRow(grid, WIN_FEEDBACK);
    expect(grid.querySelectorAll('.cell')).toHaveLength(3);
  });

  it('applies cell--correct class for correct results', () => {
    const grid = makeGrid();
    renderGuessRow(grid, WIN_FEEDBACK);
    const cells = grid.querySelectorAll('.cell');
    cells.forEach(c => expect(c.classList.contains('cell--correct')).toBe(true));
  });

  it('applies cell--wrong for wrong results', () => {
    const grid = makeGrid();
    renderGuessRow(grid, MIX_FEEDBACK);
    const cells = grid.querySelectorAll('.cell');
    expect(cells[0].classList.contains('cell--wrong')).toBe(true);
  });

  it('applies cell--higher for higher result', () => {
    const grid = makeGrid();
    renderGuessRow(grid, MIX_FEEDBACK);
    const cells = grid.querySelectorAll('.cell');
    expect(cells[1].classList.contains('cell--higher')).toBe(true);
  });

  it('shows ⬆️ arrow in cell value for higher result', () => {
    const grid = makeGrid();
    renderGuessRow(grid, MIX_FEEDBACK);
    const cells = grid.querySelectorAll('.cell');
    expect(cells[1].querySelector('.cell-value').textContent).toContain('⬆️');
  });

  it('shows ⬇️ arrow for lower result', () => {
    const lowerFb = [{ ...MIX_FEEDBACK[1], result: 'lower' }];
    const grid = makeGrid();
    renderGuessRow(grid, lowerFb);
    expect(grid.querySelector('.cell-value').textContent).toContain('⬇️');
  });

  it('shows Yes/No for boolean type', () => {
    const grid = makeGrid();
    renderGuessRow(grid, WIN_FEEDBACK);
    const cells = grid.querySelectorAll('.cell');
    expect(cells[2].querySelector('.cell-value').textContent).toBe('No');
  });

  it('shows Yes for boolean true', () => {
    const fb = [{ key: 'landlocked', label: 'Landlocked', type: 'boolean', guessValue: true, result: 'correct' }];
    const grid = makeGrid();
    renderGuessRow(grid, fb);
    expect(grid.querySelector('.cell-value').textContent).toBe('Yes');
  });

  it('renders cell labels from feedback', () => {
    const grid = makeGrid();
    renderGuessRow(grid, WIN_FEEDBACK);
    const labels = [...grid.querySelectorAll('.cell-label')].map(el => el.textContent);
    expect(labels).toEqual(['Continent', 'Population', 'Landlocked']);
  });
});

// ---------------------------------------------------------------------------
// renderEmptyRow
// ---------------------------------------------------------------------------

describe('renderEmptyRow', () => {
  it('appends a row with the empty class', () => {
    const grid = makeGrid();
    renderEmptyRow(grid, ATTRS);
    expect(grid.querySelector('.guess-row--empty')).not.toBeNull();
  });

  it('creates one cell per attribute', () => {
    const grid = makeGrid();
    renderEmptyRow(grid, ATTRS);
    expect(grid.querySelectorAll('.cell--empty')).toHaveLength(3);
  });

  it('shows — as the placeholder value', () => {
    const grid = makeGrid();
    renderEmptyRow(grid, ATTRS);
    const values = [...grid.querySelectorAll('.cell-value')].map(el => el.textContent);
    expect(values.every(v => v === '—')).toBe(true);
  });

  it('renders attribute labels in each cell', () => {
    const grid = makeGrid();
    renderEmptyRow(grid, ATTRS);
    const labels = [...grid.querySelectorAll('.cell-label')].map(el => el.textContent);
    expect(labels).toEqual(['Continent', 'Population', 'Landlocked']);
  });
});

// ---------------------------------------------------------------------------
// buildDropdown
// ---------------------------------------------------------------------------

describe('buildDropdown', () => {
  const items = [
    { name: 'France' },
    { name: 'Finland' },
    { name: 'Germany' },
  ];

  it('hides the dropdown when matches array is empty', () => {
    const dd = makeDropdown();
    buildDropdown(dd, [], () => {});
    expect(dd.hidden).toBe(true);
  });

  it('shows the dropdown when matches exist', () => {
    const dd = makeDropdown();
    dd.hidden = true;
    buildDropdown(dd, items, () => {});
    expect(dd.hidden).toBe(false);
  });

  it('renders one li per match', () => {
    const dd = makeDropdown();
    buildDropdown(dd, items, () => {});
    expect(dd.querySelectorAll('li')).toHaveLength(3);
  });

  it('caps results at 8', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ name: `Item${i}` }));
    const dd = makeDropdown();
    buildDropdown(dd, many, () => {});
    expect(dd.querySelectorAll('li')).toHaveLength(8);
  });

  it('calls onSelect with the item on mousedown', () => {
    const dd = makeDropdown();
    let selected = null;
    buildDropdown(dd, items, (item) => { selected = item; });
    dd.querySelector('li').dispatchEvent(new MouseEvent('mousedown'));
    expect(selected).toEqual({ name: 'France' });
  });

  it('clears previous results before rendering new ones', () => {
    const dd = makeDropdown();
    buildDropdown(dd, items, () => {});
    buildDropdown(dd, [{ name: 'Spain' }], () => {});
    expect(dd.querySelectorAll('li')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// showToast
// ---------------------------------------------------------------------------

describe('showToast', () => {
  it('adds a toast element to the body', () => {
    showToast('Hello!', 100);
    expect(document.getElementById('toast')).not.toBeNull();
  });

  it('sets the toast text', () => {
    showToast('Test message', 100);
    expect(document.getElementById('toast').textContent).toBe('Test message');
  });

  it('replaces an existing toast', () => {
    showToast('First', 100);
    showToast('Second', 100);
    expect(document.querySelectorAll('#toast')).toHaveLength(1);
    expect(document.getElementById('toast').textContent).toBe('Second');
  });
});

// ---------------------------------------------------------------------------
// renderStats
// ---------------------------------------------------------------------------

describe('renderStats', () => {
  const stats = {
    played: 10, won: 7, streak: 3, maxStreak: 5,
    distribution: [2, 3, 1, 1, 0, 0],
  };

  it('returns an HTML string', () => {
    expect(typeof renderStats(stats)).toBe('string');
  });

  it('includes played count', () => {
    expect(renderStats(stats)).toContain('10');
  });

  it('includes win percentage', () => {
    expect(renderStats(stats)).toContain('70%');
  });

  it('includes streak', () => {
    expect(renderStats(stats)).toContain('3');
  });

  it('includes best streak', () => {
    expect(renderStats(stats)).toContain('5');
  });

  it('renders 6 distribution bars', () => {
    const div = document.createElement('div');
    div.innerHTML = renderStats(stats);
    expect(div.querySelectorAll('.dist-bar')).toHaveLength(6);
  });

  it('shows 0% win rate when played is 0', () => {
    const empty = { played: 0, won: 0, streak: 0, maxStreak: 0, distribution: [0,0,0,0,0,0] };
    expect(renderStats(empty)).toContain('0%');
  });
});
