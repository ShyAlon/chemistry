# Enable a concept pill from the glossary

In `src/glossary-data.js`, add `pillAuto: true` and a `pillForms` list to the reviewed glossary entry. Use phrases that identify that particular concept, not a scientist's bare name or a symbol. Lookup aliases are separate. A form may include a written Hebrew prefix when it is part of the word in the lesson. Use `pillTopicForms` keyed by `course/topic` only when a shorthand would be ambiguous elsewhere. Automatic pills default to the entry's own course; use `pillShared: true` only after reviewing cross-course meanings. A local entry with the same slug takes precedence. Conflicting forms remain plain.

No topic edit is needed. Pills are rendered with lesson prose, not inserted after the page loads. Tables, formulas, diagram labels, quiz text and unrevealed problem text are out of scope. An existing block with `conceptRefs: []` still opts out. The definition and deep link both come from the same glossary entry.

Before release, review the exact authored spans and their glossary destinations against the previous revision:

```sh
git worktree add --detach /tmp/pills-before <last-reviewed-commit>
node scripts/audit-concept-forms.mjs /tmp/pills-before
```

The read-only report uses the current lesson files for both runs, so it compares matcher and eligibility changes without mixing in lesson edits. It lists affected blocks, start/end offsets, glossary routes and candidate status (eligible, not enabled, opted out or ambiguous). It does not count hover text, formula layout or the final browser DOM. Confirm that the intended spans actually render with the browser gate (`node scripts/test-concept-pills.mjs` after `npm run build:test`).
