/* ==========================================================================
   Java Unpacked — application shell
   Hash routes:
     #/                     home
     #/learn/:lesson/:step  lesson player
     #/practice[/:mod]      quiz bank
     #/interview[/:mod]     interview question bank
     #/cheatsheets[/:mod]   cheatsheets
     #/progress             progress
   ========================================================================== */
(function () {
  const JU = window.JU;
  const CFG = JU.config;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const app = document.getElementById('app');

  // flat lesson order follows module order
  const LESSONS = JU.modules.flatMap((m) => m.lessons);
  const byId = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
  const modOf = (l) => JU.modules.find((m) => m.id === l.mod);
  LESSONS.forEach((l, i) => { l._i = i; });

  /* ---------------------------------------------------------- storage */
  const KEY = CFG.store || 'ju-progress-v1';
  const ROOT = CFG.root || '';
  const TRACK = CFG.track || 'java';
  const HOME = CFG.home || {};
  let P = { done: {}, last: null, quiz: {}, known: {} };
  try { const raw = localStorage.getItem(KEY); if (raw) P = Object.assign(P, JSON.parse(raw)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };

  /* ---------------------------------------------------------- icons */
  const I = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 1 2 17.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5a2.5 2.5 0 0 0 2.5-2.5z"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1v.5M12 16.5h.01"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/></svg>',
    cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>',
  };
  const logo = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="10" fill="var(--ink)"/>
    <path d="M20 9 31 15 20 21 9 15z" fill="var(--accent)"/><path d="M9 15v8l11 6v-8z" fill="var(--bg)" opacity=".92"/><path d="M31 15v8l-11 6v-8z" fill="var(--bg)" opacity=".6"/>
    <path d="M17 5.5c1.2 1-.6 2 .6 3M22 5c1.2 1-.6 2 .6 3" stroke="var(--accent)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;

  /* ---------------------------------------------------------- text */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function inline(s) {
    const codes = [];
    s = esc(s).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + codes[i] + '</code>');
  }
  function md(s) {
    if (!s) return '';
    return String(s).trim().split(/\n\s*\n/).map((b) => {
      let out = '', para = [], items = [];
      const flushP = () => { if (para.length) out += '<p>' + inline(para.join(' ')) + '</p>'; para = []; };
      const flushL = () => { if (items.length) out += '<ul>' + items.map((t) => '<li>' + inline(t) + '</li>').join('') + '</ul>'; items = []; };
      b.split('\n').forEach((l) => {
        if (/^\s*- /.test(l)) { flushP(); items.push(l.replace(/^\s*- /, '')); }
        else { flushL(); para.push(l); }
      });
      flushP(); flushL();
      return out;
    }).join('');
  }
  const codeBlock = (src) => '<pre class="code" style="padding:10px 12px;border-radius:10px;margin:0 0 10px;max-height:none">' + HL.highlight(src.replace(/^\n/, '').replace(/\s+$/, '')).join('\n') + '</pre>';

  /* ---------------------------------------------------------- header */
  function header(active, curId) {
    const nav = [
      ['learn', '#/learn', I.book, 'Learn'],
      ['practice', '#/practice', I.code, 'Practice'],
      ['interview', '#/interview', I.chat, 'Interview'],
      ['cheatsheets', '#/cheatsheets', I.doc, 'Cheatsheets'],
      ['progress', '#/progress', I.chart, 'Progress'],
    ];
    const dark = document.documentElement.dataset.theme === 'dark';
    return `<header class="top">
      <button class="icon-btn menu-btn" data-act="drawer" aria-label="Course contents">${I.menu}</button>
      <a class="brand" href="#/" aria-label="${esc(CFG.name)} home">${logo}<span>Java <mark>Unpacked</mark></span></a>
      ${trackNav()}
      <nav class="nav" aria-label="Sections">${nav.map(([k, h, ic, t]) => `<a href="${h}" class="${active === k ? 'on' : ''}" title="${t}">${ic}<span>${t}</span></a>`).join('')}</nav>
      <div class="grow"></div>
      <button class="search-btn" data-act="search" aria-label="Search lessons">${I.search}<span>${esc(CFG.searchShort || 'Search topics, APIs…')}</span><kbd>Ctrl K</kbd></button>
      <button class="icon-btn" data-act="theme" aria-label="Switch to the ${dark ? 'light' : 'dark'} theme">${dark ? I.sun : I.moon}</button>
    </header>` + sidebar(curId);
  }

  // Track switcher: each track (Java, LLD, Spring…) is its own page with its own course.
  function trackHref(t) {
    const path = ROOT + (t.path || '');
    if (location.protocol === 'file:') return path + 'index.html';
    return path || './';
  }
  function trackNav() {
    const tracks = JU.tracks || [];
    if (tracks.length < 2) return '';
    return `<nav class="tracks" aria-label="Tracks">${tracks.map((t) => t.soon
      ? `<span class="soon" title="${esc(t.title)}: coming soon">${esc(t.label)}<small>soon</small></span>`
      : `<a href="${esc(trackHref(t))}" class="${t.id === TRACK ? 'on' : ''}" title="${esc(t.title)}" ${t.id === TRACK ? 'aria-current="page"' : ''}>${esc(t.label)}</a>`).join('')}</nav>`;
  }
  function tracksSection() {
    const others = (JU.tracks || []).filter((t) => t.id !== TRACK);
    if (!others.length) return '';
    return `<div class="sec-title"><div><h2>More tracks</h2><p>Same step-through diagrams, different interview rounds.</p></div></div>
      <section class="trackgrid">${others.map((t) => t.soon
        ? `<div class="card trackcard soon"><span class="tag">Coming soon</span><h3>${esc(t.title)}</h3><p>${esc(t.blurb || '')}</p></div>`
        : `<a class="card trackcard" href="${esc(trackHref(t))}"><span class="tag">Open track ${I.right}</span><h3>${esc(t.title)}</h3><p>${esc(t.blurb || '')}</p></a>`).join('')}</section>`;
  }
  // keep the drawer and sticky panels below the header, whatever its height
  function setTopH() {
    const top = document.querySelector('.top');
    if (top) document.documentElement.style.setProperty('--top-h', top.offsetHeight + 'px');
  }
  window.addEventListener('resize', setTopH);

  function sidebar(currentId) {
    const cur = currentId && byId[currentId];
    return `<aside class="side" aria-label="Course contents">
      <h4><span>Course</span><span class="mprog">${Object.keys(P.done).filter((k) => byId[k]).length}/${LESSONS.length}</span></h4>
      ${JU.modules.map((m) => {
        const done = m.lessons.filter((l) => P.done[l.id]).length;
        const open = cur ? cur.mod === m.id : false;
        return `<div class="mod ${open ? 'open' : ''}">
          <button class="mod-head" data-act="mod">${'<span class="num">' + m.n + '</span>'}<span>${esc(m.title)}</span><span class="mprog" style="margin-left:auto">${done}/${m.lessons.length}</span><span class="chev" style="margin-left:6px">${I.chevR}</span></button>
          <ul>${m.lessons.map((l) => `<li><a href="#/learn/${l.id}" class="${cur && cur.id === l.id ? 'on' : ''}"><span class="dot ${P.done[l.id] ? 'done' : ''}"></span>${esc(l.title)}</a></li>`).join('')}</ul>
        </div>`;
      }).join('')}
    </aside><div class="drawer-bg" data-act="drawer"></div>`;
  }

  function footer() {
    return `<footer class="foot"><span>${esc(CFG.name)} · ${esc(CFG.footNote || 'Java 17')} · Built for developers who want to know <em>why</em>.</span>${CFG.author ? `<span>Made by <a href="${esc(CFG.authorUrl || '#')}">${esc(CFG.author)}</a></span>` : ''}</footer>`;
  }

  /* ---------------------------------------------------------- router */
  let ctrl = null; // active lesson controller
  let heroTimer = null;
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/').filter(Boolean);
    return { view: parts[0] || 'home', a: parts[1], b: parts[2] };
  }
  function render() {
    const r = route();
    clearInterval(heroTimer);
    if (r.view === 'learn') {
      const id = r.a && byId[r.a] ? r.a : (P.last && byId[P.last.id] ? P.last.id : LESSONS[0].id);
      const step = Math.max(0, (parseInt(r.b, 10) || 1) - 1);
      if (ctrl && ctrl.lesson.id === id) { ctrl.go(step, true); return; }
      return renderLesson(byId[id], step);
    }
    ctrl && ctrl.destroy(); ctrl = null;
    const views = { home: renderHome, practice: renderPractice, interview: renderInterview, cheatsheets: renderCheats, progress: renderProgress };
    (views[r.view] || renderHome)(r);
    setTopH();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);

  /* ---------------------------------------------------------- home */
  function stats() {
    const steps = LESSONS.reduce((a, l) => a + (l.steps || []).length, 0);
    const iq = LESSONS.reduce((a, l) => a + (l.iq || []).length, 0);
    const qz = LESSONS.reduce((a, l) => a + (l.quiz || []).length, 0);
    return { mods: JU.modules.length, lessons: LESSONS.length, steps, iq, qz };
  }
  function renderHome() {
    const s = stats();
    const cont = P.last && byId[P.last.id] ? byId[P.last.id] : null;
    const show = byId[CFG.showcase] || LESSONS[0];
    app.innerHTML = header('') + `<div class="page">
      <section class="hero">
        <div>
          <span class="eyebrow"><i></i>${esc(HOME.eyebrow || 'Java 17')} · ${s.lessons} interactive lessons</span>
          <h1>${HOME.h1 || 'Java,<br><em>unpacked.</em>'}</h1>
          <p class="lead">${HOME.lead || 'See how Java really works. Step through animated diagrams of the JVM, the heap, HashMap buckets, the Java Memory Model and the garbage collector — one small idea at a time. Built for intermediate to advanced developers and for the interview room.'}</p>
          <div class="btns">
            <a class="btn primary" href="#/learn/${cont ? cont.id + '/' + ((P.last.step || 0) + 1) : LESSONS[0].id}">${cont ? 'Continue: ' + esc(cont.title) : 'Start learning'} ${I.right}</a>
            ${HOME.video === false ? `<a class="btn" href="#/interview">${I.chat} Interview questions</a>` : `<button class="btn" data-act="tour">${I.play} Watch the demo</button>`}
          </div>
        </div>
        <div class="hero-art card" id="hero-art"><div class="cap"><span><b id="hero-t"></b></span><span class="pips" id="hero-pips"></span></div></div>
      </section>
      <section class="stats">
        <div class="stat"><b>${s.mods}</b><span>modules</span></div>
        <div class="stat"><b>${s.lessons}</b><span>lessons</span></div>
        <div class="stat"><b>${s.steps}</b><span>animated steps</span></div>
        <div class="stat"><b>${s.iq}</b><span>interview questions</span></div>
        <div class="stat"><b>${s.qz}</b><span>practice questions</span></div>
      </section>
      ${HOME.video === false ? '' : `<section class="tour">
        <div class="sec-title"><div><h2>See it in action</h2><p>A 30-second demo of a lesson, the interview questions and practice.</p></div></div>
        <div class="tour-frame card"><video id="tour-video" controls playsinline preload="none" poster="${ROOT}media/tour-poster.jpg"><source src="${ROOT}media/java-unpacked-tour.mp4" type="video/mp4"></video></div>
      </section>`}
      <div class="sec-title"><div><h2>The course</h2><p>${esc(HOME.courseLead || 'Work top to bottom, or jump straight to what your next interview will ask.')}</p></div></div>
      <section class="modgrid">${JU.modules.map((m) => {
        const done = m.lessons.filter((l) => P.done[l.id]).length;
        return `<a class="card modcard" href="#/learn/${m.lessons[0] ? m.lessons[0].id : ''}">
          <div class="h"><span class="num">${m.n}</span><h3>${esc(m.title)}</h3></div>
          <p>${esc(m.blurb)}</p>
          <ul>${m.lessons.map((l) => `<li class="${P.done[l.id] ? 'done' : ''}">${esc(l.title)}</li>`).join('')}</ul>
          <div class="bar" title="${done}/${m.lessons.length} complete"><i style="width:${m.lessons.length ? (done / m.lessons.length) * 100 : 0}%"></i></div>
        </a>`;
      }).join('')}</section>
      <section class="features">
        <div class="card feature"><div class="fi">${I.layers}</div><h3>Diagrams that move</h3><p>${HOME.f1 || 'Every lesson is a sequence of small steps. Objects appear on the heap, references re-point, threads race — you watch it happen instead of imagining it.'}</p></div>
        <div class="card feature"><div class="fi">${I.cpu}</div><h3>Interview-grade depth</h3><p>${HOME.f2 || 'Not just what an API does, but why: hash spreading, treeification, happens-before, safe publication, G1 regions. Each lesson ends with the questions interviewers actually ask.'}</p></div>
        <div class="card feature"><div class="fi">${I.trophy}</div><h3>Practice and recall</h3><p>${s.qz} ${esc(HOME.f3 || 'predict-the-output and concept questions')}, ${s.iq} interview answers you can mark as known, and printable cheatsheets for the night before.</p></div>
      </section>
      ${tracksSection()}
      ${footer()}
    </div>`;
    // hero autoplay
    const host = $('#hero-art');
    const sc = ISO.create(host, show, { pad: 30 });
    host.insertBefore(sc.svg, host.firstChild);
    const pips = $('#hero-pips');
    pips.innerHTML = sc.states.map(() => '<i></i>').join('');
    let i = Math.min(3, sc.states.length - 1);
    const tick = () => {
      sc.apply(sc.states[i]);
      $('#hero-t').textContent = show.title + ' · ' + show.steps[i].t;
      $$('i', pips).forEach((p, j) => p.classList.toggle('on', j <= i));
      i = (i + 1) % sc.states.length;
    };
    tick();
    heroTimer = setInterval(() => { if (!document.hidden) tick(); }, 2600);
  }

  /* ---------------------------------------------------------- lesson */
  const KIND = { tip: 'Tip', concept: 'Concept', code: 'Code', pitfall: 'Pitfall', interview: 'Interview', deep: 'Deep dive', java17: 'Modern Java' };
  const NOTE = { notice: ['Notice', I.bulb], tip: ['Tip', I.check], pitfall: ['Pitfall', I.warn], interview: ['Interviewers ask', I.chat] };

  function renderLesson(lesson, startStep) {
    ctrl && ctrl.destroy();
    const m = modOf(lesson);
    const steps = lesson.steps;
    const mi = m.lessons.indexOf(lesson);
    const hasVars = steps.some((s) => s.v);
    const hasCode = !!lesson.code || steps.some((s) => s.code);
    app.innerHTML = header('learn', lesson.id) + `<div class="shell" id="shell">
      <main><div class="lesson">
        <section class="card stage" aria-label="Lesson">
          <div class="stage-head">
            <div><h1>${esc(lesson.title)}</h1>${lesson.sub ? `<div class="sub">${esc(lesson.sub)}</div>` : ''}</div>
            <div class="where"><div class="m"><b>${m.n}</b>${esc(m.title)}</div><div class="l">Lesson ${mi + 1} of ${m.lessons.length}</div></div>
          </div>
          <div class="diagram" id="diagram" role="region" aria-label="Diagram">
            <div class="dg-tools"><button data-act="auto" title="Autoplay" aria-label="Autoplay">${I.play}</button><button data-act="replay" title="Restart" aria-label="Restart lesson">${I.replay}</button></div>
            <div class="dg-cap"><span id="dg-step"></span><span>← → to step</span></div>
          </div>
          <div class="track">
            <div class="track-head"><b>In this lesson</b><span id="track-count"></span></div>
            <div class="track-row">
              <button class="icon-btn" data-act="tprev" aria-label="Show earlier steps">${I.chevL}</button>
              <div class="steps" id="steps">${steps.map((s, i) => `<button data-step="${i}"><span class="n">${i + 1}</span><span class="t">${esc(s.t)}</span></button>`).join('')}</div>
              <button class="icon-btn" data-act="tnext" aria-label="Show later steps">${I.chevR}</button>
            </div>
          </div>
        </section>
        <div class="rail">
          <section class="card stepcard" id="stepcard" aria-live="polite"></section>
          <section class="card codecard">
            <div class="tabs" role="tablist">
              ${hasCode ? `<button data-tab="code" class="on">${I.code} Code</button>` : ''}
              <button data-tab="iq" class="${hasCode ? '' : 'on'}">${I.chat} Interview <span class="badge">${(lesson.iq || []).length}</span></button>
              <button data-tab="quiz">${I.trophy} Quiz <span class="badge">${(lesson.quiz || []).length}</span></button>
            </div>
            <div id="tabbody"></div>
          </section>
          ${hasVars ? `<section class="card state" id="state"><h2>${esc(lesson.vt || 'State')}</h2><dl id="vars"></dl></section>` : ''}
        </div>
      </div></main></div>`;

    const dg = $('#diagram');
    const scene = ISO.create(dg, lesson);
    dg.insertBefore(scene.svg, dg.firstChild);
    const sts = scene.states;
    let cur = -1, tab = hasCode ? 'code' : 'iq', auto = null, finished = false, prevVars = null;

    function codeFor(i) { return sts[i].code || lesson.code || ''; }
    function renderTab() {
      $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
      const body = $('#tabbody');
      if (tab === 'code') {
        const src = codeFor(Math.max(cur, 0)).replace(/^\n/, '').replace(/\s+$/, '');
        const hl = HL.lines(sts[Math.max(cur, 0)].hl, src);
        body.innerHTML = `<pre class="code ${hl.size ? 'has-hl' : ''}" id="codepre">${HL.highlight(src).map((ln, i) => `<span class="ln ${hl.has(i + 1) ? 'hl' : ''}">${ln || ' '}</span>`).join('')}</pre>
          <div class="code-foot"><span>${esc(CFG.lang || 'Java 17')}</span><button data-act="copy">Copy</button></div>`;
        const first = $('.ln.hl', body);
        if (first) { const pre = $('#codepre'); pre.scrollTop = Math.max(0, first.offsetTop - pre.clientHeight / 3); }
      } else if (tab === 'iq') {
        body.innerHTML = `<div class="tabpane">${iqList(lesson.iq || [], lesson)}</div>`;
      } else {
        body.innerHTML = `<div class="tabpane">${(lesson.quiz || []).map((q, i) => quizItem(q, lesson.id + ':' + i)).join('') || '<p>No quiz for this lesson yet.</p>'}</div>`;
      }
    }
    function updateCode() {
      if (tab !== 'code') return;
      const pre = $('#codepre');
      const i = Math.max(cur, 0);
      if (!pre || (sts[i].code || lesson.code) !== pre.dataset.src) { renderTab(); const p = $('#codepre'); if (p) p.dataset.src = sts[i].code || lesson.code; return; }
      const hl = HL.lines(sts[i].hl, codeFor(i).replace(/^\n/, '').replace(/\s+$/, ''));
      pre.classList.toggle('has-hl', hl.size > 0);
      $$('.ln', pre).forEach((ln, j) => ln.classList.toggle('hl', hl.has(j + 1)));
      const first = $('.ln.hl', pre);
      if (first) pre.scrollTo({ top: Math.max(0, first.offsetTop - pre.clientHeight / 3), behavior: 'smooth' });
    }

    function renderStepCard() {
      const s = steps[cur];
      const nt = s.nt || 'notice';
      const nextT = cur < steps.length - 1 ? steps[cur + 1].t : null;
      $('#stepcard').innerHTML = `
        <div class="meta"><span class="count">Step ${cur + 1} / ${steps.length}</span><span class="chip c-${s.k || 'concept'}">${KIND[s.k || 'concept'] || s.k}</span></div>
        <h2>${inline(s.t)}</h2>
        <div class="prose">${md(s.p)}</div>
        ${s.n ? `<aside class="notice ${nt}"><span class="ico">${NOTE[nt][1]}</span><div><h3>${NOTE[nt][0]}</h3><p>${inline(s.n)}</p></div></aside>` : ''}
        <div class="btns">
          <button class="btn" data-act="prev" ${cur === 0 ? 'disabled' : ''}>${I.left} Back</button>
          ${nextT ? `<button class="btn primary" data-act="next"><span>Next: ${esc(nextT)}</span>${I.right}</button>`
                  : `<button class="btn primary" data-act="finish" style="background:var(--green);border-color:var(--green);box-shadow:none"><span>Finish lesson</span>${I.check}</button>`}
        </div>`;
    }
    function renderDone() {
      const next = LESSONS[lesson._i + 1];
      $('#stepcard').innerHTML = `<div class="done-card">
        <div class="big">☕</div><h2>Lesson complete</h2><p>${esc(lesson.title)} is marked as done.</p>
        ${lesson.tl ? `<ul class="takeaways">${lesson.tl.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>` : ''}
        <div class="btns">
          <button class="btn" data-act="replay">${I.replay} Replay</button>
          <button class="btn" data-act="tabquiz">${I.trophy} Quiz</button>
          ${next ? `<a class="btn primary" style="flex:none;gap:14px" href="#/learn/${next.id}"><span>Next: ${esc(next.title)}</span>${I.right}</a>` : `<a class="btn primary" style="flex:none" href="#/progress">See progress ${I.right}</a>`}
        </div></div>`;
    }
    function renderVars() {
      const box = $('#vars'); if (!box) return;
      const v = sts[cur].vars || {};
      box.innerHTML = Object.keys(v).map((k) => {
        const changed = prevVars && prevVars[k] !== v[k];
        return `<div class="row"><dt>${esc(k)}</dt><dd class="${changed ? 'chg' : ''}">${esc(v[k])}</dd></div>`;
      }).join('') || '<div class="row"><dt style="opacity:.6">—</dt><dd>—</dd></div>';
      prevVars = v;
    }
    function updateTrack() {
      $$('#steps button').forEach((b, i) => { b.classList.toggle('on', i === cur); b.classList.toggle('past', i < cur); b.setAttribute('aria-current', i === cur ? 'step' : 'false'); });
      $('#track-count').textContent = `Step ${cur + 1} of ${steps.length}`;
      $('#dg-step').textContent = steps[cur].t;
      const sb = $('#steps'), on = $$('#steps button')[cur];
      if (on) sb.scrollTo({ left: on.offsetLeft - sb.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth' });
    }
    function go(i, fromHash) {
      i = Math.max(0, Math.min(steps.length - 1, i));
      if (i === cur && !finished) return;
      finished = false;
      cur = i;
      scene.apply(sts[i]);
      renderStepCard(); updateTrack(); updateCode(); renderVars();
      P.last = { id: lesson.id, step: i }; save();
      const want = `#/learn/${lesson.id}/${i + 1}`;
      if (!fromHash && location.hash !== want) history.replaceState(null, '', want);
    }
    function finish() {
      stopAuto();
      P.done[lesson.id] = Date.now(); save();
      finished = true; renderDone();
      const a = $$('.side .mod li a.on .dot')[0]; if (a) a.classList.add('done');
    }
    function stopAuto() { clearInterval(auto); auto = null; const b = $('[data-act="auto"]'); if (b) b.innerHTML = I.play; }
    function toggleAuto() {
      if (auto) return stopAuto();
      $('[data-act="auto"]').innerHTML = I.pause;
      if (cur >= steps.length - 1) go(0);
      auto = setInterval(() => { if (cur >= steps.length - 1) stopAuto(); else go(cur + 1); }, 3400);
    }

    const onClick = (e) => {
      const t = e.target.closest('[data-act],[data-step],[data-tab]');
      if (!t || !app.contains(t)) return;
      if (t.dataset.step != null) { stopAuto(); go(+t.dataset.step); return; }
      if (t.dataset.tab) { tab = t.dataset.tab; renderTab(); const p = $('#codepre'); if (p) p.dataset.src = sts[cur].code || lesson.code; return; }
      const act = t.dataset.act;
      if (act === 'next') { stopAuto(); go(cur + 1); }
      else if (act === 'prev') { stopAuto(); go(cur - 1); }
      else if (act === 'finish') finish();
      else if (act === 'replay') { stopAuto(); go(0); }
      else if (act === 'auto') toggleAuto();
      else if (act === 'tabquiz') { tab = 'quiz'; renderTab(); $('.codecard').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else if (act === 'tprev') $('#steps').scrollBy({ left: -300, behavior: 'smooth' });
      else if (act === 'tnext') $('#steps').scrollBy({ left: 300, behavior: 'smooth' });
      else if (act === 'copy') { try { navigator.clipboard.writeText(codeFor(cur)); t.textContent = 'Copied'; setTimeout(() => (t.textContent = 'Copy'), 1200); } catch (err) {} }
    };
    const onKey = (e) => {
      if (e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey || $('.palette-bg')) return;
      if (e.key === 'ArrowRight') { stopAuto(); if (cur < steps.length - 1) go(cur + 1); else if (!finished) finish(); }
      else if (e.key === 'ArrowLeft') { stopAuto(); go(cur - 1); }
    };
    app.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    renderTab();
    const pre = $('#codepre'); if (pre) pre.dataset.src = lesson.code || '';
    go(Math.min(startStep, steps.length - 1));
    window.scrollTo(0, 0);
    ctrl = {
      lesson, go: (i) => go(i, true),
      destroy() { stopAuto(); app.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); scene.destroy(); },
    };
  }

  /* ---------------------------------------------------------- shared widgets */
  function iqList(items, lesson, showSrc) {
    if (!items.length) return '<p style="color:var(--ink3)">No interview questions yet.</p>';
    return items.map((q, i) => {
      const key = (q._lid || lesson.id) + ':' + (q._i != null ? q._i : i);
      const lvl = q.lvl || 'mid';
      const src = showSrc && q._lid ? `<div style="font-size:12px;color:var(--ink3);margin-bottom:6px">From <a href="#/learn/${q._lid}" style="color:var(--ink2)">${esc(byId[q._lid].title)}</a></div>` : '';
      return `<details class="qa"><summary><span class="q">${inline(q.q)}</span><span class="lvl ${lvl}">${lvl === 'adv' ? 'Advanced' : lvl === 'mid' ? 'Intermediate' : 'Core'}</span><span class="plus">${I.plus}</span></summary>
        <div class="a">${src}${md(q.a)}<button class="know ${P.known[key] ? 'on' : ''}" data-know="${esc(key)}">${I.check.replace('<svg', '<svg width="13" height="13"')} ${P.known[key] ? 'I know this' : 'Mark as known'}</button></div></details>`;
    }).join('');
  }
  function quizItem(q, key, src) {
    const ans = P.quiz[key];
    const answered = ans != null;
    return `<div class="quiz-q" data-qkey="${esc(key)}">${src || ''}
      <h4>${inline(q.q)}</h4>${q.code ? codeBlock(q.code) : ''}
      ${q.o.map((o, i) => {
        let cls = '';
        if (answered) { if (i === q.a) cls = 'right'; else if (ans.pick === i) cls = 'wrong'; }
        return `<button class="opt ${cls}" data-opt="${i}" ${answered ? 'disabled' : ''}><span class="k">${'ABCDEF'[i]}</span><span>${inline(o)}</span></button>`;
      }).join('')}
      ${answered ? `<div class="explain"><strong>${ans.pick === q.a ? 'Correct.' : 'Not quite.'}</strong> ${inline(q.x || '')}</div>` : ''}
    </div>`;
  }
  const QUIZ_INDEX = {};
  LESSONS.forEach((l) => (l.quiz || []).forEach((q, i) => { QUIZ_INDEX[l.id + ':' + i] = q; }));

  // global delegated handlers for quiz options, known toggles, header actions
  document.addEventListener('click', (e) => {
    const opt = e.target.closest('.opt[data-opt]');
    if (opt && !opt.disabled) {
      const box = opt.closest('[data-qkey]'); const key = box.dataset.qkey; const q = QUIZ_INDEX[key];
      if (!q) return;
      const pick = +opt.dataset.opt;
      P.quiz[key] = { pick, ok: pick === q.a, at: Date.now() }; save();
      const src = box.querySelector('.src');
      box.outerHTML = quizItem(q, key, src ? src.outerHTML : '');
      const sb = $('#scorebar'); if (sb) sb.outerHTML = scoreBar(currentQuizSet);
      return;
    }
    const kn = e.target.closest('[data-know]');
    if (kn) {
      const k = kn.dataset.know;
      if (P.known[k]) delete P.known[k]; else P.known[k] = 1;
      save();
      kn.classList.toggle('on', !!P.known[k]);
      kn.innerHTML = I.check.replace('<svg', '<svg width="13" height="13"') + ' ' + (P.known[k] ? 'I know this' : 'Mark as known');
      const c = $('#known-count'); if (c) c.textContent = Object.keys(P.known).length;
      return;
    }
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const act = a.dataset.act;
    if (act === 'theme') {
      const dark = document.documentElement.dataset.theme !== 'dark';
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      try { localStorage.setItem('ju-theme', dark ? 'dark' : 'light'); } catch (err) {}
      a.innerHTML = dark ? I.sun : I.moon;
      a.setAttribute('aria-label', 'Switch to the ' + (dark ? 'light' : 'dark') + ' theme');
    } else if (act === 'search') openSearch();
    else if (act === 'drawer') document.body.classList.toggle('drawer');
    else if (act === 'mod') a.parentElement.classList.toggle('open');
    else if (act === 'reset-quiz') { currentQuizSet.forEach(([k]) => delete P.quiz[k]); save(); render(); }
    else if (act === 'reset-all') { if (confirm('Reset all progress, quiz answers and known questions?')) { P = { done: {}, last: null, quiz: {}, known: {} }; save(); render(); } }
    else if (act === 'expand') { const open = a.dataset.open !== '1'; $$('details.qa').forEach((d) => (d.open = open)); a.dataset.open = open ? '1' : '0'; a.textContent = open ? 'Collapse all' : 'Expand all'; }
    else if (act === 'print') window.print();
    else if (act === 'tour') {
      const v = $('#tour-video');
      if (v) { v.scrollIntoView({ behavior: 'smooth', block: 'center' }); try { v.play(); } catch (err) {} }
    }
  });
  document.addEventListener('click', (e) => { if (e.target.closest('.side a')) document.body.classList.remove('drawer'); });

  /* ---------------------------------------------------------- filters */
  function filters(base, active) {
    return `<div class="filters"><a href="#/${base}"><button class="${!active ? 'on' : ''}">All</button></a>${JU.modules.map((m) => `<a href="#/${base}/${m.id}"><button class="${active === m.id ? 'on' : ''}">${m.n} ${esc(m.title)}</button></a>`).join('')}</div>`;
  }

  /* ---------------------------------------------------------- practice */
  let currentQuizSet = [];
  function scoreBar(set) {
    const ans = set.filter(([k]) => P.quiz[k]);
    const ok = ans.filter(([k]) => P.quiz[k].ok).length;
    return `<div class="card scorebar" id="scorebar"><b>${ok}/${ans.length}</b><span style="color:var(--ink2)">correct of ${ans.length} answered · ${set.length} questions in this set</span><span style="flex:1"></span><button class="btn" data-act="reset-quiz">${I.replay} Reset this set</button></div>`;
  }
  function renderPractice(r) {
    const mods = r.a ? JU.modules.filter((m) => m.id === r.a) : JU.modules;
    currentQuizSet = [];
    mods.forEach((m) => m.lessons.forEach((l) => (l.quiz || []).forEach((q, i) => currentQuizSet.push([l.id + ':' + i, q, l]))));
    app.innerHTML = header('practice') + `<div class="page">
      <h1>Practice</h1><p class="lead">${esc(CFG.practiceLead || 'Predict the output, spot the bug, pick the right collection.')} Answers are saved in this browser, so you can come back and see what you missed.</p>
      ${filters('practice', r.a)}${scoreBar(currentQuizSet)}
      <div class="qgrid">${currentQuizSet.map(([k, q, l]) => quizItem(q, k, `<div class="src">${modOf(l).n} · <a href="#/learn/${l.id}">${esc(l.title)}</a></div>`)).join('')}</div>
      ${footer()}</div>`;
  }

  /* ---------------------------------------------------------- interview */
  function renderInterview(r) {
    const mods = r.a ? JU.modules.filter((m) => m.id === r.a) : JU.modules;
    const total = LESSONS.reduce((a, l) => a + (l.iq || []).length, 0);
    app.innerHTML = header('interview') + `<div class="page">
      <h1>Interview prep</h1><p class="lead">${total} questions with model answers, ${CFG.interviewRange || 'from "what does <code style="font-size:.85em">equals</code> promise?" to "why is double-checked locking broken without <code style="font-size:.85em">volatile</code>?"'}. Say your answer out loud first, then open the card. You have marked <b id="known-count">${Object.keys(P.known).length}</b> as known.</p>
      ${filters('interview', r.a)}
      <div style="margin:-6px 0 16px"><button class="btn" data-act="expand">Expand all</button></div>
      ${mods.map((m) => {
        const items = m.lessons.flatMap((l) => (l.iq || []).map((q, i) => Object.assign({}, q, { _lid: l.id, _i: i })));
        if (!items.length) return '';
        return `<section class="cheat-mod"><h2><span class="num">${m.n}</span>${esc(m.title)}</h2>${iqList(items, null, true)}</section>`;
      }).join('')}
      ${footer()}</div>`;
  }

  /* ---------------------------------------------------------- cheatsheets */
  function renderCheats(r) {
    const mods = r.a ? JU.modules.filter((m) => m.id === r.a) : JU.modules;
    app.innerHTML = header('cheatsheets') + `<div class="page">
      <h1>Cheatsheets</h1><p class="lead">The key takeaways from every lesson on one page. Good for the night before an interview.</p>
      ${filters('cheatsheets', r.a)}
      <div style="margin:-6px 0 16px"><button class="btn" data-act="print">${I.doc} Print / save as PDF</button></div>
      ${mods.map((m) => `<section class="cheat-mod"><h2><span class="num">${m.n}</span>${esc(m.title)}</h2>
        <div class="cheat-grid">${m.lessons.map((l) => `<div class="card cheat"><h3>${esc(l.title)}<a href="#/learn/${l.id}">Open →</a></h3>
          <ul>${(l.tl || []).map((t) => `<li>${inline(t)}</li>`).join('')}</ul>${l.cs ? `<pre class="code" style="padding:10px 12px;max-height:none;border-radius:10px;margin-top:10px">${HL.highlight(l.cs.replace(/^\n/, '').replace(/\s+$/, '')).join('\n')}</pre>` : ''}</div>`).join('')}</div></section>`).join('')}
      ${footer()}</div>`;
  }

  /* ---------------------------------------------------------- progress */
  function renderProgress() {
    const done = LESSONS.filter((l) => P.done[l.id]).length;
    const pct = LESSONS.length ? done / LESSONS.length : 0;
    const qa = Object.values(P.quiz); const ok = qa.filter((q) => q.ok).length;
    const R = 50, Cc = 2 * Math.PI * R;
    const cont = P.last && byId[P.last.id] ? byId[P.last.id] : LESSONS[0];
    app.innerHTML = header('progress') + `<div class="page">
      <h1>Your progress</h1><p class="lead">Saved in this browser only. Nothing is sent anywhere.</p>
      <div class="card prog-hero">
        <svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--line)" stroke-width="12"/>
          <circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Cc}" stroke-dashoffset="${Cc * (1 - pct)}" transform="rotate(-90 60 60)"/>
          <text x="60" y="66" text-anchor="middle" font-size="22" font-weight="800" fill="var(--ink)" font-family="var(--font)">${Math.round(pct * 100)}%</text></svg>
        <div class="nums"><div><b>${done}/${LESSONS.length}</b><span>lessons done</span></div><div><b>${ok}/${qa.length}</b><span>quiz answers correct</span></div><div><b>${Object.keys(P.known).length}</b><span>interview Qs known</span></div></div>
        <div style="flex:1"></div>
        <div class="btns" style="margin:0"><a class="btn primary" style="flex:none;gap:14px" href="#/learn/${cont.id}">Continue ${I.right}</a><button class="btn" data-act="reset-all">Reset</button></div>
      </div>
      <div class="progress-grid">${JU.modules.map((m) => {
        const d = m.lessons.filter((l) => P.done[l.id]).length;
        return `<a class="card modcard" href="#/learn/${m.lessons[0].id}"><div class="h"><span class="num">${m.n}</span><h3>${esc(m.title)}</h3></div><p>${d} of ${m.lessons.length} lessons</p><div class="bar"><i style="width:${(d / m.lessons.length) * 100}%"></i></div></a>`;
      }).join('')}</div>
      ${footer()}</div>`;
  }

  /* ---------------------------------------------------------- search */
  const INDEX = LESSONS.map((l) => ({
    l, hay: [l.title, l.sub, modOf(l).title, ...(l.steps || []).map((s) => s.t), ...(l.tl || []), l.tags || ''].join(' ').toLowerCase(),
  }));
  function openSearch() {
    if ($('.palette-bg')) return;
    const bg = document.createElement('div');
    bg.className = 'palette-bg';
    bg.innerHTML = `<div class="palette" role="dialog" aria-label="Search"><input placeholder="${esc(CFG.searchHint || 'Search lessons: HashMap, volatile, records, G1…')}" aria-label="Search"><ul></ul></div>`;
    document.body.appendChild(bg);
    const inp = $('input', bg), ul = $('ul', bg);
    let sel = 0, results = [];
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const toks = q.split(/\s+/).filter(Boolean);
      results = INDEX.filter((x) => toks.every((t) => x.hay.includes(t)))
        .map((x) => ({ x, s: toks.reduce((a, t) => a + (x.l.title.toLowerCase().includes(t) ? 3 : 0), 0) }))
        .sort((a, b) => b.s - a.s).slice(0, 12).map((r) => r.x.l);
      sel = Math.min(sel, Math.max(0, results.length - 1));
      ul.innerHTML = results.length ? results.map((l, i) => `<li><a href="#/learn/${l.id}" class="${i === sel ? 'sel' : ''}"><span class="num">${modOf(l).n}</span><span>${esc(l.title)}</span><small>${esc(modOf(l).title)}</small></a></li>`).join('') : '<div class="empty">No lessons match.</div>';
    };
    const close = () => bg.remove();
    inp.addEventListener('input', () => { sel = 0; draw(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, results.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && results[sel]) { location.hash = '#/learn/' + results[sel].id; close(); }
      else if (e.key === 'Escape') close();
    });
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('a')) close(); });
    draw(); inp.focus();
  }
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !e.target.closest('input,textarea'))) { e.preventDefault(); openSearch(); }
  });

  render();
})();
