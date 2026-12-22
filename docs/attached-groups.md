# Attached groups in formula cards

Use the shared scientific prose renderer for chemical text. `pillify` preserves
nearby context across bidi runs and recognizes labels such as `קצה`, `קבוצת`,
`קבוצה`, and `functional group`. It checks whole labels; words like `weekend` or
phrases like `point group` do not identify an attachment. The detector is shared
and does not depend on a list of formulas or a particular article.

When structured content already identifies a group, use
`FormulaPill({formula, group: true})` or `FormulaCard({formula, group: true})`.
Renderers that split prose into separate fragments can pass the preceding text
as `pillify(fragment, {prefix})` or `bidiProseFragment(text, {prefix})`.

`lewisForGroup` models one external single bond by adding a hydrogen cap, runs
the normal structure validation, and replaces that cap with R in the drawing.
The card explains R and omits a standalone molar mass. Unsupported connectivity
still produces an unavailable structure. Write a supported small group with the
bonded atom first (for example `NH₃⁺` or `SO₃⁻`). The model handles a single
centre with terminal neighbours; it does not guess chains, attachment sites in
ambiguous compositions, or which oxygen or sulfur carries a hydrogen.
Without group context, the formula continues to describe a standalone species.

## Saved diagrams

Use the normal static SVG app asset pattern for a reviewed diagram used in
published teaching content. `src/attached-group-diagrams/` holds the generated
SVGs, their accessible descriptions, and static imports. Run
`node scripts/generate-attached-group-diagrams.mjs` to generate the registered
assets; `--check` verifies the tracked bytes without updating them. Scope the
asset map with `GroupDiagramAssets.Provider` around the prose or structured
view that uses it. Other supported groups still render inline, and standalone
species never use the attached-group assets. See the [import/generation guide](../ingest/README.md#attached-molecular-groups-and-their-diagrams)
for review and source-privacy rules.
