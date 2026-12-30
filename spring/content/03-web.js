(function () {
  const N = JU.N;
  JU.mod({ id: 'web', n: '03', title: 'Web & Data', blurb: 'Building a small REST API: how a request reaches your controller, writing endpoints, handling errors, talking to a database with Spring Data JPA, and transactions.' });

  /* ------------------------------------------------------------ request flow */
  JU.lesson({
    id: 'request-flow', mod: 'web', title: 'How a request reaches your controller',
    sub: 'Follow GET /orders/42 from the socket through Tomcat, filters and the DispatcherServlet to your method and back as JSON.',
    tags: 'dispatcherservlet request lifecycle tomcat filter handler mapping message converter jackson',
    alt: 'An HTTP request passes through Tomcat, a filter chain and the DispatcherServlet, which finds the controller method and converts its return value to JSON.',
    nodes: {
      cl: N(-4.4, 0, 'client\nGET /orders/42', 'acc', 3.4, 2),
      tc: N(0, 0, 'Tomcat\nthread from pool', 'stack', 3.4, 2),
      fl: N(4.4, 0, 'Filters\nsecurity, logging', 'obj', 3.4, 2),
      ds: N(8.8, 0, 'DispatcherServlet\nfront controller', 'vio', 3.8, 2.2),
      hm: N(8.8, 4.2, 'HandlerMapping\nfind the method', 'obj', 3.6, 2),
      ctl: N(13.6, 4.2, 'OrderController\nget(42)', 'ok', 3.6, 2),
      mc: N(13.6, 0, 'Jackson converter\nobject → JSON', 'ref', 3.8, 2),
    },
    code: `
@RestController                       // = @Controller + @ResponseBody on every method
@RequestMapping("/orders")
class OrderController {
    private final OrderService orders;
    OrderController(OrderService orders) { this.orders = orders; }

    @GetMapping("/{id}")
    OrderDto get(@PathVariable long id) {
        return orders.find(id);               // a plain Java object...
    }
}

record OrderDto(long id, String status, BigDecimal total) {}

// ...arrives at the client as:
// HTTP/1.1 200 OK
// Content-Type: application/json
// {"id":42,"status":"PAID","total":640.00}`,
    vt: 'GET /orders/42',
    steps: [
      { t: 'Tomcat accepts the request', k: 'concept', show: 'cl tc fl ds hm ctl mc', e: 'cl>tc|HTTP|hot', hot: 'tc',
        p: 'The embedded Tomcat accepts the connection and hands the request to a **worker thread** from its pool (200 by default). That one thread carries the request all the way through your code and back, which is why singleton beans must be thread-safe.',
        v: { thread: 'http-nio-8080-exec-7' } },
      { t: 'Filters run first', k: 'concept', show: 'cl tc fl ds hm ctl mc', e: 'cl>tc|HTTP;tc>fl|doFilter|hot', hot: 'fl',
        p: 'Servlet **filters** wrap every request: Spring Security\'s filter chain checks authentication here, others add logging, CORS headers or request IDs. Any filter can reject the request before it reaches Spring MVC.',
        v: { thread: 'exec-7', security: 'authenticated' } },
      { t: 'One front controller', k: 'concept', show: 'cl tc fl ds hm ctl mc', e: 'tc>fl;fl>ds|service()|hot;ds>hm|who handles GET /orders/{id}?|ref', hot: 'ds hm', hl: ['@RequestMapping("/orders")', '@GetMapping("/{id}")'],
        p: 'Every request goes to a single servlet, the **DispatcherServlet** (the front controller pattern). It asks the **HandlerMapping** which method matches the path and HTTP verb; the mappings were collected from `@RequestMapping`/`@GetMapping` at startup.',
        v: { handler: 'OrderController.get(long)' } },
      { t: 'Arguments in, your method runs', k: 'code', show: 'cl tc fl ds hm ctl mc', e: 'ds>hm|found|ok;hm>ctl|invoke get(42)|hot', hot: 'ctl', hl: ['OrderDto get(@PathVariable long id)', 'return orders.find(id);'],
        p: 'Spring resolves the method\'s parameters: `@PathVariable` from the URL, `@RequestParam` from the query string, `@RequestBody` by parsing JSON. Then it calls your method, which just returns a Java object.',
        v: { id: '42', returned: 'OrderDto' } },
      { t: 'Object out as JSON', k: 'code', show: 'cl tc fl ds hm ctl mc', e: 'ctl>mc|OrderDto|ref;mc>ds|JSON bytes|ok;ds>cl|200 OK|ok', ks: { cl: 'ok' }, hot: 'mc', hl: ['@RestController', 'record OrderDto', '{"id":42'],
        p: 'Because the class is a `@RestController`, the return value is written to the response body by an **HttpMessageConverter**; for JSON that is Jackson, which turns the record\'s components into fields. Status defaults to 200.',
        n: 'Asked to "explain the Spring MVC request flow"? Name these five: Tomcat thread, filters, DispatcherServlet, HandlerMapping + controller, message converter.', nt: 'interview',
        v: { status: '200', body: '{"id":42,"status":"PAID","total":640.00}' } },
    ],
    tl: ['One Tomcat worker thread carries the request end to end.', 'Filters (security, logging) run before Spring MVC.', 'DispatcherServlet is the front controller; HandlerMapping finds the method.', 'Argument resolvers fill `@PathVariable`, `@RequestParam`, `@RequestBody`.', 'Message converters (Jackson) turn return values into JSON.'],
    iq: [
      { q: 'Explain the Spring MVC request lifecycle.', lvl: 'core', a: 'The servlet container assigns a thread, servlet filters run (including Spring Security), the DispatcherServlet receives the request, a HandlerMapping finds the matching controller method, argument resolvers bind path variables, parameters and the body, the method runs, and for @RestController the return value is serialised by an HttpMessageConverter such as Jackson. Exceptions go to exception resolvers like @ControllerAdvice.' },
      { q: '@Controller vs @RestController?', lvl: 'core', a: '@RestController is @Controller plus @ResponseBody: return values are written directly to the response body (usually JSON). A plain @Controller returns view names to be rendered by a template engine unless a method is annotated with @ResponseBody.' },
    ],
    quiz: [
      { q: 'Which component decides which controller method handles a request?', o: ['Tomcat', 'HandlerMapping', 'Jackson', 'The filter chain'], a: 1, x: 'The DispatcherServlet asks HandlerMappings, built from @RequestMapping metadata.' },
    ],
  });

  /* ------------------------------------------------------------ REST controller */
  JU.lesson({
    id: 'rest-api', mod: 'web', title: 'Building a REST API',
    sub: 'CRUD endpoints with the right verbs and status codes, request validation, and DTOs instead of entities.',
    tags: 'rest controller getmapping postmapping requestbody valid responseentity status code dto',
    alt: 'Clients call GET, POST, PUT and DELETE on /orders; the controller validates input, calls the service and returns DTOs with proper status codes.',
    nodes: {
      g: N(0, -1.8, 'GET /orders/42', 'ref', 3.4, 1.6), p: N(0, 0.6, 'POST /orders', 'acc', 3.4, 1.6), u: N(0, 3, 'PUT /orders/42', 'ref', 3.4, 1.6), d: N(0, 5.4, 'DELETE /orders/42', 'ref', 3.4, 1.6),
      ctl: N(5, 1.2, 'OrderController', 'stack', 3.6, 2.2),
      val: N(5, 5.6, '@Valid\nbean validation', 'warn', 3.4, 2),
      svc: N(10, 1.2, 'OrderService', 'obj', 3.2, 2),
      res: N(10, 5.6, '201 Created\nLocation: /orders/43', 'ok', 3.8, 2),
      bad: N(10, 9.2, '400 Bad Request\nqty must be ≥ 1', 'bad', 3.6, 1.8),
    },
    code: `
record CreateOrder(@NotBlank String sku, @Min(1) int qty) {}       // request DTO
record OrderDto(long id, String sku, int qty, String status) {}    // response DTO

@RestController
@RequestMapping("/orders")
class OrderController {
    private final OrderService orders;
    OrderController(OrderService orders) { this.orders = orders; }

    @GetMapping("/{id}")
    OrderDto get(@PathVariable long id) { return orders.find(id); }

    @PostMapping
    ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrder req) {
        OrderDto created = orders.create(req);
        return ResponseEntity.created(URI.create("/orders/" + created.id())).body(created);   // 201
    }

    @PutMapping("/{id}")
    OrderDto update(@PathVariable long id, @Valid @RequestBody CreateOrder req) { return orders.update(id, req); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)                                                  // 204
    void delete(@PathVariable long id) { orders.delete(id); }
}`,
    vt: 'Response',
    steps: [
      { t: 'Resources and verbs', k: 'concept', show: 'g p u d ctl', e: 'g>ctl|read;p>ctl|create;u>ctl|replace;d>ctl|remove', hl: ['@GetMapping("/{id}")', '@PostMapping', '@PutMapping("/{id}")', '@DeleteMapping("/{id}")'],
        p: 'REST models **resources** (`/orders`, `/orders/42`) and uses HTTP verbs for actions: GET reads, POST creates, PUT replaces, PATCH changes part, DELETE removes. GET, PUT and DELETE are idempotent: repeating them has the same effect as doing them once.',
        v: {} },
      { t: 'DTOs, not entities', k: 'tip', show: 'g p u d ctl', e: 'p>ctl|CreateOrder JSON|hot', hot: 'p', hl: ['record CreateOrder', 'record OrderDto'],
        p: 'Accept and return small **records** shaped for the API, not your JPA entities. Entities expose internal fields, can trigger lazy-loading errors during JSON serialisation, and couple your database schema to your public API.',
        v: { request: '{"sku":"MUG-01","qty":2}' } },
      { t: 'Validate at the edge', k: 'code', show: 'g p u d ctl val bad', e: 'p>ctl|qty: 0|hot;ctl>val|@Valid|ref;val>bad|fails|bad', ks: { val: 'bad' }, hot: 'bad', hl: ['@NotBlank String sku, @Min(1) int qty', '@Valid @RequestBody CreateOrder req'],
        p: 'With `spring-boot-starter-validation`, `@Valid` checks the annotations on the record before your method runs. `qty: 0` breaks `@Min(1)`, so Spring answers **400 Bad Request** and your code never sees invalid input.',
        v: { status: '400', error: 'qty must be greater than or equal to 1' } },
      { t: 'Create returns 201 and a location', k: 'code', show: 'g p u d ctl val svc res', e: 'p>ctl|qty: 2|hot;ctl>val|@Valid|ok;ctl>svc|create|ref;ctl>res|ResponseEntity|ok', ks: { val: 'ok' }, hot: 'res', hl: ['ResponseEntity<OrderDto> create', 'ResponseEntity.created('],
        p: '`ResponseEntity` lets you set the status and headers. A successful create returns **201 Created** with a `Location` header pointing at the new resource. Delete returns **204 No Content** via `@ResponseStatus`.',
        v: { status: '201', Location: '/orders/43' } },
      { t: 'Status codes worth knowing', k: 'interview', show: 'g p u d ctl svc res bad', e: 'ctl>svc|delegates|ref', ks: { val: 'ok' },
        p: '- **200** OK, **201** Created, **204** No Content\n- **400** invalid input, **401** not logged in, **403** not allowed, **404** not found, **409** conflict\n- **500** a bug on the server\n\nKeep controllers thin: map HTTP to calls on a service, and put business rules in the service.',
        v: {} },
    ],
    tl: ['Resources + verbs: GET read, POST create, PUT replace, DELETE remove.', 'Use request/response DTO records, not entities.', '`@Valid` + bean validation rejects bad input with 400.', '`ResponseEntity` for status and headers: 201 + Location on create, 204 on delete.', 'Thin controllers; business logic in services.'],
    iq: [
      { q: 'PUT vs POST vs PATCH?', lvl: 'core', a: 'POST creates a new resource (server assigns the id) and is not idempotent. PUT replaces the resource at a known URL and is idempotent. PATCH applies a partial update. GET and DELETE are idempotent too.' },
      { q: 'Why not return JPA entities from controllers?', lvl: 'mid', a: 'It leaks internal fields and schema into the API, risks LazyInitializationException or huge object graphs during serialisation, creates bidirectional-relationship loops, and lets clients mass-assign fields. DTOs give a stable, explicit contract.' },
    ],
    quiz: [
      { q: 'What status should a successful POST that creates a resource return?', o: ['200 OK', '201 Created', '204 No Content', '302 Found'], a: 1, x: '201 with a Location header pointing at the new resource.' },
    ],
  });

  /* ------------------------------------------------------------ errors */
  JU.lesson({
    id: 'error-handling', mod: 'web', title: 'Errors & @RestControllerAdvice',
    sub: 'Turn exceptions into clean, consistent HTTP errors in one place instead of try/catch in every controller.',
    tags: 'exception handling controlleradvice restcontrolleradvice exceptionhandler problemdetail 404',
    alt: 'An exception thrown in the service travels up past the controller to a global advice class, which turns it into a 404 problem response.',
    nodes: {
      ctl: N(0, 0, 'OrderController\nget(99)', 'stack', 3.6, 2),
      svc: N(5, 0, 'OrderService\nfind(99)', 'obj', 3.4, 2),
      ex: N(10, 0, 'OrderNotFound\nexception', 'bad', 3.4, 2),
      adv: N(5, 4.4, '@RestControllerAdvice\nApiErrors', 'vio', 4, 2.2),
      out: N(10.6, 4.4, '404 Not Found\nProblemDetail JSON', 'warn', 3.8, 2),
      try: N(0, 4.4, 'try/catch in\nevery controller', 'ghost', 3.4, 2),
    },
    code: `
class OrderNotFoundException extends RuntimeException {
    OrderNotFoundException(long id) { super("Order " + id + " not found"); }
}

@Service
class OrderService {
    OrderDto find(long id) {
        return repo.findById(id).map(this::toDto).orElseThrow(() -> new OrderNotFoundException(id));
    }
}

@RestControllerAdvice                         // applies to every controller
class ApiErrors {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }
}

// Response body (RFC 9457 problem details):
// {"type":"about:blank","title":"Not Found","status":404,"detail":"Order 99 not found","instance":"/orders/99"}`,
    vt: 'GET /orders/99',
    steps: [
      { t: 'Throw where the problem is known', k: 'code', show: 'ctl svc ex', e: 'ctl>svc|find(99)|ref;svc>ex|orElseThrow|bad', hot: 'ex', hl: ['class OrderNotFoundException', 'orElseThrow(() -> new OrderNotFoundException(id))'],
        p: 'The service is the layer that knows an order is missing, so it throws a meaningful exception. It does not know or care about HTTP status codes.',
        v: { thrown: 'OrderNotFoundException' } },
      { t: 'Not try/catch everywhere', k: 'pitfall', show: 'ctl svc ex try', e: 'ctl>try|duplicate handling|bad', hot: 'try', ks: { try: 'bad' },
        p: 'Catching in every controller method repeats the same mapping code, and each one formats errors slightly differently. Uncaught, Spring would answer 500, which is wrong: the client asked for something that does not exist.',
        v: { 'without handling': '500 Internal Server Error' } },
      { t: 'One global advice', k: 'code', show: 'ctl svc ex adv', rm: 'try', e: 'svc>ex|throws|bad;ex>adv|propagates past controller|hot', hot: 'adv', hl: ['@RestControllerAdvice', '@ExceptionHandler(OrderNotFoundException.class)'],
        p: 'The exception propagates out of the controller to the DispatcherServlet, which looks for a matching `@ExceptionHandler`, first on the controller, then in any `@RestControllerAdvice` class. One class handles errors for the whole API.',
        v: { handler: 'ApiErrors.notFound' } },
      { t: 'A standard error body', k: 'code', show: 'ctl svc ex adv out', e: 'svc>ex|throws|bad;ex>adv|propagates|hot;adv>out|ProblemDetail|ok', hot: 'out', hl: ['ProblemDetail notFound', 'ProblemDetail.forStatusAndDetail', '{"type":"about:blank"'],
        p: 'Return a `ProblemDetail` (Spring 6 / Boot 3) and the client gets a **404** with a standard JSON shape (RFC 9457): title, status, detail, instance. Clients can handle every error the same way.\n\nAdd handlers for validation errors (400), conflicts (409) and a catch-all that logs and returns 500 without leaking stack traces.',
        v: { status: '404', detail: 'Order 99 not found' } },
    ],
    tl: ['Services throw meaningful exceptions; they do not pick HTTP codes.', '`@RestControllerAdvice` + `@ExceptionHandler` map exceptions to responses globally.', 'Return `ProblemDetail` for a standard error body (RFC 9457).', 'Unhandled exceptions become 500: map expected ones (404, 400, 409).', 'Never leak stack traces to clients.'],
    iq: [
      { q: 'How do you handle exceptions globally in Spring MVC?', lvl: 'core', a: 'Define a @RestControllerAdvice (or @ControllerAdvice) class with @ExceptionHandler methods for specific exception types. Each returns a response, such as a ProblemDetail or ResponseEntity with the right status. Spring routes any exception thrown from a controller to the most specific matching handler.' },
    ],
    quiz: [
      { q: 'A service throws a custom exception and no handler exists. What does the client get by default?', o: ['404', '400', '500', '200 with an empty body'], a: 2, x: 'Unhandled exceptions become 500 Internal Server Error.' },
    ],
  });

  /* ------------------------------------------------------------ layers & JPA */
  JU.lesson({
    id: 'layers-jpa', mod: 'web', title: 'Layers & Spring Data JPA',
    sub: 'Controller, service, repository: who does what, and how an interface becomes a working repository.',
    tags: 'layered architecture service repository spring data jpa entity jparepository derived query hibernate',
    alt: 'A controller calls a service, which calls a JpaRepository interface that Spring implements with Hibernate to run SQL against the database.',
    nodes: {
      ctl: N(0, 0, 'Controller\nHTTP ↔ DTO', 'stack', 3.4, 2),
      svc: N(4.6, 0, 'Service\nbusiness rules', 'obj', 3.4, 2),
      rep: N(9.2, 0, 'OrderRepository\ninterface only', 'vio', 3.6, 2),
      impl: N(9.2, 4.2, 'proxy impl\ngenerated by Spring', 'ref', 3.6, 2),
      hib: N(13.8, 4.2, 'Hibernate\nJPA provider', 'obj', 3.2, 2),
      db: N(13.8, 0, 'PostgreSQL', 'warn', 3, 2),
      ent: N(4.6, 4.2, '@Entity Order\nmapped to table', 'ok', 3.6, 2),
    },
    code: `
@Entity
@Table(name = "orders")
class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) Long id;
    String sku;
    int qty;
    @Enumerated(EnumType.STRING) Status status;
    protected Order() {}                                 // JPA needs a no-arg constructor
}

interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStatus(Status status);            // query derived from the method name
    @Query("select o from Order o where o.qty > :min")
    List<Order> bigOrders(int min);
}

@Service
class OrderService {
    private final OrderRepository repo;
    OrderService(OrderRepository repo) { this.repo = repo; }

    List<OrderDto> pending() {
        return repo.findByStatus(Status.PENDING).stream().map(OrderDto::from).toList();
    }
}

// application.yml:  spring.datasource.url / username / password, spring.jpa.hibernate.ddl-auto=validate`,
    vt: 'findByStatus(PENDING)',
    steps: [
      { t: 'Three layers, three jobs', k: 'concept', show: 'ctl svc rep', e: 'ctl>svc|calls|ref;svc>rep|calls|ref',
        p: '- **Controller**: HTTP in and out, validation, DTO mapping. No business rules.\n- **Service**: business rules and transactions. No HTTP, no SQL.\n- **Repository**: loading and saving data.\n\nEach layer only calls the one below it, so a rule lives in exactly one place.',
        v: {} },
      { t: 'An entity maps a table', k: 'code', show: 'ctl svc rep ent db', e: 'ent>db|orders table|dash', hot: 'ent', hl: ['@Entity', '@Table(name = "orders")', '@Id @GeneratedValue', 'protected Order() {}'],
        p: '`@Entity` marks a class whose objects are rows; `@Id` is the primary key, generated by the database here. Enums are stored as strings so reordering the enum cannot corrupt data. JPA needs a no-arg constructor.',
        v: { table: 'orders(id, sku, qty, status)' } },
      { t: 'You write only an interface', k: 'code', show: 'ctl svc rep ent impl', e: 'impl>rep|implements at startup|hot', hot: 'rep impl', hl: ['interface OrderRepository extends JpaRepository<Order, Long>'],
        p: 'Extend `JpaRepository<Order, Long>` and you inherit `save`, `findById`, `findAll`, `deleteById`, paging and more. Spring Data generates the implementation as a proxy bean at startup. There is no class to write.',
        v: { methods: 'save, findById, findAll, delete, …' } },
      { t: 'Queries from method names', k: 'code', show: 'ctl svc rep impl hib db', e: 'svc>rep|findByStatus(PENDING)|hot;rep>impl;impl>hib|JPQL|ref;hib>db|SQL|ref', hot: 'impl hib', hl: ['List<Order> findByStatus(Status status);', '@Query', 'return repo.findByStatus'],
        p: '`findByStatus` is parsed into a query: `select o from Order o where o.status = ?1`. Hibernate, the JPA provider, turns it into SQL for PostgreSQL. For anything complex, write it yourself with `@Query`.',
        v: { sql: "select … from orders where status = 'PENDING'" } },
      { t: 'Watch the N+1 trap', k: 'pitfall', show: 'ctl svc rep impl hib db', e: 'hib>db|1 + N queries|bad', ks: { db: 'bad' },
        p: 'Loading 100 orders, then touching a lazy `customer` on each, fires **101 queries**. Fix it with a fetch join (`join fetch`), an `@EntityGraph`, or a DTO projection query. Turn on SQL logging in development so you see what JPA actually runs.',
        n: 'In production use `ddl-auto=validate` (or none) and manage schema changes with Flyway or Liquibase, not Hibernate auto-update.', nt: 'tip',
        v: { queries: '1 + N', fix: 'join fetch / @EntityGraph' } },
    ],
    tl: ['Controller (HTTP) → Service (rules, transactions) → Repository (data).', '`@Entity` + `@Id` map a class to a table.', '`JpaRepository<T, ID>` gives CRUD; Spring generates the implementation.', 'Derived queries from method names; `@Query` for the rest.', 'Beware N+1 lazy loading; use fetch joins or projections.'],
    iq: [
      { q: 'How does Spring Data JPA create a repository from an interface?', lvl: 'mid', a: 'At startup it scans for interfaces extending Repository (for example JpaRepository) and creates a proxy for each. Inherited CRUD methods delegate to a generic implementation (SimpleJpaRepository); custom methods are parsed from their names into JPQL or taken from @Query annotations, then executed through the JPA EntityManager (Hibernate).' },
      { q: 'What is the N+1 select problem?', lvl: 'mid', a: 'One query loads N parent rows, then accessing a lazy association on each triggers one more query per row, giving N+1 round trips. Fix with join fetch, @EntityGraph, batch fetching, or a projection query that loads exactly what is needed.' },
    ],
    quiz: [
      { q: 'What does `List<Order> findBySkuAndStatus(String sku, Status s)` need to work?', o: ['A hand-written implementation', 'Nothing: Spring Data derives the query from the name', 'An @Query annotation', 'A native SQL file'], a: 1, x: 'Derived queries parse property names joined by And/Or.' },
    ],
  });

  /* ------------------------------------------------------------ transactions */
  JU.lesson({
    id: 'transactional', mod: 'web', title: '@Transactional basics',
    sub: 'All-or-nothing database work through a proxy, when it rolls back, and why calling your own method skips it.',
    tags: 'transactional transaction proxy commit rollback self-invocation checked exception propagation',
    alt: 'A call goes through a transaction proxy that opens a transaction, runs the method, and commits or rolls back; a self-call inside the bean bypasses the proxy.',
    nodes: {
      ctl: N(0, 0, 'Controller', 'stack', 3, 2),
      px: N(4.4, 0, 'TX proxy\nbegin / commit', 'vio', 3.4, 2),
      svc: N(9, 0, 'TransferService\ntransfer()', 'obj', 3.6, 2),
      a: N(9, 4, 'debit A\n−₹500', 'obj', 3, 1.8), b: N(13, 4, 'credit B\n+₹500', 'obj', 3, 1.8),
      rb: N(4.4, 4, 'ROLLBACK\nnothing saved', 'bad', 3.2, 1.8),
      self: N(13.4, 0, 'this.audit()\nself-call', 'warn', 3.2, 2),
    },
    code: `
@Service
public class TransferService {
    private final AccountRepository accounts;
    TransferService(AccountRepository accounts) { this.accounts = accounts; }

    @Transactional
    public void transfer(long from, long to, BigDecimal amount) {
        Account a = accounts.findById(from).orElseThrow();
        Account b = accounts.findById(to).orElseThrow();
        a.debit(amount);                       // throws InsufficientFunds (a RuntimeException)
        b.credit(amount);
        // no save() needed: changes to managed entities are flushed at commit
        this.audit(from, to, amount);          // self-call: bypasses the proxy!
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void audit(long from, long to, BigDecimal amount) { /* runs in the SAME transaction here */ }
}

// Rollback rules: RuntimeException and Error roll back by default.
// Checked exceptions commit unless you say so:
@Transactional(rollbackFor = Exception.class)`,
    vt: 'Transaction',
    steps: [
      { t: 'All or nothing', k: 'concept', show: 'svc a b', e: 'svc>a|debit|ref;svc>b|credit|ref', hl: ['public void transfer'],
        p: 'Moving ₹500 is two updates. If the debit succeeds and the credit fails, money disappears. A **transaction** makes both happen or neither.',
        v: { A: '₹2,000', B: '₹100' } },
      { t: 'The proxy opens and commits', k: 'code', show: 'ctl px svc a b', e: 'ctl>px|transfer()|hot;px>svc|begin, then call|ref;svc>a|debit|ok;svc>b|credit|ok', ks: { a: 'ok', b: 'ok' }, hot: 'px', hl: ['@Transactional', 'no save() needed'],
        p: '`@Transactional` makes Spring inject a **proxy** in place of the bean. The controller calls the proxy, which begins a transaction, calls your method and **commits** when it returns normally. Changes to loaded entities are written at commit, so no explicit `save` is needed.',
        v: { A: '₹1,500', B: '₹600', result: 'COMMIT' } },
      { t: 'An exception rolls back', k: 'code', show: 'ctl px svc a b rb', e: 'ctl>px|transfer()|hot;px>svc|call|ref;svc>a|debit fails|bad;svc>px||bad;px>rb|rollback|bad', ks: { a: 'bad', b: 'obj' }, hot: 'rb', hl: ['a.debit(amount);'],
        p: 'If the method throws a **RuntimeException** (or an Error), the proxy **rolls back**: nothing is written. **Checked** exceptions commit by default, a classic surprise. Use `rollbackFor = Exception.class` when a checked exception should undo the work.',
        v: { A: '₹2,000', B: '₹100', result: 'ROLLBACK' } },
      { t: 'Self-invocation skips the proxy', k: 'pitfall', show: 'ctl px svc self', e: 'ctl>px|transfer()|hot;px>svc|call|ref;svc>self|this.audit()|bad', ks: { a: 'obj' }, hot: 'self', hl: ['this.audit(from, to, amount);', '@Transactional(propagation = Propagation.REQUIRES_NEW)'],
        p: 'Inside the bean, `this.audit()` is a plain Java call on the real object, **not through the proxy**, so `audit`\'s `REQUIRES_NEW` is ignored. The same applies to `@Async` and `@Cacheable`. Fix: move `audit` to another bean and inject it.\n\nAlso, `@Transactional` on a `private` method does nothing with proxies.',
        v: { 'audit() transaction': 'same as transfer (annotation ignored)' } },
      { t: 'Where to put it', k: 'tip', show: 'ctl px svc a b', e: 'ctl>px|call;px>svc|transaction boundary|ok', ks: { a: 'obj', b: 'obj' },
        p: 'Put `@Transactional` on **service** methods that represent one unit of business work, not on controllers or repositories. Use `@Transactional(readOnly = true)` for queries. Keep transactions short: no remote HTTP calls inside them.',
        v: { boundary: 'service method' } },
    ],
    tl: ['`@Transactional` works through a proxy: begin → call → commit.', 'RuntimeException/Error roll back; checked exceptions commit unless `rollbackFor`.', 'Self-invocation (`this.method()`) bypasses the proxy; so do private methods.', 'Managed entity changes are flushed at commit.', 'Annotate service methods; `readOnly = true` for queries; keep them short.'],
    iq: [
      { q: 'Why does @Transactional not work when a method calls another method in the same class?', lvl: 'mid', a: 'Spring applies transactions with a proxy around the bean. External calls go through the proxy, but `this.other()` is a direct call on the target object, so the proxy and its transaction logic are skipped. Move the method to another bean, or inject the bean into itself, or use AspectJ weaving.' },
      { q: 'Which exceptions cause a rollback by default?', lvl: 'core', a: 'Unchecked exceptions (RuntimeException and subclasses) and Errors. Checked exceptions do not roll back unless configured with rollbackFor (or the inverse noRollbackFor for unchecked ones).' },
    ],
    quiz: [
      { q: 'A @Transactional method throws `IOException` (checked). What happens by default?', o: ['Rollback', 'Commit', 'The proxy retries', 'Startup fails'], a: 1, x: 'Only unchecked exceptions and Errors trigger rollback by default.' },
    ],
  });
})();
