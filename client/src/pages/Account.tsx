import { Link } from 'react-router'
import { AccountPanel } from '../components/AccountPanel'
import { CONTACT_EMAIL } from './Legal'

const FEEDBACK_HREF = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('RankRecs feedback')}`

export function Account() {
  return (
    <section className="page">
      <h1>Account</h1>
      <AccountPanel />
      <section className="feedback" aria-labelledby="feedback-title">
        <h2 id="feedback-title">Help shape RankRecs</h2>
        <p className="muted">Found a bug, or have an idea? We read every message.</p>
        <a className="button" href={FEEDBACK_HREF}>
          Send feedback
        </a>
      </section>
      <p className="legal-links muted">
        <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
      </p>
    </section>
  )
}
