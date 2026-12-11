# Preview question permissions for a quiz release

1. Prepare the approved quiz content as usual. Run `npm run rules:generate` in the candidate checkout; do not edit the generated allowlist by hand.
2. Use a separately verified read-only Rule source as the baseline. Supply its independently verified SHA-256 and a new output path to the report-only command:

   ```sh
   node scripts/plan-progress-rules.mjs BASELINE_RULES CANDIDATE_RULES VERIFIED_BASELINE_SHA NEW_REPORT.json
   ```

3. Review the complete generated diff and exact question IDs/types. When there are additions, the tool reports `HOLD` and `mayActivate: false`; it never deploys. It rejects a mismatched baseline hash, unrelated rule edits, removed permissions, or changed question types. It does not establish live provenance, compile Rules, or replace historical-client testing. Only use it on known generator output.

**Compatibility:** New answer IDs within an already-known topic document can preserve historical app load, merged writes and whole-document reset, as observed locally for one synthetic P7 question. Verify the affected document ID is known across supported historical apps and remains within their read/reset caps. This does not cover new topic documents, including N18–N20. See [technical debt](../../TECHNICAL-DEBT.md) for the separate same-browser offline replay.

**Scope:** No new reads or billing from this local tool. A future production permission update still requires separate approval and post-change verification; no billing or deploy step is built in.
