(function () {
  const N = JU.N;

  /* ------------------------------------------------------------ BookMyShow */
  JU.lesson({
    id: 'bookmyshow', mod: 'problems', title: 'Design BookMyShow',
    sub: 'Movies, shows and seats, and the real question: how two people never get the same seat.',
    tags: 'bookmyshow movie ticket booking seat lock hold timeout concurrency',
    alt: 'Two users try to hold the same seats for a show; one atomic hold succeeds, the other fails, and an unpaid hold expires back to available.',
    nodes: {
      mv: N(0, -3.6, 'Movie', 'obj', 2.6, 1.6), th: N(3.6, -3.6, 'Theatre\n→ Screens', 'obj', 3, 1.6), show: N(7.6, -3.6, 'Show\nscreen + time', 'stack', 3.2, 1.6),
      s1: N(2, 0.4, 'F7\nAVAILABLE', 'obj', 2.4, 1.8), s2: N(5, 0.4, 'F8\nAVAILABLE', 'obj', 2.4, 1.8), s3: N(8, 0.4, 'F9\nAVAILABLE', 'obj', 2.4, 1.8),
      u1: N(-2.6, 4.6, 'Asha\nwants F7 F8', 'acc', 3, 2), u2: N(11, 4.6, 'Ravi\nwants F8 F9', 'acc', 3, 2),
      svc: N(4.4, 4.6, 'SeatHoldService\nall-or-nothing', 'vio', 3.6, 2),
      pay: N(4.4, 8.6, 'Payment\n5-minute window', 'warn', 3.4, 2),
      bk: N(9.4, 8.6, 'Booking\nCONFIRMED', 'ok', 3.2, 2),
    },
    code: `
enum SeatStatus { AVAILABLE, HELD, BOOKED }

final class ShowSeat {                      // one seat in one show (not the physical seat)
    final String seatId; SeatStatus status = SeatStatus.AVAILABLE; String heldBy; Instant holdExpiry;
}

final class Show {
    final String id; final Map<String, ShowSeat> seats;

    /** Hold every requested seat or none. One lock per show keeps different shows independent. */
    synchronized Optional<Hold> hold(String userId, List<String> seatIds, Clock clock) {
        Instant now = clock.instant();
        for (String s : seatIds) {
            ShowSeat seat = seats.get(s);
            boolean expired = seat.status == SeatStatus.HELD && seat.holdExpiry.isBefore(now);
            if (seat.status != SeatStatus.AVAILABLE && !expired) return Optional.empty();   // someone else has it
        }
        Instant until = now.plus(Duration.ofMinutes(5));
        for (String s : seatIds) { ShowSeat seat = seats.get(s); seat.status = SeatStatus.HELD; seat.heldBy = userId; seat.holdExpiry = until; }
        return Optional.of(new Hold(id, userId, List.copyOf(seatIds), until));
    }

    synchronized Booking confirm(Hold h, PaymentId paid, Clock clock) {
        for (String s : h.seatIds()) {
            ShowSeat seat = seats.get(s);
            if (seat.status != SeatStatus.HELD || !h.userId().equals(seat.heldBy) || seat.holdExpiry.isBefore(clock.instant()))
                throw new HoldExpired(s);                    // refund the payment
        }
        h.seatIds().forEach(s -> seats.get(s).status = SeatStatus.BOOKED);
        return new Booking(UUID.randomUUID().toString(), h, paid);
    }
}

// In a database: UPDATE show_seat SET status='HELD', held_by=?, hold_expiry=?
//   WHERE show_id=? AND seat_id IN (...) AND (status='AVAILABLE' OR (status='HELD' AND hold_expiry < now()))
// and commit only if the updated row count equals the number of seats requested.`,
    vt: 'Show 21:30, row F',
    steps: [
      { t: 'The model', k: 'code', show: 'mv th show s1 s2 s3', e: 'th>show|runs|ref;mv>show|plays in|dash;show>s2|seats|ref', hl: ['enum SeatStatus', 'final class ShowSeat', 'final class Show {'],
        p: 'A `Theatre` has `Screen`s with physical seats. A `Show` is one movie on one screen at one time. Seat **status belongs to the show**, so model a `ShowSeat` per seat per show: F8 can be booked at 18:00 and free at 21:30.',
        n: 'Missing the Show / ShowSeat distinction is the most common mistake in this problem.', nt: 'pitfall',
        v: { F7: 'AVAILABLE', F8: 'AVAILABLE', F9: 'AVAILABLE' } },
      { t: 'Booking is a two-phase flow', k: 'concept', show: 'show s1 s2 s3 svc pay bk', e: 'svc>s2|1. hold|ref;svc>pay|2. pay|ref;pay>bk|3. confirm|ok',
        p: 'Payment takes time, so you cannot keep a lock open while the user types card details. Split it: **hold** the seats for a few minutes, **pay**, then **confirm**. If payment never comes, the hold **expires** and the seats return to the pool.',
        v: { phases: 'hold → pay → confirm' } },
      { t: 'Two users, one seat', k: 'pitfall', show: 'show s1 s2 s3 u1 u2 svc', e: 'u1>svc|F7, F8|hot;u2>svc|F8, F9|hot;svc>s2|both want F8|bad', ks: { s2: 'warn' }, hot: 's2',
        p: 'Asha wants F7 and F8, Ravi wants F8 and F9, at the same instant. A check-then-set without coordination ("is F8 free? yes. mark it held") lets **both** succeed and the seat is sold twice.',
        v: { F8: 'contested' } },
      { t: 'Atomic, all-or-nothing hold', k: 'code', show: 'show s1 s2 s3 u1 u2 svc', e: 'u1>svc|F7, F8|hot;svc>s1|HELD|ok;svc>s2|HELD|ok;u2>svc|F8 taken: retry|bad', ks: { s1: 'acc', s2: 'acc', s3: 'obj' }, lb: { s1: 'F7\nHELD Asha', s2: 'F8\nHELD Asha' }, hot: 'u1', hl: ['synchronized Optional<Hold> hold..return Optional.of'],
        p: '`hold` checks **every** seat first, then marks them all, inside one lock per show. Whoever enters first wins all their seats; the other gets an empty result and picks again. Never a partial hold.\n\nLocking per show (not globally) keeps different shows fully parallel.',
        v: { F7: 'HELD (Asha)', F8: 'HELD (Asha)', F9: 'AVAILABLE', Ravi: 'retry' } },
      { t: 'Pay, then confirm with a re-check', k: 'code', show: 'show s1 s2 s3 u1 svc pay bk', e: 'u1>pay|pays ₹640|hot;pay>bk|confirm|ok', ks: { s1: 'ok', s2: 'ok' }, lb: { s1: 'F7\nBOOKED', s2: 'F8\nBOOKED' }, hot: 'bk', hl: ['synchronized Booking confirm..return new Booking'],
        p: '`confirm` re-checks that the hold is still this user\'s and has not expired, then flips the seats to `BOOKED`. If the hold lapsed during a slow payment, refund rather than double-sell.',
        v: { F7: 'BOOKED', F8: 'BOOKED', booking: 'CONFIRMED' } },
      { t: 'Expiry without a timer per seat', k: 'deep', show: 'show s1 s2 s3 svc', ks: { s1: 'obj', s2: 'obj', s3: 'obj' }, lb: { s1: 'F7\nAVAILABLE', s2: 'F8\nAVAILABLE' }, hl: ['boolean expired = seat.status'],
        p: 'Holds store an **expiry time**. Any later `hold` treats an expired hold as free (lazy expiry), and a background job can sweep stale holds for the seat map display. No thread per seat.',
        v: { rule: 'HELD and expired = available' } },
      { t: 'Scaling past one JVM', k: 'interview', show: 'mv th show s1 s2 s3 svc pay bk',
        p: 'With several app servers a Java lock is not enough. Make the hold a single **conditional database update** (see the SQL in the code) and accept it only if every row was updated, or use row locks (`SELECT ... FOR UPDATE`), or a per-show lock in Redis with a TTL.\n\nOther follow-ups: payment idempotency keys, seat-category pricing (strategy), and notifying users when seats free up (observer).',
        v: { 'single JVM': 'lock per show', 'many servers': 'conditional UPDATE / row lock' } },
    ],
    tl: ['Seat status belongs to a Show: model ShowSeat per show.', 'Hold → pay → confirm; never hold a lock during payment.', 'Hold all requested seats atomically or none.', 'Store hold expiry; treat expired holds as free.', 'Across servers: conditional UPDATE or row locks in the database.'],
    cs: `UPDATE show_seat SET status='HELD', held_by=?, hold_expiry=?
WHERE show_id=? AND seat_id IN (...)
  AND (status='AVAILABLE' OR (status='HELD' AND hold_expiry < now()))
-- success only if rows updated == seats requested`,
    iq: [
      { q: 'How do you prevent double booking of a seat?', lvl: 'mid', a: 'Use a hold step that atomically moves all requested seats from available (or expired hold) to held for one user, all-or-nothing. In one JVM, synchronize per show; across servers, use a single conditional UPDATE with a row-count check, row-level locks, or optimistic versioning. Confirm after payment only if the hold is still valid.' },
      { q: 'Why not lock the seat until payment completes?', lvl: 'mid', a: 'Payment can take minutes or never finish. Holding a database or JVM lock that long blocks everyone else on that show and risks locks never released. A short-lived logical hold with an expiry time gives the same guarantee without blocking.' },
      { q: 'What are the core entities?', lvl: 'core', a: 'City, Theatre, Screen, physical Seat, Movie, Show (movie + screen + start time), ShowSeat (status per show: available, held, booked), Hold, Booking, Payment and User. Pricing can be a strategy per seat category or show time.' },
    ],
    quiz: [
      { q: 'Asha holds F8 until 21:05. At 21:07 Ravi asks for F8 and no one has paid. What should happen?', o: ['Ravi is refused', 'Ravi gets the hold: the old one expired', 'Both hold F8', 'The show is cancelled'], a: 1, x: 'An expired hold counts as available.' },
    ],
  });

  /* ------------------------------------------------------------ rate limiter */
  JU.lesson({
    id: 'rate-limiter', mod: 'problems', title: 'Design a rate limiter',
    sub: 'Token bucket per client, lazy refill, thread-safe, and the other algorithms you should be able to compare.',
    tags: 'rate limiter token bucket fixed window sliding window throttling api',
    alt: 'Requests arrive at a limiter that looks up a token bucket per user; tokens refill over time and requests are rejected when the bucket is empty.',
    nodes: {
      rq: N(0, 0, 'request\nuser 42', 'acc', 2.8, 2),
      lim: N(4.2, 0, 'RateLimiter\ntryAcquire(key)', 'vio', 3.6, 2),
      mp: N(4.2, 4, 'ConcurrentHashMap\nkey → bucket', 'ref', 3.8, 2),
      bk: N(9.4, 4, 'Bucket 42\n5 / 5 tokens', 'ok', 3.2, 2),
      ok: N(9.4, 0, '200 OK', 'ok', 2.6, 1.6), no: N(13, 0, '429 Too Many', 'bad', 3, 1.6),
      fw: N(0, 8, 'Fixed window', 'ghost', 3, 1.6), sw: N(4.2, 8, 'Sliding log', 'ghost', 3, 1.6), sc: N(8.4, 8, 'Sliding counter', 'ghost', 3.2, 1.6),
    },
    code: `
interface RateLimiter { boolean tryAcquire(String key); }

final class TokenBucket {
    private final long capacity; private final double refillPerNano;
    private double tokens; private long lastRefill;

    TokenBucket(long capacity, Duration per, long nowNanos) {
        this.capacity = capacity; this.tokens = capacity; this.lastRefill = nowNanos;
        this.refillPerNano = (double) capacity / per.toNanos();
    }

    synchronized boolean tryConsume(long nowNanos) {
        tokens = Math.min(capacity, tokens + (nowNanos - lastRefill) * refillPerNano);   // lazy refill
        lastRefill = nowNanos;
        if (tokens < 1) return false;
        tokens -= 1;
        return true;
    }
}

final class TokenBucketLimiter implements RateLimiter {
    private final Map<String, TokenBucket> buckets = new ConcurrentHashMap<>();
    private final long capacity; private final Duration per; private final LongSupplier clock;

    TokenBucketLimiter(long capacity, Duration per, LongSupplier clock) { this.capacity = capacity; this.per = per; this.clock = clock; }

    public boolean tryAcquire(String key) {
        long now = clock.getAsLong();
        return buckets.computeIfAbsent(key, k -> new TokenBucket(capacity, per, now)).tryConsume(now);
    }
}

RateLimiter limiter = new TokenBucketLimiter(5, Duration.ofSeconds(1), System::nanoTime);  // 5 req/s, bursts of 5
if (!limiter.tryAcquire("user:42")) return Response.status(429).build();`,
    vt: 'user:42 (5 per second)',
    steps: [
      { t: 'Requirements', k: 'tip', show: 'rq lim',
        p: 'Clarify: limit **per what** (user, API key, IP, endpoint); the rule (5 requests per second); whether **bursts** are allowed; what happens when limited (HTTP 429, queue, or drop); single process or distributed; and memory for millions of keys.',
        v: { rule: '5 / second', burst: 'up to 5' } },
      { t: 'An interface first', k: 'code', show: 'rq lim mp', e: 'rq>lim|tryAcquire("user:42")|hot;lim>mp|lookup|ref', hl: ['interface RateLimiter', 'buckets.computeIfAbsent'],
        p: 'Callers see one method: `tryAcquire(key)`. Behind it, a `ConcurrentHashMap` holds one bucket per key. `computeIfAbsent` creates a bucket atomically on a key\'s first request, so two threads never create two buckets for the same user.',
        v: {} },
      { t: 'Token bucket', k: 'concept', show: 'rq lim mp bk ok', e: 'rq>lim|request|hot;lim>mp;mp>bk|tryConsume|ref;bk>ok|token taken|ok', lb: { bk: 'Bucket 42\n4 / 5 tokens' }, hot: 'bk', hl: ['final class TokenBucket', 'tokens -= 1;'],
        p: 'Each bucket holds up to `capacity` tokens and refills at a steady rate. A request takes one token or is refused. A full bucket allows a **burst** of 5; the long-run rate stays 5 per second.',
        v: { tokens: '4', result: '200' } },
      { t: 'Lazy refill, no timer thread', k: 'deep', show: 'rq lim mp bk ok', e: 'mp>bk|tryConsume(now)|ref', lb: { bk: 'Bucket 42\n+0.5 since last' }, hot: 'bk', hl: ['tokens = Math.min(capacity'],
        p: 'Instead of a scheduler adding tokens to millions of buckets, compute the refill **when a request arrives**: elapsed time × rate, capped at capacity. Idle buckets cost nothing. Injecting the clock (`LongSupplier`) makes it deterministic in tests.',
        v: { elapsed: '100 ms', added: '0.5 token' } },
      { t: 'Empty bucket: 429', k: 'code', show: 'rq lim mp bk no', e: 'rq>lim|6th request in 1 s|hot;lim>mp;mp>bk|tryConsume|ref;bk>no|0 tokens|bad', ks: { bk: 'bad' }, lb: { bk: 'Bucket 42\n0 / 5 tokens' }, hot: 'no', hl: ['if (tokens < 1) return false;', 'Response.status(429)'],
        p: 'The sixth request inside one second finds less than one token and is refused. `tryConsume` is `synchronized` on the bucket: refill-check-take must be atomic, but only **per key**, so different users never contend.',
        n: 'Return a `Retry-After` header so well-behaved clients back off.', nt: 'tip',
        v: { tokens: '0', result: '429' } },
      { t: 'Know the alternatives', k: 'interview', show: 'lim fw sw sc', rm: 'rq mp bk ok no', e: 'lim>fw|strategy;lim>sw|strategy;lim>sc|strategy', ks: { fw: 'obj', sw: 'obj', sc: 'obj' },
        p: '- **Fixed window**: count per calendar second. Simple, but allows 2× bursts at window edges.\n- **Sliding window log**: store each timestamp. Exact, but memory grows with traffic.\n- **Sliding window counter**: weight the previous window\'s count. Close to exact with two counters.\n- **Token / leaky bucket**: smooth rate with controlled bursts.\n\nBecause `RateLimiter` is an interface, each is a strategy. For many servers, keep the counters in Redis with an atomic script.',
        v: { default: 'token bucket', distributed: 'Redis + Lua' } },
    ],
    tl: ['Clarify the key, the rule, bursts and single vs distributed.', 'One bucket per key in a ConcurrentHashMap (`computeIfAbsent`).', 'Token bucket: capacity = burst, refill rate = average.', 'Refill lazily from elapsed time; inject the clock.', 'Lock per bucket, not globally. Algorithms are strategies.'],
    iq: [
      { q: 'Compare fixed window and token bucket rate limiting.', lvl: 'mid', a: 'Fixed window counts requests per interval and resets at the boundary, so a client can send the full limit at the end of one window and again at the start of the next, doubling the burst. Token bucket refills continuously and caps bursts at the bucket size, giving a smoother rate with a controlled burst.' },
      { q: 'How do you make a rate limiter thread-safe without a global lock?', lvl: 'adv', a: 'Use a ConcurrentHashMap from key to bucket and create buckets with computeIfAbsent. Synchronise only inside each bucket (or use a CAS loop on a packed state), so contention is limited to requests for the same key. Evict idle buckets with a time-based cache to bound memory.' },
    ],
    quiz: [
      { q: 'Bucket capacity 10, refill 1 token/second, bucket empty. How many requests can succeed 4 seconds later, instantly?', o: ['1', '4', '10', '0'], a: 1, x: 'Four seconds of refill adds 4 tokens.' },
    ],
  });

  /* ------------------------------------------------------------ vending machine */
  JU.lesson({
    id: 'vending-machine', mod: 'problems', title: 'Design a vending machine',
    sub: 'A state machine with inventory, coins and change, built with the state pattern.',
    tags: 'vending machine state pattern inventory coins change',
    alt: 'A vending machine moves between idle, has-money, dispensing and sold-out states as coins are inserted and a product is chosen.',
    nodes: {
      idle: N(0, 0, 'Idle', 'obj', 2.8, 1.8), has: N(4.2, 0, 'HasMoney\n₹ balance', 'obj', 3, 1.8), dsp: N(8.6, 0, 'Dispensing', 'obj', 3, 1.8),
      out: N(4.2, 4, 'SoldOut', 'obj', 2.8, 1.8),
      vm: N(0, 4.6, 'VendingMachine\ncontext', 'stack', 3.4, 2),
      inv: N(8.6, 4.6, 'Inventory\nslot → item, qty', 'ref', 3.4, 2),
      chg: N(8.6, 8.2, 'change: ₹10 + ₹5', 'ok', 3.4, 1.6),
    },
    code: `
interface State {
    default State insert(VendingMachine m, int rupees) { throw new IllegalStateException("cannot insert now"); }
    default State select(VendingMachine m, String slot) { throw new IllegalStateException("insert money first"); }
    default State cancel(VendingMachine m) { return this; }
}

final class Idle implements State {
    public State insert(VendingMachine m, int r) { m.addBalance(r); return new HasMoney(); }
}

final class HasMoney implements State {
    public State insert(VendingMachine m, int r) { m.addBalance(r); return this; }
    public State select(VendingMachine m, String slot) {
        Item item = m.inventory().peek(slot);
        if (item == null) throw new IllegalArgumentException("empty slot");
        if (m.balance() < item.price()) throw new IllegalStateException("insert ₹" + (item.price() - m.balance()) + " more");
        m.inventory().take(slot);
        m.dispense(item);
        m.returnChange(m.balance() - item.price());          // greedy over coin stock
        return m.inventory().isEmpty() ? new SoldOut() : new Idle();
    }
    public State cancel(VendingMachine m) { m.returnChange(m.balance()); return new Idle(); }
}

final class SoldOut implements State {}

final class VendingMachine {
    private State state = new Idle(); private int balance; private final Inventory inventory;
    synchronized void insert(int rupees)  { state = state.insert(this, rupees); }
    synchronized void select(String slot) { state = state.select(this, slot); }
    synchronized void cancel()            { state = state.cancel(this); }
    // addBalance, balance, dispense, returnChange (resets balance), inventory ...
}`,
    vt: 'machine',
    steps: [
      { t: 'States and events first', k: 'concept', show: 'idle has dsp out', e: 'idle>has|insert|ref;has>dsp|select|ref;dsp>idle|done|ok;dsp>out|last item|bad;has>idle|cancel: refund|dash',
        p: 'Before any class, draw the machine: states Idle, HasMoney, Dispensing, SoldOut; events insert, select, cancel. This diagram is your answer to "what can happen when?" and it drives the code directly.',
        v: { state: 'Idle', balance: '₹0' } },
      { t: 'Each state handles events', k: 'code', show: 'idle has dsp out vm', e: 'vm>idle|state|hot', ks: { idle: 'acc' }, hl: ['interface State', 'default State insert', 'final class Idle'],
        p: 'The `State` interface has one method per event. Default methods reject the event, so each state only overrides what it allows. `Idle` accepts money and moves to `HasMoney`. The machine just delegates: `state = state.insert(this, r)`.',
        v: { state: 'Idle', balance: '₹0' } },
      { t: 'Insert money', k: 'code', show: 'idle has dsp out vm', e: 'idle>has|insert ₹20|hot;vm>has|state|hot', ks: { idle: 'obj', has: 'acc' }, lb: { has: 'HasMoney\n₹20' }, hl: ['final class HasMoney', 'public State insert(VendingMachine m, int r) { m.addBalance(r); return this; }'],
        p: 'After ₹20 the machine is in `HasMoney`. More coins keep it there and add to the balance. `select` is now allowed; in `Idle` it throws "insert money first".',
        v: { state: 'HasMoney', balance: '₹20' } },
      { t: 'Select: check, dispense, change', k: 'code', show: 'idle has dsp out vm inv chg', e: 'has>inv|take("B2") ₹5|ref;has>dsp|select|hot;dsp>chg|return ₹15|ok', ks: { has: 'obj', dsp: 'acc' }, hot: 'dsp', hl: ['public State select(VendingMachine m, String slot)..return m.inventory().isEmpty()'],
        p: 'Selecting slot B2 (₹5): check the slot is stocked and the balance covers the price, take one item, dispense it, return ₹15 change, then go to `Idle` or `SoldOut`. Every rule lives in the state that owns it.',
        v: { state: 'Idle', dispensed: 'B2', change: '₹15' } },
      { t: 'Follow-ups', k: 'interview', show: 'idle has dsp out vm inv chg', e: 'dsp>idle|done|ok;dsp>out|last item|bad', ks: { dsp: 'obj', idle: 'acc' },
        p: '- **Exact change**: compute change greedily from the coin stock before dispensing; if it cannot be made, refuse the sale (or allow only exact money).\n- **Concurrency**: one physical user at a time, but `synchronized` methods still protect against a remote admin refill racing a sale.\n- **Extensions**: card payments behind a `Payment` interface (strategy), low-stock alerts (observer), admin mode as another state.',
        v: { patterns: 'state, strategy, observer' } },
    ],
    tl: ['Draw states and events before writing classes.', 'State interface: one method per event; defaults reject.', 'Context delegates and stores the returned next state.', 'Check stock and balance, dispense, return change, move on.', 'Make change from the coin stock; refuse if impossible.'],
    iq: [
      { q: 'Why use the state pattern for a vending machine instead of an enum and switch?', lvl: 'mid', a: 'Each state\'s rules sit in one class, invalid actions are rejected by default, and adding a state (maintenance, card-only) does not touch the others. A switch on an enum works for tiny machines but spreads every state\'s logic across every event method. An enum with constant-specific methods is a middle ground.' },
    ],
    quiz: [
      { q: 'In the design above, what happens on `select("B2")` while Idle?', o: ['Dispenses for free', 'IllegalStateException: insert money first', 'Moves to HasMoney', 'Returns change'], a: 1, x: 'Idle does not override select, so the default rejects it.' },
    ],
  });
})();
