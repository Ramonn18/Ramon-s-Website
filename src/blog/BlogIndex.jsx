import { useEffect } from 'react'
import { Link } from 'react-router'
import SiteFooter from '../SiteFooter.jsx'
import SiteHeader from '../SiteHeader.jsx'
import { canNarrate } from './narration.js'
import { formatDate, posts, postsByYear } from './posts.js'
import SunScene from './SunScene.jsx'
import '../pages.css'
import './blog.css'

const entries = (count) => `${count} ${count === 1 ? 'entry' : 'entries'}`

export default function BlogIndex() {
  useEffect(() => {
    document.title = 'Blog — Ramon Naula'
  }, [])

  return (
    <div className="sheet blog-index">
      <div className="page">
        <SiteHeader />

        <main>
          <section className="page-hero blog-index__hero">
            <p className="overline overline--accent">
              Journal&ensp;·&ensp;{entries(posts.length)}, and counting
            </p>
            <h1 className="page-title">Ramon’s Blog</h1>
            <p className="page-lead">
              Welcome to my Blog page, I am a product designer / Graphic designer based in the east
              coast. I am a passionate Designer, food enthusiast and a major nerd in Cultural
              Studies.
            </p>
          </section>

          <SunScene />

          <div className="years">
            {postsByYear.map(({ year, posts: inYear }) => (
              <section className="year" key={year} aria-labelledby={`year-${year}`}>
                <header className="year__header">
                  <h2 className="year__title" id={`year-${year}`}>
                    {year}
                  </h2>
                  <p className="year__count">{entries(inYear.length)}</p>
                </header>

                <ul className="year__entries">
                  {inYear.map((post) => (
                    <li key={post.slug}>
                      <Link
                        className="entry-row"
                        to={`/blog/${post.slug}`}
                        data-cursor-label="Read entry"
                      >
                        <span className="entry-row__title">{post.title}</span>
                        {post.summary && <span className="entry-row__summary">{post.summary}</span>}
                        <span className="entry-row__meta">
                          <span className="entry-row__topic">
                            {[post.topic, post.phase].filter(Boolean).join(' · ')}
                          </span>
                          <span>
                            {post.number} · <time dateTime={post.date}>{formatDate(post.date)}</time>{' '}
                            · {post.minutes} min
                          </span>
                          <span className="entry-row__tags">
                            {canNarrate && (
                              <span className="tag">
                                <span aria-hidden="true">{'▶\uFE0E'}</span> Narrated
                              </span>
                            )}
                            {post.draft && <span className="tag tag--draft">Draft</span>}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {posts.length === 0 && <p className="page-lead">No entries published yet.</p>}
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}
