# Molecular orbitals and VSEPR expansion

Scope: P14–P17, adding 32 theory blocks and 16 worked examples. Existing blocks, titles, question IDs, answers and order are retained. The original P14 theory array is unchanged. Eight original schematic diagrams and fifteen comparison tables explain bond classifications, VSEPR, MO filling, bond order, magnetism and local σ/π bonding. Figures are revealed inside worked solutions.

## Ingestion

Prepared the complete 84102 course outside the repository and used `import-course.mjs diff` and `accept`. The report contains 48 additions, zero conflicts, zero removals and zero reordered entries. All 17 concept-audit rows were read against the staged wording. `orbital-expansion-import.json` retains the decisions and exact concept bindings. These are author acceptance decisions, not an independent semantic attestation. The ledger was rebuilt by the importer.

New material is independently authored explanation and examples, recorded in each coverage map’s `lessonAdditions`. It does not claim additional source-page or worksheet coverage. No private source files, extracts or rendered pages are included. Source pins and existing coverage targets are unchanged.

## Language and numerical checks

`orbital-expansion-hebrew.json` records Hunspell 1.7.6, the LibreOffice Hebrew dictionary generated from Hspell 1.4, exact dictionary byte hashes, scanned fields and all unrecognized words. The author classified the flags as technical terms, names, inflected forms or accepted variants; no confirmed spelling error was found. This is a dictionary pass, not a blind Hebrew review.

Independent expected electron counts test both MO level families, Hund filling, bonding/antibonding counts, bond orders and unpaired electrons for H₂/H₂⁺/He₂⁺, B₂, N₂/N₂⁺ and the O₂ family. Historical append-only tests first hash-check the new layer and then restore physical copies to their original pinned baselines. The 13 newly encountered formula tokens were inspected before updating the token snapshot.

Focused browser checks open all 43 worked solutions across P14–P17 at 320, 390 and 1280 pixels (129 solution views). They check that the 11 authored worked-diagram placements render, table scroll regions have keyboard access and headers, and no non-scrolling container clips the solutions or widens the page. Existing tables and formulas retain their horizontal scroll fallback. Phone and desktop previews are inspected separately.

## Release status

Independent blind Hebrew and full semantic/source/figure review of P14–P17 remains pending. Existing semantic review records are intentionally not re-signed. Their old hashes must fail the release gate until a real independent reviewer attests the final material.

The release candidate must include a rebuilt recovery snapshot and be tested from a clean commit under Node 24 with locked dependencies and local emulator setup. Gate outputs are validation evidence, not a substitute for review. Any failed, timed-out or unrun checks remain explicit blockers; this update does not authorize merge or publication.
