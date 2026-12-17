# Thermodynamics class exercise 4 coverage

Reviewed 2026-12-17 against both original pages of the private file
`תרגיל כיתה 4 - תרמודינמיקה.pdf`. The source hash is pinned in the GC2 manifest;
question-to-content references are recorded in E9's supporting sources.

| Question | Required method | E9 coverage |
| --- | --- | --- |
| 1 | Qualitative entropy, phase changes, limits of gas-mole counting | Worked 14; theory 11–19 |
| 2 | Bond dissociation, positive enthalpy/entropy, temperature threshold | Worked 15; theory 25 |
| 3 | Formation enthalpies, absolute entropies, K and temperature | Worked 18; theory 30–36 |
| 4 | Clausius–Clapeyron, vapor-pressure extrapolation, dimensionless K, standard Gibbs energy | **Added worked 19 and theory 41–45** |
| 5(a) | Formation Gibbs energies, recovering enthalpy, spontaneity range | Worked 16; theory 25–26 |
| 5(b)(1–3) | Gibbs-energy graph slope/intercept, formation-energy algebra | Worked 17; **added theory 46–47** |
| 5(b)(4) | Thermodynamic stability with a balanced comparison | **Completed worked 17 and added theory 48** |

Question 3 distinguishes the temperature at Kp = 10⁶ (about 653 K) from the
Q = 1 spontaneity boundary (about 1052 K). A composition is needed to determine
the actual direction. Constant reaction enthalpy/entropy is an explicit approximation.

Question 4 gives ΔH_vap = 43.96 kJ/mol, P_sat(298.15 K) = 14.45 mmHg,
and ΔG° = +9.79 kJ/mol for P° = 1 bar. A 1 atm convention gives +9.82 kJ/mol.
The positive standard value is compatible with ΔG = 0 at vapor–liquid equilibrium.

Question 5(b)(4) compares balanced sides of the water-gas-shift reaction,
not isolated Gibbs formation energies of compounds with different compositions.

Content was applied through the source-safe importer. Existing IDs and ordering
were preserved. Whole-topic independent science and Hebrew review was performed
by `/root/review_thermo` (recorded as `root.review_thermo`); no all-admin pages
exist. The review also corrected an incomplete quiz prompt, “phase” wording for
an all-gas reaction, and student-facing source commentary. This review did not
include a separate dictionary-tool pass.

Validation: all 871 `npm test` tests pass; release coverage reports 63 reviewed
and zero failed topics. Production and stub Vite bundles and the production
served-catalogue check pass. Full `npm run build` browser verification could not
be completed: the sandbox first blocked the local server; an authorized rerun
with the installed macOS Chrome stalled in `test-browser.mjs`. No publication
or recovery-snapshot refresh was performed.
