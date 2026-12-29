import type { GameSearchResult, Genre } from '@rankrecs/shared'

/** Every genre that can be filtered by, in the order the filter lists them. */
export const GENRES = [
  'Action',
  'Adventure',
  'RPG',
  'Strategy',
  'Simulation',
  'Casual',
  'Puzzle',
  'Platformer',
  'Shooter',
  'Roguelike',
  'Survival',
  'Horror',
  'Open World',
  'Sandbox',
  'Racing',
  'Sports',
  'Fighting',
  'Card Game',
  'Visual Novel',
  'Rhythm',
  'Metroidvania',
  'MMORPG',
  'Tower Defense',
  'Indie',
] as const satisfies readonly Genre[]

/** Price ranges, in cents of the store currency (USD). A game matches any range that's picked. */
export const PRICE_RANGES = [
  { id: 'free', label: 'Free', matches: (cents: number) => cents === 0 },
  { id: 'under-10', label: 'Under $10', matches: (cents: number) => cents > 0 && cents < 1000 },
  { id: '10-30', label: '$10 to $30', matches: (cents: number) => cents >= 1000 && cents <= 3000 },
  { id: 'over-30', label: 'Over $30', matches: (cents: number) => cents > 3000 },
] as const

export type PriceRange = (typeof PRICE_RANGES)[number]['id']

export interface Filters {
  genres: Genre[]
  prices: PriceRange[]
}

export const NO_FILTERS: Filters = { genres: [], prices: [] }

export function filterCount(filters: Filters): number {
  return filters.genres.length + filters.prices.length
}

/** Whether a game is in one of the picked price ranges (any game when none are picked). */
export function matchesPrice(game: Pick<GameSearchResult, 'priceCents'>, prices: readonly PriceRange[]): boolean {
  if (prices.length === 0) return true
  const cents = game.priceCents
  if (cents === null) return false
  return PRICE_RANGES.some((range) => prices.includes(range.id) && range.matches(cents))
}

/** Whether a game has one of the picked genres (any game when none are picked). */
export function matchesGenre(game: { genres: readonly Genre[] }, genres: readonly Genre[]): boolean {
  return genres.length === 0 || game.genres.some((genre) => genres.includes(genre))
}

/** Adds the value if it's missing, removes it if it's there. */
export function toggled<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}
