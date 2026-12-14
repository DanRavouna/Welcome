# 05 Creative director's second reply (Dec 12 2026)

Answers `04-gameplay-reply.md`. Nothing was changed or played.

## 1. Accept or reject their conditions

- **Gate leaf:** I accept. It draws only, and it opens in the frame you arrive from the far side.
- **Wren:** I accept all four changes: a figure, on the far side of the lamp, with no lock, already there as you leave the hall.

## 2. The Coralbay pull

I accept theirs, with one change. Today the harbour lamp follows the device clock only: `objState` returns `{ lit: t === 'night' || t === 'dusk' }` for `harborlamp`. By day it is already dark, so darkening it from the fourth fire would show nothing.

**The change:** the harbour lamp's state becomes `gateLampWant()`, the west lamp's rule. It is lit day and night unless `keptDark()`; after the great lamp, it is lit on the days you light the window. "Left on." becomes true in daylight, as a hint that mirrors the west gate. It goes out as you leave Coral's hall with the fourth fire. My north-exit lamp stays as the fallback, decided by watching one player.

## 3. The final agreed list

1. The seal stays the key. Panes per lamp follow `GATES`/`ROUTE_GATES`, which are unchanged.
2. A pane takes any fire you hold through a 1.2 s stay (the chamber rule). Lit panes are saved.
3. Panes fill from the left, with the fire's colour and mark. The marks never differ by colour alone, and the gym emblem gets the same mark.
4. The flame rises at `gymDone`. Shoulder flames show only near a lamp that can take one, and lean toward it; if they crowd the follower, keep only the leaning flame (the cheaper cue). *(Wording corrected by the lead to match `02` and `04`.)*
5. Passing through from the far side lights the lamp.
6. Every gate lamp is drawn on both sides of its gap, with one state.
7. A closed leaf (a rope at the Peak) opens on the last pane, or in the frame you arrive.
8. Wren stands as a figure at the first lamp and walks back when it takes.
9. The plaza four-pane lamp replaces "Lashed shut."; the Ascent also has four panes.
10. In the night of darkness only the west and harbour lamps go out (`gateLampWant()`). The panes you lit stay lit.
11. No essence, toast, journal line, favour or daily for any gate. No gate re-closes or waits for the device's night.
12. Migration: `gate:<to>` flags plus a one-time marker. Every gate open now, or with its far side in `visited`, is written as lit.
13. Whether level still opens gates on old saves goes to Dan as one sentence, reversible by one flag.
14. A small sign of the region comes through each opening gate: optional, built last.
15. Build order: the GD's, with the leaf in step 2 and Wren in step 4. Then `gatetest` over real time, and the full suite.

## 4. Anything still open

None between us. Dan decides the level rule. Feel cannot be judged from here.
