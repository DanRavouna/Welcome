# Space Cube: where things are in the code

Find a section by searching for its title (the words in capitals); line numbers move.

## Files
| File | What it is |
|---|---|
| `src/page.html` | The page's markup. Five markers are filled by the build: `{{styles.css}}`, `{{catalog.json}}`, `{{catalogue.js}}`, `{{game.js}}` (the joined `src/game/` files), `{{map.js}}`. Order on the page: styles, data, catalogue, three.js, game, map. |
| `src/styles.css` | Every style of the page (formatted: one declaration per line), in sections (the Saturn clock and console included: the hull picture is `app/src/main/assets/shell.jpg`, the cyan screens' font `fonts/sega-saturn-bios/`). The colours the cyan screens share and the console's height are the `:root` variables at the top. |
| `src/catalogue.js` (200 lines) | `window.CAT`. No three.js. Sections: star categories and colours, reading the data, THE TIME MODEL, distances, THE STATE, THE RULES, THE PICTURES. |
| `src/game/NNN-*.js` (39 files, about 9,600 lines, formatted) | The home screen: one file per section, joined by the build in number order inside one function, so they share one scope. A file may use what an earlier file declared: a `const` used while the page starts must sit in an earlier file than the code that runs it (see the watch item on `buildBody`). Files below. |
| `src/map.js` (300 lines) | The star map, `window.SpaceMap`. Its own three.js scene on its own canvas. |
| `tools/build.py` | The build. Also runs `build_catalog.py` and syntax-checks each script with node. |
| `tools/styledump.py` | Proof for a style-only change: every element's computed style in 10 app states, 3 sizes, with and without system bars, before and after (how to run it is at its top). |
| `tools/buildprobe.py`, `tools/buildprobe.js` | Proof that a refactor changed nothing that gets built: `python3 space-cube-launcher/tools/buildprobe.py [commit]` builds that commit and the working files in temporary folders with the recorder added, records every arrival view and planet, whales, ships, the Milky Way, Settings and the calendar (seeded random, fixed clock) and compares them (about 3 minutes). |
| `tools/splitcheck.js` | Whether a block of lines can move out of its function unchanged: what it needs, what it would change, what escapes, template lines to leave alone (how to run it is at its top). |
| `tools/format.js`, `.prettierrc.json` | Formats the scripts with Prettier and proves their syntax trees did not change (how to run it is at its top). |
| `tools/check_names.js` | Checks `src/game/` with acorn and eslint-scope (installed outside the repo, into `/tmp/acorn`; `tests/run.sh` installs them and runs it first): names read but declared nowhere (the page would throw on that line), names declared twice, names never read, each file's `Used by other files:` line, and state changed outside its section only where its owner's `Changed by other files:` line says so. `--write` rewrites the `Used by` lines. See `src/game/README.md`. |
| `tests/` | `run.sh` builds and runs a group (core, saves, space, window, music, app, home, all) or single tests; the groups are listed at its top; `sc.py` is the shared helper (it serves the built page from a local web server: opened as a file, the browser sometimes started a reloaded page with nothing saved). |
| `app/` | The Android shell (Kotlin): `MainActivity.kt` hosts the page, `LauncherBridge.kt` is `window.Launcher`, `Routines.kt` (checklist alarms, and the one receiver for all alarms), `Calendars.kt` (`PhoneCalendars`: Android's calendar store; `EventReminders`: one alarm for the next reminder, notification or page), `BatteryLog.kt` (the battery test's readings), `Music.kt` (`MusicLibrary`: albums and songs from the media store, covers; `PlaybackService`: Media3 playback; `MusicPlayer`: the controller, used on the main thread, with a snapshot the page reads), `Messages.kt` (`MessageListener`: notification access; `MessageStore`: the saved conversations, answering through a notification's Reply action; the app list is `MessageStore.APPS`), `Stability.kt` (`LivePage`: the website's page kept on the phone and served at the website's address, refreshed in the background, three.js and fonts from the app; `Restarts`: starts from scratch, renderer losses and Android's record of why the app ended, for Settings > Restarts), `SpaceWallpaper.kt`. A lost WebView renderer (`onRenderProcessGone`) rebuilds the activity instead of taking the app down. See `README.md`. |

## `src/game/`, in order
How the folder works (order, numbers, shared scope, formatting): `src/game/README.md`.

| File | What is in it |
|---|---|
| `000-shared` | Tools every section uses: **`appBridge(probe, standIn)`**, the one way a feature talks to the Android app (`call` to ask, `send` to tell, `src` to know the app has it; each feature makes its own: `calCall`, `wxSend`, `musCall`...); `two`, `hm`, `ymd` (times and dates as text); `makeEl`, `safeColor`; `hash32`, `rng` (from the catalogue) |
| `010-tuning-and-clock` | `CFG` (the feel's numbers), the clock |
| `020-space-background` | The three scenes and rigs (below), the star backdrop |
| `030-near-space` | The flying dots around the cubes |
| `040-star-system` | Constants (`KM_SCENE`, `PARK_RADII`, `k`), the frame of our system (`N` ecliptic north, `S` the Sun seen from the home planet, `T`, `side`), painted textures (`saturnTexture`, `ringTexture`, `moonTexture`), `updateMoons`, `orbitPlane`, `orbitPos` |
| `050-planet-scene` | `BODY`, `k`, `moonObjs`, `bodyFrame`, `parkDir`, `clearBody` (calls `clearTags` and `resetFlights`), **`buildBody(sys, q, dir)`**: the body, then `addRings`, `addMoons`, `addTargets` (their tags, `HUD_TARGETS`, and flight targets, `NAV`) |
| `060-apps-data` | `buzz(pattern)`, the one way to vibrate. The apps (placeholders in a browser, the phone's own apps in the app), kept in saved groups by category (no screen shows the groups: they hold every app for search and the wells) |
| `070-textures`, `080-cubes` | App icons on cubes; the cube items; the fly-in on unlock (`playArrival`, `holdArrival` when the screen goes off, `releaseArrival`, `advanceArrival`) |
| `090-recent-apps` | The home screen's recent apps; `currentItems()` (the cubes showing: search results while searching, else the recents), `rebuildCubes()` |
| `120-hud-tags` | `makeTag`, `setTagText`, `tagBox`, `drawTag`, `updateHud` (tags of the planet and moons) |
| `130-passing-ships`, `140-space-whale`, `150-squadrons` | Ambient traffic: ships (`shipRecord`: what every ship has), the whale (`makeWhale` = `whaleModel` + `whaleGlow`, `dropWhale`), squadrons (`updateSquad`: their bolts and flight) |
| `151-lasers` | Your lasers against the ships: hits, `explodeShip`, the debris |
| `160-left-behind`, `170-flight-paths` | What warps leave behind; how the traffic avoids things; `updateShips` (`flyShips`, `updateJumpFx`) |
| `180-flights` | `navTap` (every tap on space lands here), `lockOn`, `engage`, `planRoute`, `navUpdate` (`flightStep`: a flight's frame), `navHud` (lock brackets, the facts card: `showFacts` / `hideFacts`), `resetFlights`, `routeDot` (the route look, jumps too), `warpPunch`, **`setMotion` / `restMotion`** (the motion effects `navWarp`, `worldFov`, `travelV`: flights, jumps and driving set them only through these), occluders, warp streaks |
| `190-deep-sky` | The sky around you: the catalogue, the bodies of the system you are in (`setupLocal`, `LOCAL`) |
| `191-sky-markers` | Exoplanet markers, landmark pictures, the Milky Way |
| `192-arrival-views` | What you see where you arrive (`buildDest`: planets and stars, then a landmark by kind: `buildBlackHole`, `buildGalaxy`, `buildNebula`; artist's impressions from real numbers; `dotCloud`, `glowSprite`) |
| `193-arriving` | Arriving somewhere: warps and jumps (`arriveAt`, `deepJump`, `deepJumpUpdate`: `jumpSwap`, `jumpRushIn`, `jumpEnd`; `warpDeep`, `warpVeil`) |
| `194-sky-labels-and-frame` | Screen helpers and picking, labels near the middle of the view, the sky's every frame (`deepUpdate`), back where you left off |
| `200-search-and-keyboard`, `210-favourite-eggs` | Search, the app's own keyboard, opening an app (`openApp`, `stepOpening` each frame); the two wells and their cubes |
| `220-input`, `230-loop` | Touches on the 3D view, `selected`, the sky's turn (`spinSky`, `stopSkySpin`); `tick`, the frame loop (search for `renderer.autoClear = false`), `pauseLoop`, `restartClock`, `markResume` |
| `240-checklists`, `250-window` | Sleep / wake-up checklists; the shared hologram window (`openHolo`, `closeHolo`, `holoBusy`, `holoNext`; **`holoShow(open)`** shows something, closing what was there first; **`holoToggle(who, open)`** for the taps that open and close a part: the clock's calendar and weather, the message badge) |
| `260-calendar`, `261-calendar-search-add-reminders`, `280-weather` | The calendar (`renderCal`: `calMonthView`, `calWeekView`, `calYearView`, `calDayView`); its search, adding events, event reminders; the weather in the clock and its week |
| `290-music-tray`, `300-messages` | The CD tray under the clock; messages and their badge |
| `310-battery-test`, `320-restarts` | Settings' battery test (its card included) and restart record |
| `330-driving` | Throttle, fire, gyro steering, driving to far planets |
| `340-settings-panel` | Settings (`renderCfg` lists the cards; `wallpaperCard`, `screenCard`, `debugCard`); **the build tag** in `versionLine` (`SCREEN <date> · <n>`) |
| `350-phone-hooks` | What the Android app calls: `handleBack`, `goHome`, `setInsets`, `onScreenOff`, `onUnlock`, `setPaused`, `onAppsChanged` |

### The three scenes (drawn in this order every frame)
1. `skyScene` / `skyRig`: the backdrop: star dots (one `Points` cloud, `sysPoints`), landmark and planet pictures (sprites), the Milky Way.
2. `sysScene` / `sysRig`: the far things at real scale. `sysWorld` holds the planet scene (`BODY.group`) and moves opposite to the ship (`shipPos`). Also `destGroup` (a landmark's close-up), `destStar` (the glow of the star you are near), the route dots, the arrival beacon and picture.
3. `scene` / `spaceRig`: dots, ships, whale (hidden behind planets by invisible stand-ins, `occluders` and `nearOcc`), then your cubes on top with a level camera.
`skyRig` and `sysRig` copy `spaceRig` every frame (`syncSysRig`). Turning the view means turning `spaceRig`.

### DEEP SKY section
- **State**: `deep` is `CAT.state` plus `deep.here` (where you are among the stars, ly) and the getters `atHome` / `at`.
- **Objects**: `SOL`, `SYSTEMS` (642), `LANDMARKS`, `ALL_DEEP`, `PLACE` (id to object). `LOCAL`: the other bodies of the system you are in, each marked `local: true` with `dirLocal`, `distKm` and `q` (its planet, or null for the star, `kind: 'star'`, id `star:<system id>`, no sprite: its glow is `destStar`), rebuilt by `setupLocal()`. Every rule about "a body of this system" checks `o.local`, never a kind. `ACTIVE` / `SPRITED`: the short lists checked every frame, rebuilt by `refreshMarkers()`.
- **Rules of the sky**: `inRange(o)`, `deepVis(o)` (how visible a marker is), `relDir(o)`, `sizeMarkers()` (true angular size, 9 px floor).
- **Arriving**: `arriveAt(o, dir, planetName)` = `CAT.arrive` + `setupLocal` + `buildDest` + `refreshMarkers`. `buildDest` either draws the star's glow and calls `buildBody` (a planet), calls `buildBody` with the star as the body (`q.star`: drawn by `starMesh`, radius `strad` x the Sun's, no planet name), or builds a landmark close-up by `kind` and `look` in `destGroup`. `dest.group` / `dest.D` say what rushes in on arrival and how far it ends up.
- **Warping**: `deepGo(o, planetName)` starts it; `deepJumpUpdate(dt)` runs it: turn, charge, warp (a far jump holds in hyperspace), the swap (`jumpSwap`: `arriveAt`) halfway through hyperspace, then the growth from the size it had before the jump (`jumpRushIn`), then `jumpEnd`. At the swap a planet's direction becomes `parkDir(...)` and the view snaps to face it.
- **Tags of sky places**: `deepLabels()` (a pool of 6, `DLABELS`); it also tags the star you are near and reports "seen" to the catalogue.
- `deepUpdate(dt)` is the per-frame entry. `window.SpaceJump(id, planetName)` is what the map calls.
- "back where you left off" (end of the section): the first `arriveAt` of the page, then the saved flight spot.

### THE WINDOW and THE CALENDAR (after the checklists)
- One hologram window (`rWrap` / `rFrame` / `rInner`) for three things: a checklist (`rRoutine`), the calendar (`rCal`), an event reminder (`rRemind`). `holo` = what it shows, `holoBusy` while it opens or closes, `holoNext` = what opens once it has closed. `openHolo(who)`, `closeHolo()`, `holoRefit()` (content changed size), `closeWindow()` (a checklist also records it was closed). It fits its content and sits below the clock.
- Only one at a time: a checklist or reminder that comes while something else shows waits (`routineBlocked`, `checkRoutines` every 15 s and when the window closes); a reminder closes the calendar to show itself.
- Calendar data: `calCall(name, ...)` on `window.Launcher` (app 1.5+) or `window.__calSource`. No source, or no access: a note in the window (with ALLOW). Event titles only ever go in as text (`makeEl`, `textContent`); colours are checked (`safeColor`).

### DRIVING (after the battery test)
- `drive` state; `driveUpdate(dt)` runs first every frame: throttle, moving `shipPos` along the view (speed from what's ahead: a scene body, or a far planet near the reticle, flown at straight and arrived at with `driveArrive` = `arriveAt`; never into a body), `measureLocal` (the system's planets measured from the ship), the gyro switching off 10 s after the last use, the reticle, hiding the buttons off the plain home view. It sets the motion effects (`setMotion`) only when no flight or warp owns them, and puts them back (`restMotion`).
- Gyro: `devicemotion` listened to only while driving; `GYRO` holds the gain and the signs (one place to flip a direction). `driveRelease()` (from `closeEverything`, pause, screen off) lets go of both buttons.

### Every frame (`tick`, `230-loop`)
The fly-in (`advanceArrival`), `driveUpdate`, `updateField`, `updateShips`, `updateDash`, `navUpdate` (flights, `sysWorld` position, near plane), star light and ring uniforms, `updateMoons`, the sky's turn (`spinSky`), an app opening (`stepOpening`), the cubes (`updateItem`), `updateHud`, `navHud`, `syncSysRig`, `updateOccluders`, `deepUpdate`, `updateStreaks`, `updateRoute`, then the render passes and the battery test's frame timing (`batFrame`).

## The catalogue's API (`window.CAT`)
`systems, sol, landmarks, byId, starCats, warpLy, planetCount, KM_AU, fmtLy, starRGB, starCat, planetClass, CLASS_NAME, CLASS_LONG` (data and helpers);
`now, homeLon, helio` (time model); `picture(o)` (a canvas);
`state, save, arrive(sysId, planetName), saw(id), hereId(), atHome(), homePlanet` (state);
`dist(a, b), inReach(o), known(o), placeFacts(o), planetFacts(q), mainPlanet, defaultPlanet, planetOf` (rules). `planetOf(o, name)` is the named planet or null (the star); `defaultPlanet` is only for converting old saves.

## The map (`window.SpaceMap`)
`open, close, isOpen (a getter), back, debug(), groups(), selectId(id), card()`. It keeps its own copies of the places with map positions (distance squeezed: `18 x log10(1 + ly)`), reads `CAT.state` directly and calls `window.SpaceJump` to jump. It never writes where you are.

## Test hooks (in the shipped page; harmless)
| Hook | Does |
|---|---|
| `__wxDebug()`, `wxRefresh(force)` | the weather: `{ shown, at, label, holo }`; fetch now (tests answer the fetch with `__wxFetch`, `tests/wxsource.js`) |
| `__deepDebug()` | `{ sys, planet, jumping, scale, local, active, all, ... }` |
| `__deepGo(id)` | warp to a place (`'sol'`, `'sys:Proxima Cen'`, `'m42'`) or a sibling planet (`'pl:MARS'`) |
| `__deepFace(id)`, `__deepScr(id)` | turn to face it; where it is on screen `[x, y, ...]` (to click it) |
| `__face('body' \| 'star')` | face the planet you are at, or its star (at a planet only; at a star use `__deepFace('star:<id>')` from a planet) |
| `__navList()`, `__navGo(NAME)`, `__navDebug()` | flight targets; fly to one; `{ target, travel, ship }` |
| `SpaceJump(id, planetName)` | the map's jump |
| `__calDebug()` | the window and the calendar: `{ holo, busy, view, sel, part, label, pending, frame }` |
| `__shipAhead(d)` / `__shipsDebug()` | a still ship d ahead on the view's line; `{ ships, test (hits per test ship), kills, debris, spread }` |
| `__driveDebug()` | driving: `{ thr, lev, spd, near, read, held, firing, driving, listening, shots, reticle, gyroNote, hidden, navWarp, ship, fwd, up, q, bodyDist, bolts }` |
| `__musDebug()`, `window.__musSource`, `onMusicChanged()`, `musClose()` | the music tray: `{ open, height, view, state, busy }`; the tests' stand-in; what the app calls |
| `__msgDebug()`, `window.__msgSource`, `onMessagesChanged(fresh)` | messages: `{ holo, part, id, badge, shown }`; the tests' stand-in; what the app calls |
| `window.__batSource`, `__batSummary(status, frames)` | the battery test's stand-in (`tests/batsource.js`); its sums |
| `window.__calSource` | set before the page loads (tests): a stand-in for the app's calendar bridge, same method names and JSON (`tests/calsource.js`) |
| `toggleCalendar()`, `showEventReminder(id, begin, kind)`, `showRoutine(kind)` | what the clock, the app (reminders) and the checklist notification call |

## Other saved keys (the launcher's, untouched by the space work)
`spaceCubeGroups.v2` / `spaceCubeGroups.phone.v1` (app groups), `spaceCubeRecents.v2` / `.phone.v2`, `spaceCubeRoutines.v1`, `spaceCubeRoutineState.v1`, `spaceCubeCalendar.v1` (`{ lastCal }`: the calendar new events go into by default), `spaceCubeBattery.v1` (the battery test's frame work by the minute).

## What the tests cover, and what they do not
- `test_saves.py`: every old save form. `test_travel.py`: taps, warps, the planet scene, flights, landmarks, reloads. `test_map.py`: the ??? rules, cards, jumping from the map. `test_time.py`: the time model against JPL Horizons. `test_routines.py`: the window opening over real time. `test_calendar.py`: the calendar, search, adding, reminders and what waits for what, against `calsource.js`. `test_drive.py`: the throttle, shooting a ship to pieces, gyro, fire and reticle over real time, and flights / warps / reload after driving. `test_music.py`: pulling the tray (vs a tap: the calendar), the views, the animations sampled over time, the edge only while playing, one at a time with the window, against `mussource.js`. `test_messages.py`: the badge, the list, a thread, answering, a new message drawn in or waiting, against `msgsource.js`. `test_battery.py`: the battery test card and its sums on known readings, against `batsource.js`. `test_bridge.py`: every `cal*` and `bat*` method the page calls exists in `LauncherBridge.kt` and in the stand-in.
- Not covered: how anything looks, feel and tempo, speed on a phone, the launcher part (cubes, groups, search), the Android shell (it is only compiled, by the "Build Space Cube APK" workflow: real calendars, permissions, alarms and notifications are only seen on the phone). For animation, log a value against the clock over real time (for an arrival: `__deepDebug().scale` sampled every 100 ms must only grow) and still say that feel cannot be judged from a headless browser.
