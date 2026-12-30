(function () {
  const N = JU.N;
  JU.mod({ id: 'core', n: '01', title: 'Spring Core', blurb: 'The container at the heart of Spring: inversion of control, dependency injection, how beans are declared, and what scope and lifecycle mean.' });

  /* ------------------------------------------------------------ IoC & DI */
  JU.lesson({
    id: 'ioc-di', mod: 'core', title: 'Inversion of control & dependency injection',
    sub: 'Stop creating your collaborators with `new`; let a container build the object graph and hand you what you need.',
    tags: 'ioc dependency injection container applicationcontext constructor injection',
    alt: 'Classes that create their own dependencies are replaced by a container that creates beans and injects them through constructors.',
    nodes: {
      ctl: N(0, 0, 'OrderController', 'obj', 3.4, 2),
      svc: N(4.6, 0, 'OrderService', 'obj', 3.2, 2),
      repo: N(9, 0, 'OrderRepository', 'obj', 3.4, 2),
      db: N(13.4, 0, 'DataSource', 'obj', 3, 2),
      ctx: N(4.6, 4.6, 'ApplicationContext\nthe container', 'stack', 4, 2.4),
      test: N(0, 4.6, 'unit test\nfake repository', 'ghost', 3.4, 2),
    },
    code: `
// Without a container: each class builds its own dependencies
class OrderService {
    private final OrderRepository repo = new JdbcOrderRepository(new HikariDataSource(config));
}

// With Spring: declare what you need, the container supplies it
@Service
public class OrderService {
    private final OrderRepository repo;

    public OrderService(OrderRepository repo) {    // constructor injection
        this.repo = repo;                           // (one constructor: no @Autowired needed)
    }

    public Order place(Order o) { return repo.save(o); }
}

@Repository
public class JdbcOrderRepository implements OrderRepository { /* uses an injected DataSource */ }

// Tests need no container at all
var service = new OrderService(new InMemoryOrderRepository());`,
    vt: 'Who creates what',
    steps: [
      { t: 'Classes build their own dependencies', k: 'pitfall', show: 'ctl svc repo db', e: 'ctl>svc|new|bad;svc>repo|new|bad;repo>db|new|bad', hl: ['class OrderService {', 'new JdbcOrderRepository'],
        p: 'Each class calls `new` on what it needs, and on what *that* needs. The controller ends up knowing how to configure a connection pool. Swapping the database or testing the service without one means editing the class.',
        v: { creates: 'every class, by hand' } },
      { t: 'Invert the control', k: 'concept', show: 'ctl svc repo db ctx', e: 'ctx>ctl|creates|ref;ctx>svc|creates|ref;ctx>repo|creates|ref;ctx>db|creates|ref', hot: 'ctx',
        p: '**Inversion of control**: your classes no longer control how their collaborators are created. A container, Spring\'s `ApplicationContext`, creates the objects (called **beans**), keeps them, and wires them together.\n\nYou describe *what* is needed; Spring decides *when* and *how* to build it.',
        v: { creates: 'the container' } },
      { t: 'Dependencies come in through the constructor', k: 'code', show: 'ctl svc repo db ctx', e: 'ctx>svc|new OrderService(repo)|hot;svc>repo|uses|ok', hot: 'svc', hl: ['@Service', 'public OrderService(OrderRepository repo)', 'this.repo = repo;'],
        p: '**Dependency injection** is how IoC is done: `OrderService` asks for an `OrderRepository` in its constructor. At startup Spring finds a bean of that type and passes it in. With a single constructor, no `@Autowired` is needed.\n\nThe field is `final`, so the object is complete and immutable from the moment it exists.',
        v: { creates: 'the container', 'OrderService gets': 'an OrderRepository bean' } },
      { t: 'Depend on interfaces', k: 'concept', show: 'ctl svc repo db ctx', e: 'ctl>svc|uses|ok;svc>repo|uses|ok;repo>db|uses|ok', ks: { ctl: 'ok', svc: 'ok', repo: 'ok' }, hl: ['implements OrderRepository'],
        p: '`OrderService` knows only the `OrderRepository` interface. Which implementation it gets (JDBC, JPA, in-memory) is the container\'s decision. That is the dependency inversion principle, with Spring doing the wiring.',
        v: { coupling: 'to interfaces only' } },
      { t: 'The payoff: plain tests', k: 'tip', show: 'svc repo ctx test', e: 'test>svc|new OrderService(fake)|hot', ks: { test: 'ok' }, hot: 'test', hl: ['var service = new OrderService'],
        p: 'Because dependencies arrive through the constructor, a unit test just calls `new` with a fake. No Spring, no database, milliseconds to run. Prefer **constructor injection** over field injection (`@Autowired` on a private field), which hides dependencies and needs reflection or a container to test.',
        n: 'Interview favourite: "Why constructor injection?" Required dependencies are explicit, fields can be final, and the class is testable without Spring.', nt: 'interview',
        v: { 'unit test needs': 'no container' } },
    ],
    tl: ['IoC: a container, not your code, creates and wires objects.', 'DI is the technique: dependencies are passed in, not created.', 'Spring\'s container is the `ApplicationContext`; its objects are beans.', 'Prefer constructor injection with final fields.', 'Depend on interfaces; tests pass fakes with plain `new`.'],
    iq: [
      { q: 'What is inversion of control and how does Spring implement it?', lvl: 'core', a: 'IoC means the framework, not your code, controls object creation and wiring. Spring\'s ApplicationContext reads your configuration (annotations, @Bean methods), creates beans, resolves their dependencies and injects them, usually through constructors.' },
      { q: 'Constructor, setter or field injection?', lvl: 'core', a: 'Constructor injection for required dependencies: explicit, allows final fields, fails fast at startup, easy to test. Setter injection for genuinely optional dependencies. Avoid field injection: it hides dependencies, prevents final fields and makes classes hard to use without a container.' },
    ],
    quiz: [
      { q: 'A class has one constructor taking two dependencies. What is needed for Spring to inject them?', o: ['@Autowired on the constructor', 'Nothing: a single constructor is used automatically', '@Inject on each parameter', 'A setter per dependency'], a: 1, x: 'Since Spring 4.3, a class with one constructor gets it used for injection without @Autowired.' },
    ],
  });

  /* ------------------------------------------------------------ declaring beans */
  JU.lesson({
    id: 'beans', mod: 'core', title: 'Declaring beans: @Component & @Bean',
    sub: 'Component scanning for your own classes, @Bean methods for everything else, and what happens when two beans fit.',
    tags: 'component scan stereotype service repository controller configuration bean qualifier primary',
    alt: 'Component scanning finds annotated classes, a configuration class adds a third-party bean, and a qualifier picks between two candidates.',
    nodes: {
      scan: N(0, 0, '@ComponentScan\ncom.shop.*', 'vio', 3.6, 2),
      c1: N(5, -1.6, '@RestController\nOrderController', 'obj', 3.6, 1.8), c2: N(5, 1.2, '@Service\nOrderService', 'obj', 3.6, 1.8), c3: N(5, 4, '@Repository\nOrderRepo', 'obj', 3.6, 1.8),
      cfg: N(0, 7.4, '@Configuration\nAppConfig', 'stack', 3.6, 2),
      bm: N(5, 7.4, '@Bean\nRestClient', 'ok', 3.4, 2),
      p1: N(10.2, 1.2, 'RazorpayGateway\n@Primary', 'ref', 3.6, 1.8), p2: N(10.2, 4, 'StripeGateway', 'ref', 3.4, 1.8),
    },
    code: `
// 1. Your own classes: annotate them, Spring finds them by scanning the package
@RestController class OrderController { /* ... */ }
@Service        class OrderService    { /* ... */ }
@Repository     class OrderRepo       { /* ... */ }

// 2. Classes you don't own (a library type): a @Bean factory method
@Configuration
class AppConfig {
    @Bean
    RestClient paymentsClient(RestClient.Builder builder) {
        return builder.baseUrl("https://api.example-payments.com").build();
    }
}

// 3. Two beans of one type: choose a default, or ask by name
interface PaymentGateway { void charge(Money m); }
@Primary @Component class RazorpayGateway implements PaymentGateway { /* ... */ }
@Component("stripe") class StripeGateway  implements PaymentGateway { /* ... */ }

@Service
class RefundService {
    RefundService(@Qualifier("stripe") PaymentGateway gateway) { /* ... */ }
}`,
    vt: 'Beans in the context',
    steps: [
      { t: 'Scanning finds your classes', k: 'concept', show: 'scan c1 c2 c3', e: 'scan>c1|found;scan>c2|found;scan>c3|found', hot: 'scan', hl: ['@RestController class', '@Service        class', '@Repository     class'],
        p: 'Spring Boot scans the package of your main class and everything below it. Any class marked with a stereotype annotation becomes a bean.\n\n`@Component` is the generic one; `@Service`, `@Repository` and `@Controller`/`@RestController` are specialisations that say what the class is for (and `@Repository` also translates database exceptions).',
        v: { beans: 'OrderController, OrderService, OrderRepo' } },
      { t: 'Wiring by type', k: 'code', show: 'scan c1 c2 c3', e: 'c1>c2|needs|ok;c2>c3|needs|ok', ks: { c1: 'ok', c2: 'ok', c3: 'ok' },
        p: 'When the controller\'s constructor asks for an `OrderService`, Spring looks for exactly one bean of that **type** and injects it. Startup fails fast with a clear error if there is none, or more than one.',
        v: { wiring: 'by type' } },
      { t: '@Bean for classes you do not own', k: 'code', show: 'cfg bm', rm: 'scan c1 c2 c3', e: 'cfg>bm|@Bean method|hot', hot: 'bm', hl: ['@Configuration', '@Bean', 'RestClient paymentsClient..return builder'],
        p: 'You cannot put `@Component` on a library class like `RestClient` or an `ObjectMapper` with custom settings. Instead, write a method in a `@Configuration` class that builds it and mark it `@Bean`. The return value becomes a bean; parameters are injected like constructor arguments.',
        v: { beans: '+ paymentsClient' } },
      { t: 'Two candidates: ambiguity', k: 'pitfall', show: 'c2 p1 p2', e: 'c2>p1|PaymentGateway?|bad;c2>p2|PaymentGateway?|bad', ks: { c2: 'warn' }, lb: { c2: 'RefundService\nneeds gateway', p1: 'RazorpayGateway' }, hl: ['interface PaymentGateway'],
        p: 'Two beans implement `PaymentGateway`. A constructor asking for one is ambiguous, and Spring stops at startup with `NoUniqueBeanDefinitionException`.',
        v: { error: 'NoUniqueBeanDefinitionException' } },
      { t: '@Primary and @Qualifier', k: 'code', show: 'c2 p1 p2', e: 'c2>p2|@Qualifier("stripe")|ok', ks: { c2: 'ok', p2: 'ok' }, lb: { c2: 'RefundService\nneeds gateway', p1: 'RazorpayGateway\n@Primary' }, hot: 'p2', hl: ['@Primary @Component class RazorpayGateway', '@Component("stripe")', '@Qualifier("stripe")'],
        p: '`@Primary` marks the default bean used when nothing more specific is asked for. `@Qualifier("name")` on a parameter asks for a specific bean by name. To use **all** of them (strategy pattern), inject `List<PaymentGateway>` or `Map<String, PaymentGateway>`.',
        v: { default: 'RazorpayGateway', 'RefundService gets': 'StripeGateway' } },
    ],
    tl: ['Stereotypes (`@Component`, `@Service`, `@Repository`, `@RestController`) + scanning create beans.', 'Boot scans the main class\'s package and sub-packages.', '`@Bean` methods in `@Configuration` classes create beans for library types.', 'Injection is by type; ambiguity fails at startup.', '`@Primary` sets a default; `@Qualifier` picks by name; inject a List to get all.'],
    iq: [
      { q: '@Component vs @Bean?', lvl: 'core', a: '@Component goes on your own class and is picked up by component scanning. @Bean goes on a method in a @Configuration class and registers whatever the method returns, which is how you create beans from third-party classes or with custom construction logic.' },
      { q: 'What happens if two beans match an injection point?', lvl: 'mid', a: 'Startup fails with NoUniqueBeanDefinitionException unless one is marked @Primary, the injection point uses @Qualifier, the parameter name matches a bean name, or you inject a collection of all matching beans.' },
    ],
    quiz: [
      { q: 'Your main class is in `com.shop`. A `@Service` lives in `com.billing`. What happens by default?', o: ['It is found anyway', 'It is not scanned, so it is not a bean', 'Startup fails', 'It becomes a prototype bean'], a: 1, x: 'Scanning starts at the main class\'s package; `com.billing` is outside it unless you add it.' },
    ],
  });

  /* ------------------------------------------------------------ scopes & lifecycle */
  JU.lesson({
    id: 'scopes-lifecycle', mod: 'core', title: 'Bean scopes & lifecycle',
    sub: 'Singletons by default, what that means for state, and the steps a bean goes through from creation to shutdown.',
    tags: 'bean scope singleton prototype request lifecycle postconstruct predestroy thread safety',
    alt: 'A bean moves through instantiation, injection, initialisation, proxying, use and destruction; one singleton instance is shared by many request threads.',
    nodes: {
      s1: N(0, 0, '1 instantiate\nconstructor', 'obj', 3.2, 1.8), s2: N(4, 0, '2 inject\ndependencies', 'obj', 3.2, 1.8), s3: N(8, 0, '3 init\n@PostConstruct', 'obj', 3.2, 1.8),
      s4: N(12, 0, '4 proxy?\nAOP, @Transactional', 'obj', 3.6, 1.8), s5: N(12, 3.6, '5 ready\nin use', 'ok', 3.2, 1.8), s6: N(8, 3.6, '6 destroy\n@PreDestroy', 'obj', 3.2, 1.8),
      bean: N(4, 7.6, 'PriceService\none instance', 'stack', 3.4, 2),
      t1: N(-0.6, 11, 'thread 1', 'ref', 3.2, 1.6), t2: N(4, 11, 'thread 2', 'ref', 3.2, 1.6), t3: N(8.6, 11, 'thread 3', 'ref', 3.2, 1.6),
    },
    code: `
@Service                                  // scope: singleton (the default)
public class PriceService {
    private final RatesClient rates;
    private Map<String, BigDecimal> cache;                // shared by every thread!

    public PriceService(RatesClient rates) { this.rates = rates; }

    @PostConstruct
    void warmUp() { cache = new ConcurrentHashMap<>(rates.loadAll()); }   // after injection

    @PreDestroy
    void close() { cache.clear(); }                       // on context shutdown

    public BigDecimal price(String sku) { return cache.get(sku); }
}

@Component
@Scope("prototype")                       // a new instance every time it is requested
class ReportBuilder { private final StringBuilder sb = new StringBuilder(); }

@Component
@RequestScope                             // one instance per HTTP request
class RequestContext { String userId; }`,
    vt: 'Bean',
    steps: [
      { t: 'Created, then injected', k: 'concept', show: 's1 s2 s3 s4 s5 s6', e: 's1>s2', hot: 's1 s2', hl: ['public PriceService(RatesClient rates)'],
        p: 'At startup the container calls the constructor (with constructor injection, dependencies arrive here), then fills any setter or field injection points.',
        v: { step: 'constructed + injected' } },
      { t: 'Initialised', k: 'code', show: 's1 s2 s3 s4 s5 s6', e: 's1>s2;s2>s3|then|hot', hot: 's3', hl: ['@PostConstruct', 'void warmUp()'],
        p: '`@PostConstruct` runs once all dependencies are set: the place for warm-up work like loading a cache. Do not do this in the constructor if it needs injected setters or fields.',
        v: { step: '@PostConstruct done' } },
      { t: 'Maybe wrapped in a proxy', k: 'deep', show: 's1 s2 s3 s4 s5 s6', e: 's1>s2;s2>s3;s3>s4|then|hot;s4>s5|ready|ok', hot: 's4',
        p: 'If the bean needs cross-cutting behaviour (`@Transactional`, `@Async`, `@Cacheable`, security), Spring wraps it in a **proxy** and injects the proxy into other beans. The proxy adds the behaviour around your method calls. This is why those annotations only work on calls that go through the bean from outside.',
        v: { step: 'proxied if needed → ready' } },
      { t: 'Destroyed on shutdown', k: 'code', show: 's1 s2 s3 s4 s5 s6', e: 's1>s2;s2>s3;s3>s4;s4>s5|ready|ok;s5>s6|context closes|ref', hot: 's6', hl: ['@PreDestroy', 'void close()'],
        p: 'When the application context closes, singleton beans get their `@PreDestroy` callbacks: close pools, flush buffers. Prototype beans are **not** destroyed by Spring; whoever asked for them owns them.',
        v: { step: '@PreDestroy' } },
      { t: 'Singleton means shared', k: 'pitfall', show: 'bean t1 t2 t3', rm: 's1 s2 s3 s4 s5 s6', e: 't1>bean|price()|ref;t2>bean|price()|ref;t3>bean|price()|ref', hot: 'bean', hl: ['@Service                                  // scope', 'private Map<String, BigDecimal> cache'],
        p: 'The default scope is **singleton**: one instance per container, used by every request thread at the same time. So keep beans **stateless**, or make any shared state thread-safe (here a `ConcurrentHashMap`, written once at startup).\n\nA field like `private String currentUser` in a singleton is a bug: requests overwrite each other.',
        v: { instances: '1', threads: 'many at once' } },
      { t: 'Other scopes', k: 'concept', show: 'bean t1 t2 t3', e: 't1>bean;t2>bean;t3>bean', lb: { bean: 'RequestContext\none per request' }, ks: { bean: 'vio' }, hl: ['@Scope("prototype")', '@RequestScope'],
        p: '- **prototype**: a new instance on every lookup or injection.\n- **request** / **session**: one per HTTP request or user session (web apps).\n\nInjecting a request-scoped bean into a singleton works because Spring injects a proxy that looks up the current request\'s instance on each call.',
        v: { singleton: '1 per container', prototype: 'new each time', request: '1 per HTTP request' } },
    ],
    tl: ['Lifecycle: construct → inject → `@PostConstruct` → proxy (if needed) → use → `@PreDestroy`.', 'Default scope is singleton: one shared instance.', 'Singleton beans must be stateless or thread-safe.', 'Prototype: new instance each time; Spring does not destroy it.', 'Request/session scopes are injected into singletons via proxies.'],
    iq: [
      { q: 'Are Spring singleton beans thread-safe?', lvl: 'mid', a: 'Not automatically. Singleton means one shared instance per container, used concurrently by all request threads. They are safe only if stateless or if their mutable state is thread-safe. Per-request data belongs in method parameters, local variables or request-scoped beans.' },
      { q: 'Describe the bean lifecycle.', lvl: 'core', a: 'The container instantiates the bean, injects dependencies, runs aware callbacks and BeanPostProcessors, calls @PostConstruct (or afterPropertiesSet / init-method), may wrap it in an AOP proxy, puts it in service, and on context shutdown calls @PreDestroy for singletons.' },
    ],
    quiz: [
      { q: 'A singleton bean has a field `int counter` incremented on every request. What is the problem?', o: ['Nothing', 'Each request gets its own counter', 'Concurrent requests race on one shared field', 'Spring resets it per request'], a: 2, x: 'One instance is shared by all threads, so the increments race.' },
    ],
  });
})();
