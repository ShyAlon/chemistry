# Nano Materials expansion and verification

Status: authored changes complete; independent Hebrew and semantic source review pending.

The sequence contains 28 lessons. The concept index records 124 concepts with an
explanation and an original application for each. N1–N20 retain their topic IDs;
N21–N28 continue the photovoltaic mechanisms and optional battery material.
Every lesson has an original illustration and a linked bibliography. The short,
unscored battery cards remain separate.

| Lessons | Teaching scope |
| --- | --- |
| N1–N3 | Definitions, surface effects, confinement, plasmons, scattering, nucleation and growth |
| N4–N8 | Mechanical/gas routes, hard/soft templates, reduction, precursors, shape control and reproducibility |
| N9–N13 | Quantum dots, aqueous/nonaqueous sol–gel, colloidal stabilization, ligands, substrates and precursor chemistry |
| N14–N20 | Light conversion, bands, junctions, device metrics, absorber choice, silicon and thin films |
| N21–N25 | Tandems/concentration, organic/hybrid/nanocrystal devices, DSSCs, perovskites and water splitting |
| N26–N28 | Optional battery fundamentals, electrodes/interfaces, nanoscale transport and durability |

## Source evidence and limits

`ingest/nano/concept-index.json` identifies each explanation, example and worked
application. `ingest/nano/coverage/` maps selected physical PDF units to actual
lesson blocks. Independently authored examples and diagrams are listed as
additions rather than credited as source questions. Tables retain their
comparisons, units and qualifications in HTML tables.

`ingest/nano/source-review.json` records verified private-file hashes, physical
page counts, mapped pages and pages that were not individually mapped. Those
remaining pages have **not** been silently certified or classified as approved
exclusions. Selected mappings are not whole-page or whole-deck attestations.

The primary PDF text was inspected and representative rendered source pages were
compared, including equations, tables and device diagrams. The Chapter 1 PPTX
was checked through its slide text; full slide rendering and embedded media
remain visually unattested. No private source, extracted slide text or source
artwork was added to the repository.

### Image evidence baseline

For this expansion, every image pin is the SHA-256 of the corresponding PNG
in the author's private `evidence-100dpi` cache. The map supplies the source
PDF and physical page. The cache, not a new Poppler render, is the reference
for image identity. A fresh render of the same PDF can show the same page and
still have different bytes. Keep the authentic PNG files and their hash list
with the private evidence, outside the repository.

For repeat checks, locate the PNG by source basename and physical page, verify
its SHA-256 against the cache list and the map entry, and separately inspect
whether the page supports the mapped claim. The original renderer, version and
flags have not yet been documented. Do not claim a reproducible regeneration
recipe until those settings have been verified against the cached output.

The active source-manifest revision replaces the unavailable `Chapter2_light.pdf`
with the actual supplied `Chapter2.pdf`; the old and new hashes are recorded in
the source-review record. They are different originals, not renamed equivalents.
The supplied 2025 tandem paper supports the dated N25 case study. The revision
and all expanded lesson maps still require independent review.

Substantive corrections include distinguishing maghemite from magnetite in the
hot-injection example; using selenourea chemistry for the PbSe paper; removing an
unsupported universal claim that residual water explains nonaqueous oxides;
scoping seed-growth and hot-injection claims; and separating absorption,
collection, photon yield and power efficiency. The GaSb comparison uses the
Ioffe value near 300 K, rounded to 0.73 eV, rather than silently treating all band
gaps as temperature-independent constants.

## Hebrew and UI checks

The terminology regression scan covers all `src` strings. The Nano glossary and
lesson terminology were aligned, including carbon nanotubes, surface-active
agents, reduction and the preferred spelling of Faraday. Known corruptions were
registered before correction. Composition phrases have explicit read-aloud
pronunciation hints. Exact multiword glossary searches remain discoverable when
several expanded lesson titles share the word “nano”.

A local Hspell/C 1.4 dictionary pass uses ISO-8859-8 input, with niqqud removed
before tokenization. It covers all Nano topic strings, bibliography, the Nano
glossary section, the references component and new diagram labels. Flags were
reviewed for technical transliterations, names and accepted spelling variants;
real errors such as כשלונות and להצמד were corrected. Dictionary flags alone
are not language review. The blind, independent full-topic read required by
`docs/hebrew-verification-gate.md` remains pending.

The offline acceptance check is `node scripts/test-nano-lessons.mjs` against
`dist-test`. It opens all 28 lessons at 320, 390 and 1280 px, checks SVG bounds,
reference links, table headers/captions, worked-example counts and visible
solutions. Selected screenshots were inspected and used to correct diagram-title
spacing and mixed-direction table notation. The existing PV reveal/accessibility
check continues to test the figures themselves; expanded explanatory prose is
allowed to state the concepts explicitly.

## Review and release boundary

All 28 source maps deliberately have `semanticReview.status: pending`. The
normal structural coverage check can pass; `--release` must reject those maps
until a reviewer independently reads the exact lessons and views the relevant
source evidence. No old review hashes were refreshed to certify new prose.
The other courses' recorded semantic reviews remain intact.

Historical catalogue fixtures preserve earlier append-only proofs for other
work. `tests/nano-lessons.test.js` checks the live Nano concept/example inventory,
source mapping, bibliography, corrected mechanisms and the pending-review
boundary. Existing lesson/question IDs remain where possible; new self-assessment
questions and topics are included in the generated progress rules. The client
record cap is 104. Rules are tested against a pinned local emulator, not a live
database. Production deployment of the rules or site is outside this change.

Validation logs and private rendered evidence are local to the task's private
`/tmp/nano-review-private` directory. This working-tree validation is not an
exact-commit release certificate. Do not publish it as a fully reviewed release
until the independent review and exact-candidate release gate are complete.
