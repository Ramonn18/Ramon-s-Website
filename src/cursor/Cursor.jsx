import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { useMediaQuery } from '../useMediaQuery.js'
import './cursor.css'

/*
  Guides beside the mouse. The normal pointer stays; some elements add to it:
    data-cursor-label="Read entry"            a label beside the pointer
    data-cursor-label="Click — to open menu"  the same, in two parts
    data-cursor="view"                        the "View" circle (project list)

  Only for a mouse or trackpad, and decoration only: the element itself must
  already say what it does. Reduced motion turns it off.
*/
const FOLLOW = { stiffness: 900, damping: 60, mass: 0.6 }
const SHOW = { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
const HIDE = { duration: 0.12, ease: 'easeIn' }
const LABEL_ROOM = 280 // closer than this to the right edge, the label goes left

const NOTHING = { view: false, label: '' }

function read(target) {
  if (!target?.closest) return NOTHING
  if (target.closest('[data-cursor="view"]')) return { view: true, label: '' }
  // The page or part you are already on needs no guide
  const guided = target.closest('[data-cursor-label]:not([aria-current])')
  return { view: false, label: guided?.dataset.cursorLabel ?? '' }
}

function Guides() {
  const { key } = useLocation()
  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const atX = useSpring(x, FOLLOW)
  const atY = useSpring(y, FOLLOW)
  const [{ view, label }, setOver] = useState(NOTHING)
  const [left, setLeft] = useState(false)
  const [pressed, setPressed] = useState(false)
  const last = useRef(null)
  const look = useCallback((target) => {
    const next = read(target)
    setOver((now) => (now.view === next.view && now.label === next.label ? now : next))
  }, [])

  useEffect(() => {
    let frame = 0
    // The page can also change or move under a still mouse
    const lookAgain = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (last.current) look(document.elementFromPoint(last.current.x, last.current.y))
      })
    }
    const hide = () => {
      last.current = null
      look(null)
      setPressed(false)
    }
    const onMove = (event) => {
      if (event.pointerType !== 'mouse') return hide()
      x.set(event.clientX)
      y.set(event.clientY)
      if (!last.current) {
        atX.jump(event.clientX)
        atY.jump(event.clientY)
      }
      last.current = { x: event.clientX, y: event.clientY }
      setLeft(event.clientX > window.innerWidth - LABEL_ROOM)
      look(event.target)
    }
    const onDown = (event) => event.pointerType === 'mouse' && setPressed(true)
    const onUp = () => {
      setPressed(false)
      lookAgain()
    }
    const page = document.documentElement
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('dragend', onUp)
    window.addEventListener('scroll', lookAgain, { passive: true })
    page.addEventListener('pointerleave', hide)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('dragend', onUp)
      window.removeEventListener('scroll', lookAgain)
      page.removeEventListener('pointerleave', hide)
    }
  }, [x, y, atX, atY, look])

  // A new page has new things under the mouse. Pages load on demand, so look
  // a few times, not just once.
  useEffect(() => {
    const timers = [50, 300, 900].map((ms) =>
      setTimeout(() => {
        if (last.current) look(document.elementFromPoint(last.current.x, last.current.y))
      }, ms),
    )
    return () => timers.forEach(clearTimeout)
  }, [key, look])

  const [first, second] = label.split(' — ')

  return (
    <div className="cursor-layer" aria-hidden="true">
      <motion.div className="cursor-at" style={{ x: atX, y: atY }}>
        <AnimatePresence>
          {view && (
            <motion.span
              key="view"
              className="cursor-view"
              initial={{ scale: 0 }}
              animate={{ scale: pressed ? 0.88 : 1, transition: SHOW }}
              exit={{ scale: 0, transition: HIDE }}
            >
              {pressed ? 'Open' : 'View'}
            </motion.span>
          )}
          {label && (
            <motion.span
              key={label}
              className="cursor-label"
              data-left={left || undefined}
              initial={{ scale: 0 }}
              animate={{ scale: 1, transition: SHOW }}
              exit={{ scale: 0, transition: HIDE }}
            >
              {first}
              {second && (
                <>
                  <span className="cursor-label__dash" />
                  {second}
                </>
              )}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

export default function Cursor() {
  const hasMouse = useMediaQuery('(hover: hover) and (pointer: fine)')
  const reduceMotion = useReducedMotion()
  return hasMouse && !reduceMotion ? <Guides /> : null
}
