// Turns an entry into something a voice can read, and reads it with the
// browser's built-in speech (Web Speech API): no audio files to make or host.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export const canNarrate = typeof window !== 'undefined' && 'speechSynthesis' in window

export const RATES = [1, 1.25, 1.5, 0.75]

// Rough speaking speed, for the clock: about 160 words a minute
const CHARS_PER_SECOND = 15
// Chrome cuts off long utterances, so text is read a sentence or two at a time
const MAX_CHUNK = 220

const clean = (text) => text.replace(/\s+/g, ' ').trim()

function toChunks(text) {
  const sentences = text.match(/[^.!?]+[.!?]*["”’)]*\s*/g) ?? [text]
  const chunks = []
  for (const sentence of sentences) {
    const last = chunks.at(-1)
    if (last !== undefined && last.length + sentence.length <= MAX_CHUNK) {
      chunks[chunks.length - 1] = last + sentence
    } else {
      chunks.push(sentence)
    }
  }
  return chunks
}

/**
 * Reads the article's DOM into { parts, blocks }.
 * A part is a section (Start, then one per heading): { id, title, first }.
 * A block is one paragraph, list item, table or image: { element, text, part }.
 */
export function readArticle(header, body) {
  const parts = [{ id: 'start', title: 'Start', first: 0 }]
  const blocks = []
  const add = (element, text) => {
    const value = clean(text)
    if (value) blocks.push({ element, text: value, part: parts.length - 1 })
  }

  for (const element of header.querySelectorAll('[data-narrate]')) add(element, element.textContent)

  const visit = (element) => {
    if (element.matches('h2[id], h3[id]')) {
      parts.push({ id: element.id, title: clean(element.textContent), first: blocks.length })
      add(element, element.textContent)
    } else if (element.matches('p, blockquote, h4')) {
      add(element, element.textContent)
    } else if (element.matches('ul, ol')) {
      for (const item of element.children) add(item, item.textContent)
    } else if (element.matches('.table-scroll')) {
      const rows = [...element.querySelectorAll('tr')].map((row) =>
        [...row.cells].map((cell) => clean(cell.textContent)).filter(Boolean).join(', '),
      )
      add(element, `Table. ${rows.join('. ')}.`)
    } else if (element.matches('figure')) {
      const alt = element.querySelector('img')?.alt
      const caption = element.querySelector('figcaption')?.textContent
      if (alt || caption) add(element, `Image: ${[alt, caption].filter(Boolean).join('. ')}`)
    } else if (element.matches('div:not(.section-label)')) {
      for (const child of element.children) visit(child)
    }
  }
  for (const child of body.children) visit(child)

  return { parts, blocks }
}

/** Plays `blocks` in order. `position` is { block, chunk, char } or null before the first play. */
export function useNarrator(blocks) {
  const [status, setStatus] = useState('idle') // idle | playing | paused | error
  const [position, setPosition] = useState(null)
  const [rate, setRate] = useState(1)
  // Cancelling speech still fires its end event, so each run gets a number and
  // events from an older run are ignored.
  const run = useRef(0)
  const speaking = useRef(null) // keeps the utterance from being garbage collected

  const chunks = useMemo(() => blocks.map((block) => toChunks(block.text)), [blocks])

  const speak = useCallback(
    (block, chunk, speed) => {
      const id = ++run.current
      window.speechSynthesis.cancel()

      const next = (b, c) => {
        if (run.current !== id) return
        if (c >= (chunks[b]?.length ?? 0)) {
          if (b + 1 < chunks.length) next(b + 1, 0)
          else {
            setStatus('idle')
            setPosition(null)
          }
          return
        }
        setPosition({ block: b, chunk: c, char: 0 })
        const utterance = new SpeechSynthesisUtterance(chunks[b][c])
        utterance.lang = 'en-US'
        utterance.rate = speed
        utterance.onboundary = (event) => {
          if (run.current === id) setPosition({ block: b, chunk: c, char: event.charIndex })
        }
        utterance.onend = () => next(b, c + 1)
        utterance.onerror = () => {
          if (run.current !== id) return
          run.current++
          setStatus('error')
        }
        speaking.current = utterance
        window.speechSynthesis.speak(utterance)
      }

      setStatus('playing')
      next(block, chunk)
    },
    [chunks],
  )

  const stop = useCallback(() => {
    run.current++
    if (canNarrate) window.speechSynthesis.cancel()
  }, [])

  const pause = useCallback(() => {
    stop()
    setStatus('paused')
  }, [stop])

  // Pause and resume are unreliable across browsers, so resuming starts the
  // current sentence again.
  const toggle = () => {
    if (status === 'playing') pause()
    else speak(position?.block ?? 0, position?.chunk ?? 0, rate)
  }

  const changeRate = () => {
    const nextRate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]
    setRate(nextRate)
    if (status === 'playing') speak(position.block, position.chunk, nextRate)
  }

  // Leaving the entry ends the reading
  useEffect(() => {
    window.addEventListener('pagehide', stop)
    return () => {
      window.removeEventListener('pagehide', stop)
      stop()
    }
  }, [stop])

  const charsIn = (list) => list.reduce((sum, block) => sum + block.text.length, 0)
  const read = position
    ? charsIn(blocks.slice(0, position.block)) +
      chunks[position.block].slice(0, position.chunk).join('').length +
      position.char
    : 0

  return {
    status,
    position,
    rate,
    elapsed: read / CHARS_PER_SECOND / rate,
    duration: charsIn(blocks) / CHARS_PER_SECOND / rate,
    toggle,
    changeRate,
    playFrom: (block) => speak(block, 0, rate),
  }
}

export const formatTime = (seconds) => {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
