import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { MotionConfig, motion, useReducedMotion } from 'motion/react'
import loadingAnimation from './assets/loading.gif'
import HomeObject from './home/HomeObject.jsx'
import { NAV_LEFT, NAV_RIGHT } from './nav.js'
import './App.css'

// Timings and curves from the Figma prototype ("Refined Prototype" page)
const LOADING_MS = 1850
const INTRO = { duration: 0.6, ease: [0, 0, 0.58, 1] }
const REVEAL = { type: 'spring', mass: 1, stiffness: 80, damping: 20 }
const INSTANT = { duration: 0 }
// The sheet marks wait for the dark background to clear before fading in
const EDGE_DELAY = 0.3

// Pressing the button reveals the menu from left to right. A highlight runs
// through it in the same order: UX/UI projects, Design, About me, Blog.
const STEP_MS = 260
const RISE = 10
const BOUNCE = { type: 'spring', stiffness: 260, damping: 14, mass: 0.8 }
const FADE_OUT = { duration: 0.18, ease: [0.4, 0, 1, 1] }
const NAV_COUNT = NAV_LEFT.length + NAV_RIGHT.length

// The view pulls into focus once loading ends, like a camera lens
const BLURRED = 'blur(14px)'
const FOCUS_PULL = { duration: 0.9, ease: [0.22, 1, 0.36, 1] }

const CORNERS = ['tl', 'tr', 'bl', 'br']

// Remembered for this page load only: coming back from another page skips
// the intro and shows the open menu, while a refresh replays it.
let introPlayed = false

// The sheet's edge labels describe the window they are being read in, so they
// track the viewport rather than quoting the 1440 x 900 Figma frame.
// Resize fires continuously, so updates are coalesced to one a frame.
function useViewportLabels() {
  const read = () => ({ w: Math.round(window.innerWidth), h: Math.round(window.innerHeight) })
  const [{ w, h }, setSize] = useState(read)

  useEffect(() => {
    let frame = 0
    const onResize = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setSize(read()))
    }
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return {
    // Landscape reads "1.78:1", portrait flips to "1:1.78" rather than "0.56:1"
    ratio: w >= h ? `${(w / h).toFixed(2)}:1` : `1:${(h / w).toFixed(2)}`,
    size: `${w} × ${h}`,
  }
}

// Desktop layout with a mouse. Touch screens can't hover, and below this width
// the page switches to the stacked layout, so there the lid stays open.
const LID_HOVER = '(min-width: 861px) and (hover: hover) and (pointer: fine)'

function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}

function MetaRow({ position, collapsed, ratio, size, transition }) {
  return (
    <motion.p
      className={`meta meta--${position}`}
      style={position === 'bottom' ? { rotate: 180 } : undefined}
      initial={false}
      animate={{ opacity: collapsed ? 0 : 1 }}
      transition={transition}
      aria-hidden="true"
    >
      <span className="meta__start">RAMON NOIR</span>
      <span className="meta__live">
        <span className="meta__dot" />
        LIVE
      </span>
      <span className="meta__end">
        <span className="meta__ratio">{ratio}</span>
        <span className="meta__size">{size}</span>
      </span>
    </motion.p>
  )
}

// `firstIndex` is where this group starts in the left-to-right order;
// `litIndex` is the link the highlight is on, or -1.
function NavGroup({ items, side, firstIndex, litIndex, open, reduceMotion }) {
  return (
    <ul className={`nav nav--${side}`} data-collapsed={open ? undefined : true}>
      {items.map((item, offset) => {
        const index = firstIndex + offset
        const delay = (index * STEP_MS) / 1000
        const transition = reduceMotion
          ? INSTANT
          : open
            ? { y: { ...BOUNCE, delay }, opacity: { duration: 0.2, ease: 'easeOut', delay } }
            : FADE_OUT
        return (
          <motion.li
            key={item.to}
            className="nav__item"
            initial={false}
            animate={{ opacity: open ? 1 : 0, y: open || reduceMotion ? 0 : RISE }}
            transition={transition}
          >
            <Link
              className="nav__link"
              to={item.to}
              tabIndex={open ? undefined : -1}
              data-lit={index === litIndex || undefined}
            >
              {item.label}
            </Link>
          </motion.li>
        )
      })}
    </ul>
  )
}

export default function App() {
  const reduceMotion = useReducedMotion()
  const { ratio, size } = useViewportLabels()
  const [phase, setPhase] = useState(() => (introPlayed ? 'open' : 'loading')) // loading → intro ⇄ open
  const [hasToggled, setHasToggled] = useState(introPlayed)
  const [litIndex, setLitIndex] = useState(-1)
  const [hovered, setHovered] = useState(false)
  const [held, setHeld] = useState(false)
  const [focused, setFocused] = useState(false)
  const lidFollowsMouse = useMediaQuery(LID_HOVER)
  const buttonRef = useRef(null)

  useEffect(() => {
    document.title = 'Ramon Naula'
  }, [])

  useEffect(() => {
    if (phase !== 'loading') {
      introPlayed = true
      return
    }
    const timer = setTimeout(() => setPhase('intro'), reduceMotion ? 0 : LOADING_MS)
    return () => clearTimeout(timer)
  }, [phase, reduceMotion])

  // Move the highlight along, one link at a time, until it runs off the end
  useEffect(() => {
    if (litIndex < 0) return
    const timer = setTimeout(
      () => setLitIndex(litIndex + 1 < NAV_COUNT ? litIndex + 1 : -1),
      STEP_MS,
    )
    return () => clearTimeout(timer)
  }, [litIndex])

  const loading = phase === 'loading'
  const open = phase === 'open'
  const transition = reduceMotion ? INSTANT : hasToggled ? REVEAL : INTRO
  const edgeFade = reduceMotion ? INSTANT : { ...INTRO, delay: EDGE_DELAY }

  // Halfway down on hover, all the way on press, and it stays down while the
  // menu it opened is showing.
  const press = held || open ? 'pressed' : hovered ? 'half' : 'raised'

  // With a mouse the lid lifts while the pointer is on the button and drops when
  // it leaves, whether or not the menu is open. Keyboard focus lifts it too.
  const lidOpen = !loading && (!lidFollowsMouse || hovered || held || focused)

  const toggleNav = () => {
    setHasToggled(true)
    setPhase(open ? 'intro' : 'open')
    setLitIndex(open || reduceMotion ? -1 : 0)
  }

  return (
    <MotionConfig transition={transition}>
      <motion.main
        className="stage"
        aria-busy={loading}
        initial={false}
        animate={{ backgroundColor: loading ? '#1a1a1a' : '#f6f3ea' }}
      >
        <motion.img
          className="loader"
          src={loadingAnimation}
          alt=""
          initial={false}
          animate={{ opacity: loading ? 1 : 0 }}
        />

        {/* The sheet marks stay at the edges and fade in once loading ends */}
        {CORNERS.map((corner) => (
          <motion.span
            key={corner}
            className={`crosshair crosshair--${corner}`}
            initial={false}
            animate={{ opacity: loading ? 0 : 1 }}
            transition={edgeFade}
            aria-hidden="true"
          />
        ))}

        <MetaRow position="top" collapsed={loading} ratio={ratio} size={size} transition={edgeFade} />
        <MetaRow position="bottom" collapsed={loading} ratio={ratio} size={size} transition={edgeFade} />

        <motion.div
          className="object"
          initial={false}
          animate={{
            opacity: loading ? 0 : 1,
            filter: loading && !reduceMotion ? BLURRED : 'blur(0px)',
          }}
          transition={reduceMotion ? INSTANT : FOCUS_PULL}
        >
          <HomeObject
            frameRef={buttonRef}
            press={press}
            lidOpen={lidOpen}
            reduceMotion={Boolean(reduceMotion)}
          />
        </motion.div>

        <nav className="hub" aria-label="Main">
          <NavGroup
            items={NAV_LEFT}
            side="left"
            firstIndex={0}
            litIndex={litIndex}
            open={open}
            reduceMotion={reduceMotion}
          />

          <button
            ref={buttonRef}
            type="button"
            className="mark"
            onClick={toggleNav}
            // Move as well as enter: the pointer may already be here when loading ends
            onPointerEnter={(event) => setHovered(event.pointerType !== 'touch')}
            onPointerMove={(event) => setHovered(event.pointerType !== 'touch')}
            onPointerLeave={() => {
              setHovered(false)
              setHeld(false)
            }}
            onPointerDown={() => setHeld(true)}
            onPointerUp={() => setHeld(false)}
            onPointerCancel={() => setHeld(false)}
            onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
            onBlur={() => setFocused(false)}
            disabled={loading}
            aria-expanded={open}
            aria-label={open ? 'Hide menu' : 'Show menu'}
          >
            <span className="mark__hit" />
          </button>

          <NavGroup
            items={NAV_RIGHT}
            side="right"
            firstIndex={NAV_LEFT.length}
            litIndex={litIndex}
            open={open}
            reduceMotion={reduceMotion}
          />
        </nav>
      </motion.main>
    </MotionConfig>
  )
}
