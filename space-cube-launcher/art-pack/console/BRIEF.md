# Space Cube Launcher: art pass brief

## The objective
Redesign the **bottom console**: the chrome "spaceship" structure at the bottom of the home screen. It holds the two glass eggs (favourite apps), the cyan search display and the deck the drive buttons hide behind.

**Only the console changes.** The clock, the windows (calendar, messages), the keyboard, Settings, the 3D space scene and the app cubes stay as they are. Their screenshots are in this pack only so the new console fits with them.

## What the app is
An Android home screen. The whole screen is one web page in an Android WebView, about 390 x 800 CSS px on the owner's phone. Behind everything is a live 3D space scene (three.js, WebGL): stars, planets, passing ships. The apps are spinning cubes floating in space. The look is 90s console sci-fi: polished chrome, backlit cyan LCD glass, mint-green glowing labels, low-poly 3D.

The console sits over the 3D scene every frame, so whatever it covers, it covers all the time.

## What is in this pack
| Path | What it is |
|---|---|
| `screens/01-home-full.png` | The home screen as it is now (390 x 800, shown at 3x) |
| `screens/02-console-closeup.png` | The bottom 260 px: the console itself |
| `screens/03a-arrival-start.png`, `03d-arrival-1500ms.png` | The unlock fly-in: before (console hidden below the screen) and after |
| `screens/04-egg-pressed-closeup.png` | An egg while pressed |
| `screens/05-eggs-drop-target-closeup.png` | Both eggs while an app is dragged (they pulse, ready to take it) |
| `screens/06-search-keyboard-up.png`, `07-search-typing-results.png` | Search: the app's own keyboard slides up and the console rides on top of it; the match count shows under the search display |
| `screens/08-drive-buttons-pulled-out.png` | The throttle (left) and FIRE (right), pulled up out of the deck |
| `screens/09-egg-long-press-picker.png` | Long-press an egg: the sheet to choose its app |
| `screens/10-at-jupiter.png`, `11-at-orion-nebula.png` | The console over other scenes (a planet, a bright nebula) |
| `screens/12` to `15` | The rest of the interface, for style consistency only: the clock and message badge, the calendar window, the messages window, Settings |
| `screens/16-home-360x740.png`, `16-home-412x915.png` | Other phone sizes |
| `code/console-markup.html` | The console's current HTML, with inline SVG (the arms, sockets, egg lips) |
| `code/console.css` | The console's current CSS (deck, sockets, eggs, search, plus the keyboard and arrival rules that move it) |
| `code/drive-buttons.css` | The throttle and FIRE button CSS, including how they tuck behind the deck |
| `code/clock-style-reference.css` | The clock's chrome bezel and LCD, the style the console should keep matching |
| `live/index.html` | The whole working page. Serve the `live` folder over http (for example `python3 -m http.server` inside it) and open it in Chrome at 390 x 800. It runs without the phone, with sample apps. |

## The console now: its parts and sizes (CSS px, from the code)
- **Console box**: full width, fixed to the bottom, 150 px tall plus the phone's bottom system inset. Android reports that inset at run time and it differs between phones; in the browser it is 0.
- **Deck**: the curved chrome hull, 120% of the screen wide (it overflows both edges), 170 px tall, sitting 60 px below the screen's bottom edge. Its top is an ellipse 70 px high. A thin cyan rim light runs along its top edge.
- **Two sockets** (left and right; the right one is the left one mirrored): 104 x 150 px each, tilted -10 deg. Each is a chrome arm rising out of the deck, wrapped around a dark hollow, with a shoulder sweeping into the deck and a front lip overlapping the egg.
- **Two eggs** (one per socket): 62 x 76 px glass eggs. Inside each, a 24 px cube with the favourite app's icon on its six faces spins (7 s; the right one 9 s, reversed) and bobs up and down (3.2 s). The app's name sits under the egg in mint Orbitron, 8.5 px.
- **Search display**: between the sockets (100 px in from each side), 50 px above the bottom: a 4 px chrome rim around a 36 px cyan LCD with a magnifier icon and the typed text in navy Orbitron. A small "x" clears it. The status line ("6 MATCHES") sits 22 px above the bottom.
- **Drive buttons** (hidden by default): the throttle is a 62 x 210 px vertical slider on the left, FIRE a 62 px round button on the right, both 10 px above the console's top. Tucked, they slide down behind the deck and fade out.

## What it does (every state the design must cover)
- **Arrival** (on unlock and app start): the console starts 175 px below the screen and slides up into place: 0.75 s, after a 0.55 s delay, with a slight overshoot.
- **Tap an egg**: its app opens, and the app's cube flies out of the egg into the screen.
- **Long-press an egg**: the sheet to choose its app opens (screen 09).
- **Drag an app cube onto an egg**: while dragging, both eggs pulse (`.target`); over one, it brightens (`.over`); on drop, the old cube shrinks away and the new one pops in.
- **Pressed egg**: brighter, with a stronger glow (`.press`).
- **Search**: a tap on the display opens the app's own keyboard, which slides up; the whole console rides up on top of it. The match count shows under the display.
- **Drive buttons**: pull up on the deck and the throttle and FIRE slide out of it; pull down and they slide back. They also slide back by themselves after 10 s unused.

## What must stay (the code depends on it)
The page's script finds these by name. A new design can change how everything looks, but keeps these elements, names and nesting:
- `#console`. The script moves it with `style.transform` (it rides up on the keyboard), so the design must not put its own `transform` on `#console`.
- `.deck`: the drag area for the drive buttons (pull up / pull down). It must stay a visible, touchable surface across the middle of the console.
- `.socket.l` and `.socket.r`.
- `.egg[data-egg="0"]` and `.egg[data-egg="1"]`, each holding `.swap > .float > .cube` with exactly six `<i>` faces (the script paints the app icon on the faces), and its classes `.press`, `.target` and `.over`.
- `#eggName0`, `#eggName1`: the app names.
- `#searchWrap`, `.lcd`, `#searchInput`, `#searchClear` (shown by `.show`), `#searchStatus` (shown by `.show`).
- `#drivePedal` (with `#thrFill`, `#thrKnob`, `#thrRead`), `#driveFire`, `#gyroNote`.
- The classes the script puts on `body`: `arriving` (console tucked below the screen), `driveIn` (drive buttons tucked), `driveHide` (drive buttons hidden while the keyboard, a search or an app group is open).
- Only the eggs, the search display, the deck and the drive buttons take touches. The rest of the console lets touches through to the space scene.

## The style to keep
- **Chrome**: vertical gradients from near-white to deep blue-grey: `#eef3fa`, `#9aa4b5`, `#4b5568`, `#1c2333`, `#0b0f1a`. White highlight lines along the edges.
- **Side metal** (the arms): `#2a3344`, `#c9d3e0`, `#f3f7fc`, `#8e99ab`, `#3b4558`.
- **Cyan glass / LCD**: `#b9fbff`, `#5fe3f2`, `#2cc6df`; the rim light and glows are `rgba(95,227,242, ...)`.
- **LCD text**: navy `#13337a`.
- **Labels**: mint `#a6ffd9` with a green glow.
- **Dark hollows**: `#05080f`, `#0d1524`, `#3a4458`.
- **Fonts**: Orbitron 600 and 700 (bundled with the app in `live/fonts/`), and the system font. No other fonts are available.
- Everything is drawn in CSS and inline SVG: no image files. A new design may add images, but each one is another file the app must ship and the page must load.

## Constraints
- It must work on phones from about 360 to 412 px wide (screens 16), and leave the space scene visible above it.
- It runs on a phone, over a 3D scene drawn every frame. Keep it as light as it is now: gradients, SVG shapes and a few shadows. Large blurs (`backdrop-filter`) or constantly animated big areas are risks. They are not measured here, so if a design needs one, flag it.
- Feel, motion and speed on the phone can't be judged from screenshots. Anything animated has to be tried on the phone.

## What to deliver
1. **First, mockups** (images, or one standalone HTML page of the console at 390 x 800 over a dark starfield): two or three directions, for the owner to pick from.
2. **Then, for the chosen one**: a drop-in replacement of `code/console-markup.html` and `code/console.css` (plus `code/drive-buttons.css` if the buttons change), keeping everything in "What must stay". Include every state: normal, pressed, drop target, over, the arrival position, the keyboard-up position, and the drive buttons out and tucked.
