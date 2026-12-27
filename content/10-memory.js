(function () {
  const N = JU.N, at = JU.at;
  JU.mod({ id: 'memory', n: '10', title: 'Memory & Garbage Collection', blurb: 'Reachability, generations, G1 and ZGC, reference types, and finding memory leaks.' });

  /* ------------------------------------------------------------ GC roots */
  JU.lesson({
    id: 'gc-roots', mod: 'memory', title: 'GC roots & reachability',
    sub: 'Garbage is whatever cannot be reached from a root. Cycles included.',
    alt: 'GC roots on the left pointing into an object graph; an unreachable cycle on its own.',
    nodes: {
      tr: N(-0.3, -1.6, 'GC ROOTS', 'txt'),
      st: N(0, 0, 'stack local\norder', 'stack', 3, 1.8), sf: N(0, 3.4, 'static field\nCACHE', 'stack', 3, 1.8),
      A: N(4.4, 0, 'Order', 'obj', 2.6, 1.8), B: N(8.4, 0, 'Customer', 'obj', 2.6, 1.8),
      C: N(4.4, 3.4, 'Map', 'obj', 2.6, 1.8), D: N(8.4, 3.4, 'Entry', 'obj', 2.6, 1.8),
      X: N(4.4, 7, 'Node X', 'obj', 2.6, 1.8), Y: N(8.4, 7, 'Node Y', 'obj', 2.6, 1.8),
    },
    code: `
static final Map<String, Entry> CACHE = new HashMap<>();   // static: a root

void handle() {
    Order order = new Order(new Customer("ada"));          // local: a root while in scope
    process(order);

    Node x = new Node(), y = new Node();
    x.next = y; y.next = x;                                // a cycle
    x = null; y = null;                                    // unreachable -> collectable
}                                                          // order goes out of scope here`,
    vt: 'Reachable?',
    steps: [
      { t: 'What counts as a root', k: 'concept', show: 'tr st sf', hl: ['static final Map', 'Order order'],
        p: 'The GC starts from **roots**: references it knows are alive no matter what.\n- local variables and operand stacks of every live thread\'s frames\n- static fields of loaded classes\n- active `Thread` objects, JNI references, monitors held, and a few JVM internals\n\nEverything else is alive only if something alive points to it.',
        v: {} },
      { t: 'Mark: follow every reference', k: 'concept', show: 'tr st sf A B C D X Y', e: 'st>A|order;A>B;sf>C|CACHE;C>D;X>Y;Y>X', ks: { A: 'ok', B: 'ok', C: 'ok', D: 'ok' }, hot: 'A B C D', hl: ['new Order(new Customer', 'process(order)'],
        p: 'The **mark** phase traverses the object graph from the roots and marks every object it reaches: Order, Customer, the Map and its Entry. Modern collectors do much of this concurrently with your threads.',
        v: { Order: 'yes', Customer: 'yes', Map: 'yes', Entry: 'yes' } },
      { t: 'Unreachable cycles are garbage', k: 'interview', show: 'tr st sf A B C D X Y', e: 'st>A|order;A>B;sf>C|CACHE;C>D;X>Y|next;Y>X|next', ks: { A: 'ok', B: 'ok', C: 'ok', D: 'ok', X: 'bad', Y: 'bad' }, hot: 'X Y', hl: ['x.next = y', 'x = null'],
        p: 'X and Y point at each other, but no root reaches them. A **reference-counting** collector would never free them (each has count 1). Java\'s **tracing** collectors do not care about cycles: unreached means garbage.\n\nSo you never need to "break cycles" for the GC\'s sake.',
        v: { 'Node X': 'no', 'Node Y': 'no' } },
      { t: 'Reclaim: sweep, compact or copy', k: 'deep', show: 'tr st sf A B C D', e: 'st>A|order;A>B;sf>C|CACHE;C>D', ks: { A: 'ok', B: 'ok', C: 'ok', D: 'ok' },
        p: 'The unmarked space is reclaimed. Collectors differ in how: **sweep** (free list, may fragment), **compact** (slide live objects together), or **copy** (evacuate live objects elsewhere). Copying and compacting enable fast bump-pointer allocation afterwards.\n\nWork is proportional to **live** data for copying collectors, which is why lots of short-lived garbage is cheap.',
        v: { 'reclaimed': 'X, Y' } },
      { t: 'Out of scope, out of the graph', k: 'code', show: 'tr st sf A B C D', e: 'sf>C|CACHE;C>D', ks: { A: 'ghost', B: 'ghost', C: 'ok', D: 'ok', st: 'ghost' }, hl: ['order goes out of scope'],
        p: 'When `handle()` returns, the frame is popped and `order` is no longer a root. Order and Customer become unreachable and will be collected. (The JIT may even treat a local as dead before the method ends, after its last use.)\n\nThe Map stays alive forever: it hangs off a **static** field. Unbounded static caches are the #1 Java memory leak.',
        v: { Order: 'no (collectable)', Map: 'yes (static root)' } },
      { t: 'Don\'t call System.gc(), don\'t finalize', k: 'pitfall', show: 'tr st sf C D', e: 'sf>C;C>D', ks: { C: 'ok', D: 'ok' },
        p: '`System.gc()` is only a hint that usually triggers an expensive full collection; production code should not need it (`-XX:+DisableExplicitGC`).\n\n`finalize()` is deprecated (Java 9, for removal in 18): it runs at an unpredictable time, maybe never, and can resurrect objects. Use try-with-resources for resources and `java.lang.ref.Cleaner` as a safety net.',
        v: {} },
    ],
    tl: ['Roots: thread stacks, statics, live threads, JNI refs.', 'Reachable from a root = alive; everything else is garbage.', 'Tracing GCs collect cycles; no reference counting.', 'Copying/compacting cost ∝ live data; garbage is cheap.', 'Avoid `System.gc()` and `finalize()`.'],
    iq: [
      { q: 'How does Java decide an object is garbage?', lvl: 'core', a: 'By reachability. The GC traces references starting from GC roots (thread stacks, static fields, live threads, JNI handles). Any object not reached is garbage, regardless of references among unreachable objects. Java does not use reference counting.' },
      { q: 'Can there be memory leaks in Java?', lvl: 'core', a: 'Yes: objects that are still reachable but never used again, such as entries in unbounded static caches, listeners never removed, ThreadLocal values in pooled threads, or long-lived collections holding references. The GC cannot collect them because they are reachable.' },
    ],
    quiz: [
      { q: 'Two objects reference only each other and nothing else references them. What happens?', o: ['They leak forever', 'They are collected', 'Only one is collected', 'It depends on finalize()'], a: 1, x: 'Tracing collectors only care about reachability from roots.' },
    ],
  });

  /* ------------------------------------------------------------ generational */
  const E = (i) => [0.4 + (i % 4) * 1.3, 0.4 + Math.floor(i / 4) * 1.3];
  const S0 = (k) => [6.55 + (k % 2) * 1.2, 0.4 + Math.floor(k / 2) * 1.3];
  const S1 = (k) => [9.85 + (k % 2) * 1.2, 0.4 + Math.floor(k / 2) * 1.3];
  const OLD = (k) => [5 + k * 1.3, 5.7];
  const ob = (p, l) => [p[0], p[1], l, 'obj', 1, 1, 0.5];
  JU.lesson({
    id: 'generational-gc', mod: 'memory', title: 'Generational GC: Eden, Survivors, Old',
    sub: 'Most objects die young. Watch them get allocated, copied between survivors and promoted.',
    alt: 'Objects allocated in Eden, survivors copied to S0 then S1 with growing age, one promoted to the old generation.',
    nodes: {
      ze: [0, 0, 'EDEN', 'zone', 5.5, 4], zs0: [6.3, 0, 'S0', 'zone', 2.7, 4], zs1: [9.6, 0, 'S1', 'zone', 2.7, 4], zo: [0, 5, 'OLD GENERATION', 'zone', 12.3, 2.8],
      roots: [-4.2, 1.2, 'GC roots', 'stack', 2.6, 1.6],
      a: ob(E(0), 'a'), b: ob(E(1), 'b'), c: ob(E(2), 'c'), d: ob(E(3), 'd'), e: ob(E(4), 'e'), f: ob(E(5), 'f'),
      g: ob(E(0), 'g'), h: ob(E(1), 'h'), i: ob(E(2), 'i'),
    },
    code: `
// Typical HotSpot heap layout (Parallel/Serial; G1 uses regions with the same roles)
//   Young: Eden + Survivor 0 + Survivor 1      Old: tenured objects
for (Request r : requests) {
    String key = r.path() + ":" + r.user();      // dies within microseconds
    Response resp = handler.handle(r);           // dies after the request
    cache.put(key, resp);                        // lives long -> will be promoted
}

// Useful flags
// -Xmn512m                      young generation size
// -XX:MaxTenuringThreshold=15   survivals before promotion (max 15)
// -Xlog:gc*:file=gc.log         unified GC logging (Java 9+)`,
    vt: 'Heap',
    steps: [
      { t: 'The weak generational hypothesis', k: 'concept', show: 'ze zs0 zs1 zo', hl: ['dies within microseconds', 'lives long'],
        p: 'Empirically, **most objects die young** (iterators, temporary strings, DTOs), and the few that survive tend to live long. So the heap is split: a **young** generation collected often and cheaply, and an **old** generation collected rarely.',
        v: { eden: 'empty', S0: 'empty', S1: 'empty', old: 'empty' } },
      { t: 'Allocate in Eden', k: 'deep', show: 'ze zs0 zs1 zo a b c d e f', hot: 'f', hl: ['String key', 'Response resp'],
        p: 'New objects go to **Eden**. Each thread owns a **TLAB** (thread-local allocation buffer), so allocation is a pointer bump with no locking: often under 10 ns, cheaper than `malloc`.',
        v: { eden: 'a b c d e f', S0: '—', S1: '—' } },
      { t: 'Eden full: minor GC marks', k: 'concept', show: 'ze zs0 zs1 zo roots a b c d e f', e: 'roots>a|ok;roots>c|ok;c>e|ok', ks: { a: 'ok', c: 'ok', e: 'ok', b: 'bad', d: 'bad', f: 'bad' },
        p: 'When Eden fills, a **minor GC** stops the application briefly and marks live young objects from roots, plus old objects that point into young (tracked by a **card table** maintained by write barriers, so the old gen need not be scanned).\n\nOnly a, c, e are reachable.',
        v: { live: 'a c e', dead: 'b d f' } },
      { t: 'Copy survivors to S0', k: 'concept', show: 'ze zs0 zs1 zo a c e', mv: { a: S0(0), c: S0(1), e: S0(2) }, ks: { a: 'ok', c: 'ok', e: 'ok' }, lb: { a: 'a¹', c: 'c¹', e: 'e¹' }, hot: 'zs0',
        p: 'Live objects are **copied** into survivor space S0 with age 1. Eden is then wiped in one go: the dead objects cost nothing, they are simply never copied.\n\nPause time depends on how much **survives**, not on how much was allocated.',
        v: { eden: 'empty', S0: 'a¹ c¹ e¹', S1: '—' } },
      { t: 'Next round: S0 → S1', k: 'concept', show: 'ze zs0 zs1 zo a c g h i', mv: { a: S1(0), c: S1(1), g: S1(2) }, ks: { a: 'ok', c: 'ok', g: 'ok', h: 'ghost', i: 'ghost' }, lb: { a: 'a²', c: 'c²', g: 'g¹' }, hot: 'zs1',
        p: 'New objects g, h, i fill Eden; e has died meanwhile. The next minor GC copies live objects from **Eden and S0** into **S1** and increments their ages. S0 is now empty.\n\nThe two survivor spaces swap roles every collection: one is always empty, ready to receive.',
        v: { eden: 'empty', S0: 'empty', S1: 'a² c² g¹' } },
      { t: 'Old enough: promote', k: 'deep', show: 'ze zs0 zs1 zo a c g', mv: { a: OLD(0), c: S0(0), g: S0(1) }, ks: { a: 'vio', c: 'ok', g: 'ok' }, lb: { a: 'a', c: 'c³', g: 'g²' }, hot: 'a',
        p: 'Objects that survive enough collections (age reaches the tenuring threshold, at most 15, adjusted dynamically) are **promoted** to the old generation. Here `a` (our cache entry) moves to Old.\n\nIf survivors do not fit, objects are promoted early (**premature promotion**), filling Old with medium-lived garbage and causing more expensive old-gen collections.',
        v: { S0: 'c³ g²', old: 'a (promoted)' } },
      { t: 'Old-gen collections', k: 'interview', show: 'ze zs0 zs1 zo a c g', mv: { a: OLD(0), c: S0(0), g: S0(1) }, ks: { a: 'vio', c: 'ok', g: 'ok' }, lb: { c: 'c³', g: 'g²' },
        p: 'When Old fills up, a **major** (or mixed) collection runs. In older collectors this was a long stop-the-world **full GC**; G1 and ZGC do most of it concurrently.\n\nTuning order: first make allocation rates sane and objects short-lived, then size the heap, then pick the collector. Read GC logs (`-Xlog:gc*`) before touching flags.',
        v: { minor: 'frequent, short', major: 'rare, longer' } },
    ],
    tl: ['Most objects die young: separate young and old generations.', 'Allocation = TLAB pointer bump in Eden.', 'Minor GC copies live objects Eden+S → other survivor; cost ∝ survivors.', 'Promotion after surviving N GCs (≤ 15); premature promotion hurts.', 'Card tables track old→young references.'],
    cs: `-Xms4g -Xmx4g              // equal min/max avoids resizing
-Xlog:gc*:file=gc.log:time,uptime
-XX:+HeapDumpOnOutOfMemoryError`,
    iq: [
      { q: 'Explain generational garbage collection.', lvl: 'core', a: 'Based on the observation that most objects die young, the heap is split into young (Eden + two survivor spaces) and old generations. New objects are allocated in Eden. Minor GCs copy live young objects into a survivor space, aging them; objects surviving enough cycles are promoted to the old generation, which is collected less often.' },
      { q: 'Why are there two survivor spaces?', lvl: 'mid', a: 'So the young generation can be collected by copying: live objects from Eden and the occupied survivor are copied into the empty survivor, and the source spaces are cleared wholesale. That avoids fragmentation and makes allocation a pointer bump. The spaces swap roles each minor GC.' },
      { q: 'What is a TLAB?', lvl: 'adv', a: 'A thread-local allocation buffer: a chunk of Eden reserved for one thread. Allocation inside it is a pointer bump without synchronization. When it is exhausted, the thread gets a new TLAB; large objects may be allocated outside TLABs.' },
    ],
    quiz: [
      { q: 'What mainly determines the cost of a minor GC?', o: ['The number of objects allocated', 'The amount of live (surviving) young data', 'The size of the old generation', 'The number of classes'], a: 1, x: 'Copying collectors only touch live objects; garbage is dropped wholesale.' },
    ],
  });

  /* ------------------------------------------------------------ G1 & ZGC */
  const roles = {
    s1: 'EEEEOOOOHHOOEEOO SSOOEEOO',
    s2: 'SSEEOOOOHHOOEEOO SSOOEEOO',
  };
  const cells = {}; const ROWS = 4, COLS = 6;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells['r' + r + c] = [c * 1.35, r * 1.35, '', 'ghost', 1.15, 1.15, 0.35];
  const kindOf = { E: 'ok', S: 'ref', O: 'vio', H: 'bad', G: 'warn', '.': 'ghost' };
  const grid = (str) => { const ks = {}, lb = {}; str.replace(/\s/g, '').split('').forEach((ch, i) => { const id = 'r' + Math.floor(i / COLS) + (i % COLS); ks[id] = kindOf[ch]; lb[id] = ch === '.' ? '' : ch; }); return { ks, lb }; };
  const L1 = grid('EE.OO. E.OO.E .HHO.E O..OE.');
  const L2 = grid('...OO. ..OO.. .HHO.. O..O.S');
  const L3 = grid('EE.OG. E.GO.E .HHG.E O..OE.');
  const L4 = grid('EE.O.. E..O.E .HH..E OS.OE.');
  JU.lesson({
    id: 'gc-collectors', mod: 'memory', title: 'G1, ZGC & choosing a collector',
    sub: 'Regions, pause-time goals, garbage-first evacuation, and concurrent relocation.',
    alt: 'A heap divided into regions labelled Eden, Survivor, Old and Humongous, evacuated selectively.',
    nodes: Object.assign({ tl: [0, -1.7, 'G1 heap: equal-sized regions', 'txt'] }, cells),
    code: `
// G1 (default since Java 9)
// -XX:+UseG1GC -XX:MaxGCPauseMillis=200     pause-time goal, not a guarantee
// region size 1-32 MB (power of 2), -XX:G1HeapRegionSize

// ZGC (production since Java 15): concurrent, pauses typically < 1 ms
// -XX:+UseZGC                                 (Java 21: -XX:+ZGenerational)

// Parallel: maximum throughput, longer pauses (batch jobs)
// -XX:+UseParallelGC

// Serial: single thread, tiny heaps / containers with 1 CPU
// -XX:+UseSerialGC`,
    vt: 'Collector',
    steps: [
      { t: 'Regions, not fixed generations', k: 'concept', show: 'tl r*', ks: L1.ks, lb: L1.lb, hl: ['G1 (default since Java 9)'],
        p: '**G1** (Garbage-First, default since Java 9) divides the heap into ~2,000 equal **regions** of 1–32 MB. Each region plays a role at a time: **E**den, **S**urvivor, **O**ld or **H**umongous. Generations are logical sets of regions, so their sizes can change at run time.',
        v: { collector: 'G1', regions: '~2048', pause: 'goal 200 ms' } },
      { t: 'Young collection: evacuate', k: 'concept', show: 'tl r*', ks: L2.ks, lb: L2.lb, hot: 'r35',
        p: 'A young GC is stop-the-world but parallel: live objects from all Eden (and survivor) regions are **evacuated** (copied) into a few fresh survivor or old regions, and the Eden regions become free.\n\nG1 sizes the young generation to hit the pause goal (`-XX:MaxGCPauseMillis`, default 200 ms).',
        v: { collector: 'G1', phase: 'young evacuation' } },
      { t: 'Concurrent marking finds garbage', k: 'deep', show: 'tl r*', ks: L3.ks, lb: L3.lb, hot: 'r04 r12 r23',
        p: 'When the heap occupancy passes a threshold, G1 marks the old generation **concurrently** with the application (SATB: snapshot-at-the-beginning). The result is liveness per region: some old regions (amber) are mostly garbage.',
        v: { collector: 'G1', phase: 'concurrent mark' } },
      { t: 'Mixed GC: garbage first', k: 'deep', show: 'tl r*', ks: L4.ks, lb: L4.lb, hot: 'r31',
        p: 'Subsequent **mixed** collections evacuate young regions plus the old regions with the **most garbage** first, as many as fit in the pause budget: hence "Garbage-First". Compaction happens incrementally, region by region, avoiding long full GCs.',
        n: '**Humongous** objects (≥ half a region, e.g. a huge array) get contiguous regions of their own and are expensive. Many of them suggests a larger region size.', nt: 'pitfall',
        v: { collector: 'G1', phase: 'mixed (young + garbage-rich old)' } },
      { t: 'ZGC: concurrent everything', k: 'java17', show: 'tl r*', ks: L4.ks, lb: L4.lb, hl: ['-XX:+UseZGC'],
        p: '**ZGC** (production-ready in Java 15) does marking **and relocation** concurrently. It uses colored pointers and **load barriers**: when your code loads a reference to a moved object, the barrier fixes it on the spot. Pauses stay around a millisecond regardless of heap size (up to terabytes).\n\nCost: some throughput and CPU. Java 21 adds generational ZGC. Shenandoah (Red Hat) is a similar low-pause collector.',
        v: { collector: 'ZGC', pause: '< 1 ms typical', heap: 'up to 16 TB' } },
      { t: 'Choosing', k: 'interview', show: 'tl r*', ks: L1.ks, lb: L1.lb, hl: ['UseParallelGC', 'UseSerialGC'],
        p: '- **G1**: balanced default for most services.\n- **ZGC / Shenandoah**: latency-sensitive services, large heaps.\n- **Parallel**: batch jobs where throughput matters and pauses do not.\n- **Serial**: small heaps, single-CPU containers (the JVM picks it automatically there).\n\nAll HotSpot collectors stop the world for some phases; they differ in how much and how long.',
        v: { default: 'G1', latency: 'ZGC', throughput: 'Parallel' } },
    ],
    tl: ['G1 (default since 9): regions with E/S/O/H roles, pause-time goal.', 'Young GC evacuates live objects; concurrent mark measures region liveness.', 'Mixed GCs collect the most garbage-rich old regions first.', 'Humongous objects (≥ ½ region) are costly.', 'ZGC: concurrent relocation with load barriers, ~1 ms pauses; Parallel for throughput.'],
    iq: [
      { q: 'How does G1 work?', lvl: 'adv', a: 'The heap is split into equal regions assigned Eden, Survivor, Old or Humongous roles. Young collections evacuate live objects from young regions. Concurrent marking computes per-region liveness; mixed collections then evacuate young regions plus the old regions with the most garbage, sized to meet a pause-time goal. This gives incremental compaction without long full GCs.' },
      { q: 'G1 vs ZGC?', lvl: 'adv', a: 'G1 targets a configurable pause goal (default 200 ms) and does evacuation in stop-the-world pauses. ZGC performs marking and relocation concurrently using load barriers and colored pointers, keeping pauses around 1 ms independent of heap size, at the cost of some throughput. ZGC suits latency-critical apps and very large heaps.' },
    ],
    quiz: [
      { q: 'Which collector is the default in Java 17 on a normal server-class machine?', o: ['Serial', 'Parallel', 'G1', 'ZGC'], a: 2, x: 'G1 has been the default since Java 9.' },
    ],
  });

  /* ------------------------------------------------------------ reference types */
  JU.lesson({
    id: 'reference-types', mod: 'memory', title: 'Strong, soft, weak & phantom references',
    sub: 'How java.lang.ref lets the GC clear things for you: caches, canonical maps and cleanup.',
    alt: 'Four reference kinds pointing at objects; a GC cycle clears weak and soft ones under different conditions.',
    nodes: {
      sR: N(0, 0, 'strong\nImage img', 'stack', 3, 1.8), soR: N(0, 3.2, 'SoftReference', 'ref', 3, 1.8),
      wR: N(0, 6.4, 'WeakReference', 'ok', 3, 1.8), pR: N(0, 9.6, 'PhantomReference\n+ queue', 'vio', 3.2, 1.8),
      o1: N(4.6, 0, 'Image\n5 MB', 'obj', 2.8, 1.8), o2: N(4.6, 3.2, 'Thumbnail\n1 MB', 'obj', 2.8, 1.8),
      o3: N(4.6, 6.4, 'Key\nmetadata', 'obj', 2.8, 1.8), o4: N(4.6, 9.6, 'NativeBuf\n(off-heap)', 'obj', 2.8, 1.8),
      gc: N(9, 4.8, 'GC cycle', 'acc', 2.8, 2), q: N(9, 9.6, 'ReferenceQueue\n→ cleanup', 'warn', 3.2, 1.8),
    },
    code: `
Image img = load();                                    // strong: never cleared while reachable

SoftReference<Image> thumb = new SoftReference<>(load());   // cleared under memory pressure
Image t = thumb.get();                                 // may be null: always check

WeakReference<Key> weak = new WeakReference<>(key);    // cleared at the next GC once only weakly reachable
Map<Key, Metadata> meta = new WeakHashMap<>();         // entries vanish when keys do

// Cleaner (Java 9) replaces finalize(): run cleanup after the object is unreachable
private static final Cleaner CLEANER = Cleaner.create();
Cleaner.Cleanable c = CLEANER.register(buffer, () -> freeNative(address));`,
    vt: 'After GC',
    steps: [
      { t: 'Strong references', k: 'concept', show: 'sR o1', e: 'sR>o1|strong', hl: ['Image img = load()'],
        p: 'Ordinary references are **strong**: while any strong path from a root exists, the object stays. That is the behaviour of 99% of your code.',
        v: { Image: 'alive' } },
      { t: 'Soft: cleared when memory is tight', k: 'concept', show: 'sR o1 soR o2 gc', e: 'sR>o1|strong;soR>o2|soft|dash;gc>soR|only if low memory', hot: 'soR', hl: ['new SoftReference<>', 'thumb.get()'],
        p: 'A softly reachable object is kept as long as memory is plentiful and cleared **before** the JVM would throw `OutOfMemoryError`. The JVM also considers how recently it was used.\n\nTempting for caches, but eviction is unpredictable and can cause GC thrashing. Prefer a bounded cache (Caffeine) with explicit size limits.',
        v: { Image: 'alive', Thumbnail: 'kept (memory ok)' } },
      { t: 'Weak: cleared at the next GC', k: 'concept', show: 'sR o1 soR o2 wR o3 gc', e: 'sR>o1|strong;soR>o2|soft|dash;wR>o3|weak|dash;gc>o3|clears|bad', ks: { o3: 'bad' }, hot: 'o3', hl: ['new WeakReference<>(key)', 'new WeakHashMap<>()'],
        p: 'Once an object is reachable **only** through weak references, the next GC clears them and the object is collected. `get()` then returns `null`.\n\n`WeakHashMap` holds keys weakly: an entry disappears when nobody else references its key. Useful for attaching metadata to objects you do not own. Careful: values must not strongly reference their keys, or nothing is ever cleared.',
        v: { Image: 'alive', Thumbnail: 'kept', Key: 'cleared' } },
      { t: 'Phantom: cleanup notification', k: 'deep', show: 'sR o1 soR o2 wR pR o4 gc q', e: 'sR>o1|strong;soR>o2|soft|dash;pR>o4|phantom|dash;gc>q|enqueue|hot', ks: { o4: 'ghost' }, hot: 'q', hl: ['Cleaner.create()', 'CLEANER.register'],
        p: '`PhantomReference.get()` always returns `null`; you cannot reach the object. Its only purpose: after the object becomes unreachable, the reference is put on a **ReferenceQueue** so you can release external resources (native memory, file handles).\n\n`java.lang.ref.Cleaner` (Java 9) wraps this pattern and is the modern replacement for `finalize()`. Still, prefer explicit `close()`.',
        v: { NativeBuf: 'unreachable', cleanup: 'queued' } },
      { t: 'Summary', k: 'interview', show: 'sR o1 soR o2 wR o3 pR o4', e: 'sR>o1|strong;soR>o2|soft|dash;wR>o3|weak|dash;pR>o4|phantom|dash',
        p: '- **Strong**: never cleared while reachable.\n- **Soft**: cleared under memory pressure, before OOM. (Memory-sensitive caches.)\n- **Weak**: cleared at the next GC when only weakly reachable. (`WeakHashMap`, canonical maps, listeners.)\n- **Phantom**: `get()` is always null; enqueued after collection. (Resource cleanup, `Cleaner`.)',
        v: { strong: 'never', soft: 'low memory', weak: 'next GC', phantom: 'post-mortem' } },
    ],
    tl: ['Strong > soft > weak > phantom reachability.', 'Soft refs: cleared before OOM; poor man\'s cache, prefer Caffeine.', 'Weak refs: cleared at next GC; `WeakHashMap` keys.', 'Phantom refs: always null; ReferenceQueue for cleanup; `Cleaner` replaces finalize.', 'Always null-check `ref.get()`.'],
    iq: [
      { q: 'Difference between SoftReference and WeakReference?', lvl: 'mid', a: 'A weakly reachable object is cleared at the next GC. A softly reachable object is cleared only when the JVM needs memory (guaranteed before OutOfMemoryError), with a heuristic favouring recently used objects. Soft refs suit memory-sensitive caches; weak refs suit canonicalising maps and associating data with objects without preventing their collection.' },
      { q: 'What is WeakHashMap used for and what is its pitfall?', lvl: 'adv', a: 'A map whose keys are weakly held, so entries disappear when keys are no longer strongly referenced elsewhere, e.g. metadata for objects you do not control. Pitfalls: if a value references its key, the key stays strongly reachable and nothing is cleared; and String literals or boxed small integers as keys never become unreachable.' },
    ],
    quiz: [
      { q: 'What does `phantomRef.get()` return?', o: ['The referent if alive', 'Always null', 'A copy of the referent', 'The ReferenceQueue'], a: 1, x: 'Phantom references never give access to the referent.' },
    ],
  });

  /* ------------------------------------------------------------ memory leaks */
  const bar = (i, h) => [i * 1.5, 0, '', 'acc', 1.2, 1.2, h];
  JU.lesson({
    id: 'memory-leaks', mod: 'memory', title: 'Finding memory leaks',
    sub: 'Recognise the sawtooth with a rising floor, take a heap dump, read the dominator tree.',
    alt: 'Bars showing heap usage after each GC rising steadily until OutOfMemoryError.',
    nodes: {
      tl: [0, -1.8, 'heap after each full GC', 'txt'],
      g1: bar(0, 0.6), g2: bar(1, 0.9), g3: bar(2, 1.3), g4: bar(3, 1.7), g5: bar(4, 2.2), g6: bar(5, 2.8),
      oom: [9.2, -0.6, 'OutOfMemoryError\nJava heap space', 'bad', 3.6, 2],
      dom: [2.2, 3.4, 'dominator tree:\nCACHE 1.8 GB retained', 'warn', 4.6, 2.2],
    },
    code: `
public class SessionRegistry {
    // grows forever: nothing ever removes entries
    private static final Map<String, Session> SESSIONS = new HashMap<>();

    public static void onLogin(Session s) { SESSIONS.put(s.id(), s); }
    // missing: onLogout -> SESSIONS.remove(id), or expiry
}

// Diagnose:
// jcmd <pid> GC.class_histogram            quick top classes
// jcmd <pid> GC.heap_dump /tmp/heap.hprof   full dump -> Eclipse MAT / VisualVM
// -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps
// -Xlog:gc*                                 watch heap-after-GC over time`,
    vt: 'Heap after GC',
    steps: [
      { t: 'A leak is reachable junk', k: 'concept', show: 'tl g1 g2', hl: ['private static final Map'],
        p: 'In Java a leak is not forgotten `free()`: it is an object that is still **reachable** but will never be used again. The GC must keep it.\n\nThis registry adds a session on every login and never removes one.',
        v: { trend: 'flat?' } },
      { t: 'The floor keeps rising', k: 'concept', show: 'tl g1 g2 g3 g4', hot: 'g4', hl: ['SESSIONS.put'],
        p: 'Heap usage normally looks like a **sawtooth**: allocate, collect, back down. What matters is the level **after** each full or mixed GC (the live set). If that floor climbs steadily under constant load, something is accumulating.\n\nPlot it from GC logs (`-Xlog:gc*`) or your APM.',
        v: { trend: 'rising', 'live set': '+15% per hour' } },
      { t: 'Until OutOfMemoryError', k: 'pitfall', show: 'tl g1 g2 g3 g4 g5 g6 oom', e: 'g6>oom|bad', hot: 'oom',
        p: 'Long before the error, GC runs more and more often for less and less gain, and latency collapses (GC thrashing; the JVM may throw `OutOfMemoryError: GC overhead limit exceeded`). Then allocation fails: `Java heap space`.\n\nOther OOM flavours point elsewhere: `Metaspace` (class-loader leaks), `Direct buffer memory`, `unable to create native thread`.',
        v: { trend: 'rising', result: 'OOM: Java heap space' } },
      { t: 'Heap dump & dominator tree', k: 'deep', show: 'tl g1 g2 g3 g4 g5 g6 dom', e: 'g6>dom|dump|hot', hot: 'dom', hl: ['GC.class_histogram', 'GC.heap_dump', 'HeapDumpOnOutOfMemoryError'],
        p: 'Take a heap dump (`jcmd <pid> GC.heap_dump`, or automatically on OOM) and open it in **Eclipse MAT**. Look at the **dominator tree** and **retained size**: the memory that would be freed if that object went away. "Path to GC roots" shows exactly which static field or thread keeps it alive.\n\nShallow size (the object itself) is usually tiny; retained size is what matters.',
        v: { suspect: 'SessionRegistry.SESSIONS', retained: '1.8 GB' } },
      { t: 'Usual suspects and fixes', k: 'interview', show: 'tl g1 g2 g3 dom', ks: { dom: 'ok' }, lb: { dom: 'fixed: bounded cache\n+ remove on logout' },
        p: '- Unbounded static maps/caches → bounded cache with eviction (Caffeine), or remove explicitly.\n- Listeners/callbacks never deregistered → remove, or weak listeners.\n- `ThreadLocal` in pools → `remove()` in finally.\n- Inner classes/lambdas capturing big outer objects.\n- Unclosed streams, connections, `ResultSet`s → try-with-resources.\n- Class-loader leaks on redeploy (threads, JDBC drivers, ThreadLocals from the webapp).',
        v: { trend: 'flat', status: 'fixed' } },
    ],
    tl: ['Leak = reachable but never used again.', 'Watch the live set (heap after GC), not raw heap usage.', 'Heap dump + MAT dominator tree + path to GC roots finds the holder.', 'Retained size, not shallow size.', 'Classic causes: static caches, listeners, ThreadLocals, inner classes, unclosed resources.'],
    iq: [
      { q: 'How would you diagnose a memory leak in production?', lvl: 'mid', a: 'Confirm it: the heap-after-GC baseline grows under steady load (GC logs, metrics). Capture a heap dump (`jcmd GC.heap_dump` or HeapDumpOnOutOfMemoryError), optionally two dumps over time. Analyse in Eclipse MAT: dominator tree by retained size, leak suspects report, and path to GC roots to find the field or thread holding the objects. Then fix the lifecycle (eviction, deregistration, remove()).' },
      { q: 'Shallow vs retained size?', lvl: 'adv', a: 'Shallow size is the memory of the object itself (header + fields). Retained size is the total memory that would be freed if the object were collected, i.e. everything it dominates (reachable only through it). Leak analysis focuses on retained size.' },
    ],
    quiz: [
      { q: 'Which symptom best indicates a leak?', o: ['High heap usage right before GC', 'Heap usage after each full GC trending upward under steady load', 'Frequent minor GCs', 'Large Eden'], a: 1, x: 'The live set growing over time means something accumulates.' },
    ],
  });
})();
