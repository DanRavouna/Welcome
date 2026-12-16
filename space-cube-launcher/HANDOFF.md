# Space Cube Launcher: handoff

Read this first. It is the short version; the three files in `docs/` hold the detail and are meant to be searched, not read whole.

| When you need | Read |
|---|---|
| What Dan has decided, and how to work with him | `docs/rules.md` |
| Where things are in the code, the test hooks, what runs every frame | `docs/architecture.md` |
| The data: shapes, sources, how to add a moon or a landmark | `docs/data.md` |
| Installing the Android app | `README.md` |

## What it is
An Android home screen. The phone app (`app/`, Kotlin) is a thin shell around one web page: a 3D view from a ship in space, with your apps as floating cubes. The page is also a small space game: you sit at a planet, see the real sky around you, fly to its moons and warp to other planets, stars and landmarks. A star map shows where you have been.

The phone loads the page from GitHub Pages (`/space-cube/`). From app 1.12 it starts from the copy it kept on the phone and fetches the newest in the background for the next start, so after pushing, Dan uses Settings > Reload (always fetches the newest). Settings shows the build tag (`SCREEN 2026-12-16 · 84`) and where the page came from (SAVED COPY / FROM THE WEBSITE).

## The one rule right now
**Uniformity.** Dan, 2026-11-23: "we cant have multiple parallel systems" and "uniformity is the main rule for now as this will be the base we ll be iterating from". Every place, planet, tag, save and rule goes through ONE path. Before adding anything, find the existing path and extend it. A check on a name (`if (name === 'SATURN')`) is a bug; the data gets a field instead.

## How it is built (one of everything)
- **One data file**: `tools/catalog.json`, made from `tools/nasa-snapshot.json` (NASA download) + `tools/catalog-hand.json` (everything written by hand).
- **One catalogue** (`src/catalogue.js`, `window.CAT`), shared by the game and the map. It owns: every place; the **one saved state** (`spaceCube.state.v1`); the **rules** (reach, known, fact text); the **time model** (where every orbiting body is today); the **pictures** of places.
- **One body scene** (`buildBody` in `src/game.js`): the planet you are at, at real scale, with rings and moons if its data has them, or the star itself when you are at a star. Home (Saturn) is just one more planet.
- **A jump to a star lands at the star** (every star, ours included). The star is one more body of its system (`LOCAL`, `local: true`): tagged, locked on and jumped to like a planet.
- **One name tag** (`makeTag` / `tagBox` / `drawTag`), for moons, planets, stars and landmarks.
- **Two ways to travel**, each used everywhere: *flights* inside a planet's system (planet and moons), *warps* between planets, stars and landmarks.
- **One build**: `python3 space-cube-launcher/tools/build.py` assembles `src/` + data into `app/src/main/assets/index.html`. Never edit that file by hand.

## Work loop
```bash
# 1. edit space-cube-launcher/src/*  (or tools/catalog-hand.json for data)
# 2. bump the build tag in src/game.js:  tag.textContent = 'SCREEN <date> · <n+1>'
bash space-cube-launcher/tests/run.sh test_travel.py   # while working: only the test of what you touched
bash space-cube-launcher/tests/run.sh window   # before pushing: the group(s) of what you changed; core comes along
#   groups: core (bridge), saves, space (time travel map drive), window (routines calendar messages battery), music, app (restarts), all
#   saves whenever saving changed; all only when the build or sc.py changed; a hook in shared code (frame loop, window, Settings) runs only the groups it is for
# 3. commit the sources AND the built app/src/main/assets/index.html together, push to main
gh run list --workflow pages.yml -L 1          # the deploy; if it failed start a FRESH run, do not re-run:
gh api -X POST repos/DanRavouna/Welcome/actions/workflows/pages.yml/dispatches -f ref=main
```
- To look at it in a browser: `python3 space-cube-launcher/tools/build.py --preview /tmp/space-cube.html` (loads three.js and the font from the web).
- Docs: update this file every time; `docs/rules.md` only when Dan decides something; `docs/architecture.md` / `docs/data.md` only when the structure or data shape changes.
- Old saves must keep loading: `tests/test_saves.py` plants every old form. Add a case there whenever the saved shape changes.
- Report to Dan in plain words: what changed, what is verified, what is not. **Headless tests cannot judge feel, speed or how motion looks on the phone. Say so every time.**

## Key numbers
| | |
|---|---|
| Warp range for ordinary stars | 20 ly (`warpLy` in the data). Our system and the landmarks are always reachable (`always`). |
| Where you park at a planet | 25 of its radii out (`PARK_RADII`), drawn 400 scene units away (`KM_SCENE`), 50° off its star so it is mostly lit (`parkDir`) |
| Smallest dot in the sky | 9 px (`MIN_PX`). Everything else is its true angular size, except the bodies of the system you're in: `localLook`, real sky size compressed to 6 to 84 px (Jupiter from Saturn about 74 px), brightness from the real light they send you. |
| Sky shells (scene units) | star dots 950, pictures 980 (`SHELL`, `MARK_R`) |
| Warp timing | turn 1.0 s, warp 2.6 s, arrive 3.0 s (0.5 / 1.6 / 2.2 inside one system); far jumps hold in hyperspace (dark veil, dense streaks: `warpVeil`, `warpDeep`, `veilScene`) 2 to 4 s |
| Catalogue size | 642 other star systems, 1000 exoplanets, 8 planets of ours, 12 landmarks |

## What is real and what is not
- **Real**: star positions and distances, planet sizes/orbits/temperatures (NASA Exoplanet Archive); landmark positions (CDS Sesame); where our 8 planets are today (JPL elements, checked against JPL Horizons); sizes of Saturn, Jupiter, Earth, Mars, Uranus, Neptune and their moons, their tilts, moon orbit sizes and periods, which moons orbit backwards (Triton), the Sun's radius 695,700 km (NASA NSSDC fact sheets).
- **Invented, and marked so in the data**: where a moon or an exoplanet starts on its orbit; the tilt of other stars' orbit planes; every surface picture and landmark close-up (artist's impressions); moon colours; the look of a star up close (disk and glow; its colour comes from its real temperature, its size from its real radius). 9 of the 643 stars have no radius in the catalogue and are drawn at the Sun's.
- Planet spin axes lean by the real amount but around an arbitrary line, not toward the real pole.

## Open items (nothing here is started)
Done in screen 76: your lasers go exactly to the reticle (`shoot`: no wobble, flown in `aimLayer`, the view's frame; each twin bolt aimed at the same point, `fireBolt` for squadrons too). `test_drive` samples a shot while the phone turns: both end within 1 px of the centre. Groups run: space.
Done in screen 77: shooting ships and the throttle slider. Your bolts hit any ship (not whales) on their path; both bolts of one pull count as one hit (`SHIP_HITS` = 3, `HIT_R` = the squadrons' reach); at 3 hits `explodeShip` splits its triangles into up to 140 pieces (one merged geometry, one fading material, under `shipLayer`) that fly apart, spin and fade in 1.8 s. The THRUST pedal is now a slider (`#drivePedal`, `setThrottle`): it stays where you leave it, 0.1 = the old top speed, 1 = 10x; a step never covers more than a third of the way to the nearest surface. Anything that releases driving (a window, the map, pause) puts it back to STOP. Hooks: `__shipAhead(d)`, `__shipsDebug()`. Groups run: space, music. Not judged from here: how the blast and the slider feel on the phone.
Screen 78: a flight or warp sets the throttle back to STOP (you arrive and stay). Screen 79 (Dan: yes): driving with the throttle is not a warp (`cruising()`): ships keep spawning and are not swept behind, so you can shoot while moving. Hook `__clearTestShips()`. Groups run: space.
Screen 80: each debris piece flies 3-5 s (`DEBRIS_HOLD`), then shrinks away in 1 s, one by one. Screen 81 (Dan: yes, and far planets): drive speed comes from what you're heading for (a scene body on your path, or a far planet within `FAR_CONE` of the reticle, which you then fly straight at); nothing ahead: the nearest body, at most 2000. `measureLocal` / `shipKm` keep every planet's distance and direction from where you really are (the tags count down: a tag's text now refreshes when it changes). When a far planet's real size reaches `LOCAL_PX[1]` (84 px), `driveArrive` calls `arriveAt` (the warp's own swap) and puts you at its real distance. Saturn to Jupiter at x1: about 17 s. Ships slide back at the dots' speed again while you drive (you gain on them) and spawn faster (sqrt of warp). The planet pass's far plane grows with your distance from the body, so it shrinks away instead of being cut. Groups run: space, saves. Not judged: the feel, and the moment the marker turns into the planet.
Screen 82: less clutter. The throttle is vertical (STOP at the bottom). Both drive buttons are tucked behind the console's deck (`body.driveIn`, `driveTuck`) until you pull up on the deck; pull down tucks them (and stops you); unused for 10 s (`DRIVE_HOLD_MS`, throttle at STOP, not firing) they tuck themselves. The empty home's "SEARCH TO LAUNCH AN APP" text is gone (the usage-access button stays, phone only). Groups run: space, music.
Screen 83: CLEAR ALL in the messages inbox (`#msgClear`, only while there are chats): every listed chat goes through the same `msgSeen` as opening it, then the window closes. Page only. Groups run: window. Watch: `test_messages` '...typing into the search bar' lost its first key ('y' for 'xy') in 2 of about 8 runs, only inside group runs; not reproduced alone, cause unknown.
Art pass (2026-12-16): `art-pack/console/` is the pack for other AIs to redesign the bottom console only (BRIEF.md, screens/, code/ excerpts, live/ = a copy of the build at screen 84; `make-screens.py` remakes the screenshots). Not published by Pages. Next: Dan brings back mockups, pick one, build it into `src/page.html`.
Screen 84: Dan could not type a reply (letters never showed). Two causes found, which one hit the phone is not confirmed: (1) the open chat is redrawn on every notification change (`onMessagesChanged`, also called on ANY notification removed) and the redraw emptied the reply box: now a redraw of the same chat keeps it (and a redraw during the window's move retries); (2) a held backspace repeats until a finger lift reaches `#kbd`: if that lift was missed it kept deleting everything typed. Now any key stops it and a lift anywhere stops it. Test helper `key()` now sends pointerup too. Groups run: window. Possible Kotlin follow-up (not done): `onNotificationRemoved` could ignore other apps' notifications.
Done in screen 75 + app 1.14: messages are an instant answer tool (only unread chats; read = forgotten by the app, which keeps only the time it was read and the last 10 message keys so re-posted notifications don't bring old messages back; the badge hides at zero; LATER is CLOSE). The app's chrome keyboard serves every text box (search, reply, calendar search and title) with a ?123 symbols page; GO is the box's Enter, labelled from its enterkeyhint; the window moves up above the keyboard. Groups run: window, music (core with them). Not seen on the phone.
Done in screens 73-74 + app 1.13 (Dan: a freeze coming back to the home screen; "I want no freeze whatsoever"): the page starts from the copy kept on the phone (the first start after installing still downloads; a pushed page shows after Settings > Reload or on the second start), three.js and fonts come from the app, a lost WebView renderer rebuilds the screen instead of killing the app (Android's docs: unhandled, the app crashes or is killed; rebuilt on return when it happens in the background), a start from scratch shows the fly-in's first frame from the last screen-off, and Settings > Restarts lists starts from scratch, Android's reason for each end (Android 11+ guard not confirmed in the docs; wrapped in a catch), a lost 3D context and slow returns (over 0.4 s to the first frame). Not seen on the phone; the cause of Dan's freeze is not known yet: read the Restarts card after the next freeze. If it says Android needed the memory, the next step is cutting what the page holds. A zero-freeze promise is impossible if Android ends the app.
Done in screen 72 + app 1.11: the message badge is a small cyan scanline screen (mockup B, https://claude.ai/artifact/D3TDuaieGQaX9ryeAbHam9). The unread count never went down on Dan's phone: the app now keeps a message once (same time and text, or same sender and text as one of the last 10) and counts it unread only if newer than when the chat was last opened here (`seenAt`). The cause is read from the code (a re-posted notification counted again), not seen on the phone; the Kotlin store has no test here, only the page side is tested.
Done in screen 71 + app 1.10: an album showed no songs on Dan's phone. The page sent the album id as text into the app's number parameter. Album ids now cross the bridge as text both ways (`musSongs`, `musArt`, `musPlay`, `musAlbums` ids, `musState.album`, "" when none); the stand-in refuses a number. Needs app 1.10: with 1.9 the songs list stays empty. The cause is read from the code, not seen on the phone.
Done (tests only): tests grouped by area in `tests/run.sh` (core, saves, space, window, music, all). Measured: bridge under 1 s, time 14 s, saves 78 s; the others were not timed one by one.
Done in screen 70: a tap on the clock with the tray open squeezed the calendar down over the console (Dan's screenshot). Now the window folds the CD player all the way up, edge included, and the calendar sits where it does with no music; the edge comes back when it closes.
Done in screen 69 + app 1.9: Messenger and WhatsApp messages too (`MessageStore.APPS`, each with its colour; the app's name comes from the phone). Instagram works on Dan's phone (his word, 2026-12-10); Messenger and WhatsApp unseen.
Done in screen 68 + app 1.8: the music tray (rules in `docs/rules.md`, mockup https://claude.ai/artifact/2oSomHQBCwiuHFt6jzCbBx). Media3 1.4.1 (Google's Maven could not be reached from the cloud session to check for a newer one; the build server resolved it). Android side only compiled: no sound has been heard, the media-store library, covers, notification and lock-screen controls are unseen. Play after an album has ended starts it again; Next on its last song does nothing.
Done in screen 67 + app 1.7: Instagram messages on the home screen (rules in `docs/rules.md`, mockup https://claude.ai/artifact/Hx9NDBiqCHoxLaKhR2wWgJ). Android side only compiled. Not seen on the phone: what Instagram's notifications carry (a MessagingStyle conversation or plain title and text; a Reply action at all), how a conversation is told apart (`shortcutId`, else the title), and whether answering through the Reply action reaches Instagram.
Done in screen 66: left/right reversed at Dan's request (`GYRO.y` sign).
Done in screen 65: up/down reversed at Dan's request (`GYRO.x` sign).
Done in screen 64: tilting rolled the view on Dan's phone, so `GYRO` reads up/down from alpha, left/right from beta, roll from gamma, all with beta's sign (his phone sends them about x, y, z in that order). The up/down direction and the roll are not yet confirmed by Dan.
Done in screen 63: the gyro axes follow Dan's phone (turning right came in as positive beta, read as up): `GYRO` now reads left/right from beta, up/down from gamma (by the same quarter turn, not yet confirmed by Dan), roll from alpha.
Done in screen 62: driving the ship (pedal, gyro, lasers, reticle; rules and Claude's choices in `docs/rules.md`). Not seen on a phone: whether the WebView delivers the gyro at all (a "NO GYRO SIGNAL" note shows after 2 s of driving if not; then the fix is the app's own sensor through the bridge), which way it turns (`GYRO.signs`: the spec sites could not be reached from the cloud session to check the axes; Claude's reading: deg/s, alpha about z, beta about x, gamma about y), thumb reach, feel.
Done in screen 61 + app 1.6: the battery test (Settings; rules in `docs/rules.md`). Android side only compiled. Average draw comes from the charge counter (a phone without one shows no mA); the phone's raw "current now" is kept in each reading but not shown (its unit and sign differ between phones). While the phone sleeps Android may space the 5-minute readings further apart; drain per hour still uses the real times. Waking every minute or 5 minutes costs a little battery itself.
Done in screen 60 + app 1.5: the calendar (rules in `docs/rules.md`, "The calendar"; mockup: https://claude.ai/artifact/LQDrRvnGGk73yVJrVNt4Yd). The page needs app 1.5 for real calendars (older apps show "Update the app"). Android side only compiled, never run here: the calendars found, permissions, adding, alarms and notifications are unseen. Search reads the Events table (all years; a repeating event shows at its first date, marked REPEATS); the month and week read Instances (repeats included). Whether Samsung Calendar's events are in Android's store can only be seen on the phone.
Done in screen 59: the wake-up/sleep window opens from the ship's full-width line and narrows into place (the closing in reverse); `tests/test_routines.py` samples it over time.
Done in screen 58: the planets of the system you're in are sized by their real sky size (compressed) and shine by the real light they send you (Dan chose "D"). Exoplanet albedo is an assumption (0.3).
Done in screen 57: moons for Mars, Uranus and Neptune and those planets' radii and tilts, the Sun's radius as one constant, all from NASA (fetched through the sky-data workflow, see `docs/data.md`).
Done in screen 56: every body of a system is measured from where the ship is parked (`localShip`), not from the body's centre, so at a star the close planets point the right way; the white warp flash is replaced by hyperspace.
Done in screen 55: the star's tag can be tapped and locked on; the map's JUMP to the star you are in works (it lands at the star); Saturn's `YOUR SHIP` tag is gone.
1. Moon starting points are invented. Real ones need satellite elements and the planet's real pole.
2. Never checked on the phone since screen 47: speed, the arrival in motion, and Dan's real save converting. Also new and unseen on the phone (screen 55): parking at a star.
3. An old stand-alone star map artifact from the mockup phase still exists in Dan's Claude artifacts, stale. He has not asked to delete it.
4. Moon name tags point a fixed way each (`side` in the data); as moons move, two tags can overlap. A general fix would place them like the sky's tags (`deepLabels` steps a tag past another).
5. Nereid (Neptune) is left out: its orbit is very eccentric and moons are drawn on circles.
6. From Saturn the Sun and the inner planets sit within a few pixels of each other, so which one a tap picks there cannot be judged from here.
7. **The star is not on the planets' size curve.** From Saturn, Earth and Venus (about 40 px) now look about as big as the Sun's glow. Putting the star through `localLook` too would keep one rule. Dan's call.
8. **Sky scale, paused by Dan (2026-11-25).** Goal: you must clearly see the closest things, to picture what is around you. Decided: warpable stars all one size (far by concept); size by distance is for flights only. Stored, not built: `skyScale` in `catalog-hand.json` (closest 50 px 100%, star at 20 ly 5 px 80%, curve 70% linear + 30% exponential). Open: the stars' one size; whether your system's other planets stay warps (one size) or become flights (distance scale). What is live meanwhile (screen 58, `localLook`): planets of your system on a compressed real-size curve, Jupiter from Saturn about 74 px; it is to be replaced when this is settled. Ask one question at a time.

## Watch items
- Hyperspace brightness in `test_travel.py`: the sky measured 57 out of 255 at screen 56 and about 67 to 70 from screen 62 on; the cause was not found (the drive buttons are not it). The limit is 100.
- The window is shared (checklists, calendar, reminders): anything new that uses it goes through `openHolo` / `closeHolo`, and whatever comes while it is busy waits (`holoNext`, `checkRoutines`).
- Event titles are written by anyone who sends an invite: only `textContent`, never `innerHTML`. Reminders opened from a notification carry only numbers and a fixed word into the page (`EventReminders.jsFor`).
- `clearBody()` resets the flight state (`nav`, `shipPos`, `travel`). Anything that rebuilds the scene loses the parking spot unless it is restored afterwards (see the block "back where you left off").
- `k` (km to scene units) changes with the planet you are at. Never cache something multiplied by `k` across a rebuild.
- A `const` used inside `buildBody`/`clearBody` must be declared before the first build at the bottom of the DEEP SKY section, or the page dies on load (temporal dead zone). `node --check` does not catch this; the tests do.
- The sky jumps while the warp's veil is up, because you come out at the parking spot facing the planet. The veil is about 93% opaque, so the jump may show faintly.
- `git pull --rebase` refuses with unstaged files: commit first.
