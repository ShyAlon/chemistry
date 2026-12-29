# Inorganic quiz preparation

The guide lives at `#course/84102/quiz-prep`, linked from the inorganic course actions, relevant lessons, and exercise sheets. It contains 12 chapters, 29 worked examples with revealable solutions, 46 graded questions, a glossary, a recall sheet, and a nine-case orbital-overlap classifier. Search indexes chapters, question prompts without the answers, and local glossary entries.

## Teaching emphasis

The standalone valence-bond primer begins with the distinction between an orbital and its electrons, then builds H₂ pairing and the energy minimum. It develops carbon's formal promotion/hybridization model, the four sp³ combinations and their occupancy in CH₄/NH₃/H₂O, and the p orbitals left by sp² and sp. Six questions specifically check that primer.

The bond-types chapter compares σ, π, and δ relative to an explicitly defined internuclear axis. It explains symmetry, nodal planes containing the axis, orientation, energy matching, phase, overlap, occupancy, and the distinction between bonding and antibonding. Ten questions and nine interactive orbital pairs reinforce those distinctions. Delta bonding is an extension, explicitly separated from the course's core σ/π coverage. Hypervalent sp³d labels are identified as the course's formal model rather than proof of d-orbital participation.

Four SVG teaching illustrations supplement existing native course figures: electron pairing, overlap symmetry, an energy ledger, and heat flow. No publisher images or private course PDFs are bundled.

## Recap lesson 2 fold-in

The recap-2 additions audited in [inorganic-recap-2.md](inorganic-recap-2.md) are carried into the guide rather than restated as course references. The C-H bond-length and bond-energy table with its "more s character means shorter and stronger" conclusion sits in `hybridization`; 2-butene joins the cis/trans condition in `bond-types`; the charged-rod demonstration with the dielectric constants of water and acetone is in `dipoles`; the note that every material is diamagnetic to some degree and that unpaired electrons make paramagnetism dominate is in `molecular-orbitals`; and the atom-versus-ion ordering of an X2Y compound is in `radii`. Four practice questions cover the deck's concept checks (X2Y radii, the N2O Lewis structure, the SO2/NO2- geometry pair, allene), written for the guide and answered from the same tables and electron counts.

Practice answers, scores and drafts stay temporary component state, so these questions are not part of the published quiz catalogue and add no saved-progress IDs.

## Source scope

The table describes the guide's study scope and its suggested connections to course material. It is not a page-by-page source audit, an official quiz scope, or an originality attestation. The change does not bundle course PDFs.

| Course material | Guide coverage |
| --- | --- |
| Lessons 8–9; Homework 6 | Atomic/ionic radii, isoelectronic ordering, electron affinity |
| Lessons 10–11; Homework 8 | Ionic/covalent bonding, Lewis structures, formal charge, resonance |
| Lessons 12–14; Homework 9 | VSEPR, molecular shape, bond dipoles and vector cancellation |
| Lessons 14–16; Homework 10 | MO occupation, bond order, magnetism, heteronuclear molecules |
| Lessons 15–17; Recitation/Homework 11 | VB, hybridization, σ/π counting, conjugation, multicenter molecules |
| Thermochemistry and thermodynamics | Bond enthalpies, Hess's law, entropy, spontaneity, second/third laws, standard reaction entropy |

The exercise index adds method links for Homework 9 and 10. These link to existing explanations, not an official answer key or a claim of exact source-question coverage. Existing adapted Recitation/Homework 11 solutions remain identified as adaptations. Chapter source tooltips link public OpenStax explanations and the UC Davis/LibreTexts σ/π/δ discussion; optional general-chemistry cross-links are labelled as such.

## App integration

`InorganicPrepProse` uses the shared concept matcher and `ElementPill`, including native cards and glossary links. Core course terms are grounded in existing lessons; shared thermodynamic terms retain their owning course. Nine supplemental terms have guide-local deep links. Formula explanations, source tooltips, tables, theory narration, and existing figures use native components. Equation narration is authored explicitly.

The guide is lazy-loaded and its hash routes participate in app restoration and the existing service-worker cache. Practice answers, scores, and drafts are temporary component state; they never update account progress. Drafts reset when changing questions.

## Validation

Run `node --test tests/inorganic-quiz-prep.test.js` for scope, route/search targets, glossary grounding, mathematical hybridization checks, independent MO occupations and numeric keys. The standard unit suite also checks Hebrew, glossary collisions, exercise mappings, and search routes.

After `npm run build:test`, run `CHROME_BIN=/path/to/chrome node scripts/test-inorganic-quiz-prep.mjs`. Optional `INORGANIC_PREP_SCREENSHOTS=/tmp/directory` captures rendered examples. The hermetic browser test checks all chapters at 320, 390, and 1280 pixels; every example and graded question; overlap cases; native cards/tooltips; custom SVG bounds; course/exercise links; service-worker-controlled offline reload; and unchanged account progress. Its network interception permits only the local test origin.
