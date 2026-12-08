---
date: 2026-12-07
description: "Open WebUI's file editor rewrites dozens of lines when you change one word. I swapped in Hatch's editor and measured the difference."
---

Change one word of a README in Open WebUI's file editor, save it, and the diff shows dozens of lines you never touched. I swapped in the editor I built for [[Hatch]] to see if that fixes it, and measured what else changed.

Here's what changed in my fork:

```results
before: "69"
after: "0"
beforeLabel: Open WebUI
afterLabel: With my editor
label: Lines you didn't touch, rewritten by a one-word edit
note: Median across 103 READMEs
items:
  - value: 191 → 14 ms
    label: Main-thread time per keystroke in a 500 KB file
    detail: 14x faster
  - value: 566 → 384 ms
    label: Time to open a 500 KB file
    detail: 1.5x faster
  - value: 903 → 217 KB
    label: JavaScript to load the editor, gzipped
    detail: 4.2x smaller
```

## Try it

Change a word in the README below. Under it, the left pane lists the lines `@hatchmd/editor` would change when it saves. The right pane does the same for marked and Turndown with Open WebUI's settings, the round trip its editor does on every save. The right pane has changed lines before you've typed anything.

```demo
src: "[[Demos/round-trip/index.html]]"
height: 1120
fit: true
title: A README in @hatchmd/editor, with what each editor would save
```

## Where the extra lines come from

Open WebUI converts the Markdown to HTML with marked, edits that in Tiptap, then converts it back with Turndown on save. HTML doesn't keep track of how the Markdown was written. A list made with `-` and one made with `*` become the same HTML, and so do a centered `<h1>` and a plain `#` heading. Turndown has to pick one format when writing them back, and it often doesn't match what was in the file.

Tiptap never sees the Markdown, so the rewrites come from the conversion on either side of it. Here's what that round trip does to the top of Hatch's README with no edits (lines shortened):

```diff README.md
-<h1 align="center">Hatch</h1>
+# Hatch

-<p align="center">The notes app…</p>
+The notes app…

-- An MCP server gives agents search
-- The built-in chat proposes edits
+*   An MCP server gives agents search
+*   The built-in chat proposes edits

-|---|---|
+| --- | --- |
```

`@hatchmd/editor` skips the HTML step. It reads and writes Markdown directly and only rewrites the block you touched. In my benchmark of 103 READMEs, every file came back with only the edited line changed.

## The numbers

I kept the same component and props, swapping only the editor. Browser measurements are medians of 5 runs in Chromium.

| | Before | After |
| :-- | --: | --: |
| Other lines rewritten by a one-word edit (median) | 69 | 0 |
| Files where only the edited line changed | 0 of 103 | 103 of 103 |
| Main-thread work per keystroke, 500 KB file | 191 ms | 14 ms |
| Opening a 500 KB file | 566 ms | 384 ms |
| JS heap with that file open | 30.7 MB | 11.7 MB |
| JS to open the editor (gzip) | 903 KB | 217 KB |

The new editor also loads 9 KB of CSS, which isn't in that last figure. The one regression is that total JS and CSS for the whole app went from 16.39 MB to 16.48 MB (about 0.6% more), because Tiptap still ships for the chat box.

## The code

The fork is on the `hatch-editor` branch of [alexwhitmore/open-webui](https://github.com/alexwhitmore/open-webui/tree/hatch-editor) and uses `@hatchmd/editor` 0.2.0 from npm. The benchmark and full results are in [bench/hatch-editor](https://github.com/alexwhitmore/open-webui/tree/hatch-editor/bench/hatch-editor).
