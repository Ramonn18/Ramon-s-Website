// Loads every Markdown file in src/projects at build time.
// See WRITING.md ("Projects") for the fields.
import files from 'virtual:projects'
import { parseFrontMatter, showDrafts } from '../frontMatter.js'

const CATEGORY_ORDER = ['UX/UI', 'Product', 'Research']

export const projects = Object.entries(files)
  .map(([file, raw]) => {
    const { data, body } = parseFrontMatter(raw)
    const slug = file.replace(/\.md$/, '')
    const cover = data.cover || ''
    return {
      slug,
      title: data.title || slug,
      order: Number(data.order) || 999,
      category: data.category || '',
      tags: data.tags || '',
      years: String(data.years || ''),
      summary: data.summary || '',
      cover: cover && `${import.meta.env.BASE_URL}projects/${slug}/${cover}`,
      coverAlt: data.coverAlt || '',
      draft: data.draft === true,
      body,
    }
  })
  .filter((project) => showDrafts || !project.draft)
  .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
  .map((project, index) => ({ ...project, number: String(index + 1).padStart(2, '0') }))

export const getProject = (slug) => projects.find((project) => project.slug === slug)

const rank = (category) => {
  const index = CATEGORY_ORDER.indexOf(category)
  return index === -1 ? CATEGORY_ORDER.length : index
}

/** [{ name: 'UX/UI', count: 2 }, …] */
export const categories = [...new Set(projects.map((p) => p.category).filter(Boolean))]
  .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
  .map((name) => ({ name, count: projects.filter((p) => p.category === name).length }))

// "2024 – 2027", from every year named in the list. "2026 – 27" counts as 2027.
const years = projects.flatMap(({ years }) => {
  const [first, last] = years.match(/\d+/g) ?? []
  if (!first) return []
  return [Number(first), last ? Number(last.length === 2 ? first.slice(0, 2) + last : last) : Number(first)]
})
export const yearSpan = years.length
  ? [...new Set([Math.min(...years), Math.max(...years)])].join(' – ')
  : ''
