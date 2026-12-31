/* C# track: page-level config. Loaded after content/registry.js, before the lesson files. */
Object.assign(JU.config, {
  track: 'csharp',
  root: '../',
  store: 'ju-csharp-progress-v1',
  showcase: 'run-command',
  footNote: 'C# and .NET foundations',
  lang: 'C# · .NET',
  // Extra keywords for the code highlighter (it knows Java keywords already).
  keywords: 'using namespace string object bool decimal sbyte ushort uint ulong nint nuint dynamic async await foreach in out ref readonly internal override virtual sealed base is as get set init delegate event operator implicit explicit params checked unchecked unsafe fixed lock typeof sizeof nameof stackalloc struct required global partial',
  searchShort: 'Search LINQ, async, certutil…',
  searchHint: 'Search: struct, LINQ, async, Process.Start, certutil, registry…',
  practiceLead: 'Predict the output, spot the bug, pick the right command.',
  interviewRange: 'from "what is the difference between a struct and a class?" to "why should you avoid .Result on a Task?"',
  home: {
    eyebrow: 'C# and .NET foundations',
    h1: 'C# and .NET,<br><em>for Java developers.</em>',
    lead: 'The C# you need to read and write everyday code, explained next to the Java you already know. Step through how .NET runs your program, how values and objects are stored, LINQ, async/await, and then the Windows basics: running a command, calling certutil, reading environment variables and the registry from C#.',
    video: false,
    courseLead: 'Language basics first, then everyday C#, then small Windows tasks from code.',
    f1: 'Source becomes IL, the CLR turns it into machine code, a struct gets copied while an object is shared, a process starts and hands back its output. You watch it happen.',
    f2: 'Each lesson maps the C# idea to its Java twin, then points out where they differ: value types, properties, no checked exceptions, async all the way.',
    f3: 'C#, .NET and Windows scripting questions',
  },
});
