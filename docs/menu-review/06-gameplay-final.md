# 06 Gameplay director, final word (menu review, round 3)

This answers `05-creative-round2.md` and `03-creative-reply.md`, both read whole. Dan's word for this round: "I don't want to guide anything, ask them until they come to a decision." So nothing below is left for Dan. Every point ends in one decision I would build. Where I still differ from the creative director, I give my final position and the smallest concession I accept.

Every new number was checked in the code (`src/world/`, branch `menu-review`) or measured: the kept walk logged against the real clock in the built game at 390 x 844, and the item bags in `itemduelsim.py` (a copy of `src/duelsim.py` with the bag wired in; mash bot, party 2:8, 1:7, 1:6; 150 fights per rival, about plus or minus 4 points). Nothing in the game, the tests, the snapshots or the other docs was changed.

## The open points

### 1. Today's keep without a trip home: AGREE (their trail), with four build rules

I drop my "Gone home today" row. Their trail is better than both earlier versions, and the numbers are why.

**Why the 3 s "Walk with" of `03` could not work as written.** Measured with every slot full (real clock): the glow gathers 0 to 5.03 s, takes the critter's shape at 5.03 s, walks beside you from 5.45 s to 8.44 s (2.99 s, `KW_WITH_S` = 3), then turns home for at most 2.4 s (`KW_LEAVE_S`, `action.js:275`). So the window was 3 s, in the middle of a field where the Quick attack button sits about 28 px above the action button. Worse, with Reduce motion on, the keep plays only the name for 1.5 s (`keptWalker`, `action.js:276-278`; logged 5.05 to 6.56 s) and never walks beside you, so the button would never appear. A miss meant the Lab trip (8 taps, about 50 tiles from Frosthold). Their trail removes the clock: the keep waits as long as you stay on the map.

**What I would build:**
- A full-slot keep does not turn home. It follows behind your walkers until the map changes. The code already drops the kept walkers on any map change (`KW = []`, `action.js:445`), and the critter is already in the basket in the save, so leaving needs no new save path.
- **The button appears only while you stand still**, and names the trailing keep nearest to you. Standing is the game's one verb (`WORLD.moving()`, already read in `action.js:444`), the trailing keeps settle around you when you stop, and you step to the one you want. It is hidden while a wild critter is fighting you and in duels, so a blow never becomes a swap. Talking, posts, signs and gates win the button over it.
- **Cap: two trailing keeps.** A third keep sends the oldest home with the leave walk. Reason: with three walkers and four trailing keeps, seven critters follow you on a 12-tile-wide screen (390 px at 32 px tiles), and since you choose by standing near one, more than two is hard to reach. My smallest concession: three.
- **Reduce motion:** the keep skips the shape and the name rise and joins the trail at once.

One tap swaps it with the last walker in your order, as they wrote, and that walker joins the trail. Nothing absent shows in the pocket.

### 2. Growing: AGREE (their `05` version), with one rule for the missing confirm

Agreed as written: the name stays, "Grow" in ink only when the essence suffices (15, then 60, `base.js:838`), no number, a walker grows beside you over about 1.5 s of standing (moving pauses it), a sleeper at the basket, the `keep` sound (`game.js:296`), Reduce motion shows the change only. I withdraw my "You have 41." and "Needs 60".

**My one rule, which replaces the confirm:** the essence is spent when the motes land, not on the tap. If you leave the map or open the pocket before they land, nothing is spent and nothing grows. A 60-essence mis-tap is more than a day's essence (about 50 a day, measured in `04`), and this makes it cost nothing, with no second tap. Where growing happens: on the page for a walker, at the basket for a sleeper. No basket-only version.

### 3. Letting go: AGREE

The guard ("Keep it" stays in place, "Let it go?" moves, counts only after 0.4 s; two taps 60 to 250 ms apart released every time in my round 1), the walk-off with the leave walk (at most 2.4 s at 76.8 px/s, about 5.8 tiles), the last walker and the last critter "stay with you", the party never empty (today `lead` falls back to `caught[0]`, `app.js:1664-1668`), and 2 essence only for a critter kept on an earlier day (`d` in `keptMemo`, `app.js:112`; no `d` pays as now). The farm it closes was up to 40 a day.

One build note: `sendHome` ignores Reduce motion (`calm: false`, `action.js:281`). With Reduce motion on, the walk-off is the name fading in place.

### 4. The keepers' help: AGREE per day, per keeper, with one cap on the city items

Per day, not per visit: agreed. Per visit is unlimited help by walking out and in.

**The cap I add.** Per keeper means three city keepers in one day each give their city item (`CITY_ITEM`, `data.js:119`: Mossleaf Remedy at Mossbrook, Frost Ward at Frosthold, Whetstone at Cinderport). Measured, the bag a player then carries into a fight:

| Bag | Glacia | Blaze | Marlo |
|---|---|---|---|
| Empty | 38% | 37% | 9% |
| 2 Potions, 1 Super (the need) | 64% | 57% | 23% |
| need + Mossleaf Remedy | 61% | 57% | 20% |
| need + Frost Ward | 73% | 67% | 35% |
| need + Whetstone | 84% | 72% | 35% |
| need + Ward + Whetstone | 85% | 80% | 63% |
| need + Ward + Whetstone + Remedy | 92% | 80% | 59% |
| Today, free without limit (round 1) | | | 83% |

**Decision:** "Take what you need" fills to 2 Potions, 1 Super Potion and one city item in total. The keeper offers her own item only when you carry no Ward and no Whetstone. That keeps Marlo at 35% at most, not 59 to 63%. Already full: "You have what you need."

**Smallest concession:** count only the Ward and the Whetstone toward the cap (one of the two), and let the Remedy stack. It measured nothing above the need alone (61/57/20 against 64/57/23, inside the noise).

### 5. The shelf at Home from four fires: AGREE, with the same need on it

Today `shelfTick` tops the bag up to 3 Potions on the day's first load (`app.js:556-558`). Measured: 3 Potions give 55/46/19. The need (2 Potions, 1 Super) gives 64/57/23.

**Decision:** the shelf holds 2 Potions and 1 Super Potion each morning, drawn as jars, taken in one tap, filling to the need (not adding), and nothing fills until you take them. No city items at Home; the city keepers only talk from four fires.

**Smallest concession:** keep 3 Potions on the shelf (about 9, 11 and 4 points lower).

### 6. The wick: AGREE (the button, no dialog), with a longer window

I drop the dialog. But "while a short glow fades within 2 tiles" is a 0.8 s window (`FADE_S`, `action.js:226`), and the fade only starts when you come within 1.2 tiles of a ready short glow (`action.js:256`). Walking at 4.2 tiles a second you cross from 2 tiles to 1.2 tiles in about 0.2 s, so the button would live about 1 s, and only after the glow is already going out.

**Decision:** "Trim the wick" shows while you hold a wick and a short glow is within 2 tiles in any phase: gathering (5 s), ready (10 s) or fading (0.8 s). Same one tap, same result: the glow holds and stays ready. Under the lantern in the pocket, the line stays.

**Smallest concession:** from the moment the short glow is ready (up to 10.8 s), not during the gather.

### 7. The water catch on the bank: AGREE, with their condition

No knock-down look: the critter rises with the line and lands in the gather phase with no health bar, no hit burst. `keepDemo` (`action.js:614`) spawns it already down, so the bank version needs its own draw flag. Odds, lure, charm and returns are rolled before it lands. Casting stops spending the 40 free sightings (`FREE_SIGHTINGS`, `data.js:87`; `game.js:101-106`); only a keep costs light, as in the grass. I measured 6.6 to 8 s from cast to kept in `04`.

**Decision on the order:** build it once, as the bank gather. The step 1 card through `actKeep` is folded in (level, slot and `actKeep` are the same code either way), so there is no card page to build and then remove.

### 8. Everything they settled in passing: AGREE

- The portrait is dim and does nothing in a duel. Duels lasted 18 to 44 s across all the sims.
- Back: one history entry per open overlay; `popstate` closes the top one, in the order dialog, page, panel, map, Save, pocket. In the world with nothing open, Back leaves the game as now.
- The book: newest first, a "by when / by kind" switch, the eight type marks as 44 px jumps in "by kind", the scroll position kept (60 kept = 8.9 screens).
- The basket: "Walk with you" never grey; when full it turns the walkers' buttons into "Sleep here" for one choice.
- Item marks with counts under the lantern, names in the screen-reader text.
- Old pouch critters into the basket at Lv 1 with the "new" mark; the pouch card goes.
- "Let it go?" and "Go home?" as the armed words.
- A down walker: the placeholder pose (sprite on its side, faded, bar empty). The health data is there: `ACT.hero` and `ACT.benchList()` give health out of duels and while the pocket is open (measured in `r3.py`).
- Health bar and "Lv 7" on each walker row.
- Settings on its own page; the fires' four marks over Home's door (`pxworld.js:412`); each region's map card already says whose fire is kept (`app.js:149`).
- The Tide Lure: from four fires a keeper sells only what was never help (outside `HELP_ITEMS`, `app.js:529`), so Marina keeps it.
- Ward and Whetstone used only when the rival's level is at or above the lead's.
- The second memory line: built last, an optional save field that defaults to empty.
- Button order on a walker row: their `05` order, Page, First, Go home, with the First column left empty on the lead so the columns line up.

## Corrections to their proposed list (05, section 3)

Their 22 items stand, with these changes:
- **Item 1:** "one city item in total" (point 4 above), and the sim numbers above as the check.
- **Item 6:** one build, the bank gather, no step 1 card.
- **Item 7:** the essence is spent when the motes land; leaving or opening the pocket first spends nothing.
- **Item 11:** the button only while you stand still, never during a fight, a cap of two trailing keeps, Reduce motion joins the trail at once.
- **Item 14:** "Trim the wick" while a short glow is within 2 tiles in any phase.
- **Item 19:** the shelf holds 2 Potions and 1 Super Potion, filling to the need.

## Where we still differ

Only three numbers, each with my concession:
- Trailing keeps: I build two; I accept three; not four.
- City items from the keepers: one in total; I accept one of Ward or Whetstone with the Remedy free.
- The wick's window: any phase of a short glow within 2 tiles; I accept from ready on; not the 0.8 s fade alone.

## Not judgeable from here

- Whether a thumb finds "Walk with <name>" when standing, and whether two trailing keeps read as company or clutter on a phone.
- Feel, tempo and motion: the grow stay, the walk-off, the 0.4 s guard, the bank landing. Each must be logged over real time when built.
- Any sound.
- The sims use the mash bot (it never dodges), so the win rates are a floor, not a player's numbers.
