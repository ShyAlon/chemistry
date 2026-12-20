# Pills: creation and rendering

The app has three kinds of inline pills: isotope pills, chemical-formula and
element-symbol pills, and glossary-concept pills. They share the `ElementPill`
interaction and card UI, but their detection and authoring paths differ.

## Chemical notation pills

Isotopes and chemical notation are detected at render time; the stored course
text is not rewritten. `ScientificText` and the `bidiElement` display helper
first prepare text for bidirectional rendering, then `pillify` scans eligible
text nodes (`src/ScientificContent.js`, `src/bidi-display.js`,
`src/element-pills.js`).

- Isotope notation such as `²³⁸U` and `U-235` becomes an isotope pill only when
  the symbol exists and the mass number passes the element-specific bounds.
  Bare element symbols and names are not detected as isotopes.
- Formula detection recognizes valid element formulas, including subscripts,
  hydrates, and charged ions. It is intentionally conservative: it rejects
  common abbreviations, variables, units, and quantity notation rather than
  pillifying every capitalized string. `formulaPieces` also detects certain
  lists of element symbols and creates one pill per symbol.
- A formula pill's card shows its calculated molar mass, constituent element
  masses, and a Lewis or ionic-notation panel when the chemistry model supports
  one. Isotope cards show element and isotope data from `reference-data.js`.

Pillification is skipped in display-math runs and in elements where interactive
controls or literal/code content should remain untouched (including links,
buttons, form controls, `code`, and `pre`). Bidi runs are scanned without
changing their source text; pills are split out so nearby Hebrew and Latin text
keep their intended reading order.

## Glossary-concept pills

Glossary pills are matched automatically at render time; content does not need
per-block `conceptRefs`. `concept-terms.js` builds and caches a course-specific
index from each entry's Hebrew label (`he`), English label (`en`), aliases, and
any additional reviewed `pillForms`. Topic-specific `pillTopicForms` are
available only in their configured course/topic. Entries from another course
are included only when marked `pillShared`, unless the current course has its
own entry with the same slug.

The renderer scans eligible lesson prose and revealed solution prose through
`ConceptText`. Matching is case-insensitive, prefers the longest form, respects
Unicode word boundaries, and ignores markup and formula-like contexts. If a
form maps to multiple entries, it remains plain text. Each unambiguous match
becomes a pill, except for single letters such as q, Q and K. Single letters
remain plain because their meaning depends on context. An entry can exclude an
ambiguous spelling from pills while keeping it in glossary lookup: Hebrew מול
can mean either mole or versus, so only its unambiguous English form is pillified.
Repeated written terms
may each become pills. The card shows the
glossary definition, an optional equation, and a link to the owning course's
glossary.

Only theory prose (normal paragraphs, list items, and callouts) and revealed
worked-solution prose are eligible. Prompts, headings, equations, tables,
figures, definitions, quizzes, and other structured blocks remain unchanged.
An explicit `conceptRefs: []` on a block remains a way to opt that block out.

## Shared hover card and interaction

`ElementPill` in `src/element-pills.js` renders all three pill types and their
card. On desktop, hovering with a mouse opens the card after 450 ms; leaving
the pill/card closes it after a short delay, allowing the pointer to move onto
the card. The card is rendered in a portal attached to `document.body`, and its
position is recalculated on resize, scrolling, and card-size changes.

Click/tap toggles the card. Pills are keyboard-focusable: Enter or Space opens
the card, Escape closes it, and the close button returns focus to the pill.
Clicking outside dismisses it. On narrow screens the card is docked to the
bottom of the viewport instead of floating beside the pill. If a pill would be
nested inside an interactive ancestor such as a link or button, it is rendered
inert to avoid nested controls.

The shared interaction styles are in `src/element-pills.css`; concept-specific
styles are in `src/concept-pills.css`. Focus, hover, and expanded states are
exposed through button/dialog roles and ARIA attributes.

## Useful implementation and test files

- Detection and concept metadata: `src/element-pills.js`,
  `src/concept-terms.js`, `scripts/concept-staging.mjs`,
  `scripts/import-course.mjs`
- Rendering and interaction: `src/bidi-display.js`, `src/ScientificContent.js`,
  `src/ConceptText.jsx`
- Tests: `tests/element-pills.test.js`, `tests/formula-pills.test.js`,
  `tests/concept-pills.test.js`, `scripts/test-concept-pills.mjs`

## Paper glossaries

Every paper begins its reading view with a glossary, before the summary. The
full list opens on demand. `paper-glossary.js` combines its authored `terms`,
paper-specific definitions, and course glossary entries that occur in its
reading, evidence, or discussion text. Paper definitions take precedence over
shared labels and aliases.
`PaperProse` uses the shared longest-form concept matcher and `ElementPill`
interaction for reading text, evidence, examples, and oral discussion answers.
Plain text continues through the scientific renderer for chemical formula
cards. Perovskite emphasis and scientific tokens retain their bidi formatting.
Paper definitions are local to the paper and do not alter course glossaries.
