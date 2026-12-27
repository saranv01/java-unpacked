(function () {
  const N = JU.N;
  JU.mod({ id: 'modern', n: '04', title: 'Modern Java (11–17)', blurb: 'Records, sealed types, pattern matching, switch expressions, text blocks and the module system.' });

  /* ------------------------------------------------------------ toolbox */
  JU.lesson({
    id: 'java11-17', mod: 'modern', title: 'The Java 10–17 toolbox',
    sub: 'Everything that landed between Java 8 and the Java 17 LTS, version by version.',
    alt: 'A staircase of Java versions from 10 to 17, one feature set per step.',
    nodes: {
      v10: N(0, 0, '10', 'obj', 1.8, 1.8, 0.4), v11: N(2, 0, '11 LTS', 'obj', 1.8, 1.8, 0.8), v14: N(4, 0, '14', 'obj', 1.8, 1.8, 1.2),
      v15: N(6, 0, '15', 'obj', 1.8, 1.8, 1.6), v16: N(8, 0, '16', 'obj', 1.8, 1.8, 2.0), v17: N(10, 0, '17 LTS', 'acc', 1.8, 1.8, 2.4),
      f: N(3.2, 4.6, 'feature', 'ref', 5, 2.2),
    },
    code: `
// Java 10: local variable type inference
var orders = new HashMap<String, List<Order>>();
for (var entry : orders.entrySet()) { /* ... */ }

// Java 11: String helpers, files, HTTP client
"  hi  ".strip();  "   ".isBlank();  "a\\nb".lines().count();  "ab".repeat(3);
String body = Files.readString(Path.of("notes.txt"));
HttpClient.newHttpClient();
// $ java Hello.java   (run a single source file, no javac)

// Java 14: switch expressions + helpful NullPointerExceptions
int len = switch (day) { case SAT, SUN -> 8; default -> 4; };
// NPE: Cannot invoke "String.length()" because "user.name" is null

// Java 15: text blocks
String json = """
    { "name": "duke", "version": 17 }
    """;

// Java 16: records, instanceof patterns, Stream.toList()
record Point(int x, int y) {}
if (obj instanceof Point p) System.out.println(p.x());
List<String> names = people.stream().map(Person::name).toList();

// Java 17 (LTS): sealed classes, strong JDK encapsulation
sealed interface Shape permits Circle, Square {}`,
    vt: 'Release',
    steps: [
      { t: 'Java 10: var', k: 'java17', show: 'v10 f', hot: 'v10', lb: { f: 'var\nlocal type inference' }, hl: ['var orders', 'var entry'],
        p: '`var` lets the compiler infer a **local variable\'s** type from its initialiser. It is still statically typed: `orders` is a `HashMap<String, List<Order>>` forever.\n\nNot allowed for fields, parameters, return types, or without an initialiser. Use it when the type is obvious from the right-hand side.',
        n: '`var list = new ArrayList<>();` infers `ArrayList<Object>`. Give the diamond a type argument when using `var`.', nt: 'pitfall',
        v: { release: 'March 2018', headline: 'var' } },
      { t: 'Java 11 LTS: everyday APIs', k: 'java17', show: 'v10 v11 f', hot: 'v11', lb: { f: 'strip isBlank lines\nreadString HttpClient' }, hl: ['strip()', 'Files.readString', 'HttpClient', 'java Hello.java'],
        p: 'The first LTS after 8. Highlights:\n- `String.strip/isBlank/lines/repeat`\n- `Files.readString/writeString`\n- the standard `java.net.http.HttpClient` (HTTP/2, async)\n- run a single source file directly: `java Hello.java`\n- `var` allowed in lambda parameters (for annotations)\n\nJava EE modules (JAXB, JAX-WS) and the separate JRE were removed.',
        v: { release: 'Sept 2018', headline: 'LTS, HttpClient' } },
      { t: 'Java 14: switch expressions', k: 'java17', show: 'v10 v11 v14 f', hot: 'v14', lb: { f: 'switch → value\nhelpful NPEs' }, hl: ['int len = switch', 'Cannot invoke'],
        p: 'Switch becomes an **expression** with `->` arms (no fall-through) and `yield` for blocks. Also **helpful NullPointerExceptions**: the message names exactly which reference was null, e.g. `"user.name" is null`.\n\n(Java 12 and 13 had these as previews; 14 made switch expressions final.)',
        v: { release: 'March 2020', headline: 'switch expressions' } },
      { t: 'Java 15: text blocks', k: 'java17', show: 'v10 v11 v14 v15 f', hot: 'v15', lb: { f: 'text blocks\n"""multi-line"""' }, hl: ['String json', '{ "name": "duke"'],
        p: 'Triple-quoted **text blocks** for JSON, SQL and HTML. Indentation common to all lines (and the closing delimiter) is stripped. `\\` at a line end joins lines, `\\s` keeps a trailing space.\n\nAlso in 15: ZGC and Shenandoah became production-ready.',
        v: { release: 'Sept 2020', headline: 'text blocks' } },
      { t: 'Java 16: records & patterns', k: 'java17', show: 'v10 v11 v14 v15 v16 f', hot: 'v16', lb: { f: 'record, instanceof T t\nStream.toList()' }, hl: ['record Point', 'instanceof Point p', '.toList()'],
        p: '**Records** and **pattern matching for instanceof** became final. `Stream.toList()` returns an unmodifiable list (unlike `collect(Collectors.toList())`, which promises nothing).\n\nAlso: JDK internals are strongly encapsulated by default (`--illegal-access=deny`).',
        v: { release: 'March 2021', headline: 'records' } },
      { t: 'Java 17 LTS: sealed', k: 'java17', show: 'v10 v11 v14 v15 v16 v17 f', hot: 'v17', lb: { f: 'sealed / permits\nLTS baseline' }, hl: ['sealed interface'],
        p: '**Sealed classes** became final, completing the "data-oriented" trio with records and patterns. JDK internals are now encapsulated with no opt-out flag except `--add-opens`. Applets and the Security Manager were deprecated.\n\nPattern matching for `switch` is a **preview** in 17 (final in Java 21). Spring Boot 3 requires Java 17, making it today\'s common baseline.',
        v: { release: 'Sept 2021', headline: 'sealed, LTS' } },
    ],
    tl: ['10: `var` for locals only, still static typing.', '11 LTS: String helpers, `Files.readString`, `HttpClient`, single-file `java X.java`.', '14: switch expressions, helpful NPEs.', '15: text blocks.', '16: records, instanceof patterns, `Stream.toList()`.', '17 LTS: sealed classes; switch patterns are preview (final in 21).'],
    iq: [
      { q: 'What major features were added between Java 8 and Java 17?', lvl: 'mid', a: 'Modules (9), `var` (10), HttpClient and String/Files helpers (11), switch expressions and helpful NPEs (14), text blocks (15), records, instanceof pattern matching and `Stream.toList()` (16), sealed classes (17). Plus G1 as default GC (9), ZGC/Shenandoah production-ready (15), and many JVM improvements.' },
      { q: 'Does `var` make Java dynamically typed?', lvl: 'core', a: 'No. The type is inferred once at compile time and fixed. `var x = "s"; x = 5;` does not compile. It only removes redundant type names for local variables.' },
    ],
    quiz: [
      { q: 'Which is NOT allowed?', o: ['`var x = 10;`', '`for (var s : list) {}`', '`private var count = 0;` (a field)', '`var it = map.entrySet().iterator();`'], a: 2, x: '`var` is only for local variables (including loop variables and try-with-resources), not fields, parameters or return types.' },
      { q: 'What does `people.stream().map(Person::name).toList()` return?', o: ['A mutable ArrayList', 'An unmodifiable List', 'A LinkedList', 'A Stream'], a: 1, x: '`Stream.toList()` (Java 16) returns an unmodifiable list. `Collectors.toList()` makes no guarantee (currently an ArrayList).' },
    ],
  });

  /* ------------------------------------------------------------ records */
  JU.lesson({
    id: 'records', mod: 'modern', title: 'Records',
    sub: 'Transparent carriers for immutable data: what the compiler generates and what you can customise.',
    alt: 'A record declaration expanding into generated fields, constructor, accessors and methods.',
    nodes: {
      src: N(0, 1.8, 'record Point\n(int x, int y)', 'acc', 3.6, 2.4),
      fld: N(5, 0, 'private final\nint x; int y;', 'obj', 3.6, 2),
      ctor: N(5, 3.6, 'canonical ctor\nPoint(int x, int y)', 'obj', 3.6, 2),
      acc: N(9.6, 0, 'accessors\nx()  y()', 'ref', 3.6, 2),
      eq: N(9.6, 3.6, 'equals hashCode\ntoString', 'vio', 3.6, 2),
      chk: N(5, 7.2, 'compact ctor\nvalidation', 'ok', 3.6, 2),
    },
    code: `
public record Point(int x, int y) {

    public Point {                                  // compact canonical constructor
        if (x < 0 || y < 0)
            throw new IllegalArgumentException("negative: " + x + "," + y);
    }

    public Point(int both) { this(both, both); }    // extra ctors must delegate

    public double dist() { return Math.hypot(x, y); }

    public static Point origin() { return new Point(0, 0); }
}

Point p = new Point(3, 4);
p.x();                          // 3   (accessor is x(), not getX())
p.equals(new Point(3, 4));      // true
p.toString();                   // Point[x=3, y=4]`,
    vt: 'Point(3, 4)',
    steps: [
      { t: 'One line of declaration', k: 'java17', show: 'src', hot: 'src', hl: ['public record Point'],
        p: 'A record declares its **components** in the header. The intent: "this class is just its data". Records became final in Java 16.\n\nA record is implicitly `final` and extends `java.lang.Record`.',
        v: { 'p.x()': '—' } },
      { t: 'Fields and canonical constructor', k: 'concept', show: 'src fld ctor', e: 'src>fld|generates;src>ctor|generates', hot: 'fld ctor', hl: ['Point p = new Point(3, 4)'],
        p: 'For each component the compiler adds a `private final` field. It also adds a **canonical constructor** with the same parameter list that assigns them.\n\nYou cannot declare additional instance fields. Static fields and methods are fine.',
        v: { x: '3 (final)', y: '4 (final)' } },
      { t: 'Accessors, not getters', k: 'concept', show: 'src fld ctor acc', e: 'src>fld;src>ctor;src>acc|generates', hot: 'acc', hl: ['p.x();'],
        p: 'Each component gets a public accessor with the **same name**: `x()`, not `getX()`. Frameworks such as Jackson (2.12+) and Spring understand this.\n\nYou can override an accessor, for example to return a defensive copy.',
        v: { 'p.x()': '3', 'p.y()': '4' } },
      { t: 'equals, hashCode, toString', k: 'concept', show: 'src fld ctor acc eq', e: 'src>fld;src>ctor;src>acc;src>eq|generates', hot: 'eq', hl: ['p.equals', 'p.toString'],
        p: 'Generated from **all components**: two records are equal when all components are equal. `hashCode` is consistent with that, and `toString` prints `Point[x=3, y=4]`.\n\nThat makes records perfect `HashMap` keys and value objects, with no Lombok.',
        v: { 'p.equals(Point(3,4))': 'true', 'p.toString()': 'Point[x=3, y=4]' } },
      { t: 'Compact constructor', k: 'code', show: 'src fld ctor acc eq chk', e: 'ctor>chk|runs first', hot: 'chk', hl: ['public Point {..throw new'],
        p: 'The compact form omits the parameter list and the assignments; your code runs **before** the fields are assigned. Use it to validate or normalise (`name = name.strip();`, `tags = List.copyOf(tags);`).\n\nOther constructors must delegate to the canonical one with `this(...)`.',
        v: { 'new Point(-1, 2)': 'IllegalArgumentException' } },
      { t: 'Where records fit', k: 'interview', show: 'src fld ctor acc eq chk',
        p: 'Good for DTOs, API responses, map keys, events, multiple return values, and **local records** inside a method for intermediate stream results.\n\nNot for JPA entities (need mutability, no-arg constructor, proxies) or anything with identity. Records can implement interfaces, including sealed ones, and can be generic: `record Pair<A, B>(A a, B b) {}`.',
        v: { 'good for': 'values, DTOs, keys', 'not for': 'JPA entities' } },
    ],
    tl: ['`record` = final class with private final fields, canonical ctor, accessors, equals/hashCode/toString.', 'Accessors are `x()`, not `getX()`.', 'Compact constructor for validation/normalisation; runs before assignment.', 'No extra instance fields; can implement interfaces; can be generic and local.', 'Shallowly immutable: copy mutable components.'],
    cs: `record Range(int lo, int hi) {
  Range { if (lo > hi) throw new IllegalArgumentException(); }
}`,
    iq: [
      { q: 'What does the compiler generate for a record?', lvl: 'core', a: 'A final class extending `java.lang.Record` with a private final field per component, a canonical constructor, a public accessor per component (named after it), and `equals`, `hashCode` and `toString` based on all components.' },
      { q: 'Can a record have mutable state or extend another class?', lvl: 'mid', a: 'It cannot extend a class (it already extends `Record`) and cannot declare extra instance fields; its fields are final. But components can reference mutable objects (e.g. a `List`), so records are only shallowly immutable unless you copy in the compact constructor.' },
      { q: 'Records vs Lombok @Value?', lvl: 'mid', a: 'Records are a language feature: no annotation processor, understood by the compiler, reflection (`getRecordComponents`), serialization and pattern matching (record patterns in Java 21). Lombok offers more knobs (builders, getters named getX) but adds a build dependency and works by hacking javac.' },
    ],
    quiz: [
      { q: 'Given `record User(String name) {}`, how do you read the name?', o: ['`u.getName()`', '`u.name`', '`u.name()`', '`u.get("name")`'], a: 2, x: 'Record accessors use the component name. The field itself is private.' },
      { q: 'Which declaration compiles?', o: ['`record A(int x) { int y; }`', '`record A(int x) extends Object {}`', '`record A(int x) implements Comparable<A> { public int compareTo(A o) { return 0; } }`', '`record A(int x) { void setX(int v) { x = v; } }`'], a: 2, x: 'Records can implement interfaces. They cannot add instance fields, extend classes, or reassign final fields.' },
    ],
  });

  /* ------------------------------------------------------------ sealed */
  JU.lesson({
    id: 'sealed', mod: 'modern', title: 'Sealed classes & interfaces',
    sub: 'Closed hierarchies: you decide exactly who may extend a type.',
    alt: 'A sealed Shape interface with three permitted subtypes and one rejected class.',
    nodes: {
      sh: N(3.4, 0, 'sealed interface\nShape', 'acc', 3.8, 2.2),
      c: N(0, 4.2, 'record Circle\nfinal', 'ok', 3.2, 2),
      s: N(3.8, 4.2, 'record Square\nfinal', 'ok', 3.2, 2),
      r: N(7.6, 4.2, 'Rect\nnon-sealed', 'warn', 3.2, 2),
      w: N(11, 1.4, 'class Hexagon\nnot permitted', 'bad', 3.2, 2),
      any: N(7.6, 8, 'anything may\nextend Rect', 'ghost', 3.2, 2),
    },
    code: `
public sealed interface Shape permits Circle, Square, Rect {}

public record Circle(double r) implements Shape {}         // records are final
public record Square(double side) implements Shape {}
public non-sealed class Rect implements Shape {            // reopens the hierarchy
    double w, h;
}

final class Hexagon implements Shape {}   // ERROR: not listed in permits

static double area(Shape s) {
    if (s instanceof Circle c) return Math.PI * c.r() * c.r();
    if (s instanceof Square q) return q.side() * q.side();
    if (s instanceof Rect r)   return r.w * r.h;
    throw new AssertionError();          // Java 17: compiler can't prove exhaustive here
}`,
    vt: 'Shape',
    steps: [
      { t: 'Open by default', k: 'concept', show: 'sh', ks: { sh: 'obj' }, lb: { sh: 'interface Shape\nanyone can implement' },
        p: 'Normally any class anywhere can implement an interface or extend a non-final class. That is great for frameworks, but for modelling a **fixed set of cases** (payment results, AST nodes, shapes) it means the compiler can never know you handled them all.',
        v: { subtypes: 'unknown, unbounded' } },
      { t: 'sealed … permits', k: 'java17', show: 'sh c s r', e: 'c>sh|permits;s>sh|permits;r>sh|permits', hot: 'sh', hl: ['sealed interface Shape permits'],
        p: '`sealed` plus `permits` lists **exactly** which classes may directly extend or implement the type. Final in Java 17.\n\nIf all subclasses are in the same file, `permits` can be omitted and the compiler infers it.',
        v: { subtypes: 'Circle, Square, Rect' } },
      { t: 'Strangers are rejected', k: 'pitfall', show: 'sh c s r w', e: 'c>sh;s>sh;r>sh;w>sh|compile error|bad', hot: 'w', hl: ['final class Hexagon'],
        p: '`Hexagon` is not in the list, so `implements Shape` is a **compile error**. Permitted subclasses must be in the same module (or the same package, in the unnamed module).',
        v: { Hexagon: 'rejected' } },
      { t: 'Every subclass picks a modifier', k: 'concept', show: 'sh c s r any', e: 'c>sh;s>sh;r>sh;any>r|extends|dash', hot: 'r', hl: ['record Circle', 'non-sealed class Rect'],
        p: 'A permitted subclass must declare one of:\n- `final`: no further subclasses (records and enums are implicitly final);\n- `sealed`: its own closed list;\n- `non-sealed`: reopens that branch to anyone.\n\nThat makes the author\'s intent explicit at every level.',
        v: { Circle: 'final', Square: 'final', Rect: 'non-sealed' } },
      { t: 'Exhaustiveness', k: 'deep', show: 'sh c s r', e: 'c>sh;s>sh;r>sh', ks: { c: 'ok', s: 'ok', r: 'ok' }, hl: ['static double area..throw new AssertionError'],
        p: 'Because the set of subtypes is known, the compiler can check you handled every case. In Java 17 that check applies to `switch` with patterns, which is a **preview** feature (`--enable-preview`); it became final in **Java 21**:\n\n`return switch (s) { case Circle c -> …; case Square q -> …; case Rect r -> …; };` — no `default`, and adding a fourth shape breaks the build exactly where you must handle it.',
        v: { 'Java 17': 'instanceof chain', 'Java 21': 'exhaustive switch' } },
      { t: 'Sealed + records = sum types', k: 'interview', show: 'sh c s r', e: 'c>sh;s>sh;r>sh',
        p: 'This is how Java models **algebraic data types**: a sealed interface is the "one of", records are the "with these fields". It is data-oriented programming: behaviour lives in functions that switch over the cases, instead of in virtual methods.\n\nUse it for closed domains; keep classic polymorphism when new subtypes should be addable without touching existing code.',
        v: { 'sum type': 'sealed interface', 'product type': 'record' } },
    ],
    tl: ['`sealed ... permits` restricts direct subtypes to a known list (final in 17).', 'Subtypes must be `final`, `sealed` or `non-sealed`; records/enums are final.', 'Permitted subtypes live in the same module/package.', 'Enables exhaustive pattern switches (preview in 17, final in 21).', 'Sealed + records ≈ algebraic data types.'],
    iq: [
      { q: 'What problem do sealed classes solve?', lvl: 'mid', a: 'They let the author restrict which classes may extend a type, modelling a closed set of alternatives. This documents intent, prevents unwanted extension, and lets the compiler check exhaustiveness in pattern matching, so adding a new case surfaces every place that must handle it.' },
      { q: 'What modifiers must a permitted subclass have?', lvl: 'mid', a: 'Exactly one of `final`, `sealed` (with its own permits) or `non-sealed`. Records and enums are implicitly final.' },
    ],
    quiz: [
      { q: 'A permitted subclass of a sealed class has no `final`, `sealed` or `non-sealed` modifier. What happens?', o: ['It defaults to final', 'Compile error', 'It defaults to non-sealed', 'Runtime error'], a: 1, x: 'The modifier is mandatory for classes (records and enums are implicitly final).' },
    ],
  });

  /* ------------------------------------------------------------ pattern matching */
  JU.lesson({
    id: 'patterns', mod: 'modern', title: 'Pattern matching & switch expressions',
    sub: 'instanceof with binding, flow scoping, arrow switches, yield and exhaustiveness.',
    alt: 'An object flowing through an instanceof test into a typed binding, then switch arms.',
    nodes: {
      o: N(0, 1.6, 'Object o\n"hello"', 'obj', 3.2, 2.2),
      t: N(4.4, 1.6, 'instanceof\nString s', 'ref', 3.4, 2.2),
      b: N(9, 0, 's: String\nin scope', 'ok', 3.2, 2),
      no: N(9, 3.6, 'no binding\nother', 'ghost', 3.2, 2),
      sw: N(0, 6, 'switch (month)', 'stack', 3.2, 2),
      a1: N(4.4, 6, 'FEBRUARY → 28', 'obj', 3.4, 1.8),
      a2: N(8.4, 6, 'APR JUN SEP NOV\n→ 30', 'obj', 3.6, 1.8),
      a3: N(4.4, 9.4, 'default → {\nyield 31; }', 'obj', 3.4, 1.8),
    },
    code: `
static String describe(Object o) {
    // before Java 16
    if (o instanceof String) {
        String s = (String) o;
        return "String of " + s.length();
    }
    // Java 16: test + cast + bind in one
    if (o instanceof Integer i && i > 0) {
        return "positive int " + i;
    }
    if (!(o instanceof Long l)) return "other";
    return "long " + l;                      // l in scope: flow scoping
}

static int days(Month m) {
    return switch (m) {                       // Java 14: switch expression
        case FEBRUARY -> 28;
        case APRIL, JUNE, SEPTEMBER, NOVEMBER -> 30;
        default -> {
            int d = 31;
            yield d;                          // yield a value from a block
        }
    };
}`,
    vt: 'Evaluation',
    steps: [
      { t: 'The old dance', k: 'concept', show: 'o t', e: 'o>t|test', hl: ['if (o instanceof String) {..String s = (String) o;'],
        p: 'Before Java 16: test with `instanceof`, then cast, then assign to a new variable. Three mentions of `String`, and a cast that can silently drift from the test after refactoring.',
        v: { o: '"hello"' } },
      { t: 'Test and bind in one step', k: 'java17', show: 'o t b no', e: 'o>t|test;t>b|true → bind|ok;t>no|false', hot: 'b', hl: ['o instanceof Integer i && i > 0'],
        p: '`o instanceof Integer i` tests, casts and binds `i` only if the test succeeds. Because `&&` evaluates the right side only when the left is true, `i` is usable in `i > 0`.\n\nWith `||` it would not be in scope: the right side runs exactly when the match failed.',
        v: { o: '"hello"', 'instanceof Integer': 'false', binding: 'none' } },
      { t: 'Flow scoping', k: 'deep', show: 'o t b no', e: 'o>t;t>b|definitely matched|ok', lb: { t: 'instanceof\nLong l', b: 'l: Long\nafter the if' }, hl: ['if (!(o instanceof Long l))', 'return "long " + l'],
        p: 'A binding is in scope wherever the compiler can prove the match succeeded. After `if (!(o instanceof Long l)) return ...;` the rest of the method can use `l`, because reaching it means the test was true.\n\nThis enables guard-clause style without nesting.',
        v: { binding: 'l', scope: 'rest of method' } },
      { t: 'Switch as an expression', k: 'java17', show: 'sw a1 a2 a3', e: 'sw>a1;sw>a2;sw>a3', hot: 'sw', hl: ['return switch (m)..};'],
        p: 'Since Java 14 `switch` can **produce a value**. Arrow arms (`->`) never fall through, so no `break`. One arm can list several labels: `case APRIL, JUNE, ...`.\n\nA switch expression must be **exhaustive**: every possible value must be covered, here via `default`. For enums you may list all constants instead.',
        v: { 'days(FEBRUARY)': '28', 'days(JUNE)': '30' } },
      { t: 'yield from a block', k: 'code', show: 'sw a1 a2 a3', e: 'sw>a3|other months|hot', hot: 'a3', hl: ['default -> {..yield d;'],
        p: 'When an arm needs statements, use a block and `yield` the result. (`return` would return from the enclosing method, which is not allowed inside a switch expression.)\n\nOld-style `case X:` labels still work inside switch expressions with `yield`, but then fall-through rules apply again.',
        v: { 'days(MARCH)': '31' } },
      { t: 'Patterns in switch (preview)', k: 'deep', show: 'sw a1 a2 a3', e: 'sw>a1;sw>a2;sw>a3', lb: { sw: 'switch (shape)', a1: 'Circle c → …', a2: 'Square q → …', a3: 'Rect r → …' },
        code: `
// Java 17: preview (--enable-preview). Final in Java 21.
static double area(Shape s) {
    return switch (s) {
        case Circle c -> Math.PI * c.r() * c.r();
        case Square q -> q.side() * q.side();
        case Rect r   -> r.w * r.h;
    };   // exhaustive because Shape is sealed: no default needed
}`, hl: ['return switch (s)..};'],
        p: 'Type patterns in `case` labels are a **preview** in Java 17 and final in Java 21, along with guards (`case Circle c when c.r() > 10`) and record deconstruction (`case Point(var x, var y)`).\n\nIn interviews, be precise: Java 17 has instanceof patterns (final) and switch patterns (preview).',
        v: { 'Java 17': 'preview', 'Java 21': 'final + record patterns' } },
    ],
    tl: ['`x instanceof T t` tests, casts and binds (final in 16).', 'Bindings follow flow scoping: usable where the match is certain.', 'Switch expressions (14): `->` arms, no fall-through, multiple labels, `yield`.', 'Switch expressions must be exhaustive.', 'Pattern switch is preview in 17, final in 21.'],
    iq: [
      { q: 'What is the difference between a switch statement and a switch expression?', lvl: 'mid', a: 'A switch expression evaluates to a value and must be exhaustive. With arrow labels there is no fall-through. Blocks return a value with `yield`. A switch statement just executes code, need not be exhaustive (pre-patterns), and classic `case:` labels fall through without `break`.' },
      { q: 'When is a pattern variable in scope?', lvl: 'adv', a: 'Wherever the compiler can prove the pattern matched: inside the true branch, on the right of `&&`, and after an `if (!(x instanceof T t)) return;` guard. Not on the right of `||` or in the else branch.' },
    ],
    quiz: [
      { q: 'Does this compile?', code: `if (o instanceof String s || s.isEmpty()) { }`, o: ['Yes', 'No: `s` is not in scope on the right of `||`', 'Yes, but throws NPE', 'Only with --enable-preview'], a: 1, x: 'The right side of `||` runs only when the match failed, so `s` is not definitely assigned there.' },
      { q: 'What does `yield` do?', o: ['Pauses the thread', 'Returns from the method', 'Produces the value of a switch expression arm', 'Same as `break`'], a: 2, x: '`yield` provides the result of a block arm in a switch expression.' },
    ],
  });

  /* ------------------------------------------------------------ modules */
  JU.lesson({
    id: 'modules', mod: 'modern', title: 'The module system (JPMS)',
    sub: 'requires, exports, opens, services, and why public no longer means public.',
    alt: 'Module boxes connected by requires edges, with exported and hidden packages.',
    nodes: {
      app: N(0, 1.8, 'com.acme.app', 'stack', 3.4, 2.2),
      ord: N(4.6, 1.8, 'com.acme.orders\nmodule-info', 'acc', 3.6, 2.4),
      api: N(9.6, 0, 'orders.api\nexported', 'ok', 3.2, 1.8),
      intl: N(9.6, 3.2, 'orders.internal\nhidden', 'bad', 3.2, 1.8),
      dto: N(9.6, 6.4, 'orders.dto\nopens → jackson', 'warn', 3.2, 1.8),
      sql: N(4.6, 6, 'java.sql', 'obj', 3, 1.8),
      base: N(4.6, -2.6, 'java.base\nalways read', 'ghost', 3, 1.8),
      model: N(0, 6, 'com.acme.model\ntransitive', 'vio', 3.2, 1.8),
    },
    code: `
// src/com.acme.orders/module-info.java
module com.acme.orders {
    requires java.sql;                          // I depend on java.sql
    requires transitive com.acme.model;         // my users get model too
    exports com.acme.orders.api;                // the only public API
    opens com.acme.orders.dto                   // deep reflection allowed
        to com.fasterxml.jackson.databind;
    uses com.acme.spi.PaymentProvider;          // service consumer
}

// in com.acme.app:
module com.acme.app {
    requires com.acme.orders;
}`,
    vt: 'Access from com.acme.app',
    steps: [
      { t: 'A module is a named set of packages', k: 'concept', show: 'ord api intl dto', e: 'ord>api;ord>intl;ord>dto', hot: 'ord', hl: ['module com.acme.orders'],
        p: 'Java 9 added modules: a jar with a `module-info.java` descriptor that declares a name, what it **needs** and what it **offers**.\n\nThe JDK itself is split into ~70 modules (`java.base`, `java.sql`, `java.net.http`…).',
        v: { 'orders.api': '?', 'orders.internal': '?' } },
      { t: 'requires: reliable configuration', k: 'concept', show: 'ord api intl dto sql base', e: 'ord>sql|requires;ord>base|implicit|dash', hl: ['requires java.sql'],
        p: '`requires` declares a dependency. The module system checks at startup that every required module is present, and that no package is split across modules. Missing pieces fail fast instead of `NoClassDefFoundError` at 3 a.m.\n\n`java.base` is required implicitly.',
        v: { 'java.sql': 'readable' } },
      { t: 'exports: strong encapsulation', k: 'deep', show: 'app ord api intl dto', e: 'app>ord|requires;app>api|✓ public types|ok;app>intl|✗ inaccessible|bad', hot: 'intl', hl: ['exports com.acme.orders.api'],
        p: 'Only **exported** packages are accessible to other modules. A `public` class in `orders.internal` is invisible to `com.acme.app`: compile error, and `IllegalAccessError` at run time.\n\nSo "public" now means "public to my module, or to everyone if exported".',
        v: { 'orders.api': 'accessible', 'orders.internal': 'not accessible' } },
      { t: 'opens: for reflection', k: 'concept', show: 'app ord api intl dto', e: 'app>ord|requires;ord>dto|opens to jackson|ref', hot: 'dto', hl: ['opens com.acme.orders.dto..to com.fasterxml'],
        p: '`exports` allows normal compile-time access to public members. Frameworks like Jackson, Hibernate and Spring need **deep reflection** (private fields, `setAccessible(true)`), which requires `opens`.\n\nSince Java 16/17 the JDK\'s own internals are strongly encapsulated; old libraries need `--add-opens java.base/java.lang=ALL-UNNAMED`.',
        v: { 'orders.dto': 'reflection by Jackson only' } },
      { t: 'requires transitive', k: 'concept', show: 'app ord api model', e: 'app>ord|requires;ord>model|transitive|ref;app>model|implied|dash', hot: 'model', hl: ['requires transitive'],
        p: 'If `orders.api` methods return types from `com.acme.model`, every user of `orders` also needs `model`. `requires transitive` passes that readability on, so `app` does not have to list it.',
        v: { 'com.acme.model': 'readable (implied)' } },
      { t: 'Classpath, module path, jlink', k: 'interview', show: 'app ord api intl dto sql base model', e: 'app>ord;ord>sql;ord>model',
        p: 'Code on the classpath lands in the **unnamed module**, which reads everything: that is why most apps still work without `module-info`. A plain jar on the module path becomes an **automatic module** that exports everything.\n\nWith a fully modular app, `jlink` builds a trimmed runtime containing only the modules you use, often under 50 MB.',
        v: { classpath: 'unnamed module', 'plain jar on -p': 'automatic module' } },
    ],
    tl: ['`module-info.java`: name, `requires`, `exports`, `opens`, `uses`/`provides`.', 'Only exported packages are accessible; public ≠ accessible.', '`opens` permits deep reflection; JDK internals need `--add-opens`.', '`requires transitive` re-exports a dependency.', 'Classpath = unnamed module; `jlink` builds custom runtimes.'],
    iq: [
      { q: 'What does the Java Platform Module System give you?', lvl: 'mid', a: 'Reliable configuration (dependencies checked at startup, no split packages) and strong encapsulation (only exported packages are accessible, internals hidden even if public). It also enables `jlink` custom runtimes and made the JDK itself modular.' },
      { q: 'Difference between `exports` and `opens`?', lvl: 'adv', a: '`exports` grants compile-time and run-time access to public types and members of a package. `opens` grants run-time deep reflective access to all members including private ones (needed by serialisation and DI frameworks), but not compile-time access. Both can be qualified with `to <module>`.' },
    ],
    quiz: [
      { q: 'A public class is in a package that its module does not export. Can another module use it?', o: ['Yes, it is public', 'Only via reflection without opens', 'No, it is inaccessible', 'Only from the same jar'], a: 2, x: 'Strong encapsulation: non-exported packages are inaccessible to other modules, regardless of `public`.' },
    ],
  });
})();
