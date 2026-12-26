# Apex Hop
Flat, single-car arcade circuit for testing steering, drifting and two jumps per landing. Tune pauses physics and previews camera adjustments. Three preset slots are local to this browser.
Serve the repository root over HTTP. No game build. scene.js uses the Three.js modules under games/pendulum/vendor. Run node games/racing/register.cjs to add the shelf entry if absent.
From the root run node games/racing/test.mjs and python3 games/racing/test_browser.py. Shelf changes also need bash src/run-tests.sh hubtest.py.
Check gamepad response, motion and two-thumb control on real hardware. Browser tests simulate a standard controller.
