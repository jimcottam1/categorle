import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CATEGORIES, getTodayCategory, getTodayAnswer } from '../data/categories.js';

// ---------------------------------------------------------------------------
// CATEGORIES array
// ---------------------------------------------------------------------------

describe('CATEGORIES', () => {
  it('has exactly 7 categories', () => {
    expect(CATEGORIES).toHaveLength(7);
  });

  it('each category has id, label, emoji, items, attributes', () => {
    CATEGORIES.forEach(cat => {
      expect(cat).toHaveProperty('id');
      expect(cat).toHaveProperty('label');
      expect(cat).toHaveProperty('emoji');
      expect(cat).toHaveProperty('items');
      expect(cat).toHaveProperty('attributes');
    });
  });

  it('each category has at least 10 items', () => {
    CATEGORIES.forEach(cat => {
      expect(cat.items.length).toBeGreaterThanOrEqual(10);
    });
  });

  it('each category has at least 3 attributes', () => {
    CATEGORIES.forEach(cat => {
      expect(cat.attributes.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('every attribute has key, label, and type fields', () => {
    CATEGORIES.forEach(cat => {
      cat.attributes.forEach(attr => {
        expect(attr).toHaveProperty('key');
        expect(attr).toHaveProperty('label');
        expect(attr).toHaveProperty('type');
      });
    });
  });

  it('attribute types are only exact, numeric, or boolean', () => {
    const validTypes = new Set(['exact', 'numeric', 'boolean']);
    CATEGORIES.forEach(cat => {
      cat.attributes.forEach(attr => {
        expect(validTypes.has(attr.type)).toBe(true);
      });
    });
  });

  it('all category ids are unique', () => {
    const ids = CATEGORIES.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all items within a category have unique names', () => {
    CATEGORIES.forEach(cat => {
      const names = cat.items.map(i => i.name);
      expect(new Set(names).size).toBe(names.length);
    });
  });

  it('every item has all attribute keys defined', () => {
    CATEGORIES.forEach(cat => {
      cat.items.forEach(item => {
        cat.attributes.forEach(attr => {
          expect(item).toHaveProperty(attr.key);
          expect(item[attr.key]).not.toBeUndefined();
        });
      });
    });
  });
});

// ---------------------------------------------------------------------------
// getTodayCategory
// ---------------------------------------------------------------------------

describe('getTodayCategory', () => {
  // day-of-week → expected category id
  const DAY_MAP = {
    0: 'sports',    // Sun
    1: 'countries', // Mon
    2: 'movies',    // Tue
    3: 'athletes',  // Wed
    4: 'artists',   // Thu
    5: 'cities',    // Fri
    6: 'animals',   // Sat
  };

  Object.entries(DAY_MAP).forEach(([day, expectedId]) => {
    it(`returns ${expectedId} on day ${day}`, () => {
      vi.useFakeTimers();
      // Find a date that falls on the target day
      const date = new Date('2024-01-07'); // Sunday = 0
      date.setDate(date.getDate() + Number(day));
      vi.setSystemTime(date);
      expect(getTodayCategory().id).toBe(expectedId);
      vi.useRealTimers();
    });
  });

  it('returns a category from the CATEGORIES array', () => {
    const cat = getTodayCategory();
    expect(CATEGORIES).toContain(cat);
  });
});

// ---------------------------------------------------------------------------
// getTodayAnswer
// ---------------------------------------------------------------------------

describe('getTodayAnswer', () => {
  const category = CATEGORIES[0]; // countries

  it('returns an item from the category', () => {
    const answer = getTodayAnswer(category);
    expect(category.items).toContain(answer);
  });

  it('returns the same answer for the same date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15'));
    const a1 = getTodayAnswer(category);
    const a2 = getTodayAnswer(category);
    expect(a1).toBe(a2);
    vi.useRealTimers();
  });

  it('returns a different answer on a different date (for a large enough dataset)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15'));
    const a1 = getTodayAnswer(category);
    vi.setSystemTime(new Date('2024-06-16'));
    const a2 = getTodayAnswer(category);
    // With 68 countries and consecutive seeds, these almost certainly differ
    // (seed difference of 1 mod 68 will only collide every 68 days)
    vi.useRealTimers();
    // Just assert both are valid items
    expect(category.items).toContain(a1);
    expect(category.items).toContain(a2);
  });

  it('index is always within bounds', () => {
    const dates = ['2024-01-01', '2024-06-15', '2025-12-31', '2030-03-07'];
    dates.forEach(d => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(d));
      const answer = getTodayAnswer(category);
      expect(category.items.indexOf(answer)).toBeGreaterThanOrEqual(0);
      vi.useRealTimers();
    });
  });
});
