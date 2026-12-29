// @vitest-environment jsdom
import type { GameDetails } from '@rankrecs/shared'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { GameHover } from './GamePreview'

const details: GameDetails = {
  appId: 1145360,
  name: 'Hades',
  type: 'game',
  shortDescription: 'Defy the god of the dead as you hack and slash out of the Underworld.',
  headerImageUrl: 'header.jpg',
  storeUrl: 'https://store.steampowered.com/app/1145360',
  isFree: false,
  price: { final: '$24.99', initial: null, discountPercent: 0, currency: 'USD' },
  releaseDate: 'Sep 17, 2020',
  comingSoon: false,
  developers: ['Supergiant Games'],
  publishers: ['Supergiant Games'],
  genres: ['Action', 'Indie', 'RPG'],
  categories: [],
  platforms: { windows: true, mac: true, linux: false },
  metacritic: null,
  recommendations: null,
  reviews: { label: 'Overwhelmingly Positive', percentPositive: 98, count: 250000 },
  screenshots: [
    { thumbnailUrl: 'one.jpg', fullUrl: 'one-full.jpg' },
    { thumbnailUrl: 'two.jpg', fullUrl: 'two-full.jpg' },
  ],
}

function stubHover(canHover: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: canHover && query.includes('hover'), media: query }))
}

const renderCard = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <ul>
          <GameHover game={{ appId: 1145360, name: 'Hades', imageUrl: 'capsule.jpg', headerImageUrl: 'header.jpg' }}>
            <a href="/games/1145360">Hades card</a>
          </GameHover>
        </ul>
      </AuthProvider>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) =>
      String(input) === '/api/games/1145360'
        ? Response.json(details)
        : Response.json({ error: { code: 'not_found', message: 'nope' } }, { status: 404 }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('game hover preview', () => {
  it('opens after a moment of hovering, with the game’s details, and closes on leaving', async () => {
    stubHover(true)
    renderCard()
    const card = screen.getByText('Hades card').closest('li')!

    fireEvent.mouseEnter(card)
    act(() => vi.advanceTimersByTime(300))
    expect(screen.queryByRole('dialog', { name: 'Hades' })).toBeNull()

    act(() => vi.advanceTimersByTime(200))
    const preview = screen.getByRole('dialog', { name: 'Hades' })
    // Opens at full size: shimmering stand-ins for the details, the buttons already there.
    expect(within(preview).getByLabelText('Loading details')).toBeTruthy()
    expect(within(preview).getByRole('link', { name: '+ Rank it' })).toBeTruthy()
    expect(within(preview).getByRole('link', { name: 'Details' }).getAttribute('href')).toBe('/games/1145360')
    await act(async () => vi.advanceTimersByTime(0))
    expect(within(preview).queryByLabelText('Loading details')).toBeNull()
    expect(preview.textContent).toContain('Defy the god of the dead')
    expect(preview.textContent).toContain('$24.99')
    expect(within(preview).getByRole('list', { name: 'Genres' }).textContent).toBe('ActionIndieRPG')
    expect(within(preview).getByRole('link', { name: '+ Rank it' })).toBeTruthy()
    expect([...preview.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual(['header.jpg', 'one.jpg'])

    // Clicking inside the preview (say, to rank the game) keeps it open.
    fireEvent.click(within(preview).getByRole('heading'))
    expect(screen.getByRole('dialog', { name: 'Hades' })).toBeTruthy()

    // Leaving: a moment's wait, then a quick fade.
    fireEvent.mouseLeave(card)
    act(() => vi.advanceTimersByTime(40))
    expect(preview.className).not.toContain('is-closing')
    act(() => vi.advanceTimersByTime(10))
    expect(preview.className).toContain('is-closing')
    act(() => vi.advanceTimersByTime(150))
    expect(screen.queryByRole('dialog', { name: 'Hades' })).toBeNull()
  })

  it('keeps the preview when the pointer comes back during the wait or the fade', async () => {
    stubHover(true)
    renderCard()
    const card = screen.getByText('Hades card').closest('li')!
    fireEvent.mouseEnter(card)
    await act(async () => vi.advanceTimersByTime(450))
    const preview = screen.getByRole('dialog', { name: 'Hades' })

    fireEvent.mouseLeave(card)
    act(() => vi.advanceTimersByTime(40))
    fireEvent.mouseEnter(card)
    act(() => vi.advanceTimersByTime(1000))
    expect(preview.className).not.toContain('is-closing')

    fireEvent.mouseLeave(card)
    act(() => vi.advanceTimersByTime(100))
    expect(preview.className).toContain('is-closing')
    fireEvent.mouseEnter(card)
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('dialog', { name: 'Hades' }).className).not.toContain('is-closing')
  })

  it('stays closed on touch screens, where a tap opens the game page', () => {
    stubHover(false)
    renderCard()

    fireEvent.mouseEnter(screen.getByText('Hades card').closest('li')!)
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
