import { useCallback, useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../useMediaQuery.js'

// Shows a PDF one page at a time (phones) or as open spreads like a printed
// zine (wider screens): the cover alone, then 2–3, 4–5… and the back alone.
// pdf.js is only downloaded when an entry has a PDF in it.

async function loadPdf(url) {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs.getDocument({ url }).promise
}

function views(count, spreads) {
  if (!spreads) return Array.from({ length: count }, (_, i) => [i + 1])
  const list = [[1]]
  for (let page = 2; page <= count; page += 2) {
    list.push(page + 1 <= count && page + 1 !== count ? [page, page + 1] : [page])
    if (page + 1 === count) list.push([count])
  }
  return list
}

function Page({ pdf, number }) {
  const canvas = useRef(null)
  const [size, setSize] = useState(null)

  useEffect(() => {
    let task
    let cancelled = false
    pdf.getPage(number).then((page) => {
      if (cancelled) return
      const box = page.getViewport({ scale: 1 })
      setSize([box.width, box.height])
      // Sharp on retina screens without drawing more than needed
      const scale = (Math.min(1100, canvas.current.parentElement.clientWidth * 1.5) / box.width) *
        Math.min(window.devicePixelRatio || 1, 2)
      const viewport = page.getViewport({ scale })
      const element = canvas.current
      element.width = viewport.width
      element.height = viewport.height
      task = page.render({ canvas: element, viewport })
      task.promise.catch(() => {})
    })
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [pdf, number])

  return (
    <div className="zine__page" style={size ? { aspectRatio: `${size[0]} / ${size[1]}` } : undefined}>
      <canvas ref={canvas} role="img" aria-label={`Page ${number}`} />
    </div>
  )
}

export default function ZineViewer({ src, caption }) {
  const [pdf, setPdf] = useState(null)
  const [failed, setFailed] = useState(false)
  const [at, setAt] = useState(0)
  const wide = useMediaQuery('(min-width: 900px)')
  const touch = useRef(null)

  useEffect(() => {
    let alive = true
    loadPdf(src).then(
      (doc) => alive && setPdf(doc),
      (error) => {
        console.error("Zine viewer:", error)
        if (alive) setFailed(true)
      },
    )
    return () => {
      alive = false
    }
  }, [src])

  const list = pdf ? views(pdf.numPages, wide) : []
  const last = list.length - 1
  const current = list[Math.min(at, last)] ?? []

  // Keep the same page in view when switching between spreads and single pages
  const firstPage = useRef(1)
  useEffect(() => {
    if (!pdf) return
    const index = views(pdf.numPages, wide).findIndex((view) => view.includes(firstPage.current))
    setAt(Math.max(0, index))
  }, [wide, pdf])
  const shownPage = current[0]
  useEffect(() => {
    if (shownPage) firstPage.current = shownPage
  }, [shownPage])

  const go = useCallback((step) => setAt((index) => Math.max(0, Math.min(last, index + step))), [last])

  const onKey = (event) => {
    if (event.key === 'ArrowRight') go(1)
    else if (event.key === 'ArrowLeft') go(-1)
    else return
    event.preventDefault()
  }

  if (failed) {
    return (
      <p>
        <a href={src} target="_blank" rel="noreferrer">
          Open the zine (PDF)
        </a>
      </p>
    )
  }

  const pageLabel = current.length > 1 ? `Pages ${current[0]}–${current[1]}` : `Page ${current[0] ?? 1}`

  return (
    <figure className="entry-figure zine">
      <div
        className="zine__stage"
        tabIndex={0}
        role="region"
        aria-label={`${caption || 'Zine'}. Use the left and right arrow keys to turn pages.`}
        onKeyDown={onKey}
        onTouchStart={(event) => (touch.current = event.touches[0].clientX)}
        onTouchEnd={(event) => {
          const dx = event.changedTouches[0].clientX - (touch.current ?? 0)
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
        }}
      >
        {pdf ? (
          <div className={`zine__spread ${current.length === 1 ? 'zine__spread--single' : ''}`}>
            {current.map((number) => (
              <Page key={number} pdf={pdf} number={number} />
            ))}
          </div>
        ) : (
          <p className="zine__loading">Loading the zine…</p>
        )}
        <button
          type="button"
          className="zine__turn zine__turn--back"
          onClick={() => go(-1)}
          disabled={at === 0}
          aria-label="Previous page"
          data-cursor-label="Previous page"
        />
        <button
          type="button"
          className="zine__turn zine__turn--next"
          onClick={() => go(1)}
          disabled={at >= last}
          aria-label="Next page"
          data-cursor-label="Next page"
        />
      </div>

      <figcaption className="zine__bar">
        <button type="button" className="zine__arrow" onClick={() => go(-1)} disabled={at === 0}>
          ← Back
        </button>
        <span aria-live="polite">
          {pageLabel} of {pdf?.numPages ?? '…'}
        </span>
        <button type="button" className="zine__arrow" onClick={() => go(1)} disabled={at >= last}>
          Next →
        </button>
      </figcaption>
      <p className="zine__meta">
        {caption && <span>{caption} · </span>}
        <a className="link" href={src} target="_blank" rel="noreferrer">
          Download the PDF
        </a>
      </p>
    </figure>
  )
}
