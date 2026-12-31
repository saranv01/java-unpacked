(function () {
  const N = JU.N;
  JU.mod({ id: 'basics', n: '01', title: 'C# basics', blurb: 'How .NET runs your code, how values and objects are stored, classes, properties and records, and the collections you use every day.' });

  /* ------------------------------------------------------------ how .NET runs */
  JU.lesson({
    id: 'dotnet-runs', mod: 'basics', title: 'How .NET runs your code',
    sub: 'The dotnet CLI builds your project, the compiler turns C# into IL, and the CLR turns IL into machine code. The same shape as javac and the JVM.',
    tags: 'dotnet cli clr il jit roslyn csproj console top-level statements publish runtime sdk',
    alt: 'Program.cs goes through the C# compiler into IL inside a dll, and the CLR compiles that IL to machine code with its JIT while the program runs.',
    nodes: {
      cli: N(0, 0, 'dotnet CLI\nnew · build · run', 'stack', 3.8, 2),
      src: N(0, 4, 'Program.cs\nC# source', 'obj', 3.4, 2),
      csc: N(5.2, 4, 'C# compiler\nRoslyn', 'vio', 3.4, 2),
      il: N(10.4, 4, 'Hello.dll\nIL code', 'ref', 3.4, 2),
      clr: N(10.4, 8.2, 'CLR\nJIT + GC', 'acc', 3.4, 2.2),
      mc: N(5.2, 8.2, 'machine code\nx64 / ARM', 'ok', 3.4, 2),
      proj: N(5.2, 0, 'Hello.csproj\nlike pom.xml', 'warn', 3.6, 2),
    },
    code: `
// Terminal: create, build and run a console app
// dotnet new console -n Hello
// cd Hello
// dotnet run

// Program.cs: top-level statements, no class or Main needed
Console.WriteLine("Hello from .NET");
string name = args.Length > 0 ? args[0] : "world";
Console.WriteLine($"Hi, {name}!");        // $"..." = string interpolation

// Hello.csproj: the project file (plays the role of pom.xml)
// <Project Sdk="Microsoft.NET.Sdk">
//   <PropertyGroup>
//     <OutputType>Exe</OutputType>
//     <TargetFramework>net10.0</TargetFramework>
//     <Nullable>enable</Nullable>
//     <ImplicitUsings>enable</ImplicitUsings>
//   </PropertyGroup>
// </Project>

// Build output: bin/Debug/net10.0/Hello.dll   ->   dotnet Hello.dll
// One .exe for Windows: dotnet publish -c Release -r win-x64 --self-contained`,
    vt: 'Build',
    steps: [
      { t: 'One tool for everything', k: 'code', show: 'cli', hot: 'cli', hl: ['dotnet new console', 'dotnet run'],
        p: 'The **.NET SDK** gives you the `dotnet` command. `dotnet new console` creates a project, `dotnet build` compiles it and `dotnet run` builds and runs it. Think of it as Maven, `javac` and `java` in one tool.',
        v: { project: 'Hello', command: 'dotnet run' } },
      { t: 'The project file', k: 'concept', show: 'cli proj src', e: 'cli>proj|reads|ref;proj>src|compiles *.cs|ref', hot: 'proj', hl: ['<TargetFramework>net10.0', '<Nullable>enable', '<ImplicitUsings>enable'],
        p: 'A `.csproj` says what to build: an `Exe` or a library, which .NET version (`net10.0`), and switches like `Nullable`. NuGet packages are listed here too, the way Maven dependencies sit in `pom.xml`.\n\n`ImplicitUsings` adds common `using` lines (`System`, `System.IO`, `System.Linq`…) to every file for you.',
        v: { target: 'net10.0', output: 'Exe' } },
      { t: 'Top-level statements', k: 'code', show: 'src', e: '', hot: 'src', hl: ['Console.WriteLine("Hello from .NET")', 'string name', 'Console.WriteLine($"Hi'],
        p: 'A small program can be plain statements at the top of `Program.cs`. The compiler wraps them in a hidden `Main` method for you, and `args` holds the command-line arguments. Bigger apps still use classes and namespaces like Java.\n\n`$"Hi, {name}!"` puts a value inside a string, like a neater `String.format`.',
        v: { args: '[]', output: 'Hi, world!' } },
      { t: 'C# compiles to IL', k: 'deep', show: 'src csc il', e: 'src>csc|dotnet build|hot;csc>il|emits IL|ok', hot: 'il',
        p: 'The C# compiler (called **Roslyn**) does not produce machine code. It produces **IL** (Intermediate Language) inside a `.dll`. That is the same idea as Java bytecode inside a `.class` or `.jar` file: one portable output that runs on any OS with the runtime.',
        v: { output: 'Hello.dll (IL)' } },
      { t: 'The CLR runs it', k: 'deep', show: 'src csc il clr mc', e: 'src>csc|build|ref;csc>il|IL|ref;il>clr|load|hot;clr>mc|JIT compiles|ok', hot: 'clr',
        p: 'The **CLR** (Common Language Runtime) is .NET\'s JVM. It loads the IL, its **JIT** compiles each method to machine code the first time it runs, and its **garbage collector** frees objects you no longer use. You never call `free`.',
        n: 'Java ↔ .NET: javac ↔ Roslyn, bytecode ↔ IL, .jar ↔ .dll, JVM ↔ CLR, Maven Central ↔ NuGet.', nt: 'tip',
        v: { runtime: 'CLR', compile: 'JIT at run time', memory: 'GC' } },
      { t: 'Shipping a Windows .exe', k: 'tip', show: 'cli il clr mc', e: 'cli>il|dotnet publish|hot;il>clr|bundled runtime|ok;clr>mc|run|ok', hot: 'cli', hl: ['dotnet publish'],
        p: '`dotnet publish -r win-x64 --self-contained` bundles your app **and** the runtime, so it runs on a Windows machine that has no .NET installed. Without `--self-contained` the output is smaller but needs the runtime installed.',
        v: { output: 'Hello.exe', runtime: 'included' } },
    ],
    tl: ['`dotnet new`, `dotnet build`, `dotnet run`, `dotnet publish`: one CLI for the whole job.', '`.csproj` = the project file: target framework, output type, NuGet packages.', 'C# compiles to IL in a `.dll`, like Java bytecode in a `.jar`.', 'The CLR loads IL, JIT-compiles it and garbage-collects, like the JVM.', 'Top-level statements: the compiler writes `Main` for you.'],
    cs: `dotnet new console -n Hello
dotnet run
dotnet add package Newtonsoft.Json
dotnet publish -c Release -r win-x64 --self-contained`,
    iq: [
      { q: 'What is the CLR and what is IL?', lvl: 'core', a: 'IL (Intermediate Language) is the platform-neutral instruction set the C# compiler emits into .dll or .exe assemblies. The CLR (Common Language Runtime) is the virtual machine that loads those assemblies, verifies and JIT-compiles IL to native code, manages memory with a garbage collector, and handles exceptions and threads. It is the .NET counterpart of the JVM and bytecode.' },
      { q: 'What is the difference between .NET Framework and modern .NET?', lvl: 'mid', a: '.NET Framework (up to 4.8) is the older Windows-only runtime that ships with Windows. Modern .NET (formerly .NET Core, now .NET 5 and later) is open source and cross-platform, runs on Windows, Linux and macOS, and is where new features go. New projects should target modern .NET.' },
    ],
    quiz: [
      { q: 'What does the C# compiler put inside `Hello.dll`?', o: ['x64 machine code', 'IL that the CLR compiles at run time', 'Java bytecode', 'The C# source, zipped'], a: 1, x: 'C# compiles to IL; the CLR\'s JIT turns it into machine code while the program runs.' },
    ],
  });

  /* ------------------------------------------------------------ value vs reference */
  JU.lesson({
    id: 'value-reference', mod: 'basics', title: 'Value types and reference types',
    sub: 'int and struct are copied, class objects are shared through references. Plus nullable types, ?. and ??.',
    tags: 'value type reference type struct class stack heap copy nullable int? string? null conditional coalescing',
    alt: 'Two struct variables each hold their own copy of a point, while two class variables point at one shared box object on the heap.',
    nodes: {
      a: N(0, 0, 'a = 5\nint', 'stack', 2.8, 1.8),
      b: N(0, 3, 'b = 5 → 10\nint', 'stack', 2.8, 1.8),
      p1: N(4.6, 0, 'p1 { X=1 }\nstruct', 'stack', 3, 1.8),
      p2: N(4.6, 3, 'p2 { X=1 }\ncopy', 'stack', 3, 1.8),
      b1: N(0, 7, 'b1\nreference', 'stack', 2.8, 1.8),
      b2: N(0, 10, 'b2\nreference', 'stack', 2.8, 1.8),
      box: N(5.4, 8.4, 'Box object\nSize = 1', 'obj', 3.2, 2),
      nul: N(10.2, 3, 'name = null\nstring?', 'ghost', 3.2, 1.8),
    },
    code: `
int a = 5;                // value type: the number lives in the variable
int b = a;                // copies the value
b = 10;                   // a is still 5

Point p1 = new Point { X = 1, Y = 2 };
Point p2 = p1;            // the whole struct is copied
p2.X = 99;                // p1.X is still 1

Box b1 = new Box { Size = 1 };
Box b2 = b1;              // copies the reference: same object
b2.Size = 99;             // b1.Size is now 99 too

int? maybe = null;        // nullable value type (Nullable<int>)
string? name = null;      // nullable reference: compiler warns on unchecked use
Console.WriteLine(name?.Length ?? 0);   // ?. and ?? avoid a NullReferenceException

struct Point { public int X; public int Y; }   // struct = value type
class Box { public int Size; }                  // class  = reference type`,
    vt: 'Variables',
    steps: [
      { t: 'Value types hold the value', k: 'concept', show: 'a b', e: 'a>b|copy|ok', hot: 'b', hl: ['int a = 5', 'int b = a', 'b = 10'],
        p: '`int`, `double`, `bool`, `char`, `decimal` and every **struct** are **value types**: the variable holds the value itself. Assigning copies it, so changing `b` never touches `a`. Same as Java primitives.',
        v: { a: '5', b: '10' } },
      { t: 'Structs are copied whole', k: 'code', show: 'a b p1 p2', e: 'p1>p2|copy all fields|hot', lb: { p2: 'p2 { X=99 }\nown copy' }, hot: 'p2', hl: ['Point p1', 'Point p2 = p1', 'p2.X = 99', 'struct Point'],
        p: 'This is new for Java developers: C# lets you define your own value types with `struct`. `p2 = p1` copies every field, so `p2.X = 99` changes only `p2`. `DateTime`, `TimeSpan` and `Guid` are structs.\n\nUse a struct for small, simple values. Use a class for almost everything else.',
        v: { 'p1.X': '1', 'p2.X': '99' } },
      { t: 'Classes are shared by reference', k: 'code', show: 'b1 b2 box', rm: 'a b p1 p2', e: 'b1>box|ref|ref;b2>box|ref|hot', lb: { box: 'Box object\nSize = 99' }, hot: 'box', hl: ['Box b1', 'Box b2 = b1', 'b2.Size = 99', 'class Box'],
        p: 'A `class` is a **reference type**, exactly like a Java object. The object lives on the heap and the variable holds a reference to it. `b2 = b1` copies the reference, so both variables see the change. `string` is a reference type too, but immutable, as in Java.',
        v: { 'b1.Size': '99', 'b2.Size': '99', objects: '1' } },
      { t: 'Nullable types', k: 'code', show: 'b1 b2 box nul', e: 'b1>box|ref|ref;b2>box|ref|ref', hot: 'nul', hl: ['int? maybe', 'string? name'],
        p: 'A value type cannot be null, so `int?` (short for `Nullable<int>`) adds that option. With `<Nullable>enable</Nullable>` the compiler also tracks references: `string` means "never null", `string?` means "might be null", and you get a warning if you use a `string?` without checking.',
        v: { maybe: 'null', name: 'null' } },
      { t: '?. and ??', k: 'tip', show: 'nul', rm: 'b1 b2 box', e: '', ks: { nul: 'ok' }, lb: { nul: 'name?.Length ?? 0\n= 0' }, hot: 'nul', hl: ['name?.Length ?? 0'],
        p: '`name?.Length` gives `null` instead of throwing when `name` is null. `x ?? 0` means "use `x`, or `0` if it is null". Together they replace the `if (name != null)` checks you would write in Java.',
        v: { result: '0' } },
    ],
    tl: ['Value types (`int`, `bool`, `decimal`, `struct`) are copied on assignment.', 'Reference types (`class`, `string`, arrays) share one object.', '`struct` is a user-defined value type; keep structs small.', '`int?` is a nullable value type; `string?` marks a reference that may be null.', '`?.` and `??` handle null without if-checks.'],
    cs: `int? n = null;  int x = n ?? 0;
string? s = null;  int len = s?.Length ?? 0;
struct P { public int X; }   // copied
class  B { public int X; }   // shared`,
    iq: [
      { q: 'What is the difference between a struct and a class in C#?', lvl: 'core', a: 'A struct is a value type: variables hold the data and assignment copies it; it cannot inherit from another struct or class, and cannot be null unless it is a Nullable<T>. A class is a reference type: variables hold references to a heap object, assignment shares the object, and it supports inheritance. Structs suit small immutable values like points or money amounts; classes suit everything else.' },
      { q: 'What does `int?` mean and how is it different from `string?`?', lvl: 'mid', a: '`int?` is Nullable<int>, a real struct type that wraps an int plus a HasValue flag, so it can hold null. `string?` is a nullable reference type annotation: at run time it is the same `string`; the annotation only tells the compiler the value may be null so it can warn about unchecked use.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `var p1 = new Point { X = 1 };
var p2 = p1;
p2.X = 5;
Console.WriteLine(p1.X);

struct Point { public int X; }`, o: ['1', '5', '0', 'Compile error'], a: 0, x: 'Point is a struct, so `p2` is a copy. Changing it leaves `p1.X` at 1. With `class Point` the answer would be 5.' },
    ],
  });

  /* ------------------------------------------------------------ classes, properties, records */
  JU.lesson({
    id: 'classes-records', mod: 'basics', title: 'Classes, properties and records',
    sub: 'Properties replace getters and setters, var infers types, records give you immutable data with value equality, and : means both extends and implements.',
    tags: 'class property get set init private set constructor var record with interface inheritance decimal',
    alt: 'An Account object exposes Owner and Balance properties; outside code can read Balance but only Deposit can change it. A record Order is copied with one changed value.',
    nodes: {
      acc: N(0, 0, 'Account\nOwner · Balance', 'obj', 3.6, 2.2),
      out: N(0, 4.4, 'caller\nacc.Balance', 'stack', 3.2, 2),
      dep: N(5.4, 0, 'Deposit(500m)\nonly writer', 'acc', 3.6, 2),
      o1: N(5.4, 4.4, 'o1: Order\nBook · 299', 'ref', 3.4, 2),
      o2: N(10.4, 4.4, 'o2: Order\nBook · 249', 'ok', 3.4, 2),
      ip: N(10.4, 0, 'IPayment\ninterface', 'vio', 3.2, 2),
      upi: N(10.4, -3.6, 'UpiPayment\n: IPayment', 'obj', 3.4, 2),
    },
    code: `
var acc = new Account("Asha");    // var: type is inferred, still statically typed
acc.Deposit(500m);                // m suffix = decimal literal (use decimal for money)
Console.WriteLine(acc.Balance);   // reading a property looks like reading a field
// acc.Balance = 1_000_000m;      // compile error: the setter is private

var o1 = new Order(1, "Book", 299m);
var o2 = o1 with { Price = 249m };                    // copy with one change
Console.WriteLine(o1 == new Order(1, "Book", 299m));  // True: compared by value

IPayment pay = new UpiPayment();
pay.Pay(o2.Price);

public class Account
{
    public string Owner { get; }                  // read-only auto-property
    public decimal Balance { get; private set; }  // anyone reads, only this class writes

    public Account(string owner) => Owner = owner;

    public void Deposit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentException("Amount must be positive");
        Balance += amount;
    }
}

// record: immutable data with value equality, like a Java record
public record Order(int Id, string Item, decimal Price);

// ':' is used for both "extends" and "implements"
public interface IPayment { void Pay(decimal amount); }
public class UpiPayment : IPayment
{
    public void Pay(decimal amount) => Console.WriteLine($"Paid {amount} by UPI");
}`,
    vt: 'Objects',
    steps: [
      { t: 'Properties, not getters', k: 'code', show: 'acc out', e: 'out>acc|get Balance|ref', hot: 'acc', hl: ['public string Owner { get; }', 'public decimal Balance { get; private set; }'],
        p: 'Where Java writes a private field plus `getBalance()` and `setBalance()`, C# writes a **property**: `public decimal Balance { get; private set; }`. The compiler creates the hidden field. Callers write `acc.Balance`, and each side (`get`, `set`) can have its own access level.',
        v: { Owner: '"Asha"', Balance: '0' } },
      { t: 'Only the class can change state', k: 'code', show: 'acc out dep', e: 'out>acc|get Balance|ref;dep>acc|Balance += 500|hot', lb: { acc: 'Account\nBalance = 500' }, hot: 'dep', hl: ['acc.Deposit(500m)', 'public void Deposit', 'Balance += amount', '// acc.Balance = 1_000_000m'],
        p: 'Because the setter is `private`, outside code cannot write `acc.Balance = 1_000_000m`; it has to call `Deposit`, which checks the amount. That is encapsulation, with less code than Java.\n\n`=>` on a member (`Account(string owner) => Owner = owner;`) is shorthand for a one-statement body.',
        v: { Balance: '500' } },
      { t: 'var and decimal', k: 'tip', show: 'acc dep', e: 'dep>acc|500m|ok', hot: 'acc', hl: ['var acc = new Account', 'acc.Deposit(500m)'],
        p: '`var` lets the compiler infer the type, like Java\'s `var`; the variable is still strongly typed. For money use `decimal` with the `m` suffix (`500m`): it stores base-10 digits exactly, so `0.1m + 0.2m` really is `0.3m`. `double` is for science and graphics.',
        v: { 'acc type': 'Account', '500m type': 'decimal' } },
      { t: 'Records for data', k: 'code', show: 'o1 o2', rm: 'acc out dep', e: 'o1>o2|with { Price = 249m }|hot', hot: 'o2', hl: ['public record Order', 'var o2 = o1 with', 'o1 == new Order'],
        p: 'A `record` declares an immutable data type in one line, with a constructor, properties, `ToString`, and **value equality**: two orders with the same values are `==`. The `with` expression copies a record and changes some values, leaving `o1` untouched.',
        v: { 'o1.Price': '299', 'o2.Price': '249', 'o1 == same values': 'True' } },
      { t: 'Interfaces and inheritance', k: 'concept', show: 'o2 ip upi', e: 'upi>ip|implements|hot;o2>ip|Pay(249)|ref', hot: 'upi', hl: ['public interface IPayment', 'public class UpiPayment : IPayment', 'IPayment pay = new UpiPayment()'],
        p: 'C# uses `:` for both `extends` and `implements`: `class UpiPayment : IPayment`. Interface names start with `I` by convention. Like Java, a class has one base class but can implement many interfaces. Methods are not virtual by default: mark them `virtual` in the base and `override` in the child.',
        v: { output: 'Paid 249 by UPI' } },
    ],
    tl: ['Properties (`{ get; private set; }`) replace getter and setter methods.', '`var` infers the type; the variable is still statically typed.', 'Use `decimal` (`500m`) for money.', '`record` = immutable data with value equality; `with` makes a changed copy.', '`:` means extends and implements; methods need `virtual` to be overridden.'],
    cs: `public decimal Balance { get; private set; }
public record Order(int Id, string Item, decimal Price);
var cheaper = order with { Price = 249m };
class UpiPayment : IPayment { }`,
    iq: [
      { q: 'What is a property in C# and how is it different from a field?', lvl: 'core', a: 'A field is a variable stored in the object. A property looks like a field to callers but is a pair of get and set accessor methods, so it can validate, compute values or restrict access (for example a public get with a private set). Auto-properties let the compiler create the backing field. Public data is exposed through properties, not public fields.' },
      { q: 'When would you use a record instead of a class?', lvl: 'mid', a: 'For data-carrying types where identity does not matter, such as DTOs, messages or value objects. Records give positional constructors, immutable init-only properties, value-based Equals and GetHashCode, a readable ToString, and non-destructive copies with `with`. Use a class when the object has behaviour and a changing state with its own identity.' },
    ],
    quiz: [
      { q: 'Given `public decimal Balance { get; private set; }`, which line outside the class compiles?', o: ['acc.Balance = 10m;', 'var b = acc.Balance;', 'acc.setBalance(10m);', 'acc.Balance++;'], a: 1, x: 'The getter is public, the setter private. Reading works; any write from outside, including `++`, does not compile.' },
    ],
  });

  /* ------------------------------------------------------------ collections & LINQ */
  JU.lesson({
    id: 'collections-linq', mod: 'basics', title: 'Collections and LINQ',
    sub: 'List and Dictionary for storage, LINQ for filtering, sorting and mapping, the C# answer to Java streams.',
    tags: 'list dictionary hashset array linq where select orderby tolist sum any foreach trygetvalue out deferred execution streams',
    alt: 'A list of prices flows through Where, OrderBy and Select steps and only runs when ToList is called at the end.',
    nodes: {
      list: N(0, 0, 'List<decimal>\n120 80 450 60 300', 'obj', 4, 2),
      dict: N(0, 4.4, 'Dictionary\npen:40 book:5', 'obj', 3.8, 2),
      wh: N(5.4, -2.6, 'Where\np < 200', 'vio', 3, 1.8),
      ob: N(5.4, 0.4, 'OrderBy\np', 'vio', 3, 1.8),
      se: N(5.4, 3.4, 'Select\np × 1.18', 'vio', 3, 1.8),
      res: N(10.4, 0.4, 'cheap\n70.8 94.4 141.6', 'ok', 3.6, 2),
      lazy: N(10.4, 4.4, 'no ToList yet\nnothing ran', 'ghost', 3.4, 2),
    },
    code: `
var prices = new List<decimal> { 120m, 80m, 450m, 60m };
prices.Add(300m);

var stock = new Dictionary<string, int>
{
    ["pen"] = 40,
    ["book"] = 5,
};
stock["pen"] -= 1;                                  // read, change, write back
if (stock.TryGetValue("lamp", out int lamps))       // no exception if missing
    Console.WriteLine(lamps);

// LINQ: like Java streams, works on any IEnumerable<T>
var cheap = prices
    .Where(p => p < 200m)        // filter
    .OrderBy(p => p)             // sort
    .Select(p => p * 1.18m)      // map: add 18% GST
    .ToList();                   // runs the query now

decimal total = prices.Sum();
bool anyOut = stock.Any(kv => kv.Value == 0);

foreach (var (item, count) in stock)               // deconstruct each key/value pair
    Console.WriteLine($"{item}: {count}");`,
    vt: 'Collections',
    steps: [
      { t: 'List<T>', k: 'code', show: 'list', hot: 'list', hl: ['var prices = new List<decimal>', 'prices.Add(300m)'],
        p: '`List<T>` is C#\'s `ArrayList`: a growable array. The `{ ... }` after `new` is a **collection initializer**. Unlike Java, generics work with value types directly: `List<decimal>` and `List<int>` store numbers without boxing them into objects.',
        v: { Count: '5' } },
      { t: 'Dictionary and TryGetValue', k: 'code', show: 'list dict', hot: 'dict', hl: ['var stock = new Dictionary<string, int>', 'stock["pen"] -= 1', 'stock.TryGetValue("lamp", out int lamps)'],
        p: '`Dictionary<TKey, TValue>` is the `HashMap`. The indexer `stock["pen"]` reads and writes, but reading a **missing** key throws `KeyNotFoundException` (Java would return null). `TryGetValue` returns `false` instead, and hands the value back through an `out` parameter.',
        v: { pen: '39', book: '5', lamp: 'missing → false' } },
      { t: 'A LINQ pipeline', k: 'code', show: 'list wh ob se lazy', e: 'list>wh|each price|ref;wh>ob|120 80 60|ref;ob>se|60 80 120|ref;se>lazy|not run yet|dash', hot: 'lazy', hl: ['.Where(p => p < 200m)', '.OrderBy(p => p)', '.Select(p => p * 1.18m)'],
        p: '**LINQ** methods chain like a Java stream: `Where` = `filter`, `Select` = `map`, `OrderBy` = `sorted`. `p => p < 200m` is a lambda.\n\nUntil you ask for the results, this pipeline is only a **recipe**: nothing has been filtered yet.',
        v: { cheap: '(query, not run)' } },
      { t: 'ToList runs it', k: 'deep', show: 'list wh ob se res', e: 'list>wh|each price|ref;wh>ob|120 80 60|ref;ob>se|60 80 120|ref;se>res|ToList()|ok', hot: 'res', hl: ['.ToList()'],
        p: '`ToList()`, `ToArray()`, `Sum()`, `Count()`, `First()` and `foreach` **execute** the query. This is called deferred execution.\n\nIt bites when the source changes: a query you build once and enumerate twice runs twice and can give two different answers. Call `ToList()` once if you need a fixed snapshot.',
        v: { cheap: '[70.8, 94.4, 141.6]', total: '1010' } },
      { t: 'foreach and deconstruction', k: 'tip', show: 'dict res', e: 'dict>res|Any(v == 0) → False|ref', hot: 'dict', hl: ['foreach (var (item, count) in stock)', 'stock.Any'],
        p: '`foreach` loops over anything enumerable. On a dictionary each item is a `KeyValuePair`, which you can split straight into `(item, count)`. `Any`, `All`, `Count`, `Sum`, `Max`, `GroupBy` and `First` cover most everyday questions about a collection.',
        v: { output: 'pen: 39, book: 5' } },
    ],
    tl: ['`List<T>` = ArrayList, `Dictionary<K,V>` = HashMap, `HashSet<T>` = HashSet.', 'A missing key with `dict[key]` throws; use `TryGetValue`.', 'LINQ: `Where` filter, `Select` map, `OrderBy` sort.', 'LINQ is deferred: `ToList`, `Sum`, `foreach` run it.', 'Generics work with value types without boxing.'],
    cs: `var cheap = prices.Where(p => p < 200m).OrderBy(p => p).ToList();
if (dict.TryGetValue(key, out var v)) { }
foreach (var (k, v) in dict) { }`,
    iq: [
      { q: 'What is deferred execution in LINQ?', lvl: 'mid', a: 'Most LINQ operators such as Where and Select do not run when called; they return an IEnumerable that describes the query. The work happens when the sequence is enumerated, for example by foreach, ToList, Count or First. Enumerating twice runs the query twice and sees any changes to the source. Materialise with ToList or ToArray when you need a stable snapshot or want to avoid repeated work.' },
      { q: 'How do you safely read a value from a Dictionary?', lvl: 'core', a: 'Use TryGetValue(key, out var value), which returns false instead of throwing when the key is missing, or ContainsKey before indexing. The indexer dict[key] throws KeyNotFoundException for a missing key, unlike Java\'s HashMap.get which returns null. GetValueOrDefault(key) is another option.' },
    ],
    quiz: [
      { q: 'What is printed?', code: `var nums = new List<int> { 1, 2, 3 };
var big = nums.Where(n => n > 1);
nums.Add(4);
Console.WriteLine(big.Count());`, o: ['2', '3', '4', 'Exception'], a: 1, x: 'The query runs at `Count()`, after 4 was added, so it counts 2, 3 and 4.' },
    ],
  });
})();
