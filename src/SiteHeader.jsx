import { Link, NavLink } from 'react-router'
import MobileHeader from './MobileHeader.jsx'
import monogram from './assets/monogram.svg'
import { NAV_LEFT, NAV_RIGHT } from './nav.js'
import { useMediaQuery } from './useMediaQuery.js'

function NavGroup({ items, side }) {
  return (
    <ul className={`site-header__nav site-header__nav--${side}`}>
      {items.map((item) => (
        <li key={item.to}>
          <NavLink className="nav__link" to={item.to} data-cursor-label={item.guide}>
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

// Monogram centered with two buttons either side, as on the Home screen.
// Tablets and phones get a bar with a menu button instead.
export default function SiteHeader() {
  const compact = useMediaQuery('(max-width: 860px)')
  if (compact) return <MobileHeader />
  return (
    <header className="site-header">
      <nav className="site-header__menu" aria-label="Main">
        <NavGroup items={NAV_LEFT} side="left" />

        <Link to="/" className="site-header__home" aria-label="Home" data-cursor-label="Back to home">
          <img src={monogram} alt="" width="312" height="322" />
        </Link>

        <NavGroup items={NAV_RIGHT} side="right" />
      </nav>
    </header>
  )
}
