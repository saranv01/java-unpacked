/* ==========================================================================
   ISO — a tiny isometric scene engine.
   A lesson declares nodes once (positions on an isometric floor grid) and
   each step says which nodes are visible, which are highlighted, which
   edges are drawn, and what moved or changed. The engine animates between
   steps: nodes glide, pop in/out, recolour and relabel; edges draw in.

   Node spec:  id: [x, y, label, kind, w=2, d=2, h=0.5, z=0]
     kinds: obj stack hot acc ref ok bad warn vio ghost | zone | txt
     label: "Title\nsubtitle"
   Edge spec:  "from>to|label|style"   style: ref hot ok bad dash flow straight
   Step keys:  show add rm (ids, space separated, `prefix*` wildcard)
               hot  ks{id:kind}  lb{id:label}  mv{id:[x,y]}  e (edges)
   ========================================================================== */
(function () {
  const C = Math.cos(Math.PI / 6), S = 0.5, U = 30;
  const NS = 'http://www.w3.org/2000/svg';
  const P = (x, y, z = 0) => [(x - y) * C * U, (x + y) * S * U - z * U];

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const pts = (arr) => arr.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  /* ---------- global defs (patterns, markers, filters) ---------- */
  function ensureDefs() {
    if (document.getElementById('iso-defs')) return;
    const svg = el('svg', { id: 'iso-defs', width: 0, height: 0, 'aria-hidden': 'true' });
    svg.style.position = 'absolute';
    const defs = el('defs', null, svg);
    const stripes = {
      'st-acc': ['#fff3ec', '#e4683a'], 'st-dark': ['#1c1916', '#3a342e'], 'st-light': ['#e6ded1', '#bfb5a6'],
      'st-blue': ['#eef3fe', '#3567d6'], 'st-green': ['#e9f7ef', '#23905f'], 'st-red': ['#fdeeee', '#d04343'],
      'st-amber': ['#fdf6e3', '#c98a12'], 'st-vio': ['#f4effd', '#7a55d0'],
    };
    for (const id in stripes) {
      const p = el('pattern', { id, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-35)' }, defs);
      el('rect', { width: 7, height: 7, fill: stripes[id][0] }, p);
      el('rect', { width: 2.6, height: 7, fill: stripes[id][1] }, p);
    }
    const f = el('filter', { id: 'iso-blur', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 6 }, f);
    ['', 'ref', 'hot', 'ok', 'bad'].forEach((k) => {
      const m = el('marker', { id: 'ah' + (k ? '-' + k : ''), viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0,0 L10,5 L0,10 L2.5,5 z', class: 'ah' + (k ? ' ah-' + k : '') }, m);
    });
    const rg = el('radialGradient', { id: 'iso-fade', cx: '50%', cy: '50%', r: '55%' }, defs);
    el('stop', { offset: '55%', 'stop-color': '#fff', 'stop-opacity': 1 }, rg);
    el('stop', { offset: '100%', 'stop-color': '#fff', 'stop-opacity': 0 }, rg);
    const mk = el('mask', { id: 'iso-mask', maskContentUnits: 'objectBoundingBox' }, defs);
    el('rect', { width: 1, height: 1, fill: 'url(#iso-fade)' }, mk);
    document.body.appendChild(svg);
  }

  /* ---------- parsing ---------- */
  function parseNode(id, a) {
    if (!Array.isArray(a)) a = [a.x, a.y, a.label, a.kind, a.w, a.d, a.h, a.z];
    const kind = a[3] || 'obj';
    const n = {
      id, x: a[0], y: a[1], label: a[2] == null ? '' : String(a[2]), kind,
      w: a[4] != null ? a[4] : (kind === 'txt' ? 1 : 2),
      d: a[5] != null ? a[5] : 2,
      h: a[6] != null ? a[6] : (kind === 'zone' || kind === 'txt' ? 0 : 0.5),
      z: a[7] || 0,
    };
    return n;
  }
  function list(v) {
    if (!v) return [];
    return Array.isArray(v) ? v : String(v).split(/\s+/).filter(Boolean);
  }
  function expand(v, ids) {
    const out = [];
    list(v).forEach((t) => {
      if (t.endsWith('*')) { const p = t.slice(0, -1); ids.forEach((id) => { if (id.startsWith(p)) out.push(id); }); }
      else out.push(t);
    });
    return out;
  }
  function parseEdges(v) {
    if (v == null) return null;
    const arr = Array.isArray(v) ? v : String(v).split(';');
    return arr.map((s) => s.trim()).filter(Boolean).map((s) => {
      const [path, label = '', style = ''] = s.split('|');
      const m = path.split('>');
      return { from: m[0].trim(), to: m[1].trim(), label: label.trim(), style: style.trim(), key: path.trim() };
    });
  }

  /* cumulative step states */
  function states(lesson) {
    const ids = Object.keys(lesson.nodes || {});
    let vis = new Set(ids);
    const kinds = {}, labels = {}, pos = {};
    let edges = [], vars = null, hl = null, code = null;
    return (lesson.steps || []).map((st) => {
      if (st.show != null) vis = new Set(expand(st.show, ids));
      expand(st.add, ids).forEach((i) => vis.add(i));
      expand(st.rm, ids).forEach((i) => vis.delete(i));
      if (st.ks) Object.assign(kinds, st.ks);
      if (st.lb) Object.assign(labels, st.lb);
      if (st.mv) Object.assign(pos, st.mv);
      const pe = parseEdges(st.e);
      if (pe) edges = pe;
      if (st.v !== undefined) vars = st.v;
      code = st.code !== undefined ? st.code : null;
      hl = st.hl !== undefined ? st.hl : null;
      return {
        vis: new Set(vis), kinds: { ...kinds }, labels: { ...labels }, pos: { ...pos },
        hot: new Set(expand(st.hot, ids)), edges: edges.slice(), vars, hl, code,
      };
    });
  }

  /* ---------- scene ---------- */
  function create(host, lesson, opts = {}) {
    ensureDefs();
    const nodes = {};
    for (const id in lesson.nodes || {}) nodes[id] = parseNode(id, lesson.nodes[id]);
    const sts = opts.states || states(lesson);

    // bounds over every position a node takes in any step
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity, gx0 = Infinity, gx1 = -Infinity, gy0 = Infinity, gy1 = -Infinity;
    const grow = (n, x, y) => {
      const corners = [[x, y, n.z], [x + n.w, y, n.z], [x, y + n.d, n.z], [x + n.w, y + n.d, n.z], [x, y, n.z + n.h + 0.6], [x + n.w, y + n.d, n.z + n.h]];
      corners.forEach((c) => { const p = P(c[0], c[1], c[2]); minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
      gx0 = Math.min(gx0, x); gx1 = Math.max(gx1, x + n.w); gy0 = Math.min(gy0, y); gy1 = Math.max(gy1, y + n.d);
    };
    for (const id in nodes) {
      const n = nodes[id];
      if (n.kind === 'txt') { const p = P(n.x, n.y); const len = n.label.length * 8 * n.w; minx = Math.min(minx, p[0] - 10); maxx = Math.max(maxx, p[0] + len * C); miny = Math.min(miny, p[1] - 14); maxy = Math.max(maxy, p[1] + len * S + 10); continue; }
      grow(n, n.x, n.y);
      sts.forEach((s) => { const q = s.pos[id]; if (q) { const z0 = n.z; if (q[2] != null) n.z = q[2]; grow(n, q[0], q[1]); n.z = z0; } });
    }
    if (!isFinite(minx)) { minx = -100; maxx = 100; miny = -100; maxy = 100; gx0 = gy0 = -2; gx1 = gy1 = 2; }
    const pad = opts.pad != null ? opts.pad : 46;
    let vb = lesson.view || [minx - pad, miny - pad - 10, maxx - minx + pad * 2, maxy - miny + pad * 2 + 10];
    // keep a pleasant aspect so tiny scenes are not blown up
    const minW = opts.minW || 560, minH = opts.minH || 360;
    if (vb[2] < minW) { vb[0] -= (minW - vb[2]) / 2; vb[2] = minW; }
    if (vb[3] < minH) { vb[1] -= (minH - vb[3]) / 2; vb[3] = minH; }

    const svg = el('svg', { class: 'iso', viewBox: vb.map((v) => v.toFixed(1)).join(' '), preserveAspectRatio: 'xMidYMid meet', role: 'img' });
    if (lesson.alt) el('title', null, svg).textContent = lesson.alt;
    // floor grid
    const grid = el('g', { class: 'grid', mask: 'url(#iso-mask)' }, svg);
    const G = 10, ax0 = Math.floor(gx0) - G, ax1 = Math.ceil(gx1) + G, ay0 = Math.floor(gy0) - G, ay1 = Math.ceil(gy1) + G;
    for (let i = ax0; i <= ax1; i++) { const a = P(i, ay0), b = P(i, ay1); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, grid); }
    for (let j = ay0; j <= ay1; j++) { const a = P(ax0, j), b = P(ax1, j); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, grid); }
    el('rect', { x: vb[0], y: vb[1], width: vb[2], height: vb[3], fill: 'transparent' }, grid); // mask bbox

    const zoneL = el('g', null, svg), shadowL = el('g', null, svg), edgeUnder = el('g', null, svg), nodeL = el('g', null, svg), floatL = el('g', null, svg), edgeL = el('g', null, svg);
    const order = Object.values(nodes).sort((a, b) => (a.x + a.y + a.z * 0.01) - (b.x + b.y + b.z * 0.01));
    const els = {};

    order.forEach((n) => {
      const layer = n.kind === 'zone' || n.kind === 'txt' ? zoneL : (n.z > 0 ? floatL : nodeL);
      const g = el('g', { class: 'nd off', 'data-id': n.id }, layer);
      const pop = el('g', { class: 'pop' }, g);
      const rec = { n, g, pop, kind: null, label: null, pos: null };
      if (n.kind !== 'zone' && n.kind !== 'txt') {
        const sg = el('g', { class: 'nd off' }, shadowL);
        rec.sg = sg;
        el('polygon', { class: 'shadow', points: pts([P(0.15, 0.25), P(n.w + 0.35, 0.25), P(n.w + 0.35, n.d + 0.45), P(0.15, n.d + 0.45)]) }, sg);
      }
      els[n.id] = rec;
    });

    function drawNode(rec, kind, label) {
      const { n, pop } = rec;
      pop.innerHTML = '';
      const lines = label.split('\n');
      if (n.kind === 'zone') {
        const g = el('g', { class: 'zone z-' + (kind === 'zone' ? 'none' : kind) }, pop);
        el('polygon', { class: 'zf', points: pts([P(0, 0), P(n.w, 0), P(n.w, n.d), P(0, n.d)]) }, g);
        const t = P(0.45, 0.35);
        const tx = el('text', { class: 'zl', transform: `matrix(${C},${S},${-C},${S},${t[0]},${t[1]})`, 'font-size': 12, 'dominant-baseline': 'hanging' }, g);
        tx.textContent = lines[0];
        return;
      }
      if (n.kind === 'txt') {
        const fs = 13 * n.w;
        const tx = el('text', { class: 'flat', transform: `matrix(${C},${S},${-C},${S},0,0)`, 'font-size': fs }, pop);
        tx.textContent = lines[0];
        if (lines[1]) { const t2 = el('text', { class: 'flat', transform: `matrix(${C},${S},${-C},${S},0,0)`, 'font-size': fs * 0.75, y: fs * 1.25, style: 'opacity:.35' }, pop); t2.textContent = lines[1]; }
        return;
      }
      const g = el('g', { class: 'k-' + kind }, pop);
      const { w, d, h } = n;
      el('polygon', { class: 'face left', points: pts([P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)]) }, g);
      el('polygon', { class: 'face right', points: pts([P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)]) }, g);
      el('polygon', { class: 'face top', points: pts([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)]) }, g);
      const e = 0.18;
      el('polygon', { class: 'ring', points: pts([P(-e, -e, h), P(w + e, -e, h), P(w + e, d + e, h), P(-e, d + e, h)]) }, pop);
      // label on the top face, running along the longer axis
      const c = P(w / 2, d / 2, h);
      const alongX = w >= d;
      const L = (alongX ? w : d) * U * 0.86, Sh = (alongX ? d : w) * U;
            const L2 = (alongX ? w : d) * U * 0.98;
      let fs = Math.min(17, Sh * (lines.length > 1 ? 0.36 : 0.46), L / (lines[0].length * 0.6 || 1));
      fs = Math.max(fs, 8);
      const m = alongX ? `matrix(${C},${S},${-C},${S},${c[0]},${c[1]})` : `matrix(${C},${-S},${C},${S},${c[0]},${c[1]})`;
      const tg = el('g', { transform: m }, g);
      if (lines.length === 1) {
        const t = el('text', { class: 'lbl', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': fs.toFixed(1) }, tg);
        t.textContent = lines[0];
      } else {
        const fs2 = Math.max(7.5, Math.min(fs * 0.8, 12.5, L2 / (Math.max(...lines.slice(1).map((s) => s.length), 1) * 0.6)));
        const total = fs + (lines.length - 1) * fs2 * 1.15;
        let y = -total / 2 + fs / 2;
        lines.forEach((s, i) => {
          const t = el('text', { class: i ? 'sub' : 'lbl', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': (i ? fs2 : fs).toFixed(1), y: y.toFixed(1) }, tg);
          t.textContent = s;
          y += i ? fs2 * 1.15 : (fs / 2 + fs2 * 0.65);
        });
      }
    }

    const edgeEls = new Map();
    function info(id, st) {
      const rec = els[id]; if (!rec) return null;
      const n = rec.n, p = st.pos[id] || [n.x, n.y];
      const z = n.kind === 'zone' ? 0 : (p[2] != null ? p[2] : n.z) + n.h;
      return { n, cx: p[0] + n.w / 2, cy: p[1] + n.d / 2, z, hw: n.w / 2, hd: n.d / 2, zone: n.kind === 'zone' || n.kind === 'txt' };
    }
    // point where a screen-space ray from the top-face centre leaves the face
    function exitPoint(a, tx, ty) {
      const c = P(a.cx, a.cy, a.z);
      if (a.zone) return c;
      const X = tx - c[0], Y = ty - c[1];
      const u = X / (C * U), v = Y / (S * U);
      const dx = (u + v) / 2, dy = (v - u) / 2;
      const t = Math.min(a.hw / (Math.abs(dx) || 1e-9), a.hd / (Math.abs(dy) || 1e-9));
      return P(a.cx + dx * Math.min(t + 0.12 / Math.hypot(dx, dy || 1e-9), 1e9), a.cy + dy * Math.min(t + 0.12 / Math.hypot(dx, dy || 1e-9), 1e9), a.z);
    }
    function edgePath(A, B, style, flip) {
      const ca = P(A.cx, A.cy, A.z), cb = P(B.cx, B.cy, B.z);
      const dx = cb[0] - ca[0], dy = cb[1] - ca[1], dist = Math.hypot(dx, dy) || 1;
      let cx, cy;
      if (/straight/.test(style)) { cx = (ca[0] + cb[0]) / 2; cy = (ca[1] + cb[1]) / 2; }
      else {
        let nx = dy / dist, ny = -dx / dist;          // perpendicular
        if (Math.abs(ny) < 0.35) { if (nx < 0) { nx = -nx; ny = -ny; } } // near-vertical: bulge right
        else if (ny > 0) { nx = -nx; ny = -ny; }       // otherwise bulge up
        if (flip) { nx = -nx; ny = -ny; }
        const lift = Math.min(70, 16 + dist * 0.22);
        cx = (ca[0] + cb[0]) / 2 + nx * lift; cy = (ca[1] + cb[1]) / 2 + ny * lift;
      }
      let [x1, y1] = exitPoint(A, cx, cy);
      let [x2, y2] = exitPoint(B, cx, cy);
      // pull the arrow tip back a touch so the head sits on the edge, not inside
      const l2 = Math.hypot(cx - x2, cy - y2) || 1; x2 += (cx - x2) / l2 * 4; y2 += (cy - y2) / l2 * 4;
      const mid = [0.25 * x1 + 0.5 * cx + 0.25 * x2, 0.25 * y1 + 0.5 * cy + 0.25 * y2];
      return { d: `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`, mid };
    }

    let first = true;
    function apply(st) {
      for (const id in els) {
        const rec = els[id], n = rec.n;
        const kind = st.kinds[id] || n.kind, label = st.labels[id] != null ? String(st.labels[id]) : n.label;
        if (kind !== rec.kind || label !== rec.label) { drawNode(rec, kind, label); rec.kind = kind; rec.label = label; }
        const p = st.pos[id] || [n.x, n.y];
        const z = p[2] != null ? p[2] : n.z;
        const key = p[0] + ',' + p[1] + ',' + z;
        if (key !== rec.pos) {
          const s = P(p[0], p[1], z), f = P(p[0], p[1], 0);
          rec.g.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`;
          if (rec.sg) rec.sg.style.transform = `translate(${f[0].toFixed(1)}px, ${f[1].toFixed(1)}px)`;
          rec.pos = key;
        }
        const on = st.vis.has(id);
        rec.g.classList.toggle('off', !on); if (rec.sg) rec.sg.classList.toggle('off', !on);
        rec.g.classList.toggle('hot', st.hot.has(id));
      }
      const seen = new Set();
      st.edges.forEach((e) => {
        if (!st.vis.has(e.from) || !st.vis.has(e.to)) return;
        const a = info(e.from, st), b = info(e.to, st); if (!a || !b) return;
        const k = e.key + '|' + e.style;
        seen.add(k);
        const flip = e.from > e.to && st.edges.some((o) => o.from === e.to && o.to === e.from);
        const { d, mid } = edgePath(a, b, e.style, flip);
        let rec = edgeEls.get(k);
        const mstyle = (e.style.match(/\b(ref|hot|ok|bad)\b/) || [])[1];
        if (!rec) {
          const g = el('g', { class: 'edge new ' + e.style.split(/\s+/).filter(Boolean).map((s) => 'e-' + s).join(' ') }, /under/.test(e.style) ? edgeUnder : edgeL);
          const path = el('path', { class: 'ln', d, 'marker-end': `url(#ah${mstyle ? '-' + mstyle : ''})` }, g);
          if (/both/.test(e.style)) path.setAttribute('marker-start', `url(#ah${mstyle ? '-' + mstyle : ''})`);
          path.style.d = `path("${d}")`;
          rec = { g, path, lbl: null, label: null };
          edgeEls.set(k, rec);
          setTimeout(() => g.classList.remove('new'), 900);
        } else {
          rec.path.setAttribute('d', d);
          rec.path.style.d = `path("${d}")`;
        }
        if (e.label !== rec.label) {
          if (rec.lbl) rec.lbl.remove();
          rec.lbl = null;
          if (e.label) {
            const lg = el('g', { class: 'elbl' }, rec.g);
            const t = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, lg);
            t.textContent = e.label;
            const w = e.label.length * 6.9 + 14;
            const r = el('rect', { x: -w / 2, y: -10, width: w, height: 20, rx: 10 }, lg);
            lg.insertBefore(r, t);
            rec.lbl = lg;
          }
          rec.label = e.label;
        }
        if (rec.lbl) rec.lbl.style.transform = `translate(${mid[0].toFixed(1)}px, ${mid[1].toFixed(1)}px)`;
      });
      for (const [k, rec] of edgeEls) if (!seen.has(k)) { rec.g.remove(); edgeEls.delete(k); }
      if (first) { svg.getBoundingClientRect(); first = false; }
    }

    host.appendChild(svg);
    return { svg, apply, states: sts, destroy() { svg.remove(); } };
  }

  window.ISO = { create, states, parseNode };
})();
