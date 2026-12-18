import { useRef, useState } from 'react'

// A playable web build in public/ (e.g. /play/under-the-eave/). It shows a
// cover first and only loads the game when the reader presses Play, so the
// 3D scene doesn't slow the page down for people who just read.
export default function GameFrame({ src, cover, caption }) {
  const [playing, setPlaying] = useState(false)
  const frame = useRef(null)

  const fullScreen = () => frame.current?.requestFullscreen?.()

  return (
    <figure className="entry-figure">
      <div className="entry-embed entry-game" ref={frame}>
        {playing ? (
          <iframe
            src={src}
            title={caption || 'Playable prototype'}
            allow="fullscreen; autoplay"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="entry-game__cover"
            data-cursor-label="Play"
            onClick={() => setPlaying(true)}
          >
            {cover && <img src={cover} alt="" />}
            <span className="button entry-game__play">
              <span aria-hidden="true">{'▶\uFE0E '}</span>Play the story
            </span>
          </button>
        )}
      </div>
      <figcaption className="entry-game__bar">
        <span>{caption}</span>
        {playing && (
          <button type="button" className="link-button" onClick={fullScreen}>
            Full screen
          </button>
        )}
      </figcaption>
    </figure>
  )
}
