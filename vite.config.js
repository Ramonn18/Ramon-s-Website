import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// A folder of Markdown files as a virtual module: { 'file.md': 'raw text' }.
// Production builds leave drafts out entirely, so their text never ships to the
// live site; the dev server includes them and reloads when a file changes.
function markdownFolder(moduleId, folder) {
  const resolvedId = `\0${moduleId}`
  const dir = path.resolve(folder)
  let includeDrafts = true

  const isDraft = (raw) => {
    const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? ''
    return /^draft:\s*true\s*$/m.test(frontMatter)
  }

  return {
    name: `markdown-folder:${moduleId}`,
    configResolved(config) {
      includeDrafts = config.command === 'serve'
    },
    resolveId: (source) => (source === moduleId ? resolvedId : null),
    load(id) {
      if (id !== resolvedId) return null
      const entries = fs
        .readdirSync(dir)
        .filter((file) => file.endsWith('.md'))
        .map((file) => {
          const fullPath = path.join(dir, file)
          this.addWatchFile(fullPath)
          return [file, fs.readFileSync(fullPath, 'utf8')]
        })
        .filter(([, raw]) => includeDrafts || !isDraft(raw))
      return `export default ${JSON.stringify(Object.fromEntries(entries))}`
    },
    configureServer(server) {
      const reload = (file) => {
        if (!file.startsWith(dir) || !file.endsWith('.md')) return
        const mod = server.moduleGraph.getModuleById(resolvedId)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.add(dir)
      server.watcher.on('add', reload)
      server.watcher.on('change', reload)
      server.watcher.on('unlink', reload)
    },
  }
}

// https://vite.dev/config/
// Hosted on Netlify at the domain root; routing fallback lives in netlify.toml
export default defineConfig({
  plugins: [
    react(),
    markdownFolder('virtual:blog-posts', 'src/posts'),
    markdownFolder('virtual:projects', 'src/projects'),
  ],
})
