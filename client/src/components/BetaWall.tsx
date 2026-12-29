import { Link } from 'react-router'
import { AccountPanel } from './AccountPanel'

/** What signed-out visitors see during the private beta: sign in, or create an account with an invite. */
export function BetaWall() {
  return (
    <section className="page beta-wall">
      <p className="hero-logo" aria-hidden="true">
        Rank<span>Recs</span>
      </p>
      <h1>Welcome to RankRecs</h1>
      <p className="muted beta-wall-intro">
        Rank the games you play with quick head-to-head picks, and get recommendations from players with similar taste.
      </p>
      <AccountPanel />
      <p className="legal-links muted">
        <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
      </p>
    </section>
  )
}
