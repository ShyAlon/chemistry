# GC2 Homework 6: Acids and Bases I

The GC2 exercises index now contains the complete original Homework 6, with
explained, revealable solutions, seven original teaching illustrations, glossary
concept links, and direct links to the relevant theory blocks. Previously the
HCN subpart was replaced by an alternate acid and Question 4 linked to an
unrelated inverse-Ka example. Both now use the actual worksheet givens.

## Source identification and coverage

The exact one-page private worksheet has the printed heading “תרגיל בית מספר 6 –
חומצות ובסיסים – חלק א”. Its manifest filename is
`תרגיל בית 6 - חומצות ובסיסים א.pdf`; SHA-256:
`0c6caeb38ba98a25b541ccb488569482b8443337b94efc97aa0ae6aac8bd4e8f`.
The entire rendered page was inspected, including both constant tables and the
last question. Original PDFs, extracted text, and source previews remain private.

| Question | Worked item | Coverage |
| --- | --- | --- |
| 1(a–c) | E4/23 | Strong acid, strong base, equal-mole neutralization |
| 2(a–c) | E4/24 | Acetic acid, original HCN, formic acid; all solute concentrations, pH, ionization fractions |
| 3(d–f) | E4/25 | Ammonia, methylamine, pyridine; concentrations, pH, protonated fractions |
| 4 | E4/29 | Actual fluoroacetic-acid data; inverse Ka with retained denominator |
| 5(a–b) | E4/26 | Hydronium concentration and weak-acid classification |
| 6 | E4/27 | Mass fraction and density to concentration; ammonia dilution |
| 7 | E4/28 | Initial pH values to moles, neutralization, final excess concentration |

Existing worked IDs and order are preserved; Question 4 appends as worked 29.
The source map labels original data and methods separately from authored teaching.
Added assumptions are the ideal concentration model, 25 °C where not explicit,
additive volumes, and ammonia molar mass. The limitations of the very concentrated
initial ammonia solution are stated. Water self-ionization and the 5% rule are
checked rather than assumed. Tables preserve species-to-constant relationships.

## Review and provenance

`/root/source_review` independently inspected the entire worksheet and recomputed
all seven solutions. The methylamine fraction was corrected to 0.12350.
`/root/hebrew_review` blindly read the full E4 topic, new glossary definitions,
figure text, and later the exact-expression formula legends and final integration.
It also independently checked the main numerical calculations. Their reviews are
separate: the Hebrew/integration reviewer did not attest unseen source pages.

The historical E4 split-PDF hash could not be located. Instead of substituting a
file under that hash, the source reviewer actually inspected all physical pages
45–93 of the pinned `Acid and Bases I - תשפה.pdf`, SHA-256
`05e63c993caecf5966356830e4a5905cc86478eb574c2a0f9132f8a771e134c9`, and
matched every existing coverage-map page and unit. The map now explicitly binds
that full original and page span through `source.files`, with descriptor digest
`0f62e88fae50458e2f31d18fed795cb2535619181721d4cf1da1c79ee8be4b6e`.
Map page 16 is physical page 60, the personally viewed video-warning divider.
Image hashes were refreshed from the exact rendered PNGs the reviewer inspected;
those images remain outside the repository. This is a reviewed provenance
migration, not a claim that the old unavailable split file was recovered.

Hspell 1.4 scanned 1,025 unique Hebrew words across the full topic and changed
student-facing text. Its ISO-8859-8 input/output were converted explicitly.
Unrecognized chemistry names, technical terms, valid modern spellings, names,
and subsection letters were reviewed in context; the independent blind read
completed the language check. The corrected contextual spelling “שוויון מולי”
is guarded by the terminology rules. No doubtful language items remain.

## Verification

- Importer `check`, reviewed `diff`, and `accept`: nine entries accepted; E4 is
  the only live topic content file changed. The ledger was rebuilt by the importer.
- Full unit suite: 1,001 passed, one existing skip, zero failures.
- `check-concept-coverage.mjs --base 10a0285`: nine changed prose entries,
  zero errors. Concept-form impact audit and detailed long-formula audit completed.
- `check-coverage.mjs --release`: 87 reviewed, 10 explicitly legacy unaudited,
  zero failures. Final E4 source/admin review recorded as `root.source_review`;
  the additional independent legend/integration review is described above.
- Production Vite build and isolated test-stub build pass.
- `DIST_DIR=/tmp/gc2-hw6-build CHROME_BIN=/path/to/chrome node scripts/test-gc2-homework6.mjs`:
  all seven question links and all seven exact theory targets tested at 320, 390,
  and 1280 px. Prompts do not reveal solutions; each revealed solution has a
  working SVG, answer, and glossary pills, with no document overflow. Narrow-screen
  solution previews were inspected. The reusable script defaults to `dist-test`.
- The broader `scripts/test-exercises.mjs` was attempted and stopped on its
  pre-existing Inorganic index count assertion (expects 10 sections; current
  index has 12). This is not counted as a browser-suite pass. The dedicated GC2
  checks above completed independently.
- Twenty of 21 existing manifest originals were available and hash-verified
  locally, including both originals used for this update. The older pinned
  `Equilibrium - תשפו.pdf` is unavailable locally, so a whole-manifest
  `check --sources` is not claimed.

This is implementation and content-review evidence, not a clean-commit release
or deployment attestation. Recovery refresh, exact-candidate release gate,
GitHub checks, and deployment verification remain part of the release workflow.

The permanent authoring requirements are in
[exercise-ingestion.md](exercise-ingestion.md), referenced from `AGENTS.md`.

## PR integration with current main

The task branch was integrated with `58cf275` (current main at preparation time).
The migrated E4 stamp now uses `topicAssetsSha256` through the current recorder;
source, content, map and admin-page review evidence is unchanged. All 68 focused
unit/render/terminology tests pass after integration. The focused homework
browser checks are rerun against that combined source.

The current release gate has a distinct framework approval requirement. All 87
reviewed topic records pass, but `framework/figures` fails because
`src/TopicFigure.jsx` differs from the independently approved framework tree.
The existing framework approval and tree proof are retained unchanged. The PR
is a draft pending a fresh independent combined-source framework report and
its approved anchor/proof, followed by recovery refresh and exact-candidate
release validation. Earlier unit/build/coverage counts above describe the
pre-integration content verification, not a passing final release gate.
