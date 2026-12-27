(function () {
  const N = JU.N;
  JU.mod({ id: 'collections', n: '07', title: 'Collections Internals', blurb: 'How ArrayList grows, how HashMap hashes, resizes and treeifies, and how to pick the right structure.' });

  /* ------------------------------------------------------------ overview */
  JU.lesson({
    id: 'collections-map', mod: 'collections', title: 'The collections map',
    sub: 'Interfaces, implementations, and a decision path for picking one.',
    alt: 'The Collection interface hierarchy with Map alongside.',
    nodes: {
      it: N(3.4, -3.2, 'Iterable', 'ghost', 3, 1.6),
      col: N(3.4, 0, 'Collection', 'stack', 3.2, 1.8),
      list: N(0, 3.6, 'List\nordered, index', 'ref', 3.2, 2),
      set: N(3.8, 3.6, 'Set\nno duplicates', 'ok', 3.2, 2),
      q: N(7.6, 3.6, 'Queue / Deque\nends', 'warn', 3.2, 2),
      map: N(11.8, 0, 'Map\nkey → value', 'vio', 3.2, 2),
      li: N(0, 7.2, 'ArrayList\nLinkedList', 'obj', 3.2, 2),
      si: N(3.8, 7.2, 'HashSet  TreeSet\nLinkedHashSet', 'obj', 3.4, 2),
      qi: N(7.6, 7.2, 'ArrayDeque\nPriorityQueue', 'obj', 3.4, 2),
      mi: N(11.8, 3.6, 'HashMap  TreeMap\nLinkedHashMap', 'obj', 3.6, 2),
    },
    code: `
List<String> names = new ArrayList<>();          // default list
Set<String> unique = new HashSet<>();            // fast membership
Set<String> sorted = new TreeSet<>();            // sorted, O(log n)
Map<String, Integer> counts = new HashMap<>();   // default map
Map<String, Integer> ordered = new LinkedHashMap<>(); // insertion order
Deque<Integer> stack = new ArrayDeque<>();       // stack AND queue
Queue<Task> byPriority = new PriorityQueue<>(Comparator.comparing(Task::due));

// Immutable factories (Java 9+): no nulls, no modification
List<String> fixed = List.of("a", "b");
Map<String, Integer> m = Map.of("a", 1, "b", 2);

// Arrays.asList: fixed-size VIEW over the array
List<String> view = Arrays.asList(arr);          // set() ok, add() throws`,
    vt: 'Big-O',
    steps: [
      { t: 'Collection and Map', k: 'concept', show: 'it col map', e: 'col>it|extends',
        p: '`Collection` is the root for groups of elements and extends `Iterable` (so it works in for-each). `Map` is a separate hierarchy: it is not a `Collection`, but offers `keySet()`, `values()` and `entrySet()` views.',
        v: {} },
      { t: 'List: order and index', k: 'concept', show: 'it col list li map', e: 'col>it;list>col;li>list|implements', hot: 'list', hl: ['new ArrayList<>()'],
        p: 'A `List` keeps insertion order and allows duplicates and positional access.\n\n- **ArrayList**: backed by an array. O(1) `get`, amortised O(1) append. The default.\n- **LinkedList**: doubly linked nodes. Rarely the right choice (see its lesson).',
        v: { 'ArrayList get': 'O(1)', 'ArrayList add(end)': 'O(1) amortised', 'add(0, x)': 'O(n)' } },
      { t: 'Set: uniqueness', k: 'concept', show: 'it col list set li si map', e: 'col>it;list>col;set>col;li>list;si>set|implements', hot: 'set', hl: ['new HashSet<>()', 'new TreeSet<>()'],
        p: '- **HashSet**: O(1) average, no order. Backed by a `HashMap`.\n- **LinkedHashSet**: same, plus insertion order.\n- **TreeSet**: sorted (red-black tree), O(log n), range queries via `NavigableSet`.\n\nUniqueness relies on `equals`/`hashCode` (hash sets) or `compareTo`/`Comparator` (tree sets).',
        v: { 'HashSet contains': 'O(1) avg', 'TreeSet contains': 'O(log n)' } },
      { t: 'Queue and Deque', k: 'concept', show: 'it col list set q li si qi map', e: 'col>it;list>col;set>col;q>col;qi>q|implements', hot: 'q', hl: ['new ArrayDeque<>()', 'new PriorityQueue<>'],
        p: '- **ArrayDeque**: resizable circular array. Use it as a **stack** (`push`/`pop`) and as a FIFO **queue** (`offer`/`poll`). Faster than `Stack` (synchronized, legacy) and `LinkedList`.\n- **PriorityQueue**: binary heap; `poll` returns the smallest by comparator.\n\nBlocking and concurrent queues live in `java.util.concurrent`.',
        v: { 'ArrayDeque push/pop': 'O(1)', 'PriorityQueue offer/poll': 'O(log n)' } },
      { t: 'Map implementations', k: 'concept', show: 'it col list set q li si qi map mi', e: 'col>it;list>col;set>col;q>col;mi>map|implements', hot: 'map mi', hl: ['new HashMap<>()', 'new LinkedHashMap<>()'],
        p: '- **HashMap**: O(1) average, allows one null key, no order guarantee.\n- **LinkedHashMap**: insertion order or access order (LRU caches).\n- **TreeMap**: sorted keys, O(log n), `floorKey`, `headMap`…\n- **ConcurrentHashMap**: thread-safe, no null keys or values.\n- **EnumMap**: array-backed, very fast for enum keys.',
        v: { 'HashMap get': 'O(1) avg', 'TreeMap get': 'O(log n)' } },
      { t: 'Immutable vs fixed-size', k: 'pitfall', show: 'col list set map', e: 'list>col;set>col', hl: ['List.of("a", "b")', 'Arrays.asList(arr)'],
        p: '- `List.of`, `Set.of`, `Map.of` (Java 9): truly **immutable**, reject `null`, any modification throws `UnsupportedOperationException`. `Set.of`/`Map.of` iteration order is deliberately randomised.\n- `Arrays.asList(arr)`: a **fixed-size view** over the array. `set` works and writes through to the array; `add`/`remove` throw.',
        v: { 'List.of(...).add': 'UnsupportedOperationException', 'List.of(null)': 'NullPointerException' } },
    ],
    tl: ['Default picks: `ArrayList`, `HashMap`, `HashSet`, `ArrayDeque`.', 'Need order? `LinkedHashMap`/`LinkedHashSet`. Sorted? `TreeMap`/`TreeSet`.', 'Use `ArrayDeque` instead of `Stack` and `LinkedList`.', '`List.of` family: immutable, no nulls.', '`Arrays.asList`: fixed-size, write-through view.'],
    iq: [
      { q: 'How do you choose between HashMap, LinkedHashMap and TreeMap?', lvl: 'core', a: '`HashMap` for fastest general use with no ordering. `LinkedHashMap` when you need predictable iteration order (insertion or access order, e.g. LRU). `TreeMap` when keys must be sorted or you need range/nearest queries; it costs O(log n) per operation.' },
      { q: 'Why prefer ArrayDeque over Stack?', lvl: 'mid', a: '`Stack` extends `Vector`, so every method is synchronized (needless overhead) and it exposes index-based methods that break stack semantics. `ArrayDeque` is unsynchronized, array-backed, cache-friendly, and supports both stack and queue operations.' },
    ],
    quiz: [
      { q: 'What happens?', code: `List<Integer> xs = Arrays.asList(1, 2, 3);
xs.set(0, 9);
xs.add(4);`, o: ['Works; list is [9,2,3,4]', '`set` throws', '`add` throws UnsupportedOperationException', 'Compile error'], a: 2, x: '`Arrays.asList` is fixed-size: `set` is allowed, structural changes are not.' },
    ],
  });

  /* ------------------------------------------------------------ ArrayList */
  const cells = {};
  for (let i = 0; i < 15; i++) cells['a' + i] = [i * 1.15, 0, '', i < 10 ? 'ghost' : 'ghost', 1, 1, 0.35];
  JU.lesson({
    id: 'arraylist', mod: 'collections', title: 'ArrayList: a growable array',
    sub: 'Lazy allocation, 1.5× growth, amortised O(1) appends and O(n) shifts.',
    alt: 'A row of array slots filling up, then growing from 10 to 15 slots.',
    nodes: Object.assign({
      tl: [0, -1.6, 'elementData[]', 'txt'],
      ins: [3.4, 3, 'add(0, "z")\nshift right', 'bad', 3.2, 1.8],
    }, cells),
    code: `
List<String> list = new ArrayList<>();   // capacity 0 (shared empty array)
list.add("a");                           // allocate capacity 10
for (int i = 1; i < 10; i++) list.add("x" + i);   // size 10, full
list.add("k");                           // grow: 10 -> 15 (copy)
list.add(0, "z");                        // shift all 11 elements right
list.remove(Integer.valueOf(5));         // remove(Object) vs remove(int)!

// inside ArrayList.grow():
int newCapacity = oldCapacity + (oldCapacity >> 1);   // 1.5x
elementData = Arrays.copyOf(elementData, newCapacity);`,
    vt: 'ArrayList',
    steps: [
      { t: 'Starts with no storage', k: 'concept', show: 'tl', hl: ['new ArrayList<>()'],
        p: '`new ArrayList<>()` does not allocate 10 slots. It points at a shared empty array; the real array is created on the first `add`. Lots of empty lists cost almost nothing.',
        v: { size: '0', capacity: '0 (lazy)' } },
      { t: 'First add allocates 10', k: 'code', show: 'tl a0 a1 a2 a3 a4 a5 a6 a7 a8 a9', ks: { a0: 'ok' }, lb: { a0: 'a' }, hot: 'a0', hl: ['list.add("a")'],
        p: 'The first `add` allocates the default capacity of **10** and stores `"a"` at index 0. `size` (elements used) and capacity (array length) are different numbers.',
        v: { size: '1', capacity: '10' } },
      { t: 'Appends fill the array', k: 'code', show: 'tl a0 a1 a2 a3 a4 a5 a6 a7 a8 a9', ks: { a0: 'ok', a1: 'ok', a2: 'ok', a3: 'ok', a4: 'ok', a5: 'ok', a6: 'ok', a7: 'ok', a8: 'ok', a9: 'ok' }, lb: { a0: 'a', a1: 'x1', a2: 'x2', a3: 'x3', a4: 'x4', a5: 'x5', a6: 'x6', a7: 'x7', a8: 'x8', a9: 'x9' }, hl: ['for (int i = 1'],
        p: 'Each append writes to `elementData[size++]`: O(1). `get(i)` is a bounds check plus an array read: O(1), and cache-friendly because the references sit next to each other.',
        v: { size: '10', capacity: '10' } },
      { t: 'Full: grow by 1.5×', k: 'deep', show: 'tl a*', ks: { a10: 'hot' }, lb: { a10: 'k' }, hot: 'a10 a11 a12 a13 a14', hl: ['list.add("k")', 'oldCapacity >> 1', 'Arrays.copyOf'],
        p: 'Adding the 11th element triggers `grow()`: a new array of `old + old/2` = 15, and `Arrays.copyOf` copies all 10 references over. The old array becomes garbage.\n\nOne append costs O(n), but because capacity grows geometrically the **amortised** cost per append stays O(1).',
        n: 'If you know the final size, `new ArrayList<>(n)` or `ensureCapacity(n)` skips the intermediate copies.', nt: 'tip',
        v: { size: '11', capacity: '15', copied: '10 refs' } },
      { t: 'Insert at front: O(n)', k: 'pitfall', show: 'tl a* ins', e: 'ins>a0|shift every element|bad', lb: { a0: 'z', a1: 'a', a2: 'x1', a3: 'x2', a4: 'x3', a5: 'x4', a6: 'x5', a7: 'x6', a8: 'x7', a9: 'x8', a10: 'x9', a11: 'k' }, ks: { a10: 'ok', a11: 'ok' }, hot: 'a0', hl: ['list.add(0, "z")'],
        p: '`add(0, x)` must shift every element one slot right (`System.arraycopy`). Same for `remove(0)`. Doing that in a loop is O(n²).\n\nIf you need cheap insertion at both ends, use `ArrayDeque`.',
        v: { size: '12', capacity: '15', shifted: '11' } },
      { t: 'remove(int) vs remove(Object)', k: 'pitfall', show: 'tl a*', ks: { a10: 'ok', a11: 'ok' }, lb: { a0: 'z', a1: 'a', a2: 'x1', a3: 'x2', a4: 'x3', a5: 'x4', a6: 'x5', a7: 'x6', a8: 'x7', a9: 'x8', a10: 'x9', a11: 'k' }, hl: ['remove(Integer.valueOf(5))'],
        code: `
List<Integer> nums = new ArrayList<>(List.of(10, 20, 5));
nums.remove(1);                    // removes INDEX 1 -> [10, 5]
nums.remove(Integer.valueOf(5));   // removes VALUE 5 -> [10]`,
        p: 'For a `List<Integer>`, `remove(1)` picks the `remove(int index)` overload (exact match beats boxing). To remove the **value**, pass an `Integer`.\n\nAlso note: `ArrayList` never shrinks automatically. Call `trimToSize()` if a huge list becomes small and long-lived.',
        v: { 'remove(1)': 'by index', 'remove(Integer.valueOf(5))': 'by value' } },
    ],
    tl: ['Lazy: capacity 10 allocated on first add.', 'Grows by 1.5× with `Arrays.copyOf`; amortised O(1) append.', '`get`/`set` O(1); insert/remove in the middle O(n).', 'Presize with `new ArrayList<>(n)` when known.', '`remove(int)` vs `remove(Object)` on `List<Integer>`.'],
    iq: [
      { q: 'How does ArrayList grow?', lvl: 'core', a: 'When an add would exceed capacity, it creates a new array of about 1.5× the old capacity (`old + (old >> 1)`) and copies the elements with `Arrays.copyOf`. The default first allocation is 10, done lazily on the first add.' },
      { q: 'Why is appending to an ArrayList O(1) amortised if resizing is O(n)?', lvl: 'mid', a: 'Capacity grows geometrically, so resizes become exponentially rarer. Summing copy costs over n appends gives O(n) total work, i.e. O(1) per append on average.' },
    ],
    quiz: [
      { q: 'What does `nums` contain?', code: `List<Integer> nums = new ArrayList<>(List.of(3, 2, 1));
nums.remove(1);`, o: ['`[3, 2]`', '`[3, 1]`', '`[2, 1]`', '`[3, 2, 1]`'], a: 1, x: '`remove(1)` removes the element at index 1, which is 2.' },
    ],
  });

  /* ------------------------------------------------------------ LinkedList */
  JU.lesson({
    id: 'linkedlist', mod: 'collections', title: 'LinkedList vs ArrayList',
    sub: 'Big-O says one thing, CPU caches say another.',
    alt: 'A chain of linked nodes scattered in memory next to a compact array.',
    nodes: {
      tL: N(-0.3, -1.6, 'LinkedList: nodes scattered', 'txt'),
      n0: N(0, 0, 'Node "a"\nprev next', 'obj', 3, 1.8), n1: N(4, 1.4, 'Node "b"\nprev next', 'obj', 3, 1.8),
      n2: N(1.2, 4, 'Node "c"\nprev next', 'obj', 3, 1.8), n3: N(5.4, 5.2, 'Node "d"\nprev next', 'obj', 3, 1.8),
      walk: N(9.6, 0.4, 'get(3)\nwalk 3 hops', 'bad', 3, 1.8),
      tA: N(-0.3, 8, 'ArrayList: contiguous', 'txt'),
      c0: N(0, 9.4, 'a', 'ok', 1.6, 1.4, 0.4), c1: N(1.7, 9.4, 'b', 'ok', 1.6, 1.4, 0.4), c2: N(3.4, 9.4, 'c', 'ok', 1.6, 1.4, 0.4), c3: N(5.1, 9.4, 'd', 'ok', 1.6, 1.4, 0.4),
      line: N(9.6, 8.8, 'one cache line\nloads several', 'ok', 3.2, 1.8),
    },
    code: `
List<String> linked = new LinkedList<>(List.of("a", "b", "c", "d"));
List<String> array  = new ArrayList<>(List.of("a", "b", "c", "d"));

linked.get(3);            // walks node by node: O(n)
array.get(3);             // base + 3 * refSize: O(1)

// The "LinkedList is fast at inserts" claim:
ListIterator<String> it = linked.listIterator();
while (it.hasNext()) {
    if (it.next().equals("b")) it.add("b2");   // O(1) here...
}                                              // ...but finding "b" was O(n)`,
    vt: 'Cost',
    steps: [
      { t: 'Nodes all over the heap', k: 'concept', show: 'tL n0 n1 n2 n3', e: 'n0>n1|next;n1>n2|next;n2>n3|next', hl: ['new LinkedList<>'],
        p: '`LinkedList` is a doubly linked list: every element lives in its own `Node` object with `item`, `prev` and `next` references. Nodes are allocated separately, so they end up wherever the allocator put them.\n\nEach node costs roughly 24 bytes on top of the element reference.',
        v: { 'bytes per element': '~24 + ref', layout: 'scattered' } },
      { t: 'get(i) walks the chain', k: 'pitfall', show: 'tL n0 n1 n2 n3 walk', e: 'walk>n0|start|bad;n0>n1|hop|hot;n1>n2|hop|hot;n2>n3|hop|hot', hot: 'n3', hl: ['linked.get(3)'],
        p: 'There is no index arithmetic. `get(i)` starts from the nearer end and follows pointers: O(n). A `for (int i = 0; i < list.size(); i++) list.get(i)` loop over a `LinkedList` is **O(n²)**.\n\nAlways iterate linked lists with for-each or an iterator.',
        v: { 'linked.get(3)': 'O(n), 3 hops' } },
      { t: 'Arrays are cache-friendly', k: 'deep', show: 'tA c0 c1 c2 c3 line', e: 'line>c0|prefetch|ok', hot: 'c0 c1 c2 c3', hl: ['array.get(3)'],
        p: '`ArrayList.get(3)` is one address calculation. More importantly, iterating an array touches memory **sequentially**: a 64-byte cache line brings several neighbouring references at once and the CPU prefetcher streams the rest.\n\nPointer chasing defeats both, so each hop can cost a cache miss (~100 ns).',
        v: { 'array.get(3)': 'O(1)', 'iteration': 'sequential, prefetched' } },
      { t: 'The insert myth', k: 'pitfall', show: 'tL n0 n1 n2 n3', e: 'n0>n1;n1>n2|insert b2 here|hot;n2>n3', hot: 'n1', hl: ['it.add("b2")', 'finding "b" was O(n)'],
        p: 'Linking a new node is O(1) **once you are already at the position**. Getting there is O(n). In benchmarks `ArrayList` usually wins even for middle inserts, because `System.arraycopy` on contiguous memory is extremely fast.\n\nLinkedList only shines for heavy insert/remove through an **iterator you already hold**.',
        v: { 'link a node': 'O(1)', 'find position': 'O(n)' } },
      { t: 'Verdict', k: 'interview', show: 'tL n0 n1 n2 n3 tA c0 c1 c2 c3', e: 'n0>n1;n1>n2;n2>n3', ks: { c0: 'ok' },
        p: '- Random access, iteration, appends: **ArrayList**.\n- Queue/stack/deque: **ArrayDeque**.\n- LinkedList: almost never. It implements both `List` and `Deque`, allows nulls, and has O(1) removal through an iterator, but loses on memory and locality.\n\nEven its author, Joshua Bloch, has said he never uses it.',
        v: { default: 'ArrayList / ArrayDeque' } },
    ],
    tl: ['LinkedList: node per element, O(n) `get`, poor locality, ~24 B overhead each.', 'Never index-loop over a LinkedList.', 'O(1) insertion only once positioned via an iterator.', 'ArrayList for lists, ArrayDeque for queues/stacks.'],
    iq: [
      { q: 'When would you use LinkedList over ArrayList?', lvl: 'core', a: 'Rarely: when you do many insertions/removals in the middle while already iterating with a `ListIterator`, and never need random access. For queue or stack usage, `ArrayDeque` is better. In practice ArrayList wins most real workloads because of cache locality and lower memory.' },
    ],
    quiz: [
      { q: 'What is the complexity of this loop on a LinkedList of n elements?', code: `for (int i = 0; i < list.size(); i++) process(list.get(i));`, o: ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], a: 2, x: 'Each `get(i)` walks up to n/2 nodes.' },
    ],
  });

  /* ------------------------------------------------------------ HashMap */
  const B = 1.8;
  const hm = { tb: [0, -1.7, 'table[]  capacity 4', 'txt', 0.9], key: [-6.4, 0.2, 'put("apple", 1)', 'ref', 4.2, 1.6] };
  for (let i = 0; i < 8; i++) hm['b' + i] = [i * B, 0, String(i), 'obj', 1.5, 1.5, 0.35];
  Object.assign(hm, {
    apple: [1 * B, 2.3, '"apple"\n=1', 'ok', 1.5, 2.1, 0.5],
    fig: [1 * B, 4.8, '"fig"\n=3', 'ok', 1.5, 2.1, 0.5],
    kiwi: [2 * B, 2.3, '"kiwi"\n=2', 'ok', 1.5, 2.1, 0.5],
    lime: [3 * B, 2.3, '"lime"\n=4', 'ok', 1.5, 2.1, 0.5],
  });
  JU.lesson({
    id: 'hashmap', mod: 'collections', title: 'HashMap internals',
    sub: 'Hash spreading, bucket index, collisions, resize splitting and treeification, with real hash values.',
    alt: 'An isometric bucket array with entries hanging below; a collision chain, then a resize that moves entries to new buckets.',
    nodes: hm,
    code: `
Map<String, Integer> map = new HashMap<>(4);   // capacity 4, threshold 3
map.put("apple", 1);
map.put("kiwi", 2);
map.put("fig", 3);        // same bucket as "apple"
map.put("lime", 4);       // size 4 > 3: resize to 8
Integer v = map.get("fig");

// inside HashMap:
static final int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
}
// bucket index = (n - 1) & hash      (n = table length, a power of 2)`,
    vt: 'Computation',
    steps: [
      { t: 'An array of buckets', k: 'concept', show: 'tb b0 b1 b2 b3', hl: ['new HashMap<>(4)'],
        p: 'A `HashMap` is an array of **buckets** (`table`), allocated lazily on the first `put`. Its length is always a **power of two** (default 16; we asked for 4 to keep the picture small).\n\nThe **threshold** is capacity × load factor (0.75): 3 here. Exceed it and the table doubles.',
        v: { capacity: '4', threshold: '3', size: '0' } },
      { t: 'put: hash, spread, mask', k: 'deep', show: 'tb b0 b1 b2 b3 key apple', e: 'key>b1|index 1|hot;b1>apple', hot: 'b1', hl: ['map.put("apple", 1)', 'h >>> 16', '(n - 1) & hash'],
        p: '`"apple".hashCode()` is 93029210. HashMap **spreads** it: `h ^ (h >>> 16)` folds the high bits into the low bits, because the index only looks at the low bits. Then `index = (n - 1) & hash`, a fast modulo for powers of two: `93030097 & 3` = **1**.\n\nThe entry (a `Node` with hash, key, value, next) goes into bucket 1.',
        v: { key: '"apple"', hashCode: '93029210', 'spread': '93030097', 'index (n=4)': '1', size: '1' } },
      { t: 'A second key', k: 'code', show: 'tb b0 b1 b2 b3 key apple kiwi', e: 'key>b2|index 2|hot;b1>apple;b2>kiwi', hot: 'b2', lb: { key: 'put("kiwi", 2)' }, hl: ['map.put("kiwi", 2)'],
        p: '`"kiwi"` spreads to 3292290, and `3292290 & 3` = **2**. Different bucket, no interaction.',
        v: { key: '"kiwi"', hashCode: '3292336', spread: '3292290', 'index (n=4)': '2', size: '2' } },
      { t: 'Collision: chain it', k: 'concept', show: 'tb b0 b1 b2 b3 key apple kiwi fig', e: 'key>b1|index 1 again|bad;b1>apple;apple>fig|next|hot;b2>kiwi', ks: { b1: 'warn' }, hot: 'fig', lb: { key: 'put("fig", 3)' }, hl: ['map.put("fig", 3)'],
        p: '`"fig"` spreads to 101381, and `101381 & 3` = **1**: the same bucket as `"apple"`. A **collision**. HashMap walks the bucket\'s list; no existing key `equals` `"fig"`, so a new node is appended at the **tail** (Java 8+).\n\nCollisions are normal. Only long chains hurt.',
        v: { key: '"fig"', hashCode: '101380', spread: '101381', 'index (n=4)': '1 (collision)', size: '3' } },
      { t: 'Over threshold: resize', k: 'deep', show: 'tb b* key apple kiwi fig lime', e: 'b1>apple;b2>kiwi;b5>fig|moved +4|hot;b7>lime|moved +4|hot', mv: { fig: [5 * B, 2.3], lime: [7 * B, 2.3] }, ks: { b1: 'obj' }, lb: { key: 'put("lime", 4)', tb: 'table[]  capacity 8' }, hot: 'b5 b7', hl: ['map.put("lime", 4)'],
        p: '`"lime"` lands in bucket 3, making size 4 > threshold 3. The table **doubles** to 8 and every entry is re-indexed. Doubling means each entry either stays at index *i* or moves to *i + oldCap*, decided by one bit: `hash & oldCap`.\n\n`fig` (bit set) moves 1 → 5, `lime` moves 3 → 7; `apple` and `kiwi` stay. The collision is gone.',
        n: 'Resizing is O(n). If you know you will store ~1,000 entries, `new HashMap<>(2048)` or Java 19\'s `HashMap.newHashMap(1000)` avoids repeated rehashing.', nt: 'tip',
        v: { capacity: '8', threshold: '6', size: '4', 'fig index': '1 → 5', 'lime index': '3 → 7' } },
      { t: 'get: bucket, then equals', k: 'code', show: 'tb b* key apple kiwi fig lime', e: 'key>b5|index 5|ok;b1>apple;b2>kiwi;b5>fig|hash ==, equals ✓|ok;b7>lime', mv: { fig: [5 * B, 2.3], lime: [7 * B, 2.3] }, lb: { key: 'get("fig")', tb: 'table[]  capacity 8' }, hot: 'fig', hl: ['map.get("fig")'],
        p: '`get("fig")` recomputes the hash, jumps to bucket 5, and for each node compares the stored hash first (cheap), then `==`, then `equals`. Average O(1).\n\nThis is why a broken `hashCode`/`equals` pair makes `get` return `null`.',
        v: { key: '"fig"', 'index (n=8)': '5', comparisons: '1', result: '3' } },
      { t: 'Long chains become trees', k: 'deep', show: 'tb b* key apple kiwi fig lime', e: 'b1>apple;b2>kiwi;b5>fig;b7>lime', mv: { fig: [5 * B, 2.3], lime: [7 * B, 2.3] }, ks: { apple: 'vio', kiwi: 'vio' }, lb: { key: '≥ 8 in one bucket', tb: 'table[]  capacity 8', apple: 'TreeNode\nred-black', kiwi: 'TreeNode\nred-black' },
        p: 'If one bucket\'s chain reaches **8** nodes (`TREEIFY_THRESHOLD`) and the table has at least **64** buckets, that bucket becomes a **red-black tree**: worst-case lookup drops from O(n) to O(log n). With a smaller table, HashMap resizes instead. Trees shrink back to lists at 6.\n\nThis defends against hash-flooding attacks with many colliding keys.',
        v: { TREEIFY_THRESHOLD: '8', MIN_TREEIFY_CAPACITY: '64', UNTREEIFY_THRESHOLD: '6' } },
      { t: 'What interviewers check', k: 'interview', show: 'tb b* apple kiwi fig lime', e: 'b1>apple;b2>kiwi;b5>fig;b7>lime', mv: { fig: [5 * B, 2.3], lime: [7 * B, 2.3] }, ks: { apple: 'ok', kiwi: 'ok' }, lb: { tb: 'table[]  capacity 8', apple: '"apple"\n=1', kiwi: '"kiwi"\n=2' },
        p: '- One `null` key is allowed (hash 0, bucket 0); null values too.\n- **Not thread-safe**: concurrent puts can lose entries (and in Java 7, a racing resize could create a cycle and spin forever). Use `ConcurrentHashMap`.\n- Iteration order is unspecified and changes after a resize.\n- Keys should be immutable with consistent `equals`/`hashCode`.',
        v: { 'null key': 'allowed (bucket 0)', 'thread-safe': 'no', order: 'unspecified' } },
    ],
    tl: ['Index = `(n-1) & (h ^ (h >>> 16))`; capacity is a power of two.', 'Collisions chain at the tail (Java 8); lookup compares hash, then equals.', 'Resize at size > capacity × 0.75; entries stay at i or move to i + oldCap.', 'Bucket ≥ 8 nodes and table ≥ 64 → red-black tree (O(log n)).', 'One null key allowed; not thread-safe.'],
    cs: `new HashMap<>(expected * 4 / 3 + 1)   // avoid resizes
map.merge(word, 1, Integer::sum)        // counting
map.computeIfAbsent(k, x -> new ArrayList<>()).add(v)
map.getOrDefault(k, 0)`,
    iq: [
      { q: 'How does HashMap work internally?', lvl: 'core', a: 'It keeps an array of buckets. For `put`, it computes `hashCode()`, spreads it (`h ^ h>>>16`), and picks the bucket with `(n-1) & hash`. Entries in the same bucket form a linked list (or a red-black tree when long). `get` finds the bucket the same way and compares hash and `equals`. When size exceeds capacity × load factor (0.75), it doubles the table and redistributes entries.' },
      { q: 'Why is HashMap capacity always a power of two?', lvl: 'mid', a: 'So the bucket index can be computed with a bitmask `(n - 1) & hash` instead of a slower modulo, and so resizing can split each bucket cleanly: an entry stays at index i or moves to i + oldCapacity depending on one bit of its hash. The downside is that only low bits are used, hence the hash spreading step.' },
      { q: 'What changed in HashMap in Java 8?', lvl: 'mid', a: 'Long bucket chains (≥ 8, with table ≥ 64) are converted to red-black trees, giving O(log n) worst case. New entries are inserted at the tail instead of the head, and resize preserves relative order, which removed the infinite-loop bug that concurrent resizes could cause in Java 7 (it is still not thread-safe).' },
      { q: 'What happens if two keys have the same hashCode?', lvl: 'core', a: 'They go to the same bucket. HashMap distinguishes them with `equals`. If `equals` says they are equal, the value is replaced; otherwise both entries coexist in the chain/tree.' },
    ],
    quiz: [
      { q: 'With the default load factor, when does a HashMap of capacity 16 resize?', o: ['When it holds 16 entries', 'When it holds more than 12 entries', 'When any bucket has 8 entries', 'Never, it grows per bucket'], a: 1, x: 'Threshold = 16 × 0.75 = 12; the resize happens when size exceeds it.' },
      { q: 'What is the bucket index of a key with spread hash 101381 in a table of 8?', o: ['1', '3', '5', '7'], a: 2, x: '101381 & 7 = 5. (That is "fig" after the resize in this lesson.)' },
    ],
  });

  /* ------------------------------------------------------------ TreeMap & comparators */
  JU.lesson({
    id: 'treemap', mod: 'collections', title: 'TreeMap, Comparable & Comparator',
    sub: 'Red-black trees, navigation queries, and the comparator bugs that silently drop data.',
    alt: 'A balanced binary search tree of keys coloured red and black.',
    nodes: {
      n50: N(4, 0, '50', 'stack', 1.8, 1.8, 0.5),
      n30: N(1.6, 3.2, '30', 'bad', 1.8, 1.8, 0.5), n70: N(6.4, 3.2, '70', 'bad', 1.8, 1.8, 0.5),
      n20: N(0.2, 6.4, '20', 'stack', 1.8, 1.8, 0.5), n40: N(3, 6.4, '40', 'stack', 1.8, 1.8, 0.5),
      n60: N(5, 6.4, '60', 'stack', 1.8, 1.8, 0.5), n80: N(7.8, 6.4, '80', 'stack', 1.8, 1.8, 0.5),
      q: N(10.6, 1.2, 'floorKey(45)\n→ 40', 'ref', 3.2, 2),
      dup: N(10.6, 5, 'TreeSet(CASE_INSENSITIVE)\n"Apple" dropped', 'bad', 4, 2),
    },
    code: `
TreeMap<Integer, String> m = new TreeMap<>();
for (int k : new int[]{50, 30, 70, 20, 40, 60, 80}) m.put(k, "v" + k);

m.firstKey();          // 20
m.floorKey(45);        // 40  (greatest <= 45)
m.ceilingKey(45);      // 50  (least >= 45)
m.headMap(50);         // {20, 30, 40}  (a live view)

// Comparator: chain, reverse, handle nulls
Comparator<Person> byAge = Comparator.comparingInt(Person::age)
        .thenComparing(Person::name)
        .reversed();

// Bug 1: subtraction can overflow
Comparator<Integer> bad = (a, b) -> a - b;    // use Integer.compare(a, b)

// Bug 2: comparator inconsistent with equals
Set<String> s = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
s.add("apple"); s.add("Apple");               // size 1!`,
    vt: 'Queries',
    steps: [
      { t: 'A balanced search tree', k: 'concept', show: 'n50 n30 n70 n20 n40 n60 n80', e: 'n50>n30;n50>n70;n30>n20;n30>n40;n70>n60;n70>n80', hl: ['new TreeMap<>()', 'm.put(k'],
        p: '`TreeMap` is a **red-black tree**: a binary search tree (left < node < right) with colour rules that keep its height ≤ 2·log₂(n). `get`, `put` and `remove` are all O(log n), and iteration is in sorted key order.\n\nKeys are compared with `compareTo` (Comparable) or a supplied `Comparator`, never `equals`/`hashCode`.',
        v: { size: '7', height: '3', order: '20 30 40 50 60 70 80' } },
      { t: 'Lookup = walk down', k: 'code', show: 'n50 n30 n70 n20 n40 n60 n80', e: 'n50>n30|45 < 50|hot;n30>n40|45 > 30|hot;n50>n70;n30>n20;n70>n60;n70>n80', hot: 'n40', hl: ['m.floorKey(45)'],
        p: 'Searching for 45: smaller than 50, go left; bigger than 30, go right; reach 40, which has no right child. 45 is not present, but the walk tells us the closest keys.',
        v: { 'path': '50 → 30 → 40' } },
      { t: 'Navigation queries', k: 'concept', show: 'n50 n30 n70 n20 n40 n60 n80 q', e: 'q>n40|floor|ok;n50>n30;n50>n70;n30>n20;n30>n40;n70>n60;n70>n80', ks: { n40: 'ok' }, hl: ['firstKey()', 'floorKey(45)', 'ceilingKey(45)', 'headMap(50)'],
        p: '`NavigableMap` gives nearest-match and range operations in O(log n):\n- `floorKey(45)` → 40, `ceilingKey(45)` → 50, `higherKey`, `lowerKey`\n- `firstKey`, `lastKey`, `pollFirstEntry`\n- `headMap`, `tailMap`, `subMap`: live views, not copies.\n\nUseful for time-series lookups, rate limiters, interval scheduling, leaderboards.',
        v: { 'floorKey(45)': '40', 'ceilingKey(45)': '50', 'headMap(50)': '{20,30,40}' } },
      { t: 'Comparator building blocks', k: 'code', show: 'n50 n30 n70 n20 n40 n60 n80', e: 'n50>n30;n50>n70;n30>n20;n30>n40;n70>n60;n70>n80', hl: ['Comparator.comparingInt..reversed()'],
        p: '`Comparable` is a class\'s **natural order** (`compareTo`, one per class). `Comparator` is an external order you can have many of.\n\nBuild them declaratively: `comparing`, `comparingInt`, `thenComparing`, `reversed`, `nullsFirst`. This avoids hand-written compare bugs.',
        v: {} },
      { t: 'Bug: subtraction overflow', k: 'pitfall', show: 'n50 n30 n70 n20 n40 n60 n80', e: 'n50>n30;n50>n70;n30>n20;n30>n40;n70>n60;n70>n80', ks: { n50: 'bad' }, hl: ['(a, b) -> a - b'],
        p: '`(a, b) -> a - b` looks fine until values are large: `Integer.MIN_VALUE - 1` overflows to a big positive number, so the comparator lies and the tree corrupts silently.\n\nUse `Integer.compare(a, b)` or `Comparator.naturalOrder()`.',
        v: { 'MIN_VALUE - 1': '2147483647 (wrong sign)' } },
      { t: 'Bug: compare ≠ equals', k: 'pitfall', show: 'n50 n30 n70 n20 n40 n60 n80 dup', e: 'n50>n30;n50>n70;n30>n20;n30>n40;n70>n60;n70>n80', hot: 'dup', hl: ['CASE_INSENSITIVE_ORDER', 'size 1!'],
        p: 'Tree collections treat `compare(a, b) == 0` as **the same key**. With a case-insensitive comparator, `"Apple"` is considered a duplicate of `"apple"` and is dropped, even though `equals` says they differ.\n\nThe docs call this "consistent with equals". `BigDecimal` is a famous example: `new BigDecimal("1.0")` and `"1.00"` are equal in a `TreeSet`, different in a `HashSet`.',
        v: { 'TreeSet size': '1', 'HashSet size': '2' } },
    ],
    tl: ['TreeMap/TreeSet = red-black tree; O(log n); sorted iteration.', 'Uses `compareTo`/`Comparator`, not `equals`/`hashCode`.', '`floorKey`, `ceilingKey`, `headMap`, `subMap` for nearest/range queries.', 'Never compare with subtraction; use `Integer.compare`.', '`compare == 0` means duplicate in tree collections.'],
    iq: [
      { q: 'Comparable vs Comparator?', lvl: 'core', a: '`Comparable<T>` is implemented by the class itself (`compareTo`) and defines its single natural ordering. `Comparator<T>` is a separate object defining any ordering, passed to sort methods and sorted collections. Use Comparator for alternative orders or classes you cannot modify.' },
      { q: 'Why can a TreeSet and HashSet disagree on size for the same elements?', lvl: 'adv', a: 'TreeSet uses the comparator to detect duplicates, HashSet uses equals/hashCode. If the comparator is not consistent with equals (case-insensitive strings, BigDecimal scale), elements equal by comparator but not by equals are merged in the TreeSet but kept separately in the HashSet.' },
    ],
    quiz: [
      { q: 'What does `floorKey(25)` return for keys {10, 20, 30}?', o: ['10', '20', '30', 'null'], a: 1, x: 'floor = greatest key ≤ 25.' },
    ],
  });

  /* ------------------------------------------------------------ LRU */
  JU.lesson({
    id: 'lru-cache', mod: 'collections', title: 'LinkedHashMap & an LRU cache',
    sub: 'Access order plus removeEldestEntry gives you an LRU cache in ten lines.',
    alt: 'A row of entries ordered from least to most recently used, reordering on access and evicting the eldest.',
    nodes: {
      lo: N(-0.4, -1.6, 'eldest', 'txt'), hi: N(9.6, -1.6, 'newest', 'txt'),
      A: N(0, 0, 'A\n=1', 'obj', 2.6, 2), Bn: N(3.4, 0, 'B\n=2', 'obj', 2.6, 2), Cn: N(6.8, 0, 'C\n=3', 'obj', 2.6, 2),
      D: N(10.2, 0, 'D\n=4', 'ok', 2.6, 2),
      ev: N(3.4, 3.8, 'evicted', 'bad', 2.6, 1.6),
    },
    code: `
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    LruCache(int capacity) {
        super(16, 0.75f, true);              // accessOrder = true
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;            // evict when over capacity
    }
}

LruCache<String, Integer> cache = new LruCache<>(3);
cache.put("A", 1); cache.put("B", 2); cache.put("C", 3);
cache.get("A");                              // A becomes most recent
cache.put("D", 4);                           // evicts B (least recent)`,
    vt: 'cache',
    steps: [
      { t: 'HashMap + a linked list', k: 'concept', show: 'lo hi A Bn Cn', e: 'A>Bn|after;Bn>Cn|after', hl: ['extends LinkedHashMap', 'cache.put("A", 1)'],
        p: '`LinkedHashMap` is a `HashMap` whose entries are also threaded on a **doubly linked list**. Lookups are still O(1) through the hash table; the list defines iteration order.\n\nBy default that order is **insertion order**: A, B, C.',
        v: { order: 'A B C', size: '3' } },
      { t: 'Access order', k: 'code', show: 'lo hi A Bn Cn', e: 'Bn>Cn|after;Cn>A|after', mv: { A: JU.at(6.8, 0), Bn: JU.at(0, 0), Cn: JU.at(3.4, 0) }, hot: 'A', hl: ['super(16, 0.75f, true)', 'cache.get("A")'],
        p: 'Constructed with `accessOrder = true`, every `get` or `put` of an existing key moves that entry to the **tail** (most recent) in O(1) by relinking two pointers.\n\nAfter `get("A")` the order is B, C, A.',
        v: { order: 'B C A', 'eldest': 'B' } },
      { t: 'Insert, then ask: evict?', k: 'code', show: 'lo hi A Bn Cn D', e: 'Bn>Cn;Cn>A;A>D|after', mv: { A: JU.at(6.8, 0), Bn: JU.at(0, 0), Cn: JU.at(3.4, 0), D: JU.at(10.2, 0) }, hot: 'D', hl: ['cache.put("D", 4)', 'removeEldestEntry'],
        p: '`put("D", 4)` appends D at the tail. After every insert, `LinkedHashMap` calls `removeEldestEntry(eldest)`. The default returns `false`; ours returns `true` when size exceeds capacity.',
        v: { order: 'B C A D', size: '4 > 3' } },
      { t: 'The eldest goes', k: 'concept', show: 'lo hi A Bn Cn D ev', e: 'Cn>A;A>D', mv: { A: JU.at(3.4, 0), Bn: JU.at(3.4, 3.8), Cn: JU.at(0, 0), D: JU.at(6.8, 0) }, ks: { Bn: 'bad' }, rm: 'ev', hot: 'Bn',
        p: 'B was least recently used, so it is unlinked and removed from the table. The cache holds C, A, D.\n\nAll operations stay O(1): this is the classic "design an LRU cache" interview answer in Java.',
        n: 'Not thread-safe. Wrap with `Collections.synchronizedMap`, or for production use Caffeine, which has better eviction (W-TinyLFU) and concurrency.', nt: 'tip',
        v: { order: 'C A D', evicted: 'B', size: '3' } },
    ],
    tl: ['LinkedHashMap = HashMap + doubly linked entry list.', 'Default insertion order; `accessOrder=true` moves accessed entries to the tail.', 'Override `removeEldestEntry` for bounded caches.', 'All O(1). Not thread-safe; use Caffeine in production.'],
    cs: `new LinkedHashMap<>(16, 0.75f, true) {
  protected boolean removeEldestEntry(Map.Entry<K,V> e) { return size() > MAX; }
};`,
    iq: [
      { q: 'How would you implement an LRU cache in Java?', lvl: 'mid', a: 'Extend `LinkedHashMap` with `accessOrder = true` and override `removeEldestEntry` to return `size() > capacity`. Manually: a `HashMap<K, Node>` plus a doubly linked list; on access move the node to the head, on insert add at head and remove the tail when over capacity. All operations O(1).' },
    ],
    quiz: [
      { q: 'Capacity-2 LRU: put A, put B, get A, put C. What remains?', o: ['A, B', 'B, C', 'A, C', 'A, B, C'], a: 2, x: 'After `get A`, B is eldest and gets evicted when C arrives.' },
    ],
  });

  /* ------------------------------------------------------------ fail-fast */
  JU.lesson({
    id: 'fail-fast', mod: 'collections', title: 'Fail-fast iterators & CME',
    sub: 'modCount, ConcurrentModificationException, and the safe ways to remove while iterating.',
    alt: 'An iterator comparing its expected modification count with the list\'s actual count.',
    nodes: {
      tl: N(-0.3, -1.5, 'ArrayList', 'txt'),
      a0: N(0, 0, '"a"', 'obj', 2, 1.6, 0.4), a1: N(2.2, 0, '"b"', 'obj', 2, 1.6, 0.4), a2: N(4.4, 0, '"c"', 'obj', 2, 1.6, 0.4),
      it: N(1.2, 3.4, 'Iterator\nexpected = 3', 'ref', 3.4, 2),
      mc: N(6.6, 3.4, 'list.modCount\n= 3', 'stack', 3.2, 2),
      cme: N(4, 7, 'ConcurrentModification\nException', 'bad', 4, 2),
      cow: N(9.6, 0, 'CopyOnWriteArrayList\nsnapshot iterator', 'ok', 3.8, 2),
    },
    code: `
List<String> list = new ArrayList<>(List.of("a", "b", "c"));

for (String s : list) {                 // hidden Iterator
    if (s.equals("a")) list.remove(s);  // modCount++ behind its back
}                                       // next() -> ConcurrentModificationException

// Safe options:
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    if (it.next().equals("a")) it.remove();   // iterator keeps counts in sync
}
list.removeIf(s -> s.equals("a"));            // simplest (Java 8)`,
    vt: 'Counters',
    steps: [
      { t: 'for-each is an Iterator', k: 'concept', show: 'tl a0 a1 a2 it mc', e: 'it>a0|cursor', hl: ['for (String s : list)'],
        p: 'A for-each loop over a collection compiles to `iterator()`, `hasNext()`, `next()`. The iterator records the list\'s **modCount** (structural change counter) at creation as `expectedModCount`.',
        v: { modCount: '3', expectedModCount: '3', cursor: '0' } },
      { t: 'Removing behind its back', k: 'pitfall', show: 'tl a1 a2 it mc', e: 'it>a1|cursor', lb: { mc: 'list.modCount\n= 4' }, ks: { mc: 'bad' }, hot: 'mc', hl: ['list.remove(s)'],
        p: '`list.remove(s)` is a structural change, so `modCount` becomes 4. The iterator knows nothing about it: its `expectedModCount` is still 3.',
        v: { modCount: '4', expectedModCount: '3' } },
      { t: 'next() checks and throws', k: 'pitfall', show: 'tl a1 a2 it mc cme', e: 'it>mc|3 ≠ 4|bad;mc>cme|throw|bad', lb: { mc: 'list.modCount\n= 4' }, hot: 'cme', hl: ['ConcurrentModificationException'],
        p: 'The next call to `next()` compares the counters, sees a mismatch, and throws `ConcurrentModificationException` immediately rather than returning garbage later. That is **fail-fast**.\n\nDespite the name, this usually happens in a **single thread**.',
        n: 'Removing the second-to-last element may *not* throw: `hasNext()` returns false first and the loop silently skips the last element. Fail-fast is best-effort.', nt: 'pitfall',
        v: { modCount: '4', expectedModCount: '3', result: 'CME' } },
      { t: 'Remove through the iterator', k: 'code', show: 'tl a1 a2 it mc', e: 'it>a1|cursor', lb: { it: 'Iterator\nexpected = 4', mc: 'list.modCount\n= 4' }, ks: { it: 'ok' }, hl: ['it.remove()', 'removeIf'],
        p: '`Iterator.remove()` removes the last returned element **and** updates `expectedModCount`, so iteration continues safely. Even simpler: `removeIf(predicate)` (Java 8), which is also O(n) for `ArrayList` instead of O(n²) for repeated removes.',
        v: { modCount: '4', expectedModCount: '4', result: 'ok' } },
      { t: 'Concurrent collections', k: 'deep', show: 'tl a0 a1 a2 cow', e: 'cow>a0|copy on write|ok', hot: 'cow',
        p: '- `CopyOnWriteArrayList`: every write copies the array; iterators read a **snapshot** and never throw. Great for read-mostly listener lists.\n- `ConcurrentHashMap` iterators are **weakly consistent**: never throw, may or may not reflect concurrent updates.\n\nNeither gives a consistent multi-step view without extra coordination.',
        v: { 'COW iterator': 'snapshot', 'CHM iterator': 'weakly consistent' } },
    ],
    tl: ['Iterators record `modCount`; mismatches throw CME on `next()`.', 'CME is usually a single-thread bug: modifying during for-each.', 'Use `Iterator.remove()` or `removeIf`.', 'Fail-fast is best-effort, not guaranteed.', 'Concurrent collections: snapshot or weakly consistent iterators.'],
    iq: [
      { q: 'What is a fail-fast iterator?', lvl: 'core', a: 'An iterator that detects structural modification of the underlying collection made outside the iterator (via a modCount check) and throws `ConcurrentModificationException` on the next operation. ArrayList, HashMap and most `java.util` collections have them. It is best-effort and should only be used to detect bugs.' },
      { q: 'Fail-fast vs fail-safe (weakly consistent) iterators?', lvl: 'mid', a: 'Fail-fast iterators throw CME on concurrent modification. Fail-safe iterators in `java.util.concurrent` either iterate a snapshot (`CopyOnWriteArrayList`) or are weakly consistent (`ConcurrentHashMap`): they never throw and may reflect some concurrent changes.' },
    ],
    quiz: [
      { q: 'Which removes all "x" safely?', o: ['`for (String s : list) if (s.equals("x")) list.remove(s);`', '`list.removeIf("x"::equals);`', '`for (int i = 0; i < list.size(); i++) if (list.get(i).equals("x")) list.remove(i);`', '`list.forEach(s -> list.remove("x"));`'], a: 1, x: 'The index loop skips adjacent matches; for-each and forEach throw CME.' },
    ],
  });

  /* ------------------------------------------------------------ PriorityQueue */
  const P0 = JU.at(4, 0), P1 = JU.at(1.6, 3.4), P2 = JU.at(6.4, 3.4), P3 = JU.at(0.2, 6.8), P4 = JU.at(2.9, 6.8), P5 = JU.at(5.2, 6.8);
  const box = (p, v, k) => [p[0], p[1], String(v), k || 'obj', 1.8, 1.8, 0.5];
  const arr = {};
  for (let i = 0; i < 6; i++) arr['c' + i] = [...JU.at(i * 1.9 - 0.4, 10.4), '', 'ghost', 1.6, 1.4, 0.35];
  JU.lesson({
    id: 'priorityqueue', mod: 'collections', title: 'PriorityQueue: a binary heap',
    sub: 'An array pretending to be a tree: sift-up on offer, sift-down on poll.',
    alt: 'A min-heap tree with its array representation underneath; a new element bubbles up to the root.',
    nodes: Object.assign({
      v3: box(P0, 3), v5: box(P1, 5), v8: box(P2, 8), v9: box(P3, 9), v7: box(P4, 7), v2: box(P5, 2, 'hot'),
      ta: [...JU.at(-3.6, 10.2), 'queue[]', 'txt'],
    }, arr),
    code: `
PriorityQueue<Integer> pq = new PriorityQueue<>();   // min-heap
for (int x : new int[]{3, 5, 8, 9, 7}) pq.offer(x);

pq.offer(2);           // sift up: O(log n)
pq.peek();             // 2, O(1)
pq.poll();             // removes 2, sift down: O(log n)

// children of index i: 2i+1 and 2i+2; parent: (i-1)/2
// iteration order is NOT sorted:
System.out.println(pq);   // [3, 5, 8, 9, 7]

// max-heap / top-k
PriorityQueue<Integer> max = new PriorityQueue<>(Comparator.reverseOrder());`,
    vt: 'Heap',
    steps: [
      { t: 'A tree stored in an array', k: 'concept', show: 'v3 v5 v8 v9 v7 ta c0 c1 c2 c3 c4', e: 'v3>v5;v3>v8;v5>v9;v5>v7', lb: { c0: '3', c1: '5', c2: '8', c3: '9', c4: '7' }, ks: { c0: 'obj', c1: 'obj', c2: 'obj', c3: 'obj', c4: 'obj' }, hl: ['new PriorityQueue<>()', 'children of index i'],
        p: 'A `PriorityQueue` is a **binary min-heap**: every parent ≤ its children, so the minimum is at the root. It is stored in a plain array: children of index *i* sit at 2i+1 and 2i+2.\n\nNo pointers, no nodes: compact and cache-friendly.',
        v: { array: '[3, 5, 8, 9, 7]', 'peek()': '3' } },
      { t: 'offer(2): add at the end', k: 'code', show: 'v3 v5 v8 v9 v7 v2 ta c0 c1 c2 c3 c4 c5', e: 'v3>v5;v3>v8;v5>v9;v5>v7;v8>v2', lb: { c0: '3', c1: '5', c2: '8', c3: '9', c4: '7', c5: '2' }, ks: { c0: 'obj', c1: 'obj', c2: 'obj', c3: 'obj', c4: 'obj', c5: 'hot' }, hot: 'v2', hl: ['pq.offer(2)'],
        p: 'The new element goes into the first free slot, index 5, which makes it a child of 8 (index 2). That breaks the heap rule: 2 < 8.',
        v: { array: '[3, 5, 8, 9, 7, 2]', 'violation': '2 < parent 8' } },
      { t: 'Sift up: swap with parent', k: 'concept', show: 'v3 v5 v8 v9 v7 v2 ta c*', e: 'v3>v5;v3>v2;v5>v9;v5>v7;v2>v8', mv: { v2: P2, v8: P5 }, lb: { c0: '3', c1: '5', c2: '2', c3: '9', c4: '7', c5: '8' }, ks: { c0: 'obj', c1: 'obj', c2: 'hot', c3: 'obj', c4: 'obj', c5: 'obj' }, hot: 'v2',
        p: 'Swap 2 with its parent 8. Now 2 sits at index 2, whose parent is 3. Still smaller, so keep going.',
        v: { array: '[3, 5, 2, 9, 7, 8]', swaps: '1' } },
      { t: 'Up to the root', k: 'concept', show: 'v3 v5 v8 v9 v7 v2 ta c*', e: 'v2>v5;v2>v3;v5>v9;v5>v7;v3>v8', mv: { v2: P0, v3: P2, v8: P5 }, lb: { c0: '2', c1: '5', c2: '3', c3: '9', c4: '7', c5: '8' }, ks: { c0: 'hot', c1: 'obj', c2: 'obj', c3: 'obj', c4: 'obj', c5: 'obj' }, ks2: 0, hot: 'v2', hl: ['pq.peek()'],
        p: 'Swap with 3: now 2 is the root and the heap rule holds everywhere. At most log₂(n) swaps: **O(log n)**. `peek()` is O(1).',
        v: { array: '[2, 5, 3, 9, 7, 8]', swaps: '2', 'peek()': '2' } },
      { t: 'poll(): last element to the root', k: 'code', show: 'v3 v5 v8 v9 v7 ta c0 c1 c2 c3 c4', e: 'v8>v5;v8>v3;v5>v9;v5>v7', mv: { v2: P0, v3: P2, v8: P0 }, lb: { c0: '8', c1: '5', c2: '3', c3: '9', c4: '7' }, ks: { c0: 'hot', c1: 'obj', c2: 'obj', c3: 'obj', c4: 'obj', c5: 'ghost', v8: 'hot', v2: 'obj' }, hot: 'v8', hl: ['pq.poll()'],
        p: '`poll()` removes the root (2). To keep the tree complete, the **last** element (8) moves into the root slot. Now 8 is bigger than its children.',
        v: { array: '[8, 5, 3, 9, 7]', returned: '2' } },
      { t: 'Sift down: swap with the smaller child', k: 'concept', show: 'v3 v5 v8 v9 v7 ta c0 c1 c2 c3 c4', e: 'v3>v5;v3>v8;v5>v9;v5>v7', mv: { v2: P0, v3: P0, v8: P2 }, lb: { c0: '3', c1: '5', c2: '8', c3: '9', c4: '7' }, ks: { c0: 'obj', c1: 'obj', c2: 'obj', c3: 'obj', c4: 'obj', c5: 'ghost', v8: 'obj', v2: 'obj' }, hot: 'v3', hl: ['System.out.println(pq)'],
        p: 'Compare 8 with its children 5 and 3, swap with the **smaller** (3). 8 now has no children, done. O(log n).\n\nNote the array `[3, 5, 8, 9, 7]` is a valid heap but **not sorted**: iterating or printing a `PriorityQueue` does not give priority order. Only repeated `poll()` does.',
        v: { array: '[3, 5, 8, 9, 7]', 'printed order': 'not sorted' } },
    ],
    tl: ['Binary min-heap in an array; children at 2i+1, 2i+2.', '`offer`/`poll` O(log n); `peek` O(1); `remove(Object)` O(n).', 'Iteration/`toString` order is not sorted.', 'Max-heap: `new PriorityQueue<>(Comparator.reverseOrder())`.', 'Top-k smallest: max-heap of size k (or vice versa).'],
    cs: `// k largest elements: min-heap of size k
PriorityQueue<Integer> h = new PriorityQueue<>();
for (int x : nums) { h.offer(x); if (h.size() > k) h.poll(); }`,
    iq: [
      { q: 'How is PriorityQueue implemented and what are its complexities?', lvl: 'core', a: 'As a binary heap stored in an array (min-heap by natural order or comparator). `offer` and `poll` are O(log n) via sift-up/sift-down, `peek` is O(1), `remove(Object)` and `contains` are O(n). It is not thread-safe; use `PriorityBlockingQueue` for concurrency.' },
      { q: 'How do you find the k largest elements in a stream of numbers?', lvl: 'mid', a: 'Keep a min-heap of size k. For each number, offer it and, if size exceeds k, poll the smallest. At the end the heap holds the k largest. O(n log k) time, O(k) memory.' },
    ],
    quiz: [
      { q: 'What does `System.out.println(pq)` show for a PriorityQueue after offering 5, 1, 4?', o: ['Always `[1, 4, 5]`', 'Heap array order, e.g. `[1, 5, 4]`', 'Insertion order `[5, 1, 4]`', 'Only the head'], a: 1, x: '`toString` iterates the backing array, which is heap-ordered, not sorted.' },
    ],
  });
})();
