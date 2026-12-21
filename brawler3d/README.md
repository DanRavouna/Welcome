# Brawler3D: engine test bed

An original 3D side-scrolling beat-'em-up engine for testing 3D characters and animations.
Side-on belt-scroller camera, real 3D bodies, real depth lanes (x = along the stage, z = depth lane, y = jump height).
Contains no code or assets from any commercial game.

Run: serve the repo root (`python3 -m http.server 8765`) and open `/brawler3d/index.html`. Test: `node brawler3d/test.js`.

## Replace a character
- **Page:** "Characters" button, pick a slot (hero / grunt / brute), choose a `.glb`, or drag one onto the page.
- **URL:** `?hero=models/me.glb&grunt=models/x.glb`. **Data:** `"modelUrl"` in `characters.json`.
- The model is scaled to the slot's `height` (m), feet put on the floor. Set `faceYaw` (0/90/180/270) if it does not face +Z.
- Root-bone x/z movement in clips is pinned in place; the game moves the character. Use rigged `.glb` with embedded animations.
- Clips are matched to actions by name (`idle walk jump punch1 punch2 punch3 kick jumpkick special hurt down getup dead`).
  Clips named generically (e.g. Mixamo's "mixamo.com") need mapping by hand in the panel, or `"clips": {"idle": "MyClip"}` in `characters.json`.
  A missing action falls back (e.g. `punch2` to `punch1`). Clips are stretched to the move's timing in `characters.json`, so gameplay never depends on clip length.

## Data
`characters.json`: stats, `moves` (damage, start/active/end seconds, reach, depth tolerance, knockback), enemy `ai`, stage `waves`.

## Limits
Not built: sound, grabs/throws, weapons, items, 2-player, gamepad, touch, multiple stages. `.gltf` with external files is not supported (use `.glb`).
Feel and animation timing have only been checked by assertions and screenshots, not played by a person.
