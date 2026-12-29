import type { AuthSession, AuthUser } from '@rankrecs/shared'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiRequestError, setAuthToken } from '../lib/api'
import { AuthContext, type AuthState } from '../lib/authContext'
import { clearAsyncCache } from '../lib/hooks'

// The session token lives in localStorage so it survives reloads.
// (For the native apps this will move to Capacitor's Preferences storage.)
const STORAGE_KEY = 'rankrecs.session'

function readToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeToken(token: string | null) {
  try {
    if (token) localStorage.setItem(STORAGE_KEY, token)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage unavailable (private mode): the session lasts until reload.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    const token = readToken()
    // Attach the saved token before any page renders: pages start loading in their own effects,
    // which React runs before this component's, so setting it in the effect below is too late.
    if (token) setAuthToken(token)
    return token ? { status: 'loading', user: null } : { status: 'signedOut', user: null }
  })

  // Check the saved session is still valid.
  useEffect(() => {
    const token = readToken()
    if (!token) return
    const controller = new AbortController()
    api.auth.me(controller.signal).then(
      (user) => setState({ status: 'signedIn', user }),
      (err: unknown) => {
        if (controller.signal.aborted) return
        // Only forget the token if the server rejected it, not on a network blip.
        if (err instanceof ApiRequestError && err.status === 401) {
          writeToken(null)
          setAuthToken(null)
        }
        setState({ status: 'signedOut', user: null })
      },
    )
    return () => controller.abort()
  }, [])

  // Cached results (recommendations, linked accounts) depend on who's signed in: drop them on any change.
  const startSession = useCallback((session: AuthSession) => {
    clearAsyncCache()
    writeToken(session.token)
    setAuthToken(session.token)
    setState({ status: 'signedIn', user: session.user })
  }, [])

  const updateUser = useCallback((user: AuthUser) => {
    clearAsyncCache()
    setState({ status: 'signedIn', user })
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.auth.signOut()
    } catch {
      // Sign out locally even if the server can't be reached.
    }
    clearAsyncCache()
    writeToken(null)
    setAuthToken(null)
    setState({ status: 'signedOut', user: null })
  }, [])

  // Unlike signOut, failures are thrown: the account must really be gone before we say so.
  const deleteAccount = useCallback(async () => {
    await api.auth.deleteAccount()
    clearAsyncCache()
    writeToken(null)
    setAuthToken(null)
    setState({ status: 'signedOut', user: null })
  }, [])

  const value = useMemo(
    () => ({ state, startSession, updateUser, signOut, deleteAccount }),
    [state, startSession, updateUser, signOut, deleteAccount],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
