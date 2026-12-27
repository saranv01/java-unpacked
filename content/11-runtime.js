(function () {
  const N = JU.N;
  JU.mod({ id: 'runtime', n: '11', title: 'Reflection, Proxies & Serialization', blurb: 'The runtime machinery frameworks are built on, and the traps that come with it.' });

  /* ------------------------------------------------------------ reflection */
  JU.lesson({
    id: 'reflection', mod: 'runtime', title: 'Reflection & annotations',
    sub: 'Inspect and invoke at run time; how frameworks read your annotations, and what it costs.',
    alt: 'A Class object exposing fields, methods, constructors and annotations to a framework.',
    nodes: {
      cls: N(4.4, 2.2, 'Class<OrderService>', 'acc', 3.8, 2.2),
      fl: N(0, 0, 'Field\nprocessed', 'obj', 3, 1.8), me: N(0, 3.6, 'Method\nplace(String)', 'obj', 3.2, 1.8),
      ct: N(9.4, 0, 'Constructor\nOrderService()', 'obj', 3.4, 1.8), an: N(9.4, 3.6, '@Timed\n"orders.place"', 'vio', 3.2, 1.8),
      fw: N(4.4, 6.6, 'framework\nscans + invokes', 'stack', 3.6, 2),
      mod: N(9.4, 7.2, 'InaccessibleObject\nException', 'bad', 3.6, 1.8),
    },
    code: `
@Retention(RetentionPolicy.RUNTIME)          // keep it in the class file AND at run time
@Target(ElementType.METHOD)
@interface Timed { String value() default ""; }

class OrderService {
    private int processed;
    @Timed("orders.place") public void place(String id) { processed++; }
}

Class<?> c = OrderService.class;              // or obj.getClass(), Class.forName("...")
Object svc = c.getDeclaredConstructor().newInstance();

for (Method m : c.getDeclaredMethods()) {
    Timed t = m.getAnnotation(Timed.class);
    if (t != null) {
        long start = System.nanoTime();
        m.invoke(svc, "A-1");                 // reflective call
        System.out.println(t.value() + " took " + (System.nanoTime() - start) + " ns");
    }
}

Field f = c.getDeclaredField("processed");
f.setAccessible(true);                        // bypass 'private'
System.out.println(f.getInt(svc));            // 1`,
    vt: 'Reflection',
    steps: [
      { t: 'The Class object', k: 'concept', show: 'cls', hot: 'cls', hl: ['Class<?> c = OrderService.class'],
        p: 'Every loaded type has exactly one `java.lang.Class` object per class loader. Get it with a class literal, `obj.getClass()`, or `Class.forName(name)`. It is the entry point to reflection.',
        v: {} },
      { t: 'Inspect members', k: 'concept', show: 'cls fl me ct', e: 'cls>fl|getDeclaredField;cls>me|getDeclaredMethods;cls>ct|getDeclaredConstructor', hl: ['getDeclaredConstructor().newInstance()', 'getDeclaredMethods()'],
        p: '`getDeclaredX` returns members declared in this class, of any visibility; `getX` returns public members including inherited ones. You can create instances, read field types, parameter names (with `-parameters`), generic signatures and more.',
        v: { methods: '1', fields: '1' } },
      { t: 'Annotations and retention', k: 'concept', show: 'cls fl me ct an', e: 'cls>me;me>an|getAnnotation|hot', hot: 'an', hl: ['@Retention(RetentionPolicy.RUNTIME)', 'm.getAnnotation(Timed.class)'],
        p: 'Annotations are metadata. Their **retention** decides where they survive:\n- `SOURCE`: compiler only (`@Override`, Lombok).\n- `CLASS` (default): in the class file, invisible to reflection.\n- `RUNTIME`: readable via `getAnnotation`. Frameworks need this.\n\nAnnotations do nothing on their own; some code must look for them.',
        v: { retention: 'RUNTIME', value: '"orders.place"' } },
      { t: 'Invoke: flexible, but slower', k: 'deep', show: 'cls me an fw', e: 'fw>me|invoke|hot;me>an', hot: 'fw', hl: ['m.invoke(svc, "A-1")'],
        p: '`Method.invoke` checks access, boxes arguments into an `Object[]`, and unwraps exceptions into `InvocationTargetException`. The JVM eventually generates bytecode for hot reflective calls (and since Java 18 uses method handles internally), but it is still slower and blocks some optimisations.\n\nFor hot paths, look up a `MethodHandle` once and reuse it.',
        v: { overhead: 'access check, boxing, wrapping' } },
      { t: 'setAccessible and modules', k: 'pitfall', show: 'cls fl mod', e: 'cls>fl|setAccessible(true);fl>mod|JDK internals|bad', hot: 'mod', hl: ['f.setAccessible(true)'],
        p: '`setAccessible(true)` bypasses `private`. Fine on your own classes. On JDK internals since Java 16/17 it throws `InaccessibleObjectException` unless the package is **opened** (`--add-opens`). Old libraries that poked at JDK internals broke here.',
        v: { 'own class': 'allowed', 'java.base internals': 'blocked unless opened' } },
      { t: 'How frameworks use it', k: 'interview', show: 'cls fl me ct an fw', e: 'fw>cls|scan;cls>an;cls>ct|instantiate;cls>fl|inject',
        p: 'Spring scans classes for `@Component`, creates them via constructors and injects dependencies; JUnit finds `@Test` methods; Jackson and Hibernate read and write fields.\n\nThe alternative is **compile-time** processing: annotation processors (Lombok, MapStruct, Dagger, Micronaut, Quarkus) generate code during `javac`, giving faster startup and better GraalVM native-image support.',
        v: { runtime: 'Spring, JUnit, Jackson', 'compile-time': 'Dagger, MapStruct, Micronaut' } },
    ],
    tl: ['`Class` object is the entry point; one per class per loader.', '`getDeclaredX` = this class, any visibility; `getX` = public incl. inherited.', 'Only `RUNTIME`-retention annotations are visible to reflection.', 'Reflective calls cost more; cache `MethodHandle`s for hot paths.', 'JDK internals need `--add-opens` since 16/17.'],
    iq: [
      { q: 'What is reflection and what are its drawbacks?', lvl: 'core', a: 'The ability to inspect and manipulate classes, fields, methods and constructors at run time. Drawbacks: slower calls, loss of compile-time type safety, breaking encapsulation, harder refactoring, restrictions under the module system, and problems for ahead-of-time compilation (GraalVM native image needs configuration).' },
      { q: 'What do the annotation retention policies mean?', lvl: 'mid', a: '`SOURCE`: discarded by the compiler. `CLASS` (default): stored in the class file but not available via reflection. `RUNTIME`: stored and readable via reflection at run time.' },
    ],
    quiz: [
      { q: 'An annotation without `@Retention` is read with `method.getAnnotation(...)`. Result?', o: ['The annotation', '`null`', 'Compile error', 'ClassNotFoundException'], a: 1, x: 'Default retention is CLASS, which is not visible at run time.' },
    ],
  });

  /* ------------------------------------------------------------ proxies */
  JU.lesson({
    id: 'proxies', mod: 'runtime', title: 'Dynamic proxies & Spring AOP',
    sub: 'Runtime-generated wrappers that intercept calls, and why this.method() skips @Transactional.',
    alt: 'A caller invoking a proxy, which runs an interceptor and delegates to the real object; a self-call bypassing the proxy.',
    nodes: {
      caller: N(0, 1.8, 'caller\nPaymentService ref', 'stack', 3.4, 2),
      proxy: N(4.8, 1.8, '$Proxy12\nimplements PaymentService', 'ref', 4, 2.2),
      h: N(10, 0, 'InvocationHandler\nbefore / after', 'vio', 3.6, 2),
      real: N(10, 3.8, 'RealPayments\npay()', 'ok', 3.4, 2),
      self: N(10, 7.6, 'this.place()\nself-call', 'bad', 3.4, 2),
    },
    code: `
interface PaymentService { void pay(int cents); }
class RealPayments implements PaymentService {
    public void pay(int cents) { System.out.println("paid " + cents); }
}

PaymentService real = new RealPayments();
PaymentService proxy = (PaymentService) Proxy.newProxyInstance(
        PaymentService.class.getClassLoader(),
        new Class<?>[] { PaymentService.class },
        (p, method, args) -> {
            System.out.println("before " + method.getName());
            Object result = method.invoke(real, args);    // delegate
            System.out.println("after");
            return result;
        });
proxy.pay(500);     // before pay / paid 500 / after

// Spring: @Transactional works through a proxy like this
@Service class OrderService {
    public void placeAll(List<Order> orders) {
        orders.forEach(this::place);      // 'this' = the raw object: NO transaction
    }
    @Transactional public void place(Order o) { /* ... */ }
}`,
    vt: 'Call path',
    steps: [
      { t: 'The caller holds an interface', k: 'concept', show: 'caller proxy', e: 'caller>proxy|pay(500)|ref', hl: ['PaymentService proxy = ', 'proxy.pay(500)'],
        p: 'The caller has a `PaymentService` reference. It does not know (or care) that the object behind it is a **proxy** rather than `RealPayments`.',
        v: { step: 'caller → proxy' } },
      { t: 'A class generated at run time', k: 'deep', show: 'caller proxy', e: 'caller>proxy|pay(500)|ref', hot: 'proxy', hl: ['Proxy.newProxyInstance', 'new Class<?>[] { PaymentService.class }'],
        p: '`Proxy.newProxyInstance` generates a class like `$Proxy12` that implements the given interfaces. Every method of it does one thing: call the **InvocationHandler** with the `Method` and arguments.',
        v: { class: '$Proxy12', implements: 'PaymentService' } },
      { t: 'Intercept, then delegate', k: 'code', show: 'caller proxy h real', e: 'caller>proxy|pay(500)|ref;proxy>h|invoke(method, args)|hot;h>real|method.invoke|ok', hot: 'h', hl: ['System.out.println("before "', 'method.invoke(real, args)', 'System.out.println("after")'],
        p: 'The handler runs cross-cutting logic (logging, timing, security, transactions, retries) around a reflective call to the real object. Output: `before pay`, `paid 500`, `after`.',
        v: { step: 'proxy → handler → real', output: 'before / paid 500 / after' } },
      { t: 'Interface vs subclass proxies', k: 'interview', show: 'caller proxy h real', e: 'caller>proxy;proxy>h;h>real', lb: { proxy: 'OrderService$$\nSpringCGLIB (subclass)' },
        p: 'JDK proxies only work for **interfaces**. To proxy a class, libraries like CGLIB or ByteBuddy generate a **subclass** that overrides methods. So proxied classes and methods must not be `final` (or `private`), and the constructor may run twice.\n\nSpring uses JDK proxies for interfaces, CGLIB subclasses otherwise (default in Spring Boot).',
        v: { JDK: 'interfaces only', CGLIB: 'subclass, no final' } },
      { t: 'Self-invocation skips the proxy', k: 'pitfall', show: 'caller proxy h real self', e: 'caller>proxy|placeAll();proxy>real|delegates;real>self|this.place()|bad', ks: { self: 'bad' }, hot: 'self', hl: ['orders.forEach(this::place)', '@Transactional public void place'],
        p: 'Spring applies `@Transactional`, `@Async`, `@Cacheable` by wrapping the bean in a proxy. Inside `placeAll`, `this` is the **raw** object, not the proxy, so `this.place()` goes straight to the method: **no transaction**, no async, no cache.\n\nFixes: call through another bean, inject the proxy (`@Lazy` self-reference), restructure, or use AspectJ weaving.',
        v: { 'place() via proxy': 'transactional', 'this.place()': 'NOT transactional' } },
    ],
    tl: ['`Proxy.newProxyInstance` generates interface-implementing classes routing calls to an InvocationHandler.', 'JDK proxies: interfaces only; CGLIB/ByteBuddy: subclasses (no final).', 'Spring AOP (`@Transactional`, `@Async`, `@Cacheable`) is proxy-based.', '`this.method()` bypasses the proxy and its advice.', 'Private/final methods cannot be advised by proxy-based AOP.'],
    iq: [
      { q: 'Why doesn\'t @Transactional work when calling a method from the same class?', lvl: 'mid', a: 'Spring implements it with a proxy around the bean. External calls go through the proxy, which starts the transaction. An internal call `this.method()` invokes the target directly, bypassing the proxy, so no transactional advice runs. Solutions: move the method to another bean, call via an injected self-proxy, or use AspectJ mode.' },
      { q: 'JDK dynamic proxy vs CGLIB proxy?', lvl: 'mid', a: 'JDK proxies implement interfaces and delegate through an InvocationHandler; they cannot proxy classes. CGLIB (and ByteBuddy) create runtime subclasses that override methods; they work without interfaces but cannot intercept final classes/methods or private methods.' },
    ],
    quiz: [
      { q: 'A @Transactional method is `private`. What happens when it is called from another bean (via a public method)?', o: ['It is transactional', 'Proxies cannot intercept private methods: no transaction', 'Spring throws at startup', 'It becomes read-only'], a: 1, x: 'Proxy-based AOP only intercepts calls entering through the proxy on overridable/public methods.' },
    ],
  });

  /* ------------------------------------------------------------ serialization */
  JU.lesson({
    id: 'serialization', mod: 'runtime', title: 'Java serialization & its dangers',
    sub: 'Serializable, transient, serialVersionUID, constructor bypass and deserialization attacks.',
    alt: 'An object graph flattened into a byte stream and rebuilt without calling constructors.',
    nodes: {
      u: N(0, 1.8, 'User\nname, roles', 'obj', 3.2, 2), pw: N(0, 5.4, 'password\ntransient', 'ghost', 3.2, 1.8),
      bytes: N(4.6, 1.8, 'byte stream\nAC ED 00 05 …', 'stack', 3.6, 2),
      u2: N(9.4, 1.8, 'User copy\npassword = null', 'ok', 3.4, 2),
      ver: N(9.4, 5.4, 'InvalidClass\nException', 'bad', 3.4, 1.8),
      gad: N(4.6, 5.4, 'gadget chain\nremote code exec', 'bad', 3.6, 1.8),
    },
    code: `
class User implements Serializable {
    private static final long serialVersionUID = 1L;   // version contract
    private final String name;
    private transient String password;                  // not written
    private final List<String> roles = new ArrayList<>();

    User(String name) {
        if (name.isBlank()) throw new IllegalArgumentException();  // NOT run on readObject
        this.name = name;
    }
}

try (var out = new ObjectOutputStream(new FileOutputStream("u.bin"))) {
    out.writeObject(user);
}
try (var in = new ObjectInputStream(new FileInputStream("u.bin"))) {
    in.setObjectInputFilter(ObjectInputFilter.Config.createFilter("com.acme.*;java.util.*;!*"));
    User copy = (User) in.readObject();                 // password == null
}`,
    vt: 'Stream',
    steps: [
      { t: 'A marker interface', k: 'concept', show: 'u bytes', e: 'u>bytes|writeObject|hot', hl: ['implements Serializable', 'out.writeObject(user)'],
        p: '`Serializable` has no methods; it just permits `ObjectOutputStream` to write the object\'s class descriptor and all non-transient fields, **recursively through the whole graph** (every referenced object must be serializable too, or you get `NotSerializableException`).',
        v: { written: 'name, roles (+ every String in roles)' } },
      { t: 'transient and static are skipped', k: 'code', show: 'u pw bytes', e: 'u>bytes|writeObject;u>pw|skipped|dash', hl: ['private transient String password'],
        p: '`transient` fields are not written and come back as default values (`null`, 0). Use it for secrets, caches and derived data. `static` fields belong to the class and are never serialized.',
        v: { password: 'not written' } },
      { t: 'Rebuilt without your constructor', k: 'pitfall', show: 'u bytes u2', e: 'u>bytes;bytes>u2|readObject|hot', hot: 'u2', hl: ['NOT run on readObject', 'in.readObject()'],
        p: 'Deserialization allocates the object and fills fields **from the stream** without running its constructor (only the no-arg constructor of the first non-serializable superclass runs). Validation in your constructor is skipped: a crafted stream can create a `User` with a blank name.\n\nIt is a hidden, extralinguistic constructor. Validate in `readObject` or use a serialization proxy.',
        v: { constructor: 'not called', password: 'null' } },
      { t: 'serialVersionUID', k: 'concept', show: 'u bytes u2 ver', e: 'bytes>ver|UID mismatch|bad', hot: 'ver', hl: ['serialVersionUID = 1L'],
        p: 'Every stream records the class\'s `serialVersionUID`. If you do not declare one, it is computed from the class structure, so adding a method can change it and old data then fails with `InvalidClassException`.\n\nDeclare it explicitly and keep it stable for compatible changes.',
        v: { 'declared UID': '1L', 'computed UID': 'changes with any edit' } },
      { t: 'Deserialization attacks', k: 'pitfall', show: 'bytes gad u2', e: 'gad>bytes|malicious stream|bad', hot: 'gad', hl: ['setObjectInputFilter'],
        p: '`readObject` can instantiate **any** serializable class on the classpath and call its `readObject`/`hashCode`/etc. Attackers chain such "gadgets" in common libraries to execute code. Many critical CVEs (Apache Commons Collections, WebLogic, Jenkins) came from this.\n\nNever deserialize untrusted data. If you must, set an allow-list `ObjectInputFilter` (Java 9; JEP 290).',
        v: { risk: 'remote code execution', mitigation: 'filter / avoid' } },
      { t: 'What to use instead', k: 'interview', show: 'u bytes u2', e: 'u>bytes|JSON / Protobuf|ok;bytes>u2|explicit mapping|ok', ks: { bytes: 'ok' }, lb: { bytes: 'JSON / Protobuf\nexplicit schema' },
        p: 'Prefer explicit formats: JSON (Jackson), Protocol Buffers, Avro. They have schemas, cross-language support and no arbitrary class instantiation.\n\nIf you stay with Java serialization: records are safer (deserialized through the canonical constructor), and enums are serialized by name.',
        v: { recommended: 'JSON, Protobuf', 'records': 'use canonical ctor' } },
    ],
    tl: ['`Serializable` writes the whole non-transient object graph.', '`transient`/`static` fields are not serialized.', 'Deserialization bypasses constructors and their validation.', 'Declare `serialVersionUID`; otherwise any change breaks compatibility.', 'Never deserialize untrusted data; use filters or JSON/Protobuf.'],
    iq: [
      { q: 'What is serialVersionUID?', lvl: 'core', a: 'A version identifier stored in the serialized stream. On deserialization the JVM compares it with the current class\'s UID and throws `InvalidClassException` on mismatch. If not declared, it is computed from class details, so harmless changes can break compatibility. Declare it explicitly.' },
      { q: 'Why is Java deserialization considered dangerous?', lvl: 'adv', a: 'It can instantiate any serializable class available on the classpath and invoke methods during reconstruction. Attackers craft streams that chain library classes (gadget chains) into arbitrary code execution. Mitigations: do not deserialize untrusted input, use `ObjectInputFilter` allow-lists, or switch to data formats like JSON/Protobuf.' },
    ],
    quiz: [
      { q: 'After deserialization, what is the value of a `transient int count` that was 7?', o: ['7', '0', 'null', 'It throws'], a: 1, x: 'Transient fields get default values.' },
    ],
  });
})();
