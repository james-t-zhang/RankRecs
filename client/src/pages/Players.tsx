import type { OwnedGamesResponse, PlayerProfile } from '@rankrecs/shared'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { describedBy } from '../lib/aria'
import { Loading } from '../components/Status'
import { api } from '../lib/api'
import { useAsync, useViewState } from '../lib/hooks'

interface ProfileData {
  player: PlayerProfile
  library: OwnedGamesResponse
}

async function loadProfile(input: string, signal: AbortSignal): Promise<ProfileData> {
  const { steamId } = await api.resolveProfile(input, signal)
  const [player, library] = await Promise.all([api.getPlayer(steamId, signal), api.getOwnedGames(steamId, signal)])
  return { player, library }
}

/** Look up any public Steam profile and browse its library. */
export function Players() {
  // The looked-up profile lives in the URL (?profile=) so a reload keeps it.
  const [params, setParams] = useSearchParams()
  const submitted = params.get('profile')
  const [input, setInput] = useState(submitted ?? '')
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const profile = useAsync(submitted && `profile:${submitted}`, (signal) => loadProfile(submitted!, signal), {
    cache: true,
  })

  // A failed lookup's message stays beside the button until a lookup succeeds; meanwhile the
  // button says "Try again" for a few seconds. Updated during render: React's pattern for state
  // that follows a changing value.
  // count only grows, so every failure is new to useRetryLabel.
  const [failure, setFailure] = useState<{ error: Error | null; count: number }>({ error: null, count: 0 })
  if (profile.status === 'error' && failure.error !== profile.error) {
    setFailure({ error: profile.error, count: failure.count + 1 })
  }
  if (profile.status === 'success' && failure.error) setFailure({ error: null, count: failure.count })
  const retrying = useRetryLabel(failure.error ? failure.count : null)
  const message = error ?? failure.error?.message ?? null

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = input.trim()
    if (!value) {
      setError('Paste a profile link, custom name or SteamID, then select Look up.')
      inputRef.current?.focus()
      return
    }
    // The same lookup again (after a failure) has to be retried: the URL doesn't change.
    if (value === submitted && profile.status === 'error') profile.retry()
    else setParams({ profile: value })
  }

  return (
    <section className="page">
      <h1>Players</h1>

      <div className="panel">
        <h2>Look up a Steam profile</h2>
        <form className="form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="profile-input">
              <span>Steam profile</span>
            </label>
            <input
              ref={inputRef}
              id="profile-input"
              className="text-input"
              placeholder="e.g. steamcommunity.com/id/gaben"
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy('profile-hint', error && 'profile-error')}
              value={input}
              maxLength={200}
              enterKeyHint="go"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => {
                setInput(e.target.value)
                setError(null)
              }}
            />
            <small id="profile-hint" className="field-hint">
              A profile link (steamcommunity.com/id/… or /profiles/…), a custom profile name, or a 17-digit SteamID.
            </small>
          </div>
          <div className="form-action">
            <button
              ref={retrying.buttonRef}
              type="submit"
              className="button"
              disabled={profile.status === 'loading'}
              aria-busy={profile.status === 'loading' || undefined}
            >
              {/* Keyed, so each label change fades in. */}
              <span key={retrying.on ? 'retry' : 'look'} className="button-label-swap">
                {retrying.on ? 'Try again' : 'Look up'}
              </span>
            </button>
            {message && (
              <p id="profile-error" className="form-error inline-error" role="alert">
                {message}
              </p>
            )}
          </div>
        </form>

        {profile.status === 'loading' && <Loading label="Loading profile" />}
        {profile.status === 'success' && <ProfileView key={profile.data.player.steamId} {...profile.data} />}
      </div>
    </section>
  )
}

/** How long the button says "Try again" after a failed lookup. */
const RETRY_LABEL_MS = 5000

/**
 * After each failure (`failure` counts them; null once a lookup works): shakes the button and
 * switches its label to "Try again" for RETRY_LABEL_MS. A new failure starts over.
 */
function useRetryLabel(failure: number | null) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [expired, setExpired] = useState<number | null>(null)

  useEffect(() => {
    if (failure === null) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!reduceMotion && typeof buttonRef.current?.animate === 'function') {
      buttonRef.current.animate(
        [0, -6, 6, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 380, easing: 'ease-out' },
      )
    }
    const timer = setTimeout(() => setExpired(failure), RETRY_LABEL_MS)
    return () => clearTimeout(timer)
  }, [failure])

  return { buttonRef, on: failure !== null && expired !== failure }
}

/**
 * Whether the player is on RankRecs. "Not listed" covers both players who never joined and
 * members who keep it private (the default), so it's true for either and gives neither away.
 */
function RankRecsBadge({ on }: { on: boolean }) {
  return (
    <span className={`rankrecs-badge ${on ? 'is-on' : 'is-off'}`}>
      <img src="/favicon.svg" alt="" width={14} height={14} />
      {on ? 'On RankRecs' : 'Not listed on RankRecs'}
    </span>
  )
}

const PAGE_SIZE = 50

function formatHours(minutes: number): string {
  if (minutes === 0) return 'Never played'
  if (minutes < 60) return `${minutes} min`
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(minutes / 60)} hrs`
}

function ProfileView({ player, library }: ProfileData) {
  // Remembered per history entry, so coming back from a game keeps the expanded list.
  const [visible, setVisible] = useViewState('library-visible', PAGE_SIZE)

  return (
    <div className="profile">
      <a className="profile-card" href={player.profileUrl} target="_blank" rel="noreferrer">
        {player.avatarUrl && <img src={player.avatarUrl} alt="" width={64} height={64} className="avatar" />}
        <div>
          <span className="profile-name">
            <strong>{player.personaName}</strong>
            <RankRecsBadge on={player.onRankRecs} />
          </span>
          <div className="muted">
            {library.gameCount} games · {player.isPublic ? 'Public profile' : 'Private profile'}
          </div>
        </div>
      </a>

      {library.games.length === 0 ? (
        <p className="muted">
          No games visible. The library may be private: Steam → Edit Profile → Privacy Settings → Game details → Public.
        </p>
      ) : (
        <>
          <ul className="library">
            {library.games.slice(0, visible).map((game) => (
              <li key={game.appId}>
                <Link to={`/games/${game.appId}`} className="library-item">
                  {game.iconUrl ? (
                    <img src={game.iconUrl} alt="" width={32} height={32} loading="lazy" />
                  ) : (
                    <span className="icon-placeholder" aria-hidden="true" />
                  )}
                  <span className="library-name">{game.name}</span>
                  <span className="muted library-hours">{formatHours(game.playtimeMinutes)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {visible < library.games.length && (
            <button type="button" className="button button-secondary" onClick={() => setVisible(visible + PAGE_SIZE)}>
              Show more ({library.games.length - visible} left)
            </button>
          )}
        </>
      )}
    </div>
  )
}
