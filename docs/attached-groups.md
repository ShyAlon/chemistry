# Attached groups in formula cards

Use the shared scientific prose renderer for chemical text. `pillify` preserves
nearby context across bidi runs and recognizes labels such as `קצה`, `קבוצת`,
`קבוצה`, and `functional group`. Group detection does not depend on a list of
formulas or the article being displayed.

When structured content already identifies a group, use
`FormulaPill({formula, group: true})` or `FormulaCard({formula, group: true})`.
Renderers that split prose into separate fragments can pass the preceding text
as `pillify(fragment, {prefix})`.

`lewisForGroup` models one external single bond by adding a hydrogen cap, runs
the normal structure validation, and replaces that cap with R in the drawing.
The card explains R and omits a standalone molar mass. Unsupported connectivity
still produces an unavailable structure; the generator does not infer complex
organic connectivity or multiple attachment sites from a molecular formula.
Without group context, the formula continues to describe a standalone species.
