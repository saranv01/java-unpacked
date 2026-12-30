(function () {
  const N = JU.N;
  JU.mod({ id: 'boot', n: '02', title: 'Spring Boot', blurb: 'What Spring Boot adds on top of Spring: starters, auto-configuration, an embedded server, and configuration through properties and profiles.' });

  /* ------------------------------------------------------------ what Boot adds */
  JU.lesson({
    id: 'boot-basics', mod: 'boot', title: 'What Spring Boot adds',
    sub: 'Starters pull in libraries, auto-configuration creates sensible beans for them, and your app runs as a plain jar.',
    tags: 'spring boot starter auto-configuration conditional embedded tomcat springbootapplication',
    alt: 'A main class starts Spring Boot, which reads the classpath, applies auto-configuration conditionally, and starts an embedded Tomcat.',
    nodes: {
      main: N(0, 0, '@SpringBootApplication\nmain()', 'stack', 4, 2.2),
      st: N(0, 4.4, 'starter-web\nstarter-data-jpa', 'ref', 3.8, 2),
      ac: N(5.4, 0, 'auto-configuration\n~150 candidates', 'vio', 3.8, 2.2),
      t1: N(10.8, -2.2, 'Tomcat + MVC\nweb on classpath ✓', 'ok', 3.8, 1.8), t2: N(10.8, 0.8, 'DataSource + JPA\ndriver found ✓', 'ok', 3.8, 1.8), t3: N(10.8, 3.8, 'Kafka\nnot on classpath ✗', 'ghost', 3.8, 1.8),
      mine: N(5.4, 5.6, 'your DataSource\n@Bean', 'acc', 3.4, 2),
      jar: N(0, 8.6, 'java -jar app.jar\nport 8080', 'ok', 3.8, 2),
    },
    code: `
// pom.xml (Maven) — starters are curated dependency bundles
// <dependency><artifactId>spring-boot-starter-web</artifactId></dependency>
// <dependency><artifactId>spring-boot-starter-data-jpa</artifactId></dependency>
// <dependency><artifactId>postgresql</artifactId><scope>runtime</scope></dependency>

@SpringBootApplication          // = @Configuration + @EnableAutoConfiguration + @ComponentScan
public class ShopApplication {
    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}

// Inside Boot (simplified): an auto-configuration is just a conditional @Configuration
@AutoConfiguration
@ConditionalOnClass(DataSource.class)                  // only if JDBC is on the classpath
class DataSourceAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean                          // only if YOU didn't define one
    DataSource dataSource(DataSourceProperties props) { return props.initializeDataSourceBuilder().build(); }
}`,
    vt: 'Startup',
    steps: [
      { t: 'One annotation, three jobs', k: 'code', show: 'main', hot: 'main', hl: ['@SpringBootApplication', 'SpringApplication.run'],
        p: '`@SpringBootApplication` combines `@Configuration` (this class can declare beans), `@ComponentScan` (scan this package and below) and `@EnableAutoConfiguration` (let Boot configure things for you). `SpringApplication.run` creates the application context and starts it.',
        v: { context: 'starting' } },
      { t: 'Starters bring libraries', k: 'concept', show: 'main st', e: 'st>main|classpath|ref', hot: 'st', hl: ['spring-boot-starter-web', 'spring-boot-starter-data-jpa'],
        p: 'A **starter** is a dependency that pulls in a tested set of libraries with compatible versions. `spring-boot-starter-web` brings Spring MVC, Jackson for JSON and Tomcat. You choose features, not individual jar versions.',
        v: { classpath: 'MVC, Jackson, Tomcat, Hibernate, JDBC' } },
      { t: 'Auto-configuration checks conditions', k: 'deep', show: 'main st ac t1 t2 t3', e: 'st>main|classpath|ref;main>ac|@EnableAutoConfiguration|hot;ac>t1|applies|ok;ac>t2|applies|ok;ac>t3|skipped|dash', hot: 'ac', hl: ['@AutoConfiguration', '@ConditionalOnClass(DataSource.class)'],
        p: 'Boot ships many auto-configuration classes. Each is guarded by conditions such as `@ConditionalOnClass`: "if Tomcat is on the classpath, create a web server", "if a JDBC driver is present, create a `DataSource`". Libraries you did not add are skipped.\n\nRun with `--debug` to see the **conditions report**: what matched and why.',
        v: { applied: 'web, DataSource, JPA', skipped: 'Kafka, Redis, …' } },
      { t: 'Your beans win', k: 'code', show: 'main st ac t1 t2 t3 mine', e: 'ac>t1|applies|ok;mine>t2|replaces|hot;ac>t3|skipped|dash', ks: { t2: 'ghost' }, lb: { t2: 'Boot DataSource\nbacked off' }, hot: 'mine', hl: ['@ConditionalOnMissingBean'],
        p: 'Most auto-configured beans carry `@ConditionalOnMissingBean`. Define your own `DataSource` bean and Boot backs off. That is the deal: **sensible defaults, easy to override**, usually first through properties and only then with your own beans.',
        v: { DataSource: 'yours' } },
      { t: 'A runnable jar', k: 'tip', show: 'main ac t1 t2 jar', e: 'main>jar|mvn package|ok;t1>jar|embedded Tomcat|ok', ks: { t2: 'ok' }, lb: { t2: 'DataSource + JPA\ndriver found ✓' }, hot: 'jar',
        p: 'The build produces one executable jar with the server inside. `java -jar app.jar` starts the whole application on port 8080. No external Tomcat to install, and the same jar runs on a laptop, in Docker or in the cloud.',
        v: { run: 'java -jar app.jar', port: '8080' } },
    ],
    tl: ['`@SpringBootApplication` = configuration + component scan + auto-configuration.', 'Starters are curated dependency bundles with compatible versions.', 'Auto-configuration = conditional `@Configuration` classes (`@ConditionalOnClass`, …).', '`@ConditionalOnMissingBean`: define your own bean and Boot backs off.', 'Embedded server: the app is one runnable jar. `--debug` shows the conditions report.'],
    iq: [
      { q: 'How does Spring Boot auto-configuration work?', lvl: 'mid', a: 'Boot registers a list of auto-configuration classes. Each is a @Configuration guarded by conditions such as @ConditionalOnClass, @ConditionalOnProperty and @ConditionalOnMissingBean. At startup Boot evaluates them against the classpath, existing beans and properties, and only applies the ones whose conditions match. User-defined beans take precedence.' },
      { q: 'Spring vs Spring Boot?', lvl: 'core', a: 'Spring is the framework: the IoC container, MVC, data access, transactions. Spring Boot is an opinionated layer on top that adds starters, auto-configuration, externalised configuration, an embedded server and production features like Actuator, so an app needs almost no setup.' },
    ],
    quiz: [
      { q: 'You add `spring-boot-starter-web` and nothing else. What do you get?', o: ['Nothing until you configure Tomcat', 'An embedded web server and Spring MVC, ready on port 8080', 'A database connection', 'A Kafka listener'], a: 1, x: 'Auto-configuration sees Tomcat and MVC on the classpath and configures them.' },
    ],
  });

  /* ------------------------------------------------------------ configuration & profiles */
  JU.lesson({
    id: 'config-profiles', mod: 'boot', title: 'Configuration & profiles',
    sub: 'Keep settings out of code: application.yml, typed @ConfigurationProperties, profiles per environment, and which value wins.',
    tags: 'application properties yml configurationproperties value profiles environment variables precedence',
    alt: 'Settings flow from application.yml, a profile file and environment variables into a typed properties record, with later sources overriding earlier ones.',
    nodes: {
      base: N(0, 0, 'application.yml\ndefaults', 'obj', 3.6, 2),
      prof: N(0, 3.6, 'application-prod.yml\nprofile', 'ref', 3.8, 2),
      env: N(0, 7.2, 'env variables\nPAYMENTS_TIMEOUT', 'warn', 3.8, 2),
      envr: N(5.4, 3.6, 'Environment\nmerged view', 'vio', 3.6, 2.2),
      props: N(10.6, 3.6, 'PaymentsProperties\nrecord', 'ok', 3.6, 2.2),
      svc: N(10.6, 7.6, 'PaymentService', 'stack', 3.4, 2),
    },
    code: `
# application.yml — defaults for every environment
payments:
  base-url: https://sandbox.example-payments.com
  timeout: 5s
  retries: 2

# application-prod.yml — only active with the 'prod' profile
payments:
  base-url: https://api.example-payments.com

// Typed, validated binding (prefer this over many @Value fields)
@ConfigurationProperties(prefix = "payments")
@Validated
public record PaymentsProperties(@NotNull URI baseUrl, Duration timeout, int retries) {}

@SpringBootApplication
@ConfigurationPropertiesScan
public class ShopApplication { /* ... */ }

@Service
class PaymentService {
    PaymentService(PaymentsProperties props) { /* props.timeout() is a Duration */ }
}

// Activate a profile:  java -jar app.jar --spring.profiles.active=prod
// Override one value:  PAYMENTS_TIMEOUT=10s java -jar app.jar`,
    vt: 'payments.*',
    steps: [
      { t: 'Settings live outside the code', k: 'concept', show: 'base', hot: 'base', hl: ['# application.yml..retries: 2'],
        p: 'URLs, timeouts, credentials and feature flags change per environment. Hard-coding them means rebuilding to deploy. Boot reads `application.yml` (or `.properties`) from the classpath at startup.',
        v: { 'base-url': 'sandbox', timeout: '5s', retries: '2' } },
      { t: 'Bind to a typed record', k: 'code', show: 'base envr props svc', e: 'base>envr|load|ref;envr>props|bind payments.*|hot;props>svc|inject|ok', hot: 'props', hl: ['@ConfigurationProperties(prefix = "payments")', 'public record PaymentsProperties', 'PaymentService(PaymentsProperties props)'],
        p: '`@ConfigurationProperties` binds a whole prefix to a record. `base-url` maps to `baseUrl` (relaxed binding), `5s` becomes a `Duration`, and `@Validated` fails startup if a required value is missing. Inject it like any bean.\n\n`@Value("${payments.timeout}")` works for a single value, but scattered `@Value`s are hard to find and test.',
        v: { 'base-url': 'sandbox', timeout: 'PT5S (Duration)', retries: '2' } },
      { t: 'Profiles per environment', k: 'code', show: 'base prof envr props svc', e: 'base>envr|load|ref;prof>envr|prod overrides|hot;envr>props|bind|ok;props>svc|inject|ok', hot: 'prof', hl: ['# application-prod.yml', 'base-url: https://api.example-payments.com', '--spring.profiles.active=prod'],
        p: 'Run with the `prod` profile and Boot also loads `application-prod.yml`, whose values override the defaults. Beans can be profile-specific too: `@Profile("dev")` on a fake payment gateway keeps it out of production.',
        v: { profile: 'prod', 'base-url': 'api (prod)', timeout: '5s' } },
      { t: 'Environment variables win', k: 'code', show: 'base prof env envr props svc', e: 'base>envr|load|ref;prof>envr|overrides|ref;env>envr|overrides again|hot;envr>props|bind|ok', hot: 'env', hl: ['PAYMENTS_TIMEOUT=10s'],
        p: 'Later sources override earlier ones. Roughly: `application.yml` < profile file < environment variables < command-line arguments. `PAYMENTS_TIMEOUT=10s` sets `payments.timeout`. This is how containers and cloud platforms configure the same jar differently.',
        v: { 'base-url': 'api (prod)', timeout: '10s (env)', retries: '2' } },
      { t: 'Keep secrets out of the repo', k: 'pitfall', show: 'base prof env envr props', e: 'env>envr|secrets here|ok', ks: { env: 'ok' },
        p: 'Never commit passwords or API keys in `application.yml`. Supply them as environment variables or from a secrets manager, and keep only placeholders or local dev values in the repository.',
        n: 'Interviewers like: "How do you run the same artifact in dev, test and prod?" Answer: externalised config, profiles and environment variables, never a rebuild.', nt: 'interview',
        v: { secrets: 'env / vault, not git' } },
    ],
    tl: ['Externalise settings in `application.yml`; same jar everywhere.', 'Prefer `@ConfigurationProperties` records (typed, validated) over many `@Value`s.', 'Profiles: `application-{profile}.yml` and `@Profile` beans.', 'Precedence: yml < profile yml < env vars < command line.', 'Secrets come from the environment, never the repo.'],
    iq: [
      { q: '@Value vs @ConfigurationProperties?', lvl: 'core', a: '@Value injects a single property expression into a field or parameter. @ConfigurationProperties binds a whole prefix to a typed object with relaxed binding, type conversion (Duration, DataSize, URI), validation and IDE metadata. Use it for groups of related settings.' },
      { q: 'How does Spring Boot decide which value of a property to use?', lvl: 'mid', a: 'It merges many property sources in a fixed order and later ones override earlier ones: defaults, application.yml, profile-specific files, OS environment variables, Java system properties and command-line arguments, among others. Profile-specific files override the base file.' },
    ],
    quiz: [
      { q: 'application.yml has `timeout: 5s`, application-prod.yml has `timeout: 8s`, and the env var `PAYMENTS_TIMEOUT=10s` is set. With the prod profile, what is used?', o: ['5s', '8s', '10s', 'Startup fails'], a: 2, x: 'Environment variables override both files.' },
    ],
  });
})();
