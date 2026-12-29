import type { TrendingGame } from '@rankrecs/shared'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api'
import { useAsync, useViewState } from '../lib/hooks'
import { ReviewBadge } from './ReviewBadge'
import { CardsLoading, ErrorMessage } from './Status'
import { GameHover } from './GamePreview'

/** Rows shown at first, and added each time the list nears the bottom of the screen. */
const ROWS_PER_BATCH = 4

/** How many cards fill one row right now (the grid's column count follows the screen width). */
function columnsOf(grid: HTMLElement | null): number {
  if (!grid) return 3
  return Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length)
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** Steam's weekly most-played games, shown on the home page while not searching. */
export function Trending() {
  const trending = useAsync('trending', (signal) => api.getTrending(signal), { cache: true })
  // Remembered per history entry, so coming back from a game keeps as many cards open as before.
  const [shown, setShown] = useViewState('trending-shown', 0)
  const gridRef = useRef<HTMLOListElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const total = trending.status === 'success' ? trending.data.games.length : 0
  // Until the grid is measured, start with 4 rows of 3 (the desktop layout).
  const count = Math.min(total, shown || ROWS_PER_BATCH * 3)

  // Infinite scroll: the whole chart is already loaded, so this only reveals more cards. It starts
  // well before the end of the list comes into view, so there's never anything to wait for.
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || count >= total || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        const columns = columnsOf(gridRef.current)
        // Grow by whole rows, rounding up any partial row from before a resize.
        setShown(Math.min(total, Math.ceil(count / columns) * columns + ROWS_PER_BATCH * columns))
      },
      { rootMargin: '0px 0px 800px 0px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [count, total, setShown])

  return (
    <section className="trending" aria-labelledby="trending-title">
      <div className="section-header">
        <h2 id="trending-title">Trending on Steam</h2>
        {trending.status === 'success' && (
          <span className="muted">Most played this week · updated {dateFormat.format(new Date(trending.data.updatedAt))}</span>
        )}
      </div>

      {trending.status === 'loading' && <CardsLoading label="Loading trending games" />}
      {trending.status === 'error' && <ErrorMessage error={trending.error} onRetry={trending.retry} />}
      {trending.status === 'success' &&
        (trending.data.games.length === 0 ? (
          <p className="muted">
            Steam hasn’t published this week’s chart yet. Search for a game above, or check back in a few hours.
          </p>
        ) : (
          <>
            <ol className="trending-grid" ref={gridRef}>
              {trending.data.games.slice(0, count).map((game) => (
                <TrendingCard key={game.appId} game={game} />
              ))}
            </ol>
            {count < total ? (
              <div ref={sentinelRef} aria-hidden="true" />
            ) : (
              <p className="muted trending-end">That’s the top {total} this week.</p>
            )}
          </>
        ))}
    </section>
  )
}

function RankChange({ change }: { change: number | null }) {
  if (change === null) return <span className="rank-change rank-new">New</span>
  if (change === 0) return <span className="rank-change rank-same" aria-label="Same rank as last week">–</span>
  const up = change > 0
  return (
    <span
      className={`rank-change ${up ? 'rank-up' : 'rank-down'}`}
      aria-label={`${up ? 'Up' : 'Down'} ${Math.abs(change)} since last week`}
    >
      {up ? '▲' : '▼'} {Math.abs(change)}
    </span>
  )
}

function TrendingCard({ game }: { game: TrendingGame }) {
  return (
    <GameHover game={game}>
      <Link to={`/games/${game.appId}`} className="trending-card">
        <div className="trending-image">
          <img src={game.headerImageUrl} alt="" loading="lazy" width={460} height={215} />
          <span className="trending-rank">#{game.rank}</span>
        </div>
        <div className="trending-body">
          <div className="trending-title-row">
            <span className="result-name">{game.name}</span>
            <RankChange change={game.rankChange} />
          </div>
          <span className="result-meta">
            {compact.format(game.peakPlayers)} peak players · {game.price ?? 'Not for sale'}
          </span>
          {game.reviews && (
            <span className="result-meta">
              <ReviewBadge reviews={game.reviews} />
            </span>
          )}
        </div>
      </Link>
    </GameHover>
  )
}
