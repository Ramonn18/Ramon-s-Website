import { useEffect, useRef, useState } from 'react'
import { formatTime } from './narration.js'

const two = (number) => String(number).padStart(2, '0')

// The bar at the foot of the window: play, the current part, time, speed, and
// two panels above it (Parts and Transcript), one open at a time.
export default function NarratorPlayer({ narrator, parts, blocks, current, onPlayPart }) {
  const { status, position, rate, elapsed, duration, toggle, changeRate } = narrator
  const [panel, setPanel] = useState(null)
  const root = useRef(null)
  const transcript = useRef(null)
  const playing = status === 'playing'
  const started = status !== 'idle'
  const reading = position?.block

  const togglePanel = (name) => setPanel(panel === name ? null : name)

  useEffect(() => {
    if (!panel) return
    const onKey = (event) => event.key === 'Escape' && setPanel(null)
    const onDown = (event) => !root.current?.contains(event.target) && setPanel(null)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [panel])

  // Keep the line being read in view inside the transcript, without moving the page
  useEffect(() => {
    const box = transcript.current
    const line = box?.querySelector('[data-current]')
    if (line) box.scrollTop = line.offsetTop - box.clientHeight / 3
  }, [panel, reading])

  return (
    <section className="player" aria-label="Narrator" ref={root}>
      {panel === 'parts' && (
        <ol className="player__panel" id="narrator-parts">
          {parts.map((part, index) => (
            <li key={part.id}>
              <button
                type="button"
                className="player__part"
                aria-current={index === current || undefined}
                onClick={() => {
                  onPlayPart(index)
                  setPanel(null)
                }}
              >
                <span className="overline">{two(index + 1)}</span>
                {part.title}
              </button>
            </li>
          ))}
        </ol>
      )}

      {panel === 'transcript' && (
        <div
          className="player__panel player__transcript"
          id="narrator-transcript"
          ref={transcript}
          role="region"
          aria-label="Transcript"
          tabIndex={0}
        >
          {blocks.map((block, index) => (
            <p key={index} data-current={index === reading || undefined}>
              {block.text}
            </p>
          ))}
        </div>
      )}

      <div className="player__bar">
        <button
          type="button"
          className="player__play"
          onClick={toggle}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
            {playing ? <path d="M2 1h3.5v12H2zM8.5 1H12v12H8.5z" /> : <path d="M2.5 1v12l10-6z" />}
          </svg>
        </button>

        <button
          type="button"
          className="player__now"
          aria-expanded={panel === 'parts'}
          aria-controls="narrator-parts"
          onClick={() => togglePanel('parts')}
        >
          <span className="player__label">
            {status === 'error' ? (
              'This browser couldn’t play the voice'
            ) : (
              <>
                <span className="player__hint">{started ? 'Narrator' : 'Hear it read aloud'}  ·  </span>
                {two(current + 1)} / {two(parts.length)}
              </>
            )}
          </span>
          <span className="player__title">
            <span>{parts[current].title}</span>
            <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
              <path d="M1 5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
        </button>

        <span className="player__time">
          {formatTime(elapsed)} / {formatTime(duration)}
        </span>
        <button type="button" className="player__option" onClick={changeRate} aria-label={`Speed: ${rate}×`}>
          {rate}×
        </button>
        <button
          type="button"
          className="player__option player__option--parts"
          aria-expanded={panel === 'parts'}
          aria-controls="narrator-parts"
          onClick={() => togglePanel('parts')}
        >
          Parts
        </button>
        <button
          type="button"
          className="player__option"
          aria-expanded={panel === 'transcript'}
          aria-controls="narrator-transcript"
          onClick={() => togglePanel('transcript')}
        >
          Transcript
        </button>
      </div>

      <div className="player__progress" aria-hidden="true">
        {parts.map((part, index) => (
          <span key={part.id} data-read={(started && index <= current) || undefined} />
        ))}
      </div>
    </section>
  )
}
