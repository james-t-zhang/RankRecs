import type { ReactNode } from 'react'

/** Shimmering bars standing in for text. The last is shorter, like the end of a paragraph. */
function Lines({ count }: { count: number }) {
  return (
    <span className="skeleton-lines" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="skeleton" style={i === count - 1 && count > 1 ? { width: '60%' } : undefined} />
      ))}
    </span>
  )
}

/**
 * Loading placeholder: blurred bars with a sheen sweeping left to right, optionally under a wide
 * picture (a game's header). Screen readers hear the label instead.
 */
export function Loading({ label = 'Loading', lines = 3, image = false }: { label?: string; lines?: number; image?: boolean }) {
  return (
    <div className="status status-loading" role="status">
      <span className="visually-hidden">{label}…</span>
      {image && <span className="skeleton-image skeleton-header" aria-hidden="true" />}
      <Lines count={lines} />
    </div>
  )
}

/** Loading a grid of game cards: the cards' shapes, with shimmering pictures and text. */
export function CardsLoading({ label = 'Loading games', count = 6 }: { label?: string; count?: number }) {
  return (
    <div role="status">
      <span className="visually-hidden">{label}…</span>
      <ol className="trending-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <div className="trending-card skeleton-card">
              <span className="skeleton-image" />
              <div className="trending-body">
                <Lines count={3} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Loading a list of games: rows of a small picture beside shimmering text. */
export function RowsLoading({ label = 'Loading games', count = 5 }: { label?: string; count?: number }) {
  return (
    <div role="status">
      <span className="visually-hidden">{label}…</span>
      <ul className="result-list" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <div className="result skeleton-card">
              <span className="skeleton-image skeleton-thumb" />
              <div className="result-body">
                <Lines count={2} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface ErrorMessageProps {
  error: Error
  /** Shows a "Try again" button. */
  onRetry?: () => void
  /** Other ways forward, e.g. a link back to search. */
  children?: ReactNode
}

/** A failed load: the server's message (which says what to do) plus a way forward. */
export function ErrorMessage({ error, onRetry, children }: ErrorMessageProps) {
  return (
    <div className="status status-error" role="alert">
      <p>{error.message}</p>
      {(onRetry || children) && (
        <div className="row">
          {onRetry && (
            <button type="button" className="button" onClick={onRetry}>
              Try again
            </button>
          )}
          {children}
        </div>
      )}
    </div>
  )
}

interface EmptyStateProps {
  title: string
  /** Why it's empty, and what to do about it. */
  children: ReactNode
  /** The next step, as a button or link. */
  action?: ReactNode
}

/** Never a bare "No results": says why it's empty and what to do next. */
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p className="muted">{children}</p>
      {action && <div className="row">{action}</div>}
    </div>
  )
}
