// Loads every Markdown entry in src/posts at build time.
// See WRITING.md for the front matter fields.

// { 'entry-name.md': 'raw file text' }. Built by the markdownFolder plugin in
// vite.config.js, which leaves drafts out of production builds entirely.
import files from 'virtual:blog-posts'
import { parseFrontMatter, readingMinutes, showDrafts } from '../frontMatter.js'

const chronological = Object.entries(files)
  .map(([file, raw]) => {
    const { data, body } = parseFrontMatter(raw)
    const slug = file.replace(/\.md$/, '')
    return {
      slug,
      title: data.title || slug,
      date: String(data.date || ''),
      topic: data.topic || 'Thesis',
      phase: data.phase || '',
      summary: data.summary || '',
      cover: data.cover || '',
      coverAlt: data.coverAlt || '',
      project: data.project || '',
      draft: data.draft === true,
      minutes: readingMinutes(body),
      body,
    }
  })
  .filter((post) => showDrafts || !post.draft)
  .sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug))
  .map((post, index) => ({ ...post, number: String(index + 1).padStart(3, '0') }))

/** Newest first */
export const posts = [...chronological].reverse()

/** [{ year: '2026', posts: [...] }], newest first */
export const postsByYear = posts.reduce((groups, post) => {
  const year = post.date.slice(0, 4)
  const last = groups.at(-1)
  if (last?.year === year) last.posts.push(post)
  else groups.push({ year, posts: [post] })
  return groups
}, [])

export const getPost = (slug) => posts.find((post) => post.slug === slug)

export function formatDate(date) {
  const parsed = new Date(`${date}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
