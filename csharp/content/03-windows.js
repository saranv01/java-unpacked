(function () {
  const N = JU.N;
  JU.mod({ id: 'windows', n: '03', title: 'Windows basics from C#', blurb: 'Small Windows jobs from code: run a command and read its output, use certutil and the certificate store, and read environment variables, folders and the registry.' });

  /* ------------------------------------------------------------ run a command */
  JU.lesson({
    id: 'run-command', mod: 'windows', title: 'Run a command from C#',
    sub: 'Start cmd, PowerShell or any .exe with Process and ProcessStartInfo, capture what it prints, and check its exit code.',
    tags: 'process start processstartinfo cmd /c powershell redirectstandardoutput useshellexecute createnowindow exit code argumentlist ipconfig ping',
    alt: 'Your program starts cmd.exe with /c ipconfig, the child process writes to standard output and standard error, your program reads both, waits for exit and reads the exit code.',
    nodes: {
      app: N(0, 0, 'your app\nProcess.Start', 'stack', 3.6, 2),
      psi: N(0, 4.2, 'ProcessStartInfo\ncmd.exe /c ipconfig', 'obj', 4, 2),
      child: N(5.6, 0, 'cmd.exe\nruns ipconfig', 'acc', 3.4, 2),
      out: N(11, -2.2, 'stdout\nIPv4 Address…', 'ok', 3.4, 1.8),
      err: N(11, 1, 'stderr\n(empty)', 'ghost', 3.2, 1.8),
      code: N(5.6, 4.6, 'ExitCode\n0 = success', 'vio', 3.2, 1.8),
      args: N(11, 4.6, 'ArgumentList\nping -n 2 host', 'ref', 3.8, 1.8),
    },
    code: `
using System.Diagnostics;

var psi = new ProcessStartInfo
{
    FileName = "cmd.exe",
    Arguments = "/c ipconfig",            // /c = run this command, then exit
    RedirectStandardOutput = true,         // capture what it prints
    RedirectStandardError = true,
    UseShellExecute = false,               // required for redirection
    CreateNoWindow = true,                 // no console window pops up
};

using var proc = Process.Start(psi)!;
Task<string> errTask = proc.StandardError.ReadToEndAsync();  // read both streams at once
string output = proc.StandardOutput.ReadToEnd();
proc.WaitForExit();
string errors = await errTask;

Console.WriteLine(output);
Console.WriteLine($"Exit code: {proc.ExitCode}");   // 0 usually means success

// Run an .exe directly and pass arguments safely, one by one
var ping = new ProcessStartInfo("ping") { RedirectStandardOutput = true };
ping.ArgumentList.Add("-n");
ping.ArgumentList.Add("2");
ping.ArgumentList.Add("example.com");
using var p2 = Process.Start(ping)!;
Console.WriteLine(await p2.StandardOutput.ReadToEndAsync());
await p2.WaitForExitAsync();

// PowerShell works the same way:
//   FileName = "powershell.exe", Arguments = "-NoProfile -Command Get-Date"

// Open a file or a web page with its default app
Process.Start(new ProcessStartInfo("notes.txt") { UseShellExecute = true });`,
    vt: 'Process',
    steps: [
      { t: 'Describe the command', k: 'code', show: 'psi', hot: 'psi', hl: ['FileName = "cmd.exe"', 'Arguments = "/c ipconfig"'],
        p: '`ProcessStartInfo` says what to run. To run a **cmd** command such as `ipconfig`, `dir` or `mkdir`, start `cmd.exe` with `/c` and the command: `/c` means "run this, then close". Built-in commands like `dir` only exist inside cmd, so they always need it.',
        v: { FileName: 'cmd.exe', Arguments: '/c ipconfig' } },
      { t: 'Capture the output', k: 'code', show: 'psi app', e: 'psi>app|settings|ref', hot: 'app', hl: ['RedirectStandardOutput = true', 'RedirectStandardError = true', 'UseShellExecute = false', 'CreateNoWindow = true'],
        p: 'By default the child prints to its own console. `RedirectStandardOutput` and `RedirectStandardError` send that text to your program instead. Redirection needs `UseShellExecute = false`, and `CreateNoWindow = true` stops a black console window flashing up.',
        v: { redirect: 'stdout + stderr', window: 'hidden' } },
      { t: 'Start it and read', k: 'deep', show: 'psi app child out err', e: 'app>child|Process.Start|hot;child>out|writes|ok;child>err|writes|dash;out>app|ReadToEnd|ok', hot: 'child', hl: ['using var proc = Process.Start(psi)!', 'proc.StandardError.ReadToEndAsync()', 'proc.StandardOutput.ReadToEnd()'],
        p: '`Process.Start` launches `cmd.exe`, which runs `ipconfig`. You read everything it printed with `ReadToEnd`.\n\nRead **both** streams at the same time (stderr in the background with `ReadToEndAsync`). If you read stdout first and the child fills the stderr buffer, both programs wait on each other forever.',
        v: { output: 'Windows IP Configuration…', errors: '""' } },
      { t: 'Wait and check the exit code', k: 'code', show: 'app child out code', e: 'child>code|exits|hot;code>app|proc.ExitCode|ok', hot: 'code', hl: ['proc.WaitForExit()', 'proc.ExitCode'],
        p: '`WaitForExit()` waits until the process ends. Then `ExitCode` tells you how it went: by convention `0` is success and anything else is an error code. Check it before trusting the output, the way scripts check `%ERRORLEVEL%`.',
        v: { ExitCode: '0' } },
      { t: 'Run an .exe with safe arguments', k: 'tip', show: 'app args', rm: 'psi child out err code', e: 'app>args|ping.exe|hot', hot: 'args', hl: ['new ProcessStartInfo("ping")', 'ping.ArgumentList.Add'],
        p: 'You do not need cmd for a real program like `ping`, `git` or `certutil`: put its name in `FileName`. Add arguments one by one with `ArgumentList`, and .NET quotes them correctly, even with spaces. Never glue user input into a command string: someone could type `& del *`.',
        v: { command: 'ping -n 2 example.com' } },
      { t: 'PowerShell and default apps', k: 'concept', show: 'app args', e: 'app>args|powershell.exe|ref', lb: { args: 'powershell.exe\n-Command Get-Date' }, hot: 'app', hl: ['//   FileName = "powershell.exe"', 'UseShellExecute = true'],
        p: 'PowerShell works the same way: `FileName = "powershell.exe"` with `-NoProfile -Command ...`. To open a file or URL in its default app (Notepad, the browser), set `UseShellExecute = true` instead; that is like double-clicking it in Explorer.',
        v: { opens: 'notes.txt in Notepad' } },
    ],
    tl: ['`ProcessStartInfo` + `Process.Start` run any program.', 'cmd built-ins need `cmd.exe /c <command>`.', 'Capture output: `RedirectStandardOutput = true`, `UseShellExecute = false`.', 'Read stdout and stderr together; then `WaitForExit()` and check `ExitCode` (0 = OK).', 'Pass arguments with `ArgumentList`, never by gluing user input into a string.'],
    cs: `var psi = new ProcessStartInfo("cmd.exe", "/c ipconfig")
{ RedirectStandardOutput = true, UseShellExecute = false, CreateNoWindow = true };
using var p = Process.Start(psi)!;
string text = p.StandardOutput.ReadToEnd();
p.WaitForExit();  int code = p.ExitCode;`,
    iq: [
      { q: 'How do you run a command and capture its output in C#?', lvl: 'core', a: 'Create a ProcessStartInfo with FileName (for example cmd.exe with Arguments "/c dir", or the program itself), set RedirectStandardOutput and RedirectStandardError to true and UseShellExecute to false, start it with Process.Start, read StandardOutput and StandardError (one of them asynchronously to avoid a buffer deadlock), call WaitForExit and check ExitCode.' },
      { q: 'What does UseShellExecute change?', lvl: 'mid', a: 'With true, Windows opens the target through the shell, like double-clicking: it can open documents and URLs with their default app and supports verbs such as "runas" for elevation, but you cannot redirect input or output. With false, the executable is started directly, which allows redirecting stdin, stdout and stderr and hiding the window. Modern .NET defaults to false.' },
    ],
    quiz: [
      { q: 'This throws an exception. Why?', code: `var psi = new ProcessStartInfo("dir") { RedirectStandardOutput = true, UseShellExecute = false };
Process.Start(psi);`, o: ['dir needs admin rights', 'dir is a cmd built-in, not an .exe; use cmd.exe /c dir', 'RedirectStandardOutput is not allowed', 'Process.Start needs await'], a: 1, x: 'There is no dir.exe. Commands like dir, copy and echo live inside cmd.exe.' },
    ],
  });

  /* ------------------------------------------------------------ certutil */
  JU.lesson({
    id: 'certutil', mod: 'windows', title: 'certutil and certificates',
    sub: 'Call Windows\' certutil to hash, encode and inspect, do the same thing in pure .NET, and read the certificate store.',
    tags: 'certutil hashfile sha256 checksum encode decode base64 store dump certificate x509store x509certificate2 hash',
    alt: 'Your program runs certutil -hashfile on a download and parses the second line of its output, computes the same SHA-256 with .NET, compares both, and lists certificates from the personal store.',
    nodes: {
      app: N(0, 0, 'your app', 'stack', 3, 1.8),
      cu: N(5.2, -2.2, 'certutil.exe\n-hashfile … SHA256', 'acc', 3.8, 2),
      lines: N(10.6, -2.2, 'output, line 2\n3a7bd3e2…', 'ok', 3.6, 2),
      net: N(5.2, 2, 'SHA256.HashData\npure .NET', 'vio', 3.6, 2),
      eq: N(10.6, 2, 'hashes match\nTrue', 'ok', 3.2, 1.8),
      store: N(5.2, 6.2, 'X509Store\nCurrentUser\\My', 'ref', 3.6, 2),
      certs: N(10.6, 6.2, 'certificates\nSubject · NotAfter', 'obj', 3.8, 2),
    },
    code: `
using System.Diagnostics;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;

string file = @"C:\\Downloads\\setup.exe";

// 1) Call certutil to hash a file
//    Command line: certutil -hashfile C:\\Downloads\\setup.exe SHA256
var psi = new ProcessStartInfo("certutil") { RedirectStandardOutput = true };
psi.ArgumentList.Add("-hashfile");
psi.ArgumentList.Add(file);
psi.ArgumentList.Add("SHA256");

using var proc = Process.Start(psi)!;
string[] lines = proc.StandardOutput.ReadToEnd()
    .Split('\\n', StringSplitOptions.RemoveEmptyEntries);
proc.WaitForExit();
// line 1: "SHA256 hash of C:\\Downloads\\setup.exe:"
// line 2: the hash          line 3: "CertUtil: -hashfile command completed successfully."
string certutilHash = lines[1].Trim().Replace(" ", "");

// 2) The same hash in pure .NET, no external process
using (var stream = File.OpenRead(file))
{
    string dotnetHash = Convert.ToHexString(SHA256.HashData(stream));
    Console.WriteLine(certutilHash.Equals(dotnetHash, StringComparison.OrdinalIgnoreCase));
}

// 3) Other handy certutil commands
//    certutil -encode file.bin file.b64      Base64-encode a file
//    certutil -decode file.b64 file.bin      decode it back
//    certutil -user -store My                list your personal certificates
//    certutil -dump cert.cer                 show a certificate's details

// 4) Read the certificate store from C#
using var store = new X509Store(StoreName.My, StoreLocation.CurrentUser);
store.Open(OpenFlags.ReadOnly);
foreach (X509Certificate2 cert in store.Certificates)
    Console.WriteLine($"{cert.Subject}  expires {cert.NotAfter:d}");`,
    vt: 'certutil',
    steps: [
      { t: 'What certutil is', k: 'concept', show: 'app cu', e: 'app>cu|starts|ref', hot: 'cu', hl: ['//    Command line: certutil -hashfile'],
        p: '`certutil` is a command-line tool built into Windows for certificates and their stores. Developers mostly use it for three small jobs: **checksums** (`-hashfile`), **Base64** files (`-encode`, `-decode`) and **viewing certificates** (`-dump`, `-store`).\n\nThe classic use: a download page shows a SHA-256 checksum, and `certutil -hashfile setup.exe SHA256` tells you if your file matches.',
        v: { tool: 'certutil.exe', job: 'SHA-256 of setup.exe' } },
      { t: 'Call it from C#', k: 'code', show: 'app cu', e: 'app>cu|-hashfile file SHA256|hot', hot: 'cu', hl: ['new ProcessStartInfo("certutil")', 'psi.ArgumentList.Add("-hashfile")', 'psi.ArgumentList.Add(file)', 'psi.ArgumentList.Add("SHA256")'],
        p: 'It is just another program, so use `Process` from the previous lesson. Add the arguments one at a time with `ArgumentList`, so a path with spaces still works.',
        v: { args: '-hashfile, file, SHA256' } },
      { t: 'Parse its output', k: 'code', show: 'app cu lines', e: 'app>cu|-hashfile|ref;cu>lines|prints 3 lines|ok;lines>app|lines[1]|hot', hot: 'lines', hl: ['string[] lines = proc.StandardOutput.ReadToEnd()', '// line 1:', '// line 2:', 'lines[1].Trim().Replace(" ", "")'],
        p: 'certutil prints three lines: a heading, the hash, and a "completed successfully" line. Take the **second** line and remove spaces (older Windows versions put a space between every byte).\n\nParsing another tool\'s text is fragile: wording can change between Windows versions or languages. That is the reason for the next step.',
        v: { certutilHash: '3A7BD3E2…' } },
      { t: 'Same hash, pure .NET', k: 'tip', show: 'app cu lines net eq', e: 'cu>lines|line 2|ref;app>net|HashData(stream)|hot;lines>eq|compare|ref;net>eq|compare|ok', hot: 'eq', hl: ['Convert.ToHexString(SHA256.HashData(stream))', 'certutilHash.Equals(dotnetHash, StringComparison.OrdinalIgnoreCase)'],
        p: '`SHA256.HashData(stream)` computes the same checksum inside your program: no external process, no text parsing, and it runs on Linux too. `Convert.ToHexString` turns the bytes into hex, and the comparison ignores upper or lower case. Use certutil from the command line; use the .NET classes from code.',
        v: { certutil: '3A7BD3E2…', dotnet: '3A7BD3E2…', match: 'True' } },
      { t: 'Other certutil commands', k: 'concept', show: 'cu', rm: 'app lines net eq', e: '', lb: { cu: 'certutil\n-encode · -decode · -dump' }, hot: 'cu', hl: ['//    certutil -encode', '//    certutil -decode', '//    certutil -user -store My', '//    certutil -dump'],
        p: '- `-encode` / `-decode`: turn any file into Base64 text and back (handy for pasting a small binary into a config or email).\n- `-user -store My`: list the certificates in your personal store.\n- `-dump cert.cer`: show a certificate\'s subject, issuer, dates and thumbprint.\n- `-hashfile file MD5` or `SHA1`: other algorithms.',
        v: { encode: 'file → Base64', dump: 'certificate details' } },
      { t: 'Read the certificate store', k: 'code', show: 'app store certs', e: 'app>store|Open(ReadOnly)|hot;store>certs|Certificates|ok', hot: 'certs', hl: ['new X509Store(StoreName.My, StoreLocation.CurrentUser)', 'store.Open(OpenFlags.ReadOnly)', 'cert.Subject', 'cert.NotAfter'],
        p: 'Windows keeps certificates in **stores**: `My` (personal), `Root` (trusted roots) and others, for the current user or the whole machine. `X509Store` opens one, and each `X509Certificate2` gives you `Subject`, `Issuer`, `Thumbprint` and `NotAfter` (expiry). Open it `ReadOnly` unless you really mean to change it.',
        v: { store: 'CurrentUser\\My', listed: 'Subject + expiry' } },
    ],
    tl: ['`certutil -hashfile <file> SHA256` checks a download\'s checksum.', 'Run certutil with `Process` + `ArgumentList`; the hash is on output line 2.', 'In code prefer `SHA256.HashData` + `Convert.ToHexString`: no parsing.', '`certutil -encode` / `-decode` for Base64, `-dump` / `-store` for certificates.', '`X509Store` reads the Windows certificate stores from C#.'],
    cs: `certutil -hashfile setup.exe SHA256
certutil -encode in.bin out.b64
certutil -user -store My
string hex = Convert.ToHexString(SHA256.HashData(File.OpenRead(path)));`,
    iq: [
      { q: 'How would you verify a downloaded file\'s checksum on Windows?', lvl: 'core', a: 'From the command line, run `certutil -hashfile <file> SHA256` (or `Get-FileHash` in PowerShell) and compare the result with the published hash, ignoring case. In C#, open the file as a stream, call SHA256.HashData(stream), convert with Convert.ToHexString and compare using StringComparison.OrdinalIgnoreCase.' },
      { q: 'Why prefer .NET crypto classes over calling certutil from code?', lvl: 'mid', a: 'Calling certutil starts a separate process and forces you to parse text output that can differ between Windows versions and display languages. The .NET classes run in-process, return bytes directly, throw proper exceptions, are faster, and work cross-platform. certutil remains useful interactively and in scripts.' },
    ],
    quiz: [
      { q: 'Which line of `certutil -hashfile file SHA256` output holds the hash?', o: ['The first line', 'The second line', 'The last line', 'It is written to stderr'], a: 1, x: 'Line 1 is a heading, line 2 is the hash, line 3 says the command completed.' },
    ],
  });

  /* ------------------------------------------------------------ windows basics */
  JU.lesson({
    id: 'windows-basics', mod: 'windows', title: 'Environment, folders and the registry',
    sub: 'Check the OS, read environment variables and special folders, read a registry value, and find out if you are running as administrator.',
    tags: 'environment variable getenvironmentvariable path username machinename operatingsystem iswindows registry hklm hkcu openSubKey getvalue windowsidentity administrator uac runas',
    alt: 'The program checks it is on Windows, reads environment variables, opens a read-only registry key under HKEY_LOCAL_MACHINE to get the product name, and checks whether the current user is an administrator.',
    nodes: {
      os: N(0, 0, 'OperatingSystem\n.IsWindows()', 'stack', 3.6, 2),
      env: N(5.2, -2.2, 'environment\nUSERNAME · PATH', 'obj', 3.6, 2),
      fold: N(10.4, -2.2, 'special folders\nAppData · Temp', 'obj', 3.6, 2),
      reg: N(5.2, 2.2, 'registry HKLM\n…\\CurrentVersion', 'ref', 3.8, 2),
      val: N(10.4, 2.2, 'ProductName\n"Windows 10 Pro"', 'warn', 3.8, 2),
      adm: N(5.2, 6.4, 'WindowsPrincipal\nIsInRole(Admin)', 'vio', 3.8, 2),
      uac: N(10.4, 6.4, 'Verb = "runas"\nUAC prompt', 'acc', 3.6, 2),
    },
    code: `
using System.Diagnostics;
using System.Security.Principal;
using Microsoft.Win32;

// Guard Windows-only code
if (!OperatingSystem.IsWindows()) { Console.WriteLine("Windows only"); return; }

// Environment variables
string? user = Environment.GetEnvironmentVariable("USERNAME");
string path = Environment.GetEnvironmentVariable("PATH") ?? "";
Console.WriteLine($"{user} on {Environment.MachineName}, {path.Split(';').Length} PATH entries");
Environment.SetEnvironmentVariable("APP_MODE", "dev");   // this process and its children only

// Well-known folders
string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
string temp = Path.GetTempPath();

// Read the registry (reading is safe; writing can break Windows)
using RegistryKey? key = Registry.LocalMachine.OpenSubKey(
    @"SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion");
string? product = key?.GetValue("ProductName") as string;
string? build = key?.GetValue("CurrentBuild") as string;
Console.WriteLine($"{product}, build {build}");

// Am I running as administrator?
using var me = WindowsIdentity.GetCurrent();
bool isAdmin = new WindowsPrincipal(me).IsInRole(WindowsBuiltInRole.Administrator);
Console.WriteLine(isAdmin ? "Administrator" : "Standard user");

// Ask to restart elevated (Windows shows the UAC prompt)
if (!isAdmin)
    Process.Start(new ProcessStartInfo(Environment.ProcessPath!) { UseShellExecute = true, Verb = "runas" });`,
    vt: 'Machine',
    steps: [
      { t: 'Check the OS first', k: 'code', show: 'os', hot: 'os', hl: ['if (!OperatingSystem.IsWindows())'],
        p: '.NET runs on Windows, Linux and macOS, but the registry and Windows security APIs only exist on Windows. `OperatingSystem.IsWindows()` guards that code, and the compiler\'s platform check then stops warning you about Windows-only calls below it.',
        v: { IsWindows: 'True' } },
      { t: 'Environment variables', k: 'code', show: 'os env', e: 'os>env|GetEnvironmentVariable|hot', hot: 'env', hl: ['Environment.GetEnvironmentVariable("USERNAME")', 'Environment.GetEnvironmentVariable("PATH")', 'Environment.SetEnvironmentVariable("APP_MODE", "dev")'],
        p: '`GetEnvironmentVariable` reads values such as `USERNAME`, `PATH`, `COMPUTERNAME` or your own `APP_MODE`; it returns `null` if the variable is missing. On Windows, `PATH` entries are separated by `;`.\n\n`SetEnvironmentVariable` changes only **this process** and programs it starts afterwards, not the system settings.',
        v: { USERNAME: '"asha"', 'PATH entries': '24', APP_MODE: '"dev" (this process)' } },
      { t: 'Special folders', k: 'tip', show: 'os env fold', e: 'os>env|read|ref;env>fold|GetFolderPath|hot', hot: 'fold', hl: ['Environment.SpecialFolder.ApplicationData', 'Path.GetTempPath()'],
        p: 'Settings and logs belong in the user\'s **AppData** folder, temporary files in `Path.GetTempPath()`. Never write next to your .exe under `C:\\Program Files`: normal users are not allowed to, and it fails without admin rights.',
        v: { appData: 'C:\\Users\\asha\\AppData\\Roaming', temp: 'C:\\Users\\asha\\AppData\\Local\\Temp\\' } },
      { t: 'Read the registry', k: 'code', show: 'os reg val', rm: 'env fold', e: 'os>reg|OpenSubKey (read-only)|hot;reg>val|GetValue|ok', hot: 'val', hl: ['Registry.LocalMachine.OpenSubKey(', 'key?.GetValue("ProductName") as string', 'key?.GetValue("CurrentBuild") as string'],
        p: 'The registry is Windows\' settings database. `Registry.LocalMachine` is **HKEY_LOCAL_MACHINE** (machine-wide), `Registry.CurrentUser` is **HKEY_CURRENT_USER**. `OpenSubKey(path)` opens a key read-only and returns `null` if it does not exist; `GetValue(name)` returns an `object` you cast.\n\nFun trap: on Windows 11, `ProductName` still says "Windows 10". Use `CurrentBuild` (22000 and above means Windows 11).',
        v: { ProductName: '"Windows 10 Pro"', CurrentBuild: '"26100"' } },
      { t: 'Am I an administrator?', k: 'code', show: 'os reg val adm', e: 'os>reg|read|ref;reg>val|value|ref;os>adm|IsInRole|hot', hot: 'adm', hl: ['WindowsIdentity.GetCurrent()', 'IsInRole(WindowsBuiltInRole.Administrator)'],
        p: 'Even an admin account normally runs programs **without** admin rights until UAC elevates them. `WindowsPrincipal.IsInRole(Administrator)` tells you whether this process is elevated right now, so you can show a clear message instead of crashing on "access denied".',
        v: { isAdmin: 'False' } },
      { t: 'Ask for elevation', k: 'pitfall', show: 'os adm uac', rm: 'reg val', e: 'os>adm|check|ref;adm>uac|not admin → runas|hot', hot: 'uac', hl: ['Verb = "runas"'],
        p: 'Starting your own .exe again with `Verb = "runas"` and `UseShellExecute = true` makes Windows show the UAC prompt; if the user says yes, the new copy runs as administrator. Only ask when a task truly needs it, such as writing to `HKLM` or `Program Files`. Most apps never should.',
        v: { prompt: 'UAC: allow changes?' } },
    ],
    tl: ['Guard Windows-only code with `OperatingSystem.IsWindows()`.', '`Environment.GetEnvironmentVariable` reads; `Set…` affects only this process.', 'Store settings in AppData, temp files in `Path.GetTempPath()`.', '`Registry.LocalMachine.OpenSubKey(path)?.GetValue(name)` reads the registry.', '`WindowsPrincipal.IsInRole(Administrator)` checks elevation; `Verb = "runas"` asks for it.'],
    cs: `var v = Environment.GetEnvironmentVariable("PATH");
using var k = Registry.CurrentUser.OpenSubKey(@"Software\\MyApp");
var setting = k?.GetValue("Theme") as string;
bool admin = new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator);`,
    iq: [
      { q: 'What is the difference between HKEY_LOCAL_MACHINE and HKEY_CURRENT_USER?', lvl: 'core', a: 'HKLM holds machine-wide settings shared by every user, such as installed software and drivers; writing to it normally needs administrator rights. HKCU holds settings for the signed-in user only and can be written without elevation. Per-user application settings belong in HKCU (or in files under AppData).' },
      { q: 'Your program gets "Access is denied" writing to C:\\Program Files. Why, and what should it do?', lvl: 'mid', a: 'Standard users and non-elevated processes cannot write there; UAC keeps even admin accounts unelevated by default. The fix is to write user data to AppData, LocalAppData or the temp folder instead. Only if the task really needs machine-wide changes should the app check IsInRole(Administrator) and relaunch itself with Verb = "runas" to get a UAC prompt.' },
    ],
    quiz: [
      { q: 'Your program calls `Environment.SetEnvironmentVariable("APP_MODE", "dev")`. Who sees the new value?', o: ['Every program on the PC', 'All programs of the current user', 'This process and processes it starts afterwards', 'Nobody until reboot'], a: 2, x: 'The default target is the process. Machine or user scope needs the overload with EnvironmentVariableTarget.' },
    ],
  });
})();
