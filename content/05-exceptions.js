(function () {
  const N = JU.N;
  JU.mod({ id: 'exceptions', n: '05', title: 'Exceptions', blurb: 'The Throwable hierarchy, stack unwinding, try-with-resources, suppressed exceptions and finally traps.' });

  /* ------------------------------------------------------------ hierarchy & unwinding */
  JU.lesson({
    id: 'exceptions-unwind', mod: 'exceptions', title: 'Hierarchy & stack unwinding',
    sub: 'Checked vs unchecked, and what the JVM does between throw and catch.',
    alt: 'Four stack frames popping one by one until a matching catch block; the Throwable hierarchy beside them.',
    nodes: {
      ts: N(-0.3, -1.5, 'STACK', 'txt'),
      fMain: N(0, 0, 'main()\ncatch (ISE e)', 'stack', 3.2, 1.8),
      fA: N(0, 2.6, 'a()', 'stack', 3.2, 1.8),
      fB: N(0, 5.2, 'b()', 'stack', 3.2, 1.8),
      fC: N(0, 7.8, 'c()\nthrow', 'stack', 3.2, 1.8),
      ex: N(4.6, 7.8, 'IllegalStateException\n"boom" + stack trace', 'bad', 4, 2),
      th: N(7.2, 0, 'Throwable', 'stack', 3, 1.8),
      er: N(5, 3.2, 'Error\nOOM, StackOverflow', 'bad', 3.4, 1.8),
      exc: N(9.4, 3.2, 'Exception\nchecked', 'warn', 3.2, 1.8),
      rt: N(7.4, 6.4, 'RuntimeException\nunchecked', 'ok', 3.6, 1.8),
      io: N(11.6, 6.4, 'IOException\nchecked', 'warn', 3.2, 1.8),
    },
    code: `
public class Unwind {
    public static void main(String[] args) {
        try {
            a();
        } catch (IllegalStateException e) {
            System.out.println("caught: " + e.getMessage());
            e.printStackTrace();
        }
    }
    static void a() { b(); }
    static void b() { c(); }
    static void c() {
        throw new IllegalStateException("boom");
    }

    // checked exceptions must be declared or handled:
    static String read(Path p) throws IOException {
        return Files.readString(p);
    }
}`,
    vt: 'Unwinding',
    steps: [
      { t: 'The Throwable family', k: 'concept', show: 'th er exc rt io', e: 'er>th|extends;exc>th|extends;rt>exc|extends;io>exc|extends',
        p: 'Everything throwable extends `Throwable`:\n- **Error**: serious JVM problems (`OutOfMemoryError`, `StackOverflowError`). Do not catch these in normal code.\n- **Exception**: conditions a program might handle.\n- **RuntimeException**: a subclass of `Exception` for programming errors (`NullPointerException`, `IllegalArgumentException`).',
        v: { frames: '—' } },
      { t: 'Checked vs unchecked', k: 'interview', show: 'th er exc rt io', e: 'er>th;exc>th;rt>exc;io>exc', hot: 'exc io rt', hl: ['throws IOException'],
        p: '**Checked** exceptions (`Exception` and subclasses, except `RuntimeException`) must be caught or declared with `throws`; the compiler enforces it. `IOException` and `SQLException` are checked.\n\n**Unchecked** exceptions (`RuntimeException`, `Error` and subclasses) need no declaration.\n\nThe JVM does not care: checking is purely a **javac** rule.',
        v: { checked: 'Exception − RuntimeException', unchecked: 'RuntimeException, Error' } },
      { t: 'Calls build up frames', k: 'code', show: 'ts fMain fA fB fC', hl: ['a();', 'static void a()', 'static void b()', 'static void c()'],
        p: '`main` calls `a`, which calls `b`, which calls `c`. Four frames are on the stack. Only `main` has a matching `catch`.',
        v: { frames: 'main → a → b → c' } },
      { t: 'throw: create, then search', k: 'code', show: 'ts fMain fA fB fC ex', e: 'fC>ex|throw|bad', hot: 'ex', hl: ['throw new IllegalStateException'],
        p: '`new IllegalStateException("boom")` captures the **stack trace** in its constructor (`fillInStackTrace`). `throw` then makes the JVM look up the current method\'s **exception table** for a handler covering this bytecode range and type.\n\n`c` has none.',
        v: { frames: 'main → a → b → c', searching: 'c(): no handler' } },
      { t: 'Unwind: pop until a match', k: 'concept', show: 'ts fMain ex', e: 'fMain>ex|catch matches|ok', ks: { ex: 'warn' }, hot: 'fMain', hl: ['catch (IllegalStateException e)', 'caught: '],
        p: 'With no handler, `c`\'s frame is discarded and the search continues in `b`, then `a`, then `main`. Each popped frame is gone: its locals are lost (unless a `finally` ran on the way).\n\n`main`\'s `catch (IllegalStateException e)` matches, so execution resumes there. If nothing matched, the thread would die and the default handler would print the trace.',
        v: { frames: 'main', popped: 'c, b, a', output: 'caught: boom' } },
      { t: 'Exceptions are not free', k: 'deep', show: 'ts fMain ex', e: 'fMain>ex|catch', ks: { ex: 'warn' }, lb: { ex: 'stack trace\nwalk = expensive' },
        p: 'The expensive part is not `throw`, it is **capturing the stack trace** at construction. Using exceptions for normal control flow (e.g. "not found") can be orders of magnitude slower than returning `Optional` or a status.\n\nFor intentionally cheap exceptions, a constructor can disable it: `super(msg, null, false, false)` turns off suppression and the stack trace.',
        n: 'Under heavy repetition HotSpot may throw pre-allocated exceptions without traces (`-XX:-OmitStackTraceInFastThrow` turns this off). That is why some NPEs in logs have no stack trace.', nt: 'notice',
        v: { cost: 'stack walk on construction' } },
    ],
    tl: ['`Throwable` → `Error` | `Exception` → `RuntimeException`.', 'Checked = `Exception` minus `RuntimeException`; enforced only by javac.', 'Throw searches the exception table, popping frames until a handler matches.', 'Stack-trace capture is the costly part; avoid exceptions for control flow.', 'Don\'t catch `Error`/`Throwable` in application code.'],
    iq: [
      { q: 'Checked vs unchecked exceptions: what is the difference and when to use each?', lvl: 'core', a: 'Checked exceptions must be caught or declared; use them for recoverable conditions the caller can reasonably handle (file missing, network down). Unchecked exceptions (RuntimeException) signal programming errors or unrecoverable states (null argument, illegal state). Many modern APIs favour unchecked exceptions because checked ones do not compose well with lambdas.' },
      { q: 'Should you catch Throwable or Error?', lvl: 'mid', a: 'Generally no. Errors like `OutOfMemoryError` or `StackOverflowError` indicate the JVM may be in an inconsistent state. Catching them hides serious problems. Exceptions: top-level handlers in frameworks that log and terminate, or carefully handling `StackOverflowError` in recursive parsers.' },
      { q: 'Why are exceptions expensive?', lvl: 'adv', a: 'Creating one captures the stack trace by walking all frames (`fillInStackTrace`). Throwing and unwinding also prevents some JIT optimisations. Reusing exceptions or disabling stack traces (via the protected 4-arg constructor) reduces the cost, but the best fix is not using exceptions for expected outcomes.' },
    ],
    quiz: [
      { q: 'Which is a checked exception?', o: ['`NullPointerException`', '`IllegalArgumentException`', '`IOException`', '`ArithmeticException`'], a: 2, x: '`IOException` extends `Exception` but not `RuntimeException`.' },
      { q: 'Does this compile?', code: `try {
    doWork();
} catch (Exception e) {
} catch (IOException e) {
}`, o: ['Yes', 'No: IOException is already caught by Exception', 'Yes, but the second catch never runs', 'Only if doWork throws IOException'], a: 1, x: 'A subclass catch after its superclass is unreachable code: compile error. Order catches from specific to general.' },
    ],
  });

  /* ------------------------------------------------------------ try-with-resources */
  JU.lesson({
    id: 'try-with-resources', mod: 'exceptions', title: 'try-with-resources & suppressed',
    sub: 'Reverse-order closing, and how the original exception survives a failing close().',
    alt: 'Two resources opened in order, closed in reverse, with close failures attached as suppressed exceptions.',
    nodes: {
      ra: N(0, 0, 'Res A\nopened 1st', 'ref', 3, 2),
      rb: N(0, 3.6, 'Res B\nopened 2nd', 'ref', 3, 2),
      body: N(4.4, 1.8, 'try body\nthrows ISE', 'bad', 3.2, 2),
      prim: N(8.8, 1.8, 'primary:\n"body failed"', 'bad', 3.4, 2),
      s1: N(8.8, 5.4, 'suppressed:\nclose B', 'warn', 3.4, 1.8),
      s2: N(8.8, 8.6, 'suppressed:\nclose A', 'warn', 3.4, 1.8),
      fin: N(4.4, 8.6, 'finally\nruns last', 'ok', 3.2, 2),
    },
    code: `
class Res implements AutoCloseable {
    private final String name;
    Res(String name) { this.name = name; System.out.println("open " + name); }
    @Override public void close() throws Exception {
        System.out.println("close " + name);
        throw new Exception("close failed: " + name);
    }
}

public class Twr {
    public static void main(String[] args) {
        try (Res a = new Res("A"); Res b = new Res("B")) {
            throw new IllegalStateException("body failed");
        } catch (Exception e) {
            System.out.println(e.getMessage());          // body failed
            for (Throwable s : e.getSuppressed())
                System.out.println("  suppressed: " + s.getMessage());
        } finally {
            System.out.println("finally");
        }
    }
}`,
    vt: 'Console',
    steps: [
      { t: 'Resources open in order', k: 'code', show: 'ra rb', e: 'ra>rb|then', hl: ['try (Res a = new Res("A"); Res b = new Res("B"))'],
        p: 'Anything implementing `AutoCloseable` can be declared in the `try (...)` header. Resources are initialised **left to right**: A, then B. If B\'s constructor threw, A would still be closed.',
        v: { out: 'open A, open B' } },
      { t: 'The body throws', k: 'code', show: 'ra rb body', e: 'rb>body', hot: 'body', hl: ['throw new IllegalStateException("body failed")'],
        p: 'The body throws `IllegalStateException`. Before any `catch` runs, the resources must be closed.',
        v: { out: 'open A, open B', primary: 'body failed' } },
      { t: 'Closed in reverse order', k: 'concept', show: 'ra rb body', e: 'body>rb|close 1st|hot;rb>ra|close 2nd|hot', hot: 'rb ra', hl: ['System.out.println("close " + name)'],
        p: 'Resources close in **reverse** order of opening: B, then A. That matters when one depends on another, like a `ResultSet` on a `Statement` on a `Connection`.',
        v: { out: '… close B, close A' } },
      { t: 'close() failures are suppressed', k: 'deep', show: 'ra rb body prim s1 s2', e: 'body>prim|primary|bad;prim>s1|addSuppressed;s1>s2|addSuppressed', hot: 'prim', hl: ['throw new Exception("close failed: "'],
        p: 'Both `close()` calls throw. The **original** exception stays primary and the close failures are attached with `addSuppressed`.\n\nWith the old `try { } finally { r.close(); }`, an exception from `close()` would replace the body\'s exception and you would lose the real cause.',
        v: { primary: 'body failed', suppressed: '[close B, close A]' } },
      { t: 'Then catch, then finally', k: 'code', show: 'ra rb body prim s1 s2 fin', e: 'prim>s1;s1>s2;prim>fin|after catch|ok', hot: 'fin', hl: ['e.getMessage()', 'e.getSuppressed()', 'System.out.println("finally")'],
        p: 'Your `catch` sees an exception whose resources are already closed, and `getSuppressed()` reveals the close failures. `finally` runs last.\n\nOutput: `open A`, `open B`, `close B`, `close A`, `body failed`, two suppressed lines, `finally`.',
        v: { out: '… body failed, 2 suppressed, finally' } },
      { t: 'Java 9: existing variables', k: 'java17', show: 'ra rb', e: 'ra>rb',
        code: `
BufferedReader reader = Files.newBufferedReader(path);
try (reader) {                     // Java 9: effectively final variable
    return reader.readLine();
}`, hl: ['try (reader)'],
        p: 'Since Java 9 the header can name an existing **effectively final** variable instead of declaring a new one. Handy when the resource is created elsewhere or passed in.',
        v: { java: '9+' } },
    ],
    tl: ['Declare `AutoCloseable` resources in `try (...)`; they always close.', 'Opened left to right, closed right to left.', 'Close failures become suppressed exceptions; the primary is kept.', 'Close happens before `catch` and `finally`.', 'Java 9: `try (existingVar)` for effectively final variables.'],
    iq: [
      { q: 'What are suppressed exceptions?', lvl: 'mid', a: 'When the try body throws and a resource\'s `close()` also throws, try-with-resources keeps the body exception as primary and attaches the close exception via `Throwable.addSuppressed`. You can read them with `getSuppressed()`. This prevents the real cause from being masked.' },
      { q: 'In what order are resources closed?', lvl: 'core', a: 'In reverse order of declaration, after the try block finishes (normally or exceptionally) and before any catch or finally block runs.' },
    ],
    quiz: [
      { q: 'What prints?', code: `try (var a = new R("1"); var b = new R("2")) {
    System.out.print("body ");
}
// R prints "close X " in close()`, o: ['`body close 1 close 2`', '`body close 2 close 1`', '`close 1 close 2 body`', '`body`'], a: 1, x: 'Reverse order of declaration.' },
    ],
  });

  /* ------------------------------------------------------------ finally */
  JU.lesson({
    id: 'finally-traps', mod: 'exceptions', title: 'finally traps & best practices',
    sub: 'Saved return values, swallowed exceptions, and when finally does not run.',
    alt: 'Control flow paths through try and finally blocks.',
    nodes: {
      tr: N(0, 0, 'try\nreturn x (=1)', 'ref', 3.2, 2),
      slot: N(4.6, 0, 'saved return\nvalue = 1', 'vio', 3.2, 2),
      fin: N(0, 3.8, 'finally\nx = 2', 'obj', 3.2, 2),
      out: N(4.6, 3.8, 'caller gets\n1', 'ok', 3.2, 2),
      exc: N(9, 0, 'RuntimeException\n"lost"', 'bad', 3.4, 2),
      r42: N(9, 3.8, 'finally\nreturn 42', 'bad', 3.4, 2),
      exit: N(4.6, 7.6, 'System.exit(0)\nfinally skipped', 'warn', 3.4, 2),
    },
    code: `
static int tricky() {
    int x = 1;
    try {
        return x;          // value 1 is saved now
    } finally {
        x = 2;             // does not change the saved value
    }
}

@SuppressWarnings("finally")
static int worse() {
    try {
        throw new RuntimeException("lost");
    } finally {
        return 42;         // swallows the exception!
    }
}

static void exit() {
    try {
        System.exit(0);
    } finally {
        System.out.println("never printed");
    }
}`,
    vt: 'Results',
    steps: [
      { t: 'finally (almost) always runs', k: 'concept', show: 'tr fin', e: 'tr>fin|always',
        p: '`finally` runs whether the try block completes normally, throws, or executes `return`, `break` or `continue`. javac implements this by **copying the finally code** onto every exit path in the bytecode.',
        v: {} },
      { t: 'The return value is saved first', k: 'pitfall', show: 'tr slot fin out', e: 'tr>slot|store 1;slot>fin|then;fin>out|return saved|ok', hot: 'slot', hl: ['return x;', 'x = 2;'],
        p: '`return x` evaluates `x` (1) and stashes it in a hidden local before running `finally`. Changing `x` to 2 does not affect the stashed value: `tricky()` returns **1**.\n\nFor a reference, the reference is stashed, so mutating the *object* in finally would be visible.',
        v: { 'tricky()': '1' } },
      { t: 'return in finally swallows exceptions', k: 'pitfall', show: 'exc r42 out', e: 'exc>r42|discarded|bad;r42>out', lb: { out: 'caller gets\n42, no error' }, ks: { out: 'warn' }, hot: 'r42', hl: ['throw new RuntimeException("lost")', 'return 42;'],
        p: 'A `return` (or `break`/`continue`) in `finally` **discards** any in-flight exception. `worse()` returns 42 and the `RuntimeException` vanishes without a trace.\n\nThe same happens if `finally` itself throws: the new exception replaces the original. Never return or throw from `finally`.',
        v: { 'worse()': '42, exception lost' } },
      { t: 'When finally does not run', k: 'interview', show: 'tr exit', e: 'tr>exit|halts JVM|bad', hot: 'exit', hl: ['System.exit(0)', 'never printed'],
        p: '- `System.exit` / `Runtime.halt` (exit runs shutdown hooks, but not your finally).\n- The JVM crashes or the process is killed (`kill -9`, power loss).\n- The try block never ends (infinite loop, deadlock).\n- A daemon thread when the JVM exits because only daemons remain.',
        v: { 'exit()': 'prints nothing' } },
      { t: 'Habits that hold up', k: 'concept', show: 'tr fin out', e: 'tr>fin;fin>out', ks: { out: 'ok' }, lb: { out: 'wrap with\ncause' },
        code: `
try {
    repo.save(order);
} catch (SQLException e) {
    // wrap with context, keep the cause
    throw new OrderSaveException("order " + order.id(), e);
}
// multi-catch for identical handling
catch (IOException | TimeoutException e) { retry(e); }`, hl: ['new OrderSaveException', 'IOException | TimeoutException'],
        p: '- Catch the **narrowest** type you can handle.\n- When translating, **pass the cause** so the trace shows the root.\n- Do not log-and-rethrow (double logs); log once at the boundary.\n- Never swallow with an empty catch; at least restore interrupt status for `InterruptedException`.\n- Use multi-catch (`A | B`) for identical handling.',
        v: {} },
    ],
    tl: ['`finally` runs on normal exit, exceptions, `return`, `break`, `continue`.', 'Return values are saved before `finally` runs.', 'Return/throw in `finally` discards the original exception.', '`System.exit`, crashes, kills and endless try blocks skip `finally`.', 'Wrap with cause; catch narrowly; log once.'],
    iq: [
      { q: 'If both try and finally have return statements, which value is returned?', lvl: 'mid', a: 'The one from `finally`. It overrides the try block\'s return and also discards any exception thrown in try. That is why returning from finally is considered a bug.' },
      { q: 'Is there any case where finally does not execute?', lvl: 'core', a: 'Yes: `System.exit()` or `Runtime.halt()`, JVM crash, the OS killing the process, the try block never completing, or daemon threads being abandoned at JVM exit.' },
    ],
    quiz: [
      { q: 'What does `f()` return?', code: `static StringBuilder f() {
    StringBuilder sb = new StringBuilder("a");
    try { return sb; }
    finally { sb.append("b"); }
}`, o: ['`a`', '`ab`', '`b`', 'Compile error'], a: 1, x: 'The saved value is a reference to the same builder; finally mutates the object.' },
    ],
  });
})();
