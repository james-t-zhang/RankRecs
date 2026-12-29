import type { GameDetails } from '@rankrecs/shared'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { RankAction } from './RankAction'
import { ReviewBadge } from './ReviewBadge'

/** Hover this long before the preview opens, so sweeping across the cards doesn't flash it. */
const OPEN_DELAY = 450
/** After the pointer leaves, the preview waits this long, then fades out: coming back sooner keeps it. */
const CLOSE_DELAY = 50
/** Length of the fade out (matches .is-closing in index.css). Coming back during it also keeps it. */
const FADE_OUT = 150
/** Time each picture shows: 2.6s sped up by half. */
const SLIDE_INTERVAL = 1730
const GAP = 12
const MARGIN = 12

interface PreviewGame {
  appId: number
  name: string
  imageUrl: string
  headerImageUrl?: string
}

const canHover = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false

/**
 * A game card's <li>. With a mouse, hovering it enlarges the card (see .game-hover) and, after a
 * moment, opens a preview beside it over a dimmed, blurred page: screenshots, reviews, summary,
 * genres and the rank button. Touch screens have no hover, so a tap still opens the game's page.
 */
export function GameHover({ game, children }: { game: PreviewGame; children: ReactNode }) {
  const [state, setState] = useState<'closed' | 'open' | 'closing'>('closed')
  const anchorRef = useRef<HTMLLIElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const later = (delay: number, then: () => void) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(then, delay)
  }
  const fadeOut = () => {
    setState('closing')
    later(FADE_OUT, () => setState('closed'))
  }
  const closeNow = () => {
    clearTimeout(timer.current)
    setState('closed')
  }
  const enter = () => {
    if (!canHover()) return
    if (state === 'closed') later(OPEN_DELAY, () => setState('open'))
    else {
      // Back within the wait or the fade: keep showing it.
      clearTimeout(timer.current)
      setState('open')
    }
  }
  const leave = () => (state === 'closed' ? clearTimeout(timer.current) : later(CLOSE_DELAY, fadeOut))

  return (
    <li
      ref={anchorRef}
      className="game-hover"
      // The preview is portaled but still a React child, so moving onto it doesn't count as leaving.
      onMouseEnter={enter}
      onMouseLeave={leave}
      // Following the card's link closes it straight away. Clicks inside the preview bubble here
      // too (React follows portals), and must not close it: one may be starting a ranking.
      onClick={(e) => {
        if (anchorRef.current?.contains(e.target as Node)) closeNow()
      }}
    >
      {children}
      {state !== 'closed' &&
        createPortal(
          <GamePreview game={game} anchorRef={anchorRef} closing={state === 'closing'} onClose={closeNow} />,
          document.body,
        )}
    </li>
  )
}

function GamePreview({
  game,
  anchorRef,
  closing,
  onClose,
}: {
  game: PreviewGame
  anchorRef: RefObject<HTMLElement | null>
  closing: boolean
  onClose: () => void
}) {
  const details = useAsync(`game:${game.appId}`, (signal) => api.getGame(game.appId, signal), { cache: true })
  const popupRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)

  // Beside the card (right if it fits, else left, else over it), kept inside the viewport. Placed
  // again as the details load and the preview grows.
  useLayoutEffect(() => {
    const popup = popupRef.current
    if (!popup) return
    const place = () => {
      const anchor = anchorRef.current?.getBoundingClientRect()
      if (!anchor) return
      const { width, height } = popup.getBoundingClientRect()
      const left =
        anchor.right + GAP + width <= innerWidth - MARGIN
          ? anchor.right + GAP
          : anchor.left - GAP - width >= MARGIN
            ? anchor.left - GAP - width
            : Math.max(MARGIN, Math.min(anchor.left + anchor.width / 2 - width / 2, innerWidth - width - MARGIN))
      const top = Math.max(MARGIN, Math.min(anchor.top + anchor.height / 2 - height / 2, innerHeight - height - MARGIN))
      setPosition({ top, left })
    }
    place()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    observer?.observe(popup)
    return () => observer?.disconnect()
  }, [anchorRef])

  // Escape or scrolling the page closes it. A ranking started from it has its own dialog, which
  // handles Escape itself.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose()
    const onScroll = (e: Event) => !popupRef.current?.contains(e.target as Node) && onClose()
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [onClose])

  const data = details.status === 'success' ? details.data : null

  return (
    <>
      <div className={`game-preview-backdrop${closing ? ' is-closing' : ''}`} aria-hidden="true" />
      <div
        ref={popupRef}
        className={`game-preview${closing ? ' is-closing' : ''}`}
        role="dialog"
        aria-label={game.name}
        style={position ?? { visibility: 'hidden' }}
      >
        <Slideshow game={game} details={data} />
        <div className="game-preview-body">
          <h3 className="game-preview-title">
            <Link to={`/games/${game.appId}`} onClick={onClose}>
              {game.name}
            </Link>
          </h3>
          {data ? (
            <PreviewDetails game={data} />
          ) : (
            <PreviewPlaceholder failed={details.status === 'error'} />
          )}
          {/* Usable straight away: ranking only needs the game's id, name and picture. */}
          <div className="game-preview-actions">
            <RankAction
              game={
                data ?? {
                  appId: game.appId,
                  name: game.name,
                  headerImageUrl: game.headerImageUrl ?? game.imageUrl,
                  isFree: false,
                  price: null,
                }
              }
            />
            <Link to={`/games/${game.appId}`} className="button button-secondary" onClick={onClose}>
              Details
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * The price and rating line, a 4-line summary and one row of genres. Each has a fixed height, so
 * the placeholder below takes the same room and the preview doesn't grow when the details arrive.
 */
function PreviewDetails({ game }: { game: GameDetails }) {
  const price = game.isFree ? 'Free to play' : game.price ? game.price.final : game.comingSoon ? 'Coming soon' : null
  return (
    <div className="game-preview-details is-loaded">
      <p className="game-preview-meta">
        {price && <span className="game-preview-price">{price}</span>}
        {game.reviews && <ReviewBadge reviews={game.reviews} detailed />}
      </p>
      <p className="game-preview-summary">{game.shortDescription}</p>
      <ul className="tags game-preview-tags" aria-label="Genres">
        {game.genres.map((genre) => (
          <li key={genre} className="tag">
            {genre}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Shimmering stand-ins for the details while they load. */
function PreviewPlaceholder({ failed }: { failed: boolean }) {
  if (failed) {
    return (
      <div className="game-preview-details">
        <p className="game-preview-meta" />
        <p className="game-preview-summary">Couldn’t load the details. Open the game’s page to see them.</p>
        <div className="game-preview-tags" />
      </div>
    )
  }
  return (
    <div className="game-preview-details is-loading" aria-busy="true" aria-label="Loading details">
      <p className="game-preview-meta">
        <span className="skeleton" style={{ width: '22%' }} />
        <span className="skeleton" style={{ width: '48%' }} />
      </p>
      <p className="game-preview-summary">
        <span className="skeleton" />
        <span className="skeleton" />
        <span className="skeleton" />
        <span className="skeleton" style={{ width: '60%' }} />
      </p>
      <div className="game-preview-tags">
        <span className="skeleton skeleton-tag" />
        <span className="skeleton skeleton-tag" />
        <span className="skeleton skeleton-tag" />
      </div>
    </div>
  )
}

/** The header image, then Steam's screenshots, crossfading on a timer. */
function Slideshow({ game, details }: { game: PreviewGame; details: GameDetails | null }) {
  const images = [
    details?.headerImageUrl || game.headerImageUrl || game.imageUrl,
    ...(details?.screenshots.map((s) => s.thumbnailUrl) ?? []),
  ].filter(Boolean)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (images.length < 2) return
    const id = setInterval(() => setIndex((i) => (i + 1) % images.length), SLIDE_INTERVAL)
    return () => clearInterval(id)
  }, [images.length])

  return (
    <div className="game-preview-slides">
      {/* Images mount as their turn nears, so a quick look doesn't download them all. */}
      {images.slice(0, index + 2).map((src, i) => (
        <img key={src} src={src} alt="" className={i === index % images.length ? 'is-shown' : undefined} />
      ))}
      {images.length > 1 && (
        <span className="game-preview-dots" aria-hidden="true">
          {images.map((src, i) => (
            <span key={src} className={i === index % images.length ? 'is-shown' : undefined} />
          ))}
        </span>
      )}
    </div>
  )
}
