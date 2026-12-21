# Solid State lesson expansion

This update expands 12 lessons with 96 original explanation paragraphs and 12 worked examples, one per lesson. Topic routes, assessments and answers, original worked examples, and source tables are preserved.

| Topics | Added teaching focus |
| --- | --- |
| SS1–SS4 | Structure, processing and mechanical properties; lattice energy and Born–Haber signs; radius-ratio geometry; dipole cancellation and hydrogen bonding |
| SS5–SS6 | Band states and occupancy; Fermi level; energy and momentum in optical transitions; limits of optical measurements |
| SS7–SS9 | Carrier density and mobility; active dopants and compensation; depletion layers, drift and diffusion; forward bias and LED selection |
| SS10–SS12 | Unit-cell counting and packing assumptions; directions, planes and Miller spacing; Bragg feasibility and diffraction indexing |

The extra worked examples are marked הרחבה and start with the solutions closed. The Fermi-level and hole definitions match the expanded lessons, and the Boltzmann glossary entry is available in SS7. The read-aloud dictionary also covers two composition phrases in SS1.

## Provenance and checks

The coverage maps record the original additions separately from the source units. Existing source spans, page-image hashes and unit targets are unchanged. Source files and private review images are not bundled. The release gate requires review records that bind the content, maps, sources and figures.

Run `node --test tests/solid-state-lessons.test.js` to check that the existing routes, tables, assessments and exercises are preserved and that the new blocks are covered. After a browser-stub build, `node scripts/test-solid-state-lessons.mjs` checks the theory routes and new worked examples at 320, 390 and 1280 px, including the closed, revealed and re-closed answer states.
