# Java Unpacked

An interactive Java 17 course: every idea is an animated isometric diagram you step through, with the code, a live state panel, interview questions and a quiz beside it.

- 12 modules, 59 lessons, 347 animated steps
- 136 interview questions with model answers, 77 practice questions
- Practice, Interview, Cheatsheets (printable) and Progress pages
- Light and dark themes, keyboard navigation (← →, Ctrl K search), mobile layout
- Plain HTML, CSS and JavaScript. No build step, no dependencies, no tracking. Progress is saved in the browser's localStorage.

## Run locally

Any static file server works:

```bash
cd java-unpacked
python -m http.server 8080     # or: npx serve .
# open http://localhost:8080
```

Opening `index.html` directly from disk also works in most browsers.

## Deploy

**Vercel:** `npx vercel` in this folder (or import the repo; framework preset "Other", no build command, output directory `.`).
**Netlify / GitHub Pages / Cloudflare Pages:** publish the folder as-is.

Before you advertise it:

1. Set your name and link in `content/registry.js` (`JU.config.author`, `authorUrl`).
2. In `index.html`, change `og:image` and `twitter:image` to the absolute URL of `og.png` (e.g. `https://your-domain.com/og.png`). Social sites ignore relative image URLs.

## Project layout

```
index.html              shell, meta tags, script order
assets/styles.css       design system (light + dark)
assets/iso.js           isometric diagram engine
assets/highlight.js     Java syntax highlighter
assets/app.js           router, lesson player, practice, interview, cheatsheets, progress, search
content/registry.js     config + JU.mod / JU.lesson registration
content/01-jvm.js …     one file per module
og.png, favicon.svg
```

## Adding or editing a lesson

Each lesson declares its diagram nodes once; each step says what is visible and what changed. The engine animates the difference.

```js
JU.lesson({
  id: 'my-lesson', mod: 'core', title: 'Title', sub: 'One-line summary',
  nodes: {
    // id: [x, y, label, kind, w, d, h, z]     (JU.N(col, row, ...) places by screen column/row)
    a: JU.N(0, 0, 'main()\nx = 1', 'stack', 3.2, 2),
    b: JU.N(4.4, 0, 'Object', 'obj', 3, 2),
  },
  code: `int x = 1;\nObject o = new Object();`,
  vt: 'Variables',                                   // title of the state panel
  steps: [
    { t: 'Step title', k: 'concept', show: 'a', hl: ['int x'],
      p: 'Paragraph text with **bold** and `code`.\n\n- bullet\n- bullet',
      n: 'Optional callout', nt: 'tip',                // notice | tip | pitfall | interview
      v: { x: '1' } },
    { t: 'Next', k: 'code', add: 'b', e: 'a>b|ref|ref', hot: 'b', hl: ['new Object'],
      mv: { b: JU.at(4.4, 2) }, lb: { a: 'main()\nx = 2' }, ks: { b: 'ok' } },
  ],
  tl: ['Takeaway for the cheatsheet'],
  iq: [{ q: 'Question?', a: 'Answer.', lvl: 'mid' }],      // core | mid | adv
  quiz: [{ q: 'Question?', code: '...', o: ['A', 'B'], a: 1, x: 'Why.' }],
});
```

- **kinds:** `obj stack hot acc ref ok bad warn vio ghost`, plus `zone` (dashed floor area) and `txt` (floor label)
- **edges:** `"from>to|label|style"` with styles `ref hot ok bad dash flow straight both`
- **step keys:** `show` / `add` / `rm` (space-separated ids, `prefix*` wildcard), `hot`, `ks` (kind), `lb` (label), `mv` (move, `[x, y]` or `[x, y, z]`), `e` (edges), `v` (state panel), `code` (per-step code override)
- **highlights:** `hl: ['substring', 'from..to']` matches code lines by text, so edits to the code do not break them. Line numbers (`'3-5'`) also work.
- Kind, label and move changes carry forward to later steps; `hot`, `hl` and `code` apply to one step only.

New module: add `JU.mod({ id, n, title, blurb })` at the top of a new file in `content/` and add a `<script>` tag for it in `index.html`.
