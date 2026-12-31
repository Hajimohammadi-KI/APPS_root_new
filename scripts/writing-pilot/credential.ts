import { randomBytes } from "node:crypto";
import { lstat, readFile, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";

// A Windows project checkout can be readable by other accounts. Keep this
// installation's separate teacher credential under the current user's profile.
export const teacherPath = (profile: string) =>
  resolve(profile, "AutomaticityWritingPilot", "teacher.local");

// Create the ACL at directory creation time, before the first byte is written.
// Never repair or take ownership of an existing directory, junction or key.
// The constant command receives only paths from the launcher, never a secret.
// Use the Windows .NET APIs directly. Loading cmdlets from a profile or
// searching for PowerShell modules can stall an otherwise local startup.
const prepare = String.raw`
$ErrorActionPreference='Stop'
$folder=$env:WRITING_PROFILE_DIR
$key=[IO.Path]::Combine($folder,'teacher.local')
$me=[Security.Principal.WindowsIdentity]::GetCurrent().User
if (-not [IO.Directory]::Exists($folder)){
  $acl=[Security.AccessControl.DirectorySecurity]::new()
  $acl.SetAccessRuleProtection($true,$false)
  $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($me,'FullControl','ContainerInherit, ObjectInherit','None','Allow'))
  $null=[IO.Directory]::CreateDirectory($folder,$acl)
}
foreach($p in @($folder,$key)){
  if($p -eq $key -and [IO.Directory]::GetFileSystemEntries($folder,'teacher.local').Length -eq 0){continue}
  if(([IO.File]::GetAttributes($p) -band [IO.FileAttributes]::ReparsePoint) -ne 0){exit 2}
  if($p -eq $folder){
    $acl=[IO.Directory]::GetAccessControl($p)
    if(-not $acl.AreAccessRulesProtected){exit 3}
  }else{
    $acl=[IO.File]::GetAccessControl($p)
  }
  $rules=$acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
  if($rules.Count -ne 1 -or $rules[0].IdentityReference.Value -ne $me.Value -or
      $rules[0].AccessControlType -ne 'Allow' -or
      $rules[0].FileSystemRights -ne 'FullControl'){exit 4}
  if($p -eq $folder -and (($rules[0].InheritanceFlags -band [Security.AccessControl.InheritanceFlags]::ObjectInherit) -eq 0)){exit 5}
}
`;
export async function teacherCredential(profile = process.env.LOCALAPPDATA) {
  if (process.platform !== "win32" || !profile || !process.env.SystemRoot)
    throw Error("A local Windows user profile is required");
  const file = teacherPath(profile);
  const windows = process.env.SystemRoot;
  const shell = resolve(windows, "System32/WindowsPowerShell/v1.0");
  const child = Bun.spawn(
    [
      resolve(shell, "powershell.exe"),
      "-NoLogo",
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      prepare,
    ],
    {
      windowsHide: true,
      timeout: 8000,
      stdin: "ignore",
      stdout: "ignore",
      stderr: "ignore",
      env: {
        SystemRoot: windows,
        windir: windows,
        PATH: resolve(windows, "System32") + ";" + shell,
        PSModulePath: resolve(shell, "Modules"),
        USERPROFILE: process.env.USERPROFILE,
        LOCALAPPDATA: process.env.LOCALAPPDATA,
        APPDATA: process.env.APPDATA,
        TEMP: process.env.TEMP,
        TMP: process.env.TMP,
        WRITING_PROFILE_DIR: dirname(file),
      },
    },
  );
  const status = await child.exited;
  if (status !== 0 || child.signalCode !== null)
    throw Error(
      `Check permissions of the local teacher folder (exit ${status})`,
    );
  // Exclusive creation and link checks keep an existing choice intact and stop
  // a substituted file from being treated as an account password.
  try {
    await writeFile(file, randomBytes(24).toString("base64url") + "\n", {
      flag: "wx",
      mode: 0o600,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  const stat = await lstat(file);
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 34)
    throw Error("Invalid local teacher file");
  const value = (await readFile(file, "utf8")).trim();
  if (!/^[a-zA-Z0-9_-]{32}$/u.test(value))
    throw Error("Check the existing local teacher credential");
  return value;
}
