import { COUNTRIES, COUNTRY_ATTRIBUTES } from './countries.js';
import { MOVIES, MOVIE_ATTRIBUTES } from './movies.js';
import { ATHLETES, ATHLETE_ATTRIBUTES } from './athletes.js';
import { ARTISTS, ARTIST_ATTRIBUTES } from './artists.js';
import { CITIES, CITY_ATTRIBUTES } from './cities.js';
import { ANIMALS, ANIMAL_ATTRIBUTES } from './animals.js';
import { SPORTS, SPORT_ATTRIBUTES } from './sports.js';

export const CATEGORIES = [
  { id: 'countries', label: 'Countries',      emoji: '🌍', items: COUNTRIES, attributes: COUNTRY_ATTRIBUTES },
  { id: 'movies',    label: 'Movies',         emoji: '🎬', items: MOVIES,    attributes: MOVIE_ATTRIBUTES   },
  { id: 'athletes',  label: 'Athletes',       emoji: '⚽', items: ATHLETES,  attributes: ATHLETE_ATTRIBUTES },
  { id: 'artists',   label: 'Music Artists',  emoji: '🎵', items: ARTISTS,   attributes: ARTIST_ATTRIBUTES  },
  { id: 'cities',    label: 'Cities',         emoji: '🏙️', items: CITIES,    attributes: CITY_ATTRIBUTES    },
  { id: 'animals',   label: 'Animals',        emoji: '🐾', items: ANIMALS,   attributes: ANIMAL_ATTRIBUTES  },
  { id: 'sports',    label: 'Sports',         emoji: '🏆', items: SPORTS,    attributes: SPORT_ATTRIBUTES   },
];

/** Returns today's category based on day of week (0=Sun … 6=Sat). */
export function getTodayCategory() {
  const dayIndex = new Date().getDay(); // 0 Sun, 1 Mon … 6 Sat
  // Map: Sun→Sports, Mon→Countries, Tue→Movies, Wed→Athletes,
  //      Thu→Artists, Fri→Cities, Sat→Animals
  const order = [6, 0, 1, 2, 3, 4, 5];
  return CATEGORIES[order[dayIndex]];
}

/**
 * Pick today's answer deterministically from the category items using
 * a date-based seed so everyone worldwide gets the same answer.
 */
export function getTodayAnswer(category) {
  const today = new Date();
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  const index = seed % category.items.length;
  return category.items[index];
}
