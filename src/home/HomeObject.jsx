import { useEffect, useRef, useState } from 'react'
import monogram from '../assets/monogram.svg'

// The 3D button on its stand, drawn across the whole screen. Purely visual: the
// click, focus and label belong to the real <button> in front of it, which
// `frameRef` points to and which sets the size. Falls back to the flat monogram if 3D can't start.
export default function HomeObject({ frameRef, press, lidOpen, reduceMotion }) {
  const canvasRef = useRef(null)
  const [object, setObject] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let created
    // three.js loads on demand, so the blog never downloads it
    import('./homeObjectScene.js')
      .then(({ createHomeObject }) =>
        cancelled ? null : createHomeObject(canvasRef.current, frameRef.current, { reduceMotion }),
      )
      .then((result) => {
        if (!result) return
        if (cancelled) {
          result.dispose()
          return
        }
        created = result
        setObject(result)
      })
      .catch((error) => {
        if (cancelled) return
        console.error('The 3D button could not load', error)
        setFailed(true)
      })
    return () => {
      cancelled = true
      setObject(null)
      created?.dispose()
    }
  }, [frameRef, reduceMotion])

  useEffect(() => object?.setLid(lidOpen), [object, lidOpen])
  useEffect(() => object?.setPress(press), [object, press])

  useEffect(() => {
    if (!object) return
    const onMove = (event) => {
      if (event.pointerType === 'touch') return
      object.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      )
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [object])

  if (failed) return <img className="object__fallback" src={monogram} alt="" width="312" height="322" />
  // Keyed so a fresh WebGL context never reuses a disposed canvas
  return <canvas key={String(reduceMotion)} ref={canvasRef} className="object__canvas" aria-hidden="true" />
}
