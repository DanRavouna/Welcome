# Stormwalker
Edit src/stormwalker/v52.html and extras.html, then run node src/stormwalker/build.cjs and commit games/stormwalker/index.html with the sources.
Walk and sprint use independent 1–400 px/s controls on keyboard and touch. Older saves fall back to 83 and 196. Animation advances with distance.
Keep games/stormwalker/settings.js, defaults.json and src/stormwalker/publish.cjs aligned. Only the owner's confirmed GitHub issue changes shared defaults.
Dan requires each animation frame to be drawn individually. Never mix, mirror or interpolate source drawings. Play each walk cycle exactly as drawn. Never blend its phases, even at fractional travel. Only the displayed heading may step through neighboring rows. walkTurn in v52.html takes the shortest path, clockwise on ties. Keep movement, phase and combat independent. Smooth defaults to 40/80/160 ms for 45/90/180 degrees, with the midpoint for 135. Turn timing and Instant are session-only. Travel is continuous. Idle and the attack fallback use four directions.
Match the idle child in still.src for proportions, shoulder-length hair, outlines and palette. Keep the fierce expressions. Check each pose against its own heading and foot guides. Preserve yellow only for visible knuckle flashes.
Attacks use walk32/Fist-01.png through Fist-08.png. Files 1–4 are Fist 1, 5–8 Fist 2, each in ready, drive, impact, recovery order. Each 768×384 sheet holds 32 clockwise headings from east, eight per row. Keep the 96px cells and the (48,80) pivot intact. Bump the Fist query when changing art.
Lock heading at attack start from target, input or last walk heading. Use it for the sprite and untargeted slide. Keep target lock, pending damage and nextFist independent. Run mobile.py for all 256 cells and missing-art fallback. Check contact and timing visually on device.
Walk uses games/stormwalker/walk32/Walk-01.png through Walk-08.png clockwise from east. Each sheet has four rows of six intact 96px poses. Render at 96px with the existing pivot. Targets are spaced at 11.25°, but the artwork is approximate. Review via Tune → Turn timing → Angle.
Sprint uses walk32/Sprint-01.png through Sprint-08.png beside the walk sheets so the mobile selector covers both. Each 672x384 sheet has four headings, six native sprint frames and a seventh launch/settle pose per row.
Walk and sprint share heading, pivot and turn timing. Select Sprint before using Angle to preview sprint rows. Keep the distance and launch offsets intact.
Load each gait independently. Missing sprint sheets fall back to four-way runFrames. Bump the Sprint version and mobile resource assertion together.
Keep the old eight directions as a fallback if a sheet fails to load. walkHeading selects the actual row, while walkFacing still identifies the nearest eight-way button.
The approved right-facing cycle and 186 redraws use native 576x384 sheets. Copy 1:1 without smoothing.
Keep all six right-facing poses intact, including the six-pixel correction on frames 3 and 6.
Check horizontal alignment within each cycle using the warm head pixels. mobile.py flags a spread over 2px for this art.
Review foot contacts and arm swings in motion. The alignment check cannot judge motion quality.
Bump both the walk.js and Walk-0N.png queries in v52.html when updating art. Update the resource check in mobile.py too.
Check all 192 silhouettes on contrasting backgrounds and review foot contacts, raised knees and arm swing in motion with Dan.
Preview bash src/run-tests.sh --plan and run without --plan. Walk and touch changes use the mobile check. Shared tuning also needs publish. Judge movement feel on a real phone.
Attack starts on pointerdown. Reserve zero-detail clicks without a pointer type for keyboard and assistive activation. A touch click can also have detail zero. Keep the two-tap test and bump touch.js in extras.html for input changes.

Forest mode uses ?forest. The default URL remains the sandbox. games/stormwalker/forest/world.js places the original props and grove/ art on a 24 by 24 grid of 128px tiles.
Use sprites.json for dimensions and suggested ground pivots in pixels from the upper left. The three larger sheets are in source/.
The artwork targets a 30-degree view. Keep paths and river intersections aligned with the bridges. Use forest.move for both travel and attack slides.
Forest bridges use a separate near rail and deckLift in forest/world.js. Keep the physical lane centred on the trail.
Place solid scenery by its ground contact, with a sloped footprint for logs. Leave soft groundcover walkable.
Fading uses cached alpha masks. Check both crossings, post collisions, connected trails and prop footprints with mobile.py.
Run mobile.py for forest reachability, both crossings, touch and return to sandbox. New PNGs need explicit review when the selector flags them.

Tune → Occlusion opacity sets the opacity of scenery directly over the player. The edge fade stays gradual.
World factories opt in with occlusionOpacity (forest .26, town .28). Pass it to the foreground paint call.
Changes follow level switches via sessionStorage and stay out of published settings. Test both levels in mobile.py.

## Meaning
At the forest entrance, the player can circle a watchful presence that turns but never follows.
The forest exposes entranceWatcher in world pixels. Facing indexes run S, SW, W, NW, N, NE, E, SE.
Run node src/stormwalker/pack-watcher.cjs with ImageMagick to pack watcher.webp into grove/watcher.png.
Use 128px cells with a (64,110) foot pivot. Draw in the forest depth passes, with no collision or combat.
mobile.py checks all eight atlas cells, stationary feet and overlap.
Use 30 degrees above horizontal. Project depth by 0.5 and undo this factor before choosing a facing. The packer registers the four diagonals to the original opaque bounds and per-frame palette. Keep watcher.webp unchanged.
In the Forgotten Forest, choosing paths through machines reclaimed by the woods lets the player discover the one watchful machine that still survives.
The 16 abandoned machines and fragments have dark eyes. Only the entrance watcher tracks the player.
Run node src/stormwalker/pack-remains.cjs with ImageMagick to pack remains.webp and fragments.webp.
Keep the fifth landmark field for replacement sprites. It preserves the original collision radius as art changes.
In the oasis town, winding streets repeatedly bring the traveller back to water, a shared refuge after the forest.

Register levels in games/stormwalker/levels.js. Use ./ for Sandbox, ?forest or ?town. Switching reloads the page. The menu offers travel, an 8px collision map and coordinates.
World factories expose width/height (or size), spawn, stops, ready, blocked, ground and paint. Travel and strike slides share move. Validate stops after decoding art.
Town stays 2400 × 3000. Apply unit=.75 to the original house kit. districtSites use native bottom centres and districtAtlas rectangles at 1:1 or smaller. Keep the character at 96px.
Never stretch a town map into scenery. Use repeating sand and individual sprites with shared draw and collision anchors. Review the gates, pool and house scale in matching phone views.
Keep all 13 doorstep and four passage checks in mobile.py. Inspect atlas changes visually and run build.cjs and mobile.py explicitly if WebPs trigger selector review.

Town perimeter
Keep ramparts in layout.js in native coordinates. ramparts.js projects continuous cap and face textures from districtAtlas.block and fills the same footprint for collisions.
Place bastions by bend index in world.js. Never stamp horizontal wall blocks down steep runs. Check both sides of the temple wall and all four exits after editing.

Town depth
Use frontAt(playerX) from each collision shape for player layering. Keep base for scenery ordering and culling.
Check the southern low-home at (1482,2382) at 100% opacity. The flowerpot extends below the doorway and must never set the depth of the whole façade.

### Camera and Tune
Camera, Movement, Turning and Combat share one accordion. Camera X/Y are independent percentages of canvas width/height from center (0–45, default 28), capped to keep the sprite visible. Reset changes only these axes. Save uses the existing device and owner publishing flow. Keep legacy saves without either field working. Check mobile.py and test.cjs, then judge scrolling on a phone.

Oasis residents
Town residents.png uses Oasis Quiet Idles in six columns of 128px cells with pivot (64,112). Preserve the 83px basket weaver and spirit hover.
Keep sites in atlas order and use world foot positions. Run mobile.py for approach, lunge and depth checks. Review every placement in town at native scale.
Resident idles use four 768×768 banks stacked vertically. Use all four individual drawings from Oasis-Idle-Sheets.zip (first 12) and Oasis-Idles-24.zip (next 24) with the (64,112) pivot. Never synthesize poses by moving pixels from the base sprite.
Time is sampled in ground for both depth passes. Keep the individual hold times and phase offsets in world.js. Verify all 144 cels in mobile.py.

### Road patrols
Forest only. Fifteen neutral walkers each get a separate section of the path network. Each visit randomizes their starting points, directions, speeds and rests independently of the forest seed. Keep sections at least two tiles apart and keep the entrance watcher stationary. Walk frames use forest/grove/patrol.png, eight 128 px cells per row in watcher order S SW W NW N NE E SE, pivot (64,110). Pass elapsed seconds once per gameplay frame to advancePatrols. Leave the ground renderer clock alone for town idles. Offscreen walkers advance too. Active robots block at the feet and yield when approaching a stationary player. No combat. Run mobile.py for full route coverage, spacing and simulated movement. Judge foot slip and turns in play.
Pack patrol-source.png with node src/stormwalker/pack-patrol.cjs. Preserve dark joints using the bronze and plum color difference. Check connected silhouettes in all 64 cells and compare to watcher.png on a bright background. Keep terrainBlocked for cached maps and route checks, blocked for live player contact. Draw robots separately on the debug overlay.

### Town behavior
The first twelve stay at their stations. Town life.js controls residents 12–35 in atlas order. Only stationary contacts belong in the cached mask. Route against terrainBlocked, draw and collide at the same moving foot pivot, and advance once per tick. Use the four original front idles at rest and during travel for residents without walk art.
Boy (resident 22, agent 10) uses town/boy-walk.png, six 128px cells per row S SE E NE N NW W SW, pivot (64,112). Advance one drawing every 10px of accepted travel. Inspect with ?town&life&follow=10.
Open ?town&life for the inspector. Select to follow, Visit to jump nearby, move to exit follow, use the level menu to stage a meeting. Closing the inspector restores normal simulation speed. Test all starting pivots paused, then simulate routines, reactions and the inspector with mobile.py. Check crowding and travel visually.
