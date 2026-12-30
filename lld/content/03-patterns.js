(function () {
  const N = JU.N;
  JU.mod({ id: 'patterns', n: '03', title: 'Design Patterns for LLD', blurb: 'The patterns that come up most in machine-coding rounds: factories, observer, state, command, chain of responsibility, adapter and facade. Singleton, builder, strategy and decorator are in the Java track.' });

  /* ------------------------------------------------------------ factory */
  JU.lesson({
    id: 'factory', mod: 'patterns', title: 'Factory method & abstract factory',
    sub: 'Move "which class do I create?" out of business code and into one place.',
    tags: 'factory method abstract factory creational new',
    alt: 'Callers ask a factory for a notification; later an abstract factory produces a matching family of UI widgets per platform.',
    nodes: {
      cl: N(0, 0, 'OrderFlow\nneeds a Notification', 'stack', 3.6, 2),
      f: N(5, 0, 'NotificationFactory\nof(type)', 'vio', 3.8, 2),
      e: N(10.2, -2.2, 'EmailNotification', 'ok', 3.4, 1.6), s: N(10.2, 0.4, 'SmsNotification', 'ok', 3.4, 1.6), p: N(10.2, 3, 'PushNotification', 'ok', 3.4, 1.6),
      af: N(0, 6.6, '«interface»\nUiFactory', 'vio', 3.4, 2),
      wf: N(5, 5.4, 'WebUi\nbutton + dialog', 'ref', 3.4, 2), mf: N(5, 8.8, 'MobileUi\nbutton + dialog', 'ref', 3.4, 2),
      wb: N(10.2, 5.4, 'HtmlButton\nHtmlDialog', 'obj', 3.2, 2), mb: N(10.2, 8.8, 'TouchButton\nSheetDialog', 'obj', 3.2, 2),
    },
    code: `
// Simple / static factory: one place decides the concrete class
sealed interface Notification permits Email, Sms, Push { void send(String to, String msg); }

final class NotificationFactory {
    static Notification of(Channel type) {
        return switch (type) {                       // exhaustive over the enum
            case EMAIL -> new Email(smtp);
            case SMS   -> new Sms(gateway);
            case PUSH  -> new Push(fcm);
        };
    }
}
Notification n = NotificationFactory.of(user.preferredChannel());
n.send(user.contact(), "Order shipped");

// Abstract factory: create a FAMILY of related objects that must match
interface UiFactory { Button button(String label); Dialog dialog(String title); }
final class WebUi    implements UiFactory { /* HtmlButton, HtmlDialog */ }
final class MobileUi implements UiFactory { /* TouchButton, SheetDialog */ }

void showCheckout(UiFactory ui) {                    // never mixes web and mobile parts
    Dialog d = ui.dialog("Confirm order");
    d.add(ui.button("Pay ₹499"));
    d.open();
}`,
    vt: 'Creation',
    steps: [
      { t: '`new` scattered everywhere', k: 'pitfall', show: 'cl e s p', e: 'cl>e|new Email(…)|bad;cl>s|new Sms(…)|bad;cl>p|new Push(…)|bad', hot: 'cl',
        p: 'When business code writes `if (pref == SMS) new Sms(gateway) else ...` it knows every concrete class and how to build each one, including their dependencies. Repeat that in five flows and adding WhatsApp touches all five.',
        v: { 'classes OrderFlow knows': '3 + their dependencies' } },
      { t: 'A factory decides', k: 'code', show: 'cl f e s p', e: 'cl>f|of(SMS)|hot;f>e|creates;f>s|creates|ok;f>p|creates', hot: 'f', ks: { s: 'ok' }, hl: ['final class NotificationFactory..};', 'Notification n = NotificationFactory.of'],
        p: 'One factory maps the input to a concrete class and hides construction details. Callers get the `Notification` interface back. With a Java 17 `switch` over an enum or sealed type, the compiler flags the factory if a case is missing.',
        v: { 'classes OrderFlow knows': '1 interface' } },
      { t: 'Factory method, the GoF version', k: 'deep', show: 'cl f e s p', e: 'cl>f|of(SMS)|hot;f>s|creates|ok',
        p: 'The Gang of Four **factory method** is a hook: a base class calls an abstract `createX()` method and subclasses decide what to create (for example a `Dialog` base class with `createButton()`). The static factory above is simpler and far more common in interviews; say which one you mean.',
        v: {} },
      { t: 'Abstract factory: families', k: 'concept', show: 'af wf mf wb mb', rm: 'cl f e s p', e: 'wf>af|implements|dash ok;mf>af|implements|dash ok;wf>wb|makes;mf>mb|makes', hot: 'af', hl: ['interface UiFactory', 'final class WebUi', 'final class MobileUi'],
        p: 'Sometimes you need several objects that **must belong together**: a web button with a web dialog, never a touch button in an HTML dialog. An abstract factory is an interface with one creation method per product; each implementation creates one consistent family.',
        v: { families: 'Web, Mobile' } },
      { t: 'Clients stay family-agnostic', k: 'code', show: 'af wf mf wb mb', e: 'wf>af|implements|dash ok;mf>af|implements|dash ok;mf>mb|makes|hot', hot: 'mf mb', hl: ['void showCheckout..d.open();'],
        p: '`showCheckout` receives a `UiFactory` and uses it for every part. Switching the whole app to mobile is one line where the factory is chosen. JDK examples: `DocumentBuilderFactory`, JDBC\'s `Connection` creating matching `Statement`s.',
        v: { families: 'Web, Mobile', mixing: 'impossible' } },
    ],
    tl: ['Factories centralise "which class, built how".', 'Callers receive an interface, not a concrete type.', 'Java 17 switch over enum/sealed types makes factories exhaustive.', 'GoF factory method = subclass decides what to create.', 'Abstract factory = consistent families of related objects.'],
    iq: [
      { q: 'Factory method vs abstract factory?', lvl: 'mid', a: 'Factory method creates one product, with the decision deferred to a subclass or a single creation method. Abstract factory is an interface with several creation methods that produce a family of related products, and each concrete factory guarantees the products match (all web widgets or all mobile widgets).' },
      { q: 'When is a factory worth it over calling `new`?', lvl: 'core', a: 'When the concrete type depends on input or configuration, when construction is complex or needs dependencies the caller should not know about, or when you want one place to add new types. For a single simple class with no variation, `new` is fine.' },
    ],
    quiz: [
      { q: 'You need a Light theme and Dark theme, each with matching colours, icons and fonts. Which pattern?', o: ['Singleton', 'Abstract factory', 'Observer', 'Adapter'], a: 1, x: 'A family of related objects that must stay consistent.' },
    ],
  });

  /* ------------------------------------------------------------ observer */
  JU.lesson({
    id: 'observer', mod: 'patterns', title: 'Observer',
    sub: 'Let one object announce changes to many listeners without knowing who they are.',
    tags: 'observer publish subscribe listener event notification',
    alt: 'A stock ticker subject notifies registered observers; new observers subscribe without the subject changing.',
    nodes: {
      sub: N(0, 2, 'StockTicker\nsubject', 'stack', 3.4, 2.2),
      lst: N(0, 6.4, 'listeners\nList<PriceListener>', 'vio', 3.6, 2),
      o1: N(6, -0.4, 'AlertService\nprice > ₹2,500', 'ok', 3.6, 1.8), o2: N(6, 2.8, 'Chart\nredraw', 'ok', 3.2, 1.8), o3: N(6, 6, 'AuditLog\nappend', 'ok', 3.2, 1.8),
      o4: N(11, 2.8, 'Telegram bot\nnew subscriber', 'acc', 3.4, 1.8),
    },
    code: `
@FunctionalInterface
interface PriceListener { void onPrice(String symbol, BigDecimal price); }

final class StockTicker {
    private final List<PriceListener> listeners = new CopyOnWriteArrayList<>();

    Runnable subscribe(PriceListener l) {          // returns an unsubscribe handle
        listeners.add(l);
        return () -> listeners.remove(l);
    }

    void publish(String symbol, BigDecimal price) {
        for (PriceListener l : listeners) {
            try { l.onPrice(symbol, price); }
            catch (RuntimeException e) { log.warn("listener failed", e); }   // one bad listener must not stop the rest
        }
    }
}

ticker.subscribe((s, p) -> { if (p.compareTo(new BigDecimal("2500")) > 0) alerts.fire(s, p); });
ticker.subscribe(chart::redraw);
Runnable stop = ticker.subscribe(audit::append);
ticker.publish("RELIANCE", new BigDecimal("2541.10"));
stop.run();                                          // AuditLog no longer notified`,
    vt: 'publish("RELIANCE", 2541.10)',
    steps: [
      { t: 'The polling or hard-wiring problem', k: 'pitfall', show: 'sub o1 o2 o3', e: 'sub>o1|alerts.check()|bad;sub>o2|chart.redraw()|bad;sub>o3|audit.append()|bad',
        p: 'If the ticker calls `alerts.check()`, `chart.redraw()` and `audit.append()` directly, it depends on all of them and must change for every new consumer. The alternative, consumers polling the ticker, wastes work and adds delay.',
        v: {} },
      { t: 'Subject keeps a list', k: 'code', show: 'sub lst', e: 'sub>lst|holds|ref', hot: 'lst', hl: ['interface PriceListener', 'private final List<PriceListener> listeners', 'Runnable subscribe..return () -> listeners.remove'],
        p: 'The subject knows only a tiny `PriceListener` interface and a list of them. `subscribe` adds one and returns a handle to remove it later. `CopyOnWriteArrayList` lets listeners subscribe or leave while a publish is iterating.',
        v: { listeners: '0' } },
      { t: 'Observers register', k: 'code', show: 'sub lst o1 o2 o3', e: 'sub>lst|holds|ref;o1>lst|subscribe;o2>lst|subscribe;o3>lst|subscribe', hl: ['ticker.subscribe((s, p)', 'ticker.subscribe(chart::redraw)', 'Runnable stop = ticker.subscribe'],
        p: 'Each consumer registers itself. Lambdas and method references are perfect listeners. The subject never imports `AlertService` or `Chart`.',
        v: { listeners: '3' } },
      { t: 'Publish fans out', k: 'code', show: 'sub lst o1 o2 o3', e: 'sub>lst|publish|hot;lst>o1|onPrice|ok;lst>o2|onPrice|ok;lst>o3|onPrice|ok', hot: 'o1 o2 o3', hl: ['void publish..catch (RuntimeException e)', 'ticker.publish'],
        p: 'One `publish` call notifies every listener in turn. Catch failures per listener so one buggy observer does not stop the others.\n\nThese calls run **on the publisher\'s thread**: a slow listener slows everyone. Hand work to an executor if listeners do I/O.',
        n: 'Listeners that are never unsubscribed keep their objects reachable: a classic memory leak. Return an unsubscribe handle and use it.', nt: 'pitfall',
        v: { listeners: '3', notified: 'Alert, Chart, Audit' } },
      { t: 'Add consumers without touching the subject', k: 'concept', show: 'sub lst o1 o2 o3 o4', e: 'sub>lst|publish|hot;lst>o1|onPrice|ok;lst>o2|onPrice|ok;lst>o3|onPrice|ok;o4>lst|subscribe|hot', hot: 'o4',
        p: 'A Telegram alert bot is one more `subscribe` call. That is open/closed in practice. Observer underlies Swing listeners, Spring\'s `ApplicationEventPublisher`, and, across services, pub/sub systems like Kafka.',
        v: { listeners: '4' } },
    ],
    tl: ['Observer: subject notifies a list of listeners through a small interface.', 'Subject is decoupled from concrete consumers (open/closed).', 'Return an unsubscribe handle to avoid leaks.', 'Catch exceptions per listener; offload slow work.', '`CopyOnWriteArrayList` suits read-heavy listener lists.'],
    iq: [
      { q: 'Where would you use the observer pattern in an LLD problem?', lvl: 'core', a: 'Whenever one state change must notify several independent parts: a stock price alerting users, an order status change sending SMS and updating analytics, a parking spot freeing up and updating the display board. The subject only depends on a listener interface.' },
      { q: 'What are the pitfalls of the observer pattern?', lvl: 'mid', a: 'Memory leaks from listeners never removed, slow or failing listeners blocking or breaking the publisher, unclear ordering between listeners, concurrent modification of the listener list during publish, and hard-to-follow control flow when listeners trigger more events.' },
    ],
    quiz: [
      { q: 'Why use `CopyOnWriteArrayList` for listeners?', o: ['It sorts listeners', 'Iteration is safe while others subscribe or unsubscribe concurrently', 'It is faster for writes', 'It removes duplicates'], a: 1, x: 'Each iteration sees a snapshot; writes copy the array, which is fine for rarely changing lists.' },
    ],
  });

  /* ------------------------------------------------------------ state */
  JU.lesson({
    id: 'state', mod: 'patterns', title: 'State',
    sub: 'Replace flag-and-if spaghetti with one object per state that knows its own transitions.',
    tags: 'state machine transitions enum order lifecycle',
    alt: 'An order moves through created, paid, shipped and delivered states, each state object deciding which actions are allowed.',
    nodes: {
      cr: N(0, 0, 'Created', 'obj', 2.8, 1.8), pd: N(4, 0, 'Paid', 'obj', 2.8, 1.8), sh: N(8, 0, 'Shipped', 'obj', 2.8, 1.8), dv: N(12, 0, 'Delivered', 'obj', 2.8, 1.8),
      cn: N(4, 4, 'Cancelled', 'obj', 2.8, 1.8),
      ord: N(8, 4.4, 'Order\nstate = …', 'stack', 3.2, 2),
      err: N(12, 4.4, 'ship() on Created\nrejected', 'bad', 3.6, 1.8),
    },
    code: `
enum OrderState {
    CREATED   { OrderState pay()    { return PAID; }      OrderState cancel() { return CANCELLED; } },
    PAID      { OrderState ship()   { return SHIPPED; }   OrderState cancel() { return CANCELLED; } },  // refund
    SHIPPED   { OrderState deliver(){ return DELIVERED; } },
    DELIVERED, CANCELLED;

    // default: the action is not allowed in this state
    OrderState pay()     { throw illegal("pay"); }
    OrderState ship()    { throw illegal("ship"); }
    OrderState deliver() { throw illegal("deliver"); }
    OrderState cancel()  { throw illegal("cancel"); }
    IllegalStateException illegal(String a) { return new IllegalStateException(a + " not allowed when " + this); }
}

final class Order {
    private OrderState state = OrderState.CREATED;
    synchronized void pay()     { state = state.pay(); }
    synchronized void ship()    { state = state.ship(); }
    synchronized void deliver() { state = state.deliver(); }
    synchronized void cancel()  { state = state.cancel(); }
}`,
    vt: 'order.state',
    steps: [
      { t: 'The boolean soup', k: 'pitfall', show: 'cr pd sh dv cn',
        p: 'Tracking an order with `isPaid`, `isShipped`, `isCancelled` flags means every method starts with a pile of `if`s, and nothing stops impossible combinations like paid, cancelled **and** shipped.',
        v: { flags: 'isPaid isShipped isCancelled…' } },
      { t: 'Draw the state machine', k: 'concept', show: 'cr pd sh dv cn', e: 'cr>pd|pay|ref;pd>sh|ship|ref;sh>dv|deliver|ref;cr>cn|cancel|bad;pd>cn|cancel (refund)|bad',
        p: 'List the states and the allowed transitions first. In an interview, drawing this diagram is half the answer: it **is** the specification. Anything not drawn is not allowed.',
        v: { states: '5', transitions: '5' } },
      { t: 'One object per state', k: 'code', show: 'cr pd sh dv cn ord', e: 'cr>pd|pay|ref;pd>sh|ship|ref;sh>dv|deliver|ref;cr>cn|cancel|bad;pd>cn|cancel (refund)|bad;ord>cr|current|hot', ks: { cr: 'acc' }, hl: ['enum OrderState', 'CREATED   {', 'OrderState pay()     { throw'], lb: { ord: 'Order\nstate = CREATED' },
        p: 'Each state is an object that implements every action: either it returns the next state or it rejects the action. A Java `enum` with constant-specific bodies is a compact way to do this; separate classes work too when states carry data.',
        v: { state: 'CREATED' } },
      { t: 'The context delegates', k: 'code', show: 'cr pd sh dv cn ord', e: 'cr>pd|pay|hot;pd>sh|ship|ref;sh>dv|deliver|ref;cr>cn|cancel|bad;pd>cn|cancel (refund)|bad;ord>pd|current|hot', ks: { cr: 'obj', pd: 'acc' }, lb: { ord: 'Order\nstate = PAID' }, hot: 'pd', hl: ['final class Order', 'synchronized void pay()'],
        p: '`Order.pay()` just asks the current state for the next one: `state = state.pay()`. No ifs in `Order`. Adding a `RETURNED` state means one new constant and its transitions, not edits to every method.',
        v: { state: 'PAID' } },
      { t: 'Illegal moves fail loudly', k: 'code', show: 'cr pd sh dv cn ord err', e: 'cr>pd|pay;pd>sh|ship;sh>dv|deliver;ord>pd|current|hot;err>ord|ship() too early?|bad', hot: 'err', hl: ['IllegalStateException illegal'],
        p: 'Calling `ship()` on a `CREATED` order hits the default method and throws `IllegalStateException` with a clear message. The state machine enforces the business rules in one place.\n\nThe methods are `synchronized` so two threads cannot both move the same order.',
        v: { 'ship() when CREATED': 'IllegalStateException' } },
    ],
    tl: ['State: each state object owns the allowed actions and next state.', 'Draw states and transitions first; they are the spec.', 'Enum with constant-specific methods is a compact Java implementation.', 'Context delegates (`state = state.pay()`), no flag checks.', 'Disallowed transitions throw `IllegalStateException`.'],
    iq: [
      { q: 'State vs strategy: they look the same in UML. What is the difference?', lvl: 'mid', a: 'Both delegate to an interface. In strategy the client chooses the algorithm and it usually stays fixed. In state the objects themselves decide transitions, so the behaviour changes as the context moves through its lifecycle, often without the client knowing.' },
      { q: 'How would you model a vending machine or an order lifecycle?', lvl: 'core', a: 'Identify states and events, draw the transition table, then implement one state object (or enum constant) per state with a method per event that returns the next state or rejects the event. The context holds the current state and delegates every event to it, under a lock if accessed concurrently.' },
    ],
    quiz: [
      { q: 'In the enum design, what happens on `deliver()` for a `PAID` order?', o: ['It moves to DELIVERED', 'It stays PAID silently', 'IllegalStateException', 'It moves to SHIPPED'], a: 2, x: 'PAID does not override deliver(), so the default throws.' },
    ],
  });

  /* ------------------------------------------------------------ command */
  JU.lesson({
    id: 'command', mod: 'patterns', title: 'Command & undo',
    sub: 'Turn a request into an object so it can be queued, logged, retried or undone.',
    tags: 'command undo redo history queue invoker',
    alt: 'A text editor runs commands through an invoker that pushes them on an undo stack and pops them to undo.',
    nodes: {
      ui: N(0, 0, 'Editor UI\nCtrl+B, typing', 'stack', 3.4, 2),
      inv: N(4.8, 0, 'CommandBus\nexecute(cmd)', 'vio', 3.4, 2),
      doc: N(9.6, 0, 'Document\nreceiver', 'obj', 3.2, 2),
      c1: N(4.8, 4, 'Insert "Hi"', 'ref', 2.8, 1.6), c2: N(4.8, 6.2, 'Bold 0..2', 'ref', 2.8, 1.6), c3: N(4.8, 8.4, 'Delete 1', 'ref', 2.8, 1.6),
      stk: [0, 5.6, 'undo stack', 'zone', 3.2, 6.6],
    },
    code: `
interface Command { void execute(); void undo(); }

record Insert(Document doc, int at, String text) implements Command {
    public void execute() { doc.insert(at, text); }
    public void undo()    { doc.delete(at, text.length()); }
}
record Bold(Document doc, int from, int to) implements Command {
    public void execute() { doc.setBold(from, to, true); }
    public void undo()    { doc.setBold(from, to, false); }
}

final class CommandBus {
    private final Deque<Command> undo = new ArrayDeque<>(), redo = new ArrayDeque<>();
    void execute(Command c) { c.execute(); undo.push(c); redo.clear(); }
    void undo() { if (!undo.isEmpty()) { Command c = undo.pop(); c.undo(); redo.push(c); } }
    void redo() { if (!redo.isEmpty()) { Command c = redo.pop(); c.execute(); undo.push(c); } }
}

bus.execute(new Insert(doc, 0, "Hi"));
bus.execute(new Bold(doc, 0, 2));
bus.undo();                                   // Hi is no longer bold`,
    vt: 'document',
    steps: [
      { t: 'Requests as objects', k: 'concept', show: 'ui inv doc', e: 'ui>inv|new Insert(…)|ref;inv>doc|execute()|ref', hl: ['interface Command', 'record Insert'],
        p: 'Instead of the UI calling `doc.insert(...)` directly, it creates an `Insert` command object holding everything needed to perform **and reverse** the action, and hands it to an invoker.',
        v: { text: '""' } },
      { t: 'Execute and remember', k: 'code', show: 'ui inv doc c1 stk', e: 'ui>inv|Insert "Hi"|hot;inv>doc|insert|ok', mv: { c1: [0.2, 10.2] }, hot: 'c1', hl: ['void execute(Command c)', 'bus.execute(new Insert'],
        p: 'The bus runs the command, then pushes it on the **undo stack**. Because the command is an object, the bus can also log it, time it, or send it to another thread.',
        v: { text: '"Hi"', 'undo stack': 'Insert' } },
      { t: 'Stack another', k: 'code', show: 'ui inv doc c1 c2 stk', e: 'ui>inv|Bold 0..2|hot;inv>doc|setBold|ok', mv: { c1: [0.2, 10.2], c2: [0.2, 8.2] }, hot: 'c2', hl: ['record Bold', 'bus.execute(new Bold'],
        p: 'Bold is pushed on top. The stack now records the exact history of edits in order.',
        v: { text: '"**Hi**"', 'undo stack': 'Bold, Insert' } },
      { t: 'Undo pops and reverses', k: 'code', show: 'ui inv doc c1 c2 stk', e: 'ui>inv|Ctrl+Z|hot;inv>c2|undo()|bad;c2>doc|setBold(false)|bad', mv: { c1: [0.2, 10.2], c2: JU.at(4.8, 6.2) }, ks: { c2: 'ghost' }, hot: 'c2', hl: ['void undo()', 'bus.undo()'],
        p: 'Undo pops the latest command and calls its `undo()`. It moves to the redo stack, so Ctrl+Y can replay it. Running any new command clears redo, which is how every editor behaves.',
        v: { text: '"Hi"', 'undo stack': 'Insert', 'redo stack': 'Bold' } },
      { t: 'Beyond editors', k: 'interview', show: 'ui inv doc c1 c2 c3 stk', mv: { c1: [0.2, 10.2] }, ks: { c2: 'ref' },
        p: 'Commands show up in many LLD problems:\n\n- **Task schedulers and job queues**: `Runnable` is a command; `ExecutorService` is the invoker.\n- **Remote controls and smart homes**: buttons bound to command objects.\n- **Transactions and audit**: store commands to replay or reverse them.\n\nFor non-reversible actions (send email), use compensation instead of undo.',
        v: {} },
    ],
    tl: ['Command: wrap a request (and its undo) in an object.', 'Invoker executes, logs and stacks commands; receiver does the work.', 'Undo = pop and reverse; redo stack cleared on new command.', '`Runnable` + `ExecutorService` is command + invoker in the JDK.'],
    iq: [
      { q: 'How would you implement undo/redo in a text editor?', lvl: 'mid', a: 'Model each edit as a Command with `execute()` and `undo()` that stores what it needs to reverse itself. An invoker executes commands, pushes them on an undo stack and clears the redo stack. Undo pops, reverses and pushes onto redo; redo pops from redo, re-executes and pushes back on undo. For large documents, consider merging small commands (typing) or snapshots (memento).' },
    ],
    quiz: [
      { q: 'After execute A, execute B, undo, execute C — what is on the redo stack?', o: ['B', 'C', 'Nothing', 'A and B'], a: 2, x: 'Executing a new command clears redo history.' },
    ],
  });

  /* ------------------------------------------------------------ chain of responsibility */
  JU.lesson({
    id: 'chain', mod: 'patterns', title: 'Chain of responsibility',
    sub: 'Pass a request along a line of handlers until one deals with it, or each adds its part.',
    tags: 'chain of responsibility handler filter middleware approval logger',
    alt: 'An expense claim passes from a team lead to a manager to a director, each approving within their limit.',
    nodes: {
      req: N(0, 0, 'Expense claim\n₹ amount', 'acc', 3, 2),
      h1: N(4.4, 0, 'TeamLead\n≤ ₹5,000', 'obj', 3, 2), h2: N(8.8, 0, 'Manager\n≤ ₹50,000', 'obj', 3, 2), h3: N(13.2, 0, 'Director\n≤ ₹5,00,000', 'obj', 3.2, 2),
      rej: N(13.2, 4, 'rejected\nover all limits', 'bad', 3.2, 1.8),
      ok: N(6.6, 4, 'approved', 'ok', 2.8, 1.8),
    },
    code: `
abstract class Approver {
    private Approver next;
    Approver then(Approver next) { this.next = next; return next; }

    final Decision handle(Claim c) {
        if (canApprove(c)) return Decision.approved(getClass().getSimpleName());
        return next != null ? next.handle(c) : Decision.rejected("over every limit");
    }
    protected abstract boolean canApprove(Claim c);
}
final class TeamLead extends Approver { protected boolean canApprove(Claim c) { return c.rupees() <= 5_000; } }
final class Manager  extends Approver { protected boolean canApprove(Claim c) { return c.rupees() <= 50_000; } }
final class Director extends Approver { protected boolean canApprove(Claim c) { return c.rupees() <= 5_00_000; } }

Approver chain = new TeamLead();
chain.then(new Manager()).then(new Director());

chain.handle(new Claim(3_200));      // TeamLead
chain.handle(new Claim(42_000));     // Manager
chain.handle(new Claim(9_00_000));   // rejected`,
    vt: 'handle(claim)',
    steps: [
      { t: 'Build the chain', k: 'code', show: 'h1 h2 h3', e: 'h1>h2|next;h2>h3|next', hl: ['Approver chain = new TeamLead()', 'chain.then(new Manager())'],
        p: 'Each handler knows only **the next handler**. The sender talks to the first one and has no idea who will finally answer. Order and membership of the chain are configured in one place.',
        v: {} },
      { t: 'Small claim stops early', k: 'code', show: 'req h1 h2 h3 ok', e: 'req>h1|₹3,200|hot;h1>ok|canApprove|ok;h1>h2|next;h2>h3|next', ks: { h1: 'ok' }, hot: 'h1', hl: ['if (canApprove(c)) return', 'chain.handle(new Claim(3_200))'],
        p: '₹3,200 is within the team lead\'s limit, so the first handler approves and the request goes no further.',
        v: { claim: '₹3,200', 'approved by': 'TeamLead' } },
      { t: 'Bigger claim walks the chain', k: 'code', show: 'req h1 h2 h3 ok', e: 'req>h1|₹42,000|hot;h1>h2|pass on|hot;h2>ok|canApprove|ok;h2>h3|next', ks: { h1: 'obj', h2: 'ok' }, hot: 'h2', hl: ['return next != null ? next.handle(c)', 'chain.handle(new Claim(42_000))'],
        p: 'The team lead cannot approve ₹42,000, so it forwards to the manager, who can.',
        v: { claim: '₹42,000', 'approved by': 'Manager' } },
      { t: 'Nobody can: fall off the end', k: 'pitfall', show: 'req h1 h2 h3 rej', e: 'req>h1|₹9,00,000|hot;h1>h2|pass on|hot;h2>h3|pass on|hot;h3>rej|end of chain|bad', ks: { h2: 'obj', h3: 'warn' }, hot: 'rej', hl: ['Decision.rejected', 'chain.handle(new Claim(9_00_000))'],
        p: 'Always define what happens at the end of the chain: a default handler, a rejection, or an exception. A chain that silently returns `null` is a common bug.',
        v: { claim: '₹9,00,000', result: 'rejected' } },
      { t: 'The pipeline variant', k: 'interview', show: 'h1 h2 h3', e: 'h1>h2|then;h2>h3|then', ks: { h3: 'obj' }, lb: { h1: 'Auth\nfilter', h2: 'RateLimit\nfilter', h3: 'Logging\nfilter' },
        p: 'In the other common form, **every** handler does its part and passes the request on, and any one may stop it: servlet filters, Spring Security\'s filter chain, logging frameworks\' appender levels, and middleware in web frameworks.\n\nUse it for approval workflows, ATM cash dispensers (₹2000, ₹500, ₹100 notes) and request validation.',
        v: {} },
    ],
    tl: ['Chain of responsibility: handlers linked by `next`; sender knows only the first.', 'A handler either handles or forwards (or does its part and forwards).', 'Always define the end-of-chain behaviour.', 'Real uses: servlet/Spring Security filters, approvals, ATM note dispensing.'],
    iq: [
      { q: 'How would you design an ATM cash dispenser that uses the fewest notes?', lvl: 'mid', a: 'Chain of responsibility: handlers for ₹2000, ₹500, ₹200 and ₹100 in descending order. Each dispenses as many of its notes as the remaining amount and its stock allow, then passes the remainder to the next. If anything is left at the end, the request is rejected and nothing is dispensed (check feasibility before committing).' },
    ],
    quiz: [
      { q: 'Which of these is a chain of responsibility in Java web apps?', o: ['`HashMap`', 'Servlet `FilterChain`', '`StringBuilder`', '`Optional`'], a: 1, x: 'Each filter processes the request and calls `chain.doFilter` to pass it on.' },
    ],
  });

  /* ------------------------------------------------------------ adapter & facade */
  JU.lesson({
    id: 'adapter-facade', mod: 'patterns', title: 'Adapter & facade',
    sub: 'Adapter makes a mismatched interface fit; facade hides a messy subsystem behind one simple entry point.',
    tags: 'adapter facade wrapper legacy third party integration',
    alt: 'A legacy payment SDK is adapted to the app\'s Payments interface; then a checkout facade hides inventory, payment and shipping.',
    nodes: {
      app: N(0, 0, 'Checkout code\nwants Payments', 'stack', 3.6, 2),
      ifc: N(5, 0, '«interface»\nPayments', 'vio', 3.2, 2),
      ad: N(5, 4, 'PaytmAdapter\ntranslates', 'acc', 3.4, 2),
      sdk: N(10, 4, 'Legacy SDK\ndoTxn(paise, map)', 'warn', 3.8, 2),
      fac: N(0, 5.2, 'CheckoutFacade\nplaceOrder()', 'ok', 3.6, 2),
      inv: N(-1.2, 9.2, 'Inventory', 'obj', 2.8, 1.6), pay: N(2.8, 9.2, 'Payments', 'obj', 2.8, 1.6), shp: N(6.8, 9.2, 'Shipping', 'obj', 2.8, 1.6),
    },
    code: `
// Our interface
interface Payments { PaymentId charge(Money amount, String customerId); }

// Their API: different names, units and error style
final class LegacyPaytmSdk {
    Map<String, String> doTxn(long paise, Map<String, String> params) { /* "STATUS" -> "TXN_SUCCESS" */ }
}

// Adapter: implements ours, wraps theirs, translates both ways
final class PaytmAdapter implements Payments {
    private final LegacyPaytmSdk sdk;
    PaytmAdapter(LegacyPaytmSdk sdk) { this.sdk = sdk; }
    public PaymentId charge(Money amount, String customerId) {
        var res = sdk.doTxn(amount.paise(), Map.of("CUST_ID", customerId));
        if (!"TXN_SUCCESS".equals(res.get("STATUS"))) throw new PaymentFailed(res.get("RESPMSG"));
        return new PaymentId(res.get("TXNID"));
    }
}

// Facade: one simple call over several subsystems
final class CheckoutFacade {
    private final Inventory inventory; private final Payments payments; private final Shipping shipping;
    OrderId placeOrder(Cart cart, String customerId) {
        inventory.reserve(cart.items());
        PaymentId p = payments.charge(cart.total(), customerId);
        return shipping.schedule(cart, p);
    }
}`,
    vt: 'Translation',
    steps: [
      { t: 'Interfaces that do not fit', k: 'concept', show: 'app ifc sdk', e: 'app>ifc|charge(Money, id)|ref', hot: 'sdk', hl: ['interface Payments', 'final class LegacyPaytmSdk..doTxn'],
        p: 'Our code is written against a clean `Payments` interface. The provider\'s SDK speaks a different language: amounts in paise, string maps, status codes instead of exceptions. Rewriting either side is not an option.',
        v: { ours: 'Money, exceptions', theirs: 'paise, Map<String,String>' } },
      { t: 'Adapter in the middle', k: 'code', show: 'app ifc ad sdk', e: 'app>ifc|charge|ref;ad>ifc|implements|dash ok;ad>sdk|doTxn(paise, map)|hot', hot: 'ad', hl: ['final class PaytmAdapter implements Payments..return new PaymentId'],
        p: 'The adapter **implements our interface** and **wraps their object**. It converts rupees to paise, builds the map, and turns a failure status into an exception. The rest of the app never sees the SDK.\n\nJDK examples: `InputStreamReader` adapts bytes to chars; `Arrays.asList` adapts an array to a `List`.',
        v: { ours: 'Money, exceptions', theirs: 'paise, Map', adapter: 'translates both ways' } },
      { t: 'Swap providers cheaply', k: 'tip', show: 'app ifc ad sdk', e: 'app>ifc|charge|ref;ad>ifc|implements|dash ok;ad>sdk|doTxn|hot', lb: { ad: 'RazorpayAdapter\ntranslates', sdk: 'Razorpay SDK' },
        p: 'Moving to another provider means writing one new adapter. This is dependency inversion again: the interface is ours, adapters live at the edge. It also makes the SDK easy to fake in tests.',
        v: { change: '1 new adapter' } },
      { t: 'Facade: simplify a subsystem', k: 'code', show: 'fac inv pay shp', rm: 'app ifc ad sdk', e: 'fac>inv|reserve|ref;fac>pay|charge|ref;fac>shp|schedule|ref', hot: 'fac', hl: ['final class CheckoutFacade..return shipping.schedule'],
        p: 'Placing an order touches inventory, payments and shipping in the right order. A **facade** wraps that sequence in one method so controllers do not repeat it. Subsystems stay available for callers that need fine control.',
        v: { 'controller calls': '1 method' } },
      { t: 'Adapter, facade, decorator, proxy', k: 'interview', show: 'fac inv pay shp', e: 'fac>inv|reserve|ref;fac>pay|charge|ref;fac>shp|schedule|ref',
        p: 'All four wrap something. The difference is intent:\n\n- **Adapter**: changes the interface to the one the client expects.\n- **Facade**: offers a new, simpler interface over many objects.\n- **Decorator**: same interface, adds behaviour, stackable.\n- **Proxy**: same interface, controls access (lazy load, security, remote).',
        v: {} },
    ],
    tl: ['Adapter: implement the target interface, wrap the adaptee, translate.', 'Keep third-party SDKs behind adapters at the edge.', 'Facade: one simple entry point over several subsystems.', 'Adapter changes the interface; decorator and proxy keep it; facade creates a simpler one.'],
    iq: [
      { q: 'Adapter vs facade?', lvl: 'core', a: 'An adapter makes one existing class usable through a different interface that clients already expect. A facade defines a new, simpler interface over a group of classes to hide their complexity. Adapter is about compatibility; facade is about simplicity.' },
      { q: 'How do you integrate a third-party payment gateway in an LLD round?', lvl: 'mid', a: 'Define your own `PaymentGateway` interface in domain terms, implement one adapter per provider that translates units, requests and errors, choose the adapter through configuration or a factory, and keep provider-specific types out of the domain. Add idempotency keys and timeouts in the adapter.' },
    ],
    quiz: [
      { q: '`Arrays.asList(array)` is an example of…', o: ['Facade', 'Adapter', 'Command', 'Observer'], a: 1, x: 'It presents an array through the List interface.' },
    ],
  });
})();
