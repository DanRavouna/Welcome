# Stormwalker
Edit src/stormwalker/v52.html and extras.html, then run node src/stormwalker/build.cjs and commit games/stormwalker/index.html with the sources.
Walk and sprint use independent 1–400 px/s controls on keyboard and touch. Older saves fall back to 83 and 196. Animation advances with distance.
Keep games/stormwalker/settings.js, defaults.json and src/stormwalker/publish.cjs aligned. Only the owner's confirmed GitHub issue changes shared defaults.
Dan requires each animation frame to be drawn individually. Never mix parts from different frames, mirror, or interpolate poses. games/stormwalker/walk.js stores 24 independent pixel drawings in SE, SW, NE, NW order. Keep the 96px pivots and six phases aligned. Travel is continuous, walk facing uses 45° sectors, and idle, sprint and attack use four directions.
The approved redraws use the last NE revision. Keep whole drawings in sheet order, top row then bottom row. Do not repaint faces or limbs in code. Inspect at native size and enlarged, and bump the walk.js query in v52.html on sprite updates.
Preview bash src/run-tests.sh --plan and run without --plan. Walk and touch changes use the mobile check. Shared tuning also needs publish. Judge movement feel on a real phone.
