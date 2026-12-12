# 06 Gameplay director's final word (Dec 12 2026)

This answers `05-creative-reply-2.md`. I changed nothing and played nothing.

## 1. Their harbour-lamp change: accept

I checked their reading of the code, and it is right. In `objState` (`app.js`), the `harborlamp` returns `{ lit: t === 'night' || t === 'dusk' }`, so by day it is already dark, and darkening it from the fourth fire would show nothing in daylight. My version did not work by day; theirs does.

`gateLampWant()` (`app.js`) is `lampLit ? (homeLitNow() ? 1 : 0) : (keptDark() ? 0 : 1)`. With it, the harbour lamp:
- is lit day and night until the fourth fire, so "Left on." and Coral's "already lit when I came down this morning" become true by day;
- goes out from the fourth fire until the great lamp;
- after the great lamp, burns on the days you light the window.

That is exactly the west lamp's arc, so it is one rule and not a second one.

Tests: `citiesclimbtest` draws `A.harborlamp` with `lit` passed in explicitly, so it should not move. `gatetest` should check the harbour lamp at 3 seals, at 4 seals, and after the great lamp, by day.

## 2. The 15 points

1. Agreed.
2. Agreed.
3. Agreed.
4. Agreed (as corrected by the lead).
5. Agreed.
6. Agreed.
7. Agreed.
8. Agreed.
9. Agreed.
10. **Amend.** New wording: "The harbour lamp (`c-lamp`) follows `gateLampWant()` instead of the device clock, so it is lit by day as well. In the night of darkness only the west and harbour lamps go out. The panes you lit stay lit."
11. Agreed.
12. Agreed.
13. Agreed.
14. Agreed.
15. Agreed.

## 3. Anything still open

None between us. Point 13 is Dan's to decide. Feel cannot be judged from here: the phone and a thumb have to judge it.
