---
date: 2026-12-07
description: "I put @hatchmd/editor into Open WebUI in place of its Markdown file editor and measured what changed."
---

I've been building [[Hatch]], a notes app that keeps everything as Markdown files. Its editor is on npm as `@hatchmd/editor`. I wanted to see how it holds up inside someone else's app, so I swapped it into [Open WebUI](https://github.com/open-webui/open-webui) in place of the editor it uses for Markdown files.

## What I was looking for

Open WebUI edits Markdown files with Tiptap. It turns the Markdown into HTML with marked, lets Tiptap edit the HTML, then turns it back into Markdown with Turndown when you save. That round trip doesn't give you back the file you started with.

I took 103 real READMEs, opened each one, typed one word and saved. The median file came back with 69 other lines changed. Not one file came back with only the edited line changed.

That isn't Tiptap's fault. It's what happens when Markdown goes through HTML and back. `@hatchmd/editor` reads and writes Markdown directly and only rewrites the block you touched. With it, all 103 files changed only on the line I edited.

## The numbers

Same component and props, only the editor swapped. Medians of 5 runs in Chromium.

![Chart comparing Open WebUI's file editor before and after the swap](Pictures/open-webui-editor-results.webp)

| | Before | After |
| :-- | --: | --: |
| Other lines rewritten by a one-word edit (median) | 69 | 0 |
| Files where only the edited line changed | 0 of 103 | 103 of 103 |
| Main-thread work per key, 500 KB file | 191 ms | 14 ms |
| Opening a 500 KB file | 566 ms | 384 ms |
| JS heap with that file open | 30.7 MB | 11.7 MB |
| JS to open the editor (gzip) | 903 KB | 217 KB + 9 KB CSS |

There's one loss. The whole app's JS and CSS went from 16.39 MB to 16.48 MB, about 0.6% more, because Tiptap still ships for the chat box.

## The code

The fork is at [alexwhitmore/open-webui](https://github.com/alexwhitmore/open-webui/tree/hatch-editor) on the `hatch-editor` branch. The benchmark and full results are in [bench/hatch-editor](https://github.com/alexwhitmore/open-webui/tree/hatch-editor/bench/hatch-editor). It uses `@hatchmd/editor` 0.2.0 from npm.
