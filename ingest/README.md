# Source-safe course ingestion

`scripts/import-course.mjs` is the only sanctioned path for adding or bulk-updating
course content. It ingests **reviewed, authored** topic JSON (same shape as the
split files under `src/content/<course>/`) that a person prepared from the source
materials. It never parses source PDFs and never generates teaching content.

Originals stay private: PDFs/slides are never committed. Only their SHA-256
hashes live here, in `ingest/<course>/sources.manifest.json`.

## Layout

```text
ingest/<course>/
  sources.manifest.json   Versioned {course, version, sources:[{file, sha256}]}
  corrections.json        Optional reviewed corrections, replayed over the base
  ledger.json             Written by the importer; the content state of record
```

A staged course is a directory with `course.json` (catalogue metadata),
`topics.json` (ordered topic refs) and `topics/<id>.json` files.

## Commands

```bash
node scripts/import-course.mjs baseline <course>                    # record current content as the ledger baseline (0 writes)
node scripts/import-course.mjs check    <course> --staged DIR [--sources DIR]
node scripts/import-course.mjs ingest   <course> --staged DIR --sources DIR   # NEW courses only
node scripts/import-course.mjs diff     <course> --staged DIR --report report.json
node scripts/import-course.mjs accept   <course> --staged DIR --report report.json
```

- `ingest` verifies every source file against the manifest hashes, refuses
  unlisted or blocklisted files, replays `corrections.json` (a correction whose
  target no longer matches fails the import), validates the whole catalogue,
  and writes only the new course's files plus its ledger.
- `diff` changes no course files. With `--report`, it writes a review report. It
  classifies every differing block as
  `source-changed` (staged update over an untouched block), `conflict` (a local
  edit collides with the staged change), `added`, `removed`, `topic-added` or
  `topic-removed`.
- `accept` applies only entries the reviewer marked `decision:"accept"`.
  Conflicts also need `resolution:"take-staged"|"keep-current"`; without one
  the run fails closed and writes nothing. After applying, the ledger is
  rebuilt from the reconciled state.

The Cartoon Guide to Chemistry is on a hard blocklist inside
`scripts/import-lib.mjs` (owner decision, 2026-11-23). No manifest revision can
admit it. Adding or replacing sources otherwise requires a reviewed manifest
revision with fresh hashes.

## Prepare and verify an exercise update

1. **Identify the worksheet from the printed page.** Hash each private source,
   pin it in the course manifest, and open the rendered pages. Record the printed
   heading, visible question numbers and any subparts you use. A filename, shared
   exercise number or matching topic is a clue, not proof that two files belong
   together. Compare the title, overlapping questions and givens. When a slide
   deck and a handout are companions for one worksheet, keep one student-facing
   section but map each exercise to the exact file and hash that supplies it.
   When they are separate sheets, use separate sections. If the relationship is
   unclear, keep the disputed item out of the index until it is verified.
2. **Separate what the source shows from what you add.** Compare extracted text
   against the rendered page, including the bottom of the last page. Text-layer
   or OCR-only material is not visually verified, even when it looks plausible.
   In `supportingSources`, use `data-and-method` for source-backed givens and
   methods, `adapted-source` for a substantive adaptation, `method-only` when
   only the method matches, and `not-covered` with a reason when nothing uses a
   source question. Record independently authored explanation in
   `lessonAdditions`. If a worked example includes an optional or adapted
   subpart, label it as an extension in the prompt and solution. In the map and
   review note, distinguish that portion from the visibly verified questions;
   do not give the whole worked example one blanket source claim.
3. **Keep the links honest.** Check that each indexed row opens the intended
   exercise, quiz or worked solution and matches the actual source question and
   coverage type. Keep existing IDs and order unless the change is explicit.
   Test the exact link in the rendered app. Check that every table, question
   option, unit and solution step is visible in the student-facing view. A text
   extraction that skips data or answer choices is not proof that they are
   missing in the app. Keep all private source files, extracted text and page
   images outside the repository.

### Hebrew and glossary checks

For every change to student-facing Hebrew, complete all steps in the
[Hebrew verification gate](../docs/hebrew-verification-gate.md). Run the automatic
terminology test **and** a local Hebrew dictionary pass (for example, Hspell via
Hunspell) over the changed text. Record the dictionary and version, which fields
were scanned, and how unrecognized words were handled. Check technical terms,
names and accepted variants rather than treating every flag as a typo. A passing
terminology test does not count as a dictionary pass.

Use the same preferred spelling in the lesson and the app glossary. If a source
uses a valid alternate spelling, keep it as a glossary lookup alias when useful;
check that both searches find the same entry without changing an exact citation.
Have an independent reviewer read the full changed topic without the diff,
glossary or author notes. Register real spelling errors in the terminology
rules. Leave unresolved language or meaning questions for review rather than
silently guessing. After corrections, get the final source/coverage review
bound to the exact content and record only the reviewer and pages actually
attested.

### Long formulas and their symbol legends

Use the shared renderer for own-row formulas in all courses. In theory and
revealed solution prose, a complete, unambiguous formula with **more than seven
semantic math tokens** gets its own row. Seven stays inline unless an existing
reviewed layout or an authored equation block already places it on a row.
Count quantities and their attached indices or marks as one, numbers as one,
and each explicit operator or named function as one. Ignore grouping fences
and ordinary prose punctuation; count repeated tokens each time. Do not count
characters, split a chemical symbol into letters, or move mixed runs whose
boundaries or notation are uncertain. Preserve authored wording and existing
boxes. Do not add rows or symbol hints to unrevealed assessment prompts.

A formula that takes its own line must not break a sentence. Put it after a
sentence ends or before the next one begins, and keep the sentence's own words
together on either side of it. A row that lands between a subject and its
predicate, or between a sentence's opening and its verb, reads as a hole in the
lesson. This applies both to an equation block you author and to a long formula
the renderer moves onto its own row automatically: when the formula belongs
inside a sentence, rewrite the sentence so the formula closes it or opens the
next one, and never leave a dangling fragment such as a colon and a single word
around the new row.

Add a context-specific legend when ingesting a long formula. Identify each
parameter and its units or dimensionless status, and explain notation such as
an integration variable, limits or a sum when it affects interpretation. Use
course definitions and reviewed source material, not a symbol's meaning in
another topic. The exact formula and block context must match its legend
record; an unknown or ambiguous meaning never produces a pill. Until that
legend is reviewed, a clearly parsed long formula still gets its own row without
a pill. Record new reviewed legends in the shared formula registry, not by
rewriting the lesson around the equation. Run
`node scripts/audit-long-formula-rows.mjs --details` and verify the rendered
result at phone width and desktop before release.

### Glossary concept pills in authored prose

The course glossary is the definition source. Enthalpy, entropy and Gibbs free
energy share the GC2 definitions across courses. The renderer matches glossary
labels, aliases and `pillForms` as whole written phrases, longest first. Use
`pillForms` for reviewed additional spellings and plurals, once per definition.
Use `pillHebrewPrefixes` to approve specific attached particles for a registered
Hebrew written form. The matcher does not strip prefixes from arbitrary words.
Use `pillTopicForms` for shorthand specific to a named topic and
`pillExcludedForms` for lookup text that should not link in prose. Single letters,
ambiguous forms, and a generic word without a precise definition stay plain.

Register the key concepts while writing, not after reading the rendered lesson.
A registered, unambiguous form becomes a pill at every eligible mention without
changing the authored text. Eligible placements are lesson and guide prose and
revealed worked solutions, not headings, captions, figure labels, equations,
tables, links, worked prompts or quiz questions and choices. A chapter summary
can get pills in a paragraph, but not when the same paragraph is inside a linked
chapter card. Do not reword prose just to fit the matcher or add a guide-only
entry for a concept that the course glossary already defines.

`import-course.mjs check` and `diff` show the exact written forms and glossary
targets for changed lesson prose. On pull requests, the existing `npm test`
step runs the same concept coverage check against the verified merge parents.
Locally run
`node scripts/check-concept-coverage.mjs --base <base-ref>`. It checks changed
lesson prose and the authored quiz-guide prose fields, not arbitrary UI labels
or JSX literals. Put new teaching prose and feedback in an audited authored field.
The existing guide browser tests compare actual pills against every audited
field and fail if an eligible field never renders. Review leads for ambiguity and unapproved prefixes
are not auto-links or automatic failures. An author can record which glossary
slugs must be present in a block using `conceptRefs`; an unresolved slug or a
missing unambiguous form for a named slug stops the check. This is not an open
vocabulary detector; the author still reviews new concepts and decides whether
to register a precise definition or leave the words plain. An explicit
`"conceptRefs": []` opts out the whole block. Other lists do not restrict which
known terms get pills. Content validation does not write files. For staged
imports, review the corrected bytes and `conceptAudit` before accepting changes;
`accept` rejects stale concept evidence.

Before changing form registrations, use a worktree at the reviewed base and run
`node scripts/audit-concept-forms.mjs /path/to/previous-checkout`. Review affected
topics and authored spans. `liveRefs: null` means no authored block override.
A definition correction updates the glossary and every pill that uses it.

### Attached molecular groups and their diagrams

During lesson generation, decide from the source whether a formula is a
standalone species or one end of a larger molecule. In eligible prose, name an
attached group explicitly (for example `קצה NH₃⁺` or `קבוצת SO₃⁻`) and keep the
label with the formula when formatting the sentence. In a structured view use
the explicit group flag documented in [Attached groups](../docs/attached-groups.md).
Do not give an attached group a standalone molar mass, or silently reinterpret
unlabelled species as groups. When a single bonded atom or the connectivity is
not clear, leave the schematic unavailable instead of guessing.

For a supported group, the shared Lewis renderer draws an SVG with one bond to
`R` (the rest of the molecule). For groups illustrated in authored material,
keep reviewed diagrams as regular app assets under `src/attached-group-diagrams/`,
using static SVG imports as exercise figures do. Add the formula, filename and
accessible text to `catalogue.js` there, import the asset in `assets.js`, then
run `node scripts/generate-attached-group-diagrams.mjs`. The generation command
uses the same validated renderer as the group card. Commit the generated SVG
with the content that uses it; `--check` verifies exact bytes without writing
anything. This is an explicit authoring step, not an importer or CI side effect.
Unregistered supported groups still use the shared inline renderer; generation
never guesses a diagram for an unsupported group.

Review the charge, attachment atom and bond order against the source; check
that the saved asset loads in the app at phone width and that an unlabelled
example still opens its ordinary species card. These generated teaching assets
are not imported source images. Keep original source PDFs and rendered
source-page PNGs outside the repository in the private evidence workflow below.
Never substitute a screenshot of a source slide for an authored teaching diagram.

### Release evidence for the exact candidate

From a clean checkout with the repository's required Node version, run `npm ci`
with lifecycle scripts and `npm run setup:rules`. Refresh the recovery snapshot
with `python3 scripts/release-output.py refresh-snapshot`, then commit the resulting
recovery files with the candidate. Run `node scripts/gate.mjs` on that exact clean
head, plus the focused browser check for the changed content. Record the tested
commit, which checks completed and passed, coverage and snapshot counts, and
which checks were interrupted or remain unverified. When long suites are split
into smaller runs, use the same head and build and account for every case; record
the content-freeze result around the checks. A timeout, a partial run, or a build
without browser checks is not a pass. If the head or base changes, regenerate the
snapshot as needed and re-run the gate on the actual release candidate. Before
asking the owner to merge, verify the exact GitHub head's checks and mergeability.
After merge, verify the matching Pages deployment and live files before calling
it live.

## Wording rule for authored text

Student-facing text (theory, worked solutions, quiz questions, answers and
explanations, figure captions, source lines) is written as plain statements. It
never says "the course", "course materials", "the lecture", "the slides", or
gives a page, slide or lecture locator, and it never points out a mistake in a
source: the correct value is stated quietly. Keep such references in the
`provenance` block only, which is not shown to students.

`check` reports the count and sample matches with file paths. `ingest` refuses a
new course with definite matches. The same rules (`scripts/course-refs.mjs`)
power the repo-wide report: `node scripts/check-course-refs.mjs --list` lists
every hit. Review the matches before editing; retain real citations and
legitimate practice labels.

### Paper study guides

Use the [paper study guide workflow](../docs/paper-study-guides.md) when
importing or generating a paper guide. Keep original explanations separate from
published figures, and verify reuse terms before bundling source images.

## Preserve source tables

When a source table is used to teach a topic, keep its comparisons in a real
HTML table instead of turning rows into paragraphs or a list. Author the table in
Spectra's own words and style. Keep the units, qualifiers, exceptions and blank
cells meaningful; do not fill gaps or silently reconcile conflicting sources.
Map the table to its original source location for review. Keep the source PDF,
slide image and layout private; do not embed or copy them into the lesson.

Give the table a short caption and descriptive column headers, and use row
headers for the row labels. Keep Hebrew right-to-left and isolate formulas,
units and numeric ranges left-to-right. Inspect the rendered lesson at 320 px,
390 px and desktop widths: headings and cells must stay legible and nothing
should get cut off or make the page scroll sideways. If a wide table cannot fit,
use a clearly labelled and keyboard-accessible table-only scroll region. Keep any
caveat next to the table and have the independent reviewer compare the values,
units and row/column relationships against the original before release.

## Guarantees and limits

- No build/test/CI step may modify `src/content`: `scripts/content-freeze.mjs`
  records and checks byte hashes; CI enforces it around the build.
- Existing courses were baselined (zero content change). The retired
  strip-and-reappend codemods (`apply-enrichment`, `apply-final-prep`) were
  deleted; the layer data files remain as live app data only.
- Re-import aligns blocks by stable key wherever keys are available. Unkeyed
  legacy arrays still use positional alignment. See [Re-import alignment](#re-import-alignment-stable-keys-order-consent-ledger-v2).

## Advisory source preprocessing (default during preparation)

Whenever `check` or `ingest` verifies a `--sources DIR`, an advisory
preprocessing step runs automatically (`scripts/preprocess-sources.mjs`,
opt out with `--no-preprocess`). It extracts each source PDF once into a
PRIVATE cache outside the repo (default `~/.cache/spectra-preprocess`) and
prints review leads: text-layer equation lines classed as `balanced`,
`balanced-ambiguous` (the plain-text charge notation is ambiguous and a
person must decide which reading the slide meant), `unbalanced`, `unparsed`,
`notation` or `fragment`, plus arithmetic mismatches in simple `a op b = c`
lines. Repeat preparations reuse the cache; a changed source (new SHA-256)
re-extracts, and the cache identity carries the tool version, image DPI and
extraction mode so a config change never silently reuses stale pages.

Limits: leads only, never science sign-off; the human review and release gate
above are unchanged. Equations drawn inside slide images are invisible to the
text-layer check (the cached page images are the review mechanism there).
Arithmetic coverage is whatever simple equality lines the slides happen to
contain - usually very few - and is not meaningful verification by itself.

Standalone use: `node scripts/preprocess-sources.mjs --sources DIR [--cache DIR] [--report FILE]`.
(No npm-script alias is provided on purpose: `package.json` is bound into the
reviewed coverage hashes, so it must not change outside a review.)
Cache and report paths inside the repo are refused (symlink-safe: paths that
reach the repo through a symlinked parent or an existing symlinked cache dir
are refused too). Sources are only read; neither they nor the cache ever enter
the repo. If python3/pymupdf is missing or a source cannot be processed, the
step prints a note and preparation continues unchanged (exit 0).

Privacy: the cache holds extracted private slide text and page images, and a
`--report` file holds source equation lines. Both live only outside the repo
(the default cache is `~/.cache/spectra-preprocess`), are retained for reuse
across runs, can be deleted at any time, and must never be committed, shared
or attached anywhere. Known honest limit: a split line whose left side mixes a
lone charge fragment with real species (e.g. `2- + H+ → ...`) is evaluated
without the broken-off charge, so a rare false flag is possible there; the
leads list always stays advisory for exactly this reason.

Bounded execution (tested bounds, not absolute guarantees): each PDF run is
limited to 300 s and killed with SIGKILL (a child that traps SIGTERM is still
stopped), the step stops starting new sources after a 15-minute total budget,
and the importer applies a generous outer bound around the whole step. In
every one of these cases preparation prints a note and continues unchanged.
Overrides for tests: `PREPROCESS_TIMEOUT_MS`, `PREPROCESS_TOTAL_BUDGET_MS`,
`IMPORT_PREPROCESS_TIMEOUT_MS`.

Honest residual limit: when the importer's OUTER bound stops the step, the
wrapper's in-flight python child is orphaned (not process-group killed) and
can keep writing into the private cache after preparation has moved on. Cache
directories are written meta-last, so a partial directory has no meta.json and
the next run re-extracts it; still, do not start another preprocessing run
against the same cache immediately after such an outer timeout.

## Re-import alignment: stable keys, order consent, ledger v2

`diff` and `accept` align current and staged blocks by a stable key, not by
position, so an insert, delete or reorder no longer shifts every later block.

- **Keys.** Theory and quiz blocks need an `id` (key `i:<id>`). Worked
  examples use their `title` (key `t:<title>`); an untitled worked example
  falls back to a hash of its content (`h:<hash>`), so editing an untitled
  worked example reads as one removed plus one added block.
- **Fail closed.** If a changed array mixes blocks with and without keys,
  `diff` aborts before any write. An unchanged mixed array needs no alignment
  and is skipped. Duplicate explicit keys still abort on either side, even
  in an unchanged array. Arrays with no keys use the legacy positional rules.
- **Consent per decision.** Each report entry is decided on its own (decision
  identity includes the block key), so a local-only conflict and a staged
  conflict at the same index never overwrite each other. `skip` is honored.
- **Order is its own entry.** A `reordered` entry appears whenever shared
  blocks sit in a new order. Existing blocks change order only if that entry
  is accepted. Without it, accepted inserts land before their earliest staged
  successor and the current order is kept. With it, staged order applies, and
  a removal you did not accept stays before its current successor.
- **Ledger v2.** The ledger records a hash lookup of delivered blocks
  (`ledgerVersion: 2`). Version 1 ledgers still read.

## Local intake status

Run All adds a private status report to each successful `check`. To make only
that report, run `node scripts/library/run-all.mjs status ROOT --out DIR`.
Both commands work offline by default. `--live` checks the fixed public worker
URL without sending source data. An unchecked or unmatched build is unknown.

The report includes every catalogue course, plus courses registered for local
intake or already pinned in a source manifest. A new course can appear before
it has any pins: use its catalogue name or ID as the folder name, or register a
local folder alias in `scripts/library/aliases.json` (also accepted via
`--aliases FILE`). `reportPriority` in the same configuration only controls
which sections appear first. All courses use the same scan, recitation,
fingerprint and report logic. Adding a course to the report is not lesson
publication: content, source pins and coverage still follow the review process
above.

## Reuse exact PDF source pages (private local pilot)

Use the same course manifests and coverage maps to reuse source evidence without
asking for the originals again. The offline `source-store.mjs` command accepts
already-pinned PDFs, regardless of the attachment filename. It stores the exact
PDF and each physical page's UTF-8 text layer and full-color 100 dpi PNG, alongside
checksums. One source SHA-256 and extraction profile identify one stored copy.
The store is evidence, not a second catalogue or source manifest.

Requires Node 24 and Poppler (`brew install poppler` on macOS). Pick an
owner-only local folder outside the checkout and outside any Git repo:

```sh
STORE="$HOME/.spectra-source-store"
node scripts/library/source-store.mjs ingest --course COURSE_ID --store "$STORE" /path/to/deck.pdf
node scripts/library/source-store.mjs verify --course COURSE_ID --topic TOPIC_ID --store "$STORE"
```

`verify` is read-only: it does not create a missing store or need the original input path. It resolves the source spans in an
existing multi-file coverage map and compares each stored rendered page against
its `imageSha256`. It returns each map page, source filename and physical page,
with a private path to the matching PNG and text. Status is `match`, `missing`,
`mismatch` or `unsupported` per page; a partial match exits 1, and broken metadata,
integrity or configuration exits 2. Keep the report private too. In particular,
rendering differences between Poppler installations may be reported as mismatches
even for exact PDF bytes. Do not change a map hash just to make a render pass.

This pilot does not OCR image-only text, play embedded media, verify single-file
compiled topic maps, approve a source revision, attest a review or change
anything published. It uses no network or account and is not part of the site
build. A new or changed original must first follow the normal source-pinning
workflow. Copy or back up the store as ordinary files if needed, keeping its
access private; a task workspace is not a durable owner-controlled backup.

For a private backup, preserve the original PDF and exact rendered PNG bytes.
Lossless image conversion can preserve every pixel while changing the PNG's
checksum. Smaller or re-encoded previews are optional derivatives; never use
one as the map-bound review image. A portable archive can compress text and
wrap exact PNGs without changing what the verifier reads after unpacking.
If storage grows, deduplicate images by their full SHA-256 while preserving
separate physical-page and map-page references. Do not deduplicate by a visual
similarity score or filename. Keep a shared folder restricted and separate
from the public repository. This pilot does not upload, share or sync files.

Use Python 3 (standard library) for portable ZIP export and restore. Use the Node CLI below, not the internal Python helper, which assumes the CLI has already validated its private staging paths:

```sh
node scripts/library/source-store.mjs export --course COURSE_ID --store "$STORE" \
  --archive-dir "$HOME/.spectra-source-backups" --digest SOURCE_SHA256
node scripts/library/source-store.mjs restore --course COURSE_ID \
  --store "$HOME/.spectra-source-restored" /path/to/source-archive.zip
```

Export does not overwrite existing archives and checks the archive by restoring
into a temporary private directory first. Restore needs only the ZIP, existing
course manifest and map, and an owner-only destination. It does not need Poppler
or the original upload path. It checks the PDF against the manifest and all
page files against the archive checksums before adding the store entry. Run
`verify` after restore to cross-check the exact PNGs against the map's independent
image digests. Archive checksums detect corruption, not authorship or a semantic
review; obtain the archive from its agreed private location.

ZIPs are not encrypted. Keep them in owner-controlled private storage and use
this offline tool for trusted course files, not as a public upload service.
Each archive is restored independently; if a later archive fails, earlier
verified entries remain in the store. Byte-identical ZIP exports are expected
on the same Python and compression toolchain, not across toolchain versions.
The original PDF is byte-verified against the current manifest, and mapped
PNG bytes are byte-verified against the current map by `verify`. The ZIP's
own checksums do not independently authenticate extracted text or unmapped
renders, or prove that those derivatives came from the PDF.

## Offline batch course workbooks

Use Node 24 and Poppler. From the repo root:

```sh
node scripts/library/ingest-courses.mjs \
  --sources "$HOME/Courses/Chemistry" --out "$HOME/Spectra-intake" solid-state 84102
```

The command accepts one or more course IDs. Use `--aliases FILE` for an
additional course folder mapping. It creates a new private run; nothing writes
into the source folder or repository. Open `workbook/index.html` in that run.
The workbook has extracted text, physical-page references and input hashes,
review windows, an unassigned lane, and available previews for text-empty pages.
Window boundaries and extracted heading hints are not approved lesson titles.
There is no model call, lesson generation, publication, or review sign-off.

Edit each `workbook/<course>/course-plan.json` to move page IDs, change window
order or add a review note. Keep each page ID exactly once across the windows
and the unassigned lane. IDs for added windows must be unique `unit-N` values.
The starting unit JSON files are editable notes from intake, not a second
assignment list; a grouping change does not rewrite, delete or create those
files. Notes are never merged automatically between windows.

To see edited groupings, run the following with the exact retained run path and
same selected course IDs. Use the new view path printed by the command:

```sh
node scripts/library/source-workbook.mjs --batch "$RUN" \
  --out "$RUN/workbook" --resume solid-state 84102
```

Resume validates extract hashes and current source pins, then creates a new
read-only view of the edited plan. Previous views and editable files are not
written. Unknown, duplicate or missing page IDs stop the refresh before a view
is created. Changed extraction evidence requires a separate workbook; there
is no silent migration of notes. Keep the retained run private and in place
because views link to its extracts and available previews. Inspect original
visuals even on pages with text. A matched hash is not a completeness check.

Course totals count only pages from PDFs matching that course's manifest.
An admitted PDF with an empty text layer still counts; its pages appear in
an image-review lane. Unverified files are listed separately with any retained
pages. Folder and filename signals help find candidates, but do not confirm
membership. A routing conflict or no course hint can leave a file in the
workbook's top-level discovery list, without extracting it into a course.

For an existing workbook created before this separation, use the same resume
command above. The new view separates the retained evidence without reading
original PDFs or altering the original workbook. The retained data cannot
reconstruct every routing conflict or determine the subject of an unpinned PDF.

Wide-net discovery: each intake also records every walked file in the run's
discovery ledger (`discovery` in extraction.json/run.json) and on the
workbook's top-level page. Files routed to known courses that were not
selected appear as counts only; unrouted files keep any quarantine reason and
a clearly-labeled unverified course guess from folder-name overlap; files
skipped for their extension, a temporary/system name or an ignored folder are
listed under exclusions. Discovery never assigns membership: only a manifest
content hash verifies course membership.

DOCX and PPTX sources are read locally by a small built-in OOXML text
extractor, so no converter setup is needed. A Word document contributes one whole-document text extract, and each
PowerPoint slide contributes a separately counted extract in presentation
order. Neither is a PDF page. Legacy .doc/.ppt files,
corrupt archives and image-only content produce explicit warnings and never
stop the run. Extraction happens only for the selected courses.

Inputs larger than 128 MiB are reported without reading their contents.
Office archives check each CRC and limit actual inflation, cumulative expanded
size and text XML size. Corrupt, encrypted or oversized inputs receive an
explicit warning. Office extraction reads text only, with no visual preview,
OCR, or claim that formulas and diagrams were captured.
Word extracts are labeled whole-document text extracts, not physical pages,
and slide/Word extracts are counted separately from verified PDF pages.
Exact duplicates and oversized files stay visible under "Discovered but
not retained"; known unselected courses show only counts, even for skipped
or conflicting files.

PDF previews fit within 1600 × 1600 pixels and 8 MiB per preview, with at
most 64 MiB of previews per course. A missing preview is flagged without
dropping the PDF page. Office text output is limited to 1 MiB per source,
and PowerPoint to 1000 resolved slides. Sources over the Office limits stay
listed with a warning; no partial Office text is presented as complete.

## Prepare a private lesson evidence packet

Use a retained local intake run and the exact PDF names from that course's
source manifest. The examples below use placeholder paths and names:

```sh
node scripts/library/lesson-evidence-packet.mjs \
  --batch "$RETAINED_RUN" --course COURSE_ID \
  --window 'Source A.pdf:3-5' --window 'Source B.pdf:2' \
  --pdf-dir "$LOCAL_PDF_DIR" --out "$PRIVATE_EVIDENCE_DIR"
```

`--window` selects physical PDF pages and can be repeated (at most 24 pages
in total). The optional `--pdf-dir` is a single directory containing originals
under their manifest filenames. If the available originals have different
names, place copies with the manifest filenames in a separate local folder.
The tool checks their bytes against the manifest before rendering with
Poppler. A saved preview can be shown if rendering is unavailable; it is
labeled separately. Missing visuals are an explicit review gap.

The output directory must be separate from the repository, original PDF
folder and retained run, not above or below any of them. Open `evidence.html`
inside the new private output run. Page references and image hashes are in
`evidence.json`, and `outline.json` is an editable, empty scaffold. Retained
text may be incomplete or reordered: check equations and diagrams against
the original page image. Hash checks do not establish that a claim is true.
This tool does not select content, write or approve a lesson, edit the prior
workbook, or support Office extracts in evidence packets. Nothing is uploaded.

### Optional private exercise review queue

Add `--exercise-review-queue` to `scripts/library/ingest-courses.mjs` to add a
versioned review queue beside each course's retained source draft. This is an
offline, review-only output. It considers manifest-matched PDF exercise sheets,
rechecks retained text hashes and suggests source spans for numbered questions.
Unrecognized layouts, image-only pages and pages with detected answer markers
are held; a missing marker does **not** establish that a page is answer-free.
Raw spans can lose equations or reorder text and are not learner prompts.

Queue rows are unapproved and their question, solution and review fields are
empty. A separate independent review must transcribe the exact givens and
learner task from the original page, label any added assumptions, and review the
matched solution and figures. Do not copy a full mixed question/answer slide
into a learner prompt. The native format can keep the approved problem in the
first `content` entry and the separate solution only in subsequent entries;
never use an explanatory first solution step as the problem. The queue is not
accepted by the content importer and cannot confer approval or publish lessons.
The default intake and all existing release gates remain unchanged.

## Figures with controls

Use [the figure control contract](../docs/figure-controls.md) when adding or
updating an interactive teaching figure. An enabled slider or button needs a
visible teaching result in that state. Register its browser witness, make any
prerequisite visible, and keep pan/zoom on the artwork rather than the controls.
