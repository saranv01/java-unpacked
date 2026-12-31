(function () {
  const N = JU.N;
  JU.mod({ id: 'everyday', n: '02', title: 'Everyday C#', blurb: 'The parts of C# you use in every real program: exceptions and using, async and await, and working with files and paths.' });

  /* ------------------------------------------------------------ exceptions & using */
  JU.lesson({
    id: 'exceptions-using', mod: 'everyday', title: 'Exceptions and using',
    sub: 'try, catch and finally work like Java, but there are no checked exceptions. using is C#\'s try-with-resources.',
    tags: 'exception try catch finally throw rethrow tryparse using idisposable dispose filenotfoundexception formatexception',
    alt: 'An exception thrown inside try jumps to the matching catch block, then finally runs. A using declaration calls Dispose when the scope ends.',
    nodes: {
      tr: N(0, 0, 'try\nReadAllText · Parse', 'stack', 3.8, 2),
      c1: N(5.4, -2.4, 'catch\nFileNotFound', 'ghost', 3.4, 1.8),
      c2: N(5.4, 0.8, 'catch\nFormatException', 'warn', 3.6, 1.8),
      fin: N(10.6, 0.8, 'finally\nalways runs', 'ok', 3.2, 1.8),
      tp: N(0, 4.6, 'int.TryParse\nfalse, no throw', 'ok', 3.6, 2),
      us: N(5.4, 4.6, 'using var writer\nStreamWriter', 'ref', 3.8, 2),
      dis: N(10.6, 4.6, 'Dispose()\nfile closed', 'acc', 3.2, 2),
    },
    code: `
try
{
    string text = File.ReadAllText("config.json");
    int port = int.Parse("80a");             // throws FormatException
}
catch (FileNotFoundException ex)
{
    Console.WriteLine($"Missing file: {ex.FileName}");
}
catch (FormatException)
{
    Console.WriteLine("Port is not a number");
}
finally
{
    Console.WriteLine("always runs");
}

// No checked exceptions in C#: nothing forces a catch or a 'throws' clause.
// Prefer TryParse when bad input is normal, not exceptional.
if (!int.TryParse("80a", out int port2)) Console.WriteLine("bad port");

// using = try-with-resources: Dispose() runs when the scope ends
using var writer = new StreamWriter("log.txt");
writer.WriteLine("started");

// Rethrow without losing the stack trace
try { Risky(); }
catch (Exception ex)
{
    Console.WriteLine(ex.Message);
    throw;                                    // not 'throw ex;'
}

static void Risky() => throw new InvalidOperationException("boom");`,
    vt: 'Flow',
    steps: [
      { t: 'try and catch', k: 'code', show: 'tr c1 c2', e: 'tr>c2|FormatException|hot;tr>c1|not thrown|dash', hot: 'c2', hl: ['int port = int.Parse("80a")', 'catch (FileNotFoundException ex)', 'catch (FormatException)'],
        p: 'Say `config.json` exists but the port text is `"80a"`. `int.Parse` throws a `FormatException`, the rest of `try` is skipped, and the **first** `catch` whose type matches runs. Order catches from most specific to most general, as in Java. You can leave out the variable when you do not need it: `catch (FormatException)`.',
        v: { thrown: 'FormatException', handled: 'yes' } },
      { t: 'finally always runs', k: 'concept', show: 'tr c1 c2 fin', e: 'tr>c2|FormatException|hot;c2>fin|then|ok', hot: 'fin', hl: ['finally', 'Console.WriteLine("always runs")'],
        p: '`finally` runs whether the `try` finished, a `catch` handled something, or an exception is still flying. Use it for clean-up, or better, use `using` (two steps on).',
        v: { output: 'Port is not a number, always runs' } },
      { t: 'No checked exceptions', k: 'pitfall', show: 'tp', rm: 'tr c1 c2 fin', e: '', hot: 'tp', hl: ['if (!int.TryParse("80a", out int port2))'],
        p: 'C# has **no checked exceptions**: no `throws` clause, and the compiler never forces a `catch`. That is less ceremony, but you must read the docs to know what a method throws.\n\nFor input that is often wrong (user text, file contents), use the **Try** pattern: `int.TryParse` returns `false` instead of throwing, and exceptions stay for truly unexpected problems.',
        v: { 'TryParse result': 'false', port2: '0' } },
      { t: 'using disposes for you', k: 'code', show: 'tp us dis', e: 'us>dis|end of scope|ok', hot: 'dis', hl: ['using var writer = new StreamWriter("log.txt")', 'writer.WriteLine("started")'],
        p: 'Files, network streams and database connections implement `IDisposable`. A `using` declaration calls `Dispose()` when the variable goes out of scope, even if an exception is thrown. It is the same idea as Java\'s try-with-resources, and the older block form `using (var w = ...) { }` still works.',
        v: { 'log.txt': 'closed and flushed' } },
      { t: 'Rethrow with throw;', k: 'tip', show: 'tr fin', rm: 'tp us dis', e: 'tr>fin|rethrow|hot', lb: { tr: 'try\nRisky()', fin: 'caller\nfull stack trace' }, ks: { fin: 'warn' }, hot: 'tr', hl: ['throw;                                    // not', 'static void Risky()'],
        p: 'Inside a `catch`, a bare `throw;` re-throws the same exception with its original stack trace. `throw ex;` resets the trace to this line, so you lose where the error really started. Log, then `throw;`.',
        v: { rethrown: 'InvalidOperationException', trace: 'kept' } },
    ],
    tl: ['`try` / `catch` / `finally` work like Java; most specific catch first.', 'No checked exceptions and no `throws` clause.', 'Use `TryParse`-style methods when bad input is expected.', '`using` calls `Dispose()` at the end of the scope (try-with-resources).', 'Rethrow with `throw;`, not `throw ex;`, to keep the stack trace.'],
    cs: `if (!int.TryParse(text, out var n)) { /* bad input */ }
using var file = File.OpenRead(path);
catch (Exception ex) { Log(ex); throw; }`,
    iq: [
      { q: 'What is the difference between `throw;` and `throw ex;` in a catch block?', lvl: 'mid', a: '`throw;` rethrows the current exception unchanged, keeping its original stack trace. `throw ex;` throws the same object again but resets the stack trace to the current line, so the original location of the error is lost. Use `throw;`, or wrap it with `throw new SomeException("context", ex)` to add information while keeping the inner exception.' },
      { q: 'What does the using statement do?', lvl: 'core', a: 'It guarantees Dispose() is called on an IDisposable object when the scope ends, even if an exception is thrown, by compiling to a try/finally. It is used for files, streams, database connections, HTTP responses and other unmanaged resources. It matches Java\'s try-with-resources and AutoCloseable.' },
    ],
    quiz: [
      { q: 'Which call never throws on the input "abc"?', o: ['int.Parse("abc")', 'Convert.ToInt32("abc")', 'int.TryParse("abc", out var n)', 'checked((int)"abc")'], a: 2, x: '`TryParse` returns false and sets `n` to 0. `int.Parse` and `Convert.ToInt32` throw FormatException; the last line does not compile.' },
    ],
  });

  /* ------------------------------------------------------------ async/await */
  JU.lesson({
    id: 'async-await', mod: 'everyday', title: 'async and await',
    sub: 'A Task is work that finishes later. await waits for it without blocking the thread, so one thread can serve many slow operations.',
    tags: 'async await task task<t> whenall httpclient non-blocking thread result wait deadlock async void',
    alt: 'The program starts an HTTP request that returns a Task, continues with other work, and awaits the task, freeing the thread until the response arrives.',
    nodes: {
      main: N(0, 0, 'your code\nthread 1', 'stack', 3.4, 2),
      task: N(5.4, 0, 'Task<string>\nrunning…', 'warn', 3.4, 2),
      net: N(10.6, 0, 'network\nexample.com', 'ref', 3.4, 2),
      free: N(0, 4.2, 'thread 1\nfree for other work', 'ok', 3.8, 2),
      ta: N(5.4, 4.2, 'task a', 'warn', 2.6, 1.6), tb: N(5.4, 6.8, 'task b', 'warn', 2.6, 1.6),
      all: N(10.6, 5.4, 'Task.WhenAll\nboth done', 'ok', 3.4, 2),
      bad: N(0, 8.4, '.Result\nthread blocked', 'bad', 3.4, 2),
    },
    code: `
using var http = new HttpClient();

Console.WriteLine("1. start");
Task<string> page = http.GetStringAsync("https://example.com");  // request starts
Console.WriteLine("2. free to do other work");
string html = await page;                // wait without blocking the thread
Console.WriteLine($"3. got {html.Length} chars");

// Start two requests, then wait for both
var a = http.GetStringAsync("https://example.com/");
var b = http.GetStringAsync("https://example.org/");
string[] both = await Task.WhenAll(a, b);

int words = await CountWordsAsync("notes.txt");

// Your own async method returns Task or Task<T>
static async Task<int> CountWordsAsync(string path)
{
    string text = await File.ReadAllTextAsync(path);
    return text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
}

// Avoid: page.Result or page.Wait() block the thread (and can deadlock in UI apps)
// Avoid: async void, except for UI event handlers`,
    vt: 'Threads',
    steps: [
      { t: 'A Task is a promise', k: 'concept', show: 'main task net', e: 'main>task|GetStringAsync|hot;task>net|request sent|ref', hot: 'task', hl: ['Task<string> page = http.GetStringAsync'],
        p: 'Methods ending in `Async` start the work and return a **Task** straight away. `Task<string>` means "a string will be ready later". It is like Java\'s `CompletableFuture<String>`.',
        v: { page: 'Task (running)', printed: '1. start' } },
      { t: 'Keep working meanwhile', k: 'code', show: 'main task net', e: 'main>task|started|ref;task>net|waiting for reply|dash', hot: 'main', hl: ['Console.WriteLine("2. free to do other work")'],
        p: 'The request is on the network, and your code carries on with the next line. Nothing is waiting yet.',
        v: { page: 'Task (running)', printed: '1, 2' } },
      { t: 'await frees the thread', k: 'deep', show: 'task net free', e: 'net>task|response|ok;task>free|resume after await|hot', ks: { task: 'ok' }, lb: { task: 'Task<string>\ncompleted' }, hot: 'free', hl: ['string html = await page', 'Console.WriteLine($"3. got'],
        p: '`await page` means: if the task is not finished, **return the thread** to the pool and continue this method when it is. In a web server, that thread serves other requests while yours waits for the network. When the response comes, the method resumes after the `await` and `html` holds the string.\n\nA method that uses `await` must be marked `async` and return `Task` or `Task<T>`.',
        v: { html: '"<!doctype html>…"', printed: '1, 2, 3' } },
      { t: 'Run tasks side by side', k: 'code', show: 'ta tb all', rm: 'main task net free', e: 'ta>all|done|ok;tb>all|done|ok', hot: 'all', hl: ['var a = http.GetStringAsync', 'var b = http.GetStringAsync', 'await Task.WhenAll(a, b)', 'static async Task<int> CountWordsAsync'],
        p: 'Start both tasks first, then `await Task.WhenAll(a, b)`. The two requests overlap, so the total time is about the slower one, not the sum. Awaiting `a` and then starting `b` would run them one after the other.',
        v: { both: 'string[2]', time: '≈ max(a, b)' } },
      { t: 'Never block on a Task', k: 'pitfall', show: 'bad task', rm: 'ta tb all', e: 'bad>task|.Result waits|bad', ks: { task: 'warn' }, lb: { task: 'Task<string>\nrunning…' }, hot: 'bad', hl: ['// Avoid: page.Result', '// Avoid: async void'],
        p: '`task.Result` and `task.Wait()` **block** the current thread until the task ends. That wastes the thread, and in UI or old ASP.NET apps it can **deadlock** forever, because the task needs that same thread to finish. Go "async all the way": callers `await` too.\n\nAvoid `async void` too: nobody can await it and its exceptions crash the process. Event handlers are the one exception.',
        n: 'Interviewers ask: "Is async the same as multithreading?" No. await lets one thread wait for I/O without being stuck; it does not by itself create new threads.', nt: 'interview',
        v: { thread: 'blocked', risk: 'deadlock' } },
    ],
    tl: ['`Task` / `Task<T>` = work that finishes later (like CompletableFuture).', '`await` frees the thread while waiting; the method resumes afterwards.', 'Methods with `await` are `async` and return `Task` or `Task<T>`.', 'Start tasks first, then `await Task.WhenAll(...)` to overlap them.', 'Do not block with `.Result` / `.Wait()`; avoid `async void`.'],
    cs: `async Task<int> GetAsync() { var s = await http.GetStringAsync(url); return s.Length; }
var results = await Task.WhenAll(t1, t2);`,
    iq: [
      { q: 'What does `await` actually do?', lvl: 'mid', a: 'If the awaited task is already complete it continues immediately. Otherwise it registers the rest of the method as a continuation and returns control (and the thread) to the caller. When the task completes, the continuation runs, possibly on another thread, and the result is unwrapped or the exception rethrown. The compiler turns the async method into a state machine to do this.' },
      { q: 'Why is calling .Result on a Task dangerous?', lvl: 'adv', a: 'It blocks the calling thread until the task finishes, wasting a thread that could do other work. In environments with a synchronization context, such as WinForms, WPF or classic ASP.NET, the task\'s continuation needs that same thread, which is blocked, so the program deadlocks. It also wraps exceptions in AggregateException. Prefer await all the way up the call chain.' },
    ],
    quiz: [
      { q: 'Each request takes 2 seconds. About how long does this take?', code: `var a = http.GetStringAsync(url1);
var b = http.GetStringAsync(url2);
await Task.WhenAll(a, b);`, o: ['About 2 seconds', 'About 4 seconds', 'It never finishes', 'It blocks the thread for 4 seconds'], a: 0, x: 'Both requests start before anything is awaited, so they overlap.' },
    ],
  });

  /* ------------------------------------------------------------ files & paths */
  JU.lesson({
    id: 'files-paths', mod: 'everyday', title: 'Files, folders and paths',
    sub: 'File and Directory for quick jobs, Path to build paths that work on Windows and Linux, and special folders like Documents.',
    tags: 'file directory path combine readalllines readlines writealllines exists enumeratefiles fileinfo specialfolder verbatim string',
    alt: 'The program combines the Documents folder with a Reports folder, creates it, writes sales.csv and then reads it line by line.',
    nodes: {
      docs: N(0, 0, 'Documents\nSpecialFolder', 'stack', 3.4, 2),
      dir: N(5.2, 0, 'Reports\\\nCreateDirectory', 'obj', 3.6, 2),
      csv: N(10.4, 0, 'sales.csv\n3 lines', 'ref', 3.2, 2),
      read: N(10.4, 4.2, 'ReadLines\none line at a time', 'ok', 3.8, 2),
      info: N(5.2, 4.2, 'Path & FileInfo\nname · ext · size', 'vio', 3.8, 2),
      all: N(0, 4.2, 'ReadAllText\nwhole file in memory', 'warn', 3.8, 2),
    },
    code: `
string docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
string dir = Path.Combine(docs, "Reports");
Directory.CreateDirectory(dir);                  // no error if it already exists

string file = Path.Combine(dir, "sales.csv");     // right separator on every OS
File.WriteAllLines(file, new[] { "item,qty", "pen,40", "book,5" });

foreach (string line in File.ReadLines(file).Skip(1))   // streams line by line
{
    string[] parts = line.Split(',');
    Console.WriteLine($"{parts[0]} -> {parts[1]}");
}

Console.WriteLine(Path.GetFileName(file));        // sales.csv
Console.WriteLine(Path.GetExtension(file));       // .csv
Console.WriteLine(File.Exists(file));             // True

foreach (string path in Directory.EnumerateFiles(dir, "*.csv"))
    Console.WriteLine($"{path}: {new FileInfo(path).Length} bytes");

string small = File.ReadAllText(file);            // fine for small files only

// Verbatim string: backslashes are literal (handy for Windows paths)
string logs = @"C:\\Logs\\app";`,
    vt: 'Disk',
    steps: [
      { t: 'Start from a known folder', k: 'code', show: 'docs dir', e: 'docs>dir|Path.Combine|hot', hot: 'dir', hl: ['Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments)', 'Path.Combine(docs, "Reports")', 'Directory.CreateDirectory(dir)'],
        p: '`Environment.SpecialFolder` finds Documents, Desktop, AppData and others for the current user, wherever Windows keeps them. `Path.Combine` joins parts with the right separator, and `Directory.CreateDirectory` creates the whole path, doing nothing if it already exists.',
        v: { dir: 'C:\\Users\\asha\\Documents\\Reports' } },
      { t: 'Write a file in one line', k: 'code', show: 'docs dir csv', e: 'docs>dir|Combine|ref;dir>csv|WriteAllLines|hot', hot: 'csv', hl: ['File.WriteAllLines(file'],
        p: 'The static `File` class covers quick jobs: `WriteAllText`, `WriteAllLines`, `AppendAllText`, `Copy`, `Move`, `Delete`. Each opens the file, does the job and closes it. They overwrite an existing file.',
        v: { 'sales.csv': '3 lines' } },
      { t: 'Read line by line', k: 'code', show: 'dir csv read all', e: 'csv>read|ReadLines (streamed)|ok;csv>all|ReadAllText|dash', hot: 'read', hl: ['File.ReadLines(file).Skip(1)', 'line.Split(\',\')', 'File.ReadAllText(file)'],
        p: '`File.ReadLines` gives one line at a time, so even a huge log never sits in memory at once, and it works with LINQ (`Skip(1)` drops the header). `ReadAllText` and `ReadAllLines` load everything: simple, but only for small files.',
        v: { output: 'pen -> 40, book -> 5' } },
      { t: 'Path and FileInfo', k: 'tip', show: 'dir csv info', e: 'csv>info|inspect|hot', hot: 'info', hl: ['Path.GetFileName(file)', 'Path.GetExtension(file)', 'File.Exists(file)', 'Directory.EnumerateFiles(dir, "*.csv")'],
        p: '`Path` only works on strings (name, extension, folder, temp path); it never touches the disk. `File.Exists` and `Directory.EnumerateFiles` do look at the disk, and `FileInfo` gives size and dates.',
        v: { name: 'sales.csv', ext: '.csv', exists: 'True' } },
      { t: 'Windows paths and @', k: 'pitfall', show: 'info', rm: 'docs dir csv read all', e: '', lb: { info: '@"C:\\Logs\\app"\nverbatim string' }, ks: { info: 'acc' }, hot: 'info', hl: ['string logs = @"C:'],
        p: 'In a normal string `"C:\\new"` the `\\n` is a newline. Put `@` in front to make a **verbatim** string where backslashes are literal: `@"C:\\Logs\\app"`. Better still, build paths with `Path.Combine` and do not hard-code drive letters.',
        v: { logs: 'C:\\Logs\\app' } },
    ],
    tl: ['`Environment.GetFolderPath(SpecialFolder.X)` finds user folders.', '`Path.Combine` builds paths with the right separator.', '`File.WriteAllLines` / `ReadAllText` for small, quick jobs.', '`File.ReadLines` streams big files line by line.', '`@"C:\\path"` verbatim strings keep backslashes literal.'],
    cs: `var path = Path.Combine(dir, "sales.csv");
foreach (var line in File.ReadLines(path)) { }
File.WriteAllText(path, text);
string win = @"C:\\Temp\\out.txt";`,
    iq: [
      { q: 'What is the difference between File.ReadAllLines and File.ReadLines?', lvl: 'core', a: 'ReadAllLines reads the whole file into a string array before returning. ReadLines returns a lazy IEnumerable<string> that reads one line at a time as you enumerate, so it uses little memory on large files and lets you stop early. Use ReadLines for big or unknown-size files.' },
      { q: 'Why use Path.Combine instead of concatenating strings?', lvl: 'core', a: 'It inserts the correct directory separator for the OS, avoids doubled or missing separators, and handles rooted paths. Concatenation such as dir + "\\\\" + name breaks on Linux and is easy to get wrong.' },
    ],
    quiz: [
      { q: 'What does `Directory.CreateDirectory(dir)` do if `dir` already exists?', o: ['Throws IOException', 'Deletes and recreates it', 'Nothing; it returns the existing folder', 'Creates "Reports (2)"'], a: 2, x: 'It creates any missing folders in the path and silently succeeds if they exist.' },
    ],
  });
})();
