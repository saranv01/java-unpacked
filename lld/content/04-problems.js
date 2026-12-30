(function () {
  const N = JU.N;
  JU.mod({ id: 'problems', n: '04', title: 'Machine-Coding Problems', blurb: 'The classic LLD rounds solved end to end: requirements, entities, the core flow, the patterns that fit, and the concurrency follow-ups.' });

  /* ------------------------------------------------------------ parking lot */
  JU.lesson({
    id: 'parking-lot', mod: 'problems', title: 'Design a parking lot',
    sub: 'Floors, spot sizes, tickets, pluggable allocation and pricing, and two cars racing for the last spot.',
    tags: 'parking lot ticket spot floor gate fee strategy machine coding',
    alt: 'A multi-floor parking lot: an entry gate asks an allocator for a spot, issues a ticket, and the exit gate prices it with a fee policy.',
    nodes: {
      zone: [5, -9.6, 'ParkingLot', 'zone', 11.6, 10.4],
      f1: N(5, 0.4, 'Floor 1\nspots by size', 'obj', 3.6, 2), f2: N(9.4, 0.4, 'Floor 2\nspots by size', 'obj', 3.6, 2),
      sp: N(9.4, 3.4, 'Spot C-14\nCAR, free', 'ref', 3.2, 2),
      ent: N(0, 0, 'EntryGate', 'stack', 3, 2),
      car: N(-4, 0, 'KA-01-AB-1234\nCAR', 'acc', 3.4, 2),
      alc: N(5, 3.4, 'SpotAllocator\nnearest first', 'vio', 3.4, 2),
      tk: N(0, 7.6, 'Ticket\nspot, entry time', 'warn', 3.4, 2),
      ext: N(5, 7.6, 'ExitGate', 'stack', 3, 2),
      fee: N(10, 7.6, 'FeePolicy\nhourly by size', 'vio', 3.4, 2),
      brd: N(-4, 4, 'Display board\nfree per floor', 'ghost', 3.4, 2),
    },
    code: `
enum Size { BIKE, CAR, LARGE }                       // a LARGE spot also fits a CAR or BIKE
record Vehicle(String plate, Size size) {}

final class Spot {
    final String id; final Size size; private Vehicle parked;
    Spot(String id, Size size) { this.id = id; this.size = size; }
    boolean fits(Vehicle v) { return parked == null && size.ordinal() >= v.size().ordinal(); }
    void park(Vehicle v) { parked = v; }  void free() { parked = null; }
}
record Floor(int number, List<Spot> spots) {}
record Ticket(String id, Vehicle vehicle, Spot spot, Instant entry) {}

interface SpotAllocator { Optional<Spot> find(List<Floor> floors, Vehicle v); }       // strategy
interface FeePolicy     { Money price(Ticket t, Instant exit); }                       // strategy

final class ParkingLot {
    private final List<Floor> floors; private final SpotAllocator allocator; private final FeePolicy fees;
    private final Map<String, Ticket> active = new ConcurrentHashMap<>();
    private final List<Consumer<Floor>> boards = new CopyOnWriteArrayList<>();          // observers

    synchronized Ticket enter(Vehicle v) {                  // one allocation at a time: no double booking
        Spot s = allocator.find(floors, v).orElseThrow(() -> new LotFull(v.size()));
        s.park(v);
        Ticket t = new Ticket(UUID.randomUUID().toString(), v, s, Instant.now());
        active.put(t.id(), t);
        return t;
    }

    synchronized Money exit(String ticketId) {
        Ticket t = active.remove(ticketId);
        if (t == null) throw new IllegalArgumentException("unknown or used ticket");
        t.spot().free();
        return fees.price(t, Instant.now());
    }
}

// A simple policy: first hour free for bikes, then per started hour
FeePolicy hourly = (t, exit) -> {
    long hours = Math.max(1, (Duration.between(t.entry(), exit).toMinutes() + 59) / 60);
    return Money.rupees(hours * switch (t.vehicle().size()) { case BIKE -> 10; case CAR -> 40; case LARGE -> 100; });
};`,
    vt: 'Lot state',
    steps: [
      { t: 'Pin down requirements', k: 'tip', show: 'zone f1 f2 ent ext',
        p: 'Ask before designing. A typical agreed scope:\n\n- Several floors; spots for **bikes, cars and large vehicles**; a larger spot can take a smaller vehicle.\n- Entry gates issue a **ticket**; exit gates charge by **duration and size**.\n- Display boards show free spots per floor.\n- Several gates work **at the same time**.\n\nOut of scope: payments integration, reservations, EV charging (mention them as extensions).',
        v: { floors: '2', gates: 'entry + exit' } },
      { t: 'Entities from the nouns', k: 'code', show: 'zone f1 f2 sp ent ext tk', e: 'f2>sp|has many|ref', hot: 'sp tk', hl: ['enum Size', 'record Vehicle', 'final class Spot', 'record Floor', 'record Ticket'],
        p: '`ParkingLot` composes `Floor`s, a floor composes `Spot`s, a `Ticket` links a vehicle to a spot with an entry time. `Spot.fits` encodes the size rule in one place using the enum order. Records keep the value types short and immutable.',
        v: { 'Spot C-14': 'free' } },
      { t: 'Entry: allocate, park, ticket', k: 'code', show: 'zone f1 f2 sp ent car alc tk', e: 'car>ent|arrives|hot;ent>alc|find(CAR)|ref;alc>sp|nearest fit|ok;ent>tk|issues|ok', ks: { sp: 'acc' }, lb: { sp: 'Spot C-14\nCAR, taken' }, hot: 'alc', hl: ['synchronized Ticket enter..return t;'],
        p: 'The gate asks the **allocator** for a spot, parks the vehicle, creates a ticket and records it as active. If nothing fits, `LotFull` is thrown and the gate shows "full".',
        v: { 'Spot C-14': 'KA-01-AB-1234', active: '1 ticket' } },
      { t: 'Allocation is a strategy', k: 'concept', show: 'zone f1 f2 sp ent car alc tk', e: 'ent>alc|find(CAR)|ref;alc>f1|scan|dash;alc>f2|scan|dash;alc>sp|nearest fit|ok', ks: { sp: 'acc' }, hot: 'alc', hl: ['interface SpotAllocator'],
        p: '"Nearest to the gate", "fill lower floors first" and "smallest spot that fits" are all reasonable. Hide the choice behind `SpotAllocator` so it can change without touching the lot. For speed, keep a free-spot set per size per floor instead of scanning every spot.',
        v: { allocator: 'NearestFirst', 'lookup': 'O(1) with free sets' } },
      { t: 'Exit: price and free', k: 'code', show: 'zone f1 f2 sp ext tk fee', e: 'tk>ext|scanned|hot;ext>fee|price(ticket, now)|ref;ext>sp|free()|ok', ks: { sp: 'ref' }, lb: { sp: 'Spot C-14\nCAR, free' }, hot: 'fee', hl: ['synchronized Money exit..return fees.price', 'FeePolicy hourly'],
        p: 'Exit removes the active ticket (so it cannot be used twice), frees the spot and asks the **fee policy** for the amount. Weekend rates, monthly passes and first-hour-free become new `FeePolicy` implementations.',
        v: { duration: '2 h 10 m', charged: '3 hours × ₹40 = ₹120' } },
      { t: 'Two gates, one last spot', k: 'interview', show: 'zone f2 sp ent ext car', e: 'car>ent|gate A|hot;ent>sp|both pick C-14?|bad', ks: { sp: 'warn' }, lb: { sp: 'Spot C-14\nlast free' }, hl: ['synchronized Ticket enter'],
        p: 'If two gates run `find` and `park` at the same time, both can pick the same free spot. Make **find + park atomic**: here `enter` is `synchronized` on the lot. At larger scale, lock per floor or per size, or claim a spot with a compare-and-set (`AtomicReference<Vehicle>`) and retry on failure.',
        n: 'Say the race out loud before the interviewer does. It is the most common follow-up for this problem.', nt: 'interview',
        v: { risk: 'double allocation', fix: 'atomic find + park' } },
      { t: 'Boards observe the lot', k: 'concept', show: 'zone f1 f2 sp ent ext brd', e: 'f1>brd|freed / taken|dash ok;f2>brd|freed / taken|dash ok', ks: { brd: 'ok' }, hot: 'brd', hl: ['private final List<Consumer<Floor>> boards'],
        p: 'Display boards subscribe to spot changes (observer), so the lot does not depend on how boards render. Extensions follow the same shape: EV spots are a new `Size` or a capability flag, reservations are another allocator, payments go behind an adapter.',
        v: { patterns: 'strategy ×2, observer' } },
    ],
    tl: ['Clarify sizes, gates, pricing and concurrency first.', 'Lot ◆ Floor ◆ Spot; Ticket links vehicle, spot and entry time.', 'Allocation and pricing are strategies.', 'Make find + park atomic to avoid double allocation.', 'Display boards observe spot changes.'],
    cs: `interface SpotAllocator { Optional<Spot> find(List<Floor> floors, Vehicle v); }
interface FeePolicy     { Money price(Ticket t, Instant exit); }
synchronized Ticket enter(Vehicle v) { /* find + park atomically */ }`,
    iq: [
      { q: 'How do you prevent two vehicles being assigned the same spot?', lvl: 'mid', a: 'Make choosing and occupying a spot one atomic operation: synchronize the allocation (on the lot, or more finely on a floor or size bucket), or claim the spot with compare-and-set on its occupant field and retry with another spot if the CAS fails. Keep free spots in concurrent sets per size so the claim removes the spot from the pool atomically.' },
      { q: 'How would you support different pricing rules?', lvl: 'core', a: 'Define a `FeePolicy` interface with `price(ticket, exitTime)` and implement hourly, flat-rate, weekend or pass-based policies. Inject the policy into the lot or choose it per vehicle type with a small factory. New rules mean new classes, not edits (open/closed).' },
      { q: 'How would you find a free spot quickly in a lot with thousands of spots?', lvl: 'adv', a: 'Maintain, per floor and per size, a set or priority queue of free spots ordered by distance from the gates. Allocation polls the best candidate; freeing a spot offers it back. With concurrent sets (or a lock per bucket), lookup is O(1) or O(log n) instead of scanning every spot.' },
    ],
    quiz: [
      { q: 'Which part should change when management adds "first 30 minutes free"?', o: ['ParkingLot.exit', 'A new FeePolicy implementation', 'The Ticket record', 'SpotAllocator'], a: 1, x: 'Pricing is isolated behind FeePolicy; add an implementation.' },
      { q: 'Why does `exit` remove the ticket from `active` before freeing the spot?', o: ['To save memory', 'So the same ticket cannot be used to exit twice', 'Because maps are ordered', 'It does not matter'], a: 1, x: 'A null from `remove` means unknown or already used.' },
    ],
  });

  /* ------------------------------------------------------------ LRU cache */
  JU.lesson({
    id: 'lru-design', mod: 'problems', title: 'Design an LRU cache',
    sub: 'O(1) get and put from scratch: a hash map for lookup plus a doubly linked list for recency.',
    tags: 'lru cache least recently used hashmap doubly linked list eviction thread safe',
    alt: 'A hash map points into a doubly linked list of entries between sentinel head and tail; access moves a node to the front and overflow evicts the tail.',
    nodes: {
      map: N(4, -4, 'HashMap<K, Node>', 'vio', 4.2, 2),
      hd: N(-2, 0, 'head\nsentinel', 'ghost', 2.4, 1.8),
      a: N(1.6, 0, 'A = 1', 'obj', 2.6, 1.8), b: N(5.2, 0, 'B = 2', 'obj', 2.6, 1.8), c: N(8.8, 0, 'C = 3', 'obj', 2.6, 1.8),
      tl: N(12.4, 0, 'tail\nsentinel', 'ghost', 2.4, 1.8),
      d: N(-2, 4, 'D = 4\nnew', 'ok', 2.6, 1.8),
      ev: N(12.4, 4, 'evicted', 'bad', 2.6, 1.6),
      most: N(-1.6, -2, 'most recent', 'txt'), least: N(10.6, -2, 'least recent', 'txt'),
    },
    code: `
final class LruCache<K, V> {
    private final class Node { K key; V val; Node prev, next; Node(K k, V v) { key = k; val = v; } }

    private final int capacity;
    private final Map<K, Node> map = new HashMap<>();
    private final Node head = new Node(null, null), tail = new Node(null, null);   // sentinels

    LruCache(int capacity) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity");
        this.capacity = capacity; head.next = tail; tail.prev = head;
    }

    public synchronized V get(K key) {
        Node n = map.get(key);
        if (n == null) return null;
        moveToFront(n);
        return n.val;
    }

    public synchronized void put(K key, V val) {
        Node n = map.get(key);
        if (n != null) { n.val = val; moveToFront(n); return; }
        if (map.size() == capacity) { Node lru = tail.prev; unlink(lru); map.remove(lru.key); }
        n = new Node(key, val);
        map.put(key, n);
        addFirst(n);
    }

    private void moveToFront(Node n) { unlink(n); addFirst(n); }
    private void unlink(Node n)   { n.prev.next = n.next; n.next.prev = n.prev; }
    private void addFirst(Node n) { n.next = head.next; n.prev = head; head.next.prev = n; head.next = n; }
}`,
    vt: 'cache (capacity 3)',
    steps: [
      { t: 'The contract', k: 'tip', show: 'map a b c',
        p: 'Requirements to confirm: fixed **capacity**; `get(key)` and `put(key, value)` both **O(1)**; when full, `put` of a new key evicts the **least recently used** entry; both reads and writes count as use; safe for concurrent callers.\n\nThe Java track shows the 10-line `LinkedHashMap` version. Interviewers often ask you to build it from scratch.',
        v: { capacity: '3' } },
      { t: 'Why one structure is not enough', k: 'concept', show: 'map a b c', e: 'map>a|O(1) lookup|ref;map>b|ref;map>c|ref',
        p: 'A `HashMap` alone finds keys in O(1) but cannot tell which is least recent without scanning. A list alone keeps order but lookup is O(n). Combine them: the map points **into** a doubly linked list ordered by recency.',
        v: { lookup: 'map', order: 'list' } },
      { t: 'List with sentinels', k: 'code', show: 'map hd a b c tl most least', e: 'hd>a|next|straight;a>b|next|straight;b>c|next|straight;c>tl|next|straight;map>b|ref', hl: ['private final class Node', 'private final Node head = new Node', 'head.next = tail; tail.prev = head'],
        p: 'Each node has `prev` and `next`. Dummy **head** and **tail** sentinel nodes mean every real node always has neighbours, so `unlink` and `addFirst` need no null checks. Most recent sits right after head, least recent right before tail.',
        v: { order: 'A B C', size: '3' } },
      { t: 'get moves to the front', k: 'code', show: 'map hd a b c tl most least', e: 'hd>c|next|straight;c>a|next|straight;a>b|next|straight;b>tl|next|straight;map>c|get(C)|hot', mv: { c: JU.at(1.6, 0), a: JU.at(5.2, 0), b: JU.at(8.8, 0) }, hot: 'c', hl: ['public synchronized V get..return n.val;', 'private void moveToFront', 'private void unlink', 'private void addFirst'],
        p: '`get(C)` finds the node through the map, **unlinks** it (two pointer writes) and **adds it after head** (four writes). Constant time, no matter how big the cache is.',
        v: { order: 'C A B', 'least recent': 'B' } },
      { t: 'put when full evicts the tail', k: 'code', show: 'map hd a b c tl most least d ev', e: 'hd>c|next|straight;c>a|next|straight;a>b|next|straight;b>tl|next|straight;tl>b|tail.prev|bad', mv: { c: JU.at(1.6, 0), a: JU.at(5.2, 0), b: JU.at(8.8, 0) }, ks: { b: 'bad' }, rm: 'ev', hot: 'b d', hl: ['if (map.size() == capacity)'],
        p: '`put(D)` with the cache full: the LRU node is always `tail.prev`, here B. Unlink it **and remove its key from the map**. The node stores its key exactly so this removal is O(1).',
        v: { order: 'C A B', evicting: 'B' } },
      { t: 'Insert the new entry', k: 'code', show: 'map hd a c tl most least d', e: 'hd>d|next|straight;d>c|next|straight;c>a|next|straight;a>tl|next|straight;map>d|put(D)|ok', mv: { d: JU.at(1.6, 0), c: JU.at(5.2, 0), a: JU.at(8.8, 0) }, ks: { d: 'ok' }, lb: { d: 'D = 4' }, hot: 'd', hl: ['n = new Node(key, val);', 'map.put(key, n);', 'addFirst(n);'],
        p: 'Create the node, put it in the map, add it after head. Cache is D, C, A. Updating an **existing** key just changes the value and moves it to the front, with no eviction.',
        v: { order: 'D C A', size: '3' } },
      { t: 'Follow-ups', k: 'interview', show: 'map hd a c tl d', e: 'hd>d|next|straight;d>c|next|straight;c>a|next|straight;a>tl|next|straight', mv: { d: JU.at(1.6, 0), c: JU.at(5.2, 0), a: JU.at(8.8, 0) }, ks: { d: 'obj' },
        p: '- **Thread safety**: `synchronized` on both methods is correct and simple; `get` mutates the list, so a read-write lock does not help. For high concurrency, shard into N caches by key hash, or use Caffeine.\n- **Other policies**: put eviction behind an `EvictionPolicy` interface (LFU uses frequency buckets).\n- **TTL**: store an expiry time per node and treat expired entries as misses.',
        v: { get: 'O(1)', put: 'O(1)', space: 'O(capacity)' } },
    ],
    tl: ['HashMap for O(1) lookup + doubly linked list for recency order.', 'Sentinel head/tail remove null checks.', 'Access: unlink + add after head. Evict: `tail.prev`.', 'Store the key in the node so eviction can remove it from the map.', 'get mutates order, so synchronize both get and put (or shard).'],
    cs: `if (map.size() == capacity) { Node lru = tail.prev; unlink(lru); map.remove(lru.key); }
void unlink(Node n)   { n.prev.next = n.next; n.next.prev = n.prev; }
void addFirst(Node n) { n.next = head.next; n.prev = head; head.next.prev = n; head.next = n; }`,
    iq: [
      { q: 'Why a doubly linked list and not a singly linked one?', lvl: 'mid', a: 'To unlink an arbitrary node in O(1) you need its predecessor. With `prev` pointers, any node reached through the map can be removed and moved without walking the list. A singly linked list would make every move O(n).' },
      { q: 'Why can\'t you use a ReadWriteLock to let gets run in parallel?', lvl: 'adv', a: 'In an LRU cache `get` is a write: it moves the node to the front. Concurrent gets would corrupt the list. Options are a single lock, sharding the cache into independently locked segments, or approximate recency (sampling or buffered access records, as Caffeine does).' },
      { q: 'How would you design an LFU cache?', lvl: 'adv', a: 'Map key to node, and map frequency to a doubly linked list of nodes with that frequency, tracking the minimum frequency. On access, move the node from its frequency list to frequency+1. On eviction, remove the least recent node from the min-frequency list. All operations O(1).' },
    ],
    quiz: [
      { q: 'Capacity 2: put A, put B, get A, put C, get B. What does the last call return?', o: ['B\'s value', 'null', 'A\'s value', 'It throws'], a: 1, x: 'After get A, B is least recent and is evicted when C is inserted.' },
    ],
  });

  /* ------------------------------------------------------------ elevator */
  JU.lesson({
    id: 'elevator', mod: 'problems', title: 'Design an elevator system',
    sub: 'Hall calls, car calls, a dispatcher strategy and the LOOK algorithm each car runs.',
    tags: 'elevator lift dispatcher scheduling look scan scan algorithm state',
    alt: 'A dispatcher assigns hall calls to elevator cars; each car serves stops in its direction using sorted sets before reversing.',
    nodes: {
      hall: N(0, 0, 'Hall call\nfloor 7, UP', 'acc', 3, 2),
      dis: N(4.4, 0, 'Dispatcher\nstrategy', 'vio', 3.2, 2),
      e1: N(9.4, -2.2, 'Car 1\nfloor 2, UP', 'obj', 3.2, 1.8), e2: N(9.4, 0.6, 'Car 2\nfloor 9, DOWN', 'obj', 3.2, 1.8), e3: N(9.4, 3.4, 'Car 3\nfloor 0, IDLE', 'obj', 3.2, 1.8),
      up: N(4.4, 6.4, 'up stops\nTreeSet 4, 7, 11', 'ref', 3.6, 2), dn: N(9.4, 6.4, 'down stops\nTreeSet 3, 1', 'ref', 3.6, 2),
      car: N(0, 6.4, 'inside Car 1\npress 11', 'stack', 3.2, 2),
    },
    code: `
enum Direction { UP, DOWN, IDLE }
record HallCall(int floor, Direction dir) {}         // pressed on a floor
// a car call is just a floor number, pressed inside the car

final class Elevator {
    final int id; int floor; Direction dir = Direction.IDLE;
    private final TreeSet<Integer> upStops = new TreeSet<>(), downStops = new TreeSet<>();

    synchronized void addStop(int f) { (f >= floor ? upStops : downStops).add(f); if (dir == Direction.IDLE) dir = f >= floor ? Direction.UP : Direction.DOWN; }

    /** LOOK: keep going while there are stops ahead, then reverse. Returns the next floor to visit. */
    synchronized Integer nextStop() {
        if (dir == Direction.UP) {
            Integer f = upStops.ceiling(floor);
            if (f != null) return f;
            dir = downStops.isEmpty() ? Direction.IDLE : Direction.DOWN;
        }
        if (dir == Direction.DOWN) {
            Integer f = downStops.floor(floor);
            if (f != null) return f;
            dir = upStops.isEmpty() ? Direction.IDLE : Direction.UP;
            return dir == Direction.UP ? upStops.first() : null;
        }
        return null;
    }
    synchronized void arrived(int f) { floor = f; upStops.remove(f); downStops.remove(f); }
}

interface Dispatcher { Elevator pick(List<Elevator> cars, HallCall call); }

// Prefer a car already heading toward the call in the same direction, else the nearest idle car
final class NearestSuitable implements Dispatcher {
    public Elevator pick(List<Elevator> cars, HallCall c) {
        return cars.stream().min(Comparator.comparingInt(e -> cost(e, c))).orElseThrow();
    }
    private int cost(Elevator e, HallCall c) {
        int dist = Math.abs(e.floor - c.floor());
        boolean onTheWay = e.dir == c.dir() && (c.dir() == Direction.UP ? e.floor <= c.floor() : e.floor >= c.floor());
        return e.dir == Direction.IDLE ? dist : onTheWay ? dist : dist + 100;   // penalise cars moving away
    }
}`,
    vt: 'System',
    steps: [
      { t: 'Scope the building', k: 'tip', show: 'e1 e2 e3',
        p: 'Agree on: N floors and M cars; **hall calls** (a floor plus UP or DOWN, pressed outside) and **car calls** (a destination, pressed inside); a capacity limit; doors; and what to optimise (average wait time is typical). Leave fire mode and maintenance as extensions.',
        v: { floors: '0–15', cars: '3' } },
      { t: 'Two kinds of request', k: 'code', show: 'hall car e1 e2 e3', hl: ['enum Direction', 'record HallCall'],
        p: 'A hall call needs a **dispatcher** to choose which car answers. A car call is already bound to its car and just becomes another stop. Keeping these separate is the key modelling decision in this problem.',
        v: { 'hall call': 'floor 7, UP', 'car call': 'Car 1 → 11' } },
      { t: 'The dispatcher is a strategy', k: 'code', show: 'hall dis e1 e2 e3', e: 'hall>dis|assign|hot;dis>e1|cost 5|ok;dis>e2|cost 102|bad;dis>e3|cost 7|dash', ks: { e1: 'ok' }, hot: 'dis', hl: ['interface Dispatcher', 'final class NearestSuitable..return e.dir == Direction.IDLE'],
        p: 'Score each car: distance, plus a large penalty if it is moving away. Car 1 at floor 2 going up is "on the way" to floor 7 UP, so it wins. Other strategies (zoning by floor range, load balancing, energy saving) plug in behind the same interface.',
        v: { winner: 'Car 1', reason: 'on the way, distance 5' } },
      { t: 'Each car keeps two sorted sets', k: 'code', show: 'e1 up dn car', e: 'e1>up|stops above|ref;e1>dn|stops below|ref;car>up|addStop(11)|hot', hot: 'up', lb: { up: 'up stops\nTreeSet 4, 7, 11' }, hl: ['private final TreeSet<Integer> upStops', 'synchronized void addStop'],
        p: 'Stops above the car go into `upStops`, stops below into `downStops`. `TreeSet` keeps them ordered, so the next stop in either direction is one `ceiling` or `floor` call: O(log n).',
        v: { 'Car 1 up': '4, 7, 11', 'Car 1 down': '3, 1' } },
      { t: 'LOOK: sweep, then reverse', k: 'deep', show: 'e1 up dn', e: 'e1>up|ceiling(floor)|hot;up>dn|empty: reverse|dash', hot: 'e1', hl: ['synchronized Integer nextStop..return null;'],
        p: 'Like a lift in real life, the car serves every stop **in its current direction** (4, 7, 11), then reverses for 3 and 1, then goes idle. This is the **LOOK** algorithm (SCAN without travelling to the end floor). It avoids the starvation of "nearest stop first", where a far floor might never be served.',
        v: { route: '2 → 4 → 7 → 11 → 3 → 1', then: 'IDLE' } },
      { t: 'State and threads', k: 'interview', show: 'hall dis e1 e2 e3 up dn', e: 'hall>dis|queue;dis>e1|addStop|ok', ks: { e1: 'obj' },
        p: '- Each car is a small **state machine**: IDLE, MOVING_UP, MOVING_DOWN, DOORS_OPEN, plus MAINTENANCE.\n- Run one control loop thread per car that calls `nextStop()`, moves, then `arrived()`. Button presses arrive on other threads, so stop sets are guarded by the car\'s lock.\n- Hall calls go through a queue to the dispatcher, so assignment is serialised and easy to reason about.',
        v: { threads: '1 per car + dispatcher', guards: 'per-car lock' } },
    ],
    tl: ['Separate hall calls (need dispatch) from car calls (already assigned).', 'Dispatcher is a strategy: score cars by distance and direction.', 'Each car keeps up and down stops in sorted sets.', 'LOOK: serve stops in the current direction, then reverse; avoids starvation.', 'One control loop per car; button presses guarded by the car\'s lock.'],
    iq: [
      { q: 'Why not always go to the nearest requested floor?', lvl: 'mid', a: 'Shortest-seek-first can starve distant floors: a stream of requests near the car keeps it busy while someone at the far end waits forever. Sweeping in one direction (SCAN/LOOK) bounds the wait to roughly one round trip.' },
      { q: 'How would you add VIP or fire-service mode?', lvl: 'adv', a: 'Model it as a car state that ignores hall calls and only accepts car calls (or a single priority destination), and as a dispatcher filter that excludes cars in that state. The state pattern keeps the rules local to that mode instead of spreading flags across the system.' },
    ],
    quiz: [
      { q: 'Car at floor 5 moving UP with stops {2, 8, 12}. In LOOK order, which comes first?', o: ['2', '8', '12', 'It reverses first'], a: 1, x: 'It keeps going up: 8, then 12, then reverses to 2.' },
    ],
  });
})();
