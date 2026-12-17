import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import Placeholder from '../Placeholder.jsx'

// From the Figma "Cursor & motion" frame
const CARD = { width: 420, height: 330, gap: 72, lift: 40 }
const TRAIL = { stiffness: 170, damping: 24, mass: 0.6 }

// The card that trails the mouse over the project list. Decoration only: the
// page turns it on for a mouse, and everything it shows is also in the row.
// `project` is the hovered row's project; `opening` fills the screen with it.
export default function ProjectPreview({ project, opening }) {
  const targetX = useMotionValue(0)
  const targetY = useMotionValue(0)
  const cardX = useSpring(targetX, TRAIL)
  const cardY = useSpring(targetY, TRAIL)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let shown = false
    const onMove = (event) => {
      // The card sits beside the cursor, on whichever side has room
      const right = event.clientX + CARD.gap + CARD.width < window.innerWidth - 16
      const left = right ? event.clientX + CARD.gap : event.clientX - CARD.gap - CARD.width
      const top = event.clientY - CARD.height / 2 - CARD.lift
      targetX.set(left)
      targetY.set(Math.min(Math.max(top, 16), window.innerHeight - CARD.height - 16))
      if (!shown) {
        shown = true
        cardX.jump(targetX.get())
        cardY.jump(targetY.get())
        setVisible(true)
      }
    }
    const onLeave = () => {
      shown = false
      setVisible(false)
    }
    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [targetX, targetY, cardX, cardY])

  return (
    <div className="project-preview" aria-hidden="true">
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
    </div>
  )
}
