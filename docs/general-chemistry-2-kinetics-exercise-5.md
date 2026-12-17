# Kinetics class exercise 5 coverage

Prepared against base `d683b76` following the exercise-update workflow in
`ingest/README.md`. The exact release candidate and gate outcomes are reported
with the delivery; this note is source and review evidence, not a release claim.

## Worksheet identity and source limits

The private handout `תרגיל כיתה 5 - קינטיקה.pdf` prints
“תרגול מספר 5 - קינטיקה”. Both full pages were rendered and read, including
Q3's table at the bottom of page 1, Q3(a–d) at the top of page 2 and Q6(a–b)
at the bottom of page 2. Its SHA-256 is pinned in the course manifest.

It is a companion of `תרגול 5 - קינטיקה.pdf`: the six numbered questions,
numerical givens and tables agree. Physical deck pages 11, 18 and 28 were
visually compared for the ammonia problem and both tables. One substantive
variant is retained in provenance: handout Q6 says `2A + B + C → P`, while
the deck says `A + B + C → P`. Worked 26 now follows the handout reaction;
the tabulated reaction rates are used as given. The source maps classify each
file separately; the existing `rec5` section, order and links 21–26 stay intact.
No private source images, PDFs or raw extracts are included in the repository.

| Question | Needed knowledge | Coverage and treatment |
| --- | --- | --- |
| 1(a–c) | Average reaction/species rates, mole ratios, ideal-gas partial pressure | Worked 21; theory 3–4. Positive disappearance rate distinguished from signed concentration change. Ideal gas and no initial ammonia are explicit added assumptions; without the latter only the pressure increase is known. |
| 2(a–c) | Stoichiometric pressure table, partial versus total pressure, first-order half-life | Worked 22; theory 8, 19. Rigid/isothermal vessel, ideal gas and complete conversion are explicit assumptions. |
| 3(a–d) | Half-life patterns for orders 0/1/2 and first-order k | Worked 23; theory 18–21 and new 38–39. Original values, including A(250 s)=0.24 M and three blank B cells, are preserved. The endpoint consistency check is a separately labeled authored extension in both prompt and solution. |
| 4 | Fraction remaining after 80% decomposition | Worked 24; new theory 32–34. The learner prompt no longer supplies the intermediate 20%-remaining answer. |
| 5(a–d) | Fraction remaining, elapsed time between two conversions, initial rate | Worked 25; new theory 32–34. First-order and constant-temperature assumptions are added explicitly; a single half-life does not establish order. |
| 6(a–b) | Multiple changing concentrations, simultaneous rate-ratio equations, k units | Worked 26; new theory 35–37. Handout stoichiometry and every experimental value are retained; k is checked against all four experiments. |

Results were independently recomputed: Q1 r≈1.17×10⁻³ M/s and pressure increase
≈0.285 atm; Q2 initial/remaining pressures 90/47 mmHg and t½≈10.67 min;
Q3 B/zero, C/first, A/second with first-order t½≈69 s and k≈0.0100 s⁻¹;
Q4≈34.8 min; Q5≈98.5%, 112 min, 478 min and 6.53×10⁻⁵ M/min;
Q6 orders≈1,2,0 and k≈0.33 M⁻²s⁻¹. Rounded observations remain observations.

## Hebrew dictionary and independent reviews

Hspell/C **1.4** (local Homebrew installation, bundled Hebrew dictionary) scanned
all Hebrew strings in blocks changed from the base: 121 fields and 582 distinct
Hebrew word forms. This includes theory text, worked titles, prompt/solution text,
fallback content, table captions/headers/cells, and the changed quiz prompt.
Input was converted from UTF-8 to ISO-8859-8 as Hspell requires; only Hebrew word
forms were extracted, so equations were not altered. The final scan was repeated.

All 15 flagged forms were reviewed: א/ג/ד are question labels;
אוקסיד, אסטר, אתילן, באסטר are chemical terms; אידיאלי, אידיאליים,
האידיאלי, ואיזותרמי are accepted scientific forms; ההופכי is mathematical;
הסטויכיומטרי, הסטויכיומטריים, סטויכיומטריים match the app's preferred
סטויכיומטריה spelling. No flagged form was treated as an automatic typo or
silently replaced. Lesson spellings were compared with glossary usage.

`/root/kinetics_hebrew` completed a blind full-topic Hebrew read without diff,
glossary or author notes, then approved the final corrections. Its normalized
review identity is `root.kinetics_hebrew`.

`/root/kinetics_science` independently checked full E10 science, both handout
pages, the three companion pages, source classifications and final content.
It actually inspected map admin pages 1, 13 and 47 and endorsed those
classifications. The final bound identity is `root.kinetics_science`.
The review also qualified chemical versus nuclear temperature dependence and
changed a unique-order claim to model consistency where only one trajectory
was available. Existing IDs/order were preserved through the source-safe importer.

## Rendered verification

The captioned Q3/Q6 tables use the existing accessible `TheoryTable` renderer:
column/row headers, RTL Hebrew, LTR numbers and units, and labeled keyboard-focusable
scroll regions when needed. Blank cells remain blank. The uncaptioned table and
graph paths are unchanged. E9 content is byte-identical to the base; its renderer
binding was independently reviewed and refreshed (no admin pages).

`scripts/test-gc2-kinetics.mjs` clicks all six real exercise-index links and checks
their targets, exposed prompts and solutions, table cell counts/values/blank cells,
page overflow and accessible table scrolling at 320, 390 and 1440 px. It tests actual
ArrowLeft keyboard scrolling and that the final column is reachable. Screenshots
of the Q3/Q6 tables at all three widths were inspected; mobile scroll hints are
visible, all columns remain reachable, and the page itself does not scroll sideways.
The independent source reviewer also compared rendered table relationships and
values to the originals. No source image is embedded in the app.

Run the focused check against the test build with the installed Chrome path:

```sh
CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  node scripts/test-gc2-kinetics.mjs
```

Release preparation uses `npm ci` with lifecycle scripts, `npm run setup:rules`,
a staged-source recovery snapshot refresh and an exact clean-head full gate.
Content hashes are frozen around the checks. A partial or interrupted gate is
reported as incomplete, and no publication is implied by this local update.
