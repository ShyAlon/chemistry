# Hebrew verification gate

Rule (Shy, 2026-12-04): every change to Hebrew text in the app goes through this gate before it is merged. It sits next to the terminology glossary (`docs/hebrew-glossary.json`).

1. Automatic scan. `tests/hebrew-glossary.test.js` scans every string under `src` for the banned variants in the glossary and fails with the file and place. Run with `npm test`. A new Hebrew error found anywhere gets a glossary entry first, then the fix.
2. Dictionary pass. Words that a Hebrew dictionary does not know are listed for review. Real-word swaps (ח/ה, כ/ק, ת/ט, א/ע) are not caught by a dictionary, so this pass only narrows the list.
3. Blind reviewer read. A reviewer reads only the Hebrew of every changed topic, without the diff, the glossary or the author's notes, and marks wrong words, letter swaps, number and gender agreement, and unclear sentences.
4. Doubtful items. Anything the reviewer or the author is not sure about goes on a sheet for Shy: the topic, the exact sentence, the doubt and the proposed wording. Doubtful items are not applied until Shy answers.
5. Re-review. A topic whose text changed is re-reviewed as a whole (`scripts/review-impact.mjs` lists the topics, `scripts/record-review.mjs` records the review).
