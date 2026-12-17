import { useEffect, useState } from 'react'

// The sheet's edge labels describe the window they are being read in, so they
// track the viewport rather than quoting the 1440 x 900 Figma frame.
// Resize fires continuously, so updates are coalesced to one a frame.
export function useViewportLabels() {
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
