# Mac worksheet runner: synthetic dry run

From the repository root with the project's Node version:

```sh
node scripts/worksheet-mac-dry-run.mjs
node scripts/worksheet-mac-dry-run.mjs --scenario wrong-payer
node scripts/worksheet-mac-dry-run.mjs --scenario ambiguous
node scripts/worksheet-mac-dry-run.mjs --help
node --test tests/worksheet-mac.test.js
```

This is a local simulator. It accepts no account, credential, input file, project, prompt, endpoint or live-mode argument. It does not start the Copilot CLI or connect to GitHub, Firebase or any other account. The package is an original synthetic example. The report contains phase/event times from a synthetic clock, a reason code, and the fake call count, not the account, payer, prompt, or draft. The dry run exits successfully when it can simulate a known failure; inspect its `phase` and `reason` for the simulated outcome.

The simulated job commits the processing marker before calling its fake provider outside the claim. A second invocation on that same in-memory job cannot repeat the call. Interrupted or ambiguous processing is not automatically retried. The simulator uses the same basic status vocabulary as the worksheet Rules; it is not Firestore transport, a durable journal, an exactly-once claim across device restarts, or a real Mac login. Ready means local draft validation only, not reviewed, saved, or shared.

## End-to-end fixture

After installing the project dependencies and verifying the pinned emulator with `npm run setup:rules`, run:

```sh
node scripts/build-progress-rules.mjs --check && node scripts/test-progress-rules.mjs --worksheet-loopback
```

This needs Node 24, Java and headless Chromium (`CHROME_BIN` may point to a locally installed binary, including Chrome on macOS). The dependency setup can download the emulator; the acceptance run uses a loopback demo project and requires no account or live resource. The browser renders a test page that reuses the preview's synthetic file checker. It is not the shipped Worksheet page. Browse the fixture only through the test; it starts a temporary local server, browser profile and demo Firestore.

Two fake worker processes race for one Rules-enforced claim. A fresh worker process sees an earlier processing marker after an interrupted attempt and does not retry. The test loads the immutable fixture draft through the emulator as its owner, including the exact eligible projection, and commits an owner review bound to that revision. The browser remains a test-only page. The Rules bind a revision, not whether a person understood it or whether free text is safe to share. Neither the test nor the Rules establish any live payer or credit control. The test covers an exact reuse hit and denial after withdrawal, not removal of copies already received. No PDFs, file names, external calls or real user data enter the test database.

## Before any real Copilot run

- Verify the selected, stable GitHub account and actual billing payer independently. A GitHub login, a CLI status display, and the separate GitHub repository credential do not establish which plan or organization pays. Tie consent to the job, payer, model, allowance, expiry, and no paid overage. The pilot requires separate authorization before any credits are used.
- Verify fresh authoritative **included AI-credit** entitlement and enforcement for the exact runtime, model, payer and job. Unknown is not zero. An account quota keyed in requests or a remaining percentage is not a usable credit amount. A positive balance is not a reservation. Refuse stale or ambiguous readings, soft caps, and unverified overage controls. The synthetic credit amounts and 30-second freshness rule exercise the boundary; they are not statements about GitHub's live capability or data latency.
- The [Copilot SDK usage and billing guide](https://docs.github.com/en/copilot/how-tos/copilot-sdk/features/usage-and-billing) separates account quota, provider observations and per-call/session metrics. The [CLI reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) calls the session response limit soft. The [individual billing guide](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing) explains included credits, variable cost and extra spending. Nothing here proves that the planned job can be hard-capped on the user's payer setup.
- Bind a real attempt to a durable Firestore claim and pre-call marker. Reread the current grant and job before sending, make the model call outside retryable writes, preserve ambiguous outcomes across restarts, and reconcile rather than resubmit. Verify CLI/provider tool, config and credential isolation. Keep this simulator separate from the existing manual homework workflow and any future live adapter.
- Keep raw worksheets and private records out of the repository and shared bank. Review must display the exact sanitized projection that would be shared, with non-identifying revision IDs. Preserve current eligibility and withdrawal on future server reads. No publication is part of this dry run.
