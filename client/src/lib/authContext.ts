import type { AuthSession, AuthUser } from '@rankrecs/shared'
import { createContext, useContext } from 'react'

export type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  | { status: 'signedIn'; user: AuthUser }

export interface AuthContextValue {
  state: AuthState
  /** Call with the session returned by any sign-in endpoint. */
  startSession: (session: AuthSession) => void
  updateUser: (user: AuthUser) => void
  signOut: () => Promise<void>
  /** Deletes the account on the server, then signs out. Throws if the server refuses. */
  deleteAccount: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
