/* Content registry. Each content file calls JU.mod(...) then JU.lesson(...).
   Lesson shape:
   {
     id, mod, title, sub,                 // identity
     alt,                                 // accessible description of the diagram
     nodes: { id: [x,y,label,kind,w,d,h,z] },
     code: `java source`,                 // default code shown (steps can override with code)
     vt: 'State',                         // title of the state panel
     steps: [{ t, k, p, n, nt, hl, show, add, rm, hot, ks, lb, mv, e, v, code }],
     tl: ['takeaway', ...],               // feeds the cheatsheet
     cs: `short cheatsheet snippet`,
     iq: [{ q, a, lvl: 'mid'|'adv' }],    // interview questions
     quiz: [{ q, code, o: [...], a: index, x: 'explanation' }]
   }
*/
window.JU = {
  config: {
    name: 'Java Unpacked',
    tagline: 'How Java really works, step by step',
    // Footer credit: uncomment and fill in to show "Made by ..." on every page.
    // author: 'Saran',
    // authorUrl: 'https://github.com/saranv01',
    showcase: 'hashmap',
  },
  // Tracks: each one is its own page (its own folder and content files) linked from the header.
  // To add one: make a folder like lld/, copy lld/index.html, and add an entry here.
  tracks: [
    { id: 'java', label: 'Java', path: '', title: 'Java internals', blurb: 'The JVM, memory, collections, streams and concurrency, step by step.' },
    { id: 'lld', label: 'LLD', path: 'lld/', title: 'Low-level design', blurb: 'SOLID, UML, design patterns and classic machine-coding problems like parking lot, elevator and BookMyShow.' },
    { id: 'spring', label: 'Spring', path: 'spring/', title: 'Spring for development', blurb: 'Beans, dependency injection, Spring Boot auto-configuration, transactions and REST, the way they actually work.' },
    { id: 'csharp', label: 'C#', path: 'csharp/', title: 'C# and .NET foundations', blurb: 'C# basics for Java developers, plus Windows tasks from C#: running commands, certutil, environment variables and the registry.' },
  ],
  // Screen-friendly placement: column c moves right, row r moves down.
  // One column = 52px, one row = 30px. A 3x2 box is ~2.5 cols wide, ~2.5 rows tall.
  at(c, r) { return [+(c + r).toFixed(3), +(r - c).toFixed(3)]; },
  N(c, r, ...rest) { return [...window.JU.at(c, r), ...rest]; },
  modules: [],
  lessons: [],
  mod(m) { m.lessons = []; this.modules.push(m); },
  lesson(l) {
    const m = this.modules.find((x) => x.id === l.mod);
    if (!m) throw new Error('Unknown module ' + l.mod + ' for lesson ' + l.id);
    m.lessons.push(l);
    this.lessons.push(l);
  },
};
