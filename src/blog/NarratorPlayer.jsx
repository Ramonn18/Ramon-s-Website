import { useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../useMediaQuery.js'
import { formatTime } from './narration.js'

const two = (number) => String(number).padStart(2, '0')

// From the Figma "Narrator Player — mobile" component (20 × 20)
const ICONS = {
  play: <path d="M6.7 4.2v11.6L15.8 10z" fill="currentColor" stroke="none" />,
  pause: <path d="M5.8 4.2h2.5v11.6H5.8zM11.7 4.2h2.5v11.6h-2.5z" fill="currentColor" stroke="none" />,
  follow: <path d="M8.3 5h8.4M8.3 10h8.4M8.3 15h8.4M3.3 7.5 5.8 10l-2.5 2.5" />,
  transcript: (
    <path d="M6.7 7.5h6.6M6.7 10.4h4.1M4.2 3.3h11.6a1.7 1.7 0 0 1 1.7 1.7v7.5a1.7 1.7 0 0 1-1.7 1.7H9.2L5 17.5v-3.3h-.8a1.7 1.7 0 0 1-1.7-1.7V5a1.7 1.7 0 0 1 1.7-1.7z" />
  ),
  close: <path d="m5 5 10 10M15 5 5 15" />,
}

function Icon({ name }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  )
}

// The bar at the foot of the window: play, the current part, time, speed, and
// two panels above it (Parts and Transcript), one open at a time.
// Phones get a slim version: icons for words, and the title opens the parts.
export default function NarratorPlayer({
  narrator,
  parts,
  blocks,
  current,
  following,
  onFollow,
  onPlayPart,
}) {
  const { status, position, rate, elapsed, duration, toggle, changeRate } = narrator
  const compact = useMediaQuery('(max-width: 720px)')
  const [panel, setPanel] = useState(null)
  const root = useRef(null)
  const opener = useRef(null)
  const transcript = useRef(null)
  const playing = status === 'playing'
  const started = status !== 'idle'
  const reading = position?.block
  const time = formatTime(duration)
  const part = `${two(current + 1)} / ${two(parts.length)}`

  const togglePanel = (name, event) => {
    opener.current = event.currentTarget
    setPanel(panel === name ? null : name)
  }
  const closePanel = () => {
    setPanel(null)
    opener.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!panel) return
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setPanel(null)
      opener.current?.focus({ preventScroll: true })
    }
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

  let label = `${started ? 'Narrator' : 'Hear it read aloud'}  ·  ${part}`
  if (compact) label = started ? `${part} · ${formatTime(elapsed)} / ${time}` : `Hear it read aloud · ${time}`
  if (status === 'error') label = compact ? 'Voice not available here' : 'This browser couldn’t play the voice'

  const panelHeading = (text) =>
    compact && (
      <div className="player__heading">
        <span>{text}</span>
        <button type="button" className="player__icon" aria-label="Close" onClick={closePanel}>
          <Icon name="close" />
        </button>
      </div>
    )

  return (
    <>
      {panel && compact && <div className="player-dim" />}

      <section className="player" aria-label="Narrator" ref={root}>
        {panel === 'parts' && (
          <div className="player__panel" id="narrator-parts">
            {panelHeading(`Listen from · ${parts.length} ${parts.length === 1 ? 'part' : 'parts'}`)}
            <ol>
              {parts.map(({ id, title }, index) => (
                <li key={id}>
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
                    {title}
                  </button>
                </li>
              ))}
            </ol>
          </div>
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
            {panelHeading('Transcript')}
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
            data-cursor-label={started ? undefined : 'Click — to listen'}
          >
            <Icon name={playing ? 'pause' : 'play'} />
          </button>

          <button
            type="button"
            className="player__now"
            aria-expanded={panel === 'parts'}
            aria-controls="narrator-parts"
            onClick={(event) => togglePanel('parts', event)}
          >
            <span className="player__label">{label}</span>
            <span className="player__title">
              <span>{parts[current].title}</span>
              <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
                <path d="M1 5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </span>
          </button>

          {!compact && (
            <span className="player__time">
              {formatTime(elapsed)} / {time}
            </span>
          )}
          {(!compact || started) && (
            <button
              type="button"
              className="player__option"
              onClick={changeRate}
              aria-label={`Speed: ${rate}×`}
            >
              {rate}×
            </button>
          )}
          {compact ? (
            <>
              {started && (
                <button
                  type="button"
                  className="player__icon player__icon--follow"
                  aria-pressed={following}
                  aria-label="Follow along in the text"
                  onClick={onFollow}
                >
                  <Icon name="follow" />
                </button>
              )}
              <button
                type="button"
                className="player__icon"
                aria-expanded={panel === 'transcript'}
                aria-controls="narrator-transcript"
                aria-label="Transcript"
                onClick={(event) => togglePanel('transcript', event)}
              >
                <Icon name="transcript" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="player__option"
                aria-expanded={panel === 'parts'}
                aria-controls="narrator-parts"
                onClick={(event) => togglePanel('parts', event)}
              >
                Parts
              </button>
              <button
                type="button"
                className="player__option"
                aria-expanded={panel === 'transcript'}
                aria-controls="narrator-transcript"
                onClick={(event) => togglePanel('transcript', event)}
              >
                Transcript
              </button>
            </>
          )}
        </div>

        <div className="player__progress" aria-hidden="true">
          {parts.map(({ id }, index) => (
            <span key={id} data-read={(started && index <= current) || undefined} />
          ))}
        </div>
      </section>
    </>
  )
}
