# Java Unpacked

An interactive interview-prep site: every idea is an animated isometric diagram you step through, with the code, a live state panel, interview questions and a quiz beside it. It is organised in **tracks**, each on its own page linked from the header:

| Track | Page | Status |
|---|---|---|
| Java 17 internals | `/` | 12 modules, 59 lessons |
| Low-level design (LLD) | `/lld/` | 4 modules, 20 lessons |
| Spring for development | `/spring/` | coming soon |

### Java track

- 12 modules, 59 lessons, 347 animated steps
- 136 interview questions with model answers, 77 practice questions
- Practice, Interview, Cheatsheets (printable) and Progress pages
- Light and dark themes, keyboard navigation (← →, Ctrl K search), mobile layout

### LLD track

- Foundations (the LLD round, UML relationships, composition over inheritance), SOLID (one lesson per principle), design patterns (factory, observer, state, command, chain of responsibility, adapter and facade) and machine-coding problems (parking lot, LRU cache, elevator, BookMyShow, rate limiter, vending machine)
- 110 animated steps, 40 interview questions, 22 practice questions, all code in Java 17

### Both

- Plain HTML, CSS and JavaScript. No build step, no dependencies, no tracking. Progress is saved in the browser's localStorage.

## Run locally

Any static file server works:

```bash
cd java-unpacked
python -m http.server 8080     # or: npx serve .
# open http://localhost:8080
```

Opening `index.html` directly from disk also works in most browsers. The LLD track is at `http://localhost:8080/lld/`.

## Deploy

**Vercel:** `npx vercel` in this folder (or import the repo; framework preset "Other", no build command, output directory `.`).
**Netlify / GitHub Pages / Cloudflare Pages:** publish the folder as-is.

Live at https://java-unpacked.vercel.app (auto-deploys from `main`).

Optional: to show a "Made by" credit in the footer, uncomment `author` and `authorUrl` in `content/registry.js`. If you move to a custom domain, update the `canonical`, `og:url`, `og:image` and `twitter:image` tags in `index.html` and `lld/index.html`, plus `sitemap.xml` and `robots.txt`.

## Project layout

```
index.html              shell, meta tags, script order
assets/styles.css       design system (light + dark)
assets/iso.js           isometric diagram engine
assets/highlight.js     Java syntax highlighter
assets/app.js           router, lesson player, practice, interview, cheatsheets, progress, search
content/registry.js     site config, track list, JU.mod / JU.lesson registration
content/01-jvm.js …     Java track: one file per module
lld/index.html          LLD track page (same engine, own meta tags)
lld/track.js            LLD track config: home copy, storage key, labels
lld/content/*.js        LLD track: one file per module
sitemap.xml, robots.txt, og.png, favicon.svg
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

New module: add `JU.mod({ id, n, title, blurb })` at the top of a new file in `content/` (or `lld/content/`) and add a `<script>` tag for it in that track's `index.html`.

## Adding a track (for example Spring)

1. Copy `lld/` to `spring/`, empty `spring/content/`, and edit the meta tags in `spring/index.html`.
2. In `spring/track.js` set `track: 'spring'`, a new `store` key (progress is saved per track) and the home page copy.
3. In `content/registry.js`, change the Spring entry in `tracks` from `soon: true` to `path: 'spring/'`.
4. Add the page to `sitemap.xml`.
