# Solid State Quiz 2 preparation

The guide lives at `#course/solid-state/quiz-2`. It covers four skills: photon energy and optical thresholds, doping and conductivity, Miller-plane geometry, and cubic diffraction. The course shortcut, lesson links, exercise index and search link to native guide routes. The questions are original practice, not an official key or a prediction of quiz scope.

The guide has 19 exercises with hidden worked solutions and 12 self-tests. The self-tests include comparisons that require a mechanism, such as why stronger doping may not improve conductivity if mobility falls, why two parallel indexed plane families may have different spacings, and why changing the X-ray wavelength moves a peak. The diffraction table uses synthetic, rounded angles with calculated sine-squared values. The diagrams are original teaching schematics. Private source files, their option letters and their data table are not part of the guide.

## Native components and checks

- `SolidStateQuiz2.jsx` uses the existing route, solution, formula, concept, source popover, read-aloud and table conventions. Prompts and temporary drafts are separate from reveals. Guide practice does not alter grading or stored progress.
- The two-column practice data table appears before the prompt. The worked chapter has an independently derived expanded index. The slider computes photon energy and the ideal energy condition, not a measured absorption coefficient.
- The course search includes chapter text and question prompts, not the unrevealed answers. Sources link to references for the science, rather than to private materials.
- `tests/solid-state-quiz2.test.js` checks calculations, reflection conditions, the data and native routes. `scripts/test-solid-state-quiz2.mjs` verifies chapters at 320, 390 and 1280 px, key interactions, reveals and mobile layout on the local stubbed build. Network-disabled navigation in that script tests the already-loaded guide; the standard PWA gate separately tests worker behavior.
- Run `npm test`, `npm run build` and the snapshot refresh/check documented in `course-content-layout.md` before release.
