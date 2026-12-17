import { useState } from 'react'

// Placeholder for Ramon's illustration. The toggle already works: it sets the
// sun and turns the circle to night, ready for a scene drawn in both lights.
export default function SunScene() {
  const [night, setNight] = useState(false)
  return (
    <aside className="scene" data-night={night || undefined} aria-label="Illustration">
      <div className="scene__circle">
        <span className="scene__sun" aria-hidden="true" />
        <div className="scene__note">
          <p className="scene__title">Your illustrated world</p>
          <p className="scene__text">
            A small scene of me, food or my desk that reacts to the reader
          </p>
          <button type="button" className="scene__toggle" onClick={() => setNight(!night)}>
            <span aria-hidden="true">{night ? '☀\uFE0E' : '☾\uFE0E'}</span>
            {night ? 'Bring the sun up' : 'Put the sun down'}
          </button>
        </div>
      </div>
    </aside>
  )
}
