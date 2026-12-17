import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import monogram from './assets/monogram.svg'
import { NAV_LEFT, NAV_RIGHT } from './nav.js'
import { useViewportLabels } from './useViewportLabels.js'

const SLIDE = { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
const CLOSE = { duration: 0.25, ease: [0.4, 0, 1, 1] }

// Everything on the page except the header: out of reach while the menu is open
function pageBehind(header) {
  const beside = (element) => [...element.parentElement.children].filter((item) => item !== element)
  return [...beside(header), ...beside(header.closest('.page'))]
}

// The bar at the top of the inner pages on tablets and phones. Its button
// slides the menu down; the X, the dimmed page, Escape or a link closes it.
export default function MobileHeader() {
  const reduceMotion = useReducedMotion()
  const { size } = useViewportLabels()
  const { key } = useLocation()
  const [openAt, setOpenAt] = useState(null)
  const open = openAt === key // following a link changes the key, which closes it
  const root = useRef(null)
  const button = useRef(null)
  const close = () => setOpenAt(null)

  useEffect(() => {
    if (!open) return
    const behind = pageBehind(root.current)
    const page = document.documentElement
    for (const element of behind) element.inert = true
    page.style.overflow = 'hidden'
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpenAt(null)
      button.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      for (const element of behind) element.inert = false
      page.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header className="mobile-header" ref={root} data-open={open || undefined}>
      <div className="mobile-header__bar">
        <Link to="/" className="mobile-header__home" aria-label="Home">
          <span
            className="mobile-header__monogram"
            style={{ '--monogram': `url("${monogram}")` }}
          />
        </Link>
        <p className="mobile-header__title" aria-hidden="true">
          MENU
        </p>
        <button
          ref={button}
          type="button"
          className="menu-button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="camera-menu"
          onClick={() => setOpenAt(open ? null : key)}
        />
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            key="dim"
            className="camera-menu__dim"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.25 }}
          />
        )}
        {open && (
          <motion.nav
            key="menu"
            id="camera-menu"
            className="camera-menu"
            aria-label="Main"
            initial={{ y: '-100%' }}
            animate={{ y: 0, transition: reduceMotion ? { duration: 0 } : SLIDE }}
            exit={{ y: '-100%', transition: reduceMotion ? { duration: 0 } : CLOSE }}
          >
            <ul className="camera-menu__links">
              {[...NAV_LEFT, ...NAV_RIGHT].map((item) => (
                <li key={item.to}>
                  <NavLink className="camera-menu__link" to={item.to} onClick={close}>
                    {item.label}
                    <span className="camera-menu__live" aria-hidden="true">
                      <span className="meta__dot" />
                      LIVE
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="camera-menu__marks" aria-hidden="true">
              <span className="crosshair" />
              <span className="camera-menu__label">RAMON NOIR</span>
              <span className="camera-menu__label camera-menu__label--end">{size}</span>
              <span className="crosshair" />
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
