import type { BrowseResponse, DiscoverRow, Genre, RecommendationRow, RecommendedGame, RisingGame } from '@rankrecs/shared'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Carousel } from '../components/Carousel'
import { HoverHelp } from '../components/HoverHelp'
import { ReviewBadge } from '../components/ReviewBadge'
import { ErrorMessage, Spinner } from '../components/Status'
import { api } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { useAsync } from '../lib/hooks'

const numberFormat = new Intl.NumberFormat()
const timeFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/**
 * Recommendations: "Because you play X" rows, then "Discover" rows of genres the user rarely plays.
 * With nothing to go on (signed out, no Steam, no games), a browsable list of rising games instead.
 */
export function ForYou() {
  const { state } = useAuth()
  const recs = useAsync(
    state.status === 'signedIn' ? `recs:${state.user.id}` : null,
    (signal) => api.getRecommendations(signal),
    { cache: true },
  )

  return (
    <section className="page">
      <h1>For You</h1>

      {(state.status === 'loading' || recs.status === 'loading') && <Spinner label="Finding games for you" />}
      {recs.status === 'error' && <ErrorMessage error={recs.error} onRetry={recs.retry} />}

      {state.status === 'signedOut' && (
        <Browse
          note={
            <>
              <Link to="/account">Sign in</Link> and connect Steam for picks based on the games you play.
            </>
          }
        />
      )}

      {recs.status === 'success' &&
        (recs.data.basedOn === null ? (
          <Browse
            note={
              <>
                <Link to="/account">Connect Steam</Link> or rank a few games for picks based on what you play. Steam
                game details must be public (Steam → Edit Profile → Privacy Settings → Game details → Public).
              </>
            }
          />
        ) : (
          <>
            <h2 className="recs-section-title">
              {recs.data.basedOn === 'library' ? 'Because you play…' : 'Because you ranked…'}
            </h2>
            <div className="recs">
              {recs.data.rows.map((row) => (
                <RecommendationRowView key={`${row.game.appId}:${row.genre ?? ''}`} row={row} />
              ))}
            </div>

            {recs.data.discover.length > 0 && (
              <>
                <h2 className="recs-section-title">Discover</h2>
                <p className="recs-section-hint muted">Well-reviewed games from genres you rarely play.</p>
                <div className="recs">
                  {recs.data.discover.map((row) => (
                    <DiscoverRowView key={row.genre} row={row} />
                  ))}
                </div>
              </>
            )}
          </>
        ))}
    </section>
  )
}

function GenreHelp() {
  return (
    <HoverHelp label="Why suggested by genre">
      Suggested by genre because there’s too little to go on yet: either no games in your library, or too few to
      find close matches. Rank or play more games for picks closer to your taste.
    </HoverHelp>
  )
}

function RecommendationRowView({ row }: { row: RecommendationRow }) {
  return (
    <section className="rec-row" aria-label={`Because you played ${row.game.name}${row.genre ? `: ${row.genre}` : ''}`}>
      <h3 className="rec-seed">
        <Link to={`/games/${row.game.appId}`} className="rec-seed-link">
          {row.game.imageUrl && <img src={row.game.imageUrl} alt="" width={92} height={35} />}
          <span>{row.game.name}</span>
        </Link>
        <span className="rec-arrow" aria-hidden="true">
          →
        </span>
        {row.genre ? (
          <>
            <span className="rec-genre">{row.genre}</span>
            <GenreHelp />
          </>
        ) : (
          <span className="muted">Consider</span>
        )}
      </h3>
      <Carousel label={`Games like ${row.game.name}`}>
        {row.recommendations.map((game) => (
          <RecommendationCard key={game.appId} game={game} />
        ))}
      </Carousel>
    </section>
  )
}

function DiscoverRowView({ row }: { row: DiscoverRow }) {
  return (
    <section className="rec-row" aria-label={`Discover ${row.genre}`}>
      <h3 className="rec-seed">
        <span className="rec-genre">{row.genre}</span>
        <span className="muted">a change from {row.insteadOf}</span>
      </h3>
      <Carousel label={`${row.genre} games`}>
        {row.games.map((game) => (
          <RecommendationCard key={game.appId} game={game} />
        ))}
      </Carousel>
    </section>
  )
}

const SOURCE_TEXT: Record<RecommendedGame['source'], (game: RecommendedGame) => string> = {
  community: (game) => `Loved by ${game.fans} players with your taste`,
  steam: () => 'Similar on Steam',
  genre: () => 'Popular in this genre',
}

function RecommendationCard({ game }: { game: RecommendedGame }) {
  return (
    <li>
      <Link to={`/games/${game.appId}`} className="trending-card">
        <div className="trending-image">
          <img src={game.headerImageUrl} alt="" loading="lazy" width={460} height={215} />
          {game.source === 'community' && <span className="rec-source">RankRecs pick</span>}
        </div>
        <div className="trending-body">
          <span className="result-name">{game.name}</span>
          <span className="result-meta">
            {SOURCE_TEXT[game.source](game)} · {game.price ?? 'Not for sale'}
          </span>
          {game.reviews && (
            <span className="result-meta">
              <ReviewBadge reviews={game.reviews} />
            </span>
          )}
        </div>
      </Link>
    </li>
  )
}

/**
 * Rising games, or popular games in the chosen genres. The filter is plain state, so it resets
 * whenever the page is left.
 */
function Browse({ note }: { note: ReactNode }) {
  const [genres, setGenres] = useState<Genre[]>([])
  const browse = useAsync(`browse:${genres.join(',')}`, (signal) => api.browse(genres, signal), { cache: true })

  // The last results stay on screen (fading out) while a new filter loads, then the new ones fade in.
  // Updated during render: React's pattern for state derived from a changing value.
  const [shown, setShown] = useState<{ data: BrowseResponse; genres: Genre[] } | null>(null)
  if (browse.status === 'success' && shown?.data !== browse.data) setShown({ data: browse.data, genres })
  const leaving = browse.status === 'loading' && shown !== null

  const toggle = (genre: Genre) =>
    setGenres((current) => (current.includes(genre) ? current.filter((g) => g !== genre) : [...current, genre]))

  const subtitle =
    shown === null
      ? null
      : shown.data.mode === 'rising'
        ? `Gaining players fastest over the last day · updated ${timeFormat.format(new Date(shown.data.updatedAt))}`
        : shown.data.mode === 'chart'
          ? 'Climbing Steam’s most played chart this week'
          : `Popular in ${shown.genres.join(', ')}`

  return (
    <>
      <p className="recs-note">
        <span>{note}</span>
        <GenreHelp />
      </p>

      {shown && (
        <div className="chip-group browse-genres" role="group" aria-label="Genres">
          <span className="chip-label">Genres</span>
          {shown.data.genres.map((genre) => (
            <button
              key={genre}
              type="button"
              className="chip"
              aria-pressed={genres.includes(genre)}
              disabled={!genres.includes(genre) && genres.length >= 5}
              onClick={() => toggle(genre)}
            >
              {genre}
            </button>
          ))}
          {genres.length > 0 && (
            <button type="button" className="chip chip-clear" onClick={() => setGenres([])}>
              Clear
            </button>
          )}
        </div>
      )}

      <section className="trending" aria-labelledby="browse-title">
        <div className="section-header">
          <h2 id="browse-title">{shown && shown.genres.length > 0 ? 'By genre' : 'Rising now'}</h2>
          {subtitle && <span className="muted">{subtitle}</span>}
        </div>
        {browse.status === 'loading' && !shown && <Spinner label="Loading games" />}
        {browse.status === 'error' && <ErrorMessage error={browse.error} onRetry={browse.retry} />}
        {browse.status !== 'error' && shown && (
          <div className="browse-results" aria-busy={leaving}>
            {/* Keyed by filter, so each new set of games mounts and fades in. */}
            <div key={shown.genres.join(',')} className={`browse-set${leaving ? ' is-leaving' : ''}`}>
              {shown.data.games.length === 0 ? (
                <p className="muted">Nothing here right now. Try other genres, or check back in a few hours.</p>
              ) : (
                <ol className="trending-grid">
                  {shown.data.games.map((game) => (
                    <BrowseCard key={game.appId} game={game} />
                  ))}
                </ol>
              )}
            </div>
            {leaving && (
              <div className="browse-pending">
                <Spinner label="Loading games" />
              </div>
            )}
          </div>
        )}
      </section>
    </>
  )
}

function BrowseCard({ game }: { game: RisingGame }) {
  const activity =
    game.growth !== null
      ? `+${Math.round((game.growth - 1) * 100)}% players today`
      : game.players !== null
        ? `${numberFormat.format(game.players)} at peak this week`
        : null
  return (
    <li>
      <Link to={`/games/${game.appId}`} className="trending-card">
        <div className="trending-image">
          <img src={game.headerImageUrl} alt="" loading="lazy" width={460} height={215} />
          {game.growth !== null && <span className="rec-source">Rising</span>}
        </div>
        <div className="trending-body">
          <span className="result-name">{game.name}</span>
          <span className="result-meta">
            {activity && <>{activity} · </>}
            {game.price ?? 'Not for sale'}
          </span>
          {game.reviews && (
            <span className="result-meta">
              <ReviewBadge reviews={game.reviews} />
            </span>
          )}
        </div>
      </Link>
    </li>
  )
}
