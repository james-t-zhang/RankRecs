import type { BrowseResponse, DiscoverRow, Genre, RecommendationRow, RecommendedGame, RisingGame } from '@rankrecs/shared'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Carousel } from '../components/Carousel'
import { FilterButton } from '../components/FilterDialog'
import { GameHover } from '../components/GamePreview'
import { HoverHelp } from '../components/HoverHelp'
import { ReviewBadge } from '../components/ReviewBadge'
import { CardsLoading, ErrorMessage, Loading } from '../components/Status'
import { api } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { useAsync } from '../lib/hooks'
import { GENRES, matchesGenre, matchesPrice, NO_FILTERS, type Filters } from '../lib/filters'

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

  // Plain state, so the filters reset whenever the page is left.
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const personal = recs.status === 'success' && recs.data.basedOn !== null ? recs.data : null
  const browsing = state.status === 'signedOut' || (recs.status === 'success' && recs.data.basedOn === null)

  // Personal picks are filtered here, so only genres they have are offered. Browsing asks the
  // server for any genre, up to 5 at once.
  const genreOptions = personal
    ? GENRES.filter((genre) =>
        [...personal.rows.flatMap((r) => r.recommendations), ...personal.discover.flatMap((r) => r.games)].some(
          (game) => game.genres.includes(genre),
        ),
      )
    : GENRES
  const keep = (game: RecommendedGame) => matchesGenre(game, filters.genres) && matchesPrice(game, filters.prices)
  const rows = personal
    ? personal.rows
        .map((row) => ({ ...row, recommendations: row.recommendations.filter(keep) }))
        .filter((row) => row.recommendations.length > 0)
    : []
  const discover = personal
    ? personal.discover.map((row) => ({ ...row, games: row.games.filter(keep) })).filter((row) => row.games.length > 0)
    : []

  return (
    <section className="page">
      <div className="page-title-row">
        <h1>For You</h1>
        {(personal || browsing) && (
          <FilterButton
            filters={filters}
            onChange={setFilters}
            genres={genreOptions}
            maxGenres={personal ? undefined : 5}
          />
        )}
      </div>

      {(state.status === 'loading' || recs.status === 'loading') && <CardsLoading label="Finding games for you" />}
      {recs.status === 'error' && <ErrorMessage error={recs.error} onRetry={recs.retry} />}

      {state.status === 'signedOut' && (
        <Browse
          filters={filters}
          onClearFilters={() => setFilters(NO_FILTERS)}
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
            filters={filters}
            onClearFilters={() => setFilters(NO_FILTERS)}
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
            {rows.length === 0 && discover.length === 0 && (
              <NoMatches onClear={() => setFilters(NO_FILTERS)} />
            )}
            <div className="recs">
              {rows.map((row) => (
                <RecommendationRowView key={`${row.game.appId}:${row.genre ?? ''}`} row={row} />
              ))}
            </div>

            {discover.length > 0 && (
              <>
                <h2 className="recs-section-title">Discover</h2>
                <p className="recs-section-hint muted">Well-reviewed games from genres you rarely play.</p>
                <div className="recs">
                  {discover.map((row) => (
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

function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <p className="muted no-matches">
      No recommendations match these filters.{' '}
      <button type="button" className="link-button" onClick={onClear}>
        Clear filters
      </button>
    </p>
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
    <GameHover game={game}>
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
    </GameHover>
  )
}

/**
 * Rising games, or popular games in the chosen genres (asked of the server), narrowed to the
 * chosen prices (here).
 */
function Browse({ note, filters, onClearFilters }: { note: ReactNode; filters: Filters; onClearFilters: () => void }) {
  const genres = filters.genres
  const browse = useAsync(`browse:${genres.join(',')}`, (signal) => api.browse(genres, signal), { cache: true })

  // The last results stay on screen (fading out) while a new filter loads, then the new ones fade in.
  // Updated during render: React's pattern for state derived from a changing value.
  const [shown, setShown] = useState<{ data: BrowseResponse; genres: Genre[] } | null>(null)
  if (browse.status === 'success' && shown?.data !== browse.data) setShown({ data: browse.data, genres })
  const leaving = browse.status === 'loading' && shown !== null

  const games = shown ? shown.data.games.filter((game) => matchesPrice(game, filters.prices)) : []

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

      <section className="trending" aria-labelledby="browse-title">
        <div className="section-header">
          <h2 id="browse-title">{shown && shown.genres.length > 0 ? 'By genre' : 'Rising now'}</h2>
          {subtitle && <span className="muted">{subtitle}</span>}
        </div>
        {browse.status === 'loading' && !shown && <CardsLoading />}
        {browse.status === 'error' && <ErrorMessage error={browse.error} onRetry={browse.retry} />}
        {browse.status !== 'error' && shown && (
          <div className="browse-results" aria-busy={leaving}>
            {/* Keyed by filter, so each new set of games mounts and fades in. */}
            <div key={shown.genres.join(',')} className={`browse-set${leaving ? ' is-leaving' : ''}`}>
              {shown.data.games.length === 0 ? (
                <p className="muted">Nothing here right now. Try other genres, or check back in a few hours.</p>
              ) : games.length === 0 ? (
                <NoMatches onClear={onClearFilters} />
              ) : (
                <ol className="trending-grid">
                  {games.map((game) => (
                    <BrowseCard key={game.appId} game={game} />
                  ))}
                </ol>
              )}
            </div>
            {leaving && (
              <div className="browse-pending">
                <Loading label="Loading games" />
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
    <GameHover game={game}>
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
    </GameHover>
  )
}
