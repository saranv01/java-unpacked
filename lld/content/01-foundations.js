(function () {
  const N = JU.N;
  JU.mod({ id: 'foundations', n: '01', title: 'LLD Foundations', blurb: 'How a low-level design round is scored, how to turn requirements into classes, and the six relationships every class diagram is made of.' });

  /* ------------------------------------------------------------ the round */
  JU.lesson({
    id: 'lld-approach', mod: 'foundations', title: 'How an LLD round works',
    sub: 'A repeatable six-stage flow from a vague prompt to classes you can defend.',
    tags: 'machine coding interview approach requirements entities',
    alt: 'Six stages of a low-level design interview laid out as a pipeline, from requirements to extensibility.',
    nodes: {
      req: N(0, 0, 'Requirements\nask, then list', 'stack', 3.2, 2),
      ent: N(4.2, 0, 'Entities\nnouns → classes', 'obj', 3.2, 2),
      rel: N(8.4, 0, 'Relationships\nhas-a / is-a', 'obj', 3.2, 2),
      api: N(0, 4, 'APIs\nverbs → methods', 'ref', 3.2, 2),
      pat: N(4.2, 4, 'Patterns\nonly where they fit', 'vio', 3.4, 2),
      ext: N(8.4, 4, 'Follow-ups\nconcurrency, change', 'warn', 3.4, 2),
      big: N(4.2, 8, 'Over-engineered\n12 patterns, 0 code', 'bad', 3.6, 2),
    },
    code: `
// Prompt: "Design a library management system."

// 1. Requirements (agree these out loud before drawing anything)
//    - Members borrow and return books; max 5 loans, 14 days each
//    - A title can have many physical copies
//    - Late returns cost Rs 10 per day

// 2. Entities: the nouns
final class Member   { String id; String name; List<Loan> loans; }
final class Book     { String isbn; String title; }          // the title
final class BookCopy { String barcode; Book book; boolean onLoan; } // one physical copy
final class Loan     { BookCopy copy; Member member; LocalDate due; }

// 4. APIs: the verbs
interface LibraryService {
    Loan borrow(String memberId, String barcode);
    Money giveBack(String barcode);           // returns the late fee
    List<BookCopy> search(String titleQuery);
}`,
    vt: 'Interview clock',
    steps: [
      { t: 'What the round is testing', k: 'concept', show: 'req ent rel api pat ext',
        p: 'A low-level design (LLD) or machine-coding round asks you to model a small system as **classes, interfaces and methods**, usually in 45 to 90 minutes. It is not about servers or databases; that is system design.\n\nInterviewers score: clear requirements, sensible responsibilities, extensibility, correct use of OOP, and code that actually runs.',
        v: { length: '45–90 min', output: 'classes + working code' } },
      { t: 'Requirements first', k: 'tip', show: 'req ent rel api pat ext', hot: 'req', hl: ['1. Requirements..Late returns'],
        p: 'Spend the first 5 minutes asking questions and writing a short list of **functional** requirements (what it does) and a few **non-functional** ones (concurrency, scale of a single machine). Then say what is out of scope.\n\nA design built on guessed requirements is the most common way to fail.',
        n: 'Ask about limits and rules (max loans, fees, sizes). They become fields and validations later.', nt: 'tip',
        v: { '0–5 min': 'requirements' } },
      { t: 'Nouns become classes', k: 'code', show: 'req ent rel api pat ext', e: 'req>ent|nouns|ref', hot: 'ent', hl: ['2. Entities', 'final class Member..final class Loan'],
        p: 'Underline the nouns in your requirements: member, book, copy, loan, fee. Most become classes. Watch for the **title versus copy** split: one `Book` has many `BookCopy` objects. Missing it is a classic modelling mistake.',
        v: { '5–15 min': 'entities' } },
      { t: 'Relationships and verbs', k: 'concept', show: 'req ent rel api pat ext', e: 'req>ent|nouns;ent>rel|how they link|ref;rel>api|verbs|ref', hot: 'rel api', hl: ['4. APIs', 'Loan borrow', 'Money giveBack', 'search('],
        p: 'Decide who **owns** whom (a member has loans, a loan points at one copy) and what is a kind of what. Then turn the verbs into methods on the class that has the data to do the job: `borrow`, `giveBack`, `search`.',
        v: { '15–25 min': 'relationships + APIs' } },
      { t: 'Patterns where they fit', k: 'concept', show: 'req ent rel api pat ext', e: 'ent>rel;rel>api;api>pat|a reason, not a quota|hot', hot: 'pat',
        p: 'Reach for a pattern when a requirement asks for it: "fees may change" suggests a **strategy**, "notify members when a book is back" suggests **observer**. Name the pattern and the requirement it serves.',
        v: { '25–60 min': 'code the core flow' } },
      { t: 'The follow-ups', k: 'interview', show: 'req ent rel api pat ext', e: 'api>pat;pat>ext|then they ask|hot', hot: 'ext',
        p: 'Strong candidates finish the core flow and leave time for the questions that separate levels:\n\n- Two members borrow the last copy at the same time. What happens?\n- We add e-books. What changes?\n- Fees differ for students. Where does that rule live?',
        v: { 'last 10 min': 'follow-ups' } },
      { t: 'The opposite failure', k: 'pitfall', show: 'req ent rel api pat ext big', hot: 'big', ks: { pat: 'warn' },
        p: 'Drawing a dozen interfaces, factories and managers before writing one working method reads as **over-engineering**. Interviewers would rather see a simple design that runs and grows cleanly than a speculative one that does not run.',
        v: { rule: 'simple, running, extensible' } },
    ],
    tl: ['LLD = classes, interfaces, methods; system design = services and infrastructure.', 'Spend the first minutes on requirements and scope.', 'Nouns → classes, verbs → methods on the class that owns the data.', 'Use a pattern only when a requirement calls for it, and say which.', 'Leave time for concurrency and change-of-requirement follow-ups.'],
    iq: [
      { q: 'How do you approach a low-level design question?', lvl: 'core', a: 'Clarify functional and non-functional requirements and scope, identify entities from the nouns, define relationships and responsibilities, design the public APIs from the verbs, apply patterns where a requirement calls for flexibility, write the core flow, then discuss concurrency, extensibility and edge cases.' },
      { q: 'What is the difference between LLD and system design?', lvl: 'core', a: 'System design (HLD) is about services, data stores, scaling, caching and networks across machines. LLD is about the code inside one service: classes, interfaces, relationships, design patterns and thread safety.' },
    ],
    quiz: [
      { q: 'In a library system, why model both `Book` and `BookCopy`?', o: ['To use inheritance', 'One title has many physical copies, each loaned separately', 'Java needs two classes per table', 'For the singleton pattern'], a: 1, x: 'The title (ISBN, author) is shared; loans and availability belong to each physical copy.' },
    ],
  });

  /* ------------------------------------------------------------ UML relationships */
  JU.lesson({
    id: 'uml-relationships', mod: 'foundations', title: 'Class relationships & UML',
    sub: 'Association, aggregation, composition, inheritance, realization and dependency, with the Java that each one becomes.',
    tags: 'uml class diagram association aggregation composition inheritance realization dependency',
    alt: 'A small library model where each relationship type is drawn in turn between its classes.',
    nodes: {
      lib: N(0, 0, 'Library', 'stack', 3, 2),
      br: N(4.2, 0, 'Branch', 'obj', 3, 2),
      bk: N(8.4, 0, 'Book', 'obj', 3, 2),
      eb: N(8.4, 4, 'EBook\nextends Book', 'ref', 3.2, 2),
      lend: N(12.4, 4, '«interface»\nLendable', 'vio', 3.2, 2),
      mem: N(0, 4, 'Member', 'obj', 3, 2),
      svc: N(4.2, 8, 'FeeCalculator', 'warn', 3.2, 2),
      clk: N(0, 8, 'Clock', 'ghost', 2.8, 2),
    },
    code: `
// Composition: Library creates and owns its branches; no branch outlives it
final class Library {
    private final List<Branch> branches = new ArrayList<>();
    Branch openBranch(String city) { var b = new Branch(city); branches.add(b); return b; }
}

// Aggregation: a branch holds books it did not create; books can move branches
final class Branch {
    private final Set<Book> shelf = new HashSet<>();
    void stock(Book book) { shelf.add(book); }
}

// Association: a member knows the library they belong to (a plain reference)
final class Member { private final Library library; Member(Library l) { library = l; } }

// Inheritance (is-a) and realization (implements)
interface Lendable { Duration loanPeriod(); }
class Book implements Lendable { public Duration loanPeriod() { return Duration.ofDays(14); } }
class EBook extends Book       { @Override public Duration loanPeriod() { return Duration.ofDays(7); } }

// Dependency: used only inside a method, never stored
final class FeeCalculator {
    Money lateFee(LocalDate due, Clock clock) {
        long days = ChronoUnit.DAYS.between(due, LocalDate.now(clock));
        return Money.rupees(Math.max(0, days) * 10);
    }
}`,
    vt: 'UML notation',
    steps: [
      { t: 'Six arrows, that is all', k: 'concept', show: 'lib br bk eb lend mem svc clk',
        p: 'Every class diagram is built from six relationships. Knowing which one you mean, and saying it in an interview, shows you are thinking about **lifetimes and coupling**, not just drawing boxes.',
        v: {} },
      { t: 'Composition: owns, same lifetime', k: 'code', show: 'lib br bk eb lend mem svc clk', e: 'lib>br|composes ◆|hot', hot: 'lib br', hl: ['Composition', 'final class Library..Branch openBranch'],
        p: 'The **library creates** its branches and nobody else holds them. Delete the library and the branches go with it. In Java: the owner constructs the part and never hands out the only reference. UML draws a **filled diamond** on the owner side.',
        v: { composition: 'filled diamond ◆' } },
      { t: 'Aggregation: has, independent lifetime', k: 'code', show: 'lib br bk eb lend mem svc clk', e: 'lib>br|composes ◆;br>bk|aggregates ◇|ref', hot: 'br bk', hl: ['Aggregation', 'final class Branch..void stock'],
        p: 'A branch holds books, but the books were created elsewhere and can be moved to another branch. The whole uses the parts without owning their lifetime. UML: **hollow diamond**.\n\nIn practice interviewers care far more that you know the lifetime difference than the diamond shape.',
        v: { composition: '◆ owns', aggregation: '◇ holds' } },
      { t: 'Association: knows about', k: 'code', show: 'lib br bk eb lend mem svc clk', e: 'lib>br|◆;br>bk|◇;mem>lib|association|straight', hot: 'mem', hl: ['Association', 'final class Member'],
        p: 'A plain, long-lived reference between peers: a member belongs to a library. Neither owns the other. UML: a **solid line**, optionally with an arrow for direction and multiplicities like `1` and `*`.',
        v: { association: 'solid line' } },
      { t: 'Inheritance and realization', k: 'code', show: 'lib br bk eb lend mem svc clk', e: 'lib>br|◆;br>bk|◇;mem>lib|association|straight;eb>bk|extends|ok;bk>lend|implements|dash ok', hot: 'eb lend', hl: ['interface Lendable', 'class Book implements', 'class EBook extends Book'],
        p: '`EBook extends Book` is **inheritance** (is-a, solid line, hollow triangle). `Book implements Lendable` is **realization** (dashed line, hollow triangle): a class promises to fulfil an interface.\n\nPrefer realization of small interfaces; inheritance couples you to every detail of the parent.',
        v: { inheritance: 'solid ▷', realization: 'dashed ▷' } },
      { t: 'Dependency: uses for a moment', k: 'code', show: 'lib br bk eb lend mem svc clk', e: 'br>bk|◇;eb>bk|extends|ok;bk>lend|implements|dash ok;svc>clk|uses|dash', hot: 'svc clk', ks: { clk: 'obj' }, hl: ['Dependency', 'Money lateFee', 'LocalDate.now(clock)'],
        p: '`FeeCalculator` takes a `Clock` as a **parameter** and never stores it. That is a dependency: the weakest link, a dashed arrow. Passing `Clock` in instead of calling `LocalDate.now()` also makes the fee logic testable.',
        n: 'Weakest to strongest coupling: dependency → association → aggregation → composition → inheritance.', nt: 'interview',
        v: { dependency: 'dashed arrow' } },
    ],
    tl: ['Composition ◆: owner creates the part; same lifetime.', 'Aggregation ◇: holds parts it did not create.', 'Association: long-lived reference between peers.', 'Inheritance = is-a (solid ▷); realization = implements (dashed ▷).', 'Dependency: used in a method, not stored (dashed arrow).'],
    cs: `class Car { private final Engine engine = new Engine(); }   // composition
class Team { private final List<Player> players; }           // aggregation
void drive(Road road) { ... }                                 // dependency`,
    iq: [
      { q: 'What is the difference between aggregation and composition?', lvl: 'core', a: 'Both are has-a. In composition the whole owns the part and controls its lifetime: it creates it and the part does not exist without it (a house and its rooms). In aggregation the whole uses parts that live independently and may be shared (a team and its players).' },
      { q: 'How do these relationships show up in Java code?', lvl: 'mid', a: 'Composition: a private final field the class constructs itself. Aggregation and association: a field set from outside, through a constructor or setter. Inheritance: `extends`. Realization: `implements`. Dependency: a method parameter or local variable, never stored in a field.' },
    ],
    quiz: [
      { q: '`class Order { private final List<OrderLine> lines = new ArrayList<>(); }` where only Order creates lines. Which relationship?', o: ['Association', 'Aggregation', 'Composition', 'Dependency'], a: 2, x: 'Order creates and owns the lines; they have no life outside the order.' },
      { q: 'A method `void print(Printer p)` that only uses `p` inside the method is a…', o: ['Dependency', 'Composition', 'Realization', 'Aggregation'], a: 0, x: 'Used temporarily and not stored: the weakest relationship.' },
    ],
  });

  /* ------------------------------------------------------------ composition over inheritance */
  JU.lesson({
    id: 'composition-over-inheritance', mod: 'foundations', title: 'Composition over inheritance',
    sub: 'Why subclass hierarchies explode and how small collaborating objects fix it.',
    tags: 'composition inheritance fragile base class delegation',
    alt: 'A notifier class hierarchy growing a subclass per feature combination, then replaced by one notifier composed of a channel and wrappers.',
    nodes: {
      base: N(4.2, 0, 'Notifier', 'obj', 3, 2),
      em: N(0, 3.8, 'EmailNotifier', 'obj', 3.2, 1.8), sm: N(4.2, 3.8, 'SmsNotifier', 'obj', 3.2, 1.8), wa: N(8.4, 3.8, 'WhatsAppNotifier', 'obj', 3.4, 1.8),
      x1: N(0, 7, 'RetryingEmail…', 'bad', 3.2, 1.6), x2: N(4.2, 7, 'LoggedRetryingSms…', 'bad', 3.6, 1.6), x3: N(8.4, 7, 'RateLimitedWhatsApp…', 'bad', 3.6, 1.6),
      ch: N(4.2, 0, '«interface»\nChannel', 'vio', 3.2, 2),
      rt: N(9.2, 0, 'Retry\nwraps Channel', 'ok', 3, 1.8),
    },
    code: `
// Inheritance: one subclass per combination of behaviours
class Notifier { void send(String to, String msg) { /* ... */ } }
class EmailNotifier extends Notifier { /* ... */ }
class RetryingEmailNotifier extends EmailNotifier { /* ... */ }
class LoggedRetryingSmsNotifier extends RetryingSmsNotifier { /* ... */ }   // and so on

// Composition: small pieces, combined at run time
interface Channel { void send(String to, String msg); }
record Email(SmtpClient smtp) implements Channel { public void send(String to, String m) { smtp.mail(to, m); } }
record Sms(SmsGateway gw)     implements Channel { public void send(String to, String m) { gw.text(to, m); } }

record Retry(Channel inner, int attempts) implements Channel {
    public void send(String to, String msg) {
        for (int i = 1; ; i++) {
            try { inner.send(to, msg); return; }
            catch (RuntimeException e) { if (i == attempts) throw e; }
        }
    }
}

Channel channel = new Retry(new Sms(gateway), 3);   // pick behaviours, no new class
channel.send("+91-98xxxxxx10", "Your OTP is 4821");`,
    vt: 'Classes needed',
    steps: [
      { t: 'A reasonable start', k: 'concept', show: 'base em sm wa', e: 'em>base|extends;sm>base|extends;wa>base|extends',
        p: 'A `Notifier` base class with one subclass per channel looks clean at first: email, SMS, WhatsApp each override `send`.',
        v: { classes: '4' } },
      { t: 'Then features arrive', k: 'pitfall', show: 'base em sm wa x1 x2 x3', e: 'em>base;sm>base;wa>base;x1>em|extends|bad;x2>sm|extends|bad;x3>wa|extends|bad', hot: 'x1 x2 x3', hl: ['RetryingEmailNotifier', 'LoggedRetryingSmsNotifier'],
        p: 'Product asks for retries, logging and rate limits, in any combination, on any channel. With inheritance each combination is a new subclass: 3 channels × 2³ feature sets = **24 classes**, and a change to the base class ripples through all of them (the **fragile base class** problem).',
        v: { classes: '3 × 2³ = 24' } },
      { t: 'Split what varies', k: 'concept', show: 'ch em sm wa', rm: 'base x1 x2 x3', e: 'em>ch|implements|dash ok;sm>ch|implements|dash ok;wa>ch|implements|dash ok', ks: { em: 'ok', sm: 'ok', wa: 'ok' }, lb: { em: 'Email', sm: 'Sms', wa: 'WhatsApp' }, hl: ['interface Channel', 'record Email', 'record Sms'],
        p: 'Two things vary independently: **which channel** and **which extra behaviours**. Make the channel a small interface with one implementation per provider. Each one does exactly one job.',
        v: { classes: '3 channels' } },
      { t: 'Wrap to add behaviour', k: 'code', show: 'ch em sm wa rt', e: 'em>ch|implements|dash ok;sm>ch|implements|dash ok;wa>ch|implements|dash ok;rt>ch|wraps any|hot', hot: 'rt', hl: ['record Retry..throw e; }'],
        p: '`Retry` **is** a `Channel` and **has** a `Channel`. It adds behaviour, then delegates. Logging and rate limiting are two more wrappers. That is the decorator pattern, and it is composition at work.',
        v: { classes: '3 channels + 3 features = 6' } },
      { t: 'Combine at run time', k: 'code', show: 'ch em sm wa rt', e: 'rt>sm|Retry(Sms, 3)|hot', hot: 'rt sm', hl: ['Channel channel = new Retry', 'channel.send'],
        p: 'Any combination is now one line of wiring instead of a new class. Each piece can be unit-tested alone, and callers depend only on `Channel`.\n\nUse inheritance when there is a true, stable is-a relationship and you want to reuse behaviour (an `EBook` really is a `Book`). Use composition for everything that varies.',
        n: '"Favour object composition over class inheritance" is from the Gang of Four book (1994). Interviewers still ask it.', nt: 'interview',
        v: { classes: '6, any combination' } },
    ],
    tl: ['Inheritance multiplies classes when features combine.', 'Fragile base class: parent changes break children.', 'Find what varies and put it behind an interface.', 'Wrappers that implement and hold the interface add behaviour (decorator).', 'Keep inheritance for true, stable is-a relationships.'],
    iq: [
      { q: 'Why favour composition over inheritance?', lvl: 'core', a: 'Inheritance fixes behaviour at compile time, exposes parent internals to children and couples them to every parent change (fragile base class). Combining features through subclassing leads to class explosion. Composition lets you mix small objects behind interfaces at run time, test them alone, and change one without touching the others.' },
      { q: 'When is inheritance the right choice?', lvl: 'mid', a: 'When there is a genuine, stable is-a relationship that satisfies Liskov substitution and you want to reuse the parent\'s behaviour, often with the template method pattern. Even then, prefer abstract classes or sealed hierarchies you control over extending third-party concrete classes.' },
    ],
    quiz: [
      { q: 'You need email and SMS, each optionally with retry and logging. How many classes with the composition approach?', o: ['2', '4', '8', '16'], a: 1, x: 'Two channels plus two wrappers (Retry, Logging) combine freely.' },
    ],
  });
})();
