import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import Markdown from '../blog/Markdown.jsx'
import PagerCards from '../PagerCards.jsx'
import Placeholder from '../Placeholder.jsx'
import SiteFooter from '../SiteFooter.jsx'
import SiteHeader from '../SiteHeader.jsx'
import { getProject, projects } from './projects.js'
import '../pages.css'
import '../blog/blog.css'
import './projects.css'

const card = (project, label) =>
  project && { to: `/projects/${project.slug}`, label, title: project.title }

export default function ProjectPage() {
  const { slug } = useParams()
  const project = getProject(slug)

  useEffect(() => {
    document.title = `${project ? project.title : 'Project not found'} — Ramon Naula`
  }, [project])

  if (!project) {
    return (
      <div className="sheet">
        <div className="page">
          <SiteHeader />
          <main className="missing">
            <h1 className="page-title">Project not found</h1>
            <Link className="link" to="/projects">
              ← All projects
            </Link>
          </main>
          <SiteFooter />
        </div>
      </div>
    )
  }

  const index = projects.indexOf(project)

  return (
    <div className="sheet">
      <div className="page">
        <SiteHeader />

        <main>
          <article className="project">
            {/* First, so it picks up from the preview that just filled the screen */}
            <Placeholder
              className="media--hero project__cover"
              src={project.cover}
              alt={project.coverAlt}
              label="Project image or muted video loop"
            />

            <div className="project__columns">
              <dl className="project__facts">
                <div>
                  <dt className="overline">Type</dt>
                  <dd>{project.tags}</dd>
                </div>
                <div>
                  <dt className="overline">Year</dt>
                  <dd>{project.years}</dd>
                </div>
              </dl>

              <div className="project__main">
                <header className="project__header">
                  <h1 className="page-title">{project.title}</h1>
                  <p className="page-lead">{project.summary}</p>
                </header>
                <div className="entry__body">
                  <Markdown folder="projects" slug={project.slug}>
                    {project.body}
                  </Markdown>
                </div>
              </div>
            </div>
          </article>

          <PagerCards
            label="More projects"
            guide="View project"
            previous={card(projects[index - 1], 'Previous project')}
            next={card(projects[index + 1], 'Next project')}
          />
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}
