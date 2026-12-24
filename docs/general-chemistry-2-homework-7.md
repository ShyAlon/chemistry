# GC2 Homework 7: Acids and Bases II

The GC2 exercises index adds the original one-page Homework 7, with six explained
worked solutions, six original teaching diagrams, actual data/result tables,
glossary references and exact theory links. Existing topic content and worked
items 1–29 are unchanged. The six new worked items append as E4/30–35.

## Source and coverage

The rendered original has the printed heading “תרגיל בית 7 – חומצות ובסיסים – חלק ב”.
The exact private file `תרגיל בית 7 - חומצות ובסיסים ב.pdf` is pinned with SHA-256
`5b0cf8a1b82970649bb380395fddd8653634fd3b8b0e1af51460fc7d6dced0ed`.
The entire page was inspected, including both tables and the last question.
Original PDFs, text extractions and rendered source previews stay private.

| Original question | New worked item | Source-backed task |
| --- | --- | --- |
| 1(a–d) | E4/30 | Four 0.20 M salts; hydrolysis and pH |
| 2 | E4/31 | 36.9 g sodium acetate to a target pH, using the supplied atomic masses |
| 3(a–b) | E4/32 | Formic acid and the formate solution after complete neutralization |
| 4 | E4/33 | Sulfuric acid with the original Ka2 = 1.1×10⁻² |
| 5 | E4/34 | Phosphoric acid using the three exact worksheet constants |
| 6(1–2) | E4/35 | Both oxalic-acid constants from measured pH and oxalate concentration |

The index and supporting-source map agree on all six targets. Authored
explanations, diagrams, assumptions and solution checks are recorded separately
in `lessonAdditions/a16`. Every problem remains separate from the revealable
solution; diagrams and formula legends appear only after reveal.

## Interpretation and numerical checks

All calculations state the ideal concentration-model assumption. Temperature
25 °C is explicit where added. The actual worksheet constants are preserved;
other examples' familiar acid constants are not substituted.

Question 2 determines a final solution volume of about 2.57 L. The exact volume
of water added cannot be inferred without volume-change information; identifying
it with 2.57 L requires neglecting that change. The charge-balance correction
x=[OH⁻]−[H₃O⁺] is included.

Question 3 uses neutralization stoichiometry before formate hydrolysis. The
first acid solution needs a quadratic because ionization exceeds 5%. The
post-neutralization water correction is about 0.36% in the dominant-ion balance
and does not change the displayed two-decimal pH.

Question 4 treats the first sulfuric-acid step as complete and retains the
pre-existing hydronium in the second equilibrium. Molecular H₂SO₄≈0 is that
model's approximation; a precise residual value needs the unprovided Ka1.
Sulfur balance and charge balance are checked explicitly.

Questions 5 and 6 share hydronium across sequential equilibria. Phosphate
minor-species concentrations are checked against a full-speciation solution.
Oxalic-acid results include a charge-balance correction and a warning that
concentrations need not equal thermodynamic activities at 1.05 M.

## Independent review and language

Independent reviewer `/root/hw7_hebrew` (recorded as `root.hw7_hebrew`) first
blind-read the complete E4 topic: theory, all 35 worked items, structured prompts,
solutions, tables, captions and all 17 quiz items. The reviewer also read the two
new glossary definitions, six diagrams and four formula legends. A caption was
clarified to identify the shared hydronium concentration. Each new legend now
states concentration-form units and the dimensionless thermodynamic convention
where applicable. No uncertain language items remain.

In a separate source/science pass, the same independent reviewer inspected the
entire original worksheet and recomputed every result using bisection and full
mass/charge balances. The final displayed values were confirmed. The reviewer
also independently hashed the pinned original main deck, rendered physical
page 60, personally viewed its video-warning divider, and verified the PNG hash
against E4 map page 16. Admin attestation is [16]. The other 48 unchanged original
deck pages were not re-inspected in this review; their prior source mapping
and existing content were preserved.

Hspell 1.4 scanned 1,253 unique Hebrew words across the complete topic and changed
student-facing text. Input/output were explicitly converted to/from ISO-8859-8.
Unrecognized chemistry names, scientific vocabulary, accepted spelling variants,
proper names and section letters were checked in context, followed by the blind
review. The new hydrogen-oxalate formula pill HC₂O₄⁻ was reviewed before updating
the pill inventory.

## Verification and PR status

- Source-safe importer: `check`, reviewed `diff`, and `accept`; six additions,
  zero conflicts/reorders/removals, one live topic file written.
- 99 focused unit/render/language/formula-pill checks pass. Independent numerical
  tests cover hydrolysis, target volume, neutralization, sulfur and charge
  balances, phosphate speciation and inverse oxalic constants.
- Concept coverage: six added prose entries, zero errors. The before/after
  glossary-form audit covers 14 blocks in E4/E6. The two E6 matches are existing
  salt hydrolysis and polyprotic-acid explanations with consistent definitions.
- Detailed long-formula audit completed; explicit formula rows and four new
  exact-expression contexts use the shared renderer.
- Production and stub Vite builds pass. Content freeze confirms 104 content
  files unchanged by build/check execution.
- `DIST_DIR=/tmp/gc2-hw7-build CHROME_BIN=/path/to/chrome node scripts/test-gc2-homework7.mjs`
  passes all six question links, revealable answers, tables, glossary pills,
  diagrams and exact theory destinations at 320, 390 and 1280 px. SVG label bounds
  are checked; no document overflow or clipped diagram text. Phone diagram
  previews were inspected. The reusable script defaults to `dist-test`.
- All 87 topic reviews pass. The inherited `framework/figures` approval remains
  blocked because the registry differs from its approved tree. Its approval
  anchor and proof are not modified.
- Full unit run: 995 tests, 990 passed, one existing skip, four failures. All four
  failures enforce that same missing framework approval; no numerical, topic,
  ingestion, glossary or figure-render test fails.

This work is stacked on Homework 6 PR #376. It is a draft candidate pending the
fresh independent framework report/approved tree proof already required by that
parent PR, followed by matching recovery refresh and the exact-candidate release
gate. No full release/deployment pass is claimed.
