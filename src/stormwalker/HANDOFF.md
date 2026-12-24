# Stormwalker
Edit src/stormwalker/v52.html and extras.html, then run node src/stormwalker/build.cjs and commit games/stormwalker/index.html with the sources.
Walk and sprint use independent 1–400 px/s controls on keyboard and touch. Older saves fall back to 83 and 196. Animation advances with distance.
Keep games/stormwalker/settings.js, defaults.json and src/stormwalker/publish.cjs aligned. Only the owner's confirmed GitHub issue changes shared defaults.
Dan requires each animation frame to be drawn individually. Never mix, mirror or interpolate source drawings. Play each walk cycle exactly as drawn. Never blend its phases, even at fractional travel. Only the displayed heading may step through neighboring rows. walkTurn in v52.html takes the shortest path, clockwise on ties. Keep movement, phase and combat independent. Smooth defaults to 40/80/160 ms for 45/90/180 degrees, with the midpoint for 135. Turn timing and Instant are session-only. Travel is continuous. Idle, sprint and attack use four directions.
Walk uses games/stormwalker/walk32/Walk-01.png through Walk-08.png clockwise from east. Each sheet has four rows of six intact 256px poses. Render at 96px with the existing pivot. Targets are spaced at 11.25°, but the artwork is approximate. Review via Tune → Turn timing → Angle.
Keep the old eight directions as a fallback if a sheet fails to load. walkHeading selects the actual row, while walkFacing still identifies the nearest eight-way button.
Phase 1 keeps all 32 approved turnaround drawings. The right-facing cycle sets the low passing feet and restrained arm swing for phases 2–6.
Keep those 37 approved drawings intact when revising the other 155. Pack whole poses in sequence with transparent margins and the existing 96px pivot.
Review diagonal hair and foot placement at game size and in motion before the next art update.
Bump both the walk.js and Walk-0N.png queries in v52.html when updating art. Update the resource check in mobile.py too.
Check all 192 silhouettes on contrasting backgrounds and review foot contacts, raised knees and arm swing in motion with Dan.
Preview bash src/run-tests.sh --plan and run without --plan. Walk and touch changes use the mobile check. Shared tuning also needs publish. Judge movement feel on a real phone.
