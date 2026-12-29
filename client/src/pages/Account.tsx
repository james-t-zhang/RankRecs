import { Link } from 'react-router'
import { AccountPanel } from '../components/AccountPanel'

export function Account() {
  return (
    <section className="page">
      <h1>Account</h1>
      <AccountPanel />
      <p className="legal-links muted">
        <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
      </p>
    </section>
  )
}
