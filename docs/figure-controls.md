# Interactive figure controls

Use the shared `AnimatedFigure` renderer for new lesson figures. Put the SVG or
teaching readout in the artwork region and controls outside that region. The
controls stay in view when the learner pans the enlarged art. The normal view
must fit a 320px phone; do not make a student pan to discover the result.

Every spec declares `mode: 'parameter-only'` or `mode: 'timeline'` and a stable
`id`. Parameter-only figures never display transport. Use timeline mode only
when time changes the drawing or a teaching result, give it a duration and sorted
stages starting at 0, and keep the poster meaningful. For a model that only
moves in some parameter settings, declare `transportWhen` and a student-facing
`transportUnavailable` reason. Keep playback speed separate from physical inputs.

Every parameter needs a stable `id`, accessible `label` and an exact native
`min`/`max`/`step`/`value` grid. Preserve the authored scientific default when
choosing the grid, and use the shared formatter for the visible and accessible
value. An enabled control must change the figure or a teaching readout in the
current frame. Do not count the control value, selection styling, or an ARIA
attribute as the teaching result. If responding would spoil a prediction, say
when the control becomes available with an `unavailable` hint, use
`availableFrom` for the earliest useful time, and `requires` for a dependency on
other parameters. Do not silently jump the learner to the answer frame.

Before opening a PR:

1. Place the figure in the authored course or guide and add its ID and all
   parameter IDs to `scripts/figure-control-witnesses.json`. If the figure needs
   a different parameter/time to respond, make the blocked and enabled cases
   explicit there. Keep the witness independent of the state variable under test.
2. For a new figure with its own UI, register a route/fixture in the browser
   pack. Assert the actual output for every control: e.g. orientation or bar
   width, shown artwork, or the numerical result of a calculation. A control
   that only reports its input is not a meaningful teaching output. Existing
   paper figures and Solid State quiz-2 have separate browser packs.
3. Run `npm run build:test` and `npm run test:figure-controls`; the PR's existing
   `npm run build` runs the check unconditionally. It compares the authored
   placement inventory with rendered figures, probes early/default/reveal cases,
   and uses trusted touch and keyboard for the zoomed and unzoomed regression
   and the playback toolbar. Verify narrow-phone visibility as well as desktop.
4. Keep subject-specific tests for physics, units, bounds and expected labels.
   The shared check establishes that the output responds, not that it is correct
   for every possible combination. Scientifically valid plateaus can keep a
   drawing unchanged between adjacent settings; choose two cases that should
   differ rather than requiring every slider increment to move a shape.
