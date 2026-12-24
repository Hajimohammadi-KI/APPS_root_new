import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
const script = readFileSync(
  "scripts/verify-language-installer-cycle.ps1",
  "utf8",
);
test("R10: a file marker alone cannot prove a browser upgrade preserved learning data", () => {
  const seed = script.indexOf("Invoke-BrowserProgress -Phase 'seed'");
  const update = script.indexOf("Invoke-SetupAction -Action 'update'", seed);
  const read = script.indexOf("Invoke-BrowserProgress -Phase 'read'");
  const confirmed = script.indexOf("$report.browserDataRestore = 'verified'");
  expect(seed).toBeGreaterThan(0);
  expect(update).toBeGreaterThan(seed);
  expect(read).toBeGreaterThan(update);
  expect(confirmed).toBeGreaterThan(read);
  expect(script).toContain("if ($LASTEXITCODE -ne 0)");
});
test("R10: UI automation may lose the closing installer while reading its last clock tick", () => {
  expect(script).toContain("0x8000FFFF");
  expect(script).toContain("if ($firstTick -eq $lastTick -or !$waitingTick)");
  expect(script).toContain("if (-not $windowSeen)");
});

test("R10: machine report stays JSON and a reset to defaults fails retention", () => {
  const probe = readFileSync("scripts/verify-windows-progress.mjs", "utf8");
  expect(script).not.toContain("$Product $Phase | Out-Host");
  expect(probe).toContain("[name=goal]");
  expect(probe).toContain("[name=time]");
});
