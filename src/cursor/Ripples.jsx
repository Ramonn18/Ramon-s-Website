import { useEffect, useRef } from 'react'

// The page as a shallow tray of water: moving the mouse leaves a wake, and a
// click drops a ring. A small height map, drawn as light and shade and
// stretched to fill the window, so it costs very little. It sits behind the
// page's content and stops on its own once the water is still.
const CELL = 9 // px of screen per cell
const STEP_MS = 1000 / 60
const DAMPING = 0.955
const STILL = 0.012
const FAINT = 0.02 // slopes below this draw nothing, so the edges fade out cleanly
const LIGHT = [255, 255, 255]
const SHADE = [175, 190, 185] // Silver
const MAX_LIGHT = 0.75
const MAX_SHADE = 0.34

export default function Ripples() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    let columns, rows, now, before, image
    let frame = 0
    let clock = 0
    let last = null

    const resize = () => {
      columns = Math.ceil(window.innerWidth / CELL) + 2
      rows = Math.ceil(window.innerHeight / CELL) + 2
      now = new Float32Array(columns * rows)
      before = new Float32Array(columns * rows)
      image = context ? new ImageData(columns, rows) : null
      canvas.width = columns
      canvas.height = rows
      canvas.style.width = `${columns * CELL}px`
      canvas.style.height = `${rows * CELL}px`
    }

    // Push the water down around a point, softly at the edge
    const push = (px, py, radius, depth) => {
      const cx = px / CELL
      const cy = py / CELL
      for (let j = Math.max(1, Math.floor(cy - radius)); j <= Math.min(rows - 2, cy + radius); j++) {
        for (let i = Math.max(1, Math.floor(cx - radius)); i <= Math.min(columns - 2, cx + radius); i++) {
          const distance = Math.hypot(i - cx, j - cy) / radius
          if (distance < 1) now[j * columns + i] -= depth * (1 - distance * distance) ** 2
        }
      }
    }

    const step = () => {
      let energy = 0
      for (let j = 1; j < rows - 1; j++) {
        for (let i = 1; i < columns - 1; i++) {
          const at = j * columns + i
          const around = (now[at - 1] + now[at + 1] + now[at - columns] + now[at + columns]) / 2
          const height = (around - before[at]) * DAMPING
          before[at] = height
          energy = Math.max(energy, Math.abs(height))
        }
      }
      ;[now, before] = [before, now]
      return energy
    }

    // Slopes facing the light (top left, as in the button's shadow) turn white
    const draw = () => {
      const { data } = image
      for (let j = 1; j < rows - 1; j++) {
        for (let i = 1; i < columns - 1; i++) {
          const at = j * columns + i
          const slope = now[at + 1] - now[at - 1] + now[at + columns] - now[at - columns]
          const [r, g, b] = slope > 0 ? LIGHT : SHADE
          const strength = Math.min(1, Math.max(0, Math.abs(slope) - FAINT) * 0.9) * (slope > 0 ? MAX_LIGHT : MAX_SHADE)
          data[at * 4] = r
          data[at * 4 + 1] = g
          data[at * 4 + 2] = b
          data[at * 4 + 3] = strength * 255
        }
      }
      context.putImageData(image, 0, 0)
    }

    const run = (time) => {
      // Same speed on a 60 Hz and a 120 Hz screen
      let due = Math.min(3, Math.floor((time - clock) / STEP_MS))
      let energy = 1
      if (due > 0) {
        clock = time - ((time - clock) % STEP_MS)
        while (due-- > 0) energy = step()
        draw()
      }
      if (energy > STILL) frame = requestAnimationFrame(run)
      else {
        frame = 0
        now.fill(0)
        before.fill(0)
        context.clearRect(0, 0, columns, rows)
      }
    }
    const wake = () => {
      if (frame || !context) return
      clock = performance.now() - STEP_MS
      frame = requestAnimationFrame(run)
    }

    const onMove = (event) => {
      if (event.pointerType !== 'mouse') return
      const { clientX, clientY } = event
      if (last) {
        const distance = Math.hypot(clientX - last.x, clientY - last.y)
        const stops = Math.min(24, Math.ceil(distance / (CELL * 2)))
        const depth = Math.min(0.3, distance / 130)
        for (let i = 1; i <= stops; i++) {
          const t = i / stops
          push(last.x + (clientX - last.x) * t, last.y + (clientY - last.y) * t, 3.2, depth)
        }
        if (distance > 1) wake()
      }
      last = { x: clientX, y: clientY }
    }
    const onDown = (event) => {
      if (event.pointerType !== 'mouse') return
      push(event.clientX, event.clientY, 5, 2.4)
      wake()
    }
    const onLeave = () => {
      last = null
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas className="ripples" ref={canvasRef} aria-hidden="true" />
}
