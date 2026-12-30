/* Spring track: page-level config. Loaded after content/registry.js, before the lesson files. */
Object.assign(JU.config, {
  track: 'spring',
  root: '../',
  store: 'ju-spring-progress-v1',
  showcase: 'request-flow',
  footNote: 'Spring foundations in Java',
  lang: 'Java · Spring Boot',
  searchShort: 'Search beans, REST, JPA…',
  searchHint: 'Search: dependency injection, @Bean, REST, @Transactional…',
  practiceLead: 'Pick the annotation, trace the request, spot the wiring mistake.',
  interviewRange: 'from "what is inversion of control?" to "why does @Transactional not work when a method calls itself?"',
  home: {
    eyebrow: 'Spring foundations · Java',
    h1: 'Spring,<br><em>without the magic.</em>',
    lead: 'See what Spring actually does for you. Step through animated diagrams of the container wiring beans, Spring Boot configuring itself, a web request travelling to your controller and back, and a transaction committing or rolling back. Foundations only: the ideas every Spring developer and interviewer expects you to know.',
    video: false,
    courseLead: 'Core container first, then Spring Boot, then building a small web API with a database.',
    f1: 'Beans get created and injected, requests flow through the DispatcherServlet, proxies wrap your methods. You watch the framework work instead of memorising annotations.',
    f2: 'Not just which annotation to write, but what it makes Spring do, and the classic traps: field injection, self-invocation, checked-exception rollbacks.',
    f3: 'annotation, wiring and request-flow questions',
  },
});
