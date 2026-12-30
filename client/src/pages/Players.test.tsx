// @vitest-environment jsdom
import type { OwnedGamesResponse, PlayerProfile } from '@rankrecs/shared'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAsyncCache } from '../lib/hooks'
import { Players } from './Players'

const MEMBER = '76561197960287930'

const profile = (onRankRecs: boolean): PlayerProfile => ({
  steamId: MEMBER,
  personaName: 'Gabe',
  profileUrl: `https://steamcommunity.com/profiles/${MEMBER}`,
  avatarUrl: '',
  isPublic: true,
  onRankRecs,
})
const library: OwnedGamesResponse = { steamId: MEMBER, gameCount: 0, games: [] }

function mockApi(onRankRecs = true) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.startsWith('/api/players/resolve?q=gaben')) return Response.json({ steamId: MEMBER })
      if (path.startsWith('/api/players/resolve')) {
        return Response.json({ error: { code: 'not_found', message: 'No Steam profile is named "nobody".' } }, { status: 404 })
      }
      if (path === `/api/players/${MEMBER}`) return Response.json(profile(onRankRecs))
      if (path === `/api/players/${MEMBER}/games`) return Response.json(library)
      return Response.json({ error: { code: 'not_found', message: 'nope' } }, { status: 404 })
    }),
  )
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <Players />
    </MemoryRouter>,
  )

/** Types into the lookup box and submits. */
async function lookUp(value: string) {
  fireEvent.change(screen.getByLabelText('Steam profile'), { target: { value } })
  await act(async () => {
    fireEvent.submit(screen.getByRole('button', { name: /Look up|Try again/ }).closest('form')!)
  })
  // Let the requests settle.
  await act(async () => {})
  await act(async () => {})
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Players lookup', () => {
  it('marks players on RankRecs, and everyone else as not listed', async () => {
    mockApi(true)
    renderPage()
    await lookUp('gaben')
    expect(screen.getByText('On RankRecs')).toBeTruthy()

    cleanup()
    clearAsyncCache()
    mockApi(false)
    renderPage()
    await lookUp('gaben')
    expect(screen.getByText('Not listed on RankRecs')).toBeTruthy()
  })

  it('shows a failed lookup beside the button, which says Try again for 5 seconds', async () => {
    mockApi()
    renderPage()
    await lookUp('nobody')

    expect(screen.getByRole('alert').textContent).toBe('No Steam profile is named "nobody".')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()

    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByRole('button', { name: 'Look up' })).toBeTruthy()
    // The message stays until a lookup works.
    expect(screen.getByRole('alert')).toBeTruthy()

    await lookUp('gaben')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Gabe')).toBeTruthy()
  })
})
