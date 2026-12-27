# Matcha and Latte motion pilot

This candidate gates the new motion engine to **Matcha and Latte only** in the normal focus/brew viewport. The other 33 built-in drinks retain the existing renderer and ~24 Hz visual paint cadence. The standalone Latte Studio previews the same new live renderer. The pop-out, compact collection/shop cards and completion artwork intentionally retain their existing passive/static renderers, which still respect recipe, tier and progress; they don't load GSAP or run a second motion loop.

## Implementation

- `src/cafe/script-gsap-craft.js` creates one namespaced SVG per selected drink/tier. Cup, material, utensils, surfaces and streams remain mounted through every stage and are updated by direct attributes, never by per-frame XML parse or replacement.
- Each recipe tier has one paused GSAP pose timeline per stage. The timelines are primed and scrubbed by the existing active visual clock. GSAP's global ticker sleeps throughout playback; the existing focus renderer owns the only ongoing RAF. The pinned 3.13.0 `Timeline.render()` implementation is used because public seek methods wake the global ticker. The fallback remains available if the exact local GSAP build fails to load.
- The timer passes the current brew interval length as visual context only. Short intervals compress the same choreography; long intervals have natural-time approaches, purposeful connected working holds, and natural-time releases. Example: the bowl receives warm water, keeps a grounded kettle and a gently rippling surface during the warm hold, and drains near the stage boundary. No full deposit action loops. Fluid tips follow the same actual transformed source as tool poses.
- The renderer cannot add study time, unlock equipment, alter rewards, write storage or initiate network traffic. The normal inventory and focus timer retain those responsibilities.
- Pausing, hidden tabs, Pomodoro breaks, reduced motion, reset, drink/tier selection and completion reuse existing lifecycle controls. Timeline objects are disposed when the drink is changed.

## Dependency

The only added runtime vendor is the original 72,435-byte core distribution, GSAP 3.13.0 from official npm. See [license notice and integrity](../vendor/GSAP-3.13.0.NOTICE.md). There is no runtime CDN, GSAP plugin, separate ticker, new animation dependency or build step.

## Validation

`node tests/gsap-craft-pilot.cjs` exercises the exact vendored GSAP build and production `DrinkModule` entry point: both drinks, six eligible variants, 15s/45s/25-minute timelines, one mounted scene, zero independent GSAP scheduler callbacks, actual stream-to-spout geometry, long warm hold, correct gear fallback, immediate timer start, pause/hidden/reduced motion, break and completion. Its pose timing checks use a deterministic DOM fixture; actual browser frame cadence and visual judgement remain a separate release gate.

## Equipment polish

Both pilot drinks use locally drawn, persistent SVG equipment with coherent warm-lit materials: rounded stainless housings and joined grouphead, hollow handles and curved gooseneck, a rolled milk-pitcher spout, supported ceramic dripper, bamboo whisk and scoop, wire whisk, powered-frother coil, collector glass and glazed serving vessel. The premium appliance remains fixed on the counter while its pressure needle, lock handle, pump indicator, steam valve and hinged wand actuate only when their actual recipe operation calls for them. The wand tip aligns with the milk surface; whisk tines stay attached and flex/immerse while working; milk level lowers as it pours; the dripper ground bed and collector crema respond to the real transfer. House tiers never mount the premium machinery. None of these additions use extra animation clocks, filters, assets or dependencies.

`node tests/gsap-equipment.cjs` audits the exact actuator/contact paths across the six recipe tiers in addition to the existing persistent-renderer timing suite. It verifies the anchored chassis, locked portafilter before active flow, pressure needle, physically immersed wand and steam, spinning coil, flexible hand whisk, decreasing pitcher contents, crema and catch basin.
