# Architecture

This document records the code map, decisions, implications and validation for the `code_optimization` branch. It describes the current implementation and distinguishes completed changes from follow-up work.

## System map

SPECTRA is a React/Vite static application with hash-based navigation. Firebase provides authentication, Firestore persistence, App Check and AI access. Authored course content lives in `src/content`; Node scripts validate and process the same content used by the browser. A service worker provides the complete offline edition.

```mermaid
flowchart TD
    Source[src/content: authoritative course JSON] --> Contract[catalogue-contract: validation]
    Contract --> Build[Vite catalogue-summary plugin]
    Build --> Summary[Navigation and progress metadata]
    Build --> SearchIndex[Generated compact search index]
    Contract --> Node[Node validation and ingestion tools]
    Auth[Firebase AuthGate] --> Shell[main.jsx: shared shell and routing]
    Shell --> Summary
    Shell --> Features[Lazy feature pages]
    Shell --> Topic[TopicContent: lazy topic JSON]
    Topic --> Text[Scientific text, bidi, formula tooltips]
    Topic --> Figures[Lazy TopicFigure registry]
    Shell --> Search[SearchBox: lazy search engine]
    Search --> SearchIndex
    Shell --> Progress[Progress store: account cache and pending queue]
    Progress --> Firestore[Firestore gateway and rules]
    Chat[First submitted chat question] --> Search
    Chat --> AI[Lazy AI module after App Check]
    Output[Built HTML, CSS, JS and images] --> Worker[Versioned complete offline cache]
```

| Area | Entry points | Responsibility |
| --- | --- | --- |
| Application shell | `src/main.jsx`, `src/AuthGate.jsx` | Shared navigation, authentication, route selection, course/topic/quiz UI |
| Route metadata | `src/route-matchers.js`, `src/course-exercise-routes.js` | Route recognition without importing feature implementations |
| Content contracts | `src/catalogue-contract.js`, `scripts/content-store.mjs` | Authoritative catalogue validation and Node access |
| Browser loading | `scripts/catalogue-summary.mjs`, `src/catalogue-summary.js`, `src/TopicContent.jsx` | Generated metadata and lazy topic loading |
| Scientific presentation | `src/bidi-display.js`, `src/scientific-text.js`, `src/element-pills.js`, `src/Formula.js` | Hebrew/Latin direction, scientific notation and formula cards |
| Chemistry logic | `src/lewis.js`, `src/ionic-notation.js`, `src/tools/` | Pure chemistry calculations and representations |
| Figures | `src/TopicFigure.jsx`, `src/figures*.jsx` | Topic figure dispatch, captions and existing implementations |
| Search | `src/search-documents.js`, `src/search-index.js`, `src/search-index-codec.js`, `src/search.js` | Document collection, indexing, compact encoding and query ranking |
| Account state | `src/Progress.jsx`, `src/progress-store.js`, `src/progress-firebase.js` | Account isolation, durable pending operations and synchronization |
| Cloud initialization | `src/firebase-init.js`, `src/firebase-ai.js` | Core Firebase/App Check startup and deferred AI initialization |
| Source library | `scripts/library/`, `ingest/` | Source classification, extraction, hashes, coverage and review evidence |
| Delivery | `vite.config.js`, `scripts/pwa-build.mjs`, `src/service-worker.template.js`, `.github/workflows/pages.yml` | Bundling, offline cache generation and verified publication |

## Decisions and implications

### 1. Derive a small navigation catalogue; load lesson bodies on demand

**Decision:** Validate the complete catalogue during the build, then generate a browser summary containing course/topic metadata and question IDs/types. Load full topic JSON through `TopicContent` when a topic is visited. Keep the existing full `#catalogue` adapter for Node tooling and features that still require it.

**Reason:** Startup previously eagerly imported approximately 2.3 MB of authored JSON, even when the learner only opened the course picker.

**Implications:** Course navigation and progress validation remain available immediately. Topic navigation can briefly show a loading state. Progress IDs, question types, answers and authored JSON are unchanged. A contract test compares the complete progress manifest derived from the summary with the one derived from full content. Visited topics remain cached by the module loader.

### 2. Load feature pages and the topic figure registry lazily

**Decision:** Defer planner, study day, practice, mock exams, exercises, reference pages, glossary, papers, batteries, tools and the topic figure dispatcher. Extract lightweight route helpers so identifying a route does not load its implementation. Preserve existing helper exports, URLs, figure resolution order and captions.

**Implications:** The shell can render before these features are downloaded or evaluated. Suspense provides a loading state. `RouteBoundary` keeps navigation available after a page-load failure and offers explicit reload recovery; it never reloads unfinished work automatically. Figure loading is deferred as an aggregate registry, rather than splitting every individual figure into its own request.

The reference gallery still uses the full catalogue to collect its figures when the reference feature is opened. Topic and quiz rendering remain in `main.jsx`; further component extraction is separate follow-up work.

### 3. Generate search data automatically during every build

**Decision:** Vite generates a search index from the current catalogue, papers, glossary, reference definitions and practice content. The same pure builder supports Node tests. The browser receives precomputed weighted term/document frequencies, packed using numeric term IDs. Search engine/index loading begins when search is opened; chat can also load the engine when a question is submitted.

**Maintenance implication:** There is no generated index file to edit, regenerate manually or commit. A normal build includes newly authored content. Course JSON edits invalidate both virtual modules and reload the development page. The plugin runs before Vite's standard resolver, ensuring the browser receives the generated provider rather than the Node provider.

**Behavior implication:** Hebrew normalization, scientific notation, aliases, title prioritization, ranking, shadow completion and snippet text remain shared with the Node implementation. Queries use frequency lookups instead of repeatedly counting words across full token arrays. Tests compare the packed/unpacked browser index with the Node index and use an edited temporary catalogue to prove new content is included automatically.

**Cost implication:** Precomputation adds derived data alongside the authored lesson chunks. The initial page becomes substantially smaller, but the complete offline edition becomes larger. Search data still includes raw text for relevant snippets and derives normalized body text when loaded. This is an explicit startup/CPU versus total-transfer/storage tradeoff; it is not a claim that every download became smaller. See the measurements below.

### 4. Initialize AI only for a submitted chat request

**Decision:** Keep Auth, Firestore and App Check in core initialization. Import `firebase-ai.js` on the first submitted chat request, preserving the required App Check-before-`getAI` ordering. Lesson browsing and ordinary search do not initialize AI.

**Implications:** The first chat request may wait for an additional module download. Existing chat behavior and provider configuration are preserved. The mock browser test measures AI initialization separately from service-worker background asset downloads.

### 5. Retain complete offline precaching

**Decision:** Preserve the existing service worker's complete, versioned cache, explicit update activation, and retained previous edition. Precache the new lazy chunks as part of the complete edition.

**Implications:** Lazy pages remain available offline after installation finishes. Background precaching may download assets that the current page has not executed. Lazy loading primarily improves startup parsing/execution and page-driven requests; it does not reduce the complete installation size. The loading regression disables service-worker interference, while the separate PWA suite verifies full offline availability and update behavior.

Per-course offline downloads remain a possible future product change, rather than an implicit consequence of code splitting.

### 6. Provide standalone fast-development commands

**Decision:** Add `node scripts/dev-local.mjs`, `node scripts/check-quick.mjs` and `node scripts/build-bundle.mjs`. Preserve `npm run dev` for live Firebase and `npm run build` for the complete existing release checks. Include the dedicated loading regression in `scripts/gate.mjs`.

**Implications:** UI work can use the existing mock authentication, Firestore and AI without live OAuth/App Check setup. Mock mode is identified in the terminal. Quick checks improve iteration but do not replace release verification. The local manifest is served and parsed as JSON. Browser tests wait for the requested visible route rather than assuming the header means a lazy page is ready. Animation suites use the shared Chrome launcher with temporary profiles and dynamic debugging ports; synthetic key events let Chrome derive platform-native key codes.

`package.json` and the dependency lockfile remain unchanged because recorded content reviews bind to their exact bytes. No content-review evidence is rewritten to make validation pass.

### 7. Recognize the standardized source-library folders

**Decision:** Recognize Exercises, Recitations, Lessons, Exam Prep and Papers explicitly, including nested groups. Preserve filename-based refinements: a formula sheet remains reference material and an explicitly named exam remains an exam. Add the explicit Nano Materials alias.

**Implications:** Generic filenames inherit a useful category from their folder. Existing detailed filename classifications remain compatible. Materials Lab retains its existing explicit exclusion from catalogue intake; reorganizing its source files does not silently create an application course.

### 8. Preserve the progress protocol and avoid speculative caches

**Decision:** Do not combine the documented cross-version progress-reset migration with this loading refactor. Do not add scientific-text caches without profiling their benefit.

**Implications:** The older-tab/offline-answer replay described in `TECHNICAL-DEBT.md` remains unresolved. Its fix requires explicit reset generations/scopes and a strategy for older clients that do not emit reset intent. Firestore rules, schema, account isolation and pending-operation semantics are preserved.

Scientific parsing may still be a profiling target on long lessons. Bounded caches should be considered only after measurement, because retaining large strings or presentation state has memory and correctness costs.

## Measurements

Measured from production builds of the clean starting revision and this branch, using the same installed dependencies. Sizes below are emitted JavaScript bytes; gzip values are calculated with Python's gzip implementation. These are asset measurements, not timings or a benchmark of user-perceived responsiveness.

| Measurement | Before | After | Implication |
| --- | ---: | ---: | --- |
| Entry JavaScript | 4,478,850 B | 1,623,624 B | Approximately 64% less entry JavaScript |
| Entry JavaScript, gzip | 1,204,373 B | 448,698 B | Approximately 63% less compressed entry JavaScript |
| All JavaScript assets | 4,546,692 B | 7,775,115 B | Approximately 71% more total JS, largely from precomputed search data |
| All JavaScript assets, gzip | 1,205,935 B | 2,271,440 B | Approximately 88% more total compressed JS across the complete edition |

The startup improvement is substantial, but the search packaging increases total installation/download cost. Further index deduplication or selective offline downloads should be evaluated before treating total bandwidth as optimized. The app still emits large-chunk warnings for the core bundle and search data.

## Validation and operational boundaries

- All 821 unit tests pass, including the automatic index-regeneration and compact-index parity checks.
- The dedicated local browser regression passes for the course picker, lazy lesson/figure requests, ionic tooltips, tools, planner, generated search, deferred AI initialization and failed-chunk recovery.
- The PWA browser suite passes for complete precaching, offline lessons/references/printing, explicit updates, retained progress and first-install readiness.
- The local mock-development server returns a valid manifest and routes the search engine to the generated browser provider.
- The review-impact checker reports no invalidated recorded reviews and no failing coverage topic.
- Production and mock builds pass, and both served-bundle checks find all 7,352 audited content strings.
- The main browser matrix passes 189 route/viewport cases plus notation fixtures; reference/tools, planner, practice, mock exams, papers and final-preparation suites pass.
- Progress passes all 31 journeys; the theory reader passes all 88 checks. Animation suites, molecular-orbital/PV checks and all 162 figure-geometry declarations pass.
- All steps in `npm run build` were verified across the combined run and subsequent targeted runs after test-harness fixes. The combined command was not rerun end to end after those test-only fixes. `scripts/gate.mjs` was not run in full; its additional snapshot/rules checks are outside this verification.

No live Firebase configuration, data, rules, deployment or publication is part of this branch's local verification.

## Local commands

```sh
# Local UI with mock authentication/data/AI
node scripts/dev-local.mjs

# Fast checks and production bundling
node scripts/check-quick.mjs
node scripts/build-bundle.mjs

# Full verification
npm test
npm run build
node scripts/gate.mjs
```

For browser checks on macOS, set `CHROME_BIN` to `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` if `google-chrome` is unavailable. The dedicated loading regression runs with `DIST_DIR=dist-test node scripts/test-lazy-loading.mjs` after `npm run build:test`.
