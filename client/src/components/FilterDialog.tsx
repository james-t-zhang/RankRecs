import type { Genre } from '@rankrecs/shared'
import { useId, useRef, useState } from 'react'
import { Dialog } from './Dialog'
import { filterCount, PRICE_RANGES, toggled, type Filters } from '../lib/filters'

interface Props {
  filters: Filters
  onChange: (filters: Filters) => void
  /** The genres there's something to show for. */
  genres: readonly Genre[]
  /** Most genres that can be picked at once, if limited. */
  maxGenres?: number
}

/** A "Filters" button that opens the genre and price filters in a dialog over the page. */
export function FilterButton({ filters, onChange, genres, maxGenres }: Props) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const count = filterCount(filters)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="button button-secondary title-action filter-button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Filters
        {count > 0 && (
          <span className="filter-count" aria-label={`, ${count} on`}>
            {count}
          </span>
        )}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} labelledBy={titleId} originRef={buttonRef}>
        <h2 id={titleId}>Filter recommendations</h2>

        <section className="filter-section" aria-labelledby={`${titleId}-genre`}>
          <h3 id={`${titleId}-genre`}>Genre</h3>
          <div className="chip-group" role="group" aria-labelledby={`${titleId}-genre`}>
            {genres.map((genre) => {
              const on = filters.genres.includes(genre)
              return (
                <button
                  key={genre}
                  type="button"
                  className="chip"
                  aria-pressed={on}
                  disabled={!on && maxGenres !== undefined && filters.genres.length >= maxGenres}
                  onClick={() => onChange({ ...filters, genres: toggled(filters.genres, genre) })}
                >
                  {genre}
                </button>
              )
            })}
          </div>
          {maxGenres !== undefined && <p className="muted filter-hint">Pick up to {maxGenres}.</p>}
        </section>

        <section className="filter-section" aria-labelledby={`${titleId}-price`}>
          <h3 id={`${titleId}-price`}>Price</h3>
          <div className="chip-group" role="group" aria-labelledby={`${titleId}-price`}>
            {PRICE_RANGES.map((range) => (
              <button
                key={range.id}
                type="button"
                className="chip"
                aria-pressed={filters.prices.includes(range.id)}
                onClick={() => onChange({ ...filters, prices: toggled(filters.prices, range.id) })}
              >
                {range.label}
              </button>
            ))}
          </div>
        </section>

        <div className="filter-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={count === 0}
            onClick={() => onChange({ genres: [], prices: [] })}
          >
            Clear all
          </button>
          <button type="button" className="button" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      </Dialog>
    </>
  )
}
