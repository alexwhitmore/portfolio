// Builds the live demos the posts show into Demos/, which the site build picks up.
// Demos/ is built output: it isn't in git.
import { build } from 'esbuild'
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const out = 'Demos/round-trip'
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
await build({
  entryPoints: { demo: '.demos/round-trip/main.ts' },
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: true,
  outdir: out,
  chunkNames: 'c-[hash]',
  loader: { '.md': 'text' },
  // The README has no math or diagrams, so the editor never loads these
  external: ['katex', 'katex/*', 'mermaid'],
})
for (const f of ['index.html', 'demo.css', 'theme.js']) cpSync(`.demos/round-trip/${f}`, `${out}/${f}`)
cpSync(require.resolve('@hatchmd/editor/style.css'), `${out}/style.css`)
