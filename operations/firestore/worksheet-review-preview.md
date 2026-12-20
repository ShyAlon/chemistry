# Preview the worksheet review screen locally

The review appears inside the regular Spectra homework desk, but only in the isolated synthetic build. The production worksheet entry remains disabled. No real account, Firebase project, or provider is needed. Do not point the preview at a public host.

From this checkout, with the project's Node version and dependencies already installed, run:

```sh
BROWSER_TEST_STUB=1 SPECTRA_PRIVATE_HOMEWORK=1 node node_modules/vite/bin/vite.js build --config scripts/worksheet-test.vite.mjs --outDir .local-test/worksheet-review
node node_modules/vite/bin/vite.js preview --outDir .local-test/worksheet-review --host 127.0.0.1 --strictPort --port 4175
```

Open `http://127.0.0.1:4175/chemistry/#course/general-chemistry-2/homework` in a local browser. Open the upload demo, keep the share-eligible scenario selected, and use the sample file. Then use the simulated Generate button. A private-only draft and an existing exact-match reuse are also available from the scenario selector. The test configuration seeds only a fake learner's local fixture entitlement. The separate private save and withdrawal are simulated; changing tabs or refreshing in the same browser session can restore the synthetic timeline, but nothing is published or saved to a real account.

For automated verification after building the regular site into `dist`, run `node scripts/test-worksheet-preview-ci.mjs`. Add `WORKSHEET_SCREENSHOTS` with a local folder to retain the browser renders. The production bundle check, responsive browser test, timestamp and action history checks, and keyboard interactions run without live Firebase or Copilot. The review interface is not a security control: the synthetic demo shows intent and state; owner/revision authorization is enforced separately by the Rules in the repository.
