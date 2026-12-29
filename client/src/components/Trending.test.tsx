// @vitest-environment jsdom
import type { TrendingGame, TrendingResponse } from '@rankrecs/shared'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clearAsyncCache } from '../lib/hooks'
import { Trending } from './Trending'

const game = (rank: number): TrendingGame => ({
  appId: 1000 + rank,
  name: `Game ${rank}`,
  imageUrl: '',
  headerImageUrl: '',
  price: 'Free to Play',
  priceCents: 2499,
  reviews: null,
  platforms: { windows: true, mac: false, linux: false },
  rank,
  rankChange: 0,
  peakPlayers: 1000,
})

// jsdom has no layout or IntersectionObserver: capture the observer so the test can "scroll".
let reachBottom: (() => void) | undefined
class FakeObserver {
  private callback: IntersectionObserverCallback
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
  }
  observe() {
    reachBottom = () =>
      this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
  }
  disconnect() {}
}

beforeEach(() => {
  reachBottom = undefined
  clearAsyncCache()
  const trending: TrendingResponse = { updatedAt: '2026-12-16T00:00:00.000Z', games: Array.from({ length: 30 }, (_, i) => game(i + 1)) }
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(trending)))
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  // Three columns, as on desktop.
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({ gridTemplateColumns: '300px 300px 300px' } as CSSStyleDeclaration)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('reveals four more rows each time the list nears the bottom, then says it has reached the end', async () => {
  render(
    <MemoryRouter>
      <Trending />
    </MemoryRouter>,
  )
  await screen.findByText('Game 12')
  // The observer starts in an effect, which can land just after the first paint.
  await waitFor(() => expect(reachBottom).toBeDefined())
  expect(screen.getAllByRole('listitem')).toHaveLength(12)
  expect(screen.queryByText(/top 30 this week/)).toBeNull()

  act(() => reachBottom!())
  expect(screen.getAllByRole('listitem')).toHaveLength(24)

  act(() => reachBottom!())
  expect(screen.getAllByRole('listitem')).toHaveLength(30)
  expect(screen.getByText('That’s the top 30 this week.')).toBeTruthy()
})
