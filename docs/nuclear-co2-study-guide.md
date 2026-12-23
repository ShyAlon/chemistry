# CO₂-to-CO paper guide: first-year expansion

Route: `#course/nuclear/papers/co2-to-co`.

The guide now has 15 reading units, 36 locally authored glossary definitions, seven worked examples, eight oral checkpoints, and four new original teaching illustrations alongside the existing cell, mechanism, and wetting diagrams. Core terms have multi-sentence explanations, examples, and distinctions from nearby concepts. English abbreviations such as FE, AEM, GDE, and GC open the same native concept cards. The site search includes these definitions and aliases.

## Source and provenance

Reference: R. P. Morco, L. A. Diaz and M. M. Ramirez-Corredores, “Radiation-assisted electrochemical reduction of CO₂ to CO,” *Sustainable Energy & Fuels* **9** (2025), 424–431, DOI [10.1039/D4SE00484A](https://doi.org/10.1039/D4SE00484A).

The local final published PDF supplied in the Nuclear Energy exercises folder was read in full. Published pages 425–429 were also rendered and inspected to check the experimental arrangement, equations, all six figures, panel letters, axes, and complete captions. The cover/promotional abstract is not treated as proof of a resolved mechanism. No separate supplement was supplied or listed in the accessible publisher record. The publisher bibliographic page was opened and checked; its full-text body did not load in the web reader. Figure anchors link to the corresponding figures in that publisher article, with the final PDF supplying the figure-reading evidence.

`figureReferences` and `sourceFigures` use the shared `PaperSourceFigures` renderer. Each reading/evidence reference says which panel or axis to inspect, its units, what it supports, and what remains unresolved. The six figures are linked, not bundled: the publisher record requires reproduction permission, and no reuse grant was provided. Private PDFs, rendered source pages, and screenshots of source figures remain outside the repository.

## Teaching choices

- Begin with oxidation numbers, electron counting, and atom/charge-balanced half-reactions. Explain equivalent acidic/basic notation without claiming a uniform cell pH.
- Distinguish the electronic external circuit from ionic transport through the electrolyte and anion-exchange membrane.
- Explain catalyst sites, gas diffusion, wetting, competing hydrogen evolution, and carbonate acid–base chemistry. Carbonate crossover does not uniquely establish the proposed oxalate route.
- Separate gamma photons, secondary electrons, excitation, ionization, radicals, and radical anions. Distinguish the isotope Co-60 from carbon monoxide CO.
- Compare reaction barriers, free-energy differences, electrode overpotential, full-cell voltage, and ohmic loss. No barrier reduction is numerically inferred from the schematic or the measured current.
- Define conversion, Faradaic efficiency, partial current, production rate, current density, and energy efficiency with their separate denominators and units.

The new SVG energy sketch is qualitative, has no measured energy scale, and retains the same endpoint energies when the catalyst path is toggled. The other teaching diagrams use labelled HTML cards so the explanations remain readable on narrow phones. The charge calculator uses `F = 96485 C/mol` and an explicitly hypothetical 600-second constant-current interval. It does not infer conversion or energy efficiency. Other charge is not automatically assigned to hydrogen.

The original experimental stages, the ambiguity in the reported collapse timing, and the membrane-storage confound remain explicit. Dose/time arithmetic is not a lifetime prediction or an irradiation protocol.

## Verification

`tests/nuclear-co2-learning.test.js` independently checks electron/atom/charge balances, units, Faraday-law calculations, boundary inputs, competing-current examples, glossary aliases, six source figures, and course link targets. The existing paper, glossary, Hebrew, search, and full unit suites cover integration.

`scripts/test-papers.mjs` covers the reading/evidence/oral tabs at 320, 390, and 1280 pixels; all worked examples and oral checkpoints; source links; native glossary cards; calculator keyboard endpoints; SVG label bounds; catalyst toggle; unchanged progress; search; and a real service-worker-controlled offline reload. Its existing checks also protect the other paper guides. Screenshots are optional and remain outside the repository.
