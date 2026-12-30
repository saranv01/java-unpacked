/* LLD track: page-level config. Loaded after content/registry.js, before the lesson files. */
Object.assign(JU.config, {
  track: 'lld',
  root: '../',
  store: 'ju-lld-progress-v1',
  showcase: 'parking-lot',
  footNote: 'Low-level design in Java 17',
  lang: 'Java 17 · LLD',
  searchShort: 'Search patterns, problems…',
  searchHint: 'Search: SOLID, observer, parking lot, LRU…',
  practiceLead: 'Pick the principle, name the pattern, spot the design smell.',
  interviewRange: 'from "what does the open/closed principle buy you?" to "how do you stop two users booking the same seat?"',
  home: {
    eyebrow: 'Low-level design · Java 17',
    h1: 'Low-level design,<br><em>step by step.</em>',
    lead: 'Watch good object-oriented designs come together. Step through animated class diagrams for SOLID, the design patterns interviewers expect, and the classic machine-coding rounds: parking lot, elevator, LRU cache, BookMyShow and more. Every lesson ends with working Java 17 code and the follow-up questions you will get.',
    video: false,
    courseLead: 'Principles first, then patterns, then full problems. Each problem lesson follows the same interview flow.',
    f1: 'Classes appear, relationships draw in, responsibilities move to where they belong. You see a design improve one decision at a time instead of reading a finished UML dump.',
    f2: 'Requirements, entities, APIs, patterns, then the follow-ups: concurrency, extensibility and trade-offs. The same structure a strong candidate uses in a 45-minute round.',
    f3: 'principle, pattern and design-smell questions',
  },
});
