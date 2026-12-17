import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import SiteHeader from '../SiteHeader.jsx'
import SiteFooter from '../SiteFooter.jsx'
import Placeholder from '../Placeholder.jsx'
import ProjectPreview from './ProjectPreview.jsx'
import { categories, projects, yearSpan } from './projects.js'
import { useMediaQuery } from '../useMediaQuery.js'
import '../pages.css'
import './projects.css'

const ALL = 'All'
const FILTERS = [{ name: ALL, count: projects.length }, ...categories]
const OPEN_MS = 400

export default function ProjectsPage() {
  const reduceMotion = useReducedMotion()
  const hasMouse = useMediaQuery('(min-width: 861px) and (hover: hover) and (pointer: fine)')
  const showPreview = hasMouse && !reduceMotion
  const navigate = useNavigate()
  const [category, setCategory] = useState(ALL)
  const [hovered, setHovered] = useState(null)
  const [opening, setOpening] = useState(null)
  const visible =
    category === ALL ? projects : projects.filter((project) => project.category === category)

  useEffect(() => {
    document.title = 'UX/UI Projects — Ramon Naula'
  }, [])

  // The preview grows to fill the screen, then the case study takes over
  useEffect(() => {
    if (!opening) return
    const timer = setTimeout(() => navigate(`/projects/${opening.slug}`), OPEN_MS)
    return () => clearTimeout(timer)
  }, [opening, navigate])

  const open = (event, project) => {
    const plainClick =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    // detail is 0 when the keyboard opened the link: no card to grow then
    if (!showPreview || !plainClick || event.detail === 0) return
    event.preventDefault()
    setOpening(project)
  }

  return (
    <div className="sheet">
      <div className="page">
        <SiteHeader />

        <main>
          <section className="page-hero">
            <p className="overline overline--accent">
              Selected work{yearSpan && <>&ensp;·&ensp;{yearSpan}</>}
            </p>
            <h1 className="page-title">UX/UI Projects</h1>
            <p className="page-lead">
              Case studies in product, interaction and research.{' '}
              {hasMouse
                ? 'Hover a project to peek inside, click to read the full story.'
                : 'Tap a project to read the full story.'}
            </p>
          </section>

          <div className="filters project-filters" role="group" aria-label="Filter projects">
            {FILTERS.map(({ name, count }) => (
              <button
                key={name}
                type="button"
                className="filter"
                aria-pressed={category === name}
                onClick={(event) => {
                  setCategory(name)
                  // Phones: bring a half-hidden filter into view
                  event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' })
                }}
              >
                {name} <span className="filter__count">{String(count).padStart(2, '0')}</span>
              </button>
            ))}
          </div>

          <ul className="project-list" onPointerLeave={() => setHovered(null)}>
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((project) => (
                <motion.li
                  key={project.slug}
                  layout={!reduceMotion}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
                >
                  <Link
                    className="project-row"
                    data-cursor="view"
                    to={`/projects/${project.slug}`}
                    onPointerEnter={() => setHovered(project)}
                    onClick={(event) => open(event, project)}
                  >
                    <Placeholder
                      className="project-row__image"
                      src={project.cover}
                      label="Project image or muted video loop"
                    />
                    <span className="project-row__number">{project.number}</span>
                    <span className="project-row__text">
                      <span className="overline">{project.tags}</span>
                      <span className="project-row__title">{project.title}</span>
                      <span className="project-row__summary">{project.summary}</span>
                    </span>
                    <span className="project-row__years">{project.years}</span>
                    <span className="project-row__arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </main>

        <SiteFooter />
      </div>

      {showPreview && <ProjectPreview project={opening ?? hovered} opening={opening} />}
    </div>
  )
}
