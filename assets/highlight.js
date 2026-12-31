/* Minimal, dependency-free Java syntax highlighter. Returns an array of HTML lines.
   A track can add keywords for another language with JU.config.keywords (space separated). */
(function () {
  const KW = new Set(('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits non-sealed yield true false null module requires exports opens uses provides with to transitive').split(' '));
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const RE = /("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+')|(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(@[A-Za-z_]\w*)|(\b\d[\d_]*(?:\.\d+)?[lLfFdD]?\b|\b0x[0-9a-fA-F_]+\b)|(\bnon-sealed\b|[A-Za-z_$][\w$]*)/g;

  let extraSrc = null, extra = null;
  function isKw(t) {
    const ks = window.JU && window.JU.config && window.JU.config.keywords;
    if (ks !== extraSrc) { extraSrc = ks; extra = ks ? new Set(ks.split(/\s+/)) : null; }
    return KW.has(t) || (extra ? extra.has(t) : false);
  }
  function highlight(src) {
    let out = '', last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(src))) {
      out += esc(src.slice(last, m.index));
      const t = m[0];
      let cls = null;
      if (m[1]) cls = 'st';
      else if (m[2]) cls = 'cm';
      else if (m[3]) cls = 'an';
      else if (m[4]) cls = 'nu';
      else if (m[5]) {
        if (isKw(t)) cls = 'kw';
        else if (/^[A-Z]/.test(t)) cls = 'ty';
        else if (src[RE.lastIndex] === '(') cls = 'fn';
      }
      out += cls ? wrapMulti(esc(t), cls) : esc(t);
      last = RE.lastIndex;
    }
    out += esc(src.slice(last));
    return out.split('\n');
  }
  // keep spans balanced across line breaks (text blocks, block comments)
  function wrapMulti(s, cls) {
    return s.split('\n').map((p) => `<span class="${cls}">${p}</span>`).join('\n');
  }
  function parseLines(spec) {
    const set = new Set();
    if (spec == null) return set;
    String(spec).split(',').forEach((part) => {
      const [a, b] = part.split('-').map((x) => parseInt(x, 10));
      if (isNaN(a)) return;
      for (let i = a; i <= (isNaN(b) ? a : b); i++) set.add(i);
    });
    return set;
  }
  // spec: "3-5,8" (line numbers) or ['substring', 'from..to'] (matched against code lines)
  function lines(spec, src) {
    if (spec == null) return new Set();
    if (!Array.isArray(spec)) return parseLines(spec);
    const ls = src.split('\n'), set = new Set();
    spec.forEach((t) => {
      if (typeof t === 'number') { set.add(t); return; }
      const rng = t.split('..');
      if (rng.length === 2) {
        const a = ls.findIndex((l) => l.includes(rng[0]));
        if (a < 0) return;
        let b = ls.findIndex((l, i) => i >= a && l.includes(rng[1]));
        if (b < 0) b = a;
        for (let i = a; i <= b; i++) set.add(i + 1);
      } else ls.forEach((l, i) => { if (l.includes(t)) set.add(i + 1); });
    });
    return set;
  }
  window.HL = { highlight, parseLines, lines };
})();
