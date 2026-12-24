# Stormwalker
Edit src/stormwalker/v52.html and extras.html, then run node src/stormwalker/build.cjs and commit games/stormwalker/index.html with the sources.
Walk and sprint use independent 1–400 px/s controls on keyboard and touch. Older saves fall back to 83 and 196. Animation advances with distance.
Keep games/stormwalker/settings.js, defaults.json and src/stormwalker/publish.cjs aligned. Only the owner's confirmed GitHub issue changes shared defaults.
Dan requires each animation frame to be drawn individually. Never mix, mirror or interpolate source drawings. Play each walk cycle exactly as drawn. Never blend its phases, even at fractional travel. Only the displayed heading may step through neighboring rows. walkTurn in v52.html takes the shortest path, clockwise on ties. Keep movement, phase and combat independent. Smooth defaults to 40/80/160 ms for 45/90/180 degrees, with the midpoint for 135. Turn timing and Instant are session-only. Travel is continuous. Idle, sprint and attack use four directions.
Walk uses games/stormwalker/walk32/Walk-01.png through Walk-08.png clockwise from east. Each sheet has four rows of six intact 256px poses. Render at 96px with the existing pivot. Targets are spaced at 11.25°, but the artwork is approximate. Review via Tune → Turn timing → Angle.
Keep the old eight directions as a fallback if a sheet fails to load. walkHeading selects the actual row, while walkFacing still identifies the nearest eight-way button.
Phase 1 alone uses the idle-based redraw for review. Frames 2–6 retain their previous artwork. The idle asset is the design reference and stays unchanged.
Check phase 6 → 1 → 2 in motion with Dan before extending the redraw. Keep the 96px pivot and retain every unrequested cell pixel-for-pixel.
The previous full cycle is in commit 7a180f0a4f7f1214e64f2585fc74bba11ffef6ac.
Bump both the walk.js and Walk-0N.png queries in v52.html when updating art. Update the resource check in mobile.py too.
Check all 192 silhouettes on contrasting backgrounds and review foot contacts, raised knees and arm swing in motion with Dan.
Preview bash src/run-tests.sh --plan and run without --plan. Walk and touch changes use the mobile check. Shared tuning also needs publish. Judge movement feel on a real phone.
