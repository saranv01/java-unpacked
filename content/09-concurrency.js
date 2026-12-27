(function () {
  const N = JU.N, at = JU.at;
  JU.mod({ id: 'concurrency', n: '09', title: 'Concurrency', blurb: 'Thread states, races, the Java Memory Model, deadlocks, executors, CompletableFuture, CAS and concurrent collections.' });

  /* ------------------------------------------------------------ lifecycle */
  const S = { NEW: at(0, 2), RUN: at(4.4, 2), BLK: at(9.4, -1.8), WAIT: at(9.4, 2), TIMED: at(9.4, 5.8), TERM: at(4.4, 6.4) };
  const tok = (s) => [S[s][0] - 1.5, S[s][1] + 0.5];
  JU.lesson({
    id: 'thread-lifecycle', mod: 'concurrency', title: 'Thread lifecycle',
    sub: 'The six Thread.State values, what moves a thread between them, and interruption.',
    alt: 'A thread token moving between NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING and TERMINATED states.',
    nodes: {
      NEW: [...S.NEW, 'NEW', 'obj', 3, 2], RUN: [...S.RUN, 'RUNNABLE', 'ok', 3.4, 2.2],
      BLK: [...S.BLK, 'BLOCKED\nmonitor', 'bad', 3.4, 2], WAIT: [...S.WAIT, 'WAITING\nwait/join/park', 'warn', 3.6, 2],
      TIMED: [...S.TIMED, 'TIMED_WAITING\nsleep, wait(ms)', 'warn', 3.6, 2], TERM: [...S.TERM, 'TERMINATED', 'ghost', 3.4, 2],
      t: [...tok('NEW'), 'T', 'acc', 1.1, 1.1, 0.6, 0.5],
    },
    code: `
Object lock = new Object();
Thread t = new Thread(() -> {
    synchronized (lock) {                 // BLOCKED while another thread holds lock
        try {
            lock.wait();                  // WAITING (releases lock) until notify
            Thread.sleep(100);            // TIMED_WAITING
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();   // restore the flag
        }
    }
}, "worker");

System.out.println(t.getState());         // NEW
t.start();                                // RUNNABLE   (t.run() would NOT start a thread)
t.join();                                 // main is WAITING until t is TERMINATED`,
    vt: 'worker',
    steps: [
      { t: 'NEW: just an object', k: 'concept', show: 'NEW RUN BLK WAIT TIMED TERM t', hot: 'NEW', hl: ['Thread t = new Thread', 't.getState()'],
        p: '`new Thread(...)` creates a Java object. No OS thread exists yet. `getState()` returns `NEW`.',
        v: { state: 'NEW', 'OS thread': 'none' } },
      { t: 'start() → RUNNABLE', k: 'concept', show: 'NEW RUN BLK WAIT TIMED TERM t', e: 'NEW>RUN|start()|hot', mv: { t: tok('RUN') }, hot: 'RUN', hl: ['t.start()'],
        p: '`start()` asks the OS for a native thread that will call `run()`. The state becomes `RUNNABLE`, which covers both "running on a CPU" and "ready, waiting for a CPU": Java does not distinguish them.\n\n`start()` can be called **once**; a second call throws `IllegalThreadStateException`.',
        n: 'Calling `t.run()` directly just runs the lambda on the **current** thread. A classic interview trick question.', nt: 'pitfall',
        v: { state: 'RUNNABLE', 'OS thread': 'created' } },
      { t: 'BLOCKED on a monitor', k: 'concept', show: 'NEW RUN BLK WAIT TIMED TERM t', e: 'RUN>BLK|enter synchronized|bad;BLK>RUN|lock acquired', mv: { t: tok('BLK') }, hot: 'BLK', hl: ['synchronized (lock)'],
        p: 'If another thread holds `lock`, entering `synchronized (lock)` parks this thread in `BLOCKED` until the monitor is free. Only `synchronized` causes `BLOCKED`; `ReentrantLock` waiting shows up as `WAITING` (it uses `LockSupport.park`).',
        v: { state: 'BLOCKED', waitingFor: 'lock monitor' } },
      { t: 'WAITING: indefinitely', k: 'concept', show: 'NEW RUN BLK WAIT TIMED TERM t', e: 'RUN>WAIT|lock.wait()|hot;WAIT>RUN|notify', mv: { t: tok('WAIT') }, hot: 'WAIT', hl: ['lock.wait()', 't.join()'],
        p: '`Object.wait()`, `Thread.join()` and `LockSupport.park()` (used by locks, queues, futures) put a thread in `WAITING` until another thread acts: `notify`, the joined thread ending, `unpark`.\n\n`wait()` also **releases** the monitor, unlike `sleep`.',
        v: { state: 'WAITING', releases: 'the monitor' } },
      { t: 'TIMED_WAITING', k: 'concept', show: 'NEW RUN BLK WAIT TIMED TERM t', e: 'RUN>TIMED|sleep(100)|hot;TIMED>RUN|timeout', mv: { t: tok('TIMED') }, hot: 'TIMED', hl: ['Thread.sleep(100)'],
        p: 'The timed versions (`sleep(ms)`, `wait(ms)`, `join(ms)`, `parkNanos`) return on their own when the time is up. `sleep` keeps any locks the thread holds.',
        v: { state: 'TIMED_WAITING', holdsLocks: 'yes (sleep)' } },
      { t: 'Interruption is a request', k: 'deep', show: 'NEW RUN BLK WAIT TIMED TERM t', e: 'TIMED>RUN|interrupt()|bad', mv: { t: tok('RUN') }, hot: 'RUN', hl: ['catch (InterruptedException e)', 'interrupt();'],
        p: '`t.interrupt()` sets a flag. Blocking methods (`sleep`, `wait`, `join`, `BlockingQueue.take`) notice it, **clear the flag**, and throw `InterruptedException`. Code that is not blocking must check `Thread.currentThread().isInterrupted()` itself.\n\nIf you cannot rethrow, **restore the flag** with `interrupt()` so callers up the stack can see it. Never swallow it silently.',
        v: { state: 'RUNNABLE', 'interrupt flag': 'restored' } },
      { t: 'TERMINATED', k: 'concept', show: 'NEW RUN BLK WAIT TIMED TERM t', e: 'RUN>TERM|run() returns', mv: { t: tok('TERM') }, hot: 'TERM', hl: ['t.join()'],
        p: 'When `run()` returns or throws, the thread is `TERMINATED` and cannot be restarted. An uncaught exception goes to the thread\'s `UncaughtExceptionHandler` (default: print the stack trace).\n\nThe JVM exits when all **non-daemon** threads have terminated; daemon threads are abandoned mid-flight.',
        v: { state: 'TERMINATED', restartable: 'no' } },
    ],
    tl: ['States: NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED.', '`start()` creates the thread; `run()` just calls the method.', 'BLOCKED only for `synchronized` monitors; locks park as WAITING.', '`wait()` releases the monitor; `sleep()` does not.', 'Interrupt = cooperative flag; restore it if you catch InterruptedException.'],
    iq: [
      { q: 'Difference between start() and run()?', lvl: 'core', a: '`start()` creates a new OS thread which then calls `run()`. Calling `run()` directly executes it synchronously on the current thread, with no concurrency. `start()` may only be called once per Thread object.' },
      { q: 'Difference between sleep() and wait()?', lvl: 'core', a: '`sleep` is a static Thread method that pauses the current thread and keeps any monitors it holds. `wait` is an Object method that must be called while holding that object\'s monitor; it releases the monitor and waits for `notify`/`notifyAll`, a timeout or an interrupt.' },
      { q: 'How should you handle InterruptedException?', lvl: 'mid', a: 'Propagate it if you can (declare `throws`). If not, restore the interrupt status with `Thread.currentThread().interrupt()` and exit or wind down promptly. Swallowing it hides cancellation requests from code higher up, e.g. executor shutdown.' },
    ],
    quiz: [
      { q: 'What does this print?', code: `Thread t = new Thread(() -> System.out.print(Thread.currentThread().getName()));
t.setName("worker");
t.run();`, o: ['`worker`', '`main`', 'Nothing', 'IllegalThreadStateException'], a: 1, x: '`run()` executes on the calling thread, which is main.' },
      { q: 'A thread waiting for a ReentrantLock is in which state?', o: ['BLOCKED', 'WAITING (or TIMED_WAITING)', 'RUNNABLE', 'NEW'], a: 1, x: 'j.u.c. locks park threads with LockSupport, which shows as WAITING.' },
    ],
  });

  /* ------------------------------------------------------------ race & synchronized */
  JU.lesson({
    id: 'race-synchronized', mod: 'concurrency', title: 'Race conditions & synchronized',
    sub: 'Why count++ loses updates, and how monitors give mutual exclusion plus visibility.',
    alt: 'Two threads reading and writing a shared counter, then taking turns through a monitor.',
    nodes: {
      tA: N(0, 0, 'Thread A\nreg = ?', 'ref', 3.2, 2),
      tB: N(0, 4.6, 'Thread B\nreg = ?', 'vio', 3.2, 2),
      cnt: N(5, 2.3, 'count\n= 0', 'obj', 3, 2),
      mon: N(9.8, 2.3, 'monitor\nowner: none', 'stack', 3.4, 2),
    },
    code: `
class Counter {
    private int count = 0;
    private final Object lock = new Object();

    void incrementUnsafe() { count++; }          // read, add, write

    void increment() {
        synchronized (lock) {                    // one thread at a time
            count++;
        }
    }
    synchronized int get() { return count; }     // locks 'this'
    static synchronized void util() { }          // locks Counter.class
}`,
    vt: 'Interleaving',
    steps: [
      { t: 'count++ is three steps', k: 'deep', show: 'tA tB cnt', hl: ['getfield', 'iadd', 'putfield'],
        code: `
// count++ compiles to:
aload_0
dup
getfield  count     // 1. read
iconst_1
iadd                // 2. add
putfield  count     // 3. write`,
        p: '`count++` looks atomic but is a **read-modify-write**: load the field, add one, store it back. Another thread can run between any of those steps.',
        v: { count: '0', A: '—', B: '—' } },
      { t: 'A reads 0', k: 'code', show: 'tA tB cnt', e: 'cnt>tA|read 0|ref', lb: { tA: 'Thread A\nreg = 0' }, hot: 'tA', hl: ['void incrementUnsafe'],
        p: 'Thread A reads `count` (0) into a register and is about to add one.',
        v: { count: '0', 'A reg': '0', 'B reg': '—' } },
      { t: 'B reads 0 too', k: 'pitfall', show: 'tA tB cnt', e: 'cnt>tA|read 0|ref;cnt>tB|read 0|ref', lb: { tA: 'Thread A\nreg = 0', tB: 'Thread B\nreg = 0' }, hot: 'tB', hl: ['void incrementUnsafe'],
        p: 'Before A writes, the scheduler runs B (or B runs on another core at the same moment). B also reads 0. Both threads now hold the same stale value.',
        v: { count: '0', 'A reg': '0', 'B reg': '0' } },
      { t: 'Lost update', k: 'pitfall', show: 'tA tB cnt', e: 'tA>cnt|write 1|bad;tB>cnt|write 1|bad', lb: { tA: 'Thread A\nreg = 1', tB: 'Thread B\nreg = 1', cnt: 'count\n= 1 (!)' }, ks: { cnt: 'bad' }, hot: 'cnt',
        p: 'Both add one and write 1. Two increments, final value **1**. Run 1,000,000 increments on two threads and you typically get far less than 2,000,000, different every run.\n\nThat is a **race condition**: the result depends on timing.',
        v: { count: '1', expected: '2' } },
      { t: 'synchronized: one at a time', k: 'concept', show: 'tA tB cnt mon', e: 'tA>mon|acquire|ok;tB>mon|BLOCKED|bad;tA>cnt|read·add·write|ok', lb: { mon: 'monitor\nowner: A', tA: 'Thread A\nin critical section', tB: 'Thread B\nwaiting', cnt: 'count\n= 1' }, ks: { cnt: 'obj' }, hot: 'mon', hl: ['synchronized (lock)..count++;'],
        p: 'Every object has a **monitor**. `synchronized (lock)` acquires it; only one thread can own it. B blocks until A exits the block. The whole read-add-write is now **atomic** with respect to other code locking the same object.\n\nLock on a `private final` object so outside code cannot interfere with your lock.',
        v: { owner: 'A', B: 'BLOCKED', count: '1' } },
      { t: 'Release, then B sees the write', k: 'deep', show: 'tA tB cnt mon', e: 'tB>mon|acquire|ok;tB>cnt|read 1, write 2|ok', lb: { mon: 'monitor\nowner: B', tA: 'Thread A\ndone', tB: 'Thread B\nin critical section', cnt: 'count\n= 2' }, ks: { cnt: 'ok' }, hot: 'cnt', hl: ['synchronized int get()', 'static synchronized'],
        p: 'Exiting the block releases the monitor, and the release **happens-before** the next acquire of the same monitor. So B is guaranteed to see A\'s write and correctly produces 2.\n\nThat is why `get()` must synchronize too: without it, a reader has no visibility guarantee. Monitors are **reentrant** (the owner can re-enter). `static synchronized` locks the `Class` object, a different lock from instance methods.',
        v: { owner: 'B', count: '2', visibility: 'guaranteed' } },
    ],
    tl: ['`count++` is read-modify-write; not atomic.', 'Races produce lost updates and timing-dependent results.', '`synchronized` = mutual exclusion + visibility (unlock happens-before lock).', 'Instance sync locks `this`; static sync locks the `Class`.', 'Readers need the same lock; prefer private final lock objects.'],
    iq: [
      { q: 'What does synchronized guarantee?', lvl: 'core', a: 'Mutual exclusion: only one thread at a time executes code guarded by the same monitor. Visibility and ordering: everything a thread did before releasing a monitor is visible to the next thread that acquires it (happens-before). Monitors are reentrant.' },
      { q: 'Difference between a synchronized instance method and a synchronized static method?', lvl: 'core', a: 'An instance method locks `this`; a static method locks the `Class` object. They are different monitors, so a thread in a static synchronized method does not block threads in instance synchronized methods of the same class.' },
      { q: 'Why is `count++` not thread-safe even on a volatile field?', lvl: 'mid', a: 'Volatile guarantees visibility of each read and write, but `count++` is three separate operations. Two threads can read the same value and both write value+1. Use synchronized, `AtomicInteger.incrementAndGet()` or `LongAdder`.' },
    ],
    quiz: [
      { q: 'Two threads each call `incrementUnsafe()` 1,000 times. Possible final values?', o: ['Exactly 2000', 'Anything from 2 to 2000', 'Exactly 1000', 'Always less than 1000'], a: 1, x: 'In theory interleavings can lose almost all updates; in practice you usually see something below 2000.' },
    ],
  });

  /* ------------------------------------------------------------ JMM & volatile */
  JU.lesson({
    id: 'jmm-volatile', mod: 'concurrency', title: 'The Java Memory Model & volatile',
    sub: 'Visibility, reordering, happens-before, and why double-checked locking needs volatile.',
    alt: 'Two CPU cores with private caches above shared memory; a flag update stuck in one cache.',
    nodes: {
      c1: N(0, 0, 'Core 1\nstop()', 'stack', 3.2, 1.8), c2: N(6.4, 0, 'Core 2\nwhile (running)', 'stack', 3.4, 1.8),
      k1: N(0, 3.2, 'cache / registers\nrunning = true', 'obj', 3.4, 1.8), k2: N(6.4, 3.2, 'cache / registers\nrunning = true', 'obj', 3.4, 1.8),
      mem: N(3.2, 6.8, 'main memory\nrunning = true', 'vio', 3.6, 2),
    },
    code: `
class Worker {
    private boolean running = true;          // fix: private volatile boolean running
    void stop() { running = false; }         // called by thread 1
    void loop() {                            // runs on thread 2
        while (running) {
            // busy work, no synchronization
        }
    }
}`,
    vt: 'running',
    steps: [
      { t: 'Each core has its own view', k: 'concept', show: 'c1 c2 k1 k2 mem', e: 'c1>k1;c2>k2;k1>mem|eventually|dash;k2>mem|eventually|dash', hl: ['private boolean running'],
        p: 'Hardware has per-core caches and store buffers; the JIT keeps values in registers and reorders instructions. Without synchronization, the Java Memory Model gives **no guarantee** when (or whether) one thread sees another\'s write.',
        v: { 'core 1 sees': 'true', 'core 2 sees': 'true' } },
      { t: 'The write goes unseen', k: 'pitfall', show: 'c1 c2 k1 k2 mem', e: 'c1>k1|running = false|hot;c2>k2|reads true|bad', lb: { k1: 'cache / registers\nrunning = false' }, ks: { k2: 'bad' }, hot: 'k2', hl: ['running = false', 'while (running)'],
        p: 'Thread 1 sets `running = false`. Thread 2 may never notice. Worse, since nothing in the loop body synchronizes, the JIT may legally **hoist** the read out of the loop: `if (running) while (true) { }`.\n\nThe program hangs forever, often only in production, after the method gets JIT-compiled.',
        v: { 'core 1 sees': 'false', 'core 2 sees': 'true (forever?)' } },
      { t: 'volatile: visibility', k: 'concept', show: 'c1 c2 k1 k2 mem', e: 'c1>mem|volatile write|ok;mem>c2|volatile read|ok', lb: { k1: 'cache / registers\nrunning = false', k2: 'cache / registers\nrunning = false', mem: 'main memory\nrunning = false' }, ks: { k2: 'ok', mem: 'ok' }, hot: 'mem', hl: ['volatile boolean running'],
        p: 'Declare it `volatile`. Every read of a volatile field must see the most recent write by any thread, and the JIT may not cache it in a register or hoist it. The loop now stops promptly.\n\n(Under the hood: memory barriers; on x86 mostly a fence after volatile stores.)',
        v: { 'core 1 sees': 'false', 'core 2 sees': 'false' } },
      { t: 'happens-before', k: 'interview', show: 'c1 c2 k1 k2 mem', e: 'c1>mem|hb;mem>c2|hb', ks: { mem: 'ok' },
        p: 'The JMM defines **happens-before**: if A hb B, then B sees everything A did. The main edges:\n- program order within one thread;\n- unlock of a monitor → later lock of the same monitor;\n- volatile write → later read of that variable;\n- `Thread.start()` → actions in the started thread; thread actions → `join()` returning;\n- end of a constructor → `final` field reads (safe publication of immutable objects).\n\nA volatile write also publishes **all** earlier writes of that thread.',
        v: { rule: 'write → read of same volatile' } },
      { t: 'volatile is not atomic', k: 'pitfall', show: 'c1 c2 mem', e: 'c1>mem|read 5 → write 6|bad;c2>mem|read 5 → write 6|bad', lb: { mem: 'volatile int count\n= 6 (lost one)' }, ks: { mem: 'bad' },
        p: '`volatile int count; count++` still races: two threads can both read 5 and both write 6. Volatile fixes **visibility and ordering**, not compound actions.\n\nUse `volatile` for flags and published references written by one thread; use `AtomicInteger`, `LongAdder` or locks for read-modify-write.',
        v: { 'good for': 'flags, publication', 'not for': 'count++' } },
      { t: 'Double-checked locking', k: 'deep', show: 'c1 c2 mem', e: 'c1>mem|publish|ok;mem>c2|sees fully built|ok', lb: { mem: 'instance\nvolatile' }, ks: { mem: 'ok' },
        code: `
class Config {
    private static volatile Config instance;      // volatile is essential
    static Config get() {
        Config c = instance;                      // one volatile read on the fast path
        if (c == null) {
            synchronized (Config.class) {
                c = instance;
                if (c == null) instance = c = new Config();
            }
        }
        return c;
    }
}`, hl: ['private static volatile', 'if (c == null) instance = c = new Config()'],
        p: '`instance = new Config()` is allocate, construct, assign; without `volatile` the assignment can be **reordered** before the constructor finishes. Another thread on the fast path (no lock) could see a non-null reference to a half-built object.\n\n`volatile` forbids that reordering. Simpler alternatives: an enum singleton or the holder-class idiom.',
        v: { 'without volatile': 'may see half-built object', 'with volatile': 'safe' } },
    ],
    tl: ['Without happens-before, other threads may never see a write.', 'JIT can hoist non-volatile reads out of loops.', '`volatile`: visibility + no reordering across it; not atomicity.', 'Key hb edges: unlock→lock, volatile write→read, start, join, final fields.', 'Double-checked locking requires `volatile` (or use holder/enum).'],
    iq: [
      { q: 'What does volatile do?', lvl: 'mid', a: 'Guarantees that reads see the latest write from any thread (visibility) and prevents reordering of reads/writes across the volatile access (ordering). A volatile write happens-before every subsequent read of that variable. It does not make compound operations like `x++` atomic.' },
      { q: 'What is happens-before?', lvl: 'adv', a: 'The JMM\'s ordering relation: if action A happens-before B, B is guaranteed to see A\'s effects. It is established by program order, monitor unlock/lock pairs, volatile write/read pairs, thread start and join, final field semantics, and transitively. Data races are accesses to shared variables not ordered by happens-before.' },
      { q: 'Why is double-checked locking broken without volatile?', lvl: 'adv', a: 'Object creation and assigning the reference can be reordered, so another thread may see a non-null reference before the constructor\'s writes are visible, and use a partially initialised object. Making the field volatile adds the needed ordering.' },
    ],
    quiz: [
      { q: 'Which is safe without additional synchronization?', o: ['`volatile int c; c++` from many threads', '`volatile boolean stop` set by one thread, read in a loop by another', 'A non-volatile boolean stop flag', '`long` writes on 32-bit JVM without volatile'], a: 1, x: 'A single writer setting a volatile flag is the textbook use case.' },
    ],
  });

  /* ------------------------------------------------------------ deadlock */
  JU.lesson({
    id: 'deadlock', mod: 'concurrency', title: 'Deadlock',
    sub: 'Two threads, two locks, opposite order. How to spot it and how to design it away.',
    alt: 'Two threads each holding one lock and waiting for the other, forming a cycle.',
    nodes: {
      t1: N(0, 0, 'Thread 1\ntransfer(a, b)', 'ref', 3.4, 2), t2: N(0, 5.2, 'Thread 2\ntransfer(b, a)', 'vio', 3.4, 2),
      la: N(5.4, 0, 'lock: a', 'stack', 2.8, 2), lb: N(5.4, 5.2, 'lock: b', 'stack', 2.8, 2),
      dump: N(10, 2.6, 'jstack:\nFound 1 deadlock', 'bad', 3.6, 2),
    },
    code: `
void transfer(Account from, Account to, int amount) {
    synchronized (from) {                 // T1 locks a     T2 locks b
        synchronized (to) {               // T1 wants b     T2 wants a  -> stuck
            from.debit(amount);
            to.credit(amount);
        }
    }
}
// Thread 1: transfer(a, b, 10)      Thread 2: transfer(b, a, 20)`,
    vt: 'Locks',
    steps: [
      { t: 'Two threads, two locks', k: 'concept', show: 't1 t2 la lb', hl: ['void transfer'],
        p: '`transfer` locks the source account, then the destination. Thread 1 moves money a → b while Thread 2 moves b → a.',
        v: { 'a held by': '—', 'b held by': '—' } },
      { t: 'Each takes its first lock', k: 'code', show: 't1 t2 la lb', e: 't1>la|holds|ok;t2>lb|holds|ok', hot: 'la lb', hl: ['synchronized (from)'],
        p: 'Thread 1 acquires `a`. At the same time Thread 2 acquires `b`. So far so good.',
        v: { 'a held by': 'T1', 'b held by': 'T2' } },
      { t: 'Each waits for the other', k: 'pitfall', show: 't1 t2 la lb', e: 't1>la|holds|ok;t2>lb|holds|ok;t1>lb|wants|bad;t2>la|wants|bad', ks: { t1: 'bad', t2: 'bad' }, hl: ['synchronized (to)'],
        p: 'Thread 1 now needs `b` (held by T2); Thread 2 needs `a` (held by T1). A **cycle** in the wait-for graph: neither can proceed, ever. Both threads sit in `BLOCKED` with no CPU use.\n\n`synchronized` has no timeout, so there is no way out without restarting.',
        v: { T1: 'BLOCKED on b', T2: 'BLOCKED on a', progress: 'none' } },
      { t: 'Detecting it', k: 'interview', show: 't1 t2 la lb dump', e: 't1>la;t2>lb;t1>lb|wants|bad;t2>la|wants|bad;dump>t1|reports', ks: { t1: 'bad', t2: 'bad' }, hot: 'dump',
        p: 'Take a thread dump: `jstack <pid>`, `jcmd <pid> Thread.print`, or `kill -3`. The JVM prints "Found one Java-level deadlock" with the cycle. Programmatically: `ThreadMXBean.findDeadlockedThreads()`.\n\nDeadlock needs four conditions (Coffman): mutual exclusion, hold-and-wait, no preemption, circular wait. Break any one.',
        v: { tool: 'jstack / jcmd Thread.print' } },
      { t: 'Fix: a global lock order', k: 'code', show: 't1 t2 la lb', e: 't1>la|1st|ok;t2>la|1st (waits)|dash;t1>lb|2nd|ok', ks: { t1: 'ok', t2: 'obj' },
        code: `
void transfer(Account from, Account to, int amount) {
    Account first  = from.id() < to.id() ? from : to;    // always lock lower id first
    Account second = first == from ? to : from;
    synchronized (first) {
        synchronized (second) {
            from.debit(amount);
            to.credit(amount);
        }
    }
}`, hl: ['Account first', 'synchronized (first)', 'synchronized (second)'],
        p: 'If every thread acquires locks in the **same global order** (here by account id), a cycle is impossible: both threads go for `a` first, one waits, the other finishes and releases both.\n\nThis breaks the circular-wait condition.',
        v: { order: 'by id', deadlock: 'impossible' } },
      { t: 'Fix: tryLock with timeout', k: 'code', show: 't1 t2 la lb', e: 't1>la|holds;t1>lb|tryLock(50ms)|dash', ks: { t1: 'warn' },
        code: `
if (from.lock.tryLock(50, MILLISECONDS)) {
    try {
        if (to.lock.tryLock(50, MILLISECONDS)) {
            try { move(from, to, amount); return true; }
            finally { to.lock.unlock(); }
        }
    } finally { from.lock.unlock(); }
}
return false;   // back off (with jitter) and retry`, hl: ['tryLock(50, MILLISECONDS)', 'return false'],
        p: '`ReentrantLock.tryLock(timeout)` gives up instead of waiting forever, breaking **no preemption**. Back off with random jitter before retrying, or two polite threads can **livelock**: both keep retrying in lockstep without progress.',
        v: { strategy: 'timeout + backoff', risk: 'livelock without jitter' } },
    ],
    tl: ['Deadlock = cycle of threads each holding a lock the next one wants.', 'Coffman: mutual exclusion, hold-and-wait, no preemption, circular wait.', 'Detect with `jstack`/`jcmd Thread.print`/`ThreadMXBean`.', 'Prevent with a global lock order or `tryLock` with timeout.', 'Watch for livelock and starvation too.'],
    iq: [
      { q: 'How do you prevent deadlocks?', lvl: 'mid', a: 'Acquire locks in a consistent global order; hold as few locks as possible for as short as possible; avoid calling unknown code (callbacks) while holding a lock; use `tryLock` with timeouts and back off; prefer higher-level concurrency utilities that avoid explicit nested locking.' },
      { q: 'Deadlock vs livelock vs starvation?', lvl: 'mid', a: 'Deadlock: threads block forever waiting on each other. Livelock: threads keep changing state in response to each other (e.g. retrying) but make no progress. Starvation: a thread never gets the resource because others keep winning (unfair locks, priority issues).' },
    ],
    quiz: [
      { q: 'Which change removes the deadlock risk in `transfer(from, to)`?', o: ['Make the method static', 'Lock both accounts in a consistent order (e.g. by id)', 'Add volatile to balance', 'Call Thread.yield() between locks'], a: 1, x: 'Consistent ordering removes circular wait.' },
    ],
  });

  /* ------------------------------------------------------------ producer-consumer */
  const qc = (i) => [...at(4.6 + i * 1.7, 2), '', 'ghost', 1.5, 1.4, 0.4];
  JU.lesson({
    id: 'producer-consumer', mod: 'concurrency', title: 'Producer-consumer: wait/notify → BlockingQueue',
    sub: 'Guarded waits, spurious wakeups, notifyAll, and the queue that does it for you.',
    alt: 'A producer and consumer around a three-slot bounded queue; the producer blocks when it is full.',
    nodes: {
      prod: N(0, 1.6, 'Producer', 'ref', 3.2, 2.2), cons: N(10.4, 1.6, 'Consumer', 'vio', 3.2, 2.2),
      q0: qc(0), q1: qc(1), q2: qc(2),
      tq: [...at(4.4, 0.4), 'capacity 3', 'txt'],
    },
    code: `
BlockingQueue<Job> queue = new ArrayBlockingQueue<>(3);

queue.put(job);          // producer: blocks while full
Job j = queue.take();    // consumer: blocks while empty

// What put/take do, written by hand:
class BoundedBuffer {
    private final Deque<Job> items = new ArrayDeque<>();
    private static final int CAPACITY = 3;

    synchronized void put(Job j) throws InterruptedException {
        while (items.size() == CAPACITY) wait();    // while, not if!
        items.add(j);
        notifyAll();
    }
    synchronized Job take() throws InterruptedException {
        while (items.isEmpty()) wait();
        Job j = items.remove();
        notifyAll();
        return j;
    }
}`,
    vt: 'Buffer',
    steps: [
      { t: 'A bounded buffer between threads', k: 'concept', show: 'prod cons q0 q1 q2 tq', e: 'prod>q0|put;q2>cons|take', hl: ['new ArrayBlockingQueue<>(3)'],
        p: 'Producers create work, consumers process it, a **bounded** queue sits between them. The bound gives **backpressure**: a fast producer is slowed down instead of filling memory.',
        v: { size: '0 / 3', producer: 'RUNNABLE', consumer: 'RUNNABLE' } },
      { t: 'Producer fills it', k: 'code', show: 'prod cons q0 q1 q2 tq', e: 'prod>q2|put', ks: { q0: 'ok', q1: 'ok', q2: 'ok' }, lb: { q0: 'J1', q1: 'J2', q2: 'J3' }, hl: ['items.add(j)'],
        p: 'Three `put`s succeed immediately. The buffer is full.',
        v: { size: '3 / 3', producer: 'RUNNABLE', consumer: 'busy' } },
      { t: 'Full: producer waits', k: 'concept', show: 'prod cons q0 q1 q2 tq', e: 'prod>q2|wait()|bad', ks: { q0: 'ok', q1: 'ok', q2: 'ok', prod: 'warn' }, lb: { q0: 'J1', q1: 'J2', q2: 'J3', prod: 'Producer\nWAITING' }, hot: 'prod', hl: ['while (items.size() == CAPACITY) wait()'],
        p: 'The fourth `put` sees a full buffer and calls `wait()`, which **atomically releases the monitor** and suspends the thread. Releasing matters: otherwise no consumer could ever enter `take()`.\n\n`wait`/`notify` must be called while holding the object\'s monitor, or you get `IllegalMonitorStateException`.',
        v: { size: '3 / 3', producer: 'WAITING (monitor released)' } },
      { t: 'Consumer takes, notifies', k: 'concept', show: 'prod cons q0 q1 q2 tq', e: 'q0>cons|take J1|ok;cons>prod|notifyAll|hot', ks: { q1: 'ok', q2: 'ok', q0: 'ghost' }, lb: { q0: '', q1: 'J2', q2: 'J3' }, hot: 'cons', hl: ['Job j = items.remove()', 'notifyAll();'],
        p: 'The consumer removes J1 and calls `notifyAll()`. The producer wakes up, but must **re-acquire the monitor** before `wait()` returns, and only then re-checks the condition.',
        v: { size: '2 / 3', producer: 'woken, re-acquiring', consumer: 'RUNNABLE' } },
      { t: 'while, not if', k: 'pitfall', show: 'prod cons q0 q1 q2 tq', e: 'prod>q0|re-check, put J4|ok', ks: { q0: 'ok', q1: 'ok', q2: 'ok', prod: 'ref' }, lb: { q0: 'J4', q1: 'J2', q2: 'J3', prod: 'Producer' }, hl: ['while (items.size() == CAPACITY)', 'while (items.isEmpty())'],
        p: 'Always wait in a **loop**. Between the notify and re-acquiring the lock, another producer may have filled the slot; and threads can wake up **spuriously** with no notify at all. An `if` would add to a full buffer.\n\nPrefer `notifyAll`: with `notify` and mixed waiters you can wake the wrong kind of thread (a producer waking a producer) and stall.',
        v: { size: '3 / 3', rule: 'guarded wait in a while loop' } },
      { t: 'Just use BlockingQueue', k: 'tip', show: 'prod cons q0 q1 q2 tq', e: 'prod>q0|put();q2>cons|take()', ks: { q0: 'ok', q1: 'ok', q2: 'ok' }, lb: { q0: 'J4', q1: 'J2', q2: 'J3' }, hl: ['queue.put(job)', 'queue.take()'],
        p: '`java.util.concurrent` has this built in, correct and faster (two conditions, no thundering herd):\n- `ArrayBlockingQueue`: bounded, array-backed.\n- `LinkedBlockingQueue`: optionally bounded (default unbounded!).\n- `SynchronousQueue`: zero capacity, direct hand-off.\n- `put`/`take` block; `offer(e, timeout)`/`poll(timeout)` give up.\n\nTo stop consumers cleanly, send a **poison pill** item or interrupt them.',
        v: { recommended: 'ArrayBlockingQueue', shutdown: 'poison pill / interrupt' } },
    ],
    tl: ['Bounded queues give backpressure.', '`wait()` releases the monitor; must hold it to call `wait`/`notify`.', 'Always wait in a `while` loop (spurious wakeups, stolen conditions).', 'Prefer `notifyAll` over `notify` for mixed waiters.', 'In practice use `BlockingQueue` (`put`/`take`).'],
    iq: [
      { q: 'Why must wait() be called in a loop?', lvl: 'mid', a: 'Because of spurious wakeups (allowed by the spec) and because the condition may no longer hold when the thread re-acquires the monitor: another thread may have changed it between the notify and the wakeup. The loop re-checks the condition before proceeding.' },
      { q: 'How would you implement a producer-consumer in modern Java?', lvl: 'core', a: 'With a `BlockingQueue` such as `ArrayBlockingQueue`: producers call `put`, consumers call `take`; both block as needed. Run producers and consumers in an `ExecutorService`, and shut down with a poison pill or interruption.' },
    ],
    quiz: [
      { q: 'What happens if you call `obj.wait()` without holding `obj`\'s monitor?', o: ['It waits normally', 'IllegalMonitorStateException', 'Deadlock', 'Compile error'], a: 1, x: 'wait/notify require owning the monitor.' },
    ],
  });
})();
