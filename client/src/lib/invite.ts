// The private-beta invite code. Kept in localStorage so it survives the Steam and Discord
// redirects, and sent with every auth request (see api.ts). The server only checks it when
// a new account would be created, so existing users never need one.

const STORAGE_KEY = 'rankrecs.invite'
const MAX_LENGTH = 64

export function getInvite(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setInvite(code: string) {
  const value = code.trim().slice(0, MAX_LENGTH)
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage unavailable: the code can't survive a redirect, but direct sign-ups still get it.
  }
}

/** Saves an invite from a shared link (?invite=CODE) and returns the current code. */
export function takeInviteFromUrl(search: string): string {
  const fromLink = new URLSearchParams(search).get('invite')
  if (fromLink) setInvite(fromLink)
  return getInvite()
}
