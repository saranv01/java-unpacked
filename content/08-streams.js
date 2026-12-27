(function () {
  const N = JU.N, at = JU.at;
  JU.mod({ id: 'streams', n: '08', title: 'Lambdas & Streams', blurb: 'Functional interfaces, lazy pipelines, collectors, Optional and when parallel streams actually help.' });

  /* ------------------------------------------------------------ lambdas */
  JU.lesson({
    id: 'lambdas', mod: 'streams', title: 'Lambdas & functional interfaces',
    sub: 'A lambda is an instance of an interface with one abstract method, created via invokedynamic.',
    alt: 'A lambda expression becoming an object that implements a functional interface.',
    nodes: {
      lam: N(0, 1.6, 's -> s.length()', 'acc', 3.6, 2.2),
      fi: N(4.8, 0, 'Function<String,\nInteger>', 'ref', 3.6, 2),
      indy: N(4.8, 3.6, 'invokedynamic\nLambdaMetafactory', 'stack', 3.6, 2),
      obj: N(9.6, 1.6, 'instance\napply(s)', 'ok', 3.2, 2.2),
      mr: N(0, 5.6, 'String::length\nmethod ref', 'vio', 3.6, 2),
    },
    code: `
@FunctionalInterface
interface Validator<T> {
    boolean validate(T t);                       // exactly one abstract method
    default Validator<T> and(Validator<T> o) {   // defaults don't count
        return t -> validate(t) && o.validate(t);
    }
}

Function<String, Integer> len = s -> s.length();
Function<String, Integer> len2 = String::length;     // same thing
Predicate<String> empty = String::isEmpty;
Supplier<List<String>> fresh = ArrayList::new;       // constructor ref
Consumer<String> print = System.out::println;        // bound instance ref
BiFunction<Integer, Integer, Integer> add = Integer::sum;

Function<String, String> trimUpper = ((Function<String, String>) String::strip)
        .andThen(String::toUpperCase);
System.out.println(trimUpper.apply("  hi "));         // HI`,
    vt: 'Types',
    steps: [
      { t: 'One abstract method', k: 'concept', show: 'fi', hot: 'fi', hl: ['@FunctionalInterface..boolean validate'],
        p: 'A **functional interface** has exactly one abstract method (defaults and statics do not count). Any such interface can be the target of a lambda: `Runnable`, `Comparator`, `Callable`, your own `Validator`.\n\n`@FunctionalInterface` is optional; it makes the compiler enforce the rule.',
        v: {} },
      { t: 'The lambda gets its type from context', k: 'concept', show: 'lam fi', e: 'lam>fi|target type|ref', hl: ['Function<String, Integer> len = s -> s.length()'],
        p: '`s -> s.length()` has no type on its own. The **target type** (`Function<String, Integer>`) tells javac that `s` is a `String` and the body must produce an `Integer`.\n\nThe same lambda text could implement `ToIntFunction<String>` elsewhere.',
        v: { 'len type': 'Function<String,Integer>' } },
      { t: 'The java.util.function toolkit', k: 'concept', show: 'lam fi', e: 'lam>fi|target type|ref', hl: ['Predicate<String>', 'Supplier<List<String>>', 'Consumer<String>', 'BiFunction'],
        p: '- `Function<T,R>`: T → R\n- `Predicate<T>`: T → boolean\n- `Supplier<T>`: () → T\n- `Consumer<T>`: T → void\n- `BiFunction<T,U,R>`, `UnaryOperator<T>`, `BinaryOperator<T>`\n- primitive versions: `IntPredicate`, `ToLongFunction`, … (no boxing)',
        v: {} },
      { t: 'Method references', k: 'code', show: 'lam fi mr', e: 'lam>fi|target type|ref;mr>fi|same target|ref', hot: 'mr', hl: ['String::length', 'ArrayList::new', 'System.out::println', 'Integer::sum'],
        p: 'Four kinds:\n- static: `Integer::sum`\n- unbound instance (first arg is the receiver): `String::length`\n- bound instance: `System.out::println`\n- constructor: `ArrayList::new`\n\nThey compile to the same mechanism as lambdas.',
        v: { 'String::length': 'unbound instance', 'System.out::println': 'bound' } },
      { t: 'Not an anonymous class', k: 'deep', show: 'lam fi indy obj', e: 'lam>indy|compiled to|hot;indy>obj|creates', hot: 'indy',
        p: 'javac moves the body into a private synthetic method (`lambda$main$0`) and emits an `invokedynamic` instruction. On first execution, `LambdaMetafactory` spins up a small class implementing the interface and links the call site.\n\nNon-capturing lambdas are typically created once and reused; capturing lambdas allocate a small object holding the captured values.',
        v: { 'class files': 'none per lambda', 'non-capturing': 'singleton' } },
      { t: 'Composition', k: 'code', show: 'lam fi obj', e: 'lam>fi;fi>obj', ks: { obj: 'ok' }, lb: { obj: 'strip → upper\n"HI"' }, hl: ['andThen(String::toUpperCase)', 'trimUpper.apply'],
        p: 'Functional interfaces ship default combinators: `Function.andThen/compose`, `Predicate.and/or/negate`, `Comparator.thenComparing/reversed`. Your own interfaces can add them too (`Validator.and` above).',
        v: { 'trimUpper.apply("  hi ")': '"HI"' } },
    ],
    tl: ['Functional interface = one abstract method; lambdas need a target type.', 'Core types: Function, Predicate, Supplier, Consumer, Bi*/Unary/Binary, primitive variants.', 'Method refs: static, bound, unbound, constructor.', 'Lambdas use invokedynamic + LambdaMetafactory, not anonymous classes.', 'Compose with `andThen`, `and`, `thenComparing`.'],
    iq: [
      { q: 'What is a functional interface?', lvl: 'core', a: 'An interface with exactly one abstract method (it may have default and static methods). It can be implemented by a lambda or method reference. Examples: `Runnable`, `Callable`, `Comparator`, `Function`. `@FunctionalInterface` makes the compiler verify it.' },
      { q: 'How are lambdas implemented by the JVM?', lvl: 'adv', a: 'The body becomes a private synthetic method. The creation site is an `invokedynamic` instruction bootstrapped by `LambdaMetafactory`, which generates a hidden class implementing the functional interface at run time. Non-capturing lambdas can be cached as singletons. This avoids one class file per lambda and lets the JVM optimise freely.' },
    ],
    quiz: [
      { q: 'Which interface fits `() -> new ArrayList<String>()`?', o: ['`Function<String, List<String>>`', '`Supplier<List<String>>`', '`Consumer<List<String>>`', '`Runnable`'], a: 1, x: 'No input, returns a value: Supplier.' },
      { q: '`String::compareToIgnoreCase` used as a `Comparator<String>` is which kind of method reference?', o: ['Static', 'Bound instance', 'Unbound instance', 'Constructor'], a: 2, x: 'The first parameter becomes the receiver: `(a, b) -> a.compareToIgnoreCase(b)`.' },
    ],
  });

  /* ------------------------------------------------------------ laziness */
  const S0 = at(0, 0), S1 = at(3.8, 0), S2 = at(7.6, 0), S3 = at(11.4, 0);
  const qpos = (i) => at(-0.4 + (i % 2) * 1.8, 2.9 + Math.floor(i / 2) * 1.6);
  const el = (i, s) => [...qpos(i), s, 'obj', 1.4, 1.3, 0.4];
  const under = (st, k) => [st[0] + 0.9 + k * 0, st[1] + 2.6 + k * 1.9];
  JU.lesson({
    id: 'stream-laziness', mod: 'streams', title: 'Streams are lazy pipelines',
    sub: 'Nothing runs until a terminal operation, and then elements flow through one at a time.',
    alt: 'Five elements flowing through filter, map and limit stages one by one; the last two never move.',
    nodes: {
      src: [...S0, 'Stream.of\nsource', 'stack', 3, 1.8], f: [...S1, 'filter\n!startsWith("a")', 'ref', 3.2, 1.8],
      m: [...S2, 'map\ntoUpperCase', 'vio', 3.2, 1.8], t: [...S3, 'limit(2)\n.toList()', 'acc', 3.2, 1.8],
      ant: el(0, 'ant'), bee: el(1, 'bee'), cat: el(2, 'cat'), dog: el(3, 'dog'), eel: el(4, 'eel'),
    },
    code: `
List<String> out = Stream.of("ant", "bee", "cat", "dog", "eel")
        .filter(s -> { System.out.println("filter " + s); return !s.startsWith("a"); })
        .map(s -> { System.out.println("map " + s); return s.toUpperCase(); })
        .limit(2)
        .toList();                          // terminal operation

// Console:
// filter ant
// filter bee
// map bee
// filter cat
// map cat
// out = [BEE, CAT]       dog and eel are never touched`,
    vt: 'Console',
    steps: [
      { t: 'Building a pipeline does nothing', k: 'concept', show: 'src f m t ant bee cat dog eel', e: 'src>f|then;f>m|then;m>t|then', hl: ['Stream.of..limit(2)'],
        p: '`filter`, `map` and `limit` are **intermediate** operations: each returns a new `Stream` describing the work, but no element is processed and nothing is printed.\n\nIf you never call a terminal operation, the lambdas never run.',
        v: { printed: '(nothing yet)' } },
      { t: 'The terminal op pulls the first element', k: 'concept', show: 'src f m t ant bee cat dog eel', e: 'src>f;f>m;m>t', mv: { ant: under(S1, 0) }, ks: { ant: 'bad' }, hot: 'f', hl: ['.toList()', 'filter " + s'],
        p: '`toList()` is a **terminal** operation. It asks the pipeline for elements. `"ant"` enters `filter`, starts with "a", and is rejected. It goes no further.',
        v: { printed: 'filter ant' } },
      { t: 'One element, all the way through', k: 'concept', show: 'src f m t ant bee cat dog eel', e: 'src>f;f>m;m>t', mv: { ant: under(S1, 0), bee: under(S3, 0) }, ks: { ant: 'ghost', bee: 'ok' }, lb: { bee: 'BEE' }, hot: 't', hl: ['map " + s'],
        p: '`"bee"` passes `filter`, is mapped to `"BEE"`, and lands in the result **before** `"cat"` is even looked at. Streams process **vertically** (element by element through every stage), not horizontally (stage by stage over all elements).\n\nNo intermediate lists are built: this is loop fusion.',
        v: { printed: 'filter ant, filter bee, map bee', out: '[BEE]' } },
      { t: 'Second element', k: 'code', show: 'src f m t ant bee cat dog eel', e: 'src>f;f>m;m>t', mv: { ant: under(S1, 0), bee: under(S3, 0), cat: under(S3, 1) }, ks: { ant: 'ghost', bee: 'ok', cat: 'ok' }, lb: { bee: 'BEE', cat: 'CAT' }, hot: 'cat',
        p: '`"cat"` makes the same trip and becomes the second result.',
        v: { printed: '… filter cat, map cat', out: '[BEE, CAT]' } },
      { t: 'limit short-circuits', k: 'deep', show: 'src f m t ant bee cat dog eel', e: 'src>f;f>m;m>t', mv: { ant: under(S1, 0), bee: under(S3, 0), cat: under(S3, 1) }, ks: { ant: 'ghost', bee: 'ok', cat: 'ok', dog: 'ghost', eel: 'ghost' }, lb: { bee: 'BEE', cat: 'CAT' }, hot: 'dog eel', hl: ['dog and eel are never touched'],
        p: '`limit(2)` has what it needs, so the pipeline stops. `"dog"` and `"eel"` are never filtered or mapped.\n\nShort-circuiting ops (`limit`, `findFirst`, `anyMatch`, `takeWhile`) are what make infinite streams like `Stream.iterate(1, x -> x * 2)` usable.',
        v: { 'filter calls': '3', 'map calls': '2', out: '[BEE, CAT]' } },
      { t: 'Stateful ops break the flow', k: 'pitfall', show: 'src f m t ant bee cat dog eel', e: 'src>f;f>m;m>t', lb: { m: 'sorted()\nbuffers ALL', t: 'limit(2)\n.toList()' }, ks: { m: 'warn' },
        code: `
Stream.of("ant", "bee", "cat", "dog", "eel")
      .filter(s -> !s.startsWith("a"))
      .sorted()            // stateful: must see every element first
      .limit(2)
      .toList();

// Streams are single-use:
Stream<String> s = list.stream();
s.count();
s.count();               // IllegalStateException: already operated upon`, hl: ['.sorted()', 'IllegalStateException'],
        p: '**Stateful** intermediate ops (`sorted`, `distinct`) need to see all upstream elements before emitting anything, so laziness stops there and memory grows with input size.\n\nAlso: a stream can be consumed **once**. Reusing it throws `IllegalStateException`.',
        v: { sorted: 'buffers everything', reuse: 'IllegalStateException' } },
    ],
    tl: ['Intermediate ops are lazy; terminal ops trigger processing.', 'Elements flow one at a time through all stages (no temp collections).', 'Short-circuiting ops can stop early; enables infinite streams.', '`sorted`/`distinct` are stateful and buffer.', 'Streams are single-use.'],
    iq: [
      { q: 'What does it mean that streams are lazy?', lvl: 'core', a: 'Intermediate operations only build a pipeline description. Processing happens when a terminal operation runs, and then each element passes through all stages before the next element is pulled. This avoids intermediate collections and allows short-circuiting (e.g. `limit`, `findFirst`) and infinite sources.' },
      { q: 'Intermediate vs terminal operations?', lvl: 'core', a: 'Intermediate operations (`filter`, `map`, `flatMap`, `sorted`, `distinct`, `limit`, `peek`) return a Stream and are lazy. Terminal operations (`collect`, `toList`, `forEach`, `reduce`, `count`, `findFirst`, `anyMatch`) produce a result or side effect and consume the stream.' },
    ],
    quiz: [
      { q: 'What does this print?', code: `Stream.of(1, 2, 3)
      .peek(x -> System.out.print(x))
      .map(x -> x * 2);`, o: ['`123`', '`246`', 'Nothing', '`1 2 3` on separate lines'], a: 2, x: 'No terminal operation, so nothing runs.' },
      { q: 'How many times is `map` called?', code: `Stream.of(1, 2, 3, 4, 5).map(x -> x * 10).filter(x -> x > 15).findFirst();`, o: ['1', '2', '5', '0'], a: 1, x: '1 → 10 fails the filter, 2 → 20 passes, findFirst stops.' },
    ],
  });

  /* ------------------------------------------------------------ collectors */
  const G = { NYC: at(8, 0), LDN: at(8, 3.4), BLR: at(8, 6.8) };
  const slot = (g, k) => [G[g][0] + 2.2, G[g][1] + 0.3 + k * 0];
  const it = (i, s) => [...at(0, i * 1.7), s, 'obj', 2.4, 1.3, 0.4];
  JU.lesson({
    id: 'collectors', mod: 'streams', title: 'Collectors: grouping & aggregating',
    sub: 'groupingBy, downstream collectors, toMap\'s duplicate-key trap, partitioningBy.',
    alt: 'Orders flowing from a list into groups keyed by city.',
    nodes: {
      o1: it(0, 'NYC $30'), o2: it(1, 'LDN $20'), o3: it(2, 'NYC $50'), o4: it(3, 'BLR $10'), o5: it(4, 'LDN $40'),
      gN: [...G.NYC, 'NYC', 'ref', 2, 1.8], gL: [...G.LDN, 'LDN', 'ref', 2, 1.8], gB: [...G.BLR, 'BLR', 'ref', 2, 1.8],
      dup: N(4.6, 10.4, 'toMap: duplicate key\nIllegalStateException', 'bad', 4.4, 2),
    },
    code: `
record Order(String city, int amount) {}
List<Order> orders = List.of(new Order("NYC", 30), new Order("LDN", 20),
        new Order("NYC", 50), new Order("BLR", 10), new Order("LDN", 40));

Map<String, List<Order>> byCity =
        orders.stream().collect(Collectors.groupingBy(Order::city));

Map<String, Integer> totals = orders.stream().collect(
        Collectors.groupingBy(Order::city, Collectors.summingInt(Order::amount)));
// {NYC=80, LDN=60, BLR=10}

Map<String, Long> counts = orders.stream().collect(
        Collectors.groupingBy(Order::city, TreeMap::new, Collectors.counting()));

Map<Boolean, List<Order>> big = orders.stream()
        .collect(Collectors.partitioningBy(o -> o.amount() >= 30));

Map<String, Integer> broken = orders.stream()
        .collect(Collectors.toMap(Order::city, Order::amount));   // throws!
Map<String, Integer> fixed = orders.stream()
        .collect(Collectors.toMap(Order::city, Order::amount, Integer::sum));`,
    vt: 'Result',
    steps: [
      { t: 'A list of orders', k: 'concept', show: 'o1 o2 o3 o4 o5', hl: ['record Order', 'List<Order> orders'],
        p: '`collect` is the terminal operation that accumulates elements into a container. `Collectors` provides ready-made recipes.',
        v: {} },
      { t: 'groupingBy a classifier', k: 'code', show: 'o1 o2 o3 o4 o5 gN gL gB', mv: { o1: slot('NYC', 0), o2: slot('LDN', 0), o4: slot('BLR', 0) }, hot: 'gN gL gB', hl: ['groupingBy(Order::city))'],
        p: '`groupingBy(Order::city)` calls the classifier on each element and puts it into a `List` under that key. Result: `Map<String, List<Order>>`, by default a `HashMap` of `ArrayList`s.',
        v: { NYC: '[30]', LDN: '[20]', BLR: '[10]' } },
      { t: 'Same key, same bucket', k: 'code', show: 'o1 o2 o3 o4 o5 gN gL gB', mv: { o1: slot('NYC', 0), o2: slot('LDN', 0), o4: slot('BLR', 0), o3: [slot('NYC', 0)[0] + 2.6, slot('NYC', 0)[1]], o5: [slot('LDN', 0)[0] + 2.6, slot('LDN', 0)[1]] }, hot: 'o3 o5',
        p: 'The second NYC and LDN orders join their groups. Order within each list follows encounter order.',
        v: { NYC: '[30, 50]', LDN: '[20, 40]', BLR: '[10]' } },
      { t: 'Downstream collectors', k: 'code', show: 'gN gL gB', lb: { gN: 'NYC=80', gL: 'LDN=60', gB: 'BLR=10' }, ks: { gN: 'ok', gL: 'ok', gB: 'ok' }, hl: ['summingInt(Order::amount)', 'TreeMap::new, Collectors.counting()'],
        p: 'A second argument reduces each group: `summingInt`, `counting`, `averagingDouble`, `mapping(f, toSet())`, `maxBy(cmp)`, `toList()`… A three-argument form also picks the map type, e.g. `TreeMap::new` for sorted keys.',
        v: { NYC: '80', LDN: '60', BLR: '10' } },
      { t: 'partitioningBy', k: 'concept', show: 'o1 o2 o3 o4 o5', mv: { o1: at(5, 0), o3: at(5, 1.7), o5: at(5, 3.4) }, ks: { o1: 'ok', o3: 'ok', o5: 'ok', o2: 'ghost', o4: 'ghost' }, hl: ['partitioningBy'],
        p: '`partitioningBy(predicate)` is a special grouping with exactly two keys, `true` and `false`, and both are always present in the map, even if empty.',
        v: { 'true': '[30, 50, 40]', 'false': '[20, 10]' } },
      { t: 'toMap and duplicate keys', k: 'pitfall', show: 'o1 o2 o3 o4 o5 dup', e: 'o3>dup|"NYC" again|bad', hot: 'dup', hl: ['Collectors.toMap(Order::city, Order::amount));', 'Integer::sum'],
        p: '`toMap(keyFn, valueFn)` throws `IllegalStateException: Duplicate key NYC` the moment two elements map to the same key. Supply a **merge function** (`Integer::sum`, `(a, b) -> a`) when duplicates are possible.\n\n`toMap` also throws `NullPointerException` on null values (it uses `Map.merge`).',
        v: { broken: 'IllegalStateException', fixed: '{NYC=80, LDN=60, BLR=10}' } },
    ],
    tl: ['`groupingBy(classifier)` → `Map<K, List<T>>`.', 'Downstream collectors: `counting`, `summingInt`, `mapping`, `toSet`, `maxBy`…', 'Pick the map type: `groupingBy(f, TreeMap::new, downstream)`.', '`partitioningBy` always has both true/false keys.', '`toMap` throws on duplicate keys unless given a merge function; rejects null values.'],
    cs: `Map<String, Long> freq = words.stream()
  .collect(groupingBy(w -> w, counting()));
String csv = names.stream().collect(joining(", ", "[", "]"));`,
    iq: [
      { q: 'How do you count word frequencies with streams?', lvl: 'core', a: '`words.stream().collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))` gives `Map<String, Long>`. Alternatively `toMap(w -> w, w -> 1, Integer::sum)`.' },
      { q: 'What happens when Collectors.toMap encounters a duplicate key?', lvl: 'mid', a: 'It throws `IllegalStateException` unless you pass a merge function as the third argument. A fourth argument can supply the map implementation.' },
    ],
    quiz: [
      { q: 'What type does `groupingBy(Person::city, counting())` produce?', o: ['`Map<String, Integer>`', '`Map<String, Long>`', '`Map<String, List<Person>>`', '`List<Long>`'], a: 1, x: '`counting()` produces `Long`.' },
    ],
  });

  /* ------------------------------------------------------------ Optional */
  JU.lesson({
    id: 'optional', mod: 'streams', title: 'Optional done right',
    sub: 'A return type for "maybe nothing", and the orElse vs orElseGet trap.',
    alt: 'A present Optional flowing through map and filter, and an empty one short-circuiting to a default.',
    nodes: {
      find: N(0, 1.8, 'findUser(id)\nOptional<User>', 'stack', 3.6, 2.2),
      full: N(5, 0, 'Optional[User]\npresent', 'ok', 3.4, 2),
      empty: N(5, 3.6, 'Optional.empty\nabsent', 'ghost', 3.4, 2),
      map: N(9.6, 0, 'map(User::email)\n"a@b.com"', 'ref', 3.6, 2),
      def: N(9.6, 3.6, 'orElse("none")\ndefault', 'warn', 3.6, 2),
      cost: N(9.6, 7.2, 'expensive()\nruns anyway!', 'bad', 3.6, 2),
    },
    code: `
Optional<User> findUser(long id) { ... }        // "may be absent" in the type

String email = findUser(42)
        .map(User::email)                         // only if present
        .filter(e -> e.contains("@"))
        .orElse("none");

String a = findUser(42).map(User::email).orElse(expensiveDefault());     // always calls it
String b = findUser(42).map(User::email).orElseGet(() -> expensiveDefault()); // lazy

User u = findUser(42).orElseThrow();              // Java 10: NoSuchElementException
findUser(42).ifPresentOrElse(this::greet, this::signUp);   // Java 9

// Avoid:
// opt.get() without checking        Optional fields / parameters
// Optional<List<X>> (return an empty list)    Optional.of(null) -> NPE`,
    vt: 'Value',
    steps: [
      { t: 'Absence in the type', k: 'concept', show: 'find full empty', e: 'find>full|found;find>empty|not found|dash', hl: ['Optional<User> findUser'],
        p: '`Optional<T>` is a container with zero or one value. As a **return type** it tells callers "this may be missing; handle it" in a way `null` never did.\n\nCreate with `Optional.of(x)` (x non-null), `Optional.ofNullable(x)`, `Optional.empty()`.',
        v: {} },
      { t: 'Transform without unwrapping', k: 'code', show: 'find full empty map def', e: 'find>full;full>map|map|ok;map>def|orElse skipped', hot: 'map', hl: ['.map(User::email)', '.filter(e ->', '.orElse("none")'],
        p: '`map` applies a function only when a value is present; `filter` can turn present into empty; `flatMap` chains methods that themselves return `Optional`. Then exit with `orElse`, `orElseGet` or `orElseThrow`.\n\nNo `if (x != null)` ladders.',
        v: { email: '"a@b.com"' } },
      { t: 'Empty short-circuits', k: 'code', show: 'find full empty map def', e: 'find>empty|not found;empty>def|skip map|hot', hot: 'def', hl: ['.orElse("none")'],
        p: 'For an empty `Optional`, `map` and `filter` do nothing and pass the emptiness along; `orElse` supplies the default.',
        v: { email: '"none"' } },
      { t: 'orElse is eager', k: 'pitfall', show: 'find full map cost', e: 'find>full;full>map;cost>map|evaluated first|bad', hot: 'cost', hl: ['orElse(expensiveDefault())', 'orElseGet(() -> expensiveDefault())'],
        p: '`orElse(expensiveDefault())` is a normal method argument: Java evaluates it **before** calling `orElse`, even when the value is present. If it hits a database or allocates, you pay every time.\n\n`orElseGet(supplier)` only calls the supplier when empty.',
        v: { 'orElse arg': 'always evaluated', 'orElseGet supplier': 'only if empty' } },
      { t: 'Use it as intended', k: 'interview', show: 'find full empty', e: 'find>full;find>empty',
        p: '- Use `Optional` for **return types**; not for fields (not `Serializable`, extra allocation), parameters, or collections (return an empty collection instead).\n- Avoid bare `get()`: prefer `orElseThrow()` (Java 10) to make the intent explicit.\n- `Optional.of(null)` throws NPE; use `ofNullable`.\n- Primitive variants `OptionalInt` etc. avoid boxing.',
        v: {} },
    ],
    tl: ['Optional is for return types that may be absent.', 'Chain `map`/`filter`/`flatMap`, exit with `orElse*`.', '`orElse(x)` evaluates x always; `orElseGet` is lazy.', 'Prefer `orElseThrow()` to `get()`.', 'No Optional fields, params, or `Optional<List>`.'],
    iq: [
      { q: 'orElse vs orElseGet?', lvl: 'mid', a: '`orElse(T other)` takes a value that is evaluated eagerly, before the call, regardless of presence. `orElseGet(Supplier<T>)` invokes the supplier only if the Optional is empty. Use orElseGet when the default is expensive or has side effects.' },
      { q: 'Why shouldn\'t Optional be used for fields or method parameters?', lvl: 'mid', a: 'It was designed as a return type. As a field it adds allocation, is not Serializable, and still allows the field itself to be null. As a parameter it complicates callers; overloading or nullable parameters with clear docs are simpler.' },
    ],
    quiz: [
      { q: 'Is `load()` called?', code: `String s = Optional.of("cached").orElse(load());`, o: ['No, the value is present', 'Yes, always', 'Only if "cached" is empty', 'Compile error'], a: 1, x: 'Method arguments are evaluated before the call. Use `orElseGet(this::load)`.' },
    ],
  });

  /* ------------------------------------------------------------ parallel */
  JU.lesson({
    id: 'parallel-streams', mod: 'streams', title: 'Parallel streams & ForkJoin',
    sub: 'Split, work-steal, combine, and the reasons it is often slower.',
    alt: 'A task split recursively into sub-tasks across worker threads, then combined.',
    nodes: {
      root: N(4, 0, 'sum 0..1M', 'stack', 3, 1.8),
      l: N(1.6, 3.2, '0..500K', 'ref', 2.8, 1.8), r: N(6.4, 3.2, '500K..1M', 'ref', 2.8, 1.8),
      ll: N(0, 6.4, 'w1', 'obj', 2, 1.6), lr: N(2.6, 6.4, 'w2', 'obj', 2, 1.6), rl: N(5.2, 6.4, 'w3', 'obj', 2, 1.6), rr: N(7.8, 6.4, 'w4', 'obj', 2, 1.6),
      pool: N(11, 2.6, 'ForkJoinPool\ncommonPool', 'vio', 3.4, 2.2),
      bad: N(11, 6.4, 'blocking I/O\nstarves pool', 'bad', 3.4, 2),
    },
    code: `
long sum = LongStream.rangeClosed(1, 1_000_000)
        .parallel()
        .sum();                         // good: big, splittable, CPU-bound, no shared state

// Bad: shared mutable state -> race
List<Integer> out = new ArrayList<>();
IntStream.range(0, 1000).parallel().forEach(out::add);   // lost elements, AIOOBE

// Better:
List<Integer> safe = IntStream.range(0, 1000).parallel().boxed().toList();

// Runs on ForkJoinPool.commonPool(): size = cores - 1
System.out.println(ForkJoinPool.commonPool().getParallelism());

// Use a dedicated pool for blocking work, not parallel streams.`,
    vt: 'Execution',
    steps: [
      { t: 'Split', k: 'concept', show: 'root l r', e: 'root>l|split;root>r|split', hl: ['.parallel()'],
        p: '`.parallel()` makes the terminal operation split the source with its **Spliterator** into halves, recursively, until chunks are small enough.\n\nArrays, `ArrayList` and ranges split perfectly in O(1). `LinkedList` and `Stream.iterate` split badly.',
        v: { source: 'LongStream.range', splittable: 'excellent' } },
      { t: 'Workers and work stealing', k: 'deep', show: 'root l r ll lr rl rr pool', e: 'root>l;root>r;l>ll;l>lr;r>rl;r>rr;pool>rr|runs on|ref', hot: 'll lr rl rr', hl: ['commonPool().getParallelism()'],
        p: 'Chunks run on the **ForkJoinPool common pool** (parallelism = cores − 1, plus the calling thread). Each worker has a deque of tasks; idle workers **steal** from the tail of busy workers\' deques, balancing uneven chunks automatically.',
        v: { pool: 'commonPool', parallelism: 'cores − 1' } },
      { t: 'Combine', k: 'concept', show: 'root l r ll lr rl rr', e: 'll>l|+;lr>l|+;rl>r|+;rr>r|+;l>root|+|ok;r>root|+|ok', ks: { root: 'ok' }, lb: { root: 'sum = 500000500000' }, hl: ['.sum()'],
        p: 'Partial results are combined up the tree. That only works if the operation is **associative** (`(a+b)+c == a+(b+c)`) and stateless. `sum`, `max`, `collect` with proper collectors are fine.',
        v: { result: '500000500000' } },
      { t: 'Shared mutable state breaks', k: 'pitfall', show: 'll lr rl rr', ks: { ll: 'bad', lr: 'bad', rl: 'bad', rr: 'bad' }, lb: { ll: 'out.add', lr: 'out.add', rl: 'out.add', rr: 'out.add' }, hl: ['forEach(out::add)'],
        p: 'Four threads calling `ArrayList.add` concurrently lose elements or throw `ArrayIndexOutOfBoundsException`. Side effects in lambdas are a race.\n\nLet the stream build the result (`toList()`, `collect`), or use a concurrent collector.',
        v: { 'out.size()': '< 1000 (sometimes)' } },
      { t: 'When it is slower', k: 'interview', show: 'root l r pool bad', e: 'root>l;root>r;bad>pool|blocks workers|bad', hot: 'bad',
        p: 'Parallel helps when: N × cost-per-element is large (think ≥ 10,000 ops of real CPU work), the source splits well, and there is no shared state or ordering requirement.\n\nIt hurts with small inputs, boxing, `LinkedList`, ordered ops like `findFirst`/`limit` (try `findAny`/`unordered()`), and **blocking I/O**: the common pool is shared by the whole JVM, so one blocking stream starves everyone else.',
        v: { 'use for': 'big CPU-bound, splittable', 'avoid for': 'I/O, small, ordered' } },
    ],
    tl: ['Parallel streams split via Spliterator and run on ForkJoinPool.commonPool.', 'Work stealing balances uneven chunks.', 'Ops must be associative, stateless, non-interfering.', 'No shared mutable state in lambdas.', 'Never do blocking I/O in parallel streams; measure before parallelising.'],
    iq: [
      { q: 'When should you use parallel streams?', lvl: 'mid', a: 'For large, CPU-bound workloads on easily splittable sources (arrays, ArrayList, ranges) with stateless, associative operations and no ordering constraints. Measure first: overhead of splitting, merging and thread coordination often outweighs gains for small inputs. Avoid blocking I/O since the common pool is shared.' },
      { q: 'What is work stealing?', lvl: 'adv', a: 'In ForkJoinPool each worker owns a double-ended queue. It pushes/pops its own subtasks at one end (LIFO, cache-friendly). Idle workers steal tasks from the other end of other workers\' deques (oldest, usually largest tasks), which balances load with low contention.' },
    ],
    quiz: [
      { q: 'Which source parallelises worst?', o: ['`int[]`', '`ArrayList`', '`IntStream.range`', '`LinkedList`'], a: 3, x: 'LinkedList must be traversed to split.' },
    ],
  });
})();
