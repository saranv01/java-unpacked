(function () {
  const N = JU.N;
  JU.mod({ id: 'patterns', n: '12', title: 'Design Patterns in Modern Java', blurb: 'Singleton, Builder, Strategy and Decorator the way they look with modern Java, lambdas and records.' });

  /* ------------------------------------------------------------ singleton */
  JU.lesson({
    id: 'singleton', mod: 'patterns', title: 'Singleton, done safely',
    sub: 'Eager, lazy holder, double-checked locking and enum, plus three ways to break one.',
    alt: 'Four singleton implementations compared, with reflection and serialization attacks.',
    nodes: {
      eg: N(0, 0, 'Eager\nstatic final', 'obj', 3.2, 2), hd: N(4.2, 0, 'Lazy holder\nclass init', 'ok', 3.2, 2),
      dcl: N(8.4, 0, 'Double-checked\nvolatile', 'warn', 3.4, 2), en: N(4.2, 3.8, 'enum\nINSTANCE', 'acc', 3.2, 2.2),
      rf: N(0, 7.6, 'reflection\nsetAccessible', 'bad', 3.2, 1.8), ser: N(4.2, 7.6, 'deserialize\nnew copy', 'bad', 3.2, 1.8), cl: N(8.4, 7.6, '2 class loaders\n2 instances', 'bad', 3.4, 1.8),
    },
    code: `
// 1. Eager: created when the class is initialised
public final class Eager {
    public static final Eager INSTANCE = new Eager();
    private Eager() {}
}

// 2. Lazy holder: JVM class-initialisation is lazy and thread-safe
public final class Lazy {
    private Lazy() {}
    private static final class Holder { static final Lazy INSTANCE = new Lazy(); }
    public static Lazy get() { return Holder.INSTANCE; }
}

// 3. Enum: serialization- and reflection-proof (Effective Java, item 3)
public enum Registry {
    INSTANCE;
    private final Map<String, String> data = new ConcurrentHashMap<>();
    public void put(String k, String v) { data.put(k, v); }
}`,
    vt: 'Properties',
    steps: [
      { t: 'One instance, global access', k: 'concept', show: 'eg hd dcl en',
        p: 'A singleton guarantees one instance per JVM (strictly: per class loader) with a global access point. Use sparingly: it is global state, hides dependencies and makes tests harder. In Spring, beans are singletons **by container scope** and injected, which keeps the benefits without the static coupling.',
        v: {} },
      { t: 'Eager', k: 'code', show: 'eg hd dcl en', hot: 'eg', hl: ['public final class Eager..private Eager()'],
        p: 'The instance is created during class initialisation, which the JVM makes thread-safe. Simple and correct. It is "lazy enough" for most cases, since the class initialises on first use anyway.',
        v: { 'thread-safe': 'yes', lazy: 'on class init' } },
      { t: 'Lazy holder idiom', k: 'deep', show: 'eg hd dcl en', hot: 'hd', hl: ['private static final class Holder', 'return Holder.INSTANCE'],
        p: '`Holder` is not initialised until `get()` first touches it. Class initialisation runs exactly once under a JVM lock, so this is lazy **and** thread-safe with no `synchronized` or `volatile` on the fast path.',
        v: { 'thread-safe': 'yes', lazy: 'on first get()' } },
      { t: 'Double-checked locking', k: 'pitfall', show: 'eg hd dcl en', hot: 'dcl',
        p: 'The classic lazy pattern with a null check, a `synchronized` block, and a second check. It is only correct if the field is **`volatile`** (see the JMM lesson); otherwise another thread can see a half-constructed object.\n\nThe holder idiom is simpler and just as fast.',
        v: { 'thread-safe': 'only with volatile' } },
      { t: 'Enum: the robust choice', k: 'concept', show: 'eg hd dcl en', hot: 'en', hl: ['public enum Registry', 'INSTANCE;'],
        p: 'A single-element enum is created once by the JVM, cannot be instantiated reflectively (`newInstance` on an enum constructor throws), and serializes by **name**, so deserializing returns the same instance. Josh Bloch calls it the best way to implement a singleton.\n\nLimitation: it cannot extend another class.',
        v: { reflection: 'safe', serialization: 'safe', extends: 'no' } },
      { t: 'Three ways to get a second instance', k: 'interview', show: 'eg hd dcl en rf ser cl', e: 'rf>eg|private ctor|bad;ser>hd|readObject|bad;cl>dcl|per loader|bad', ks: { en: 'ok' },
        p: '- **Reflection**: `getDeclaredConstructor().setAccessible(true).newInstance()`. Guard with a check in the constructor, or use an enum.\n- **Serialization**: `readObject` creates a new object. Add `readResolve()` returning the instance, or use an enum.\n- **Multiple class loaders**: each loader has its own static fields, so app servers can hold several "singletons".',
        v: { fix1: 'enum / ctor guard', fix2: 'readResolve', fix3: 'design around' } },
    ],
    tl: ['Prefer DI-managed single instances over static singletons.', 'Eager `static final` and the lazy holder are thread-safe via class init.', 'Double-checked locking requires `volatile`.', 'Enum singleton resists reflection and serialization.', 'Singletons are per class loader.'],
    iq: [
      { q: 'What is the best way to implement a thread-safe lazy singleton?', lvl: 'mid', a: 'The initialization-on-demand holder idiom (a private static nested class holding the instance), which relies on the JVM\'s lazy, thread-safe class initialisation. Or a single-element enum, which is also safe against reflection and serialization.' },
      { q: 'How can a singleton be broken?', lvl: 'adv', a: 'Via reflection (accessing the private constructor), deserialization (creates a new instance unless `readResolve` is implemented), cloning (if Cloneable), and multiple class loaders. An enum singleton defends against the first two by language design.' },
    ],
    quiz: [
      { q: 'Which singleton implementation survives serialization without extra code?', o: ['Eager static final', 'Lazy holder', 'Enum', 'Double-checked locking'], a: 2, x: 'Enum constants are serialized by name and resolved to the existing constant.' },
    ],
  });

  /* ------------------------------------------------------------ builder */
  JU.lesson({
    id: 'builder', mod: 'patterns', title: 'Builder',
    sub: 'Readable construction of immutable objects with many optional parameters.',
    alt: 'A builder object accumulating options step by step, then producing an immutable object.',
    nodes: {
      tele: N(0, 0, 'Pizza(size, cheese,\nham, olives, …)', 'bad', 3.8, 2),
      b: N(0, 3.8, 'Pizza.Builder\nsize = L', 'ref', 3.6, 2.2),
      v: N(5, 3.8, 'build()\nvalidate', 'warn', 3, 2),
      p: N(9.4, 3.8, 'Pizza\nimmutable', 'ok', 3.2, 2.2),
    },
    code: `
public final class Pizza {
    private final String size;                  // required
    private final boolean cheese, ham;          // optional
    private final List<String> extras;

    private Pizza(Builder b) {
        this.size = b.size; this.cheese = b.cheese; this.ham = b.ham;
        this.extras = List.copyOf(b.extras);
    }
    public static Builder builder(String size) { return new Builder(size); }

    public static final class Builder {
        private final String size;
        private boolean cheese, ham;
        private final List<String> extras = new ArrayList<>();

        private Builder(String size) { this.size = Objects.requireNonNull(size); }
        public Builder cheese()        { this.cheese = true; return this; }
        public Builder ham()           { this.ham = true; return this; }
        public Builder extra(String e) { extras.add(e); return this; }
        public Pizza build() {
            if (ham && !cheese) throw new IllegalStateException("ham needs cheese");
            return new Pizza(this);
        }
    }
}

Pizza p = Pizza.builder("L").cheese().ham().extra("olives").build();`,
    vt: 'Builder',
    steps: [
      { t: 'Telescoping constructors', k: 'pitfall', show: 'tele', hot: 'tele',
        p: '`new Pizza("L", true, false, true, null)`: which boolean is ham? Adding overloads for every combination explodes, and swapping two same-typed arguments compiles silently.\n\nThe JavaBeans alternative (no-arg constructor + setters) is readable but leaves the object **mutable and possibly half-initialised**.',
        v: {} },
      { t: 'Required parameters up front', k: 'code', show: 'b', hot: 'b', hl: ['public static Builder builder(String size)', 'private Builder(String size)'],
        p: 'The builder takes required values in its factory/constructor and validates them immediately (`requireNonNull`). Optional values get defaults.',
        v: { size: 'L', cheese: 'false', ham: 'false', extras: '[]' } },
      { t: 'Fluent optional settings', k: 'code', show: 'b', lb: { b: 'Pizza.Builder\nL + cheese + ham' }, hot: 'b', hl: ['public Builder cheese()', 'public Builder ham()', 'public Builder extra'],
        p: 'Each setter returns `this`, so calls chain and read like named parameters: `.cheese().ham().extra("olives")`. The builder is mutable; the product will not be.',
        v: { size: 'L', cheese: 'true', ham: 'true', extras: '[olives]' } },
      { t: 'build(): validate, then freeze', k: 'concept', show: 'b v p', e: 'b>v|build()|hot;v>p|new Pizza(this)|ok', lb: { b: 'Pizza.Builder\nL + cheese + ham' }, hot: 'p', hl: ['public Pizza build()..return new Pizza(this)', 'List.copyOf(b.extras)'],
        p: '`build()` checks **cross-field invariants** (ham requires cheese) and calls the private constructor, which copies everything into final fields (`List.copyOf` so later builder changes do not leak in). The result is immutable and always valid.',
        v: { result: 'Pizza[L, cheese, ham, olives]' } },
      { t: 'Builders in the JDK and beyond', k: 'interview', show: 'b v p', e: 'b>v;v>p',
        p: 'JDK examples: `StringBuilder`, `HttpRequest.newBuilder()`, `HttpClient.newBuilder()`, `Stream.builder()`, `Locale.Builder`. Lombok\'s `@Builder` generates one.\n\nFor small value types, a `record` with a compact constructor plus a few `withX(...)` methods often replaces a builder entirely.',
        v: {} },
    ],
    tl: ['Builder solves telescoping constructors and avoids mutable JavaBeans.', 'Required params in the builder constructor; optional via fluent setters.', '`build()` validates invariants and produces an immutable object.', 'Copy collections when building.', 'Records + `withX` methods suffice for small value types.'],
    iq: [
      { q: 'When would you use the Builder pattern?', lvl: 'core', a: 'When a class has many parameters, especially optional ones or several of the same type, and you want immutable, always-valid instances. It gives readable construction (named-parameter style), validation in `build()`, and avoids telescoping constructors and half-initialised JavaBeans.' },
    ],
    quiz: [
      { q: 'Where should cross-field validation (e.g. "end after start") go in a builder?', o: ['In each setter', 'In `build()` before constructing', 'In `toString()`', 'Nowhere'], a: 1, x: 'Only `build()` sees all values together.' },
    ],
  });

  /* ------------------------------------------------------------ strategy & factory */
  JU.lesson({
    id: 'strategy', mod: 'patterns', title: 'Strategy & factory with lambdas',
    sub: 'Replace if/else ladders with interchangeable behaviours chosen at run time.',
    alt: 'A checkout context plugged into one of several discount strategies chosen by a lookup map.',
    nodes: {
      ifs: N(0, 0, 'if / else if / else\ngrows forever', 'bad', 3.8, 2),
      ctx: N(0, 3.8, 'checkout(price,\ncode)', 'stack', 3.6, 2.2),
      map: N(4.8, 3.8, 'STRATEGIES\nMap<String, …>', 'vio', 3.6, 2.2),
      s1: N(9.8, 0.6, 'none\np -> p', 'obj', 3, 1.8), s2: N(9.8, 3.8, 'black-friday\np × 0.70', 'obj', 3.2, 1.8), s3: N(9.8, 7, 'loyal\np − 10', 'obj', 3, 1.8),
    },
    code: `
@FunctionalInterface
interface DiscountStrategy { BigDecimal apply(BigDecimal price); }

static final Map<String, DiscountStrategy> STRATEGIES = Map.of(
        "none",         p -> p,
        "black-friday", p -> p.multiply(new BigDecimal("0.70")),
        "loyal",        p -> p.subtract(BigDecimal.TEN).max(BigDecimal.ZERO));

static BigDecimal checkout(BigDecimal price, String code) {
    DiscountStrategy s = STRATEGIES.getOrDefault(code, STRATEGIES.get("none"));   // factory lookup
    return s.apply(price);                                                        // strategy call
}

// The JDK is full of strategies:
list.sort(Comparator.comparing(Order::total).reversed());`,
    vt: 'checkout(100, code)',
    steps: [
      { t: 'The if/else ladder', k: 'pitfall', show: 'ifs', hot: 'ifs',
        p: 'Discount logic as `if (code.equals("black-friday")) ... else if ...` in the checkout method: every new promotion edits and retests this method. It violates the **open/closed principle** and mixes selection with behaviour.',
        v: {} },
      { t: 'Extract a strategy interface', k: 'concept', show: 'ctx s1 s2 s3', hl: ['interface DiscountStrategy'],
        p: 'Each algorithm becomes an implementation of one small interface. The context (`checkout`) depends only on the interface. Adding a discount means adding an implementation, not editing checkout.',
        v: {} },
      { t: 'Lambdas are strategies', k: 'java17', show: 'ctx s1 s2 s3', hot: 's1 s2 s3', hl: ['p -> p,', 'p.multiply(new BigDecimal("0.70"))', 'p.subtract(BigDecimal.TEN)'],
        p: 'Because `DiscountStrategy` is a functional interface, each strategy is a one-line lambda. No class per algorithm, unless it needs state or dependencies.\n\n`Comparator`, `Runnable`, `Predicate` passed to methods are the strategy pattern in everyday Java.',
        v: {} },
      { t: 'A factory picks one', k: 'code', show: 'ctx map s1 s2 s3', e: 'ctx>map|getOrDefault("black-friday")|hot;map>s2|ok', ks: { s2: 'ok' }, hot: 's2', hl: ['STRATEGIES.getOrDefault', 's.apply(price)'],
        p: 'A map from key to strategy is a simple **factory**: lookup replaces branching. `getOrDefault` provides a null-object fallback. For type-safe keys, use an `enum` with a strategy per constant, or an `EnumMap`.',
        v: { code: '"black-friday"', result: '70.00' } },
      { t: 'Swap at run time', k: 'concept', show: 'ctx map s1 s2 s3', e: 'ctx>map|getOrDefault("loyal")|hot;map>s3|ok', ks: { s3: 'ok' }, hot: 's3',
        p: 'Same context, different behaviour chosen by data. In Spring you can inject `Map<String, DiscountStrategy>` and the container fills it with every strategy bean keyed by bean name.\n\nTests can pass a stub strategy directly.',
        v: { code: '"loyal"', result: '90.00' } },
    ],
    tl: ['Strategy = interchangeable algorithms behind one interface.', 'Functional interfaces make strategies one-line lambdas.', 'A `Map`/`EnumMap` lookup is a simple factory; use a default.', 'Comparator and Predicate parameters are everyday strategies.', 'Supports open/closed: add behaviour without editing the context.'],
    iq: [
      { q: 'How has the Strategy pattern changed with Java 8+?', lvl: 'mid', a: 'Strategies are often expressed as lambdas or method references implementing a functional interface, instead of separate classes. Selection can be a map from keys to lambdas (a lightweight factory). Classes remain useful when a strategy needs state or dependencies.' },
    ],
    quiz: [
      { q: 'Which JDK API is a classic use of the Strategy pattern?', o: ['`Collections.sort(list, comparator)`', '`String.valueOf`', '`Math.max`', '`System.exit`'], a: 0, x: 'The comparator is the pluggable comparison strategy.' },
    ],
  });

  /* ------------------------------------------------------------ decorator */
  JU.lesson({
    id: 'decorator', mod: 'patterns', title: 'Decorator: java.io layers',
    sub: 'Add behaviour by wrapping objects with the same interface, not by subclassing.',
    alt: 'Nested stream wrappers: file bytes, decompression, character decoding and buffering.',
    nodes: {
      f: N(0, 0, 'FileInputStream\nraw bytes', 'stack', 3.6, 2), g: N(0, 3.6, 'GZIPInputStream\ndecompress', 'ref', 3.6, 2),
      r: N(0, 7.2, 'InputStreamReader\nbytes → chars', 'vio', 3.6, 2), b: N(5, 7.2, 'BufferedReader\nbuffer + readLine', 'ok', 3.6, 2),
      app: N(10, 7.2, 'your code\nlines()', 'acc', 3.2, 2),
      exp: N(5, 1.8, 'subclass per combo:\nBufferedGzipFile…', 'bad', 3.8, 2),
    },
    code: `
try (BufferedReader in = new BufferedReader(          // adds buffering + readLine()
        new InputStreamReader(                         // decodes bytes to chars
            new GZIPInputStream(                       // decompresses
                new FileInputStream("app.log.gz")),    // reads raw bytes
            StandardCharsets.UTF_8))) {
    in.lines().filter(l -> l.contains("ERROR")).forEach(System.out::println);
}

// Your own decorator
interface DataSource { String read(); }
final class Encrypted implements DataSource {
    private final DataSource inner;
    Encrypted(DataSource inner) { this.inner = inner; }
    @Override public String read() { return decrypt(inner.read()); }   // add, then delegate
}`,
    vt: 'Read path',
    steps: [
      { t: 'The core component', k: 'concept', show: 'f', hot: 'f', hl: ['new FileInputStream("app.log.gz")'],
        p: '`FileInputStream` is an `InputStream` that reads raw bytes from a file. It knows nothing about compression, characters or lines.',
        v: { layer: 'bytes from disk' } },
      { t: 'Wrap to add behaviour', k: 'concept', show: 'f g', e: 'g>f|wraps|ref', hot: 'g', hl: ['new GZIPInputStream('],
        p: '`GZIPInputStream` **is** an `InputStream` and **has** an `InputStream`. Every `read()` pulls compressed bytes from the inner stream and returns decompressed ones. Callers cannot tell the difference: same interface.',
        v: { layer: 'decompressed bytes' } },
      { t: 'Stack more layers', k: 'code', show: 'f g r b', e: 'g>f|wraps;r>g|wraps;b>r|wraps|ref', hot: 'r b', hl: ['new InputStreamReader(', 'new BufferedReader('],
        p: '`InputStreamReader` adapts bytes to characters (strictly an adapter), and `BufferedReader` adds a buffer plus `readLine()`/`lines()`. Each layer does one thing and delegates the rest.',
        v: { layer: 'buffered lines of text' } },
      { t: 'Why not inheritance?', k: 'interview', show: 'f g r b exp', e: 'g>f;r>g;b>r', hot: 'exp',
        p: 'With subclassing you would need `BufferedGzipFileReader`, `BufferedFileReader`, `GzipSocketReader`… one class per combination. Decorators compose at **run time**: n behaviours need n classes, combined freely.\n\nOther JDK decorators: `Collections.unmodifiableList`, `synchronizedMap`, `BufferedOutputStream`, `CheckedInputStream`.',
        v: { classes: 'n, not 2ⁿ' } },
      { t: 'Calls flow through the chain', k: 'code', show: 'f g r b app', e: 'app>b|readLine|hot;b>r|fill buffer;r>g|read bytes;g>f|read', ks: { app: 'ok' }, hl: ['in.lines()', 'class Encrypted', 'decrypt(inner.read())'],
        p: 'One `readLine()` from your code may trigger a buffer refill, which decodes characters, which decompresses bytes, which reads from disk. Closing the outermost stream closes the whole chain, which is why one try-with-resources is enough.\n\nWriting your own is the same shape: implement the interface, hold an inner instance, add behaviour, delegate.',
        v: { close: 'outermost closes all' } },
    ],
    tl: ['Decorator: same interface, wraps an instance, adds behaviour, delegates.', 'java.io streams are the canonical example.', 'Composes at run time; avoids subclass explosion.', 'Closing the outer stream closes inner ones.', 'Also: `Collections.unmodifiable*`, `synchronized*`.'],
    iq: [
      { q: 'Explain the Decorator pattern with a JDK example.', lvl: 'core', a: 'A decorator implements the same interface as the object it wraps and adds behaviour before/after delegating. In java.io, `new BufferedReader(new InputStreamReader(new FileInputStream(f)))` layers buffering and decoding on top of raw file reading, without a subclass for every combination.' },
      { q: 'Decorator vs proxy vs adapter?', lvl: 'mid', a: 'Decorator adds responsibilities while keeping the same interface, and is meant to be stacked. Proxy keeps the same interface but controls access (lazy loading, security, remoting, transactions). Adapter converts one interface into another (`InputStreamReader` adapts InputStream to Reader).' },
    ],
    quiz: [
      { q: 'In the chain above, which class is better described as an Adapter than a Decorator?', o: ['FileInputStream', 'GZIPInputStream', 'InputStreamReader', 'BufferedReader'], a: 2, x: 'It converts an InputStream (bytes) into a Reader (chars): a different interface.' },
    ],
  });
})();
