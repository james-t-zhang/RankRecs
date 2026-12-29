// @vitest-environment jsdom
import type { AuthProviders } from '@rankrecs/shared'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../components/AuthProvider'
import { testUser } from '../test/fixtures'

const TOKEN = 't'.repeat(43)

function mockApi(deleteStatus: number) {
  const providers: AuthProviders = { google: null, steam: true, inviteOnly: false, discord: null }
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input)
    if (path === '/api/auth/providers') return Response.json(providers)
    if (path === '/api/auth/me' && init?.method === 'DELETE') {
      return deleteStatus === 204
        ? new Response(null, { status: 204 })
        : Response.json({ error: { code: 'internal', message: 'Something went wrong' } }, { status: deleteStatus })
    }
    if (path === '/api/auth/me') return Response.json(testUser())
    return Response.json({ error: { code: 'not_found', message: 'nope' } }, { status: 404 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const renderAccount = () =>
  render(
    <MemoryRouter initialEntries={['/account']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )

const deleteCalls = (fetchMock: ReturnType<typeof mockApi>) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE')

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('rankrecs.session', TOKEN)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('deleting an account', () => {
  it('asks to confirm, then deletes and signs out', async () => {
    const fetchMock = mockApi(204)
    renderAccount()

    fireEvent.click(await screen.findByRole('button', { name: 'Delete account…' }))
    expect(deleteCalls(fetchMock)).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete account…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete forever' }))

    await vi.waitFor(() => expect(localStorage.getItem('rankrecs.session')).toBeNull())
    expect(deleteCalls(fetchMock)).toHaveLength(1)
    expect(new Headers(deleteCalls(fetchMock)[0]![1]?.headers).get('Authorization')).toBe(`Bearer ${TOKEN}`)
    expect(screen.queryByRole('heading', { name: 'Delete account' })).toBeNull()
  })

  it('stays signed in and says so when the server fails', async () => {
    mockApi(500)
    renderAccount()

    fireEvent.click(await screen.findByRole('button', { name: 'Delete account…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete forever' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Something went wrong')
    expect(localStorage.getItem('rankrecs.session')).toBe(TOKEN)
    expect(screen.getByRole('button', { name: 'Delete forever' })).toBeTruthy()
  })
})
