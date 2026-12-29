import { useLayoutEffect, useRef, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Onboarding } from './Onboarding'
import { useScrollRestoration } from '../lib/scroll'
import { ErrorBoundary } from './ErrorBoundary'
import { ThemeToggle } from './ThemeToggle'
import { BetaWall } from './BetaWall'
import { Loading } from './Status'
import { api } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { useAsync } from '../lib/hooks'

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: '⌂' },
  { to: '/rankings', label: 'Rankings', icon: '★' },
  { to: '/for-you', label: 'For You', icon: '✦' },
  { to: '/players', label: 'Players', icon: '♟' },
  { to: '/account', label: 'Account', icon: '☺' },
] as const

/** Inset of the highlight inside each bottom-bar tab on mobile. */
const MOBILE_INSET = 6

/**
 * Moves one shared highlight behind the active tab, so switching tabs slides it across
 * (see .nav-indicator). Writes styles directly: it tracks the DOM, so no re-render is needed.
 */
function useNavIndicator(pathname: string, shown: boolean) {
  const navRef = useRef<HTMLElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const nav = navRef.current
    const indicator = indicatorRef.current
    if (!nav || !indicator) return

    function place(animate: boolean) {
      const active = nav!.querySelector<HTMLElement>('.nav-link.active')
      const el = indicator!
      // Pages outside the menu (a game's page, a sign-in callback) highlight nothing.
      if (!active) {
        el.style.opacity = '0'
        return
      }
      const inset = window.matchMedia('(min-width: 768px)').matches ? 0 : MOBILE_INSET
      el.classList.toggle('nav-indicator-animate', animate)
      el.style.opacity = '1'
      el.style.width = `${active.offsetWidth - inset * 2}px`
      el.style.height = `${active.offsetHeight - inset * 2}px`
      el.style.transform = `translate(${active.offsetLeft + inset}px, ${active.offsetTop + inset}px)`
    }

    // Slide between tabs, but appear in place on first load.
    place(indicator.dataset.placed === 'true')
    indicator.dataset.placed = 'true'

    const onResize = () => place(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [pathname, shown])

  return { navRef, indicatorRef }
}

/** The menu tab a path belongs to, or -1 for pages outside the menu (a game's page). */
function navIndexOf(pathname: string): number {
  return NAV_ITEMS.findIndex((item) =>
    item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(`${item.to}/`),
  )
}

/**
 * Tells the page transition (see ::view-transition in index.css) which way to slide, and turns
 * its styles on until it finishes (so they leave the theme wipe alone). Moving
 * right along the menu slides pages right, moving left slides them left, and from a page
 * outside the menu they only fade.
 */
function setPageDirection(from: number, to: number) {
  document.documentElement.dataset.pageDirection = from === -1 ? 'none' : to > from ? 'right' : 'left'
}

/** A left click with no modifier keys: ctrl-click and friends still open a new tab. */
function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

/**
 * During the private beta (the server has invite codes) signed-out visitors only get the sign-in
 * wall; the API refuses them anything else anyway. Sign-in callbacks and the privacy and terms
 * pages (which Google links to from its sign-in screen) still go through.
 */
const OPEN_PATHS = new Set(['/privacy', '/terms'])

function useBetaWall(pathname: string): 'wall' | 'pending' | null {
  const { state } = useAuth()
  const signedOut =
    state.status === 'signedOut' && !pathname.startsWith('/auth/callback/') && !OPEN_PATHS.has(pathname)
  // Fetched for everyone once sign-in is known: the Account page lists the same sign-in options,
  // and having them ready keeps its buttons from popping in as the page slides in.
  const providers = useAsync(state.status === 'loading' ? null : 'providers', (signal) => api.auth.providers(signal), {
    cache: true,
  })
  if (!signedOut) return null
  if (providers.status === 'loading') return 'pending'
  return providers.status === 'success' && providers.data.inviteOnly ? 'wall' : null
}

/** App shell: top bar on desktop, bottom tab bar on mobile (see index.css). */
export function Layout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const wall = useBetaWall(pathname)
  const { navRef, indicatorRef } = useNavIndicator(pathname, !wall)
  const activeIndex = navIndexOf(pathname)
  useScrollRestoration()

  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          Rank<span>Recs</span>
        </NavLink>
        {!wall && (
        <nav ref={navRef} className="nav" aria-label="Main">
          <span ref={indicatorRef} className="nav-indicator" aria-hidden="true" />
          {NAV_ITEMS.map((item, index) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className="nav-link"
              onClick={(event) => {
                if (index === activeIndex || !isPlainClick(event) || !document.startViewTransition) return
                event.preventDefault()
                setPageDirection(activeIndex, index)
                const transition = document.startViewTransition(() => flushSync(() => navigate(item.to)))
                // Done sliding: drop the direction, which also switches the slide styles off.
                const clear = () => delete document.documentElement.dataset.pageDirection
                transition.finished.then(clear, clear)
              }}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        )}
        <ThemeToggle />
      </header>
      <main className="content">
        <ErrorBoundary key={pathname}>
          {wall === 'wall' ? <BetaWall /> : wall === 'pending' ? <Loading /> : <Outlet />}
        </ErrorBoundary>
      </main>
      <Onboarding />
    </div>
  )
}
