import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import Placeholder from '../Placeholder.jsx'

// From the Figma "Cursor & motion" frame
const DOT = 12
const RING = 40
const VIEW = 96
const CARD = { width: 420, height: 330, gap: 72, lift: 40 }
const SNAP = { stiffness: 900, damping: 60, mass: 0.6 }
const TRAIL = { stiffness: 170, damping: 24, mass: 0.6 }

// Custom cursor and hover preview for the projects page. Decoration only: the
// page turns it on for a mouse, and everything it shows is also in the row.
// `project` is the hovered row's project; `opening` fills the screen with it.
export default function ProjectCursor({ project, opening }) {
  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const cursorX = useSpring(x, SNAP)
  const cursorY = useSpring(y, SNAP)
  const targetX = useMotionValue(0)
  const targetY = useMotionValue(0)
  const cardX = useSpring(targetX, TRAIL)
  const cardY = useSpring(targetY, TRAIL)
  const [visible, setVisible] = useState(false)
  const [overLink, setOverLink] = useState(false)
  const [pressed, setPressed] = useState(false)

  useEffect(() => {
    let shown = false
    const onMove = (event) => {
      x.set(event.clientX)
      y.set(event.clientY)
      // The card sits beside the cursor, on whichever side has room
      const right = event.clientX + CARD.gap + CARD.width < window.innerWidth - 16
      const left = right ? event.clientX + CARD.gap : event.clientX - CARD.gap - CARD.width
      const top = event.clientY - CARD.height / 2 - CARD.lift
      targetX.set(left)
      targetY.set(Math.min(Math.max(top, 16), window.innerHeight - CARD.height - 16))
      if (!shown) {
        shown = true
        for (const [value, at] of [[cursorX, x], [cursorY, y], [cardX, targetX], [cardY, targetY]]) {
          value.jump(at.get())
        }
        setVisible(true)
      }
      setOverLink(Boolean(event.target.closest?.('a, button')))
    }
    const onLeave = () => {
      shown = false
      setVisible(false)
    }
    const onDown = () => setPressed(true)
    const onUp = () => setPressed(false)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [x, y, cursorX, cursorY, targetX, targetY, cardX, cardY])

  const size = project ? VIEW : overLink ? RING : DOT

  return (
    <div className="project-cursor" aria-hidden="true">
      <AnimatePresence>
        {project && visible && (
          <motion.div
            key={project.slug}
            className="preview-card"
            style={{ x: cardX, y: cardY, width: CARD.width }}
            initial={{ opacity: 0, scale: 0.92, rotate: 0 }}
            animate={{ opacity: 1, scale: 1, rotate: -4 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Placeholder
              className="preview-card__image"
              src={project.cover}
              label="Project image or muted video loop"
            />
            <div className="preview-card__caption">
              <span>{project.title}</span>
              <span className="link">Read case study →</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {opening && (
        <motion.div
          className="preview-fill"
          initial={{
            left: cardX.get(),
            top: cardY.get(),
            width: CARD.width,
            height: CARD.height,
            borderRadius: 12,
          }}
          animate={{ left: 0, top: 0, width: '100vw', height: '100vh', borderRadius: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <Placeholder className="preview-fill__image" src={opening.cover} />
        </motion.div>
      )}

      <motion.div className="cursor-follow" style={{ x: cursorX, y: cursorY }}>
        <motion.div
          className="cursor"
          data-shape={project ? 'view' : overLink ? 'ring' : 'dot'}
          initial={false}
          animate={{ width: size, height: size, opacity: visible ? 1 : 0, scale: pressed ? 0.85 : 1 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {project && (pressed ? 'Open' : 'View')}
        </motion.div>
      </motion.div>
    </div>
  )
}
