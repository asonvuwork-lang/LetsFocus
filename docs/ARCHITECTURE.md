# Source layout

LetsFocus is a static HTML, CSS and JavaScript application. There is no build
step, package installation or additional runtime dependency. The public entry
points stay at [`index.html`](../index.html) and
[`latte-studio.html`](../latte-studio.html), so their URLs and browser-local
saved data are unaffected by the source-folder organization.

## Where code lives

| Folder | Responsibility |
| --- | --- |
| [`src/core/`](../src/core/) | App bootstrap, local backup/import, completion journal and single-writer tab guard |
| [`src/focus/`](../src/focus/) | Focus/Pomodoro timer, pop-out, sounds, session menu, completion UI and timer layout |
| [`src/cafe/`](../src/cafe/) | Live drink rendering, recipes, rarity effects, equipment, workshop, shop, orders, landscapes and Latte Studio |
| [`src/goals/`](../src/goals/) | Goal board, categories, templates and deadline styling |
| [`src/progress/`](../src/progress/) | XP, stats, achievements, order streaks, café journal, shelf and collection |
| [`src/ui/`](../src/ui/) | Global styling, appearance, accessibility, main controls, responsive layout and guided tour |
| [`src/integrations/`](../src/integrations/) | Deferred account/auth, online rooms and Supabase integration code (guest mode does not load those scripts) |
| [`assets/`](../assets/) | Static local scenery images and textures |
| [`tests/`](../tests/) | Node-based regression checks and local visual review tooling |
| [`supabase/`](../supabase/) and [`vendor/`](../vendor/) | Existing SQL migrations and vendored backend SDK; not required for the guest entry |
| [`docs/`](.) | Setup, architecture, security and historical drink/release reviews |

## Browser load order

The HTML entry pages continue to load classic scripts in their existing order.
`index.html` applies appearance and café-window preferences early, before the
component styles. The scripts at the end load the feature modules, then the
tab guard and completion journal, then `script-main.js` to start the app.
Keep this order when moving or adding global modules; the app does not need
ES-module conversion.

Stylesheets load in the existing cascade order, including appearance,
responsive fixes and the tour. The timer generates its own pop-out HTML and
inherits the main document's base URL. Its script and stylesheet references,
like the main entry and Latte Studio, are relative to the HTML document.
Within CSS, asset URLs are relative to the CSS file. Use relative paths
rather than `/src/...` so GitHub Pages subdirectory deployments work.

The historical review and setup documents describe earlier development
milestones; this file is the current source map.

## Run and test

From the repository root, serve the unchanged static entry pages:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` or `http://localhost:8000/latte-studio.html`.
Run every regression suite using Node.js 18 or later:

```sh
for test in tests/*.cjs; do
  node "$test" || exit 1
done
```

`tests/source-paths.cjs` checks local references (including the generated
pop-out, image fallbacks and review gallery) under both root and GitHub Pages
subdirectory URLs. The generated visual-review HTML pages are local outputs,
not source files to commit.
