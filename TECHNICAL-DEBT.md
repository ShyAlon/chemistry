# Technical debt

## PROGRESS-01: an older tab's reset can miss a newer tab's offline answer

**Disposition:** Documented on December 11, 2026. This specific replay is not by itself a blocker for the quiz release workflow. It is not permission to lose other pending work, relax account isolation, or activate new live question keys.

**Reproduction:** Open a pre-bridge app and a newer app in two tabs of the same browser, signed into the same test account. On the newer tab, submit an answer while its sync is unavailable. On the older tab, complete and confirm a full progress reset. On the newer tab, reconnect and sync. The queued answer can reappear. Already-synced answers in a topic document both versions recognize are deleted by the older reset.

**Why:** The pre-bridge reset deletes existing server records and rewrites its usual cache. It emits no reset identifier, scope or generation. On an empty account, the cache can be byte-identical to a regular refresh, so an observer cannot tell them apart. A missing document is not a reliable signal. Do not silently discard or reclassify pending work on that basis.

**Revisit:** Retain the two-build replay and empty-reset controls. A future fix should fence in-flight and offline work by explicit reset scope/intent, survive close or sign-out, and establish how still-running older clients are handled. Keep the distinct compatibility issue open: records in new topic documents and larger progress sets can make old clients reject refresh/reset entirely. That is not the same as this one pending answer returning.
