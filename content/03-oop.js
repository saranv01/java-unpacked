(function () {
  const N = JU.N;
  JU.mod({ id: 'oop', n: '03', title: 'Object-Oriented Java', blurb: 'Dynamic dispatch, interfaces vs abstract classes, equals/hashCode, immutability and nested classes.' });

  /* ------------------------------------------------------------ dispatch */
  JU.lesson({
    id: 'dispatch', mod: 'oop', title: 'Polymorphism & dynamic dispatch',
    sub: 'Overriding is decided at run time, overloading at compile time. Statics and fields never dispatch.',
    alt: 'A variable of type Animal pointing at a Dog object whose class table resolves sound().',
    nodes: {
      ref: N(0, 1.6, 'Animal a\nstatic type', 'stack', 3.2, 2.2),
      obj: N(4.4, 1.6, 'Dog object\nheader → Dog', 'obj', 3.4, 2.2),
      vD: N(9, 0, 'Dog vtable\nsound → Dog', 'hot', 3.6, 2),
      vA: N(9, 3.8, 'Animal vtable\nsound → Animal', 'obj', 3.6, 2),
      jc: N(0, 5.6, 'javac\nchooses signature', 'ref', 3.2, 2),
      g1: N(4.4, 5.6, 'greet(Animal)\nchosen', 'ok', 3.4, 2),
      g2: N(4.4, 9.2, 'greet(Dog)\nnot chosen', 'ghost', 3.4, 2),
      st: N(9, 7.4, 'Animal.kind()\nstatic, no dispatch', 'warn', 3.6, 2),
    },
    code: `
class Animal {
    String sound() { return "..."; }
    static String kind() { return "animal"; }
    void greet(Animal a) { System.out.println("animal-greet"); }
    void greet(Dog d)    { System.out.println("dog-greet"); }
}

class Dog extends Animal {
    @Override String sound() { return "woof"; }
    static String kind() { return "dog"; }      // hides, not overrides
}

public class Dispatch {
    public static void main(String[] args) {
        Animal a = new Dog();
        System.out.println(a.sound());   // woof
        System.out.println(a.kind());    // animal
        a.greet(a);                      // animal-greet
        a.greet(new Dog());              // dog-greet
    }
}`,
    vt: 'Resolution',
    steps: [
      { t: 'Two types for one variable', k: 'concept', show: 'ref obj', e: 'ref>obj|refers to|ref', hl: ['Animal a = new Dog()'],
        p: '`a` has **static type** `Animal`: that is what the compiler knows. The object it points at has **runtime type** `Dog`, stored in the object\'s header.\n\nThe compiler only lets you call methods that exist on `Animal`.',
        v: { 'static type': 'Animal', 'runtime type': 'Dog' } },
      { t: 'Virtual call: look up at run time', k: 'concept', show: 'ref obj vD vA', e: 'ref>obj|refers to|ref;obj>vD|class|hot;vD>vA|super', hot: 'vD', hl: ['a.sound()', '@Override String sound()'],
        p: '`a.sound()` compiles to `invokevirtual Animal.sound()`. At run time the JVM follows the object\'s header to **its** class and uses that class\'s method table (vtable). `Dog` overrides `sound`, so its slot points at `Dog.sound`.\n\nOutput: `woof`.',
        v: { call: 'a.sound()', 'resolved to': 'Dog.sound', output: 'woof' } },
      { t: 'Statics do not dispatch', k: 'pitfall', show: 'ref obj vD vA st', e: 'ref>st|compile-time type|bad', hot: 'st', hl: ['a.kind()', 'static String kind() { return "dog"'],
        p: 'Static methods belong to the class, not the object. `a.kind()` is compiled as `Animal.kind()` from the static type, so it prints `animal`. `Dog.kind` merely **hides** it.\n\nCalling statics through an instance compiles but is misleading; IDEs flag it.',
        v: { call: 'a.kind()', 'resolved to': 'Animal.kind', output: 'animal' } },
      { t: 'Overloads are picked by javac', k: 'pitfall', show: 'ref jc g1 g2', e: 'ref>jc|static type Animal;jc>g1|picks|ok', hot: 'g1', hl: ['a.greet(a)', 'void greet(Animal a)'],
        p: 'Overloaded methods are chosen at **compile time** from the static types of the arguments. `a` is declared `Animal`, so `greet(a)` binds to `greet(Animal)` even though the object is a `Dog`.\n\nOnly the receiver is dynamic (single dispatch). The arguments are not.',
        v: { call: 'a.greet(a)', 'arg static type': 'Animal', output: 'animal-greet' } },
      { t: 'Change the static type, change the overload', k: 'code', show: 'ref jc g1 g2', e: 'jc>g2|picks|ok', ks: { g1: 'ghost', g2: 'ok' }, lb: { g1: 'greet(Animal)\nnot chosen', g2: 'greet(Dog)\nchosen' }, hl: ['a.greet(new Dog())', 'void greet(Dog d)'],
        p: '`new Dog()` has static type `Dog`, so javac picks the more specific `greet(Dog)`.\n\nResolution order javac uses: exact match, then widening (`int` → `long`), then boxing, then varargs.',
        v: { call: 'a.greet(new Dog())', 'arg static type': 'Dog', output: 'dog-greet' } },
      { t: 'What can be inlined', k: 'deep', show: 'ref obj vD vA', e: 'ref>obj|ref;obj>vD|class', ks: { vD: 'ok' },
        p: '`private`, `static`, `final` methods and constructors are not virtual (`invokespecial` / `invokestatic`), so they are trivially inlinable. For virtual calls the JIT uses **class hierarchy analysis** and profiles: if only one implementation is loaded or seen, it devirtualises the call.\n\nSo making methods `final` "for performance" rarely matters in modern JVMs.',
        v: { 'non-virtual': 'private, static, final, ctors', 'JIT': 'CHA + inline caches' } },
    ],
    tl: ['Overriding: chosen at run time from the object\'s class (vtable).', 'Overloading: chosen at compile time from static argument types.', 'Static methods and fields are not polymorphic; statics are hidden, not overridden.', 'Java has single dispatch: only the receiver is dynamic.'],
    iq: [
      { q: 'Overloading vs overriding?', lvl: 'core', a: '**Overloading**: same name, different parameter lists, in the same class hierarchy; resolved at compile time from static types. **Overriding**: a subclass provides a new implementation with the same signature (covariant return allowed); resolved at run time from the object\'s actual class.' },
      { q: 'Can you override a static method?', lvl: 'core', a: 'No. A static method with the same signature in a subclass **hides** the parent\'s. Calls are resolved from the static type at compile time, so there is no polymorphism. `@Override` on it is a compile error.' },
      { q: 'How does the JVM implement virtual dispatch efficiently?', lvl: 'adv', a: 'Each class has a virtual method table; a virtual call loads the object\'s class pointer and jumps through the slot. Interface calls use itables. On top of that HotSpot uses inline caches (monomorphic/bimorphic call sites), class hierarchy analysis and profile-guided inlining, with deoptimisation if a new subclass invalidates an assumption.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `class A { String who() { return "A"; } String hi() { return "hi " + who(); } }
class B extends A { String who() { return "B"; } }
System.out.println(new B().hi());`, o: ['`hi A`', '`hi B`', 'Compile error', '`hi null`'], a: 1, x: '`who()` inside `hi()` is still a virtual call on `this`, which is a B.' },
      { q: 'What is printed?', code: `static void f(Object o) { System.out.print("O"); }
static void f(String s) { System.out.print("S"); }
Object x = "text";
f(x); f("text"); f(null);`, o: ['`SSS`', '`OSS`', '`OSO`', 'Compile error'], a: 1, x: '`x` has static type Object → `f(Object)`. A literal is String → `f(String)`. `null` matches both; the most specific (String) wins.' },
    ],
  });

  /* ------------------------------------------------------------ interfaces */
  JU.lesson({
    id: 'interfaces', mod: 'oop', title: 'Interfaces vs abstract classes',
    sub: 'Default methods, the diamond problem, and when to reach for each.',
    alt: 'Two interfaces with conflicting default methods implemented by one class.',
    nodes: {
      fl: N(0, 0, 'interface Flyer\ndefault move()', 'ref', 3.6, 2),
      sw: N(5, 0, 'interface Swimmer\ndefault move()', 'ref', 3.6, 2),
      duck: N(2.5, 4.2, 'class Duck\nmove() = ?', 'obj', 3.6, 2.2),
      err: N(2.5, 4.2, 'Duck\ncompile error', 'bad', 3.6, 2.2),
      shape: N(9.6, 0, 'abstract Shape\nname, ctor', 'vio', 3.6, 2),
      circ: N(9.6, 4.2, 'Circle\narea()', 'obj', 3.4, 2),
    },
    code: `
interface Flyer {
    default String move() { return "fly"; }
    static Flyer bird() { return new Flyer() {}; }   // static helper (Java 8)
}

interface Swimmer {
    default String move() { return "swim"; }
}

class Duck implements Flyer, Swimmer {
    @Override public String move() {                 // must resolve the conflict
        return Flyer.super.move() + "+" + Swimmer.super.move();
    }
}

abstract class Shape {
    private final String name;                       // state
    protected Shape(String name) { this.name = name; }
    abstract double area();                          // subclass hook
    public String describe() { return name + ": " + area(); }
}

class Circle extends Shape {
    private final double r;
    Circle(double r) { super("circle"); this.r = r; }
    @Override double area() { return Math.PI * r * r; }
}`,
    vt: 'Duck',
    steps: [
      { t: 'Interfaces define capabilities', k: 'concept', show: 'fl sw', hl: ['interface Flyer..}', 'interface Swimmer..}'],
        p: 'An interface is a **contract**: which methods exist, not how objects store data. It cannot have instance fields (only `static final` constants) or constructors.\n\nA class can implement many interfaces, which is Java\'s answer to multiple inheritance of *type*.',
        v: { 'move()': '—' } },
      { t: 'Default methods (Java 8)', k: 'concept', show: 'fl sw', hot: 'fl sw', hl: ['default String move() { return "fly"', 'static Flyer bird'],
        p: '`default` methods let an interface ship an implementation. They exist so library interfaces can **evolve** without breaking every implementor: that is how `Collection.stream()` and `List.sort()` were added in Java 8.\n\nInterfaces can also have `static` methods (Java 8) and `private` helper methods (Java 9).',
        v: { 'Flyer.move()': '"fly"', 'Swimmer.move()': '"swim"' } },
      { t: 'The diamond: a compile error', k: 'pitfall', show: 'fl sw err', e: 'err>fl|implements;err>sw|implements', hot: 'err',
        p: 'If `Duck` implements both and does nothing, which `move()` does it get? Java refuses to guess: **compile error**, "inherits unrelated defaults".\n\nJava has multiple inheritance of behaviour only through defaults, and conflicts are always resolved explicitly.',
        v: { 'move()': 'ambiguous → error' } },
      { t: 'Resolve with X.super.method()', k: 'code', show: 'fl sw duck', e: 'duck>fl|Flyer.super|ok;duck>sw|Swimmer.super|ok', ks: { duck: 'ok' }, lb: { duck: 'class Duck\nfly+swim' }, hl: ['class Duck..}', 'Flyer.super.move()'],
        p: '`Duck` overrides `move()` and can call either default with `Flyer.super.move()`.\n\nThe resolution rules, in order:\n- A method from a **class** (or superclass) always wins over a default.\n- Otherwise the **most specific** interface wins (a sub-interface beats its parent).\n- Otherwise you must override.',
        v: { 'move()': '"fly+swim"' } },
      { t: 'Abstract classes carry state', k: 'concept', show: 'shape circ', e: 'circ>shape|extends', hot: 'shape', hl: ['abstract class Shape..}', 'super("circle")'],
        p: 'An abstract class can have **fields, constructors, protected members** and partially implemented logic (`describe()` calls the abstract `area()`: the template method pattern).\n\nThe cost: a class can extend only **one** class.',
        v: { 'Circle(2).describe()': '"circle: 12.56…"' } },
      { t: 'Choosing', k: 'interview', show: 'fl sw duck shape circ', e: 'duck>fl;duck>sw;circ>shape',
        p: '- Prefer an **interface** to define a type or capability. It keeps implementors free to extend something else and works with lambdas if it has one abstract method.\n- Use an **abstract class** when subclasses genuinely share state or construction logic.\n- A common combo: an interface plus an abstract skeletal implementation (`List` + `AbstractList`).',
        n: 'Modern Java adds a third option: a **sealed** interface with records, for closed sets of types. See Modern Java.', nt: 'tip',
        v: { interface: 'type, many', 'abstract class': 'shared state, one' } },
    ],
    tl: ['Interfaces: no instance state, many per class; default (8), static (8), private (9) methods.', 'Defaults exist for API evolution.', 'Conflicting defaults must be overridden; call `X.super.m()`.', 'Class methods beat interface defaults; more specific interface wins.', 'Abstract classes: state, constructors, single inheritance.'],
    iq: [
      { q: 'Difference between an abstract class and an interface in modern Java?', lvl: 'core', a: 'Interfaces cannot hold instance state or constructors, and a class can implement many. They can have abstract, default, static and private methods. Abstract classes can have fields, constructors, any access level, and a class can extend only one. Use interfaces for types/capabilities, abstract classes for shared implementation and state.' },
      { q: 'How does Java resolve the diamond problem with default methods?', lvl: 'mid', a: 'Class implementations win over interface defaults. Among interfaces, the most specific (sub-interface) wins. If it is still ambiguous, the class must override the method, optionally delegating with `InterfaceName.super.method()`.' },
      { q: 'Why were default methods introduced?', lvl: 'mid', a: 'To evolve interfaces without breaking existing implementations. Java 8 needed to add `stream()`, `forEach`, `removeIf`, `sort` etc. to collection interfaces that millions of classes already implemented.' },
    ],
    quiz: [
      { q: 'Class `C extends B implements I`. `B` has a concrete `hello()`, `I` has `default hello()`. What does `new C().hello()` run?', o: ['`I.hello()`', '`B.hello()`', 'Compile error', 'Depends on declaration order'], a: 1, x: '"Class wins": a method inherited from a superclass takes precedence over an interface default.' },
    ],
  });

  /* ------------------------------------------------------------ equals/hashCode */
  JU.lesson({
    id: 'equals-hashcode', mod: 'oop', title: 'equals & hashCode',
    sub: 'The contract every HashMap relies on, and what breaks when you ignore it.',
    alt: 'Hash buckets with a Point stored in one bucket and a lookup landing in another.',
    nodes: {
      tb: N(-0.2, -1.4, 'HashSet buckets', 'txt'),
      b0: N(0, 0, '0', 'obj', 1.4, 1.4, 0.4), b1: N(1.6, 0, '1', 'obj', 1.4, 1.4, 0.4), b2: N(3.2, 0, '2', 'obj', 1.4, 1.4, 0.4),
      b3: N(4.8, 0, '3', 'obj', 1.4, 1.4, 0.4), b4: N(6.4, 0, '4', 'obj', 1.4, 1.4, 0.4), b5: N(8, 0, '5', 'obj', 1.4, 1.4, 0.4),
      e1: N(0.6, 3.4, 'Point(1,2)\nstored', 'ok', 3, 2),
      q: N(5.6, 3.4, 'Point(1,2)\nlookup', 'ref', 3, 2),
      rule: N(2.6, 3.4, 'a.equals(b)\n⇒ same hashCode', 'vio', 4, 2.2),
    },
    code: `
class Point {
    int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Point)) return false;
        Point p = (Point) o;
        return x == p.x && y == p.y;
    }
    // hashCode() not overridden!
}

Set<Point> set = new HashSet<>();
set.add(new Point(1, 2));
boolean found = set.contains(new Point(1, 2));   // false!`,
    vt: 'HashSet',
    steps: [
      { t: 'The contract', k: 'concept', show: 'rule', hot: 'rule',
        p: '`equals` must be **reflexive, symmetric, transitive, consistent**, and `x.equals(null)` is false.\n\n`hashCode` must be consistent, and above all: **equal objects must have equal hash codes**. Unequal objects may collide; that only costs performance.',
        v: { rule: 'equals ⇒ same hash' } },
      { t: 'add(): hash picks a bucket', k: 'code', show: 'tb b0 b1 b2 b3 b4 b5 e1', e: 'b1>e1|bucket 1', hot: 'b1', hl: ['set.add'],
        p: 'A `HashSet` is a `HashMap` underneath. To store a key it calls `hashCode()`, maps the hash to a bucket index, then stores the entry there.\n\nWithout an override, `hashCode()` is the **identity hash**: effectively random per object.',
        v: { 'p1.hashCode()': '0x6d06d69c (identity)', bucket: '1' } },
      { t: 'contains(): wrong bucket', k: 'pitfall', show: 'tb b0 b1 b2 b3 b4 b5 e1 q', e: 'b1>e1|bucket 1;q>b4|identity hash|bad', ks: { b4: 'bad' }, hot: 'q', hl: ['set.contains'],
        p: 'The lookup object is `equals` to the stored one, but its identity hash is different, so the set looks in **bucket 4**, finds nothing, and never even calls `equals`.\n\n`contains` returns `false`. Same bug makes `HashMap.get` return null.',
        v: { 'p2.hashCode()': '0x7852e922 (identity)', bucket: '4', found: 'false' } },
      { t: 'Fix: hash the same fields', k: 'code', show: 'tb b0 b1 b2 b3 b4 b5 e1 q', e: 'b1>e1|equals ✓|ok;q>b1|hash(1,2)|ok', ks: { b1: 'ok', q: 'ok' }, hot: 'b1',
        code: `
class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override public boolean equals(Object o) {
        return o instanceof Point p && x == p.x && y == p.y;   // Java 16 pattern
    }
    @Override public int hashCode() {
        return Objects.hash(x, y);      // same fields as equals
    }
}
// or simply: record Point(int x, int y) {}`, hl: ['hashCode()..}', 'record Point'],
        p: 'Compute `hashCode` from exactly the fields `equals` compares. Now both points land in bucket 1, the set calls `equals`, and `contains` returns `true`.\n\nA `record` generates a correct `equals`, `hashCode` and `toString` for you.',
        v: { 'hash(1,2)': '994', bucket: '1', found: 'true' } },
      { t: 'Mutable keys get lost', k: 'pitfall', show: 'tb b0 b1 b2 b3 b4 b5 e1 q', e: 'b1>e1|stuck here|bad;q>b5|hash(9,2)', ks: { e1: 'bad', b5: 'bad' }, lb: { e1: 'Point(9,2)\nmutated', q: 'Point(9,2)\nlookup' },
        p: 'If you mutate a key\'s fields **after** inserting it, its hash changes but the entry stays in the old bucket. Lookups with the new value go to a different bucket; lookups with the old value fail `equals`.\n\nThe entry is unreachable but still referenced: a silent memory leak. Make keys immutable.',
        v: { stored: 'bucket 1', 'new hash': 'bucket 5', found: 'false (leaked)' } },
      { t: 'instanceof or getClass()?', k: 'interview', show: 'rule', ks: { rule: 'warn' }, lb: { rule: 'symmetry\nwith subclasses' },
        p: '`instanceof` lets subclasses compare equal to the parent, which breaks **symmetry** if a subclass adds fields (`ColorPoint.equals(Point)` false but `Point.equals(ColorPoint)` true). `getClass() != o.getClass()` keeps symmetry but violates Liskov substitution.\n\nCommon answer: use `instanceof` and make the class `final` (or a record), or prefer composition over extending value classes.',
        v: { option1: 'instanceof + final', option2: 'getClass()' } },
    ],
    tl: ['Override `equals` ⇒ override `hashCode` from the same fields.', 'Default `hashCode` is identity-based.', 'Hash collections find the bucket by hash first, then call `equals`.', 'Never mutate fields used in `equals`/`hashCode` while in a hash collection.', 'Records generate correct `equals`/`hashCode`/`toString`.'],
    cs: `@Override public boolean equals(Object o) {
  return o instanceof Point p && x == p.x && y == p.y;
}
@Override public int hashCode() { return Objects.hash(x, y); }`,
    iq: [
      { q: 'What is the equals/hashCode contract and what happens if you break it?', lvl: 'core', a: 'If `a.equals(b)` then `a.hashCode() == b.hashCode()`. If you override `equals` but not `hashCode`, equal objects usually land in different buckets of `HashMap`/`HashSet`, so lookups fail, duplicates get stored, and `contains`/`get` behave inconsistently.' },
      { q: 'Can two unequal objects have the same hashCode?', lvl: 'core', a: 'Yes, that is a collision and it is allowed. The map stores both in the same bucket and distinguishes them with `equals`. Many collisions degrade performance (Java 8 mitigates this by turning long bucket chains into red-black trees).' },
      { q: 'Why should HashMap keys be immutable?', lvl: 'mid', a: 'The bucket is chosen from the hash at insertion time. If a key\'s hash-relevant fields change afterwards, the entry sits in the wrong bucket and becomes unreachable via `get`, while still occupying memory.' },
    ],
    quiz: [
      { q: 'A class overrides `equals` but not `hashCode`. What does `set.size()` most likely return?', code: `Set<P> set = new HashSet<>();
set.add(new P(1)); set.add(new P(1));`, o: ['1', '2', '0', 'It throws'], a: 1, x: 'Different identity hashes put the two equal objects in different buckets; `equals` is never compared.' },
      { q: 'Which hashCode is legal (but terrible)?', o: ['`return 42;`', '`return (int) System.nanoTime();`', '`return new Random().nextInt();`', 'None are legal'], a: 0, x: 'A constant satisfies the contract (equal objects ⇒ equal hashes) but puts everything in one bucket. The others are not consistent across calls.' },
    ],
  });

  /* ------------------------------------------------------------ immutability */
  JU.lesson({
    id: 'immutability', mod: 'oop', title: 'Immutable objects & defensive copies',
    sub: 'final is not enough: unmodifiable views, List.copyOf, and leaking internals.',
    alt: 'A caller list shared with an object, then copied defensively.',
    nodes: {
      cl: N(0, 0, 'caller list\n[eur]', 'obj', 3.2, 2),
      m: N(4.8, 1.8, 'Money\namount, tags', 'ok', 3.4, 2.2),
      view: N(4.8, 5.6, 'unmodifiable\nview', 'warn', 3.2, 2),
      cp: N(9.4, 1.8, 'List.copyOf\n[eur]', 'ok', 3.2, 2),
    },
    code: `
public final class Money {                          // 1. final class
    private final BigDecimal amount;                 // 2. private final fields
    private final List<String> tags;

    public Money(BigDecimal amount, List<String> tags) {
        this.amount = amount;
        this.tags = tags;                            // BUG: shares caller's list
    }
    public List<String> tags() { return tags; }      // BUG: leaks internals
    public Money plus(Money o) {                     // 4. operations return new objects
        return new Money(amount.add(o.amount), tags);
    }
}

List<String> list = new ArrayList<>(List.of("eur"));
Money m = new Money(BigDecimal.TEN, list);
list.add("usd");                                     // m changes too!`,
    vt: 'm.tags()',
    steps: [
      { t: 'The recipe', k: 'concept', show: 'm',
        p: 'An immutable class:\n- is `final` (or has private constructors), so subclasses cannot add mutability;\n- has only `private final` fields;\n- has no setters; "changes" return new instances;\n- never shares references to mutable internals, **in or out**.\n\nThe last rule is the one people miss.',
        v: { 'm.tags()': '—' } },
      { t: 'final field, shared list', k: 'pitfall', show: 'cl m', e: 'm>cl|tags|bad', hot: 'cl', hl: ['this.tags = tags', 'list.add("usd")'], lb: { cl: 'caller list\n[eur, usd]' }, ks: { m: 'bad' },
        p: '`final` only freezes the **reference**. The constructor stored the caller\'s `ArrayList`, so when the caller adds `"usd"`, the "immutable" `Money` changes too.\n\nReturning `tags` directly from the getter has the same problem in reverse.',
        v: { 'm.tags()': '[eur, usd]', immutable: 'no' } },
      { t: 'Unmodifiable is just a view', k: 'pitfall', show: 'cl m view', e: 'm>view|tags;view>cl|wraps|bad', ks: { m: 'warn' }, lb: { cl: 'caller list\n[eur, usd]' },
        code: `this.tags = Collections.unmodifiableList(tags);   // still a view!`, hl: ['unmodifiableList'],
        p: '`Collections.unmodifiableList(tags)` blocks writes *through the wrapper*, but it is a **view** of the original list. The caller can still change the underlying list and `Money` sees it.',
        v: { 'm.tags()': '[eur, usd]', 'm.tags().add()': 'throws' } },
      { t: 'Copy on the way in', k: 'code', show: 'cl m cp', e: 'm>cp|tags|ok', ks: { m: 'ok' }, lb: { cl: 'caller list\n[eur, usd]' }, hot: 'cp',
        code: `
public Money(BigDecimal amount, List<String> tags) {
    this.amount = amount;
    this.tags = List.copyOf(tags);   // independent + unmodifiable
}
public List<String> tags() { return tags; }   // safe to return`, hl: ['List.copyOf'],
        p: '`List.copyOf` (Java 10) makes an independent, unmodifiable copy, rejects nulls, and returns the argument itself if it is already an immutable list. Now the caller\'s later changes do not matter and the getter can return the field safely.\n\n`BigDecimal` and `String` are already immutable, so they need no copy.',
        v: { 'm.tags()': '[eur]', immutable: 'yes' } },
      { t: 'Why bother?', k: 'interview', show: 'm cp', e: 'm>cp|tags|ok', ks: { m: 'ok' },
        p: '- **Thread-safe** with no locks: `final` fields get safe-publication guarantees from the JMM.\n- Safe as `HashMap` keys and set elements.\n- Can be cached and shared freely (`Integer.valueOf`, `String`).\n- Easier reasoning: no defensive copying by callers, no temporal coupling.\n\nThe cost is allocation on every change, which is cheap for short-lived objects.',
        v: { 'thread-safe': 'yes', 'map key': 'safe' } },
      { t: 'Records are shallowly immutable', k: 'java17', show: 'm cp', e: 'm>cp|tags|ok',
        code: `
record Money(BigDecimal amount, List<String> tags) {
    Money {                               // compact constructor
        tags = List.copyOf(tags);         // still needed for deep immutability
    }
}`, hl: ['Money {', 'List.copyOf'],
        p: 'A `record` makes fields `private final` and gives no setters, but a `List` component is still mutable unless you copy it. Do it in the **compact constructor**.',
        v: { record: 'shallow immutable', 'with copyOf': 'deep immutable' } },
    ],
    tl: ['`final` freezes the reference, not the object.', 'Copy mutable inputs in, never hand out mutable internals.', '`Collections.unmodifiableX` = read-only view; `List.copyOf`/`List.of` = immutable copy.', 'Immutable ⇒ thread-safe, cacheable, safe keys.', 'Records still need `List.copyOf` in the compact constructor.'],
    iq: [
      { q: 'How do you design an immutable class in Java?', lvl: 'core', a: 'Make the class final, all fields private final, no setters, initialise everything in the constructor, defensively copy mutable inputs and never expose mutable internals (return copies or unmodifiable/immutable collections). Operations return new instances.' },
      { q: 'Difference between `Collections.unmodifiableList` and `List.copyOf`?', lvl: 'mid', a: '`unmodifiableList` returns a read-only **view** backed by the original list; changes to the original show through. `List.copyOf` returns an independent immutable list (and disallows nulls). `List.of` also creates immutable lists.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `List<String> src = new ArrayList<>(List.of("a"));
List<String> view = Collections.unmodifiableList(src);
List<String> copy = List.copyOf(src);
src.add("b");
System.out.println(view.size() + " " + copy.size());`, o: ['`1 1`', '`2 2`', '`2 1`', 'UnsupportedOperationException'], a: 2, x: 'The view reflects the source; the copy is independent.' },
    ],
  });

  /* ------------------------------------------------------------ nested classes */
  JU.lesson({
    id: 'nested-classes', mod: 'oop', title: 'Inner, nested & anonymous classes',
    sub: 'The hidden Outer.this reference, memory leaks, and why captured locals must be effectively final.',
    alt: 'An inner class instance holding a hidden reference to its large outer object.',
    nodes: {
      outer: N(0, 1.6, 'Outer\ncount, big[10MB]', 'warn', 3.6, 2.4),
      inner: N(5.2, 0, 'Inner\nthis$0 → Outer', 'obj', 3.4, 2),
      nested: N(5.2, 4, 'Nested (static)\nno outer ref', 'ok', 3.4, 2),
      reg: N(9.8, 0, 'listener registry\nlong-lived', 'stack', 3.4, 2),
      lam: N(5.2, 4, 'lambda\ncaptures local=42', 'ref', 3.4, 2),
    },
    code: `
public class Outer {
    private int count = 0;
    private final byte[] big = new byte[10_000_000];

    class Inner {                         // inner: needs an Outer
        void inc() { count++; }           // really Outer.this.count++
    }

    static class Nested {                 // static nested: independent
        int value;
    }

    Runnable task() {
        int local = 42;                   // effectively final
        return () -> System.out.println(local);
    }
}

Outer o = new Outer();
Outer.Inner in = o.new Inner();           // note the syntax
Outer.Nested n = new Outer.Nested();`,
    vt: 'References',
    steps: [
      { t: 'Four kinds of nested class', k: 'concept', show: 'outer', hl: ['class Inner', 'static class Nested'],
        p: '- **Static nested**: a normal class scoped inside another. No link to an outer instance.\n- **Inner** (non-static member): every instance is tied to an outer instance.\n- **Local**: declared inside a method.\n- **Anonymous**: declared and instantiated in one expression.\n\nAll compile to separate class files (`Outer$Inner.class`).',
        v: { 'Inner → Outer': '?', 'Nested → Outer': '?' } },
      { t: 'Inner holds Outer.this', k: 'deep', show: 'outer inner', e: 'inner>outer|this$0|hot', hot: 'inner', hl: ['class Inner', 'count++', 'o.new Inner()'],
        p: 'An inner class gets a hidden **synthetic field** (shown as `this$0` in bytecode) referencing its enclosing instance. That is how `count++` inside `Inner` reaches the outer field.\n\nThat is also why creating one needs an outer object: `o.new Inner()`.',
        v: { 'Inner → Outer': 'strong ref (hidden)' } },
      { t: 'The leak', k: 'pitfall', show: 'outer inner reg', e: 'reg>inner|holds;inner>outer|this$0|bad', ks: { outer: 'bad' }, hot: 'outer',
        p: 'Register an inner-class listener with a long-lived registry and forget to remove it. The registry keeps the `Inner` alive, `Inner` keeps `Outer` alive, and `Outer` keeps its 10 MB array alive.\n\nClassic in Android (Activities leaked through inner Handlers) and in GUI/event code.',
        v: { 'Outer collectable': 'no', retained: '10 MB' } },
      { t: 'Static nested: no hidden link', k: 'tip', show: 'outer nested', ks: { nested: 'ok' }, hot: 'nested', hl: ['static class Nested', 'new Outer.Nested()'],
        p: 'A static nested class has no reference to any outer instance. If it does not need the outer object\'s fields, make it `static`: smaller objects, no accidental retention.\n\nEffective Java item 24: "favour static member classes over non-static".',
        v: { 'Nested → Outer': 'none' } },
      { t: 'Captured locals are copied', k: 'concept', show: 'outer lam', e: 'lam>outer|no this needed', hot: 'lam', hl: ['int local = 42', '() -> System.out.println(local)'],
        p: 'Lambdas and local/anonymous classes can use local variables only if they are **effectively final** (never reassigned). The value is **copied** into the lambda object; the original local dies with the frame.\n\nAllowing reassignment would create two diverging copies, so Java forbids it.',
        n: 'This lambda does not reference `this`, so it does not capture `Outer` at all. A lambda that touches `count` would capture `this`.', nt: 'notice',
        v: { captured: 'local = 42 (copy)', 'captures Outer': 'no' } },
      { t: 'Anonymous class vs lambda', k: 'interview', show: 'outer inner lam', e: 'inner>outer|this$0', ks: { inner: 'warn' }, lb: { inner: 'new Runnable(){}\nalways has this$0' },
        p: '- Inside an anonymous class, `this` is the anonymous object; in a lambda, `this` is the enclosing instance.\n- An anonymous class in an instance method **always** captures the outer instance; a lambda only if it uses it.\n- Lambdas are not compiled to separate `.class` files: they use `invokedynamic` and `LambdaMetafactory` at run time.',
        v: { 'anonymous this': 'the anonymous object', 'lambda this': 'enclosing instance' } },
    ],
    tl: ['Inner classes hold a hidden reference to the outer instance.', 'Long-lived inner objects can leak their outer object.', 'Prefer static nested classes when outer state is not needed.', 'Captured locals must be effectively final; their values are copied.', 'Lambda `this` = enclosing instance; anonymous `this` = itself.'],
    iq: [
      { q: 'Difference between a static nested class and an inner class?', lvl: 'core', a: 'An inner (non-static) class instance is bound to an instance of the outer class via a hidden reference, and can access its instance members. A static nested class has no such reference and can be instantiated independently. Inner classes can cause memory leaks if they outlive the outer object.' },
      { q: 'Why must local variables captured by a lambda be effectively final?', lvl: 'mid', a: 'The lambda gets a copy of the variable\'s value, because the local lives in a stack frame that may be gone when the lambda runs. If either side could reassign, the copies would diverge silently. Requiring effective finality keeps the semantics simple and avoids data races on locals.' },
    ],
    quiz: [
      { q: 'Does this compile?', code: `int n = 0;
Runnable r = () -> System.out.println(n);
n++;`, o: ['Yes', 'No: n is not effectively final', 'Yes, prints 1', 'Yes, prints 0'], a: 1, x: '`n++` reassigns `n`, so it is no longer effectively final and cannot be captured.' },
    ],
  });
})();
