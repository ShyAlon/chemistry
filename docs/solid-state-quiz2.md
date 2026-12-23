# Solid State Quiz 2 preparation

The guide is part of the Solid State course at `#course/solid-state/quiz-2`.
The course shortcut has the same source tooltip as the other course actions.
The seven related lessons link back to the appropriate chapter. The exercise
index adds 19 rows with a lesson link and an individual preparation-question
link. Site search indexes the guide, four chapters, 19 preparation questions,
eight original self-tests and the recall sheet.

The outdated upcoming-Quiz-1 scope notice is updated to describe the supplied
Quiz 2 preparation topics, with an explicit limit on syllabus claims. The
preparation is a separate course resource: the 12 topic IDs, lesson content,
quiz question IDs, grading rules and stored account progress remain intact.
Drafts and answer reveals are temporary. The guide does not claim that the
practice questions define the actual quiz syllabus or form an official key.

## Content and source scope

All 14 JPEGs in the private `Solid State/Exam Prep/Quiz 2 Prep` folder were
inspected for the standalone guide. This integration translates and adapts that
complete guide into Hebrew course content; no screenshots are copied to the
repository or public build. Question numbers are retained as source locators.

| Screenshot timestamp suffix | Questions | Teaching focus |
| --- | --- | --- |
| 08.53.04 | 1–2 | CdS photon energy and excitation threshold |
| 08.53.06 | 3 | Absorption edge |
| 08.53.37 | 4 | Absorption versus wavelength |
| 08.53.37 (1) | 5–6 | Zn/S substitution and p-type conductivity |
| 08.53.37 (2) | 7–8 | n-type conductivity and Fermi-level diagrams |
| 08.53.37 (3) | 9 | High-temperature intrinsic regime |
| 08.53.37 (4) | 10–11 | (112) and (012) plane intercepts |
| 08.53.38 | 12 | (300) plane intercepts |
| 08.53.38 (1)–(5) | 13–17 | Seven-peak indexing, lattice constant and radius |
| 08.53.39 | 18–19 | FCC first reflection and measured angle |

Every figure is an original, labeled teaching schematic. The two numerical
columns of the seven-peak table are supplied data; the ratios and indexing are
calculated and identified as such. The photon slider computes energy and the
ideal gap condition, not an absorption coefficient. Source tooltips include
external conceptual references previously checked for the standalone guide.

## Native components

- `SolidStateQuiz2.jsx` renders chapter navigation, questions and temporary
  drafts with the existing page, panel, tabs and solution styles.
- `ConceptScope`/`ConceptText` supply glossary pills only in eligible prose and
  revealed answers. Prompts, tables, headings and diagrams follow the existing
  pill eligibility rules. Chemical notation uses the shared bidi/chemical pill
  renderer. Glossary definitions distinguish InP substitution from silicon rules.
- `Formula` owns math display and its keyboard/hover/touch tooltip. Every new
  equation has an explicit contextual explanation. Course-specific symbol
  meanings live with this guide, avoiding unrelated global symbol meanings such
  as n for moles or μ for ionic strength.
- `TheoryTable` supplies directional columns, accessible horizontal scrolling
  and overflow hints. Figures use the shared SVG primitives and figure zoom
  styles; narrow screens get a scrolling hint and a keyboard-focusable region.
- `TheoryReader` accepts optional authored narration; existing callers keep the
  same default narration. Guide equations have authored Hebrew readings, and
  prose uses the shared pronunciation pipeline and read-aloud controls.
- `SourceTooltip` provides scope, provenance and conceptual reading links.
  Lesson, worked-example, glossary and formula-sheet links use native hash routes.
- The guide is lazy loaded. The standard service-worker build includes its
  assets automatically, with no external runtime image or equation dependency.

## Validation

`tests/solid-state-quiz2.test.js` independently checks photon energy, edge,
BCC dimensions, every peak's lattice constant, FCC angle and the one-percent
expansion example. Integer-vector enumeration verifies the SC/BCC seventh-peak
ambiguity and the FCC selection rule. It also verifies native deep links,
question coverage, contextual formula meanings and private-source boundaries.
The existing exercise-index and search tests include the new destinations.

`scripts/test-solid-state-quiz2.mjs` runs in the standard browser gate through
`test-browser.mjs`. It checks the four chapters at 320, 390 and 1280 pixels;
chemical/concept pills; keyboard formula access; source tooltips; slider
keyboard behavior; diagram zoom; all 19 solution reveals/hides; eight self-tests;
lesson and exercise links; cached offline navigation; and unchanged account
progress. All requests are restricted to the local test build with Firebase
stubs. Set `QUIZ2_SCREENSHOTS` to retain screenshots.

Run `npm test`, `npm run build`, and the snapshot refresh/check documented in
`course-content-layout.md` before release. On macOS, set `CHROME_BIN` to the
installed Chrome executable for browser gates.

Local validation limitation: the full `npm run build` regression sequence stops
at the existing inorganic full-course formula-print assertion (three pages
instead of two on the installed macOS Chrome). A clean archive of unchanged
HEAD, built independently, reproduces three pages for the same inorganic sheet
and two for general chemistry. The print assertion is retained unchanged.
