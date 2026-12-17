import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import { useMediaQuery } from '../useMediaQuery.js'
import Ripples from './Ripples.jsx'
import './cursor.css'

/*
  The site's mouse: a tiny version of the red push button from Home. It tips as
  it moves, throws a shadow that lags behind, goes down when you click and
  springs back up. The page behind it ripples (Ripples.jsx).

  Only for a mouse or trackpad. Touch and reduced motion keep the normal pointer.

  What it does over an element:
    links and buttons        opens into a ring, so the words stay readable
    text                     shrinks to a small dot, to aim and select with
    data-cursor="view"       becomes the "View" circle (project list)
    data-cursor-label="Read" adds that word in a tag beside the cursor
*/
const FOLLOW = { stiffness: 900, damping: 60, mass: 0.6 }
const SHADOW = { stiffness: 260, damping: 26, mass: 0.6 }
const TIP = { stiffness: 220, damping: 12, mass: 0.5 } // low damping: it wobbles as it stops
const POP = { type: 'spring', stiffness: 520, damping: 17, mass: 0.6 }
const GONE = { duration: 0.12, ease: 'easeIn' }
const REST_TILT = 38 // seen from a little above, like the one on Home
const MAX_TIP = 32
const LAYERS = [0, 1, 2, 3, 4, 5] // discs stacked into the cap's side wall

const LINKS = 'a, button, summary, label, [role="button"]'
const TEXT = 'p, h1, h2, h3, h4, li, dd, dt, blockquote, td, th, figcaption, pre, time'
const FIELDS = 'input:not([type="checkbox"]), textarea, select, iframe, video[controls]'

const clamp = (value) => Math.min(MAX_TIP, Math.max(-MAX_TIP, value))

function read(target) {
  const element = target?.closest ? target : null
  if (!element || element.closest(FIELDS)) return { shape: 'none', label: '' }
  const label = element.closest('[data-cursor-label]')?.dataset.cursorLabel ?? ''
  if (element.closest('[data-cursor="view"]')) return { shape: 'view', label: '' }
  if (element.closest(LINKS)) return { shape: 'ring', label }
  return { shape: element.closest(TEXT) ? 'dot' : 'button', label }
}

function MouseCursor() {
  const { key } = useLocation()
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const atX = useSpring(x, FOLLOW)
  const atY = useSpring(y, FOLLOW)
  const shadowX = useSpring(x, SHADOW)
  const shadowY = useSpring(y, SHADOW)
  const speedX = useVelocity(atX)
  const speedY = useVelocity(atY)
  const rotateY = useSpring(useTransform(speedX, (v) => clamp(v / 45)), TIP)
  const rotateX = useSpring(useTransform(speedY, (v) => REST_TILT - clamp(v / 45)), TIP)
  const [visible, setVisible] = useState(false)
  const [{ shape, label }, setOver] = useState({ shape: 'button', label: '' })
  const [pressed, setPressed] = useState(false)
  const last = useRef(null)

  useEffect(() => {
    const page = document.documentElement
    let frame = 0
    const look = (target) => {
      const next = read(target)
      setOver((now) => (now.shape === next.shape && now.label === next.label ? now : next))
    }
    // The page can also move under a still mouse
    const lookAgain = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (last.current) look(document.elementFromPoint(last.current.x, last.current.y))
      })
    }
    const hide = () => {
      last.current = null
      setVisible(false)
      setPressed(false)
      delete page.dataset.mouse
    }
    const onMove = (event) => {
      if (event.pointerType !== 'mouse') return hide()
      x.set(event.clientX)
      y.set(event.clientY)
      if (!last.current) {
        for (const value of [atX, shadowX]) value.jump(event.clientX)
        for (const value of [atY, shadowY]) value.jump(event.clientY)
        page.dataset.mouse = ''
        setVisible(true)
      }
      last.current = { x: event.clientX, y: event.clientY }
      look(event.target)
    }
    const onDown = (event) => event.pointerType === 'mouse' && setPressed(true)
    const onUp = () => {
      setPressed(false)
      lookAgain()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('dragend', onUp)
    window.addEventListener('scroll', lookAgain, { passive: true })
    page.addEventListener('pointerleave', hide)
    return () => {
      cancelAnimationFrame(frame)
      delete page.dataset.mouse
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('dragend', onUp)
      window.removeEventListener('scroll', lookAgain)
      page.removeEventListener('pointerleave', hide)
    }
  }, [x, y, atX, atY, shadowX, shadowY])

  // A new page has new things under the mouse. Pages load on demand, so look
  // again whenever the document changes, not just once.
  useEffect(() => {
    const check = () => {
      if (!last.current) return
      const next = read(document.elementFromPoint(last.current.x, last.current.y))
      setOver((now) => (now.shape === next.shape && now.label === next.label ? now : next))
    }
    const timers = [50, 300, 900].map((ms) => setTimeout(check, ms))
    return () => timers.forEach(clearTimeout)
  }, [key])

  const shown = visible && shape !== 'none'
  const solid = shown && (shape === 'button' || shape === 'dot')
  const size = shape === 'dot' ? 0.42 : 1
  const change = (on) => (on ? POP : GONE)

  return (
    <div className="cursor-layer" aria-hidden="true">
      <motion.div className="cursor-at" style={{ x: shadowX, y: shadowY }}>
        <motion.span
          className="cursor-shadow"
          initial={{ scale: 0 }}
          animate={{
            scale: solid ? size : 0,
            x: pressed ? 2 : 9 * size,
            y: pressed ? 3 : 15 * size,
            opacity: pressed ? 0.5 : 0.28,
          }}
          transition={change(solid)}
        />
      </motion.div>

      <motion.div className="cursor-at" style={{ x: atX, y: atY }}>
        {/* The push button: a dark collar with the red cap standing in it */}
        <motion.div
          className="cursor-button"
          initial={{ scale: 0 }}
          animate={{ scale: solid ? size : 0 }}
          transition={change(solid)}
        >
          <motion.div className="cursor-button__body" style={{ rotateX, rotateY }}>
            <span className="cursor-button__collar" />
            <motion.div
              className="cursor-button__cap"
              initial={false}
              animate={{ z: pressed ? -5 : 0 }}
              transition={pressed ? { duration: 0.08 } : POP}
            >
              {LAYERS.map((layer) => (
                <span
                  key={layer}
                  className="cursor-button__layer"
                  style={{ transform: `translateZ(${2 + layer * 1.4}px)` }}
                />
              ))}
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.span
          className="cursor-ring"
          initial={{ scale: 0 }}
          animate={{ scale: shown && shape === 'ring' ? (pressed ? 0.8 : 1) : 0 }}
          transition={change(shown && shape === 'ring')}
        />

        <motion.span
          className="cursor-view"
          initial={{ scale: 0 }}
          animate={{ scale: shown && shape === 'view' ? (pressed ? 0.88 : 1) : 0 }}
          transition={change(shown && shape === 'view')}
        >
          {pressed ? 'Open' : 'View'}
        </motion.span>

        <AnimatePresence>
          {shown && label && (
            <motion.span
              key={label}
              className="cursor-label"
              initial={{ scale: 0 }}
              animate={{ scale: 1, transition: POP }}
              exit={{ scale: 0, transition: GONE }}
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

export default function Cursor() {
  const hasMouse = useMediaQuery('(hover: hover) and (pointer: fine)')
  const highContrast = useMediaQuery('(forced-colors: active)')
  const reduceMotion = useReducedMotion()
  if (!hasMouse || highContrast || reduceMotion) return null
  return (
    <>
      <Ripples />
      <MouseCursor />
    </>
  )
}
