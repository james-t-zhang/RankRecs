import { useState } from 'react'
import { Link } from 'react-router'
import { AccountPanel } from '../components/AccountPanel'
import { ApiRequestError } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { CONTACT_EMAIL } from './Legal'

const FEEDBACK_HREF = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('RankRecs feedback')}`

/** Two steps, so a stray tap can't delete anything. */
function DeleteAccount() {
  const { deleteAccount } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setPending(true)
    setError(null)
    try {
      await deleteAccount()
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Something went wrong. Try again in a moment.')
      setPending(false)
    }
  }

  return (
    <section className="danger-zone" aria-labelledby="delete-title">
      <h2 id="delete-title">Delete account</h2>
      {confirming ? (
        <>
          <p>
            This permanently deletes your account and every ranking and review, and signs you out everywhere. It
            can’t be undone.
          </p>
          <div className="danger-actions">
            <button type="button" className="button button-danger" onClick={confirm} disabled={pending}>
              {pending ? 'Deleting…' : 'Delete forever'}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setConfirming(false)}
              disabled={pending}
            >
              Cancel
            </button>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="muted">Remove your account and everything you’ve ranked.</p>
          <button type="button" className="button button-secondary" onClick={() => setConfirming(true)}>
            Delete account…
          </button>
        </>
      )}
    </section>
  )
}

export function Account() {
  const { state } = useAuth()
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
      {state.status === 'signedIn' && <DeleteAccount />}
      <p className="legal-links muted">
        <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
      </p>
    </section>
  )
}
