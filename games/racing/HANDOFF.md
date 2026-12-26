# Apex Hop
Pine Circuit and the Möbius Strip are single-car arcade circuits for testing steering, drifting and two jumps per landing. Tune pauses physics and previews camera adjustments. Three preset slots are local to this browser.
Serve the repository root over HTTP. No game build. scene.js uses the Three.js modules under games/pendulum/vendor. Run node games/racing/register.cjs to add the shelf entry if absent.
From the root run node games/racing/test.mjs and python3 games/racing/test_browser.py. Shelf changes also need bash src/run-tests.sh hubtest.py.
Check gamepad response, motion and two-thumb control on real hardware. Browser tests simulate a standard controller.

Choose tracks in Tune or open ?level=mobius. Pine stays the default. Save tuning before changing tracks.
On the strip, x is lateral offset, -z is unwrapped distance and y is height above the surface. ribbon.js supplies the frame and distance scale. Two revolutions form one lap.
Contact is locked at rest. Adhesion adds downward acceleration only on descent, preserving jump height. Check both turns, including inverted landings, when changing the frame.

Möbius followCurve defaults on for old presets. Off transports heading and momentum across the tangent plane without steering into bends. Camera smoothing excludes that coordinate change.
Grip redirects speed and adhesion ramps up on descent. Keep the forward-axis and acceleration tests on both sides of the strip.
Tune keeps Save Preset visible. The last saved local slot restores all sliders and the checkbox at startup. Check legacy and manual slots with test_browser.py.

Assisted Möbius steering changes lateral velocity only. The nose and camera follow the road tangent. Neutral input must clear lateral motion on the first step and hold the current offset through jumps and seams.
The drift button widens assisted lane changes. Rail contact blocks lateral travel without bounce. Keep free yaw and momentum in manual mode.
Regression checks cover both lane directions over a lap and simulated stick release inside the dead zone.
