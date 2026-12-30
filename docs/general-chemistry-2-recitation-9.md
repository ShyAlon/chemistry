# GC2 Recitation 9: acids and bases C

A 32-page practice deck (printed heading "חומצות ובסיסים ג, תרגול מס' 9") was
mapped onto General Chemistry II. Its four exercises are now worked examples in
the E6 and E7 lessons, and the two teaching points the lessons did not yet carry
(titration of a weak acid with a weak base, and indicator choice by `pKIn`) were
added with two original figures. The deck's buffer and solubility theory was
already covered by the E5 and E7 maps and was not duplicated.

## Why this is General Chemistry II

The deck's content is acid-base equilibrium: weak acid and base constants,
hydrolysis of salts, buffers and the Henderson-Hasselbalch equation, titration
curves, indicator selection, and the effect of pH on solubility. General
Chemistry I (84101) teaches gases, solutions, colligative properties and nuclear
chemistry and has no acid-base equilibrium content, so this deck cannot belong
there. In GC2 the material maps onto E3 (definitions and strength), E4 (pH, weak
and polyprotic acids, salts), E5 (buffers, common ion), E6 (titrations,
indicators) and E7 (solubility, Ksp).

## Source pin

Private file pinned as `חומצות ובסיסים ג - תרגול 9.pdf`, SHA-256
`f2020fb05f2b3cba136a1cf44c9b10c029b468a51f337c68713d058af838e571`,
`ingest/general-chemistry-2/sources.manifest.json` version 4. Every rendered page
was inspected; the printed numbers were checked against the text layer.

## Page map

Page numbers are the deck's own printed slide numbers (the PDF file has 32
pages; the slides that carry no printed number, 8, 9, 16 and 23, are placed by
sequence).

| Page | Content | Where it lives |
| --- | --- | --- |
| 1-2 | Cover and outline | No teaching content |
| 3 | Weak acid and base constants, conjugate strength | E3 (existing) |
| 4 | Hydrolysis of salts of weak acids and bases | E4, E5 (existing) |
| 5 | Buffer definition, which component defends | E5 (existing) |
| 6 | Henderson-Hasselbalch, acid and base form | E5 (existing) |
| 7 | Conditions for a good buffer, `pH = pKa +- 1` | E5 (existing) |
| 8 | Titration curves: weak base with weak acid; strong with strong | E6-t49 to E6-t51 (new), E6-t41 (existing) |
| 9 | Weak acid with strong base, buffer region and midpoint | E6-t19, E6-t20, E6-t44 (existing) |
| 10 | Weak base with strong acid | E6-t27, E6-t45 (existing) |
| 11-12 | The same curves with the equivalence annotations | E6-t26, E6-t28 (existing) |
| 13-18 | Exercise 1: Ka from a partial titration | E6 worked 10 (new) |
| 19 | Indicator constant, ratio and colour range | E6-t38, E6-t39, E6-t53 to E6-t56 (new) |
| 20-25 | Exercise 2: indicator for three titrations | E6 worked 11 (new) |
| 26 | Effect of pH on solubility, weak-acid and strong-acid anions | E7-t19 to E7-t22 (existing) |
| 27-31 | Exercise 3: Mg(OH)2 at pH 12 and in pure water | E7 worked 21 (new) |
| 32-35 | Exercise 4: Q against Ksp after adding dilute ammonia | E7 worked 22 (new) |

## What the additions are

- **E6-t49 to E6-t52**: a new section on a weak acid titrated with a weak base,
  with the equivalence relation `pH = ½(pKa(HA) + pKa(BH⁺))`, the computed curve
  (11.12 at the start, 9.25 at half-equivalence, 7.00 at equivalence, 4.75 in
  excess acid) and the practical consequence for endpoint detection.
- **E6-t53 to E6-t56**: indicator selection by `pKIn` within `pH ± 1`, a table of
  five indicator constants and colours, and a second figure that puts the three
  equivalence pH values of the exercise against those constants.
- **E6 worked 10**: the constant from a partial titration, solved from the
  mole ratio, which cancels the unknown concentration and the total volume. The
  exact ratio 0.01000/0.01222 gives 4.1·10⁻⁵ (the printed solution rounds the
  remaining amount to 0.012 L; the difference is inside the stated precision).
- **E6 worked 11**: three indicator choices, with the equivalence pH computed
  from the conjugate constant and the concentration after dilution (5.60, 11.30,
  7.00). The printed values 5.45 and 11.44 use the undiluted concentration; the
  indicator choice is the same either way.
- **E7 worked 21**: solubility of Mg(OH)2 at pH 12 (7.1·10⁻⁸ M) and in pure water
  (1.21·10⁻⁴ M), a factor of about 1700, with the neglect of the water ions
  checked.
- **E7 worked 22**: Q against Ksp after mixing, with the dilution step, the
  quadratic for a 3.98·10⁻⁵ M ammonia solution (x is 48% of the concentration,
  so `x ≈ √(KbC)` is not valid) and Q = 7.3·10⁻¹⁴ against Ksp = 1.6·10⁻¹³.
- **Six new practice items** (E6 quiz 20-22, E7 quiz 18-20) written for the same
  skills with new numbers and wording, not translations of the deck's exercises.

## Figures

`tit-weak-weak` and `tit-indicator-choice` are new static figures in
`src/figures-gc2-visual-e6.jsx`. Both are computed from the lesson's own
constants and are not schematic. They are registered in
`scripts/figure-geometry-manifest.json`. Adding them changes the figure
framework digest, so the independent framework review has to be re-signed for
the combined tree before release.

## Review state

The E6 and E7 semantic reviews are set to `pending`: both lessons gained content
and both unit maps gained a supporting source. Independent source and science
review, the Hebrew dictionary pass, and the release gate are still owed.
