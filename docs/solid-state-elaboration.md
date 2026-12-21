# Solid State lesson elaboration

The 12 Solid State topics now connect definitions to physical mechanisms,
calculation methods, units and model limits. There are 96 additional explanation
paragraphs and 12 original worked examples, one per topic. Existing topic IDs,
assessment IDs and answers, original worked examples and source tables are
preserved. The historical baseline fixture records the exact pre-expansion
course; live-content tests separately check those preservation guarantees.

| Topics | Added teaching focus |
| --- | --- |
| SS1–SS2 | Structure, processing and mechanical properties; local order; directional bonding; force versus energy; lattice-energy reactions and signs; dissolution; Born–Haber bookkeeping |
| SS3–SS4 | Coordination versus stoichiometry; radius-ratio geometry and uncertainty; vector cancellation of dipoles; polarizability; hydrogen-bond donors and acceptors; melting versus boiling |
| SS5–SS6 | Counting band states; occupancy and current; interpreting energy diagrams; Fermi level in a gap; energy and momentum conditions; radiative versus nonradiative decay; optical measurement limits |
| SS7–SS9 | Carrier counts and neutrality; density versus mobility; units and temperature regimes; active dopants and compensation; depletion-layer fields; diffusion/drift directions; forward bias and LED selection |
| SS10–SS12 | Shared atom counting; lattice and motif; packing assumptions; directions versus planes; Miller spacing; Bragg feasibility; source lines versus diffraction peaks; indexing ambiguity and consistency checks |

The new worked examples are explicitly labeled הרחבה. Original explanatory
material is recorded as `lessonAdditions` in each coverage map, separately from
source units. The importer applied 108 additions and nine initial wording
corrections, followed by three small wording adjustments. No block was removed
or reordered. Later corrections went through the same diff/accept path.

The Fermi-level and hole glossary definitions now agree with the expanded
explanations. The unit/name glossary includes Boltzmann for SS7, and two new
composition phrases have spoken pronunciation hints.

## Sources and review status

All 14 existing manifest sources were found locally and byte-checked against
`ingest/solid-state/sources.manifest.json`. PDF text was extracted into a private
temporary directory. Representative rendered pages inspected during authoring:

- Intro slides MM.pdf: 11
- Matzav_Mutzak_1_-_ionic_crystals_2026.pdf: 5
- Solid State TA_3 28.10.26.pdf: 5
- TA 4 Band theory 4.11.26.pdf: 4
- MM TA 6 Doping.pdf: 5
- TA 7 Semiconductors Devices.pdf: 6
- TA 8 Solid State TA 8 - 2.12.26.pdf: 9
- TA 9 Solid State TA 9 8.12.26.pdf: 12
- TA 10 - XRD.pdf: 12

This is an authoring check of selected visuals, not an independent attestation
of every source page. Source spans, page image hashes and existing unit targets
are retained. Original source files, extracted text and page renders stay
outside the repository. The blocklisted book was not used.

Each changed topic's old semantic review has been replaced with
`status: pending`. No old review is presented as approval of new wording.
The structural coverage check passes with 12 review-pending topics, 72 reviewed
topics and zero failures. The release coverage check blocks the 12 changed
topics until an independent reviewer reads the complete changed Hebrew and
checks the source coverage and additions. Record that person's own review
identity and actual source-page attestations with `record-review.mjs`.

## Hebrew check

Hspell 1.4, using the installed Hebrew dictionary, checked 2,399 unique word
forms from changed theory text, new worked-example titles, prompts and solution
paragraphs. The scan used ISO-8859-8 input after extracting Hebrew word tokens.
The 59 flags were inspected during authoring:

- Technical vocabulary, names and inflections retained: אוקטהדרון,
  אוקטהדרלית, אורביטלים, אינטרינסי, אינטרינסיות, אנתלפיה, אנתלפיית,
  באנגסטרם, באנתלפיית, בדיפרקטוגרמה, בולצמן, במצומת, בקרמיקות, בראג,
  גופרי, דיפול, דיפולי, דיפולים, דיפרקטוגרמה, האוקטהדרלי, האורביטלים,
  האינטרינסי, האנתלפיה, הדיפולים, הטטרהדרלי, המוליכויות, המולריות,
  המעריכי, הפאזה, הרקומבינציה, התחליפי, ודיפולים, ופאזות, וקוולנטי,
  ורקומבינציה, טטרהדרלי, יאנג, לאנתלפיית, למצומת, מוליכויות, מולרית,
  נייטרלי, פאזות, פונון, קוולנטי, קוולנטית, רקומבינציה, שאנתלפיה.
- Accepted Hebrew spellings and inflections retained: אמיתי, אמיתית, האמיתי,
  בעוצמה, עוצמה, בקודקודי, לקודקוד, ההופכי.
- Tokenization artifacts: א and בב from example labels, and אול from ג׳אול.

A supplemental Hspell pass covered the two changed glossary definitions, the
Boltzmann name definition and the two new unpointed pronunciation phrases.
The only flags were the names בולצמן and לודוויג; both were retained.

The pre-existing heading `רקע מובהל` was corrected to `רקע אטומי הדרוש להבנת
הקישור` and registered in the terminology rules. The automatic Hebrew
terminology and source-wording tests pass. The dictionary pass is an author
check; independent full-topic Hebrew review remains pending.

## Verification

All 953 unit tests passed after the lesson integration changes. Additional
live-content tests check that source tables, original worked examples,
assessments, routes and existing theory-block order remain intact, and that
new material has provenance without stale review attestations.

Production and test builds passed. The Chrome sweep in
`scripts/test-solid-state-lessons.mjs` passed for all 12 theory views and the
12 new worked solutions at 320, 390 and 1280 px. The sweep checks new explanation
text, solution disclosure, table presence and whole-page overflow. Existing
formula-row auditing was run; the additions introduce no new long theory
formula requiring a separate registry legend. Representative screenshot
inspection covers SS3, SS7 and SS11.

This work is prepared locally. The full release gate and recovery snapshot
refresh still belong to the reviewed, staged release candidate. The snapshot
has not been represented as refreshed while the 12 semantic reviews remain
pending.
