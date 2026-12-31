# Chemistry test profiles

`npm run build` makes and checks the production and stub builds with the routine browser profile. The PR build runs that same profile plus the deep packs selected for its exact synthetic merge tree. `node scripts/gate.mjs` selects packs against the local merge base with `origin/main`, or `--base <ref>`; use `--deep` to force every pack. This is in addition to the existing `--fast` source/unit/rules mode, which has no browser checks.

| Pack | Routine release checks | Deep check |
| --- | --- | --- |
| `print` | Offline preview smoke in the PWA browser check, plus pagination and data unit tests in the separate CI `npm test` step | Real Chromium PDFs of both full courses and selected topics; two pages, legibility, no clipping/omission, controls, overflow, and unchanged progress |
| `responsive` | Eight routes at 320, 390, 667, 700, 701, 1100 and 1280 px; other existing layout checks | The same route/notation matrix at all 21 widths, including minor breakpoints and larger desktops |
| `animations` | Shared poster, playback, pause, scrubbing, replay, reduced-motion and phone controls | Frame and parameter sweeps and the Solid State, Nuclear, Nano and molecular-orbital browser cases |
| `study` | One graded practice session with save/reload and calibration, all paper journeys at 390 px and all existing offline paper checks, one Final Prep exam and numeric-answer journey; mock exam and study timer unchanged | All eight practice sessions, paper journeys at three widths, and every Final Prep exam and worked example at the original widths |

- `npm run build` runs the same chain CI runs; CI runs it through `node scripts/build-timed.mjs`, which reads the chain from `package.json` and prints every step's duration plus a slowest-first table at the end. It runs the same commands in the same order with the same exit codes, so a green timed run means what a green `npm run build` means. Use `--list` to print the steps without running them.
- Run all packs locally: `CHEMISTRY_TEST_LANES=all npm run build`. Select specific packs with a comma-separated list, e.g. `CHEMISTRY_TEST_LANES=print,study npm run build`. Running a named browser script directly still defaults to its full checks.
- Run the PDF check without the unrelated browser matrix: `npm run build:test`, then `DIST_DIR=dist-test node scripts/test-browser.mjs --formula-print-only`.
- PR deep checks are additive and block release when selected. Dedicated sources and data select their packs. Shared styles, fonts, renderers, dependencies, routing, unknown paths or unverifiable Git state cause all packs to run. Selection uses both paths of a rename. CI prints the profile; a routine result never claims the deep checks passed.
- On GitHub Actions choose `validate-deep` on `main` to run every pack without making a release artifact or deploying. The weekly run uses the same full selection. Existing `validate-main` still creates a candidate for an explicit restore; the normal `main` merge still promotes the exact tested PR output without rebuilding.

Release coverage, all unit tests in CI, Firestore rules, user progress and data isolation, asset and recovery checks, and production/test-stub separation keep their existing gates. The local gate runs the concept-pills assertions once through `test-browser.mjs`; run that script directly if investigating only concept pills.
