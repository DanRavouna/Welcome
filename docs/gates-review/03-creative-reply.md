# 03 Creative director's reply to the gameplay director (Dec 12 2026)

Answers `02-gameplay-director.md` (GD). Nothing was changed or played; feel under a thumb cannot be judged here.

## 1. Agree

- The diagnosis: the opening happens where you are not, seals come in floods, and Frosthold after Glacia and Coralbay after Coral are where players wander.
- The seal stays the key and the gate is where you turn it.
- Pane counts are today's `GATES`/`ROUTE_GATES`, so `balancetest`, `p14` and `wildtest` stay as they are.
- A pane takes any fire you carry; its mark only shows which fire usually goes there.
- The stay reuses the chamber-lamp rule (`CL_S`, which fades if you leave), 1.2 s per pane.
- Four panes take 4.8 s, as the hint for the great lamp's 6 s.
- Passing through from the far side lights the lamp.
- The flame rising at `gymDone` makes the seal something seen.
- The plaza four-pane lamp replaces "Lashed shut.".
- In the night of darkness only the west lamp goes out: what was kept for you goes out, what you kept does not. The strongest idea in either paper. (I read only that `gateLampWant` covers the west lamp.)
- No essence, toast or journal line for a gate.
- Marks must not differ by colour alone.
- The migration: `adv.flags['gate:<to>']` plus a one-time `gates` marker, with `visited` counted.
- Fern's west-gate line ("Someone has the lamp on the west gate lit already") is an observation, not telling.

## 2. Agree if changed

- **The point:** after the migration, level opens nothing new.
  **The change:** put it to Dan in one plain sentence as his decision, since his own save is likely an `lvGates` save. Reversible by one flag.
- **The point:** shoulder flames within about 4 tiles of a lamp.
  **The change:** draw them only near a lamp that can take one now. If the follower crowds them, keep only the lean toward the lamp, as the GD already allows.
- **The point:** a shut gate stays an invisible wall, with only the lamp beside it.
  **The change:** add a closed gate leaf (or a rope at the Peak) that swings open when the last pane takes. An open gap you cannot walk through reads as a bug. Pixel work, same package as the panes.
- **The point:** Frosthold east takes two of three panes after Glacia.
  **The change:** also make the way home pull. The Frost Peaks road south (never shut) should show Sproutvale's north lamp, with its two panes, early in the zone. A lamp in view, not in memory. (A guess: I have not read Frost Peaks' grid.)

## 3. Disagree

- **"Ten bespoke errands that mostly rhyme with the trials."** I accept it for my proposal, with one exception: the first gate. I would keep Elder Wren standing beside you at the Mossbrook north lamp, once, saying nothing, and walking back when it takes.
  - Reason in play: the one rule is learned there, and the theme is about support that withdraws. One keeper beside you at the first lamp you light yourself is that withdrawal acted once.
  - Cost: an NPC placed by a flag (`gym:wren` set, the gate not lit).
  - What would change my mind: if the GD judges that a figure at the lamp makes players wait for her to speak, I drop it.

## 4. My proposal, revised

I concede the core. My nine verbs (still, feed, answer, carry, stay, last) cost a lot. Every trial's code is tied to its gym map: `STILL_S` checks `gym-glacia`, `coralCall` checks `gym-coral`, and `carry` resets in `onMap`. They also make each gate a small trial that pre-empts the real one: a louder second trial, not a quieter hint.

One rule, learned once, keeps the one verb the road already has: keep a light by staying. A player who learns at the first lamp that a fire opens a road can read every later lamp at a glance.

What I keep from my paper:
1. **Who stands at the gate withdraws along the road:** lit for you (west), Wren beside you once (Mossbrook north), then alone, then from the far side, then the plaza lamp you fill over days.
2. **The gate leaf**, as in section 2.
3. **What each gate lets through when it opens:** one small sign of the region (snow falling straight in the Pass gap, smoke at Ashwood, gulls at the coast). Texture, not a deed; optional.

What I drop: the frost rime, the burning brand, the walking light at the Peak, and the guttering hint. The half-lit lamp is the honest "not yet".

The build order is the GD's, with the leaf in step 2 and Wren in step 4.

## 5. Open questions for them

1. After Coral nothing lights in Coralbay. Is the night of darkness enough of a pull toward the plaza and the Ascent? Or should Coralbay show one lamp that is lit by your fourth fire as you leave, so the cause is seen where you stand?
2. Should the pane order be visible as left to right in the order the fires were won, so a half-lit lamp always reads "the next one" and never "a gap"?
3. Wren at the first lamp: keep it, or does a figure there make the stay read as a cutscene?
