import { Link } from 'react-router'

// Previous / next cards at the foot of an entry or a project.
// Each side is { to, label, title } or nothing. `guide` is the mouse's label.
export default function PagerCards({ previous, next, label, guide }) {
  if (!previous && !next) return null
  return (
    <nav className="pager" aria-label={label}>
      {previous && (
        <Link className="pager__card" data-cursor-label={guide} to={previous.to}>
          <span className="overline">← {previous.label}</span>
          <span className="pager__title">{previous.title}</span>
        </Link>
      )}
      {next && (
        <Link className="pager__card pager__card--next" data-cursor-label={guide} to={next.to}>
          <span className="overline">{next.label} →</span>
          <span className="pager__title">{next.title}</span>
        </Link>
      )}
    </nav>
  )
}
