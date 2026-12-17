// Splits a Markdown file into its top block (title, date, …) and its body.
export function parseFrontMatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!match) return { data: {}, body: raw }

  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line)
    if (!field) continue
    let value = field[2].trim().replace(/^(['"])(.*)\1$/, '$2')
    if (value === 'true') value = true
    else if (value === 'false') value = false
    data[field[1]] = value
  }
  return { data, body: raw.slice(match[0].length) }
}

// Drafts are visible while writing (npm run dev) and never reach the live site
export const showDrafts = import.meta.env.DEV

// Minutes to read a Markdown body, at 200 words a minute
export function readingMinutes(body) {
  const words = body
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .split(/\s+/)
    .filter((word) => /\w/.test(word)).length
  return Math.max(1, Math.round(words / 200))
}
