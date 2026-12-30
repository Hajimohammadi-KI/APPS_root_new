param(
  [string]$Release = "2026.12.30.22",
  [string]$PreviousRelease = "2026.12.30.21",
  [switch]$Build,
  [string]$EnglishUrl,
  [string]$GermanUrl,
  [string]$OutputDirectory = (Join-Path $env:LOCALAPPDATA ("Temp\language-regression-"+(Get-Date -Format "yyyyMMdd-HHmmss")))
)
# Reproduzierbarer Gesamtprüflauf. Keine Archive, keine produktiven Konten,
# keine externen Modellaufrufe und keine automatische Veröffentlichung.
$ErrorActionPreference = 'Stop'
$Root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$English=Join-Path $Root 'Apps\English\English-Automaticity'
$German=Join-Path $Root 'Apps\Deutsch\Deutsch-Automaticity'
if ([bool]$EnglishUrl -ne [bool]$GermanUrl) { throw 'Both browser URLs are required.' }
foreach($u in @($EnglishUrl,$GermanUrl)) {
  if($u -and (([uri]$u).Host -ne '127.0.0.1' -or ([uri]$u).Scheme -ne 'http')) { throw 'Browser tests require isolated loopback servers.' }
}
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$Results=[System.Collections.Generic.List[object]]::new()
function Run-Check([string]$Name,[string]$Directory,[string]$Command,[string[]]$Arguments) {
  $Log=Join-Path $OutputDirectory ($Name+'.txt')
  Push-Location -LiteralPath $Directory
  try {
    # Bun schreibt Statusmeldungen auf stderr. Nur sein Exitcode entscheidet.
    $ErrorActionPreference = 'Continue'
    $PSNativeCommandUseErrorActionPreference = $false
    $Executable=Get-Command $Command -CommandType Application -ErrorAction Stop | Select-Object -First 1
    $global:LASTEXITCODE=1
    & $Executable.Source @Arguments *> $Log
    $Code=$global:LASTEXITCODE
  } catch {
    $_ | Out-File -LiteralPath $Log -Append
    $Code=1
  } finally { Pop-Location }
  $Text=Get-Content -LiteralPath $Log -Raw
  $Passed=[regex]::Matches($Text,'(?m)^\s*(\d+) pass\s*$') | Select-Object -Last 1
  $Failed=[regex]::Matches($Text,'(?m)^\s*(\d+) fail\s*$') | Select-Object -Last 1
  $Results.Add([pscustomobject]@{name=$Name;exitCode=$Code;pass=if($Passed){[int]$Passed.Groups[1].Value}else{$null};fail=if($Failed){[int]$Failed.Groups[1].Value}else{$null}})
  Write-Host "$Name exit=$Code"
}
Run-Check 'core-parity' $Root 'node' @('shared/learning-core/sync-workspaces.mjs','--check')
Run-Check 'teacher-audio-parity' $Root 'node' @('scripts/sync-teacher-audio.mjs','--check')
Run-Check 'teacher-audio-unit' $Root 'bun' @('test','shared/language-home/teacher-audio-lifecycle.test.ts')
Run-Check 'staff-parity' $Root 'node' @('scripts/sync-staff-workspace.mjs','--check')
Run-Check 'home-parity' $Root 'bun' @('scripts/sync-language-home.ts','--check')
Run-Check 'web-parity' $Root 'node' @('scripts/sync-language-web.mjs','--check')
Run-Check 'roadmap-parity' $Root 'bun' @('scripts/language-apps-roadmap.mjs','--check')
Run-Check 'core-en' (Join-Path $English 'packages\learning-core') 'bun' @('test','--isolate','src')
Run-Check 'core-de' (Join-Path $German 'packages\learning-core') 'bun' @('test','--isolate','src')
Run-Check 'web-en' (Join-Path $English 'apps\web') 'bun' @('test','--isolate')
Run-Check 'web-de' (Join-Path $German 'apps\web') 'bun' @('test','--isolate','src')
Run-Check 'root-tools' $Root 'bun' @('test','--isolate','--path-ignore-patterns=**/artifacts/**','--path-ignore-patterns=**/Apps/**','scripts')
Run-Check 'windows-en' $English 'bun' @('test','--isolate','scripts')
Run-Check 'windows-de' $German 'bun' @('test','--isolate','scripts')
if($Build){
  Run-Check 'build-en' (Join-Path $English 'apps\web') 'bun' @('run','build')
  Run-Check 'build-de' (Join-Path $German 'apps\web') 'bun' @('run','build')
}
if($EnglishUrl){
  foreach($Name in @('verify-staff-onboarding-gate-browser','verify-staff-own-password-browser','verify-grammar-write-lock-browser','verify-support-receipt-recovery-browser','verify-support-reflow-browser','verify-placement-finalization-browser','verify-grammar-context-safety-browser','verify-grammar-context-completion-browser','verify-grammar-regression-20261230-browser','verify-language-route-matrix-browser','verify-placement-concurrency-browser','verify-placement-recovery-browser','verify-progress-sync','verify-redteam-local-erasure-browser')){
    Run-Check $Name $Root 'node' @("scripts/$Name.mjs",$EnglishUrl,$GermanUrl)
  }
  Run-Check 'german-weak-dative-browser' $Root 'node' @('scripts/verify-german-weak-dative-browser.mjs',$GermanUrl)
  Run-Check 'backup-edge-cases' $Root 'node' @('scripts/verify-backup-edge-cases.mjs')
  Run-Check 'comprehensive-browser' $Root 'node' @('scripts/verify-comprehensive-qa-browser.mjs',$EnglishUrl,$GermanUrl,$Release)
  Run-Check 'cache-upgrade' $Root 'node' @('scripts/verify-pwa-cache-upgrade-browser.mjs',$EnglishUrl,$GermanUrl,$Release,$PreviousRelease)
}
$Results | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $OutputDirectory 'summary.json') -Encoding utf8
$Results | Format-Table
if($Results.Where({$_.exitCode -ne 0}).Count){exit 1}
exit 0
