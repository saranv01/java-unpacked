(function () {
  const N = JU.N;
  JU.mod({ id: 'core', n: '02', title: 'Language Core', blurb: 'Pass-by-value, the string pool, boxing traps and initialisation order: the details interviewers love.' });

  /* ------------------------------------------------------------ pass by value */
  JU.lesson({
    id: 'pass-by-value', mod: 'core', title: 'Java is always pass-by-value',
    sub: 'Primitives copy the value; references copy the arrow, never the object.',
    alt: 'Caller and callee frames pointing at Point objects on the heap.',
    nodes: {
      ts: N(-0.3, -1.6, 'STACK', 'txt'), th: N(4.8, -1.6, 'HEAP', 'txt'),
      main: N(0, 0, 'main()\na=5  p=●', 'stack', 3.4, 2.2),
      call: N(0, 4, 'change()\nx=5  q=●', 'stack', 3.4, 2.2),
      o1: N(5, 0.6, 'Point\nx = 1', 'obj', 3, 2),
      o2: N(5, 4.6, 'Point\nx = 99', 'obj', 3, 2),
    },
    code: `
public class PassByValue {
    static void change(int x, Point q) {
        x = 10;              // changes the copy only
        q.x = 42;            // mutates the shared object
        q = new Point(99);   // re-points the copy only
        q.x = 7;             // touches the new object
    }

    public static void main(String[] args) {
        int a = 5;
        Point p = new Point(1);
        change(a, p);
        System.out.println(a + " " + p.x);   // 5 42
    }
}

class Point {
    int x;
    Point(int x) { this.x = x; }
}`,
    vt: 'Variables',
    steps: [
      { t: 'Two locals in main', k: 'code', show: 'ts th main o1', e: 'main>o1|p|ref', hl: ['int a = 5', 'new Point(1)'],
        p: '`a` holds the number 5 directly. `p` holds a **reference** to a `Point` on the heap.\n\nKeep that distinction in mind: a variable never *contains* an object, only a way to find one.',
        v: { 'main.a': '5', 'main.p': '→ Point#1 (x=1)' } },
      { t: 'The call copies both values', k: 'concept', show: 'ts th main call o1', e: 'main>o1|p|ref;call>o1|q|ref', hot: 'call', hl: ['change(a, p)', 'static void change'],
        p: 'Calling `change(a, p)` copies each argument into the new frame. `x` gets a copy of 5. `q` gets a copy of the **reference**, so now two arrows point at the same object.\n\nNothing is passed "by reference" in Java. The reference itself is passed by value.',
        v: { 'main.a': '5', 'main.p': '→ Point#1', 'x': '5', 'q': '→ Point#1' } },
      { t: 'Reassigning a primitive copy', k: 'code', show: 'ts th main call o1', e: 'main>o1|p|ref;call>o1|q|ref', lb: { call: 'change()\nx=10  q=●' }, hl: ['x = 10'],
        p: '`x = 10` overwrites the copy in `change`\'s frame. `main.a` is a different slot and stays 5.',
        v: { 'main.a': '5', 'main.p': '→ Point#1', 'x': '10', 'q': '→ Point#1' } },
      { t: 'Mutating through the reference', k: 'code', show: 'ts th main call o1', e: 'main>o1|p|ref;call>o1|q|hot', lb: { call: 'change()\nx=10  q=●', o1: 'Point\nx = 42' }, hot: 'o1', hl: ['q.x = 42'],
        p: '`q.x = 42` follows the arrow and changes the **object**. Since `main.p` points at the same object, the caller will see 42.\n\nThis is why people wrongly say objects are "passed by reference".',
        v: { 'main.a': '5', 'main.p': '→ Point#1 (x=42)', 'x': '10', 'q': '→ Point#1' } },
      { t: 'Reassigning the reference copy', k: 'pitfall', show: 'ts th main call o1 o2', e: 'main>o1|p|ref;call>o2|q|hot', lb: { call: 'change()\nx=10  q=●', o1: 'Point\nx = 42' }, hot: 'o2', hl: ['q = new Point(99)'],
        p: '`q = new Point(99)` re-points **the copy**. `main.p` still points at the original. A method can never make the caller\'s variable point somewhere else.',
        n: 'This is why a `swap(a, b)` method cannot swap the caller\'s variables in Java.', nt: 'interview',
        v: { 'main.a': '5', 'main.p': '→ Point#1 (x=42)', 'x': '10', 'q': '→ Point#2 (x=99)' } },
      { t: 'Return: copies vanish', k: 'code', show: 'ts th main o1 o2', e: 'main>o1|p|ref', lb: { o1: 'Point\nx = 42', o2: 'Point\nx = 7 (garbage)' }, ks: { o2: 'ghost' }, hl: ['q.x = 7', 'System.out'],
        p: '`q.x = 7` changes the new object, then `change` returns and its frame disappears. Nothing references `Point#2` any more, so it is garbage.\n\nOutput: `5 42`.',
        v: { 'main.a': '5', 'main.p': '→ Point#1 (x=42)', output: '5 42' } },
    ],
    tl: ['Java is strictly pass-by-value.', 'For objects, the value copied is the reference.', 'Callee can mutate the shared object, but cannot re-point the caller\'s variable.', 'Hence no working `swap(a, b)` for caller variables.'],
    iq: [
      { q: 'Is Java pass-by-value or pass-by-reference?', lvl: 'core', a: 'Always **pass-by-value**. For primitives the value is the number itself. For objects the value is a reference, which is copied. The callee can mutate the object through its copy, but reassigning the parameter never affects the caller\'s variable.' },
      { q: 'Why can\'t you write a working `swap(Integer a, Integer b)` in Java?', lvl: 'mid', a: 'The method receives copies of the two references. Swapping the copies changes nothing in the caller. And `Integer` is immutable, so you cannot swap the contents either. You would need a mutable holder, an array, or to return the swapped pair.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `static void f(StringBuilder sb) {
    sb.append("b");
    sb = new StringBuilder("x");
    sb.append("c");
}
// caller:
StringBuilder s = new StringBuilder("a");
f(s);
System.out.println(s);`, o: ['`a`', '`ab`', '`xc`', '`abc`'], a: 1, x: '`append("b")` mutates the shared builder. Reassigning `sb` only changes the local copy, so `"c"` goes to the new builder.' },
      { q: 'What is printed?', code: `static void inc(int[] arr, int n) { arr[0]++; n++; }
int[] a = {1}; int n = 1;
inc(a, n);
System.out.println(a[0] + " " + n);`, o: ['`1 1`', '`2 2`', '`2 1`', '`1 2`'], a: 2, x: 'The array object is shared and mutated; `n` is a copied primitive.' },
    ],
  });

  /* ------------------------------------------------------------ strings */
  JU.lesson({
    id: 'strings', mod: 'core', title: 'Strings: pool, immutability & ==',
    sub: 'Why "java" == "java" is true, new String("java") is not, and StringBuilder exists.',
    alt: 'Stack frame with references into a string pool and the regular heap.',
    nodes: {
      f: N(0, 1.6, 'main()\ns1 s2 s3 s4 v', 'stack', 3.4, 2.4),
      pool: N(4.4, -0.6, 'STRING POOL', 'zone', 5, 3.2),
      lit: N(5, 0.6, '"java"\npooled', 'ok', 3.2, 2),
      ns: N(5, 4.8, 'String\nnew String("java")', 'obj', 3.4, 2),
      bytes: N(9.4, 2.6, 'byte[]\nj a v a', 'vio', 3, 1.8),
      v: N(9.4, 6.2, '"java17"\nnew object', 'warn', 3.2, 2),
      sb: N(9.4, 6.2, 'StringBuilder\n0,1,2,', 'ref', 3.4, 2),
    },
    code: `
public class Strings {
    public static void main(String[] args) {
        String s1 = "java";                 // literal -> pool
        String s2 = "java";                 // same pooled object
        String s3 = new String("java");     // new heap object
        String s4 = s3.intern();            // the pooled one

        System.out.println(s1 == s2);       // true
        System.out.println(s1 == s3);       // false
        System.out.println(s1.equals(s3));  // true
        System.out.println(s1 == s4);       // true

        String v = s1.concat("17");         // new String; s1 unchanged

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 3; i++) sb.append(i).append(',');
        System.out.println(sb);             // 0,1,2,
    }
}`,
    vt: 'Comparisons',
    steps: [
      { t: 'Literals live in the pool', k: 'concept', show: 'f pool lit', e: 'f>lit|s1, s2|ref', hot: 'lit', hl: ['String s1', 'String s2'],
        p: 'String literals are **interned**: the JVM keeps one `String` per distinct literal in the **string pool** (a table on the heap since Java 7). Both `s1` and `s2` get the same reference.',
        v: { 's1 == s2': 'true' } },
      { t: 'new always means new', k: 'concept', show: 'f pool lit ns', e: 'f>lit|s1, s2|ref;f>ns|s3|ref', hot: 'ns', hl: ['new String("java")'],
        p: '`new String("java")` creates a fresh object outside the pool, every time. It has the same characters but a different identity.\n\nThere is almost never a reason to write `new String(...)` in real code.',
        v: { 's1 == s2': 'true', 's1 == s3': 'false' } },
      { t: '== vs equals', k: 'pitfall', show: 'f pool lit ns', e: 'f>lit|s1, s2|ref;f>ns|s3|ref', hl: ['s1 == s2', 's1 == s3', 's1.equals(s3)'],
        p: '- `==` compares **references**: is it the same object?\n- `equals` compares **contents**: same characters?\n\nCode that compares strings with `==` often passes tests (literals are pooled) and fails in production (strings from input, files or concatenation are not).',
        n: 'Use `"expected".equals(input)` or `Objects.equals(a, b)` to stay null-safe.', nt: 'tip',
        v: { 's1 == s2': 'true', 's1 == s3': 'false', 's1.equals(s3)': 'true' } },
      { t: 'intern() returns the pooled copy', k: 'code', show: 'f pool lit ns', e: 'f>lit|s1, s2, s4|ref;f>ns|s3|ref', hot: 'lit', hl: ['s3.intern()', 's1 == s4'],
        p: '`s3.intern()` looks up an equal string in the pool and returns that instance (adding one if missing). So `s4 == s1`.\n\nInterning can deduplicate huge numbers of repeated strings, but G1\'s `-XX:+UseStringDeduplication` usually does that for you.',
        v: { 's1 == s3': 'false', 's1 == s4': 'true' } },
      { t: 'Immutable: every change is a new String', k: 'concept', show: 'f pool lit ns v', e: 'f>lit|s1|ref;f>v|v|hot', hot: 'v', hl: ['s1.concat("17")'],
        p: '`String` is final and its contents never change. `concat`, `replace`, `toUpperCase` all return **new** strings; `s1` is still `"java"`.\n\nImmutability is what makes the pool safe, lets `String` cache its `hashCode`, and makes strings safe to share across threads and to use as `HashMap` keys or class names.',
        v: { s1: '"java"', v: '"java17"' } },
      { t: 'Build in loops with StringBuilder', k: 'code', show: 'f pool lit sb', e: 'f>lit|s1|ref;f>sb|sb|ref', hot: 'sb', hl: ['new StringBuilder()..System.out.println(sb)'],
        p: '`s += x` inside a loop creates a new string per iteration: O(n²) copying and lots of garbage. `StringBuilder` appends into one growable buffer.\n\nFor a single expression like `a + b + c`, javac already does the right thing (since Java 9 via `invokedynamic` and `StringConcatFactory`).',
        n: '`StringBuffer` is the old synchronized version. Prefer `StringBuilder` unless you truly share it across threads.', nt: 'notice',
        v: { sb: '"0,1,2,"', allocations: '1 builder (+ growth)' } },
      { t: 'Inside a String (Java 9+)', k: 'deep', show: 'f pool lit bytes', e: 'f>lit|s1|ref;lit>bytes|value', hot: 'bytes',
        p: 'Since Java 9, **compact strings** store characters in a `byte[]` plus a `coder` flag: LATIN1 (1 byte per char) when possible, UTF16 otherwise. Mostly-ASCII apps save close to half their string memory.\n\nThe `hash` field caches `hashCode()` after the first call, which is why strings are fast map keys.',
        v: { value: 'byte[4]', coder: 'LATIN1', hash: 'cached on first use' } },
    ],
    tl: ['Literals are interned in the string pool (on the heap since Java 7).', '`==` compares references; use `equals` / `Objects.equals` for text.', '`String` is immutable: pool safety, cached hash, thread safety, security.', 'Use `StringBuilder` in loops; single `+` expressions are already optimised.', 'Compact strings (Java 9): `byte[]` + coder, LATIN1 or UTF16.'],
    cs: `"a".equals(s)            // null-safe compare
Objects.equals(a, b)
String.join(",", list)
"x".repeat(3)            // Java 11
"  hi ".strip()          // Java 11, Unicode-aware`,
    iq: [
      { q: 'Why is String immutable in Java?', lvl: 'core', a: 'So it can be safely shared: the string pool depends on it, the hash code can be cached, strings are inherently thread-safe, and security-sensitive values (class names, file paths, URLs, hostnames) cannot be changed after validation. It also makes strings reliable `HashMap` keys.' },
      { q: 'How many objects does `new String("hello")` create?', lvl: 'mid', a: 'Usually one at run time: the new `String` object. The literal `"hello"` is pooled when the class is loaded/resolved (if not already present), so it may or may not be "created" by this line. In modern JDKs the new String shares the literal\'s internal `byte[]`.' },
      { q: 'String vs StringBuilder vs StringBuffer?', lvl: 'core', a: '`String` is immutable. `StringBuilder` is a mutable, unsynchronized buffer for building text. `StringBuffer` is the same API with synchronized methods, rarely needed today. Use `StringBuilder` for concatenation in loops.' },
    ],
    quiz: [
      { q: 'What does this print?', code: `String a = "hi";
String b = "h" + "i";
String c = "h";
String d = c + "i";
System.out.println((a == b) + " " + (a == d));`, o: ['`true true`', '`true false`', '`false false`', '`false true`'], a: 1, x: '`"h" + "i"` is a compile-time constant folded to `"hi"` and pooled. `c + "i"` is computed at run time and produces a new String.' },
      { q: 'Which is safest when `input` may be null?', o: ['`input.equals("yes")`', '`input == "yes"`', '`"yes".equals(input)`', '`input.compareTo("yes") == 0`'], a: 2, x: 'Calling `equals` on the literal never throws. `Objects.equals(input, "yes")` also works.' },
    ],
  });

  /* ------------------------------------------------------------ boxing */
  JU.lesson({
    id: 'boxing', mod: 'core', title: 'Autoboxing & the Integer cache',
    sub: 'Why 127 == 127 but 128 != 128, and where unboxing throws NullPointerException.',
    alt: 'A row of cached Integer objects and two separate Integer 128 objects.',
    nodes: {
      f: N(0, 1.2, 'main()\na b c d', 'stack', 3.2, 2.2),
      tc: N(4, -1.4, 'Integer cache', 'txt'),
      c0: N(4, 0, '-128', 'ok', 1.2, 1.2, 0.5), c1: N(5.4, 0, '…', 'ok', 1.2, 1.2, 0.5), c2: N(6.8, 0, '126', 'ok', 1.2, 1.2, 0.5), c3: N(8.2, 0, '127', 'ok', 1.2, 1.2, 0.5),
      o1: N(4.2, 3.6, 'Integer\n128', 'obj', 2.6, 1.8),
      o2: N(7.6, 3.6, 'Integer\n128', 'obj', 2.6, 1.8),
      npe: N(4.6, 3.6, 'NullPointerException\nn.intValue()', 'bad', 4, 2),
      g1: N(4.2, 3.6, 'Long', 'ghost', 1.6, 1.2), g2: N(6, 3.6, 'Long', 'ghost', 1.6, 1.2), g3: N(7.8, 3.6, 'Long', 'ghost', 1.6, 1.2), g4: N(9.6, 3.6, 'Long', 'ghost', 1.6, 1.2),
    },
    code: `
public class Boxing {
    public static void main(String[] args) {
        Integer a = 127, b = 127;          // Integer.valueOf(127)
        System.out.println(a == b);        // true  (same cached object)

        Integer c = 128, d = 128;
        System.out.println(c == d);        // false (two objects)
        System.out.println(c.equals(d));   // true

        Integer n = null;
        int x = n;                         // NullPointerException

        Long total = 0L;
        for (long i = 0; i < 1_000; i++) {
            total += i;                    // unbox, add, box: 1,000 objects
        }
    }
}`,
    vt: 'Results',
    steps: [
      { t: 'Boxing is a method call', k: 'concept', show: 'f tc c0 c1 c2 c3', hl: ['Integer a = 127'],
        p: 'Writing `Integer a = 127` compiles to `Integer.valueOf(127)`. Reading it back as an `int` compiles to `a.intValue()`.\n\n`valueOf` does not always allocate: for values from -128 to 127 it returns a **cached** instance created at startup.',
        v: { 'a == b': '?' } },
      { t: '127: the same object', k: 'code', show: 'f tc c0 c1 c2 c3', e: 'f>c3|a, b|ref', hot: 'c3', hl: ['a == b'],
        p: 'Both `a` and `b` get the cached `Integer(127)`. `==` compares references, and they are the same reference, so it prints `true`. By accident.',
        v: { 'a == b': 'true' } },
      { t: '128: two objects', k: 'pitfall', show: 'f tc c0 c1 c2 c3 o1 o2', e: 'f>c3|a, b|ref;f>o1|c|ref;f>o2|d|ref', hot: 'o1 o2', hl: ['Integer c = 128', 'c == d'],
        p: '128 is outside the cache, so each `valueOf(128)` allocates a new `Integer`. `c == d` compares two different objects and prints `false`.\n\nThe same code "works" for small IDs in tests and breaks with real data.',
        v: { 'a == b': 'true', 'c == d': 'false' } },
      { t: 'Compare boxed values with equals', k: 'concept', show: 'f tc c0 c1 c2 c3 o1 o2', e: 'f>o1|c|ref;f>o2|d|ref', ks: { o1: 'ok', o2: 'ok' }, hl: ['c.equals(d)'],
        p: '`c.equals(d)` compares the numeric values. Alternatively unbox explicitly: `c.intValue() == d.intValue()`, or compare with a primitive: `c == 128` unboxes `c`.\n\nRule of thumb: never use `==` between two wrapper objects.',
        v: { 'a == b': 'true', 'c == d': 'false', 'c.equals(d)': 'true' } },
      { t: 'Unboxing null throws', k: 'pitfall', show: 'f npe', e: 'f>npe|int x = n|bad', hot: 'npe', hl: ['Integer n = null', 'int x = n'],
        p: '`int x = n` becomes `n.intValue()`. If `n` is `null`, that is a `NullPointerException` on a line with no visible method call.\n\nClassic sources: `map.get(key)` returning null into an `int`, or a ternary mixing `int` and `Integer` (`flag ? map.get(k) : 0` unboxes the map value).',
        v: { 'x': 'NPE' } },
      { t: 'Boxing in hot loops', k: 'pitfall', show: 'f g1 g2 g3 g4', e: 'f>g4|total|ref', hl: ['Long total = 0L', 'total += i'],
        p: '`total += i` on a `Long` means unbox, add, then box a brand-new `Long` every iteration (values above 127 are not cached). That is pure garbage and pointer chasing.\n\nUse `long` for arithmetic, and primitive streams (`IntStream`, `LongStream`) instead of `Stream<Integer>`.',
        v: { iterations: '1,000', 'Long objects': '~1,000' } },
    ],
    tl: ['Autoboxing = `valueOf`, unboxing = `xxxValue()`.', 'Integer/Short/Byte/Long cache -128..127; Character 0..127; Boolean both. No Float/Double cache.', 'Never compare wrappers with `==`.', 'Unboxing `null` throws NPE, including in ternaries.', 'Prefer primitives and primitive streams in hot code.'],
    cs: `Integer.valueOf(127) == Integer.valueOf(127) // true (cache)
Integer.valueOf(128) == Integer.valueOf(128) // false
-XX:AutoBoxCacheMax=1000   // raise Integer cache upper bound`,
    iq: [
      { q: 'Why does `Integer a = 127, b = 127; a == b` print true but with 128 prints false?', lvl: 'core', a: 'Autoboxing uses `Integer.valueOf`, which returns cached instances for -128 to 127. Within that range both variables reference the same object; outside it each call creates a new object, so `==` (reference comparison) is false. Use `equals`.' },
      { q: 'Where can autoboxing cause a NullPointerException?', lvl: 'mid', a: 'Whenever a null wrapper is unboxed: assigning to a primitive, arithmetic, comparisons with primitives, and conditional expressions where one branch is primitive (the whole expression becomes primitive). Example: `int v = map.get("missing");` or `Integer r = flag ? map.get(k) : 0;`.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `Long a = 100L, b = 100L;
Long c = 1000L, d = 1000L;
System.out.println((a == b) + " " + (c == d));`, o: ['`true true`', '`true false`', '`false false`', 'Compile error'], a: 1, x: '`Long.valueOf` also caches -128..127.' },
      { q: 'What happens?', code: `Map<String, Integer> m = new HashMap<>();
int count = m.get("x");`, o: ['`count` is 0', 'Compile error', '`NullPointerException`', '`ClassCastException`'], a: 2, x: '`get` returns null and unboxing null throws. Use `m.getOrDefault("x", 0)`.' },
    ],
  });

  /* ------------------------------------------------------------ init order */
  JU.lesson({
    id: 'init-order', mod: 'core', title: 'Initialisation order',
    sub: 'Static blocks, field initialisers, instance blocks, constructors, and the overridable-call trap.',
    alt: 'A sequence of initialisation steps across a parent and child class.',
    nodes: {
      tb: N(-0.2, -1.5, 'BASE', 'txt'), tc: N(4.6, -1.5, 'CHILD', 'txt'),
      s1: N(0, 0, '1 Base static {}\nonce per class', 'vio', 3.6, 2),
      s2: N(4.8, 0, '2 Child static {}\nonce per class', 'vio', 3.6, 2),
      i1: N(0, 3.8, '3 Base fields\n+ instance {}', 'obj', 3.6, 2),
      c1: N(0, 7.6, '4 Base()\nbody runs', 'obj', 3.6, 2),
      h: N(4.8, 7.6, 'hello() → Child\nname = null', 'bad', 3.6, 2),
      i2: N(4.8, 3.8, '5 Child fields\n+ instance {}', 'obj', 3.6, 2),
      c2: N(9.6, 3.8, '6 Child()\nbody runs', 'obj', 3.6, 2),
    },
    code: `
class Base {
    static { System.out.println("1 Base static"); }
    { System.out.println("3 Base instance block"); }
    Base() {
        System.out.println("4 Base constructor");
        hello();                                // overridable call!
    }
    void hello() { System.out.println("Base.hello"); }
}

class Child extends Base {
    static { System.out.println("2 Child static"); }
    private String name = "child";
    { System.out.println("5 Child instance block"); }
    Child() {
        super();                                // implicit if omitted
        System.out.println("6 Child constructor");
    }
    @Override void hello() { System.out.println("Child.hello name=" + name); }
}

public class InitOrder {
    public static void main(String[] args) {
        new Child();
        new Child();
    }
}`,
    vt: 'Console',
    steps: [
      { t: 'Class init: parent first', k: 'concept', show: 'tb tc s1 s2', e: 's1>s2', hot: 's1 s2', hl: ['1 Base static', '2 Child static'],
        p: 'The first `new Child()` triggers class initialisation. A superclass is always initialised before its subclass, so `Base`\'s static block runs, then `Child`\'s.\n\nStatic initialisers and static field initialisers run **once**, in source order.',
        v: { out: '1, 2' } },
      { t: 'Constructor chains to super()', k: 'concept', show: 'tb tc s1 s2 i1', e: 's1>i1|then', hot: 'i1', hl: ['super();', '3 Base instance block'],
        p: 'Every constructor starts by calling a superclass constructor, explicitly or implicitly. Before `Base()`\'s body runs, `Base`\'s **instance field initialisers and instance blocks** run, in source order.',
        v: { out: '1, 2, 3' } },
      { t: 'Base constructor body', k: 'code', show: 'tb tc s1 s2 i1 c1', e: 'i1>c1', hot: 'c1', hl: ['4 Base constructor'],
        p: 'Now the body of `Base()` runs. At this moment the object already *is* a `Child` (its class never changes), but `Child`\'s fields still hold their **default values**.',
        v: { out: '1, 2, 3, 4', 'name': 'null (default)' } },
      { t: 'The overridable-call trap', k: 'pitfall', show: 'tb tc s1 s2 i1 c1 h', e: 'i1>c1;c1>h|virtual call|bad', hot: 'h', hl: ['hello();', 'Child.hello name='],
        p: '`hello()` is virtual, so it dispatches to `Child.hello`, which reads `name` before `Child`\'s initialiser has run: it prints `name=null`.\n\nNever call overridable methods from a constructor. Make them `private` or `final`, or move the logic out of the constructor.',
        n: 'This is item 19 in Effective Java, and a common "what does this print?" question.', nt: 'interview',
        v: { out: '1, 2, 3, 4, hello null', 'name': 'null' } },
      { t: 'Child fields, then Child body', k: 'code', show: 'tb tc s1 s2 i1 c1 h i2 c2', e: 'c1>i2;i2>c2', ks: { h: 'ghost' }, hot: 'i2 c2', hl: ['private String name', '5 Child instance block', '6 Child constructor'],
        p: 'Back in `Child()`: after `super()` returns, `Child`\'s field initialisers and instance blocks run (`name = "child"`, block 5), then the rest of `Child()`\'s body (6).',
        v: { out: '1 2 3 4 hello 5 6', 'name': '"child"' } },
      { t: 'Second object: no statics', k: 'concept', show: 'tb tc s1 s2 i1 c1 h i2 c2', e: 'i1>c1;c1>h;c1>i2;i2>c2', ks: { s1: 'ghost', s2: 'ghost', h: 'bad' }, hl: ['new Child();'],
        p: 'The second `new Child()` skips steps 1 and 2: classes are initialised once. Output for it is `3, 4, Child.hello name=null, 5, 6`.\n\n**Order to remember:** parent static → child static → (per object) parent instance init → parent constructor → child instance init → child constructor.',
        v: { out: '… 3 4 hello 5 6', 'statics run': 'once' } },
    ],
    tl: ['Statics: superclass first, once per class, in source order.', 'Per object: super instance init → super ctor body → own instance init → own ctor body.', 'Fields hold defaults (0/null/false) until their initialiser runs.', 'Never call overridable methods from constructors.'],
    iq: [
      { q: 'What is the order of initialisation when creating a subclass instance?', lvl: 'mid', a: 'If not yet initialised: superclass static initialisers, then subclass static initialisers. Then for the object: superclass instance field initialisers and instance blocks, superclass constructor body, subclass instance field initialisers and instance blocks, subclass constructor body.' },
      { q: 'Why is calling an overridable method from a constructor dangerous?', lvl: 'mid', a: 'The overriding method in the subclass runs before the subclass\'s fields are initialised, so it observes default values (null, 0). It can also expose a partially constructed `this`. Make such methods private/final or avoid the call.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `class A { A() { System.out.print("A"); } }
class B extends A {
  int x = init();
  B() { System.out.print("B"); }
  int init() { System.out.print("x"); return 1; }
}
new B();`, o: ['`ABx`', '`AxB`', '`xAB`', '`BAx`'], a: 1, x: '`A()` runs first, then B\'s field initialiser (`init()` prints x), then B\'s constructor body.' },
    ],
  });
})();
