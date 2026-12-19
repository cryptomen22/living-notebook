# Living Notebook
Cosmo Hacks 2026 · Middle & High School · Stage 3

[Offline app](Living-Notebook.html) · [Stage 2 desktop video](previews/preview.mp4) · [Stage 2 phone video (Chromium emulation)](previews/phone.mp4)

Open index.html with its adjacent files in a modern browser. All assets are local.
Alternatively, from the repository root run

    python3 -m http.server 3000 --bind 127.0.0.1

Visit http://127.0.0.1:3000/. No build, API keys or downloads required.
For a portable single-file copy run

    python3 tools/standalone.py ../Living-Notebook.html

## Cube calculator
Choose **Try a Lesson** to start with a 2 cm cube, or select **Next Page → 03 · 3D Geometry**. Enter a positive decimal edge length in centimetres (dot or comma, up to 48 digits) or slide to resize the cube. The surface area and volume update immediately. Reset restores the default orientation and edge.

Drag the cube with a mouse or finger, or focus it and use the arrow keys. On small screens the slider follows you between Explore and Calculate. Both tabs share the edge and orientation. The eight 3D vertices are projected into SVG without WebGL. The view adjusts its scale to keep the whole shape visible. A static diagram and calculator remain available if rotation is unavailable.

## Try the navigation
Choose Next Page on the cover, then Functions & Graphs (08). Next Page opens 09, Previous Page returns to 08. Choose Contents and then Cover. On narrow screens switch between Explore and Calculate. Keyboard users can use Tab, Enter, Space and the arrow keys within the tab list. The page transition respects reduced motion.

The ten other calculators are marked Coming soon. Continue is disabled until there is saved work.

## Developer checks
With Python Playwright and Chromium installed, run `python3 tools/check_cube.py` and `python3 tools/check_navigation.py` from the repository root. The script uses a temporary export and a loopback server. It checks touch emulation, layout, navigation, tab state and keyboard focus. This is not a physical-device or Safari test.

See [the roadmap](docs/PROJECT_PLAN.md) and [credits](docs/CREDITS.md).

## Page turns
The cover swings around the spine. Adjacent spreads turn a single leaf. Longer jumps fan up to six sheets in one overlapping motion (five for 01 → 05). The animation uses inert copies of the pages, without changing lesson state. Changing orientation or enabling reduced motion during a turn immediately reveals the destination.

For a five-sheet check, open Contents, select Cross-Sections (05), then use the Contents bookmark. The intermediate sheets carry static subject drawings and sample formulas. They do not start or save lessons. The navigation test compares both directions at five matching points in portrait, landscape and desktop layouts.
