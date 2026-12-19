# Dense RTL equations: reviewed E9 rendering and advisory audit

The theory renderer applies one exact recipe to General Chemistry II E9-t30. The activity examples have their own rows, the full equation is left-to-right in a dedicated row with its lead and colon, and each sign case has its own row. The recipe reconstructs and checks the entire original paragraph, including spaces and punctuation. A source edit, different topic or already structured block uses the normal renderer. No lesson data, exercises or grading are rewritten.

```sh
node scripts/audit-dense-rtl.mjs
node scripts/audit-dense-rtl.mjs --topic general-chemistry-2/E9 --json
node --test tests/dense-rtl-layout.test.js
```

The audit reads eligible theory blocks across the catalogue, including new topics. It never writes files or drives rendering. It uses the existing bidi tokenizer to find candidates and checks that each UTF-16 offset maps back to the authored text. Only a complete, separately introduced equality using recognized notation gets a placement proposal. Short value and unit assignments stay inline. Comparisons, chains, embedded math and uncertain boundaries are flagged for review. Counts are candidates, not confirmed defects, and may include topics with existing reviewed formatting. Review the exact source and rendered page together before applying another recipe.

An optional local baseline reports new or changed candidates:

```sh
node scripts/audit-dense-rtl.mjs --check approved-dense-layout-baseline.json
```

Baseline schema: `{ "version": 1, "reviewed": [{ "key": "course/topic/block", "sha256": "…64 lowercase hex…", "disposition": "keep-inline" }] }`. Other dispositions are `structured` and `defer`. A new or changed candidate exits 1 and lists its key. This is not a CI requirement. Do not bulk-mark unknown candidates as reviewed.
