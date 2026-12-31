import { test, expect } from "bun:test";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { teacherCredential, teacherPath } from "./credential";

// The project drive can grant read access to all interactive accounts. Test
// against disposable per-user directories, without opening a real credential.
test.skipIf(process.platform !== "win32")(
  "the local teacher file is account-private and survives a restart",
  async () => {
    const temp = await mkdtemp(join(tmpdir(), "writing-access-"));
    try {
      expect(teacherPath(temp)).toBe(
        join(temp, "AutomaticityWritingPilot", "teacher.local"),
      );
      const first = await teacherCredential(temp);
      expect(/^[a-zA-Z0-9_-]{32}$/u.test(first)).toBeTrue();
      expect((await teacherCredential(temp)) === first).toBeTrue();
      // Independently inspect the file ACL. Do not copy any account or key to test output.
      const check = Bun.spawn(
        [
          join(
            process.env.SystemRoot!,
            "System32",
            "WindowsPowerShell",
            "v1.0",
            "powershell.exe",
          ),
          "-NoLogo",
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          // Read the ACL through .NET so this separate check is independent
          // of any PowerShell module search path inherited from the IDE.
          '$ErrorActionPreference="Stop";$me=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;$rules=[IO.File]::GetAccessControl($env:PILOT_TEST_FILE).GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]);if ($rules.Count -ne 1 -or $rules[0].IdentityReference.Value -ne $me){exit 2}',
        ],
        {
          env: {
            SystemRoot: process.env.SystemRoot,
            windir: process.env.SystemRoot,
            USERPROFILE: process.env.USERPROFILE,
            LOCALAPPDATA: process.env.LOCALAPPDATA,
            APPDATA: process.env.APPDATA,
            TEMP: process.env.TEMP,
            TMP: process.env.TMP,
            PILOT_TEST_FILE: teacherPath(temp),
          },
          windowsHide: true,
          stdin: "ignore",
          stdout: "ignore",
          stderr: "ignore",
          timeout: 8000,
        },
      );
      expect(await check.exited).toBe(0);
      expect(check.signalCode).toBeNull();
      // Treat a corrupted, existing key as an error instead of silently replacing it.
      await writeFile(teacherPath(temp), "invalid");
      await expect(teacherCredential(temp)).rejects.toThrow(
        "Check the existing local teacher credential",
      );
      expect(await readFile(teacherPath(temp), "utf8")).toBe("invalid");
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  },
  20000,
);
test.skipIf(process.platform !== "win32")(
  "an untrusted pre-existing folder is left unchanged",
  async () => {
    const temp = await mkdtemp(join(tmpdir(), "writing-existing-"));
    try {
      await mkdir(join(temp, "AutomaticityWritingPilot"));
      // Only a deliberate rejection of the inherited ACL counts. A hung
      // process, a missing executable or a permission read error must fail.
      await expect(teacherCredential(temp)).rejects.toThrow("(exit 3)");
      expect(await Bun.file(teacherPath(temp)).exists()).toBeFalse();
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  },
  10000,
);
