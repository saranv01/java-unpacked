(function () {
  const N = JU.N, at = JU.at;

  /* ------------------------------------------------------------ executors */
  const W1 = at(4.4, 0), W2 = at(4.4, 3.4), W3 = at(4.4, 6.8), Q0 = at(9, 1.9), Q1 = at(10.8, 1.9), RJ = at(10.4, 6.8);
  const on = (w) => [w[0] + 1.0, w[1] + 0.45, 0.5];
  const inq = (q) => [q[0] + 0.2, q[1] + 0.15, 0.4];
  const SUB = at(0, 1.8);
  const task = (i) => [SUB[0] + 0.75, SUB[1] + 0.45, 'T' + (i + 1), 'acc', 1.1, 1.1, 0.55, 0.5 + (5 - i) * 0.6];
  JU.lesson({
    id: 'executors', mod: 'concurrency', title: 'Thread pools & ExecutorService',
    sub: 'How ThreadPoolExecutor decides: core thread, queue, extra thread, or reject.',
    alt: 'Six tasks submitted to a pool with two core threads, a two-slot queue and one extra thread; the last task is rejected.',
    nodes: {
      sub: N(0, 1.8, 'submit()', 'ref', 2.6, 2),
      w1: [...W1, 'core thread 1', 'ok', 3, 2], w2: [...W2, 'core thread 2', 'ok', 3, 2], w3: [...W3, 'extra thread\n(max = 3)', 'warn', 3, 2],
      q0: [...Q0, '', 'ghost', 1.5, 1.4, 0.4], q1: [...Q1, '', 'ghost', 1.5, 1.4, 0.4], tq: [...at(8.8, 0.4), 'queue (2)', 'txt'],
      rej: [...RJ, 'RejectedExecution\nException', 'bad', 3.6, 2],
      t0: task(0), t1: task(1), t2: task(2), t3: task(3), t4: task(4), t5: task(5),
    },
    code: `
ThreadPoolExecutor pool = new ThreadPoolExecutor(
        2,                                   // corePoolSize
        3,                                   // maximumPoolSize
        30, TimeUnit.SECONDS,                // idle time for extra threads
        new ArrayBlockingQueue<>(2),         // bounded work queue
        new ThreadPoolExecutor.AbortPolicy());   // what to do when saturated

for (int i = 1; i <= 6; i++) {
    int n = i;
    pool.submit(() -> work(n));              // T6 is rejected
}

pool.shutdown();                             // no new tasks, finish queued ones
pool.awaitTermination(1, TimeUnit.MINUTES);`,
    vt: 'Pool',
    steps: [
      { t: 'The knobs', k: 'concept', show: 'sub w1 w2 w3 q0 q1 tq t0 t1 t2 t3 t4 t5', ks: { w1: 'ghost', w2: 'ghost', w3: 'ghost' }, hl: ['new ThreadPoolExecutor..AbortPolicy'],
        p: 'A thread pool reuses a few threads for many tasks, avoiding thread creation cost and bounding concurrency. `ThreadPoolExecutor` is driven by: **core** size, **max** size, a **work queue**, and a **rejection policy**.\n\nThreads are created lazily as tasks arrive.',
        v: { core: '2', max: '3', queue: '0 / 2', threads: '0' } },
      { t: 'Below core: start a thread', k: 'code', show: 'sub w1 w2 w3 q0 q1 tq t0 t1 t2 t3 t4 t5', mv: { t0: on(W1), t1: on(W2) }, ks: { w1: 'ok', w2: 'ok', w3: 'ghost' }, hot: 'w1 w2', hl: ['pool.submit'],
        p: 'T1 and T2 arrive while fewer than `corePoolSize` threads exist, so the pool **starts a new thread for each**, even if another thread is idle.',
        v: { threads: '2', queue: '0 / 2', running: 'T1, T2' } },
      { t: 'Core busy: queue it', k: 'code', show: 'sub w1 w2 w3 q0 q1 tq t0 t1 t2 t3 t4 t5', mv: { t0: on(W1), t1: on(W2), t2: inq(Q0), t3: inq(Q1) }, ks: { w3: 'ghost' }, hot: 'q0 q1',
        p: 'With core threads all busy, T3 and T4 go into the **queue**. They will run when a core thread frees up.',
        v: { threads: '2', queue: '2 / 2', running: 'T1, T2' } },
      { t: 'Queue full: grow to max', k: 'deep', show: 'sub w1 w2 w3 q0 q1 tq t0 t1 t2 t3 t4 t5', mv: { t0: on(W1), t1: on(W2), t2: inq(Q0), t3: inq(Q1), t4: on(W3) }, ks: { w3: 'warn' }, hot: 'w3',
        p: 'T5 cannot be queued, so the pool starts an **extra** thread up to `maximumPoolSize`. Surprising detail: T5 runs **before** the queued T3 and T4.\n\nExtra threads die after the keep-alive time when idle.',
        n: 'With an **unbounded** queue the queue never fills, so the pool never grows beyond core size and max is ignored.', nt: 'pitfall',
        v: { threads: '3', queue: '2 / 2', running: 'T1, T2, T5' } },
      { t: 'Saturated: reject', k: 'pitfall', show: 'sub w1 w2 w3 q0 q1 tq rej t0 t1 t2 t3 t4 t5', mv: { t0: on(W1), t1: on(W2), t2: inq(Q0), t3: inq(Q1), t4: on(W3), t5: [RJ[0] + 1.2, RJ[1] + 0.45, 0.5] }, ks: { t5: 'bad' }, hot: 'rej',
        p: 'Max threads and full queue: T6 goes to the **rejection policy**.\n- `AbortPolicy` (default): throw `RejectedExecutionException`.\n- `CallerRunsPolicy`: run it on the submitting thread, a natural throttle.\n- `DiscardPolicy` / `DiscardOldestPolicy`: drop silently (dangerous).',
        v: { threads: '3', queue: '2 / 2', T6: 'rejected' } },
      { t: 'Factory methods and sizing', k: 'interview', show: 'sub w1 w2 w3 q0 q1 tq t0 t1 t2 t3 t4', mv: { t0: on(W1), t1: on(W2), t2: inq(Q0), t3: inq(Q1), t4: on(W3) },
        code: `
Executors.newFixedThreadPool(n);      // unbounded LinkedBlockingQueue -> can OOM
Executors.newCachedThreadPool();      // unbounded threads -> can exhaust the OS
Executors.newSingleThreadExecutor();  // ordered, one at a time
Executors.newScheduledThreadPool(n);  // delays, fixed-rate jobs
// Java 21: Executors.newVirtualThreadPerTaskExecutor()

// sizing rule of thumb
int cpuBound = Runtime.getRuntime().availableProcessors();
int ioBound  = cpuBound * (1 + waitTime / computeTime);`, hl: ['newFixedThreadPool', 'newCachedThreadPool', 'int cpuBound', 'int ioBound'],
        p: 'The `Executors` helpers hide dangerous defaults: `newFixedThreadPool` has an **unbounded queue** (tasks pile up until OOM), `newCachedThreadPool` has **unbounded threads**. Production code usually builds a `ThreadPoolExecutor` with explicit bounds.\n\nSize CPU-bound pools near the core count; I/O-bound pools larger. Always `shutdown()` pools or the JVM may not exit.',
        v: { 'CPU-bound': '≈ cores', 'I/O-bound': 'cores × (1 + wait/compute)' } },
    ],
    tl: ['Order: core threads → queue → extra threads up to max → reject.', 'Unbounded queue ⇒ max size never used.', '`Executors.newFixed/Cached` have unbounded queue/threads; prefer explicit bounds.', 'Rejection policies: Abort, CallerRuns, Discard, DiscardOldest.', 'Always `shutdown()`; size by CPU vs I/O work.'],
    iq: [
      { q: 'Explain how ThreadPoolExecutor handles a new task.', lvl: 'mid', a: 'If fewer than corePoolSize threads are running, start a new thread. Otherwise try to enqueue. If the queue is full and fewer than maximumPoolSize threads exist, start a new (non-core) thread. Otherwise apply the RejectedExecutionHandler.' },
      { q: 'Why can Executors.newFixedThreadPool cause OutOfMemoryError?', lvl: 'mid', a: 'It uses an unbounded `LinkedBlockingQueue`. If tasks arrive faster than they are processed, the queue grows without limit until the heap is exhausted. Use a bounded queue and a rejection policy (e.g. CallerRunsPolicy for backpressure).' },
      { q: 'shutdown() vs shutdownNow()?', lvl: 'core', a: '`shutdown()` stops accepting tasks and lets queued and running tasks finish. `shutdownNow()` also interrupts running tasks and returns the queued ones that never started. Follow with `awaitTermination`.' },
    ],
    quiz: [
      { q: 'core=2, max=10, unbounded queue. How many threads after 100 slow tasks are submitted?', o: ['2', '10', '100', '12'], a: 0, x: 'The queue never fills, so the pool never grows past core size.' },
    ],
  });

  /* ------------------------------------------------------------ CompletableFuture */
  JU.lesson({
    id: 'completablefuture', mod: 'concurrency', title: 'CompletableFuture',
    sub: 'Async pipelines: run in parallel, combine, transform, recover, without blocking.',
    alt: 'Two async calls running in parallel and combining into one result with error recovery.',
    nodes: {
      u: N(0, 0, 'supplyAsync\nuser(id)', 'ref', 3.4, 2), o: N(0, 4.2, 'supplyAsync\norders(id)', 'ref', 3.4, 2),
      c: N(4.8, 2.1, 'thenCombine\nrender(u, os)', 'vio', 3.6, 2), a: N(9.6, 2.1, 'thenApply\ntrim', 'obj', 3, 2),
      e: N(9.6, 5.8, 'exceptionally\n"error page"', 'warn', 3.4, 2), r: N(9.6, -1.6, 'join()\nhtml', 'ok', 3, 2),
      pool: N(4.8, -2.2, 'io executor\n8 threads', 'stack', 3.4, 2),
    },
    code: `
ExecutorService io = Executors.newFixedThreadPool(8);

CompletableFuture<User> user =
        CompletableFuture.supplyAsync(() -> api.user(id), io);
CompletableFuture<List<Order>> orders =
        CompletableFuture.supplyAsync(() -> api.orders(id), io);

CompletableFuture<String> page = user
        .thenCombine(orders, (u, os) -> render(u, os))     // when both are done
        .thenApply(String::trim)                           // transform the value
        .orTimeout(2, TimeUnit.SECONDS)                    // Java 9
        .exceptionally(ex -> "error page");                // recover from any failure

String html = page.join();          // wait at the edge; unchecked CompletionException

// thenApply = map, thenCompose = flatMap
CompletableFuture<Address> addr = user.thenCompose(u -> api.addressAsync(u));`,
    vt: 'Pipeline',
    steps: [
      { t: 'Start work asynchronously', k: 'code', show: 'u o pool', e: 'pool>u|runs;pool>o|runs', hot: 'u o', hl: ['supplyAsync(() -> api.user(id), io)', 'supplyAsync(() -> api.orders(id), io)'],
        p: '`supplyAsync` returns immediately with a `CompletableFuture` and runs the supplier on an executor. Both calls now run **in parallel**: total latency ≈ the slower one, not the sum.\n\nWithout the second argument they run on `ForkJoinPool.commonPool()`, which is meant for CPU work. Pass your own executor for blocking I/O.',
        v: { user: 'running', orders: 'running' } },
      { t: 'Combine two results', k: 'concept', show: 'u o pool c', e: 'u>c;o>c|both done|hot', hot: 'c', hl: ['thenCombine(orders'],
        p: '`thenCombine` registers a callback that fires when **both** futures complete, receiving both values. Nothing blocks while waiting; the callback runs on whichever thread completed last.\n\nFor many futures, use `allOf(...)` then read each with `join()`.',
        v: { user: 'done', orders: 'done', page: 'rendering' } },
      { t: 'thenApply vs thenCompose', k: 'interview', show: 'u o c a', e: 'u>c;o>c;c>a|map', hot: 'a', hl: ['thenApply(String::trim)', 'thenCompose(u -> api.addressAsync(u))'],
        p: '- `thenApply(fn)`: fn returns a plain value → like `map`.\n- `thenCompose(fn)`: fn returns another `CompletableFuture` → like `flatMap`, avoiding `CompletableFuture<CompletableFuture<T>>`.\n- `thenAccept`/`thenRun`: side effects, no result.\n\nEach has an `...Async` variant that runs the callback on an executor instead of the completing thread.',
        v: { page: 'trimmed' } },
      { t: 'Failures flow down the chain', k: 'concept', show: 'u o c a e', e: 'u>c|throws|bad;c>a|skipped|dash;a>e|recover|hot', ks: { u: 'bad' }, hot: 'e', hl: ['orTimeout', 'exceptionally(ex ->'],
        p: 'If `user` fails, every dependent stage completes exceptionally **without running**, until a recovery stage: `exceptionally` (value on failure), `handle` (value or error), `whenComplete` (observe only).\n\n`orTimeout` (Java 9) fails the future after a deadline; `completeOnTimeout` supplies a default instead.',
        v: { user: 'failed', page: '"error page"' } },
      { t: 'Block only at the edge', k: 'code', show: 'u o c a e r', e: 'u>c;o>c;c>a;a>r|join|ok', ks: { u: 'ref' }, hot: 'r', hl: ['page.join()'],
        p: '`join()` waits and throws unchecked `CompletionException`; `get()` throws checked `ExecutionException`/`InterruptedException` and has a timeout overload. Call them at the very end (or return the future to a reactive framework), never inside callbacks of the same pool, which can starve it.',
        v: { html: 'ready' } },
    ],
    tl: ['`supplyAsync`/`runAsync` start work; pass a dedicated executor for I/O.', '`thenApply` = map, `thenCompose` = flatMap, `thenCombine` = zip, `allOf`/`anyOf`.', 'Failures skip stages until `exceptionally`/`handle`.', '`orTimeout`/`completeOnTimeout` (Java 9).', '`join` unchecked vs `get` checked; block only at the edge.'],
    iq: [
      { q: 'Difference between thenApply and thenCompose?', lvl: 'mid', a: '`thenApply` transforms the result with a function returning a value (map). `thenCompose` chains a function that itself returns a CompletableFuture, flattening the result (flatMap). Using thenApply with an async function would give a nested `CompletableFuture<CompletableFuture<T>>`.' },
      { q: 'Which thread runs a thenApply callback?', lvl: 'adv', a: 'If the future is already complete when you register it, the calling thread runs it immediately. Otherwise the thread that completes the future runs it. The `...Async` variants submit the callback to the given executor (or the common pool).' },
      { q: 'Future vs CompletableFuture?', lvl: 'core', a: '`Future` only lets you poll or block with `get()`. `CompletableFuture` can be completed manually and supports non-blocking composition (thenApply, thenCombine, allOf), error handling, and timeouts.' },
    ],
    quiz: [
      { q: 'What does `exceptionally` do when the future completed normally?', o: ['Runs anyway', 'Is skipped; the value passes through', 'Throws', 'Returns null'], a: 1, x: 'It only runs on exceptional completion.' },
    ],
  });

  /* ------------------------------------------------------------ CAS & atomics */
  JU.lesson({
    id: 'cas-atomics', mod: 'concurrency', title: 'CAS, atomics & LongAdder',
    sub: 'Lock-free updates with compare-and-set, the retry loop, ABA, and striped counters.',
    alt: 'Two threads attempting compare-and-set on one memory cell; one wins, the other retries.',
    nodes: {
      tA: N(0, 0, 'Thread A\nexpect 5 → 6', 'ref', 3.4, 2), tB: N(0, 4.4, 'Thread B\nexpect 5 → 6', 'vio', 3.4, 2),
      mem: N(5, 2.2, 'value\n= 5', 'obj', 3, 2),
      c0: N(9.6, 0, 'cell 0\n+3', 'ok', 2.4, 1.6), c1: N(9.6, 2.4, 'cell 1\n+2', 'ok', 2.4, 1.6), c2: N(9.6, 4.8, 'cell 2\n+4', 'ok', 2.4, 1.6),
    },
    code: `
AtomicInteger counter = new AtomicInteger(5);
counter.incrementAndGet();                // atomic, no lock

// Conceptually:
int incrementAndGet() {
    int prev, next;
    do {
        prev = get();                     // read current
        next = prev + 1;                  // compute
    } while (!compareAndSet(prev, next)); // write only if unchanged, else retry
    return next;
}

LongAdder hits = new LongAdder();         // for hot counters
hits.increment();
long total = hits.sum();`,
    vt: 'value',
    steps: [
      { t: 'Compare-and-set', k: 'concept', show: 'tA tB mem', hl: ['compareAndSet(prev, next)'],
        p: 'CPUs offer an atomic **compare-and-swap** instruction (`lock cmpxchg` on x86): "if memory still holds *expected*, write *new* and report success; otherwise change nothing and report failure". It is one indivisible step, no lock.\n\n`AtomicInteger`, `AtomicLong`, `AtomicReference` and `VarHandle` expose it.',
        v: { value: '5' } },
      { t: 'Both read 5', k: 'code', show: 'tA tB mem', e: 'mem>tA|read 5|ref;mem>tB|read 5|ref', hl: ['prev = get()', 'next = prev + 1'],
        p: 'Two threads increment at the same time. Both read 5 and compute 6, exactly like the racy `count++`. The difference is in how they write.',
        v: { value: '5', A: 'prev 5, next 6', B: 'prev 5, next 6' } },
      { t: 'A wins the CAS', k: 'concept', show: 'tA tB mem', e: 'tA>mem|CAS(5, 6) ✓|ok', ks: { tA: 'ok' }, lb: { mem: 'value\n= 6' }, hot: 'mem', hl: ['compareAndSet(prev, next)'],
        p: 'A\'s `compareAndSet(5, 6)` finds 5 in memory, so it writes 6 and returns `true`.',
        v: { value: '6', A: 'done' } },
      { t: 'B fails and retries', k: 'concept', show: 'tA tB mem', e: 'tB>mem|CAS(5, 6) ✗ → retry → CAS(6, 7) ✓|hot', ks: { tA: 'ok', tB: 'ok' }, lb: { mem: 'value\n= 7', tB: 'Thread B\nretry: 6 → 7' }, hot: 'tB', hl: ['while (!compareAndSet'],
        p: 'B\'s `compareAndSet(5, 6)` fails: memory holds 6. Nothing is written, so no update is lost. B loops, re-reads 6, computes 7, and succeeds.\n\nThis is **optimistic** concurrency: assume no conflict, detect it, retry. No thread ever blocks, so no deadlock.',
        v: { value: '7', 'B attempts': '2' } },
      { t: 'Contention: LongAdder', k: 'deep', show: 'tA tB mem c0 c1 c2', e: 'tA>c0|add;tB>c1|add', lb: { mem: 'sum()\n= 9' }, ks: { mem: 'ok' }, hot: 'c0 c1 c2', hl: ['new LongAdder()', 'hits.sum()'],
        p: 'Under heavy contention many threads keep failing CAS on one cache line and burn CPU retrying. `LongAdder` spreads updates across several **cells** (one per contending thread, roughly) and adds them up only when you call `sum()`.\n\nFar faster for write-heavy counters (metrics, hit counts); `sum()` is not an atomic snapshot.',
        v: { cells: '3', 'sum()': '9', snapshot: 'not atomic' } },
      { t: 'The ABA problem', k: 'interview', show: 'tA tB mem', e: 'tB>mem|A → B → A|bad', lb: { mem: 'top\n= A (again)' }, ks: { mem: 'warn' },
        p: 'CAS checks the **value**, not history. If a reference goes A → B → A while a thread was paused, that thread\'s CAS succeeds although the structure changed underneath (a classic bug in lock-free stacks with node reuse).\n\nFix: `AtomicStampedReference` pairs the reference with a version stamp. In Java, GC makes ABA rarer since nodes are not freed and reused while referenced.',
        v: { fix: 'AtomicStampedReference' } },
    ],
    tl: ['CAS: atomic "if expected, set new" CPU instruction.', 'Atomics retry in a loop: optimistic, lock-free, no deadlock.', 'High contention: use `LongAdder`/`LongAccumulator`.', 'ABA: value same, history different; use stamped references.', '`accumulateAndGet`/`updateAndGet` for custom atomic updates.'],
    iq: [
      { q: 'How does AtomicInteger work without locks?', lvl: 'mid', a: 'It uses the CPU\'s compare-and-swap instruction via `Unsafe`/`VarHandle`. Updates read the current value, compute a new one, and CAS it in; if another thread changed the value in between, the CAS fails and the operation retries. The field is volatile for visibility.' },
      { q: 'AtomicLong vs LongAdder?', lvl: 'adv', a: '`AtomicLong` keeps one value; under heavy contention CAS failures and cache-line bouncing make it slow. `LongAdder` stripes the value across cells and sums on read, giving much higher write throughput, but `sum()` is not an atomic snapshot and it uses more memory. Use LongAdder for statistics counters.' },
    ],
    quiz: [
      { q: 'What does `compareAndSet(5, 6)` return if the current value is 7?', o: ['true, value becomes 6', 'false, value stays 7', 'Throws', 'Blocks until value is 5'], a: 1, x: 'CAS fails without writing when the expected value does not match.' },
    ],
  });

  /* ------------------------------------------------------------ locks */
  JU.lesson({
    id: 'locks', mod: 'concurrency', title: 'ReentrantLock & ReadWriteLock',
    sub: 'Timed and interruptible locking, fairness, conditions, and shared read access.',
    alt: 'A lock with an owner and a queue of waiting threads, then many readers sharing a read lock.',
    nodes: {
      lk: N(5, 2.2, 'ReentrantLock\nowner T1 · hold 1', 'stack', 3.8, 2.2),
      t1: N(0, 0, 'T1', 'ref', 2.6, 1.8), t2: N(0, 3.4, 'T2', 'vio', 2.6, 1.8), t3: N(0, 6.8, 'T3', 'vio', 2.6, 1.8),
      r1: N(10.2, 0, 'reader', 'ok', 2.4, 1.6), r2: N(10.2, 2.4, 'reader', 'ok', 2.4, 1.6), w: N(10.2, 4.8, 'writer\nwaits', 'warn', 2.4, 1.6),
    },
    code: `
private final ReentrantLock lock = new ReentrantLock();   // (true) = fair

void update() {
    lock.lock();
    try {
        helper();                         // may lock again: reentrant, hold = 2
    } finally {
        lock.unlock();                    // ALWAYS in finally
    }
}

boolean tryUpdate() throws InterruptedException {
    if (!lock.tryLock(100, TimeUnit.MILLISECONDS)) return false;   // give up
    try { helper(); return true; } finally { lock.unlock(); }
}

private final ReadWriteLock rw = new ReentrantReadWriteLock();
String read()          { rw.readLock().lock();  try { return data; } finally { rw.readLock().unlock(); } }
void write(String v)   { rw.writeLock().lock(); try { data = v; }    finally { rw.writeLock().unlock(); } }`,
    vt: 'Lock state',
    steps: [
      { t: 'lock / try / finally unlock', k: 'code', show: 'lk t1', e: 't1>lk|lock()|ok', hot: 'lk', hl: ['lock.lock();', 'lock.unlock();'],
        p: '`ReentrantLock` does what `synchronized` does (mutual exclusion, same memory semantics), but as an explicit object. You must unlock in `finally`; forgetting it on an exception path leaves the lock held forever.',
        v: { owner: 'T1', holds: '1', queued: '0' } },
      { t: 'Reentrant: hold count', k: 'concept', show: 'lk t1', e: 't1>lk|lock() again|ok', lb: { lk: 'ReentrantLock\nowner T1 · hold 2' }, hl: ['helper();'],
        p: 'The owner can lock again (e.g. a method calling another guarded method). The lock counts holds and is released only when the count returns to zero, so each `lock()` needs its matching `unlock()`.',
        v: { owner: 'T1', holds: '2' } },
      { t: 'Waiters queue up', k: 'deep', show: 'lk t1 t2 t3', e: 't1>lk|owns|ok;t2>lk|parked|dash;t3>lk|parked|dash', ks: { t2: 'warn', t3: 'warn' },
        p: 'Other threads are parked in a FIFO queue managed by `AbstractQueuedSynchronizer` (AQS), the engine behind most `java.util.concurrent` synchronizers. They show as `WAITING`.\n\nBy default the lock is **unfair**: a newly arriving thread may barge ahead of queued ones, which gives better throughput. `new ReentrantLock(true)` is fair but slower.',
        v: { owner: 'T1', queued: 'T2, T3', fair: 'no (default)' } },
      { t: 'What synchronized cannot do', k: 'interview', show: 'lk t1 t2 t3', e: 't1>lk|owns|ok;t2>lk|tryLock(100ms)|dash;t3>lk|lockInterruptibly|dash', hl: ['tryLock(100, TimeUnit.MILLISECONDS)'],
        p: '- `tryLock()` / `tryLock(timeout)`: give up instead of waiting forever (deadlock avoidance).\n- `lockInterruptibly()`: waiting can be cancelled by interrupt.\n- Fairness option.\n- Multiple `Condition`s per lock (`notFull`, `notEmpty`) instead of one wait set.\n\nOtherwise prefer `synchronized`: simpler, cannot forget to unlock, and well optimised.',
        v: { 'tryLock': 'timeout', 'Condition': 'many per lock' } },
      { t: 'Read-write lock', k: 'concept', show: 'r1 r2 w lk', e: 'r1>lk|read lock|ok;r2>lk|read lock|ok;w>lk|write lock waits|dash', lb: { lk: 'ReadWriteLock\n2 readers' }, ks: { lk: 'ok' }, hl: ['readLock().lock()', 'writeLock().lock()'],
        p: '`ReentrantReadWriteLock` lets **many readers** hold the read lock at once, while a writer needs exclusive access. Good for read-heavy data with expensive reads.\n\nIf reads are cheap, the extra bookkeeping can make it slower than a plain lock. `StampedLock` adds **optimistic reads** (validate a stamp instead of locking), the fastest option for read-mostly data, but it is not reentrant.',
        v: { readers: '2 concurrent', writer: 'waits for readers' } },
    ],
    tl: ['Always `unlock()` in `finally`.', 'Reentrant: hold count must return to zero.', 'Adds `tryLock`, timeouts, interruptible waits, fairness, multiple Conditions.', 'Default unfair (faster); fair on request.', 'ReadWriteLock for read-heavy data; StampedLock for optimistic reads.'],
    iq: [
      { q: 'synchronized vs ReentrantLock?', lvl: 'mid', a: 'Both give mutual exclusion, reentrancy and the same memory visibility. ReentrantLock adds tryLock (with timeout), interruptible acquisition, optional fairness, and multiple Condition objects, at the cost of manual unlock in finally. synchronized is simpler and automatically released; use it unless you need those features.' },
      { q: 'What is AQS?', lvl: 'adv', a: '`AbstractQueuedSynchronizer`: a framework with an atomic int state and a FIFO queue of parked threads. ReentrantLock, Semaphore, CountDownLatch, ReentrantReadWriteLock and FutureTask build on it by defining what acquiring and releasing the state means.' },
    ],
    quiz: [
      { q: 'Why must `unlock()` be in a finally block?', o: ['Performance', 'So the lock is released even if the critical section throws', 'The compiler requires it', 'To make it fair'], a: 1, x: 'Otherwise an exception leaves the lock held and every other thread blocks forever.' },
    ],
  });

  /* ------------------------------------------------------------ ConcurrentHashMap */
  const cb = {};
  for (let i = 0; i < 6; i++) cb['b' + i] = [i * 1.8, 0, String(i), 'obj', 1.5, 1.5, 0.35];
  JU.lesson({
    id: 'concurrenthashmap', mod: 'concurrency', title: 'ConcurrentHashMap',
    sub: 'CAS into empty bins, lock only the bin head, and atomic compound operations.',
    alt: 'Two threads writing to different bins in parallel and a third locking a single bin head.',
    nodes: Object.assign({
      tb: [0, -1.7, 'table[] (volatile)', 'txt'],
      tA: [-5.6, -0.8, 'Thread A\nput("x")', 'ref', 3.4, 1.6],
      tB: [-5.6, 3.2, 'Thread B\nput("y")', 'vio', 3.4, 1.6],
      nx: [1 * 1.8, 2.3, '"x"', 'ok', 1.5, 1.8, 0.5],
      ny: [4 * 1.8, 2.3, '"y"', 'ok', 1.5, 1.8, 0.5],
      nz: [4 * 1.8, 4.6, '"z"', 'ok', 1.5, 1.8, 0.5],
      gl: [-5.6, 7.2, 'Hashtable\none lock for all', 'bad', 3.6, 1.8],
    }, cb),
    code: `
ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();

// WRONG: check-then-act race, even on a concurrent map
if (!counts.containsKey(word)) counts.put(word, 1);
else counts.put(word, counts.get(word) + 1);

// RIGHT: atomic per-key operations
counts.merge(word, 1, Integer::sum);
counts.computeIfAbsent(user, u -> new ConcurrentLinkedQueue<>()).add(event);
counts.putIfAbsent("k", 0);

counts.put("k", null);        // NullPointerException: no null keys or values
long n = counts.mappingCount();   // size is an estimate under concurrency`,
    vt: 'Bins',
    steps: [
      { t: 'One big lock does not scale', k: 'concept', show: 'tb b0 b1 b2 b3 b4 b5 tA tB gl', e: 'tA>gl|lock;tB>gl|blocked|bad', hot: 'gl',
        p: '`Hashtable` and `Collections.synchronizedMap` guard every operation with **one** lock: threads touching completely unrelated keys still wait for each other.',
        v: { locking: 'whole map' } },
      { t: 'Empty bin: CAS, no lock', k: 'deep', show: 'tb b0 b1 b2 b3 b4 b5 tA tB nx', e: 'tA>b1|CAS null → node|ok;b1>nx', hot: 'b1',
        p: 'In Java 8+ `ConcurrentHashMap` is a `HashMap`-like table of bins. Inserting into an **empty** bin uses a single CAS: no lock at all.\n\nThe table and node values are accessed with volatile semantics, so **reads never lock**.',
        v: { 'bin 1': 'CAS insert', locks: '0' } },
      { t: 'Different bins in parallel', k: 'concept', show: 'tb b0 b1 b2 b3 b4 b5 tA tB nx ny', e: 'tA>b1|CAS|ok;tB>b4|CAS|ok;b1>nx;b4>ny', hot: 'b1 b4',
        p: 'Thread B inserts into bin 4 at the same moment, with no interaction. Throughput scales with the number of bins and cores.',
        v: { 'bin 1': 'A', 'bin 4': 'B', contention: 'none' } },
      { t: 'Collision: lock just the bin head', k: 'deep', show: 'tb b0 b1 b2 b3 b4 b5 tA tB nx ny nz', e: 'b1>nx;b4>ny;ny>nz|append|hot;tB>ny|synchronized(head)|hot', ks: { ny: 'warn' }, lb: { tB: 'Thread B\nput("z")' }, hot: 'ny',
        p: 'When a bin already has nodes, the writer does `synchronized` on the **first node of that bin** only, then appends or replaces. Other bins remain fully available. Long bins treeify like `HashMap`.\n\nResizing is cooperative: threads that see a resize in progress help move bins.',
        n: 'Java 7 used 16 fixed "segments" (ReentrantLocks). Java 8 replaced them with per-bin locking.', nt: 'notice',
        v: { 'bin 4': 'locked by B', others: 'free' } },
      { t: 'Check-then-act is still a race', k: 'pitfall', show: 'tb b0 b1 b2 b3 b4 b5 tA tB nx', e: 'tA>b1|containsKey → false|bad;tB>b1|containsKey → false|bad', ks: { b1: 'bad' }, lb: { tA: 'Thread A\nput(w, 1)', tB: 'Thread B\nput(w, 1)' }, hl: ['if (!counts.containsKey(word))', 'else counts.put'],
        p: 'Each call is thread-safe, but the **sequence** is not: both threads see "absent", both put 1, one count is lost. Thread-safe collections do not make your compound logic atomic.',
        v: { expected: '2', actual: '1' } },
      { t: 'Use atomic compound methods', k: 'code', show: 'tb b0 b1 b2 b3 b4 b5 tA tB nx', e: 'tA>b1|merge|ok;tB>b1|merge|ok', ks: { b1: 'ok' }, lb: { nx: 'w=2' }, hl: ['counts.merge', 'computeIfAbsent', 'putIfAbsent', 'put("k", null)'],
        p: '`merge`, `compute`, `computeIfAbsent`, `putIfAbsent`, `replace(k, old, new)` run atomically per key. Keep the lambdas short and never touch other keys of the same map inside them.\n\nNo `null` keys or values: `get` returning null must unambiguously mean "absent". `size()` is a moving estimate; iterators are weakly consistent.',
        v: { result: '2', nulls: 'NPE' } },
    ],
    tl: ['Reads are lock-free; empty-bin inserts use CAS.', 'Collisions lock only the bin head node (Java 8+).', 'Compound check-then-act still races; use `merge`/`compute*`/`putIfAbsent`.', 'No null keys or values.', 'Weakly consistent iterators; `size()` approximate.'],
    iq: [
      { q: 'How does ConcurrentHashMap achieve thread safety in Java 8?', lvl: 'adv', a: 'It uses a table of bins accessed with volatile semantics. Reads take no locks. Inserting into an empty bin uses CAS. Modifying a non-empty bin synchronizes on that bin\'s head node only. Size is tracked with LongAdder-style counter cells, and resizing is done cooperatively by multiple threads.' },
      { q: 'Why doesn\'t ConcurrentHashMap allow null keys or values?', lvl: 'mid', a: 'In a concurrent map, `get(k) == null` must mean the key is absent; with null values you could not distinguish absent from present-but-null without a separate `containsKey`, which would race. Doug Lea chose to forbid nulls to keep semantics unambiguous.' },
      { q: 'Hashtable vs synchronizedMap vs ConcurrentHashMap?', lvl: 'core', a: 'Hashtable (legacy) and `Collections.synchronizedMap` lock the entire map on every operation. ConcurrentHashMap allows concurrent reads and writes to different bins, scales far better, has atomic compound methods, and weakly consistent iterators that never throw CME.' },
    ],
    quiz: [
      { q: 'Which increments a per-word counter atomically?', o: ['`m.put(w, m.get(w) + 1)`', '`m.merge(w, 1, Integer::sum)`', '`if (!m.containsKey(w)) m.put(w, 1);`', '`m.putAll(Map.of(w, 1))`'], a: 1, x: 'merge is atomic per key.' },
    ],
  });

  /* ------------------------------------------------------------ ThreadLocal */
  JU.lesson({
    id: 'threadlocal', mod: 'concurrency', title: 'ThreadLocal & thread pools',
    sub: 'Per-thread values, and the data leak you get when pooled threads forget to clean up.',
    alt: 'Two pooled threads each holding their own value; a reused thread leaking the previous user to a new request.',
    nodes: {
      tl: N(4.8, -2.4, 'static ThreadLocal\nCURRENT_USER', 'stack', 3.8, 2),
      p1: N(0, 1, 'pool thread 1\nThreadLocalMap', 'ref', 3.6, 2), p2: N(0, 4.8, 'pool thread 2\nThreadLocalMap', 'vio', 3.6, 2),
      v1: N(5, 1, 'alice', 'ok', 2.6, 1.8), v2: N(5, 4.8, 'bob', 'ok', 2.6, 1.8),
      req: N(9.4, 1, 'request #3\nfor carol', 'warn', 3.2, 2),
    },
    code: `
private static final ThreadLocal<User> CURRENT_USER = new ThreadLocal<>();
private static final ThreadLocal<DateFormat> FMT =
        ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));  // not thread-safe class

void handle(Request r) {
    CURRENT_USER.set(r.user());
    try {
        service.process();             // code deep down calls CURRENT_USER.get()
    } finally {
        CURRENT_USER.remove();         // essential with thread pools
    }
}`,
    vt: 'Values',
    steps: [
      { t: 'One key, a value per thread', k: 'concept', show: 'tl p1 p2 v1 v2', e: 'p1>v1|get()|ok;p2>v2|get()|ok', hl: ['new ThreadLocal<>()', 'CURRENT_USER.set'],
        p: 'Each `Thread` object has a `ThreadLocalMap`. A `ThreadLocal` is just the **key**: `get()` looks up the current thread\'s map. So the same static field yields alice on thread 1 and bob on thread 2, with no synchronization.',
        v: { 'thread 1': 'alice', 'thread 2': 'bob' } },
      { t: 'Typical uses', k: 'concept', show: 'tl p1 p2 v1 v2', e: 'p1>v1;p2>v2', hl: ['withInitial', 'SimpleDateFormat'],
        p: '- Per-request context: current user, tenant, trace id (logging MDC).\n- Transaction and security context in frameworks (Spring\'s `TransactionSynchronizationManager`, `SecurityContextHolder`).\n- One instance per thread of a non-thread-safe object like `SimpleDateFormat` (better: use the immutable `DateTimeFormatter`).',
        v: {} },
      { t: 'Pooled threads are reused', k: 'pitfall', show: 'tl p1 p2 v1 v2 req', e: 'req>p1|runs on|hot;p1>v1|get() → alice!|bad', ks: { v1: 'bad' }, hot: 'v1',
        p: 'Request #1 ran on pool thread 1 and set alice, but never called `remove()`. Request #3, for carol, lands on the same thread. Any code that reads `CURRENT_USER` before it is set sees **alice**.\n\nThat is a security bug: one user\'s data leaking into another\'s request.',
        v: { 'request #3 sees': 'alice (stale!)' } },
      { t: 'And a memory leak', k: 'deep', show: 'tl p1 p2 v1 v2', e: 'p1>v1|strong ref value|bad;p2>v2|strong ref value|bad', ks: { v1: 'bad', v2: 'bad' },
        p: 'Map entries hold the `ThreadLocal` key weakly but the **value strongly**. Pool threads live as long as the application, so values never get collected. In application servers, a value whose class comes from a web app pins that app\'s whole class loader after undeploy: `OutOfMemoryError: Metaspace` after a few redeploys.',
        v: { key: 'weak ref', value: 'strong ref (leaks)' } },
      { t: 'Always remove() in finally', k: 'code', show: 'tl p1 p2 v1 v2 req', e: 'req>p1|runs on|ok', ks: { v1: 'ghost', req: 'ok' }, lb: { v1: 'empty', req: 'request #3\nsets carol' }, hl: ['CURRENT_USER.remove()'],
        p: 'Set at the start of the unit of work, `remove()` in `finally`, every time. Frameworks do this in filters/interceptors for you.\n\n`InheritableThreadLocal` copies values to child threads (not to pool threads, which are created earlier). Java 21 previews **ScopedValue**, an immutable, automatically scoped replacement designed for virtual threads.',
        v: { 'request #3 sees': 'carol' } },
    ],
    tl: ['ThreadLocal = key into the current thread\'s ThreadLocalMap.', 'Great for request context and non-thread-safe helpers.', 'Pool threads are reused: stale values leak across requests.', 'Values are strongly referenced: memory/class-loader leaks.', 'Always `remove()` in `finally`.'],
    iq: [
      { q: 'What problems can ThreadLocal cause with thread pools?', lvl: 'mid', a: 'Threads are reused, so a value not removed after a task is visible to the next task on that thread (data leakage between requests), and values stay strongly reachable for the life of the thread (memory leaks, class-loader leaks in app servers). Always call `remove()` in a finally block.' },
      { q: 'How is ThreadLocal implemented?', lvl: 'adv', a: 'Each Thread has a `ThreadLocalMap` field: an open-addressing hash table keyed by `ThreadLocal` instances held as weak references, with strongly referenced values. `get()` reads `Thread.currentThread().threadLocals` and looks up `this`. Stale entries (collected keys) are cleaned opportunistically during later operations.' },
    ],
    quiz: [
      { q: 'Where is a ThreadLocal\'s value actually stored?', o: ['In the ThreadLocal object', 'In a static global map', 'In the current Thread\'s ThreadLocalMap', 'On the thread\'s stack'], a: 2, x: 'The ThreadLocal is only the key.' },
    ],
  });
})();
