# Exercise ingestion

Apply these requirements whenever adding or updating homework, worksheets,
recitations, or worked exercise solutions in any course. The source-safe importer,
provenance format, Hebrew gate, and release rules in [ingest/README.md](../ingest/README.md)
remain the canonical workflow. This guide adds the required teaching standard.

## Source and question coverage

- Find the exact private source and inspect every rendered page, including the
  bottom of the last page. Check printed title, numbering, subparts, formulas,
  data tables, units, and any answer choices against the text extraction.
- Pin the source hash in the course manifest. Keep original PDFs, extractions,
  and rendered source images outside the public repository.
- Check for an existing exercise entry before adding one. Complete the existing
  entry when appropriate. Preserve existing question IDs and order; append new
  worked items rather than shifting existing links.
- Cover every visible question and subpart. Preserve the actual givens. Do not
  silently replace a species, number, or task with an alternate exercise.
  Label genuine adaptations, optional extensions, and method-only links clearly;
  explain omissions in provenance and the exercise index.
- Map indexed rows to the exact source file, hash, question, and worked item in
  `supportingSources`. Record independently authored teaching in `lessonAdditions`.

## Explanations, illustrations, and links

- Separate the problem and its data from the revealable solution. No answer,
  solution illustration, or hint that discloses the answer belongs in the prompt.
- Explain the method choice, physical or chemical reasoning, equations,
  substitutions, units, and intermediate steps. End with an explicit answer and
  a useful check, such as conservation, sign, limiting behavior, or magnitude.
- State assumptions and the validity of approximations. Check an approximation
  against the actual values. Distinguish activity-based definitions from a
  concentration model where relevant; identify added temperatures or constants.
- Include an original teaching illustration in each worked solution. It should
  explain that question's process, structure, balance, graph, or quantities and
  agree with the solution. Use native figure components and accessible captions;
  disclose schematic or minimum-width marks that are not drawn to scale.
  Never substitute a screenshot of a private worksheet for a teaching diagram.
- Keep input and result tables as real HTML tables with headers and units.
- Link relevant terms to the course glossary through the shared concept renderer.
  Reuse existing definitions; register a precise missing concept when needed.
  Verify pills in revealed solution prose. Keep prompts, headings, equations,
  table cells, and figure labels out of automatic solution concept linking.
- Include direct links from the exercise index to the worked solution and to the
  relevant topic/theory explanations. Use valid stable targets, not generic
  destinations that require the student to search for the method.

## Import and verification

1. Author staged topic JSON and use `scripts/import-course.mjs check`, `diff`,
   and reviewed `accept`; do not bypass the importer by editing live course JSON.
2. Independently verify numerical results and conservation relationships. Add
   focused checks for source givens, question coverage, targets, and figures.
3. Complete automatic terminology checks, a real Hebrew dictionary pass, and an
   independent blind Hebrew read. Resolve technical flags in context; record
   unresolved questions rather than guessing. Complete independent source and
   coverage review with truthful reviewer and page attestations.
4. Open every indexed question in the app, reveal its solution, and verify
   tables, illustrations, formulas, glossary links, and topic links at 320 px,
   390 px, and desktop width. Check overflow and answer separation.
5. Run the ingestion, concept, formula, coverage, and release checks required by
   the canonical workflow. Record completed checks and any remaining release
   limitations accurately; a build alone is not a rendered-content check.

Record the source identification, coverage choices, assumptions, dictionary
version, independent reviews, and validation results in a concise review note.
Keep private source content out of that note. Do not claim publication or release
verification until the exact deployed candidate has passed the release workflow.
