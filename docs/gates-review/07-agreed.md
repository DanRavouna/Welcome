# 07 The shut gates: what both directors agree on (Dec 12 2026)

Dan's note: "blocked path should have some quest to unlock them instead of just blocking the way until we reach a level."
The exchange: `01` creative proposal, `02` gameplay proposal, `03` creative reply, `04` gameplay reply, `05` creative's second reply, `06` gameplay's final word.
This list holds only the points both directors signed: the 15 points of `05`, with point 10 in `06`'s wording and point 4 in the lead's correction.
Nothing here is built yet.

**Meaning:** a road opens when you bring it a fire you were trusted with; only the first one is lit for you.

1. **The seal stays the key.** A lamp has as many panes as `GATES` / `ROUTE_GATES` say, and those tables are unchanged. The trials remain the only source of fire, so no fire can be skipped.
2. **A pane takes any fire you hold** after a 1.2 s stay beside the lamp (the chamber-lamp rule: it fades if you leave). Lit panes are saved, so a half-lit lamp waits for you.
3. **Panes fill from the left,** each with its fire's colour and mark (leaf, flake, flame, shell). The marks never differ by colour alone, and each gym emblem gets the same mark.
4. **The flame rises from the trial** at `gymDone`. Your fires show as small flames at your shoulder only near a lamp that can take one, and they lean toward it. If they crowd the follower, keep only the leaning flame.
5. **Passing through a gate from its far side lights its lamp.**
6. **Every gate lamp is drawn on both sides of its gap,** with one shared state.
7. **A shut gate has a closed leaf** (a rope at Vigil Peak). It opens on the last pane, or in the very frame you arrive from the far side.
8. **Elder Wren stands at the first lamp** (Highland Pass) as a silent figure, clear of the gap. She never takes your control, and walks back to her garden when the lamp takes.
9. **The four-pane lamp in Sproutvale's plaza replaces "Lashed shut."** The Cold Ascent's lamp also has four panes.
10. **The harbour lamp (`c-lamp`) follows `gateLampWant()`** instead of the device clock, so it is lit by day as well. In the night of darkness only the west and harbour lamps go out; the panes you lit stay lit. This is what pulls you out of Coralbay after Coral. A new lamp at Coralbay's north exit is the fallback, decided by watching one player.
11. **Gates give nothing else and say nothing:** no essence, toast, journal line, favour or daily for any gate. No gate closes again or waits for the device's night.
12. **Old saves:** `gate:<to>` flags plus a one-time marker. Every gate open now, and every gate whose far side is in `visited`, is written as lit. Nobody loses a road.
13. **Whether level still opens new gates on old saves** is for Dan to decide, as one sentence, reversible by one flag.
14. **Optional, built last:** a small sign of the region comes through each opening gate.
15. **Build order:**
    1. `gateLit`, the flags and the migration.
    2. The pane art, the marks and the gate leaf.
    3. The stay.
    4. The trial flame, the shoulder flames and Wren.
    5. Lighting by passing through.
    6. The plaza and Ascent four-pane lamps.
    7. The night-of-darkness change.
    8. `gatetest`, run over real time, then the full suite.

**Cannot be judged from here:** whether a 3 px mark reads on a phone; whether a half-lit lamp reads as "one more" rather than "broken"; how a 1.2 s pane feels; how long the walk home after Glacia feels.
