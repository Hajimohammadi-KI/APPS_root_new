# Release readiness

The two production sites on the new team are
https://english-automaticity-learn.vercel.app/ and
https://deutsch-automaticity-learn.vercel.app/.

## Moving an existing learner profile

The new sites have separate browser storage and private sync stores. The
recovery links at `/#recover-progress` open the correct original site for
each language. Use the original browser when available. If only a pairing
code is available, connect on the original site and check the restored work.
Keep the original copy and export a complete JSON backup. Import it in
the new site's settings and check progress before starting a new pairing.
Do not share codes or backups. Sync excludes recordings and API keys.
The original services and their data are outside the new team's control.

## 1. Stamp the release and finalize the roadmap

Pick a release id `YYYY.MM.DD.N` and set it in each app's
`apps/web/public/web-release.json`, `apps/web/public/release-manifest.json`
(`webRelease`, `publishedAt`, `changes`), and the `CACHE` constant in
`apps/web/public/sw.js`. Set the same id as `release` in
`docs/language-apps-roadmap.json`. Finish its status, evidence, publication
notes, and history for this deployment before generating or building. Keep
new changes at `tested` until the canonical release marker is confirmed;
previously verified changes can retain `published`. Then regenerate all
five HTML views and the Markdown copy. The same command updates a SHA-256
comment for each public improvements page in its app’s `sw.js`. Include both
workers when committing and deploying the final confirmation. This lets a
browser refresh its offline copy even when the release number stays the same.

```powershell
bun scripts/language-apps-roadmap.mjs
bun scripts/language-apps-roadmap.mjs --check
```

`--check` compares the six roadmap outputs and both service worker stamps
with the JSON and never writes files. It lists stale or missing paths and the
command to regenerate them. Each app's build runs `--check --app=en` or
`--check --app=de` to verify its restricted archive, public improvements page
and worker stamp. App selection is available only for checks. Generation
always updates every output.

### Keep the review and checklist in sync

Use the existing W or R id. Keep the original estimate in its private
`review.score` field. The two learner views show only the approved
labels, problems, changes, proof and remaining work. Keep names, test accounts,
paths and operational notes out of those fields. Update the existing
`review.gaps` when a fix ships. Attach the public wording to the release's
`proofs` array with the owning `area` id, `fix` and `proof`. Keep related
open issues visible. Each reference keeps its original app scope.

After testing both canonical deployments, add the actual ISO verification
dates under `verified.en` and `verified.de` and mark the release published.
The public check mark depends on both confirmations. The developer archive
at `/roadmap.html` must stay protected even when the learner view is cached.

## 2. Verify locally

Inside the app folder:

```powershell
# English
bun run check
bun run build

# German
bun run verify
```

After both builds, run `node scripts/verify-language-end-to-end.mjs` from the
repository root with Playwright Chromium installed. Use `--only=en` or
`--only=de` to check a single build. The runner uses temporary copies, loopback
ports, disposable staff credentials, an empty staff store and a local
LanguageTool response. It exercises the real session endpoints, backup,
recording, offline and recovery flows without using learner accounts.
Use `node scripts/verify-language-end-to-end.mjs --handoff` to check the
teacher guide. It verifies the guest restriction before signing in to each
local app with a temporary teacher password.

Run `node scripts/verify-language-end-to-end.mjs --staff-workspace` to check
role-specific access, logout, offline caching and learner draft retention.
Run `node scripts/verify-language-end-to-end.mjs --staff-accounts` to check
owner activation, separate account stores, sign-in and password rotation.
The runner gives each server its own in-memory test store and temporary
credentials. Neither test requires a real activation file or storage token.

With the fresh web builds running on 127.0.0.1 ports 3202 and 3210, run
the following from the repository root. The first two checks use Chromium's
synthetic microphone. The sync check pairs isolated Chromium and WebKit
profiles with an in-memory store and checks recovery after a permission change.

```powershell
node scripts/verify-automaticity-recording.mjs
node scripts/verify-booster-recording-browser.mjs
node scripts/verify-progress-sync.mjs http://127.0.0.1:3202 http://127.0.0.1:3210
```

Run `bun test scripts/language-apps-roadmap.test.mjs` from the repository root
when changing the generator, build guard, or upload rules. Any subsequent
roadmap JSON change requires regeneration and another check before deployment.

## 3. Deploy

The Vercel projects build a root directory inside this repository, so deploy
from the repository root with the project chosen through the environment
(`.vercelignore` includes the two app folders plus only
`docs/language-apps-roadmap.json` and `scripts/language-apps-roadmap.mjs` from
the root docs and scripts folders so remote builds can run the guard):

```powershell
$env:VERCEL_ORG_ID = "team_v7bqivzwPGa73rCS5u93hOaN"
$env:VERCEL_PROJECT_ID = "prj_69NUlo6A7V57OhdcVIRsd4nAEyIu"   # english-automaticity-learn
bun x vercel deploy --prod --yes
$env:VERCEL_PROJECT_ID = "prj_jzw316t8gRgFRQhd1I6ZpMWtj4XP"   # deutsch-automaticity-learn
bun x vercel deploy --prod --yes
```

Keep `outputFileTracingRoot` in each app's Next config as it is: the app
folder locally, five levels up (the container root) when `VERCEL` is set. The
Vercel Next builder fails its page-data and output-tracing steps with a
narrower root (seen on 2026-10-08).

## 4. Confirm the release marker and hosted roadmap on the canonical URLs

```powershell
bun scripts/release-readiness.mjs --only=english --skip-build --skip-local
bun scripts/release-readiness.mjs --only=german --skip-build --skip-local
```

Check that `<canonical URL>/web-release.json` returns the new release id, then
fetch `<canonical URL>/roadmap.html` with a cache-busting query and compare it
with that app's local `apps/web/public/roadmap.html`. Check both canonical
domains when shared roadmap content changes. A successful build or Vercel
alias alone does not establish publication.

Only after confirming the release marker set the roadmap item to `published`
and record the confirmation in its history. Finalize these notes together,
regenerate and check all outputs, and redeploy both projects to publish the
updated roadmap. Verify both markers and hosted roadmap pages again.
Check anonymous access to both `/improvements.html` pages against the local
output with the following command.

    node scripts/verify-improvements.mjs https://english-automaticity-learn.vercel.app https://deutsch-automaticity-learn.vercel.app

Before closing the release, run `node scripts/verify-live-release-proof.mjs`. The gate compares the final public proof projection and marker bytes on both canonical domains with the committed files. A matching version with an older proof count fails. No credentials or learner data are involved. A second same-version proof-only deployment is required after final verification; do not close publication until both hashes match.

Only append another history line if it will be included in another deployment.
This keeps the hosted copy current.

If deployment access is unavailable, finish the local work, keep the item at
`tested`, and record the exact outstanding publication and verification steps.

## 5. Learner comments (optional service)

Comments on a checked answer are stored as issues in one private GitHub
repository. Without the variables below both apps show "not switched on yet"
and send nothing. Set them in both Vercel projects (Production), then redeploy:

- `LEARNER_FEEDBACK_GITHUB_REPO`: `<owner>/<repository>` of the private repository.
- `LEARNER_FEEDBACK_GITHUB_TOKEN`: a fine-grained token limited to that
  repository with Issues read/write. The learner's text is kept only in issue
  comments, because GitHub deletes comments completely but keeps the edit
  history of issue bodies. A withdrawal deletes those comments and closes the
  text-free issue (with admin rights it deletes the whole issue).
- `LEARNER_FEEDBACK_REVIEW_KEY`: a random string of at least 24 characters for
  the review page `<canonical URL>/learning-core/feedback-review.html`.

Check `<canonical URL>/api/learner-feedback` returns `{"available":true}`.
The comment section stays hidden in the app until then. The routes refuse
requests from other sites, repeats, and more than 60 comments per hour per
server instance; for stronger protection against bots, enable the Vercel
firewall or bot protection for `/api/learner-feedback` on both projects.
Decisions on the review page change nothing until they are imported and
released:

```powershell
$env:LEARNER_FEEDBACK_GITHUB_TOKEN = "<token>"
$env:LEARNER_FEEDBACK_GITHUB_REPO = "<owner>/<repository>"
bun scripts/import-learner-decisions.ts
bun scripts/build-automaticity-curriculum.ts
```

The import writes `shared/learning-core/content/learner-decisions-{en,de}.json`
(accepted answers and reviewed wrong forms only) and lists "fix the exercise"
requests for authoring. The build adds a new version of each affected exercise
and keeps the old one for saved work; a decision whose exercise text changed
since the comment is reported and not applied. Then follow sections 1–4.

## 6. Independent content review

A reviewer opens `<canonical URL>/learning-core/content-review.html` (English
or German app), enters a name and role, and checks each unit and exercise.
Drafts stay in the reviewer's browser. "Download approved reviews" gives the
file the import takes; "Download findings" lists what is wrong for authoring.
Nothing changes in the app until the owner imports and releases:

```powershell
bun scripts/import-curriculum-review.ts <approved-reviews.json>
```

The import stages validated output under `artifacts/curriculum-review-import/`
and refuses an incomplete review, a changed unit or a non-human reviewer ID.
Findings become a reviewed content change (a new task version), then sections
1–4. `node scripts/verify-content-review-browser.mjs` checks the page.

For the selected learning cycles, send the teacher the canonical site's
`/assessment-readiness.html`, or a direct link such as
`/learning-core/content-review.html?unit=en.c.001&focus=cycle` (German:
`unit=de.c.001`). The teacher signs in at `/staff` with the separate teacher
password before opening these links. No installation or deployment credentials
are needed.
The teacher enters their name and qualification, saves findings and downloads
the JSON to return to the owner. Reviewing only the seven cycle tasks cannot
approve the whole unit: all its active writing and speaking tasks remain
required. A teacher's findings are useful feedback, not two independent
benchmark reviews or evaluator qualification.

## 7. Windows desktop update channel

The desktop apps read `Apps/<app>/releases/<name>-update.json` from the
`main` branch of `Hajimohammadi-KI/APPS_root` and download the package from
that repository's GitHub releases. Until a manifest is committed, the update
check reports that no update is published. To publish one (owner, with GitHub
release rights):

1. In the app folder run `bun run package:windows-exe` after the installer
   lifecycle check (`scripts/verify-language-installer-cycle.ps1`) passes.
2. Create the release `<slug>-v<version>` (`english-grammar` or `deutschflow`)
   and attach `releases/<ProductId>-<version>-Windows.zip`.
3. Commit `Apps/<app>/releases/<name>-update.json`; the zip stays out of git.

## 8. Private personal-study preparation

The personal workflow records independent human judgments on writing. Keep
these plans separate from the v1 evaluator in `evaluate-learning-study.ts`.
The 12 public examples at `/studio#review-writing` test the quality of advice.
Using them as unseen writing prompts would compromise the follow-up.

Start with `bun scripts/prepare-personal-study.ts --empty`. The owner prepares
a draft matching `PersonalStudyDraft` in `scripts/lib/personal-study-setup.ts`
and a private catalog accepted by `loadStudyProbeCatalog`. Human review flags
alone cannot qualify that catalog: actual review artifacts and the named
teacher's procedure must validate. Use separate but comparable pre/post/day7/
day30 forms, a UUID pseudonym, explicit consent and future windows. Keep the
private bank under ignored `artifacts/learning-study/private/`, outside public
folders and source control.

```powershell
bun scripts/prepare-personal-study.ts --freeze artifacts/learning-study/private/draft.json --catalog artifacts/learning-study/private/catalog.json
bun scripts/prepare-personal-study.ts --status artifacts/learning-study/personal-plans/STUDY-UUID.v1.json
bun scripts/prepare-personal-study.ts --deliver artifacts/learning-study/personal-plans/STUDY-UUID.v1.json --catalog artifacts/learning-study/private/catalog.json --phase pre --context artifacts/learning-study/private/current-context.json
bun scripts/prepare-personal-study.ts --withdraw artifacts/learning-study/personal-plans/STUDY-UUID.v1.json
```

Replace `STUDY-UUID` with the returned ID. Files are created once under ignored,
non-deployed `artifacts/learning-study/`; a revision gets a new version linked
to the prior hash. Delivery requires fresh current consent plus the teacher's
timeline context and only writes the due form privately. Withdrawal persists
across revisions and is reflected in `--status`. Neither the status export nor
the public readiness page exposes future questions or participant identity.

After delivery and before the learner writes, issue one blank for that phase.
Use an active, freshly verified context for each command. Supply the actual
plan path returned by the freeze step. Run these steps separately for each
language, in order, at the real pre, post, day 7 and day 30 sessions.

```powershell
$plan = 'artifacts/learning-study/personal-plans/STUDY-UUID.v1.json'
$private = 'artifacts/learning-study/private'
$context = @('--catalog', "$private/catalog.json", '--context', "$private/current-context.json")
bun scripts/prepare-personal-study.ts --template $plan --phase pre @context
# Collect independent returns before recording. Keep the original blank unchanged.
bun scripts/prepare-personal-study.ts --record $plan --first "$private/teacher.json" --second "$private/reviewer.json" @context
bun scripts/prepare-personal-study.ts --report $plan @context
```

Give each reviewer a separate copy of the blank and the same privately
held writing labelled with each assigned `responseCode`. Both fill in their
own `reviewerId`, `role`, `reviewedAt` and `independent` declaration. Mark
each row `correct`, `error`, `assisted`, `uncertain` or `missing`. Keep learner
text and names out of the returns. The registered teacher fills the session
fields, including actual times with a UTC offset, current consent, unseen
tasks and intervening activities. Training is null at baseline. Use the same
actual training interval in all subsequent phases. The second reviewer sets
`session` to null. Only agreements on unassisted responses count for accuracy.

Use `/studio#review-days` to calculate the earliest follow-ups from the
actual training end. Check the frozen window as well before issuing any task.
Record both time since training and intervening practice/testing. A day-30
follow-up after a day-7 test is not 30 days without retrieval. Local timestamps
need teacher attestation; one learner's change does not establish causal or
general effectiveness, CEFR level or automatic mastery. Stages 5 and 6 stay
open until their real evidence requirements are met.

## 9. English local speech observations

The owner requires pronunciation analysis without cloud speech services. The
English Studio uses a local WebAssembly waveform-to-phoneme model. Ordinary
browser SpeechRecognition is not started because it can transmit audio remotely.
After recording, the Studio also runs a separately packaged, same-origin Whisper
base.en model in a Web Worker and puts its suggested words in the editable
transcript box. The first use downloads about 110 MB of model and runtime files;
the browser caches them for later offline use. The suggestion is an unconfirmed
draft, not a pronunciation grade. The learner must compare it with the audio,
edit it if needed and press **Confirm transcript** before grammar feedback or
learning evidence can use it. Explicitly typed text remains the learner's
choice; a late model result cannot overwrite it. A failed model leaves the
recording available for replay and manual transcription. The model and browser
SpeechRecognition are never sent audio remotely.
Every model and WASM byte is checked against pinned size and SHA-256 values
before use, including cached copies. The worker rejects redirects and can
connect only to this app's origin. A new recording with retained older text
requires renewed confirmation before evaluation.
The pronunciation worker receives only waveform samples, never target text.

Model files are served from the app's own versioned learning-core assets, loaded
on explicit action, checked against pinned SHA-256 values and cached for offline
use. No audio POST, remote inference API, credential or paid resource is needed.
The original recording can be downloaded for teacher review. The recording
storage preference stays separate and is not enabled by analysis or download.

Clips are bounded to 30 seconds and decoded/resampled locally. Invalid or silent
audio, failed hashes, unsupported devices and missing model output abstain.
Cancellation terminates the worker; a new recording cannot reuse an old result.
Finite decoder/resampling peaks above full scale are uniformly attenuated before
waveform inference; the original recording stays intact.

The model returns estimated IPA sounds with coarse playback spans. These are
experimental observations, not pronunciation grades or validated error labels.
The W26 calibration gate stays closed. Tests must cover real nonprivate audio,
offline cached execution, asset corruption and zero audio network requests.
Neither software tests nor public-corpus examples prove this learner's halo will
be detected reliably; the user's actual recording and teacher review remain
necessary. Keep upstream provenance and all license notices with the assets.

For both languages open `/studio#review-speech`. Assign one pseudonymous
speaker code and one fixed group before collection. Obtain consent for
recording, research and separate private reviews. Each reviewer listens to
the same offline HTML and returns one JSON. Preserve all three files. The
organizer can save an index and resume by reselecting the original files.
If consent changes, exclude the withdrawn codes before reopening, omit
their files, save the replacement index and handle old copies separately.

Run `bun scripts/language-review.ts calibrate <private-config.json>` in
the repository with local filenames relative to the config. Supply
`language`, `model`, `modelSha256`, `sourceUrl` and `intake` (the saved
index filename). The optional `scores` array binds each `sampleId` to
the same `modelSha256` and its actual `score` or null. Omit unmeasured
scores. Keep each language and its files in a private folder. The index
alone cannot qualify an acoustic model or enable warnings.

## 10. Private teacher and developer workspace

Both canonical sites use `/staff` for password login. Teacher and developer
menus are separate and absent from learner navigation. Developer access also
includes teacher tools. Server route protection covers direct URLs and private
review APIs; these responses bypass service-worker and browser caching.

Each project uses its own private Blob store for staff accounts and encrypted
progress. Configure separate random `LANGUAGE_STAFF_SESSION_SECRET` and
`LANGUAGE_STAFF_SETUP_SECRET` values (at least 32 characters each) as sensitive
Production variables. For a fresh store, the owner activates their account
at `/staff` using that site's setup key. The key no longer works once an
account document exists. Keep keys out of source, logs and browser storage.
Rotating the signing secret invalidates existing sessions after redeployment.
Sessions expire after eight hours and logout closes access in other tabs.

Use the isolated staff checks in section 2 before deploying. Fetch protected
`/roadmap.html` with a developer session for the final byte comparison in section 4. Teacher
credentials cannot open the roadmap, benchmark diagnostics or developer review
tools. Learner progress, drafts and explicit saved choices stay unchanged.
