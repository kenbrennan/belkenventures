import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Every page loads the visitor counter (public/visit.js). Added at build time so a new
// page can't forget it. Pages marked noindex aren't for the public, so they're left out.
function visitCounter() {
  const tag = '<script src="/visit.js" defer></script>\n</body>'
  return {
    name: 'visit-counter',
    apply: 'build',
    closeBundle() {
      let pages = 0
      for (const file of readdirSync('dist', { recursive: true })) {
        if (!String(file).endsWith('.html')) continue
        const path = join('dist', String(file))
        const html = readFileSync(path, 'utf8')
        if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html) || !html.includes('</body>')) continue
        writeFileSync(path, html.replace('</body>', tag))
        pages += 1
      }
      console.log(`visit counter added to ${pages} pages`)
    },
  }
}

export default defineConfig({
  plugins: [react(), visitCounter()],
})
