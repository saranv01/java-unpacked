(function () {
  const N = JU.N;
  JU.mod({ id: 'solid', n: '02', title: 'SOLID Principles', blurb: 'Five rules for classes that are easy to change: one reason to change, open for extension, honest subtypes, small interfaces and depending on abstractions.' });

  /* ------------------------------------------------------------ SRP */
  JU.lesson({
    id: 'srp', mod: 'solid', title: 'Single responsibility',
    sub: 'A class should have one reason to change: one actor whose requests change it.',
    tags: 'solid srp single responsibility cohesion god class',
    alt: 'An invoice service doing pricing, storage and email is split into three focused classes behind a small coordinator.',
    nodes: {
      god: N(0, 0, 'InvoiceService\nprice + save + email', 'bad', 4.2, 2.4),
      fin: N(6, -1.6, 'Finance team\ntax rules', 'ghost', 3.2, 1.6), dba: N(6, 1.4, 'DB team\nschema', 'ghost', 3.2, 1.6), mkt: N(6, 4.4, 'Marketing\nemail copy', 'ghost', 3.2, 1.6),
      calc: N(0, 8, 'InvoiceCalculator', 'ok', 3.4, 2), repo: N(4.4, 8, 'InvoiceRepository', 'ok', 3.4, 2), mail: N(8.8, 8, 'InvoiceMailer', 'ok', 3.2, 2),
      coord: N(4.4, 4.6, 'Billing\ncoordinates', 'stack', 3.2, 2),
    },
    code: `
// Before: three reasons to change in one class
class InvoiceService {
    Invoice create(Order o) {
        BigDecimal tax = o.total().multiply(new BigDecimal("0.18"));      // finance rules
        Invoice inv = new Invoice(o.id(), o.total().add(tax));
        jdbc.update("INSERT INTO invoice VALUES (?, ?)", inv.id(), inv.amount()); // storage
        smtp.send(o.email(), "Thanks! Your invoice: " + inv.amount());     // messaging
        return inv;
    }
}

// After: one job each, plus a thin coordinator
final class InvoiceCalculator { Invoice price(Order o) { /* GST rules only */ } }
interface InvoiceRepository   { void save(Invoice inv); }
final class InvoiceMailer      { void sendReceipt(String email, Invoice inv) { /* template only */ } }

final class Billing {
    private final InvoiceCalculator calc; private final InvoiceRepository repo; private final InvoiceMailer mailer;
    Billing(InvoiceCalculator c, InvoiceRepository r, InvoiceMailer m) { calc = c; repo = r; mailer = m; }

    Invoice bill(Order o) {
        Invoice inv = calc.price(o);
        repo.save(inv);
        mailer.sendReceipt(o.email(), inv);
        return inv;
    }
}`,
    vt: 'Reasons to change',
    steps: [
      { t: 'One class, three masters', k: 'pitfall', show: 'god', hot: 'god', hl: ['class InvoiceService', 'multiply(new BigDecimal("0.18"))', 'jdbc.update', 'smtp.send'],
        p: '`InvoiceService.create` computes tax, writes SQL and sends email. It compiles and works. The problem shows up when things change.',
        v: { reasons: '?' } },
      { t: 'Count the actors', k: 'concept', show: 'god fin dba mkt', e: 'fin>god|GST changed|bad;dba>god|new column|bad;mkt>god|new wording|bad', hot: 'god',
        p: 'SRP is about **people**, not methods: "a class should have one reason to change", where a reason is one actor or team. Finance, the database owners and marketing all edit this class. Their changes collide, and a tax fix can break emails.',
        v: { reasons: '3 actors' } },
      { t: 'Split by responsibility', k: 'code', show: 'calc repo mail', rm: 'god fin dba mkt', hl: ['final class InvoiceCalculator', 'interface InvoiceRepository', 'final class InvoiceMailer'],
        p: 'Move each job to a class that owns it: pricing, persistence, messaging. Each is small, has one reason to change and can be tested alone. The repository becomes an interface so storage can be swapped.',
        v: { reasons: '1 per class' } },
      { t: 'A thin coordinator', k: 'code', show: 'calc repo mail coord', e: 'coord>calc|price|ref;coord>repo|save|ref;coord>mail|sendReceipt|ref', hot: 'coord', hl: ['final class Billing', 'Invoice bill(Order o)..return inv;'],
        p: '`Billing` only sequences the steps. It has no tax logic, no SQL and no email copy. Reading `bill` now tells you the business flow in four lines.',
        v: { reasons: '1 per class', flow: 'Billing.bill' } },
      { t: 'Do not over-split', k: 'tip', show: 'calc repo mail coord', e: 'coord>calc;coord>repo;coord>mail', ks: { coord: 'ok' },
        p: 'SRP does not mean one method per class. Keep things together when they change together for the same actor. Ten tiny classes that always change as a group are worse than one cohesive class.',
        n: 'A good test: describe the class in one sentence without the word "and".', nt: 'tip',
        v: { test: 'one sentence, no "and"' } },
    ],
    tl: ['SRP: one reason to change = one actor or team.', 'Mixing pricing, storage and messaging couples unrelated changes.', 'Split into focused classes; keep a thin coordinator.', 'Group what changes together; avoid splitting for its own sake.'],
    iq: [
      { q: 'Explain the single responsibility principle with an example.', lvl: 'core', a: 'A class should have one reason to change, meaning it serves one actor. An invoice class that calculates tax, writes to the database and sends email changes for finance, DBA and marketing reasons. Splitting into a calculator, a repository and a mailer, coordinated by a thin service, isolates those changes.' },
      { q: 'How do you avoid over-applying SRP?', lvl: 'mid', a: 'Split by reasons to change, not by method count. Code that always changes together for the same stakeholder belongs together; splitting it adds indirection without reducing coupling. High cohesion inside a class is the goal.' },
    ],
    quiz: [
      { q: 'Which is the best sign a class violates SRP?', o: ['It has more than 5 methods', 'Different teams request changes to it for unrelated reasons', 'It implements an interface', 'It is final'], a: 1, x: 'SRP is about reasons to change, which come from different actors.' },
    ],
  });

  /* ------------------------------------------------------------ OCP */
  JU.lesson({
    id: 'ocp', mod: 'solid', title: 'Open/closed',
    sub: 'Add new behaviour by adding code, not by editing code that already works.',
    tags: 'solid ocp open closed extension polymorphism switch',
    alt: 'A shipping cost method with a growing switch is replaced by one interface with an implementation per carrier.',
    nodes: {
      sw: N(0, 0, 'switch (carrier)\nedit for every new one', 'bad', 4.2, 2.4),
      ifc: N(0, 4.4, '«interface»\nShippingRate', 'vio', 3.6, 2.2),
      bd: N(5.2, 1.4, 'BlueDart', 'ok', 3, 1.8), dl: N(5.2, 4.6, 'Delhivery', 'ok', 3, 1.8), ip: N(5.2, 7.8, 'IndiaPost', 'ok', 3, 1.8),
      nw: N(10, 4.6, 'Shadowfax\nnew class only', 'acc', 3.2, 1.8),
      chk: N(0, 9, 'Checkout\nuses the interface', 'stack', 3.6, 2),
    },
    code: `
// Closed for modification? No: every new carrier edits this method
BigDecimal cost(String carrier, Parcel p) {
    switch (carrier) {
        case "BLUEDART":  return p.kg().multiply(new BigDecimal("90"));
        case "DELHIVERY": return new BigDecimal("40").add(p.kg().multiply(new BigDecimal("55")));
        default: throw new IllegalArgumentException(carrier);
    }
}

// Open for extension: one interface, one class per carrier
interface ShippingRate { String carrier(); BigDecimal cost(Parcel p); }

final class BlueDart  implements ShippingRate { /* ₹90/kg */ }
final class Delhivery implements ShippingRate { /* ₹40 + ₹55/kg */ }
final class IndiaPost implements ShippingRate { /* slab table */ }
final class Shadowfax implements ShippingRate { /* added later, nothing else edited */ }

final class Checkout {
    private final Map<String, ShippingRate> rates;            // filled by DI or a registry
    Checkout(List<ShippingRate> all) { rates = all.stream().collect(toMap(ShippingRate::carrier, r -> r)); }
    BigDecimal shipping(String carrier, Parcel p) { return rates.get(carrier).cost(p); }
}`,
    vt: 'Adding a carrier',
    steps: [
      { t: 'The growing switch', k: 'pitfall', show: 'sw', hot: 'sw', hl: ['BigDecimal cost(String carrier..default: throw'],
        p: 'Every new courier means editing `cost`, re-testing the old cases, and often finding the same switch copied into three other places (label printing, tracking URLs). Working code keeps getting reopened.',
        v: { edits: 'every caller of the switch' } },
      { t: 'Find the axis of change', k: 'concept', show: 'ifc bd dl ip', rm: 'sw', e: 'bd>ifc|implements|dash ok;dl>ifc|implements|dash ok;ip>ifc|implements|dash ok', hot: 'ifc', hl: ['interface ShippingRate', 'final class BlueDart', 'final class Delhivery', 'final class IndiaPost'],
        p: 'What varies is **how each carrier prices a parcel**. Put that behind one interface with an implementation per carrier. Each class holds its own rules and nothing else.',
        v: { edits: '—' } },
      { t: 'Callers use the abstraction', k: 'code', show: 'ifc bd dl ip chk', e: 'bd>ifc|implements|dash ok;dl>ifc|implements|dash ok;ip>ifc|implements|dash ok;chk>ifc|cost(p)|ref', hot: 'chk', hl: ['final class Checkout..BigDecimal shipping'],
        p: '`Checkout` builds a lookup from the list of rates it is given and calls `cost`. It never names a concrete carrier, so it never needs to change when carriers change.',
        v: { edits: '—' } },
      { t: 'Extend by adding', k: 'code', show: 'ifc bd dl ip chk nw', e: 'bd>ifc|implements|dash ok;dl>ifc|implements|dash ok;ip>ifc|implements|dash ok;nw>ifc|implements|hot;chk>ifc|cost(p)|ref', hot: 'nw', hl: ['final class Shadowfax'],
        p: 'Adding Shadowfax is **one new class** and a registration. No existing, tested class is edited. That is the open/closed principle: open for extension, closed for modification.',
        v: { edits: '0 existing classes', added: '1 class' } },
      { t: 'Closed against what?', k: 'interview', show: 'ifc bd dl ip chk nw', e: 'bd>ifc|implements|dash ok;dl>ifc|implements|dash ok;ip>ifc|implements|dash ok;nw>ifc|implements|dash ok;chk>ifc|cost(p)|ref',
        p: 'No design is closed against every change. You choose the axis you expect to vary (new carriers) based on requirements and history. If a change you did not predict arrives twice, refactor to open that axis then.\n\nStrategy, decorator, observer and template method are all tools for OCP.',
        v: { rule: 'open the axis that actually varies' } },
    ],
    tl: ['OCP: extend behaviour by adding classes, not editing working ones.', 'A switch on a type code that keeps growing is the classic smell.', 'Put the varying behaviour behind an interface; callers use the interface.', 'Choose which change to be closed against, from real requirements.'],
    iq: [
      { q: 'What does open for extension, closed for modification mean?', lvl: 'core', a: 'You can add new behaviour (a new payment type, a new carrier) by writing new code, usually a new implementation of an interface, without editing existing tested classes. Polymorphism replaces type switches, so callers depend on the abstraction and stay unchanged.' },
      { q: 'Is a switch statement always an OCP violation?', lvl: 'mid', a: 'No. A switch in one factory that maps input to an implementation is fine, because it is the single place that changes. The violation is the same type switch repeated across business logic. Java 17 sealed types with pattern matching are also fine when the set of cases is deliberately closed and the compiler checks exhaustiveness.' },
    ],
    quiz: [
      { q: 'A new payment method requires editing 4 classes with `if (type == ...)`. Which principle is most clearly violated?', o: ['Single responsibility', 'Open/closed', 'Interface segregation', 'Law of Demeter'], a: 1, x: 'Adding behaviour means modifying existing code in many places.' },
    ],
  });

  /* ------------------------------------------------------------ LSP */
  JU.lesson({
    id: 'lsp', mod: 'solid', title: 'Liskov substitution',
    sub: 'A subtype must work anywhere its parent is expected, without surprising the caller.',
    tags: 'solid lsp liskov substitution subtype contract rectangle square',
    alt: 'Square extends Rectangle and breaks a caller that sets width and height independently; the fix models both as separate shapes.',
    nodes: {
      rect: N(0, 0, 'Rectangle\nsetWidth, setHeight', 'obj', 3.8, 2),
      sq: N(0, 4, 'Square\nextends Rectangle', 'warn', 3.6, 2),
      cl: N(5.2, 2, 'resize(r)\nexpects area 50', 'stack', 3.4, 2),
      bad: N(10, 2, 'area = 100\nsurprise', 'bad', 3, 2),
      shp: N(5.2, 7.2, '«sealed»\nShape', 'vio', 3.2, 2),
      r2: N(1.4, 9.4, 'Rect\nrecord', 'ok', 2.8, 1.8), s2: N(9, 9.4, 'Sq\nrecord', 'ok', 2.8, 1.8),
    },
    code: `
class Rectangle {
    protected int w, h;
    void setWidth(int w)  { this.w = w; }
    void setHeight(int h) { this.h = h; }
    int area() { return w * h; }
}
class Square extends Rectangle {                // "a square is a rectangle"... in maths
    @Override void setWidth(int w)  { this.w = w; this.h = w; }
    @Override void setHeight(int h) { this.w = h; this.h = h; }
}

static void resize(Rectangle r) {
    r.setWidth(5);
    r.setHeight(10);
    assert r.area() == 50;                       // true for every honest Rectangle
}
resize(new Square());                            // area is 100: the caller is broken

// Fix: no mutable is-a relationship; each shape keeps its own invariant
sealed interface Shape permits Rect, Sq { int area(); }
record Rect(int w, int h) implements Shape { public int area() { return w * h; } }
record Sq(int side)        implements Shape { public int area() { return side * side; } }`,
    vt: 'resize(r)',
    steps: [
      { t: 'Looks like is-a', k: 'concept', show: 'rect sq', e: 'sq>rect|extends|ok', hl: ['class Rectangle', 'class Square extends Rectangle'],
        p: 'Every square is a rectangle in geometry, so `Square extends Rectangle` feels natural. Square overrides the setters to keep its sides equal.',
        v: {} },
      { t: 'A caller with fair assumptions', k: 'code', show: 'rect sq cl', e: 'sq>rect|extends;cl>rect|Rectangle r|ref', hot: 'cl', hl: ['static void resize..assert r.area() == 50'],
        p: '`resize` relies on the **contract** of `Rectangle`: setting the height does not change the width. That is true for every rectangle it has ever seen.',
        v: { 'after setWidth(5)': 'w=5', 'after setHeight(10)': 'w=5 h=10', area: '50' } },
      { t: 'Substitute the subtype', k: 'pitfall', show: 'rect sq cl bad', e: 'sq>rect|extends|bad;cl>sq|new Square()|hot;cl>bad|area()|bad', ks: { sq: 'bad' }, hot: 'bad', hl: ['resize(new Square())'],
        p: 'Pass a `Square` and `setHeight(10)` silently changes the width too. Area is 100, the assertion fails. The subtype **strengthened a precondition** (sides must stay equal) the caller never agreed to. That is a Liskov violation.',
        v: { 'after setWidth(5)': 'w=5 h=5', 'after setHeight(10)': 'w=10 h=10', area: '100 ✗' } },
      { t: 'The rule, stated', k: 'interview', show: 'rect sq cl bad', e: 'sq>rect|extends|bad;cl>sq|new Square()|hot;cl>bad|area()|bad', ks: { sq: 'bad' },
        p: 'If `S` is a subtype of `T`, code written against `T` must keep working with an `S`. Concretely, a subtype may not:\n\n- demand more from inputs (stronger preconditions)\n- promise less in results (weaker postconditions)\n- break the parent\'s invariants or throw new kinds of exceptions\n\nJava\'s own example: `List.of(...)` returns a `List` whose `add` throws `UnsupportedOperationException`.',
        v: { rule: 'no surprises for the caller' } },
      { t: 'Model behaviour, not taxonomy', k: 'java17', show: 'shp r2 s2', rm: 'rect sq cl bad', e: 'r2>shp|implements|dash ok;s2>shp|implements|dash ok', hot: 'shp', hl: ['sealed interface Shape', 'record Rect', 'record Sq'],
        p: 'Make both shapes **immutable** implementations of a small interface. Neither promises independent setters, so there is nothing to break. A sealed interface with records also lets `switch` check that every shape is handled.\n\nInheritance should follow behaviour that callers rely on, not real-world categories.',
        v: { 'new Rect(5, 10).area()': '50', 'new Sq(10).area()': '100' } },
    ],
    tl: ['LSP: subtypes must be usable wherever the parent is expected.', 'No stronger preconditions, weaker postconditions or broken invariants.', 'Square extends mutable Rectangle is the classic violation.', '`UnsupportedOperationException` from an inherited method is an LSP smell.', 'Prefer immutable types and small interfaces over taxonomy hierarchies.'],
    iq: [
      { q: 'Explain the Liskov substitution principle and a violation.', lvl: 'mid', a: 'Objects of a subtype must be substitutable for the parent without changing the correctness of the program. Square extending a mutable Rectangle violates it: a caller that sets width then height expects width to be unchanged, but Square ties them together. Another example is a read-only list that throws on `add` while claiming to be a `List`.' },
      { q: 'How do you detect LSP violations in code review?', lvl: 'adv', a: 'Look for overrides that throw `UnsupportedOperationException`, do nothing, add extra validation, or check `instanceof` on the subtype in callers. Each means the subtype cannot honour the parent\'s contract. Fixes: split the interface (for example read-only and mutable views), use composition, or make types immutable.' },
    ],
    quiz: [
      { q: '`class Penguin extends Bird` where `Bird.fly()` is overridden to throw. What is the cleanest fix?', o: ['Catch the exception in callers', 'Move fly() to a separate `Flyer` interface only flying birds implement', 'Make fly() return false', 'Add `instanceof Penguin` checks'], a: 1, x: 'Only promise flying where it is true; then every Flyer can fly.' },
    ],
  });

  /* ------------------------------------------------------------ ISP */
  JU.lesson({
    id: 'isp', mod: 'solid', title: 'Interface segregation',
    sub: 'Many small, role-based interfaces beat one fat interface that clients half use.',
    tags: 'solid isp interface segregation fat interface role',
    alt: 'A fat office-machine interface forces a simple printer to stub out scan and fax; splitting it into role interfaces fixes both sides.',
    nodes: {
      fat: N(4.2, 0, '«interface» Machine\nprint scan fax staple', 'bad', 4.6, 2.2),
      sp: N(0, 4.2, 'BasicPrinter\n3 stubs that throw', 'warn', 3.6, 2), mf: N(6, 4.2, 'OfficeMfp\nall four', 'obj', 3.4, 2),
      ip: N(0, 8.4, 'Printer', 'vio', 2.8, 1.8), is: N(3.8, 8.4, 'Scanner', 'vio', 2.8, 1.8), ifx: N(7.6, 8.4, 'Fax', 'vio', 2.6, 1.8),
      cli: N(-4.6, 4.2, 'ReportJob\nneeds print only', 'stack', 3.4, 2),
    },
    code: `
// Fat interface: every implementer must provide everything
interface Machine { void print(Doc d); void scan(Doc d); void fax(Doc d, String number); void staple(Doc d); }

class BasicPrinter implements Machine {
    public void print(Doc d) { /* real work */ }
    public void scan(Doc d)  { throw new UnsupportedOperationException(); }
    public void fax(Doc d, String n) { throw new UnsupportedOperationException(); }
    public void staple(Doc d) { throw new UnsupportedOperationException(); }
}

// Role interfaces: implement what you can do, depend on what you need
interface Printer { void print(Doc d); }
interface Scanner { void scan(Doc d); }
interface Fax     { void fax(Doc d, String number); }

final class BasicPrinter2 implements Printer { public void print(Doc d) { /* ... */ } }
final class OfficeMfp implements Printer, Scanner, Fax { /* ... */ }

final class ReportJob {
    private final Printer printer;                 // only the role it uses
    ReportJob(Printer printer) { this.printer = printer; }
    void run(Doc report) { printer.print(report); }
}`,
    vt: 'Coupling',
    steps: [
      { t: 'One interface for every machine', k: 'concept', show: 'fat mf', e: 'mf>fat|implements|dash', hl: ['interface Machine'],
        p: 'A `Machine` interface with print, scan, fax and staple suits the big office multifunction printer perfectly.',
        v: {} },
      { t: 'Implementers forced to lie', k: 'pitfall', show: 'fat mf sp', e: 'mf>fat|implements|dash;sp>fat|implements|bad', hot: 'sp', hl: ['class BasicPrinter implements Machine..public void staple'],
        p: 'A basic printer must still implement `scan`, `fax` and `staple`, so it throws. Callers holding a `Machine` cannot know which methods are real: an **LSP** problem caused by an **ISP** problem.',
        v: { stubs: '3 throwing methods' } },
      { t: 'Clients coupled to what they do not use', k: 'pitfall', show: 'fat mf sp cli', e: 'mf>fat|implements|dash;sp>fat|implements|bad;cli>fat|depends on all 4|bad', hot: 'cli',
        p: '`ReportJob` only prints, yet it depends on the whole `Machine`. Any change to the fax signature recompiles and re-tests it, and its tests must mock four methods.',
        v: { stubs: '3', 'ReportJob depends on': '4 methods' } },
      { t: 'Split by role', k: 'code', show: 'ip is ifx sp mf cli', rm: 'fat', e: 'sp>ip|implements|dash ok;mf>ip|implements|dash ok;mf>is|implements|dash ok;mf>ifx|implements|dash ok;cli>ip|needs Printer|ref', ks: { sp: 'ok', mf: 'ok', cli: 'ok' }, lb: { sp: 'BasicPrinter\nPrinter only' }, hot: 'ip', hl: ['interface Printer', 'interface Scanner', 'interface Fax', 'final class OfficeMfp', 'private final Printer printer'],
        p: 'Small **role interfaces**: `Printer`, `Scanner`, `Fax`. A class implements the roles it can really fulfil; a client depends only on the role it uses. No stubs, no surprise exceptions, tiny mocks.\n\nThe JDK does this too: `Readable`, `Closeable`, `Comparable`, `Iterable` are one-method roles.',
        v: { stubs: '0', 'ReportJob depends on': '1 method' } },
    ],
    tl: ['ISP: no client should depend on methods it does not use.', 'Fat interfaces force throwing stubs (and LSP violations).', 'Split into role interfaces; a class can implement several.', 'Clients ask for the narrowest role: easier mocks, fewer recompiles.'],
    iq: [
      { q: 'What is the interface segregation principle?', lvl: 'core', a: 'Clients should not be forced to depend on methods they do not use. Instead of one large interface, define small role interfaces (Printer, Scanner) that classes implement as needed and that clients depend on individually. It prevents stub implementations and reduces the impact of changes.' },
      { q: 'How do ISP and LSP relate?', lvl: 'mid', a: 'Fat interfaces push implementers into throwing or empty methods for capabilities they lack, which breaks the substitutability LSP requires. Segregating interfaces so each type only promises what it can do removes that pressure.' },
    ],
    quiz: [
      { q: 'A `Worker` interface has `work()` and `eat()`. `RobotWorker` throws in `eat()`. Which principle helps most?', o: ['Open/closed', 'Interface segregation', 'Dependency inversion', 'DRY'], a: 1, x: 'Split into `Workable` and `Feedable` so robots implement only what applies.' },
    ],
  });

  /* ------------------------------------------------------------ DIP */
  JU.lesson({
    id: 'dip', mod: 'solid', title: 'Dependency inversion',
    sub: 'High-level policy and low-level details should both depend on abstractions owned by the policy.',
    tags: 'solid dip dependency inversion injection abstraction testing',
    alt: 'An order service that creates a MySQL repository and a Razorpay client is rewired to depend on interfaces it owns, with implementations injected.',
    nodes: {
      os: N(0, 0, 'OrderService\nbusiness rules', 'stack', 3.6, 2.2),
      my: N(5.4, -1.6, 'MySqlOrderDao', 'obj', 3.4, 1.8), rz: N(5.4, 1.8, 'RazorpayClient', 'obj', 3.4, 1.8),
      ri: N(5.4, 6, '«interface»\nOrderRepository', 'vio', 3.6, 2), pi: N(10.2, 6, '«interface»\nPayments', 'vio', 3.2, 2),
      mi: N(5.4, 10, 'MySqlOrders', 'ok', 3.2, 1.8), fk: N(1, 10, 'InMemoryOrders\ntests', 'ghost', 3.2, 1.8), ra: N(10.2, 10, 'RazorpayPayments', 'ok', 3.4, 1.8),
      main: N(0, 5.4, 'main / Spring\nwires it up', 'acc', 3.4, 2),
    },
    code: `
// Before: policy creates and depends on details
class OrderService {
    private final MySqlOrderDao dao = new MySqlOrderDao("jdbc:mysql://...");
    private final RazorpayClient pay = new RazorpayClient(System.getenv("RZP_KEY"));
    void place(Order o) { pay.charge(o.total()); dao.insert(o); }
}

// After: the policy owns the abstractions it needs
interface OrderRepository { void save(Order o); }
interface Payments        { PaymentId charge(Money amount); }

final class OrderService2 {
    private final OrderRepository orders; private final Payments payments;
    OrderService2(OrderRepository orders, Payments payments) {   // constructor injection
        this.orders = orders; this.payments = payments;
    }
    void place(Order o) { payments.charge(o.total()); orders.save(o); }
}

// Details implement the policy's interfaces
final class MySqlOrders implements OrderRepository { /* JDBC */ }
final class RazorpayPayments implements Payments { /* HTTP client */ }

// Composition root: the only place that knows concrete classes
var service = new OrderService2(new MySqlOrders(ds), new RazorpayPayments(http));
var test    = new OrderService2(new InMemoryOrders(), amount -> new PaymentId("fake"));`,
    vt: 'Dependencies point…',
    steps: [
      { t: 'Policy depends on details', k: 'pitfall', show: 'os my rz', e: 'os>my|new MySqlOrderDao|bad;os>rz|new RazorpayClient|bad', hot: 'os', hl: ['class OrderService {..void place'],
        p: '`OrderService` holds the business rules but **constructs** a MySQL DAO and a Razorpay client. Switching database or payment provider means editing the business class, and a unit test needs a real database and network.',
        v: { direction: 'policy → details' } },
      { t: 'Abstractions owned by the policy', k: 'concept', show: 'os ri pi', rm: 'my rz', e: 'os>ri|uses|ref;os>pi|uses|ref', hot: 'ri pi', hl: ['interface OrderRepository', 'interface Payments'],
        p: 'Define the interfaces the policy **needs**, in the policy\'s own terms: `save(Order)`, `charge(Money)`. Not `executeSql` or `createRazorpayOrder`. The business layer owns these interfaces.',
        v: { direction: 'policy → abstraction' } },
      { t: 'Details point inward', k: 'code', show: 'os ri pi mi ra', e: 'os>ri|uses|ref;os>pi|uses|ref;mi>ri|implements|dash ok;ra>pi|implements|dash ok', hot: 'mi ra', hl: ['final class MySqlOrders', 'final class RazorpayPayments'],
        p: 'Now the database and payment adapters depend on the policy\'s interfaces. The source-code arrows that used to point from policy to details are **inverted**. That inversion is the name of the principle.',
        v: { direction: 'details → abstraction ← policy' } },
      { t: 'Inject from the outside', k: 'code', show: 'os ri pi mi ra main', e: 'os>ri|uses|ref;os>pi|uses|ref;mi>ri|implements|dash ok;ra>pi|implements|dash ok;main>os|constructor injection|hot', hot: 'main', hl: ['OrderService2(OrderRepository orders..}', 'var service = new OrderService2'],
        p: 'A **composition root** (`main`, or the Spring container) is the one place that knows concrete classes and passes them in through the constructor. Dependency injection is the technique; dependency inversion is the design rule it serves.',
        v: { wiring: 'one place only' } },
      { t: 'The payoff: swap and test', k: 'tip', show: 'os ri pi mi ra main fk', e: 'os>ri|uses|ref;os>pi|uses|ref;fk>ri|implements|dash;ra>pi|implements|dash ok;main>os|constructor injection', ks: { fk: 'ok' }, hot: 'fk', hl: ['var test'],
        p: 'Tests pass an in-memory repository and a one-line lambda for payments: fast, no network. Moving from MySQL to Postgres or Razorpay to Stripe means a new adapter, and `OrderService2` is untouched.',
        n: 'This is the heart of hexagonal (ports and adapters) architecture: interfaces are ports, implementations are adapters.', nt: 'interview',
        v: { 'unit test needs': 'no DB, no network' } },
    ],
    tl: ['DIP: high-level policy must not depend on low-level details.', 'Both depend on abstractions, owned by the policy layer.', 'Inject implementations via the constructor from a composition root.', 'DI is the technique; DIP is the principle.', 'Result: swappable infrastructure and fast unit tests.'],
    iq: [
      { q: 'What is the difference between dependency inversion and dependency injection?', lvl: 'mid', a: 'Dependency inversion is a design principle: high-level modules depend on abstractions, and low-level modules implement them, so source dependencies point toward the policy. Dependency injection is a technique for supplying those implementations from outside, through constructors or a container like Spring. You can do DI without DIP (injecting concrete classes) but it gives fewer benefits.' },
      { q: 'Why prefer constructor injection?', lvl: 'mid', a: 'Dependencies are explicit and required, fields can be final so the object is fully built and immutable, there is no hidden container magic in tests (just call the constructor), and a long constructor is a visible signal that the class has too many responsibilities.' },
    ],
    quiz: [
      { q: 'Under DIP, who should own the `OrderRepository` interface?', o: ['The MySQL module', 'The business (domain) layer that uses it', 'A shared utils jar', 'The test package'], a: 1, x: 'The policy defines what it needs; infrastructure implements it.' },
    ],
  });
})();
