// @vitest-environment jsdom
import type { AuthProviders } from '@rankrecs/shared'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { testUser } from '../test/fixtures'
import { AuthProvider } from './AuthProvider'

function mockApi(inviteOnly: boolean) {
  const providers: AuthProviders = { google: null, steam: true, inviteOnly, discord: null }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path === '/api/auth/providers') return Response.json(providers)
      if (path === '/api/auth/me') return Response.json(testUser())
      return Response.json({ error: { code: 'not_found', message: 'nope' } }, { status: 404 })
    }),
  )
}

const renderApp = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('private beta wall', () => {
  it('shows signed-out visitors only the sign-in wall, on any page', async () => {
    mockApi(true)
    renderApp('/rankings')

    expect(await screen.findByRole('heading', { name: 'Welcome to RankRecs' })).toBeTruthy()
    expect(screen.getByLabelText('Invite code')).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Rankings' })).toBeNull()
  })

  it('lets signed-out visitors read the privacy and terms pages, which the wall links to', async () => {
    mockApi(true)
    renderApp('/privacy')
    expect(await screen.findByRole('heading', { name: 'Privacy' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Welcome to RankRecs' })).toBeNull()
    cleanup()

    renderApp('/terms')
    expect(await screen.findByRole('heading', { name: 'Terms of use' })).toBeTruthy()
    cleanup()

    renderApp('/')
    await screen.findByRole('heading', { name: 'Welcome to RankRecs' })
    expect(screen.getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy')
  })

  it('opens the app once signed in', async () => {
    localStorage.setItem('rankrecs.session', 't'.repeat(43))
    mockApi(true)
    renderApp()

    expect(await screen.findByLabelText('Find a game')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Welcome to RankRecs' })).toBeNull()
  })

  it('stays open to everyone when sign-up is open', async () => {
    mockApi(false)
    renderApp()

    expect(await screen.findByLabelText('Find a game')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
  })
})
