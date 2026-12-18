import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import PagerCards from '../PagerCards.jsx'
import Placeholder from '../Placeholder.jsx'
import SiteFooter from '../SiteFooter.jsx'
import SiteHeader from '../SiteHeader.jsx'
import { getProject } from '../work/projects.js'
import Markdown from './Markdown.jsx'
import NarratorPlayer from './NarratorPlayer.jsx'
import { canNarrate, readArticle, useNarrator } from './narration.js'
import { formatDate, getPost, posts } from './posts.js'
import { SectionLabel } from './sectionLabel.js'
import '../pages.css'
import './blog.css'

const two = (number) => String(number).padStart(2, '0')

const scrollBehavior = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'

// The section at the top third of the window: the last heading to pass it
function useSectionInView(parts) {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight / 3
      const passed = parts.filter((part, index) => {
        if (index === 0) return true
        const heading = document.getElementById(part.id)
        return heading && heading.getBoundingClientRect().top <= line
      })
      // A short last section may never reach the line, so the page's end counts
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      setCurrent(atEnd ? parts.length - 1 : Math.max(0, passed.length - 1))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [parts])
  return current
}

function Contents({ parts, current, onSelect }) {
  return (
    <nav className="contents" aria-label="In this entry">
      <ol>
        {parts.map((part, index) => (
          <li key={part.id}>
            <a
              className="contents__link"
              data-cursor-label="Jump to part"
              href={`#${part.id}`}
              aria-current={index === current ? 'location' : undefined}
              onClick={(event) => onSelect(event, part)}
            >
              {part.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function NotFound() {
  return (
    <div className="sheet">
      <div className="page">
        <SiteHeader />
        <main className="missing">
          <h1 className="page-title">Entry not found</h1>
          <p>This entry doesn&apos;t exist, or it hasn&apos;t been published yet.</p>
          <Link className="link" to="/blog">
            ← All entries
          </Link>
        </main>
        <SiteFooter />
      </div>
    </div>
  )
}

const NOTHING = { parts: [{ id: 'start', title: 'Start', first: 0 }], blocks: [] }
const card = (post, label) => post && { to: `/blog/${post.slug}`, label, title: post.title }

function Entry({ post }) {
  const header = useRef(null)
  const body = useRef(null)
  const [{ parts, blocks }, setArticle] = useState(NOTHING)
  const narrator = useNarrator(blocks)
  const { status, position, playFrom } = narrator
  const inView = useSectionInView(parts)
  const narrating = position !== null
  const current = narrating ? blocks[position.block].part : inView
  const reading = narrating ? blocks[position.block].element : null
  // The page follows the voice until the reader scrolls away on their own
  const [following, setFollowing] = useState(true)
  // Phones: the player starts under the intro and moves to the foot of the
  // screen the first time it plays
  const [docked, setDocked] = useState(false)

  useLayoutEffect(() => {
    setArticle(readArticle(header.current, body.current))
  }, [])

  useEffect(() => {
    document.title = `${post.title} — Ramon Naula`
  }, [post])

  useEffect(() => {
    const letGo = (event) => {
      if (!event.target.closest?.('.player')) setFollowing(false)
    }
    window.addEventListener('wheel', letGo, { passive: true })
    window.addEventListener('touchmove', letGo, { passive: true })
    return () => {
      window.removeEventListener('wheel', letGo)
      window.removeEventListener('touchmove', letGo)
    }
  }, [])

  // Mark the paragraph being read and keep it on screen
  useEffect(() => {
    if (!reading) return
    reading.setAttribute('data-reading', '')
    return () => reading.removeAttribute('data-reading')
  }, [reading])

  useEffect(() => {
    if (!reading || !following || status !== 'playing') return
    const { top, bottom } = reading.getBoundingClientRect()
    if (top < 96 || bottom > window.innerHeight - 140) {
      reading.scrollIntoView({ block: 'center', behavior: scrollBehavior() })
    }
  }, [reading, status, following])

  const playPart = useCallback(
    (index) => {
      setFollowing(true)
      setDocked(true)
      playFrom(parts[index].first)
    },
    [parts, playFrom],
  )

  const goTo = (event, part) => {
    event.preventDefault()
    setFollowing(false)
    if (part.id === 'start') {
      window.scrollTo({ top: 0, behavior: scrollBehavior() })
      return
    }
    const heading = document.getElementById(part.id)
    heading?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })
    heading?.focus({ preventScroll: true })
  }

  const sectionLabel = (id) => {
    const index = parts.findIndex((part) => part.id === id)
    if (index === -1) return null
    return (
      <div className="section-label">
        <span className="overline">
          {two(index + 1)} / {two(parts.length)}
        </span>
        {canNarrate && (
          <button type="button" className="listen" onClick={() => playPart(index)}>
            <span aria-hidden="true">{'▶\uFE0E '}</span>Listen from here
            <span className="visually-hidden">: {parts[index].title}</span>
          </button>
        )}
      </div>
    )
  }

  const project = post.project && getProject(post.project)
  const index = posts.indexOf(post)

  return (
    <div className="sheet">
      <div className="page">
        <SiteHeader />

        <main>
          <article className="entry">
            <Contents parts={parts} current={current} onSelect={goTo} />

            <header
              className={`entry__header ${post.cover === 'placeholder' ? '' : 'entry__header--no-cover'}`}
              ref={header}
            >
              <p className="overline">
                Entry {post.number} — {post.date.slice(0, 4)}&ensp;·&ensp;{post.topic}
              </p>
              <h1 className="page-title" data-narrate>
                {post.title}
              </h1>
              {post.summary && (
                <p className="page-lead" data-narrate>
                  {post.summary}
                </p>
              )}
              <p className="entry__byline">
                <span className="entry__author">
                  By <strong>Ramon E Naula</strong>
                </span>
                <span className="entry__separator">·</span>
                <span>
                  <time dateTime={post.date}>{formatDate(post.date)}</time> · {post.minutes} min ·{' '}
                  {parts.length} {parts.length === 1 ? 'part' : 'parts'}
                </span>
                {post.draft && <span className="tag tag--draft">Draft · not on the live site</span>}
              </p>
              {project && (
                <p className="entry__byline">
                  Part of{' '}
                  <Link
                    className="link"
                    to={`/projects/${project.slug}`}
                    data-cursor-label="View project"
                  >
                    {project.title}, my thesis project →
                  </Link>
                </p>
              )}
              {post.cover === 'placeholder' && (
                <p className="overline entry__scroll" aria-hidden="true">
                  Scroll
                </p>
              )}
            </header>

            {canNarrate && blocks.length > 0 && (
              <div className="player-slot" data-docked={docked || undefined}>
                <NarratorPlayer
                  narrator={{
                    ...narrator,
                    toggle: () => {
                      if (status !== 'playing') setFollowing(true)
                      setDocked(true)
                      narrator.toggle()
                    },
                  }}
                  parts={parts}
                  blocks={blocks}
                  current={current}
                  following={following}
                  onFollow={() => setFollowing(!following)}
                  onPlayPart={playPart}
                />
              </div>
            )}

            {post.cover && (
              <Placeholder
                className="media--hero entry__cover"
                src={post.cover === 'placeholder' ? '' : `${import.meta.env.BASE_URL}blog/${post.slug}/${post.cover}`}
                alt={post.coverAlt}
                label="Hero image · interview photo or sketch"
              />
            )}

            <div className="entry__body" ref={body}>
              <SectionLabel value={sectionLabel}>
                <Markdown slug={post.slug}>{post.body}</Markdown>
              </SectionLabel>
            </div>
          </article>

          <PagerCards
            label="More entries"
            guide="Read entry"
            previous={card(posts[index + 1], 'Previous entry')}
            next={card(posts[index - 1], 'Next entry')}
          />
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}

export default function BlogPost() {
  const { slug } = useParams()
  const post = getPost(slug)
  // Keyed so each entry starts with a fresh narrator and contents list
  return post ? <Entry key={post.slug} post={post} /> : <NotFound />
}
