(function () {
  const N = JU.N;
  JU.mod({ id: 'jvm', n: '01', title: 'JVM Foundations', blurb: 'What happens between `javac` and a running program: bytecode, class loaders, memory areas and the JIT.' });

  /* ------------------------------------------------------------ 1 */
  JU.lesson({
    id: 'jvm-pipeline', mod: 'jvm', title: 'From .java to running code',
    sub: 'javac, bytecode, the JVM, and why the same .class runs everywhere.',
    alt: 'Pipeline: source file, javac, class file, class loader, interpreter, JIT compiler and CPU.',
    nodes: {
      src: N(0, 0, 'Hello.java\nsource text', 'obj', 3, 2),
      javac: N(3.4, 0, 'javac\ncompiler', 'stack', 3, 2),
      cls: N(6.8, 0, 'Hello.class\nbytecode', 'ref', 3, 2),
      win: N(0, 3.6, 'JVM\nWindows x64', 'obj', 3, 2),
      lin: N(3.4, 3.6, 'JVM\nLinux arm64', 'obj', 3, 2),
      mac: N(6.8, 3.6, 'JVM\nmacOS', 'obj', 3, 2),
      loader: N(0, 3.6, 'ClassLoader\nload + verify', 'obj', 3, 2),
      interp: N(3.4, 3.6, 'Interpreter\nbytecode → run', 'obj', 3, 2),
      jit: N(6.8, 3.6, 'JIT\nC1 / C2', 'hot', 3, 2),
      cpu: N(3.4, 7.2, 'CPU\nmachine code', 'stack', 3, 2),
    },
    code: `
// Hello.java
public class Hello {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 0; i < 100_000; i++) {
            sum += i;
        }
        System.out.println(sum);
    }
}`,
    vt: 'Where we are',
    steps: [
      { t: 'You write source', k: 'concept', show: 'src', hl: ['public class Hello..System.out'],
        p: 'Java source is plain text in a `.java` file. One public top-level class per file, and the file name must match it.\n\nNothing here can run yet: a CPU cannot read Java.',
        v: { artifact: 'Hello.java', format: 'text', 'read by': 'humans' } },
      { t: 'javac compiles to bytecode', k: 'concept', show: 'src javac cls', e: 'src>javac;javac>cls|compile', hl: ['int sum..sum += i'],
        p: '`javac` checks types and turns source into **bytecode**: compact instructions for a virtual stack machine, stored in `Hello.class`.\n\n`javac` does very little optimisation. The heavy lifting happens later, at run time.',
        n: 'One `.class` file per class, including nested and anonymous ones (`Outer$Inner.class`, `Outer$1.class`).',
        v: { artifact: 'Hello.class', format: 'bytecode', 'read by': 'the JVM' } },
      { t: 'Peek at the bytecode', k: 'code', show: 'src javac cls', e: 'src>javac;javac>cls|compile', hl: ['4: iload_2..17: goto'],
        code: `
$ javac Hello.java && javap -c Hello
public static void main(java.lang.String[]);
  Code:
     0: iconst_0          // push 0
     1: istore_1          // sum = 0
     2: iconst_0
     3: istore_2          // i = 0
     4: iload_2
     5: ldc     #7        // int 100000
     7: if_icmpge 20      // i >= 100000 ? exit loop
    10: iload_1
    11: iload_2
    12: iadd              // sum + i
    13: istore_1
    14: iinc    2, 1      // i++
    17: goto    4
    20: getstatic #13     // System.out
    23: iload_1
    24: invokevirtual #19 // println(int)
    27: return`,
        p: '`javap -c` disassembles a class. Bytecode is a **stack machine**: `iload` pushes a local onto the operand stack, `iadd` pops two and pushes the sum, `istore` pops into a local.\n\nThere are no registers and no CPU details. That is what makes it portable.',
        v: { artifact: 'Hello.class', format: 'bytecode', 'read by': 'the JVM' } },
      { t: 'Write once, run anywhere', k: 'concept', show: 'cls win lin mac', e: 'cls>win;cls>lin;cls>mac', hl: null,
        p: 'The same `.class` file runs on any JVM. Each operating system and CPU gets its own JVM build; the bytecode never changes.\n\nThe **class file version** is the one catch: Java 17 emits major version 61, and an older JVM refuses it with `UnsupportedClassVersionError`.',
        n: 'Compile with `javac --release 11` to target an older JVM. It also checks you only use APIs that exist in that release.', nt: 'tip',
        v: { artifact: 'Hello.class', 'major version': '61 (Java 17)', 'runs on': 'any JVM ≥ 17' } },
      { t: 'The class loader brings it in', k: 'concept', show: 'cls loader', e: 'cls>loader|load', hot: 'loader',
        p: 'When the program starts, a **class loader** finds `Hello.class`, reads the bytes, and the JVM **verifies** them: no stack underflow, no jumping into the middle of an instruction, no type confusion.\n\nVerification is why a malformed or hostile class file cannot crash the JVM.',
        v: { phase: 'load → link → init', 'Hello loaded': 'yes' } },
      { t: 'Start in the interpreter', k: 'concept', show: 'cls loader interp cpu', e: 'cls>loader|load;loader>interp;interp>cpu|slow path', hot: 'interp', hl: ['for (int i..sum += i'],
        p: 'Methods start out **interpreted**: the JVM reads one bytecode at a time and does what it says. Startup is fast because nothing has to be compiled first, but each instruction costs many CPU cycles.',
        v: { phase: 'running', mode: 'interpreted', 'loop iterations': '~2,000' } },
      { t: 'Hot code gets JIT-compiled', k: 'deep', show: 'cls loader interp jit cpu', e: 'cls>loader|load;loader>interp;interp>jit|hot!|hot;jit>cpu|native|hot', hot: 'jit', hl: ['for (int i..sum += i'],
        p: 'The JVM counts how often each method and loop runs. When the loop gets hot, the **JIT compiler** turns that bytecode into native machine code, using what it has seen at run time (which types arrive, which branches are taken).\n\nThat run-time knowledge is why long-running Java can match or beat ahead-of-time compiled code.',
        n: 'This is the "warm-up" effect. The first thousands of calls are slower, so micro-benchmarks need a harness like JMH.', nt: 'interview',
        v: { phase: 'running', mode: 'compiled (C2)', 'loop iterations': '100,000' } },
      { t: 'JDK, JRE, JVM', k: 'interview', show: 'src javac cls', e: 'src>javac|contains;javac>cls|contains',
        lb: { src: 'JDK\njavac jshell jlink', javac: 'JRE\nlibraries', cls: 'JVM\nruns bytecode' }, ks: { src: 'vio', javac: 'obj', cls: 'hot' },
        p: '- **JVM**: the engine that loads and runs bytecode.\n- **JRE**: the JVM plus the standard class library.\n- **JDK**: the JRE plus developer tools: `javac`, `jshell`, `jlink`, `jdeps`, `jcmd`.\n\nSince Java 11 there is no separate JRE download. You ship the JDK, or build a trimmed runtime with `jlink`.',
        v: { JDK: 'tools + JRE', JRE: 'JVM + libraries', JVM: 'executes bytecode' } },
    ],
    tl: ['`javac` → bytecode (`.class`), a portable stack-machine format.', 'Class file major version 61 = Java 17. Old JVMs throw `UnsupportedClassVersionError`.', 'Code starts interpreted, hot code is JIT-compiled using run-time profiles.', 'JDK = JRE + tools; JRE = JVM + libraries. No standalone JRE since Java 11; use `jlink`.'],
    cs: `javac --release 17 Hello.java
javap -c -p Hello      // view bytecode
java -XX:+PrintCompilation Hello`,
    iq: [
      { q: 'What is the difference between the JDK, JRE and JVM?', lvl: 'core', a: 'The **JVM** executes bytecode. The **JRE** is the JVM plus the standard libraries needed to run programs. The **JDK** adds development tools such as `javac`, `jshell`, `jlink`, `jdeps` and `jcmd`.\n\nSince Java 11, Oracle and most vendors no longer ship a separate JRE; you either use the JDK or build a custom minimal runtime with `jlink`.' },
      { q: 'Why is Java called "write once, run anywhere", and where does that break down?', lvl: 'mid', a: 'Source compiles to platform-neutral bytecode, and each platform has its own JVM that runs it. It breaks down with **class file versions** (newer bytecode on an older JVM), with **native code** via JNI, and with platform assumptions such as path separators, line endings or default charsets (Java 18 made UTF-8 the default; Java 17 still uses the platform charset).' },
      { q: 'Is Java compiled or interpreted?', lvl: 'mid', a: 'Both. `javac` compiles source to bytecode ahead of time. At run time the JVM first interprets bytecode, then the JIT compiles hot methods to native code. HotSpot uses **tiered compilation**: C1 compiles quickly with profiling, C2 recompiles the hottest code with aggressive optimisations based on that profile.' },
    ],
    quiz: [
      { q: 'A class compiled with JDK 17 is run on a Java 11 JVM. What happens?', o: ['It runs; bytecode is portable', 'It throws `UnsupportedClassVersionError` at load time', 'It runs in compatibility mode', 'javac refuses to compile it'], a: 1, x: 'Java 17 class files have major version 61. A Java 11 JVM only understands up to 55, so it refuses to load the class. Use `--release 11` to target it.' },
      { q: 'Which component turns hot bytecode into native machine code?', o: ['javac', 'The class loader', 'The JIT compiler', 'The bytecode verifier'], a: 2, x: 'javac only produces bytecode. The JIT (C1/C2 in HotSpot) compiles hot methods to native code at run time.' },
    ],
  });

  /* ------------------------------------------------------------ 2 */
  JU.lesson({
    id: 'classloading', mod: 'jvm', title: 'Class loading & delegation',
    sub: 'Bootstrap, platform and application loaders, parent-first delegation, and the load → link → init lifecycle.',
    alt: 'Three stacked class loaders with a load request delegated upward.',
    nodes: {
      tl: N(-0.4, -1.6, 'LOADERS', 'txt'),
      boot: N(0, 0, 'Bootstrap\njava.base (native)', 'stack', 3.2, 2),
      plat: N(0, 3.3, 'Platform\njava.sql, java.xml…', 'obj', 3.2, 2),
      app: N(0, 6.6, 'Application\n-classpath / -p', 'obj', 3.2, 2),
      req: N(4.6, 6.6, 'loadClass(\n"com.acme.Order")', 'ref', 3.4, 2),
      fake: N(4.6, 6.6, 'java.lang.String\n(your jar)', 'bad', 3.4, 2),
      real: N(4.6, 0, 'java.lang.String\nfrom java.base', 'ok', 3.4, 2),
      order: N(4.6, 3.3, 'Class<Order>\ndefined by App', 'ok', 3.4, 2),
      ld: N(0, 0, '1 Load\nread bytes', 'obj', 3.2, 2),
      lk: N(0, 3.3, '2 Link\nverify·prepare·resolve', 'obj', 3.2, 2),
      it: N(0, 6.6, '3 Initialize\nstatic {} runs', 'hot', 3.2, 2),
      la: N(4.6, 0, 'Loader A\nOrder.class', 'obj', 3.4, 2),
      lb2: N(4.6, 3.3, 'Loader B\nOrder.class', 'obj', 3.4, 2),
      cce: N(4.6, 6.6, 'ClassCastException\nOrder ≠ Order', 'bad', 3.4, 2),
    },
    code: `
public class Loaders {
    public static void main(String[] args) throws Exception {
        ClassLoader app = Loaders.class.getClassLoader();
        System.out.println(app);              // ...ClassLoaders$AppClassLoader
        System.out.println(app.getParent());  // ...ClassLoaders$PlatformClassLoader
        System.out.println(app.getParent().getParent()); // null = bootstrap

        System.out.println(String.class.getClassLoader()); // null: bootstrap

        Class<?> c = Class.forName("java.sql.Connection");
        System.out.println(c.getClassLoader()); // PlatformClassLoader
    }
}`,
    vt: 'Lookup',
    steps: [
      { t: 'Three built-in loaders', k: 'concept', show: 'tl boot plat app', e: 'app>plat|parent;plat>boot|parent', hl: ['ClassLoader app..getParent().getParent()'],
        p: 'Every class is loaded by a **class loader**. Since Java 9 there are three built in:\n\n- **Bootstrap**: native code inside the JVM, loads core modules like `java.base`. Shows up as `null`.\n- **Platform**: other Java SE and JDK modules (`java.sql`, `java.xml`…).\n- **Application** (system): your classpath and module path.',
        n: 'Before Java 9 the middle one was the "extension" loader reading `jre/lib/ext`. That mechanism is gone.', nt: 'notice',
        v: { request: '—', 'asked': '—' } },
      { t: 'A request arrives', k: 'concept', show: 'tl boot plat app req', e: 'app>plat|parent;plat>boot|parent;req>app|load', hot: 'app',
        p: 'Your code touches `com.acme.Order` for the first time. The JVM asks the class loader of the *calling* class, here the application loader, to load it.',
        v: { request: 'com.acme.Order', asked: 'Application' } },
      { t: 'Delegate to the parent first', k: 'concept', show: 'tl boot plat app req', e: 'req>app|load;app>plat|ask parent|hot;plat>boot|ask parent|hot', hot: 'boot',
        p: 'The default `loadClass` is **parent-first**: before looking itself, a loader asks its parent, which asks *its* parent, all the way to bootstrap.\n\nOnly if the parent cannot find the class does the child try its own sources.',
        v: { request: 'com.acme.Order', asked: 'Bootstrap → not found' } },
      { t: 'Found on the classpath', k: 'concept', show: 'tl boot plat app req order', e: 'req>app|load;app>order|defineClass|ok', ks: { app: 'ok' }, hot: 'order',
        p: 'Bootstrap and platform both fail, so the application loader searches the classpath, finds `com/acme/Order.class` and **defines** the class.\n\nThe result is cached: the next request for `Order` from this loader returns the same `Class` object.',
        v: { request: 'com.acme.Order', asked: 'Application → found', 'defining loader': 'Application' } },
      { t: 'Why parent-first? Safety', k: 'interview', show: 'tl boot plat app fake real', e: 'app>plat|ask parent;plat>boot|ask parent;boot>real|wins|ok', ks: { app: 'obj' }, hot: 'real',
        p: 'Suppose a jar on your classpath contains its own `java.lang.String`. Delegation asks bootstrap first, bootstrap finds the real one in `java.base`, and the fake is never used.\n\nThe module system adds a second guard: a package can only belong to one module, so `java.lang` cannot be split into your jar.',
        v: { request: 'java.lang.String', 'defining loader': 'Bootstrap' } },
      { t: 'Load → link → initialize', k: 'deep', show: 'ld lk it', e: 'ld>lk;lk>it',
        p: '- **Load**: find bytes, create the `Class` object.\n- **Link**: *verify* bytecode, *prepare* static fields with default values (0, null), *resolve* symbolic references (often lazily).\n- **Initialize**: run static initialisers and `static {}` blocks, top to bottom.\n\nInitialisation happens on **first active use**: `new`, a static method call, a non-constant static field access, or reflection. Referencing `Order.class` does not trigger it.',
        n: 'Initialisation is thread-safe: the JVM holds a lock, so a static initialiser runs exactly once. The holder-class singleton relies on this.', nt: 'interview',
        code: `
class Config {
    static final int MAX = 10;              // compile-time constant: inlined, no init
    static final List<String> NAMES = load(); // needs init
    static { System.out.println("Config initialised"); }
    static List<String> load() { return List.of("a"); }
}

int a = Config.MAX;         // does NOT initialise Config
Class<?> c = Config.class;  // does NOT initialise Config
var n = Config.NAMES;       // prints "Config initialised"`, hl: ['static {', 'Config.MAX;', 'Config.class;', 'Config.NAMES;'],
        v: { phase: 'load → link → init', trigger: 'first active use' } },
      { t: 'Identity = name + loader', k: 'pitfall', show: 'la lb2 cce', e: 'la>cce|cast to;lb2>cce',
        p: 'At run time a class is identified by its name **and** its defining loader. Two loaders that both define `com.acme.Order` produce two different classes.\n\nCasting one to the other fails with the famous `ClassCastException: Order cannot be cast to Order`. You see this in app servers, plugin systems and hot-reload tools.',
        v: { 'Loader A Order': 'Class@1a2b', 'Loader B Order': 'Class@3c4d', equal: 'false' } },
    ],
    tl: ['Bootstrap (null) → Platform → Application. Parent-first delegation.', 'Delegation stops user code from replacing core classes.', 'Lifecycle: load → link (verify, prepare, resolve) → initialize.', 'Static init runs once, lazily, on first active use; constants are inlined.', 'A runtime class = fully qualified name + defining loader.'],
    cs: `Foo.class.getClassLoader()         // null => bootstrap
Thread.currentThread().getContextClassLoader()
Class.forName("x.Y")                 // loads AND initialises
loader.loadClass("x.Y")              // loads, does not initialise`,
    iq: [
      { q: 'Explain the parent delegation model. Why does Java use it?', lvl: 'mid', a: 'A class loader first delegates a request to its parent; only if the parent cannot find the class does it look itself. This guarantees core classes always come from the bootstrap loader (security: no fake `java.lang.String`) and avoids loading the same class twice in the hierarchy.' },
      { q: 'What is the difference between `Class.forName("X")` and `classLoader.loadClass("X")`?', lvl: 'adv', a: '`Class.forName(name)` loads **and initialises** the class (runs static initialisers) using the caller\'s loader. `loadClass` only loads it; initialisation is deferred until first active use. JDBC drivers historically relied on `Class.forName` running a static block that registered the driver.' },
      { q: 'How can you get `ClassCastException: Foo cannot be cast to Foo`?', lvl: 'adv', a: 'When the same class is defined by two different class loaders. Runtime type identity is (name, defining loader), so the two `Foo`s are different types. Common in application servers, OSGi, plugin frameworks and dev-time hot reload.' },
      { q: 'When exactly is a class initialised?', lvl: 'adv', a: 'On first active use: creating an instance, calling a static method, reading or writing a static field that is not a compile-time constant, some reflective calls, initialising a subclass, or being the main class. Using a `static final` primitive/String constant does not initialise, because javac inlines the value.' },
    ],
    quiz: [
      { q: 'What does this print?', code: `System.out.println(String.class.getClassLoader());`, o: ['`AppClassLoader`', '`PlatformClassLoader`', '`null`', 'It throws `NullPointerException`'], a: 2, x: 'Core classes are loaded by the bootstrap loader, which is native and represented as `null`.' },
      { q: 'Which line triggers `Config`\'s static initialiser?', code: `class Config {
  static final int MAX = 10;
  static int count = 0;
  static { System.out.println("init"); }
}`, o: ['`int x = Config.MAX;`', '`Class<?> c = Config.class;`', '`int y = Config.count;`', 'None of them'], a: 2, x: '`MAX` is a compile-time constant and gets inlined. A class literal does not initialise. Reading the non-constant static `count` does.' },
    ],
  });

  /* ------------------------------------------------------------ 3 */
  JU.lesson({
    id: 'memory-areas', mod: 'jvm', title: 'Stack, heap & metaspace',
    sub: 'Where locals, objects, statics and class metadata actually live.',
    alt: 'A thread stack with frames on the left, heap objects in the middle and metaspace on the right.',
    nodes: {
      ts: N(-0.3, -1.7, 'STACK · per thread', 'txt'),
      th: N(4.5, -1.7, 'HEAP · shared', 'txt'),
      tm: N(9.2, -1.7, 'METASPACE · native', 'txt'),
      fDist: N(0, 0, 'dist()\nthis = ●', 'stack', 3.2, 2),
      fMain: N(0, 3.3, 'main()\nn=3  p=●  d=?', 'stack', 3.2, 2),
      pc: N(0, 6.6, 'PC register\nnext bytecode', 'ghost', 3.2, 1.6),
      pObj: N(4.6, 1.6, 'Point\nx=1  y=2', 'obj', 3, 2),
      mirror: N(4.6, 5.2, 'Class<Area>\ncounter = 0', 'warn', 3, 2),
      mPoint: N(9.2, 0, 'Point metadata\nfields, methods', 'vio', 3.2, 2),
      mArea: N(9.2, 3.3, 'Area metadata\nbytecode', 'vio', 3.2, 2),
    },
    code: `
public class Area {
    static int counter = 0;

    public static void main(String[] args) {
        int n = 3;                    // primitive local
        Point p = new Point(1, 2);    // reference local -> heap object
        int d = p.dist();             // new frame for dist()
        counter++;                    // static field
    }
}

record Point(int x, int y) {
    int dist() { return Math.abs(x) + Math.abs(y); }
}`,
    vt: 'main() frame',
    steps: [
      { t: 'Three places to live', k: 'concept', show: 'ts th tm mPoint mArea',
        p: 'The JVM splits memory into areas with different lifetimes:\n\n- **Stack**: one per thread, holds method frames.\n- **Heap**: shared by all threads, holds every object and array.\n- **Metaspace**: native memory for class metadata (since Java 8; it replaced PermGen).\n\nClasses are loaded first, so their metadata is already in metaspace.',
        v: { n: '—', p: '—', d: '—' } },
      { t: 'main() gets a frame', k: 'code', show: 'ts th tm mPoint mArea fMain pc', hot: 'fMain', hl: ['int n = 3'], lb: { fMain: 'main()\nn=3  p=?  d=?' },
        p: 'Calling `main` pushes a **frame** on the thread\'s stack. A frame holds local variables, an operand stack and a link back to the caller.\n\n`int n = 3` is a primitive, so the value 3 sits **directly in the frame**. There is no object anywhere.',
        v: { n: '3', p: '—', d: '—' } },
      { t: 'new puts the object on the heap', k: 'code', show: 'ts th tm mPoint mArea fMain pc pObj', e: 'fMain>pObj|p|ref', hot: 'pObj', hl: ['new Point(1, 2)'], lb: { fMain: 'main()\nn=3  p=●  d=?' },
        p: '`new Point(1, 2)` allocates the object on the **heap**. The local `p` holds only a **reference**, a pointer-sized value that says where the object is.\n\nThe object header points at `Point`\'s class metadata, so the JVM knows its layout and methods.',
        v: { n: '3', p: '→ Point@heap', d: '—' } },
      { t: 'A call pushes a new frame', k: 'code', show: 'ts th tm mPoint mArea fMain pc pObj fDist', e: 'fMain>pObj|p|ref;fDist>pObj|this|ref', hot: 'fDist', hl: ['p.dist()', 'int dist()'],
        p: '`p.dist()` pushes a frame for `dist` on top of `main`\'s. Its first local slot is `this`, another reference to the same heap object.\n\nEach call costs a frame. Infinite recursion keeps pushing until the stack is full: `StackOverflowError`.',
        v: { n: '3', p: '→ Point@heap', d: 'computing…' } },
      { t: 'Return pops the frame', k: 'code', show: 'ts th tm mPoint mArea fMain pc pObj', e: 'fMain>pObj|p|ref', lb: { fMain: 'main()\nn=3  p=●  d=3' }, hl: ['p.dist()'],
        p: '`dist` returns 3 and its frame is discarded instantly. Stack memory needs no garbage collector: it is freed by moving a pointer.\n\nThe `Point` object stays on the heap while something still references it.',
        v: { n: '3', p: '→ Point@heap', d: '3' } },
      { t: 'Statics live with the Class', k: 'deep', show: 'ts th tm mPoint mArea fMain pc pObj mirror', e: 'fMain>pObj|p|ref;mirror>mArea|metadata', hot: 'mirror', lb: { mirror: 'Class<Area>\ncounter = 1' }, hl: ['static int counter', 'counter++'],
        p: 'In HotSpot since Java 8, static fields live in the `java.lang.Class` object for `Area`, which is on the **heap**. The class *metadata* (method bytecode, field layout, constant pool) lives in **metaspace**.\n\nMetaspace grows in native memory as classes load. Cap it with `-XX:MaxMetaspaceSize` or a class-loader leak can eventually throw `OutOfMemoryError: Metaspace`.',
        v: { n: '3', p: '→ Point@heap', d: '3', 'Area.counter': '1' } },
      { t: 'Per-thread vs shared', k: 'interview', show: 'ts th tm mPoint mArea fMain pc pObj mirror', e: 'fMain>pObj|p|ref', ks: { fMain: 'ok', pc: 'ok', pObj: 'warn', mirror: 'warn' },
        p: '- **Per thread** (green): stack frames and the PC register. Locals are never shared, so they are thread-safe by construction.\n- **Shared** (amber): heap objects and statics. Anything reachable from two threads needs synchronisation.\n\nStack size per thread is set with `-Xss`; heap with `-Xms`/`-Xmx`.',
        n: 'A local *reference* is thread-confined, but the *object* it points to is not, if you let it escape to another thread.', nt: 'pitfall',
        v: { stack: 'per thread (-Xss)', heap: 'shared (-Xmx)', metaspace: 'shared, native' } },
    ],
    tl: ['Stack: one per thread, frames with locals; freed on return.', 'Heap: every object and array; shared; managed by GC.', 'Metaspace (Java 8+): class metadata in native memory; replaced PermGen.', 'Static fields live in the `Class` mirror on the heap (HotSpot 8+).', '`StackOverflowError` = too-deep calls; `OutOfMemoryError` = heap/metaspace exhausted.'],
    cs: `-Xss512k                 // thread stack size
-Xms1g -Xmx1g            // initial / max heap
-XX:MaxMetaspaceSize=256m`,
    iq: [
      { q: 'Where are local variables, objects and static variables stored?', lvl: 'core', a: 'Local variables (primitives and references) live in the method\'s **stack frame**. Objects and arrays live on the **heap**; locals only hold references to them. Static fields live with the class\'s `java.lang.Class` object on the heap in HotSpot since Java 8, while class metadata lives in **metaspace** (native memory).' },
      { q: 'What replaced PermGen and why?', lvl: 'mid', a: 'Java 8 replaced PermGen with **Metaspace**, allocated in native memory and sized automatically. PermGen had a fixed max size that was hard to tune and caused `OutOfMemoryError: PermGen space`, especially with many classes or class-loader leaks. Interned strings and statics moved to the heap.' },
      { q: 'StackOverflowError vs OutOfMemoryError?', lvl: 'core', a: '`StackOverflowError` means one thread\'s stack ran out of room, usually from unbounded recursion. `OutOfMemoryError` means the heap (or metaspace, direct memory, or native threads) could not satisfy an allocation even after GC. Both are `Error`s, not `Exception`s.' },
    ],
    quiz: [
      { q: 'In `void f() { int[] a = new int[3]; }`, where does the array live?', o: ['On the stack, because `a` is local', 'On the heap; the stack holds a reference', 'In metaspace', 'In a CPU register'], a: 1, x: 'All arrays are objects and live on the heap. The local `a` is a reference stored in the frame. (The JIT may eliminate the allocation via escape analysis, but semantically it is a heap object.)' },
      { q: 'Which area is shared between threads?', o: ['The PC register', 'Stack frames', 'The heap', 'Local variables'], a: 2, x: 'Every thread has its own stack and PC. The heap (and metaspace) are shared, which is why shared objects need synchronisation.' },
    ],
  });

  /* ------------------------------------------------------------ 4 */
  JU.lesson({
    id: 'jit', mod: 'jvm', title: 'JIT, tiers & deoptimisation',
    sub: 'How HotSpot speculates on your code, and what happens when it guesses wrong.',
    alt: 'A method moving through interpreter, C1 and C2 tiers, then deoptimising.',
    nodes: {
      m: N(0, 3.3, 'total()\ncalls: 1', 'obj', 3.2, 2),
      t0: N(4, 0, 'Tier 0\nInterpreter', 'obj', 3.2, 2),
      t3: N(4, 3.3, 'Tier 3 · C1\n+ profiling', 'ref', 3.2, 2),
      t4: N(4, 6.6, 'Tier 4 · C2\noptimised', 'hot', 3.2, 2),
      prof: N(8, 3.3, 'Profile\nShape = Square 100%', 'warn', 3.4, 2),
      inl: N(8, 6.6, 'Inlined\ns*s, no call', 'ok', 3.4, 2),
      circle: N(8, 0, 'new Circle(…)\narrives', 'bad', 3.4, 2),
      ea: N(8, 6.6, 'Escape analysis\nno heap alloc', 'ok', 3.4, 2),
    },
    code: `
interface Shape { double area(); }
record Square(double s) implements Shape {
    public double area() { return s * s; }
}
record Circle(double r) implements Shape {
    public double area() { return Math.PI * r * r; }
}

class Totals {
    static double total(Shape[] shapes) {
        double sum = 0;
        for (Shape s : shapes) {
            sum += s.area();        // virtual call, hot
        }
        return sum;
    }
}`,
    vt: 'total()',
    steps: [
      { t: 'Cold: interpreted', k: 'concept', show: 'm t0', e: 'm>t0|runs in', hot: 't0', hl: ['static double total..return sum'],
        p: 'A fresh method runs in the **interpreter** (tier 0). The JVM keeps counters per method and per loop back-edge.',
        v: { tier: '0 · interpreter', invocations: '1', 'area() call': 'virtual dispatch' } },
      { t: 'Warm: C1 with profiling', k: 'deep', show: 'm t0 t3 prof', e: 'm>t3|runs in|hot;t3>prof|records', hot: 't3', lb: { m: 'total()\ncalls: 2,000' }, hl: ['s.area()'],
        p: 'After a couple of thousand invocations (or loop iterations), **C1** compiles the method quickly, inserting probes that record what actually happens: which receiver types reach `s.area()`, which branches are taken.\n\nHere every element so far is a `Square`.',
        v: { tier: '3 · C1 + profile', invocations: '2,000', 'area() call': '100% Square' } },
      { t: 'Hot: C2 speculates', k: 'deep', show: 'm t0 t3 t4 prof inl', e: 'm>t4|runs in|hot;prof>t4|feeds;t4>inl', hot: 't4', lb: { m: 'total()\ncalls: 15,000' }, hl: ['s.area()', 'return s * s'],
        p: 'At around 15,000 the method goes to **C2**. Trusting the profile, C2 **inlines** `Square.area()` straight into the loop behind a cheap type check, then optimises the result: no virtual call, values in registers, maybe vectorised.\n\nThis is a *speculative* optimisation: it bets the profile stays true.',
        n: 'Thresholds vary with flags and JDK version. The point is the shape: interpret → profile → specialise.', nt: 'notice',
        v: { tier: '4 · C2', invocations: '15,000', 'area() call': 'inlined Square' } },
      { t: 'The bet fails: deopt', k: 'pitfall', show: 'm t0 t3 t4 prof circle', e: 'circle>t4|type check fails|bad;t4>t0|deoptimise|bad', ks: { t4: 'bad' }, hot: 't0', hl: ['record Circle..Math.PI', 's.area()'],
        p: 'A `Circle` shows up. The type guard fails, so the JVM **deoptimises**: it throws away the compiled code, rebuilds the interpreter frame from the compiled state, and continues correctly in tier 0.\n\nLater it recompiles with the new profile (now two types: a bimorphic inline).',
        v: { tier: '0 again', invocations: '15,001', 'area() call': 'Square | Circle' } },
      { t: 'Escape analysis', k: 'deep', show: 'm t4 ea', e: 'm>t4|runs in;t4>ea', ks: { t4: 'hot' }, hot: 'ea',
        code: `
static int sumOfPoint(int a, int b) {
    Point p = new Point(a, b);   // never escapes this method
    return p.x() + p.y();
}
// C2 can scalar-replace p: no heap allocation at all,
// just two ints in registers.`, hl: ['new Point(a, b)', 'p.x() + p.y()'],
        p: 'C2 also checks whether an object **escapes** the method (stored in a field, returned, passed somewhere unknown). If it does not, C2 can **scalar-replace** it: the fields become plain locals and the allocation disappears.\n\nThis is why short-lived objects are cheaper in Java than people expect.',
        v: { tier: '4 · C2', allocation: 'eliminated', locks: 'can be elided too' } },
      { t: 'Measuring it properly', k: 'interview', show: 'm t0 t3 t4', e: 'm>t0;t0>t3|warm-up;t3>t4|steady state|hot', ks: { t4: 'hot' },
        p: 'Because of warm-up, deopt and dead-code elimination, naive timing loops lie. Use **JMH**: it forks JVMs, runs warm-up iterations and uses `Blackhole` so results are not optimised away.\n\nUseful flags: `-XX:+PrintCompilation`, `-Xint` (interpreter only), `-XX:TieredStopAtLevel=1` (C1 only, faster startup).',
        v: { tool: 'JMH', 'see compiles': '-XX:+PrintCompilation' } },
    ],
    tl: ['Tiered compilation: interpreter → C1 (profiling) → C2 (optimised).', 'C2 speculates from profiles: inlining, devirtualisation, branch pruning.', 'Broken assumptions trigger deoptimisation back to the interpreter.', 'Escape analysis can remove allocations and locks for non-escaping objects.', 'Benchmark with JMH, never with a bare `System.nanoTime()` loop.'],
    iq: [
      { q: 'What is tiered compilation?', lvl: 'mid', a: 'HotSpot compiles in tiers. Code starts interpreted (tier 0). Warm methods are compiled by **C1** with profiling (tier 3), which is fast to compile. The hottest methods are recompiled by **C2** (tier 4) using that profile for aggressive optimisations. This balances startup time against peak performance.' },
      { q: 'What is deoptimisation and when does it happen?', lvl: 'adv', a: 'Compiled code may rely on assumptions: a call site only ever sees one type, a branch is never taken, a class has no subclasses. If an assumption is invalidated (new type arrives, new class loaded), the JVM discards the compiled code and resumes in the interpreter, reconstructing frames. It may later recompile with updated profiles.' },
      { q: 'What is escape analysis?', lvl: 'adv', a: 'A C2 analysis that determines whether an object can be seen outside the method or thread that created it. Non-escaping objects can be **scalar-replaced** (no heap allocation), and locks on thread-local objects can be **elided**. It is not stack allocation in the C sense; the object is decomposed into fields.' },
    ],
    quiz: [
      { q: 'Why is this benchmark unreliable?', code: `long t = System.nanoTime();
for (int i = 0; i < 1000; i++) compute();
System.out.println(System.nanoTime() - t);`, o: ['nanoTime is not precise', 'It mostly measures interpreted / warming-up code and the result may be optimised away', 'Loops are not JIT-compiled', 'It measures GC only'], a: 1, x: 'Only 1,000 iterations barely leaves the interpreter, and if `compute()`\'s result is unused the JIT may eliminate it. Use JMH with warm-up and a Blackhole.' },
    ],
  });
})();
