(function () {
  const N = JU.N;
  JU.mod({ id: 'generics', n: '06', title: 'Generics', blurb: 'Type erasure, invariance, wildcards and PECS: what the compiler checks and what survives to run time.' });

  /* ------------------------------------------------------------ erasure */
  JU.lesson({
    id: 'erasure', mod: 'generics', title: 'Type erasure',
    sub: 'Generics exist for the compiler. At run time a List<String> is just a List.',
    alt: 'Two generic list types merging into one raw runtime class after compilation.',
    nodes: {
      ls: N(0, 0, 'List<String>\nsource', 'ref', 3.4, 2),
      li: N(0, 3.6, 'List<Integer>\nsource', 'ref', 3.4, 2),
      jc: N(4.6, 1.8, 'javac\ncheck, then erase', 'stack', 3.4, 2),
      rt: N(9.2, 1.8, 'ArrayList\nruntime class', 'obj', 3.4, 2),
      cast: N(9.2, 5.4, '(String) get(0)\ninserted cast', 'warn', 3.4, 2),
      raw: N(4.6, 5.4, 'raw List\nadd(42)', 'bad', 3.4, 2),
      cce: N(9.2, 5.4, 'ClassCastException\nfar from the bug', 'bad', 3.6, 2),
    },
    code: `
List<String> strings = new ArrayList<>();
List<Integer> ints = new ArrayList<>();
System.out.println(strings.getClass() == ints.getClass());   // true

strings.add("hi");
String s = strings.get(0);          // compiled as (String) strings.get(0)

// Not allowed because of erasure:
//   new T()        new T[10]        obj instanceof List<String>
//   static T field
//   void f(List<String> a) {}  and  void f(List<Integer> b) {}   // same erasure

// Heap pollution through a raw type:
List raw = strings;
raw.add(42);                        // unchecked warning, but compiles
String boom = strings.get(1);       // ClassCastException here`,
    vt: 'At run time',
    steps: [
      { t: 'Compile-time types', k: 'concept', show: 'ls li', hl: ['List<String> strings', 'List<Integer> ints'],
        p: 'Generics let javac check element types: `strings.add(42)` will not compile. They were added in Java 5 in a way that kept old bytecode and old libraries working: **erasure**.',
        v: { 'strings type': 'List<String>', 'ints type': 'List<Integer>' } },
      { t: 'Erased to one class', k: 'concept', show: 'ls li jc rt', e: 'ls>jc;li>jc;jc>rt|erase|hot', hot: 'rt', hl: ['getClass() == ints.getClass()'],
        p: 'After checking, javac **erases** type arguments: `List<String>` and `List<Integer>` both become plain `List`, and a type variable `T` becomes its bound (`Object` by default). At run time there is one class, `ArrayList`, so the comparison prints `true`.',
        v: { 'strings.getClass()': 'ArrayList', 'same class': 'true' } },
      { t: 'Casts are inserted for you', k: 'code', show: 'ls jc rt cast', e: 'ls>jc;jc>rt;rt>cast|at use site', hot: 'cast', hl: ['String s = strings.get(0)'],
        p: '`get` returns `Object` after erasure, so javac inserts a `checkcast String` where you use the result. You never write the cast, but it is in the bytecode.\n\nType safety relies on javac having checked every `add`.',
        v: { 'get(0) returns': 'Object', 'checkcast': 'String' } },
      { t: 'What erasure forbids', k: 'pitfall', show: 'ls li jc rt', e: 'ls>jc;li>jc;jc>rt', ks: { rt: 'warn' }, hl: ['new T()', 'static T field', 'void f(List<String> a)'],
        p: 'Since `T` is unknown at run time:\n- no `new T()` or `new T[n]` (pass a `Class<T>` or `Supplier<T>` instead);\n- no `instanceof List<String>` (only `List<?>`);\n- no static fields of type `T`;\n- no overloads that erase to the same signature;\n- no primitives as type arguments (`List<int>`), hence boxing.',
        v: { workaround: 'Class<T> token / Supplier<T>' } },
      { t: 'Raw types and heap pollution', k: 'pitfall', show: 'ls raw cce', e: 'raw>ls|same object|bad;ls>cce|get(1)|bad', hot: 'cce', hl: ['List raw = strings', 'raw.add(42)', 'String boom'],
        p: 'A **raw** `List` turns off generic checks (with only a warning). `raw.add(42)` puts an `Integer` into the `List<String>`. Nothing fails until someone reads it as a `String`: the `ClassCastException` appears on a line that did nothing wrong.\n\nNever use raw types in new code; treat unchecked warnings as bugs.',
        v: { 'strings contents': '["hi", 42]', 'strings.get(1)': 'ClassCastException' } },
      { t: 'What survives: signatures & bridges', k: 'deep', show: 'ls jc rt', e: 'ls>jc;jc>rt',
        code: `
class Money implements Comparable<Money> {
    public int compareTo(Money o) { return 0; }
    // javac also generates a bridge method:
    // public int compareTo(Object o) { return compareTo((Money) o); }
}

// Declared generic types are kept as metadata and visible via reflection:
Field f = Repo.class.getDeclaredField("items");   // List<Order> items;
f.getGenericType();                                 // java.util.List<Order>`, hl: ['bridge method', 'compareTo(Object o)', 'getGenericType()'],
        p: 'Two things survive erasure:\n- **Bridge methods**: `Comparable<Money>` erases to `compareTo(Object)`, so javac generates a bridge that casts and delegates, keeping overriding working.\n- **Signature metadata** on declarations (fields, method params, superclasses), readable via reflection. That is how Jackson\'s `TypeReference<List<Order>>` and Spring resolve generics.',
        v: { bridge: 'compareTo(Object)', 'reflection sees': 'declared generic types' } },
    ],
    tl: ['Generics are checked by javac, then erased to bounds (usually `Object`).', 'Casts are inserted at use sites.', 'No `new T()`, `T[]`, `instanceof List<String>`, primitive type args.', 'Raw types cause heap pollution and distant `ClassCastException`s.', 'Bridge methods and declaration signatures survive erasure.'],
    iq: [
      { q: 'What is type erasure and why does Java use it?', lvl: 'mid', a: 'The compiler checks generic types, then removes type arguments, replacing type variables with their bounds and inserting casts. It was chosen for backward compatibility (migration compatibility): generic and pre-generic code share the same classes and bytecode.' },
      { q: 'Why can\'t you create a generic array `new T[10]`?', lvl: 'mid', a: 'Arrays know their component type at run time and check stores (`ArrayStoreException`). With erasure, `T` is unknown at run time, so the JVM cannot create a correctly typed array or enforce stores. Workarounds: `(T[]) new Object[n]` with care, `Array.newInstance(clazz, n)`, or use a `List<T>`.' },
      { q: 'What is a bridge method?', lvl: 'adv', a: 'A synthetic method javac generates so overriding works after erasure. If `Money implements Comparable<Money>`, the interface method erases to `compareTo(Object)`, so javac adds `compareTo(Object o) { return compareTo((Money) o); }`.' },
    ],
    quiz: [
      { q: 'What does this print?', code: `List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());`, o: ['`true`', '`false`', 'Compile error', 'Depends on contents'], a: 0, x: 'Erasure: both are `java.util.ArrayList` at run time.' },
      { q: 'Which compiles?', o: ['`if (o instanceof List<String>)`', '`if (o instanceof List<?>)`', '`T t = new T();`', '`List<int> xs;`'], a: 1, x: 'Only the unbounded wildcard is reifiable, so only it can be used with instanceof.' },
    ],
  });

  /* ------------------------------------------------------------ wildcards */
  JU.lesson({
    id: 'wildcards', mod: 'generics', title: 'Variance, wildcards & PECS',
    sub: 'Why List<Integer> is not a List<Number>, and how ? extends / ? super fix it.',
    alt: 'A type hierarchy with lists that can or cannot be passed to wildcard parameters.',
    nodes: {
      tO: N(0, 0, 'Object', 'stack', 2.8, 1.8), tN: N(0, 3.2, 'Number', 'stack', 2.8, 1.8),
      tI: N(-1.8, 6.4, 'Integer', 'stack', 2.8, 1.8), tD: N(1.8, 6.4, 'Double', 'stack', 2.8, 1.8),
      lO: N(5.4, 0, 'List<Object>', 'ref', 3.2, 1.8), lN: N(5.4, 3.2, 'List<Number>', 'ref', 3.2, 1.8),
      lI: N(3.6, 6.4, 'List<Integer>', 'ref', 3.2, 1.8), lD: N(7.4, 6.4, 'List<Double>', 'ref', 3.2, 1.8),
      ext: N(11.2, 4.8, '? extends Number\nread only', 'ok', 3.6, 2),
      sup: N(11.2, 1.2, '? super Integer\nwrite Integers', 'vio', 3.6, 2),
      arr: N(11.2, 4.8, 'Object[] ← String[]\nArrayStoreException', 'bad', 3.8, 2),
    },
    code: `
// Arrays are covariant, checked at run time
Object[] objs = new String[1];
objs[0] = 42;                                    // ArrayStoreException

// Generics are invariant, checked at compile time
// List<Number> nums = new ArrayList<Integer>(); // compile error

// Producer extends: you can READ Numbers out
static double sum(List<? extends Number> nums) {
    double s = 0;
    for (Number n : nums) s += n.doubleValue();
    // nums.add(1);   // compile error: might be a List<Double>
    return s;
}

// Consumer super: you can WRITE Integers in
static void fill(List<? super Integer> out) {
    for (int i = 0; i < 3; i++) out.add(i);
    // Integer x = out.get(0);  // compile error: only Object comes out
}

// Collections.copy uses both:
// static <T> void copy(List<? super T> dest, List<? extends T> src)`,
    vt: 'Allowed?',
    steps: [
      { t: 'Arrays are covariant', k: 'pitfall', show: 'tO tN tI tD arr', e: 'tN>tO|extends;tI>tN;tD>tN', hot: 'arr', hl: ['Object[] objs = new String[1]', 'objs[0] = 42'],
        p: 'Because `String` is an `Object`, Java lets a `String[]` be used as an `Object[]` (**covariance**). Then storing `42` compiles, and fails at run time with `ArrayStoreException`. Arrays check every store at run time to make this safe.',
        v: { 'String[] as Object[]': 'allowed (runtime check)' } },
      { t: 'Generics are invariant', k: 'concept', show: 'tO tN tI tD lO lN lI lD', e: 'tN>tO;tI>tN;tD>tN;lI>lN|✗ not a subtype|bad', hl: ['List<Number> nums = new ArrayList<Integer>()'],
        p: '`List<Integer>` is **not** a `List<Number>`, even though `Integer` is a `Number`. If it were, you could add a `Double` to a list of integers through the `List<Number>` view, and erasure means no run-time check would catch it.\n\nSo generics are **invariant**, and the compiler rejects the assignment.',
        v: { 'List<Integer> → List<Number>': 'no' } },
      { t: '? extends: a producer', k: 'concept', show: 'tO tN tI tD lO lN lI lD ext', e: 'lN>ext|ok|ok;lI>ext|ok|ok;lD>ext|ok|ok', hot: 'ext', hl: ['List<? extends Number> nums', 'for (Number n : nums)', 'nums.add(1)'],
        p: '`List<? extends Number>` accepts a list of Number **or any subtype**. You can safely **read** each element as a `Number`.\n\nYou cannot add anything (except `null`): the compiler does not know whether it is really a `List<Integer>` or a `List<Double>`.',
        v: { 'sum(List<Integer>)': 'ok', 'sum(List<Double>)': 'ok', 'nums.add(1)': 'compile error' } },
      { t: '? super: a consumer', k: 'concept', show: 'tO tN tI tD lO lN lI lD sup', e: 'lI>sup|ok|ok;lN>sup|ok|ok;lO>sup|ok|ok', hot: 'sup', hl: ['List<? super Integer> out', 'out.add(i)', 'Integer x = out.get(0)'],
        p: '`List<? super Integer>` accepts a list of Integer **or any supertype**: `List<Integer>`, `List<Number>`, `List<Object>`. Whatever it is, an `Integer` fits, so you can **add** Integers.\n\nReading only gives you `Object`.',
        v: { 'fill(List<Object>)': 'ok', 'out.add(1)': 'ok', 'out.get(0)': 'Object' } },
      { t: 'PECS', k: 'interview', show: 'tO tN tI tD lO lN lI lD ext sup', e: 'lI>ext;lD>ext;lN>sup;lO>sup', hl: ['static <T> void copy'],
        p: '**P**roducer **E**xtends, **C**onsumer **S**uper (Joshua Bloch). If a parameter gives you values, use `? extends T`; if it takes values from you, use `? super T`; if both, use exact `T`.\n\n`Collections.copy(dest, src)` reads from `src` (extends) and writes to `dest` (super). That is why it accepts copying a `List<Integer>` into a `List<Number>`.',
        n: 'Return types should not use wildcards; they push the complexity onto callers.', nt: 'tip',
        v: { producer: '? extends T', consumer: '? super T', both: 'T' } },
      { t: 'Bounded type parameters', k: 'deep', show: 'tO tN tI tD', e: 'tN>tO;tI>tN;tD>tN',
        code: `
// T must be comparable to itself or a supertype
static <T extends Comparable<? super T>> T max(List<? extends T> items) {
    T best = items.get(0);
    for (T t : items) if (t.compareTo(best) > 0) best = t;
    return best;
}

// multiple bounds: class first, then interfaces
static <T extends Number & Comparable<T>> T clamp(T v, T lo, T hi) { ... }`, hl: ['<T extends Comparable<? super T>>', '<T extends Number & Comparable<T>>'],
        p: '`<T extends Bound>` restricts a type parameter and lets you call the bound\'s methods. `Comparable<? super T>` lets `max` work for a class that inherits `compareTo` from a parent (e.g. `java.sql.Timestamp` via `Date`). This is exactly the signature of `Collections.max`.\n\nMultiple bounds use `&`, class first.',
        v: { 'Collections.max': '<T extends Object & Comparable<? super T>>' } },
    ],
    tl: ['Arrays are covariant (runtime `ArrayStoreException`); generics are invariant.', '`? extends T`: read as T, cannot add.', '`? super T`: can add T, read as Object.', 'PECS: Producer Extends, Consumer Super.', 'Avoid wildcards in return types; use bounds `<T extends X & Y>` for capabilities.'],
    cs: `void printAll(Collection<?> c)               // read as Object
double sum(Collection<? extends Number> c)    // producer
void addInts(Collection<? super Integer> c)   // consumer
<T extends Comparable<? super T>> void sort(List<T> list)`,
    iq: [
      { q: 'Explain PECS with an example.', lvl: 'mid', a: 'Producer Extends, Consumer Super. A method that only reads elements from a collection should take `Collection<? extends T>` so it accepts subtypes (e.g. `addAll(Collection<? extends E>)`). One that only writes should take `Collection<? super T>` so it accepts supertypes. `Collections.copy(List<? super T> dest, List<? extends T> src)` uses both.' },
      { q: 'Why is `List<Integer>` not a subtype of `List<Number>`?', lvl: 'mid', a: 'If it were, you could do `List<Number> n = ints; n.add(3.14);` and corrupt the integer list. Because of erasure there would be no run-time check, so the compiler forbids it (invariance). Arrays allow it and pay with run-time `ArrayStoreException`.' },
      { q: 'Difference between `List<?>`, `List<Object>` and raw `List`?', lvl: 'adv', a: '`List<?>` is a list of some unknown type: you can read Objects but add only null; it is type-safe. `List<Object>` is specifically a list of Objects: you can add anything, but a `List<String>` cannot be passed to it. Raw `List` opts out of generic checking entirely and allows heap pollution.' },
    ],
    quiz: [
      { q: 'Which call compiles for `static void f(List<? super Integer> xs)`?', o: ['`f(new ArrayList<Double>())`', '`f(new ArrayList<Number>())`', '`f(new ArrayList<String>())`', 'None'], a: 1, x: '`Number` is a supertype of `Integer`.' },
      { q: 'In `void g(List<? extends Number> xs)`, which line compiles?', o: ['`xs.add(1);`', '`xs.add(null);`', '`xs.add(Integer.valueOf(1));`', '`xs.add((Number) 1);`'], a: 1, x: 'Only `null` can be added to a `? extends` list.' },
    ],
  });
})();
