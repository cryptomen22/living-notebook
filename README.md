# Living Notebook
Cosmo Hacks 2026 · Middle & High School · Stage 2

[Download the offline app](https://github.com/cryptomen22/living-notebook/raw/refs/heads/main/Living-Notebook.html) · [Desktop video](previews/preview.mp4) · [Phone video (Chromium emulation)](previews/phone.mp4)

Open index.html with its adjacent files in a modern browser. All assets are local.
Alternatively, from the repository root run

    python3 -m http.server 3000 --bind 127.0.0.1

Visit http://127.0.0.1:3000/. No build, API keys or downloads required.
For a portable single-file copy run

    python3 tools/standalone.py ../Living-Notebook.html

## Try the navigation
Choose Next Page on the cover, then Functions & Graphs (08). Next Page opens 09, Previous Page returns to 08. Choose Contents and then Cover. On narrow screens switch between Explore and Calculate. Keyboard users can use Tab, Enter, Space and the arrow keys within the tab list. The page transition respects reduced motion.

All 11 lesson spreads are marked Coming soon. They show the two work areas only. Try a Lesson is reserved for the first working lesson in stage 3. Continue is disabled until there is saved work.

## Developer checks
With Python Playwright and Chromium installed, run `python3 tools/check_navigation.py` from the repository root. The script uses a temporary export and a loopback server. It checks touch emulation, layout, navigation, tab state and keyboard focus. This is not a physical-device or Safari test.

See [the roadmap](docs/PROJECT_PLAN.md) and [credits](docs/CREDITS.md).

## Page turns
The cover swings around the spine. Adjacent spreads turn a single leaf. Longer jumps fan up to six sheets in one overlapping motion (five for 01 → 05). The animation uses inert copies of the pages, without changing lesson state. Changing orientation or enabling reduced motion during a turn immediately reveals the destination.

For a five-sheet check, open Contents, select Cross-Sections (05), then use the Contents bookmark. The intermediate sheets carry static subject drawings and sample formulas. They do not start or save lessons. The navigation test compares both directions at five matching points in portrait, landscape and desktop layouts.
