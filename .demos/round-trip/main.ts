// Type in the editor: the left pane is what @hatchmd/editor saves, the right one is the same text
// sent through marked and Turndown with Open WebUI's settings. Each pane lists the lines that differ from the file.
import { createEditor } from '@hatchmd/editor'
import { Marked } from 'marked'
import TurndownService from 'turndown'
import { gfm } from '@joplin/turndown-plugin-gfm'
import sample from './sample.md'

const marked = new Marked({ breaks: false })
const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' })
turndown.use(gfm)
const roundTrip = (md: string) => turndown.turndown(marked.parse(md) as string) + '\n'

/** Which lines of b aren't in a, by a longest common subsequence of lines */
function changedLines(a: string, b: string): Set<number> {
  const x = a.split('\n'), y = b.split('\n'), n = x.length, m = y.length
  const len = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i]![j] = x[i] === y[j] ? len[i + 1]![j + 1]! + 1 : Math.max(len[i + 1]![j]!, len[i]![j + 1]!)
  const out = new Set<number>()
  let i = 0, j = 0
  while (j < m) {
    if (i < n && x[i] === y[j]) { i++; j++ }
    else if (i < n && len[i + 1]![j]! >= len[i]![j + 1]!) i++
    else out.add(j++)
  }
  return out
}

function pane(id: string) {
  const host = document.getElementById(id)!
  const count = host.querySelector<HTMLElement>('.count')!
  const pre = host.querySelector('pre')!
  return (text: string) => {
    const changed = changedLines(sample, text)
    const removed = Math.max(0, sample.split('\n').length - (text.split('\n').length - changed.size))
    // Only the lines that differ from the file, so the panes stay short and nothing needs scrolling
    const rows = text.replace(/\n$/, '').split('\n').flatMap((line, i) => {
      if (!changed.has(i)) return []
      const row = document.createElement('span')
      row.className = 'line changed'
      const n = document.createElement('i')
      n.textContent = String(i + 1)
      const code = document.createElement('span')
      code.textContent = `${line}\n`
      row.append(n, code)
      return [row]
    })
    if (!rows.length) {
      const same = document.createElement('span')
      same.className = 'same'
      same.textContent = 'Every line matches the file'
      rows.push(same)
    }
    pre.replaceChildren(...rows)
    const k = Math.max(changed.size, removed)
    count.textContent = k === 0 ? 'no lines changed' : `${k} line${k === 1 ? '' : 's'} changed`
    count.classList.toggle('bad', k > 1)
  }
}

const hatch = pane('hatch')
const old = pane('old')
const show = (md: string) => { hatch(md); old(roundTrip(md)) }
createEditor({ mount: document.getElementById('editor')!, content: sample, onChange: (ed) => show(ed.getMarkdown()) })
show(sample)
