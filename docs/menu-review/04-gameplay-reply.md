# 04 Gameplay director: reply to the creative director's menu review (round 1)

This answers `01-creative-director.md` point by point. My own review is `02-gameplay-director.md`.

Dan's rule for this exchange: only what both of us agree on goes forward.

I checked each piece of their evidence in the code (`src/world/`, branch `menu-review`) and looked at their screenshots. New numbers come from play scripts and sims in `/tmp/claude-0/s/031466073274/scratchpad/menu-review/gameplay/` (`r1.py`, `s20.py`, and `itemduelsim.py`, a copy of `src/duelsim.py` that gives the duel a bag; raw output in `itemsim.txt`). Duel rates are the `mash` bot, party `2:8,1:7,1:6`, 150 fights a row, good to about ±4 points.

Nothing in the game, the tests, the snapshots or other docs was changed.

## 1. Answers to their questions

### Q1. The water: can a cast end in the same gather as a keep in the grass, at today's price and odds?

**Yes, and it is the better fix for both our findings (their B2, my B7).** What the code already has:
- `spawnOne(e, far, elem, rare, at)` (`action.js:132`) can put a critter on a given cell. The gather, the ready glow, the price check and the fade are the same code for every downed critter (`stepDown`, `action.js:252-268`). A cast needs one small new entry: place the chosen critter on the bank cell at your feet, already down, with `forceKeep`, the way `ACT.keepDemo` does (`action.js:614`).
- **Odds stay as they are**, because the critter is chosen before it lands: 70% Tide, else the water's own types; one cast in three returns a critter you let go; the lure picks a kind you have not kept; the charm sets rare odds (`app.js:30-38`, `1614-1618`). Only the landing changes.
- **Price**: a keep in the grass and a keep from the card both cost `KEEP_COST` by rarity (1, 1, 2, 4; `data.js:89`), shiny free. Same price.
- **Level**: today a water keep is level 1 and never walks with you (`base.js:1070-1077`). Through `actKeep` (`game.js:288-297`) it takes the level `H.foe` rolls inside the region's band and joins a free walker slot, like every other keep.
- **Tempo**: today a cast is 0.9 to 2.4 s to the bite, 0.65 s to the card, then a tap (`app.js:1609-1620`). Landed, it is the bite, then the 5 s gather (`GATHER_S`, `action.js:226`): **about 6.6 to 8 s from cast to kept, with no tap**. Walking more than 1.2 tiles away (`PICK_R`) refuses it; a ready glow fades after 10 s (`READY_S`).
- **One rule to drop**: a cast is the last thing that still spends "sightings" (40 free a day, then one light a cast; `game.js:101-106`, `data.js:87`). The hunt stopped counting them. With the bank gather, a cast is free and only a keep costs light, as in the grass. When the light cannot pay, the glow fades at your feet as any other does (`action.js:255-256`).

So: the bank gather, built now. The fallback card is not needed. Size: SMALL to MEDIUM (one ACT entry, `fish` calls it, the card path is left for old pouch saves only). Tests: `fishtest`, `keeptest`, `raregrasstest` (the patch rule must not count a landed catch), and a real-time log of cast, bite, gather and keep.

### Q2. Growing at the basket as a stay that draws essence silently: does it still work as the main sink after the fourth fire? Must the price be seen?

**The amounts are unchanged by where it happens, so it stays the main sink.** After the fourth fire:
- Growing costs 15, then 60 (`base.js:838`): 75 a critter, 225 for three walkers. An engaged player earns about 49 to 52 essence a day over 30 days (`06-income-and-items.md`, 3.1; Mom's table stops at four fires, about 6 a day less).
- The other sink, trimming a post, is 3 essence a week a post (`TRIM_E = 3`, `TRIM_DAYS = 7`, `app.js:842`). There are 44 post lamps in the world, 31 of them not lit by others (`r1.py`). Trimming all of them every week is at most about 13 essence a day.
- So growth holds about 4 days of income for the three walkers, and much more for a player who grows the book. It remains the main sink.

**Where it happens is the problem, not the price.** At the basket only, growing a walker after a lost duel in Frosthold is the trip home I measured in `02` F1: 8 taps and about 50 tiles to the basket, then back. Today it is 3 taps anywhere. Growth is the cheapest strength in the game (+20% to every stat at stage 2, +40% at stage 3, `base.js:175`), so hiding it behind a trip makes the player weaker exactly when they need it.

**The price need not be a number, but the player must know whether it will work before trying.** A stay that "stirs and settles back" when short teaches the price by failure, and at the basket each failure costs a trip. My proposal, merged in §3.6: "Grow" in ink appears on a page only when the essence suffices (no number); nothing shows otherwise.

### Q3. Is the 2 essence for letting go still needed? Road or Lab only?

**The 2 essence is not needed for the economy, but as built it is a farm.**
- 2 essence is about 4% of a day's income (about 50). Nobody needs it.
- But nothing stops keep-then-let-go. A Common keep costs 1 light (`data.js:89`) and letting it go pays 2 (`base.js:837`). With 20 lights a day that is up to 40 essence a day, and the player who keeps everything already keeps about 16.5 a day (`06`, 3.3): about 33 a day, **+65% on top of a normal day**, from list deletions. A critter let go also comes back one spawn in three on its home zone (`app.js:1673`), so the same critter can be kept and let go again.
- Dan decided the 2 essence stays, silently. Keep it, and close the farm: **pay it only for a critter kept on an earlier day.** The keep's date is already saved (`d` in the keep memory, `app.js:112`); a critter with no date (older saves) pays as now. SMALL.

**Road or Lab.** Away from home a player can only reach their walkers' pages once the "Collection" link goes (their B1, my F6). So on the road, letting go only ever touches a walker. Measured: 4 taps on the road, 3 taps plus a walk at home. I would keep it possible on the road, because it plays the meaning better there: the critter walks off toward where it was kept (their B4). The guards in §3.1 are what makes it safe.

### Q4. At what collection size does a player need sorting?

Measured book height at 390 x 844 (`s20.py`, `s10.py`): **10 kept = 1.9 screens, 20 = 3.3, 30 = 4.7, 60 = 8.9.** A player who keeps everything reaches 20 on day 2 and 60 by about day 4 (16.5 keeps a day, `06`, 3.3); a collector has 48 species by day 4 or 5. So the need starts on day 2 for nearly everyone.

What the player does in the book, and what each needs:
- **Read the newest keep** (the "new" mark). Needs newest first, which is "by when".
- **Find one critter they remember by its kind.** Needs "by kind" and a way to jump: with 60 kept, each kind is about a screen.
- **Choose who walks.** That is the basket's job, not the book's (sorted by level there, §3.2).

So I accept their limit of one "by kind / by when" switch at the bottom, with one addition: in "by kind", a single row of the 8 type marks at the top of the list that jumps to that kind (8 marks x 44 px = 352 px, fits 390 with the gutters). Name, rarity, shiny-only and the counts go. "By when" opens newest first.

### Q5. Items with no words: does a player need to know what a Ward or a Whetstone does before buying? Should they keep being used for you?

**One keeper's sentence is enough, if it says the two things a player acts on: what it does, and that it works when someone fights you.** Every battle item acts only in duels with people (`action.js:338`, `403`); wild fights never use them. A player who buys a Ward for the grass wastes 5 essence and learns nothing. Measured value of each (`itemsim.txt`):

| Bag | Glacia | Blaze | Captain Marlo |
|---|---|---|---|
| empty | 38% | 37% | 9% |
| 1 Ward | 55% | 37% | 21% |
| 1 Whetstone | 63% | 53% | 19% |
| 2 Potions, 1 Super | 64% | 57% | 23% |
| 2 Potions, 1 Super, 1 Ward | 73% | 67% | 35% |
| 2 Potions, 1 Super, 1 Whetstone | 84% | 72% | 35% |

A Ward or a Whetstone is worth 10 to 25 points in a hard duel. That is worth one plain sentence in the keeper's voice, for example "For when someone you face hits hard." Their wording, my content.

**Used for you: yes, with one change.** Today a Ward and a Whetstone are spent at the start of the next duel, whatever it is (`action.js:403`). A rematch with a weak route trainer eats the Ward you bought for the keeper. Use them only when the rival's level is at or above the lead's. No tap, no menu, and they are there when it matters. SMALL.

### Q6. Essence on the page: is it a problem when a player wants to grow a critter?

**Yes, measured.** Today the page says "Evolve (−15)" and shows no essence (`game.js:392`, the book has no header). After one growth the next button greys to "Evolve (−60)" with no reason (`06-after-evolve.png`). Essence is visible only at a shop counter and in the Records header. Their B3 removes the header, and from four fires the shops only talk (`app.js:548`), so after both changes **essence is shown nowhere at all**.

That is fine if the player never has to decide with it. So the page must carry the decision instead of the number: "Grow" appears in ink when the essence suffices, and nothing appears otherwise (§3.6). That needs no number anywhere.

### Q7. The walker slots: show the count, or only a greyed "Walk with you"?

**No count, and no greyed button either.** Measured in the basket today: with every slot full, "Add" is greyed with no reason, and a swap is always Remove, then Add (`15-basket.png`, `app.js:497`). Two slots last only until trainer level 3 (`game.js:269`), which the model reaches on day 1 (`06`, 3.1), so the count is wrong for a short time and then never changes.

Proposal: a sleeper's "Walk with you" is never greyed. When every slot is full, tapping it turns the walkers' buttons into "Sleep here" for that one choice; tapping one swaps them. 2 taps, as today, with no dead end and no number. SMALL.

### Q8. Old pouch saves: held pouch critters kept silently, or offered once?

**Kept silently, into the basket with the "new" mark.** The pouch holds at most 8 (`game.js:285`), and only old saves have one; the HUD still shows a pouch button for them (`app.js:1740-1744`), which opens the old roll card. Offering them as glows at the Lab door would charge light and let unpaid ones fade, so a player could lose critters they already earned under the old rules. Eight free keeps once is less than half a day's light. They come in at level 1 (the pouch saved only seeds), count toward Fern's species pages, and the pouch button and card go. SMALL.

## 2. Verdicts, finding by finding

### B1. A critter's page and Fern's book are still the Dex, and the Dex follows you out of the house: AGREE, with a change

Evidence holds: the title is "Critter Lab" for every `dex` view (`game.js:388`), and "Collection" (`screen.html:44`) opens the full book anywhere (my `05-collection-away.png` in Frosthold). I also measured the page from the hands' side (`02` F5, F6): back is top-left (the hardest spot), back from a page goes to the world, and the book loses its place on back.

My change: the book keeps a way to find things at 60 kept (Q4: by when / by kind, plus the 8-mark jump row), and remembers its scroll position. Merged in §3.3.

### B2. The water gives you the oldest screen in the game: AGREE

Same finding as my B7. Their best option, the bank gather, works at today's price and odds (Q1). Merged in §3.4.

### B3. Settings live on a "Records" page of badges, titles and counters: AGREE

Measured: the pocket's "Settings" lands under "The four fires" (`app.js:100`, `21-settings-top.png`), and it is the only place outside a shop where essence and "20/20" show (my F8).

Removing the fires block costs the player nothing they need for play. Which keeper still waits, and where, is already on the map: each region's card reads "Glacia's fire: kept" or "not yet kept" (`app.js:149`), and the gates show one pane per fire. The four marks at Home are the creative director's call; I have no play need for a count.

### B4. Letting go is a list deletion, anywhere, even of the last critter: AGREE, merged with my B3

Their walk-off and "It stays with you" for the last critter; my delayed confirm (two taps 60 to 250 ms apart release today, `s17.py`), the fix to the pocket showing "No one walks with you yet" while the newest keep still leads (`app.js:1664-1668`), and the farm fix (Q3). Merged in §3.1.

### B5. The Lab basket shows the critter that walks with you, and is labelled as a battle roster: AGREE, with a change

Evidence holds:
- the basket draws `APP_FOLLOWER()` (`app.js:992`);
- the panel says "Pick up to 3" whatever the slots (`shell.html`), while the count uses `walkSlots()` (`app.js:492`);
- Fern's line fires at two kept (`app.js:412`) while the second keep joins a free slot (`game.js:294`), so it is false when said.

My change adds what the hands need: sleepers sorted by level after the walkers (today by a hidden "power", `app.js:490-491`), the no-dead-end swap (Q7), and a page reachable from each row (today the basket has no way to read a critter; comparing means walking to the book). Merged in §3.2.

### B6. The trainer level is still on the HUD: AGREE

Same finding as my B4, same one-line fix.

### B7. A chest's own words are never read, and its contents are announced as loot: AGREE

Checked: the lines exist (`world.js:568`, `583`, `597`); the open toast is "You open the chest: ... !" (`app.js:1018`). For play, the only need is that the player can tell what was given, and Potions are used for them anyway. Their version keeps one tap ("Open the chest") and names the things without essence amounts. No objection. SMALL.

### W1. Three visual languages in one menu system, and gold for buying: AGREE

Look is theirs. Three conditions from the hands' side, all met by today's map and worth keeping in the redraw:
- a place's tap area stays a disc of about 48 px (`mapPick`, radius 0.85 units, `app.js:241`);
- "Go there" stays at least 44 px tall and low in the card (today "Travel here" sits at y 600 to 650);
- the walked roads stay readable at a glance (inked versus pencil is fine).

The weather clock line can go; weather tilts what appears (`WEATHER.tilt`, `app.js:41`), but a player planning around it can read the sky.

### W2. Growing is a gold buy button, and the name changes when it grows: AGREE on the name and the button; DISAGREE on the basket as the only place

- **The name.** Agree. Measured: Kipvy became Kipmane on one tap (`06-after-evolve.png`). The pocket, the basket and the duel slip then show a name the player has never seen, and finding "my Kipvy" in a 60-critter book fails.
- **The button.** Agree: no gold, no price.
- **The basket only.** Disagree, for the reason in Q2: a trip of about 11 taps and 100 tiles each time a walker grows, against 3 taps today, for the game's strongest lever. Merged proposal in §3.6: walkers grow where they walk, sleepers grow at the basket, both as a short stay, and the button shows only when it will work.

### W3. After the fourth fire, "the shelf at home" is told, not there: AGREE, with one addition

A shelf object that holds the morning's three Potions is a single tap at Home, and Home has a wall map and is close to every road (median 9 to 14 tiles to a post on ten maps, `02` G3). Fine.

The addition: from four fires every keeper only talks (`app.js:548`), Marina included, so **the Tide Lure can no longer be bought at all**. Coralbay opens at three fires and Coral is usually the fourth, so the Lure is on sale for a short window. Yet `06` kept the Lure as the item for chasing the last species, which is mostly after the fourth fire. Proposal: Marina keeps selling the Lure at four fires (the lure is the sea's item, not help that leaves); or the shelf at home holds one Lure a week. SMALL.

### W4. Mom's gift and the shop leave you unsure what you were given: AGREE, merged with my F3 and B1

- The motes for Mom's parcel: agree.
- One keeper's sentence per item: agree (Q5 for what it must say).
- Mira's "Potions." before two fires: agree.
- Added from my B1: from two fires, "Take what you need" fills the bag to what you need (2 Potions, 1 Super Potion) once a day per keeper, instead of one free item per tap. Today 20 taps gave 21 Super Potions, and 10 Supers with a Ward and a Whetstone take Marlo from 9% to 83% (`02` B1). With the "need" bag Marlo stays at 23 to 35% and Glacia and Blaze land at 57 to 73%. The city item (Ward, Whetstone, Remedy) stays one a day; with a Whetstone the "need" bag already reaches 84% at Glacia, so it should not stack higher.

### W5. The pocket is ragged, and it opens on a number: AGREE, merged with my F4, F7, F9, F10 and B2

Their head (the portrait, the lantern with "20 left"), the level small, the account line on Save only. One fixed button order in every row: I take theirs (Page, First, Go home). Measured: today non-lead walkers take three lines each, and with Larger text the Save and Settings tiles drop under the screen edge (`31-pocket-bigtext.png`). One condition: at 390 px a picture, a name and three 44 px buttons do not fit on one line with Larger text, so the buttons sit on one line under the name (two lines per walker, not three). Merged in §3.5 with level and health on each row, the Go home guard, and the duel lock.

### W6. Words that tell, count or describe a game that is gone: AGREE

Words are theirs. One note for the `telltest` rule: the confirm labels in §3.1 must not contain "tap" either ("Let it go?" rather than "Tap to confirm").

### M1. A page that remembers only the first day: AGREE, low priority

No play cost or gain. One optional save field, empty by default. After everything else.

### M2. No place where the fires are seen without counting: AGREE, covered by B3

The map card already carries which fire is kept, per region.

### R1. Dead menus still in the page: AGREE, with an order

- The Bag panel's item words (`app.js:470-479`) move into the shop talk (Q5) before the panel goes.
- The list-style shop panel can go: every shop has a keeper (`shoptest` asserts it).
- The pouch card goes with Q8.
- The badge, quest and title render work goes; every save field stays (rule 3).

## 3. Merged proposals (where our findings touch)

Every piece keeps old saves loading, adds fields only with defaults, gets its Meaning sentence in the handoff before it is built, and re-accepts snapshots only after reading the diff.

### 3.1 Letting go (their B4, my B3)

1. "Let it go" sits at the foot of the page in ink (their B1).
2. The confirm moves and waits: after the first tap the button reads "Keep it", and "Let it go?" appears on the other half; it counts only after 0.4 s. Two taps 60 to 250 ms apart in one place can no longer release.
3. After the confirm the page closes and the critter walks off toward where it was kept (the `leave` phase `sendHome` uses, `action.js:280-293`).
4. The last walker cannot be let go or sent home: "It stays with you" (`base.js:1023`).
5. If the party is ever empty, the pocket names who leads (`H.lead`), never "No one walks with you yet".
6. The 2 essence, silent, only for a critter kept on an earlier day (Q3).
7. "Go home" gets the same armed second tap.

Size: SMALL to MEDIUM. Tests: `letgotest`, `menutest`, `keptwalktest`, a real-time log of the walk-off.

### 3.2 The basket (their B5, my F1, F5, Q7)

1. It draws the most recently kept sleeper, curled; an empty blanket when all walk.
2. The panel is titled for what it is, with no rule sentence and no count. Walkers first, then sleepers sorted by level, highest first.
3. One vocabulary with the pocket: "Walk with you", "Sleep here", "First". "Walk with you" is never greyed; with every slot full it starts a one-choice swap (Q7).
4. Each row opens that critter's page (today there is none; comparing means walking to the book).
5. Fern's line fires the first time a keep really goes to the basket, or the first time you send one home.
6. **Still open between us: bringing today's keep along without the trip** (`02` F1). Measured: 8 taps and about 50 tiles to reach the basket from Frosthold, and from day one every keep after the first two or three goes home. I proposed a "Gone home today" row in the pocket. The creative director has not answered it yet; I ask again in §5.

Size: SMALL (1 to 5). Tests: `baskettest`, `menutest`, `hometest`.

### 3.3 The collection stays in the house (their B1, my F5, F6)

1. Away from home, Page opens only that walker's page. Back returns to the pocket. A "Next walker" button sits at the bottom beside the actions, so three pages are 4 taps instead of 9. No "Collection" outside Home and the Lab.
2. The book is "Fern's book", drawn as paper (their look).
3. Its list: newest first, with one "by when / by kind" switch at the bottom; in "by kind", a row of the 8 type marks (44 px each) jumps to that kind (Q4). The other chips, the counts and the instruction line go.
4. It remembers where you were: reading a page and coming back returns to the same place (today it returns to the top, measured at 4000 px).
5. On a walker's page, the "How it fights" bars draw the lead's bars faintly behind (no numbers), so "stronger than who walks first" is read at a glance. Its summary is at least 44 px tall (today 300 x 18).
6. Height and weight go; the level stays, small.

Size: MEDIUM (the paper drawing); SMALL for 1, 3, 4 and 5 alone. Tests: `dextest`, `menutest`, `a11ytest`.

### 3.4 The water's catch (their B2, my B7, Q1)

The cast lands the chosen critter on the bank at your feet, down and gathering. Stay, and it keeps through `actKeep` at the usual light price, at its region's level, joining a free slot. Walk away, and it slips back. Odds, the lure, the charm and the returns are unchanged. Casting no longer spends sightings. A critter you let go that comes back shows its own memory line over it as it gathers.

Size: SMALL to MEDIUM. Tests: `fishtest`, `keeptest`, `raregrasstest`, a real-time log.

### 3.5 The pocket (their W5, my F4, F7, F9, F10, B2)

1. The head: the portrait and the lantern with the light left (13 px or more); the level small; the account line moves to Save.
2. Each walker: picture and name, its level small and a short health bar (from `ACT.benchList()` and `ACT.hero`), then the buttons on one line under the name in a fixed order: Page, First, Go home.
3. In a duel the portrait does nothing, or shows the walkers read-only (my B2: today it pauses the duel and allows reorder, grow, let go and send home mid-fight).
4. Larger text: no scrolling at 390 x 844, Save and Settings never off screen.
5. When a Spare Wick is held and the light is spent, the line under the lantern offers it (my B5: today it is offered only if you stand on the glow as it finishes).

Size: SMALL. Tests: `menutest`, `duelflowtest`, `a11ytest`.

### 3.6 Growing (their W2, my F2, Q2, Q6)

1. The name stays through the stages; the stage's own name becomes the species line.
2. No gold button and no price. On a page, "Grow" in ink appears **only when the essence suffices** (15 for stage 2, 60 for stage 3, unchanged); nothing shows otherwise.
3. A walker grows where it walks: "Grow" closes the page, the critter stands still beside you for about 1.5 s while the keep's motes gather into it, and the essence goes in silently. Reduce motion: the change only.
4. A sleeper grows at the basket the same way (their image).
5. The `light` or `claim` sound plays once (needs Dan's ear).

Size: MEDIUM (a short world animation plus the page condition). Tests: `evotest`, a real-time log of the growth.

### 3.7 Settings and the fires (their B3, my F8)

Settings is its own page with the toggles only. The fires block, the header chips and "Fire-keeper" leave the menus. Which fire is kept stays readable on each region's map card, as today. Essence is never shown; the "Grow" condition (3.6) and the keeper's counter before four fires are where it matters.

Size: SMALL. Tests: `menutest`, `a11ytest`.

### 3.8 Items and keepers (their W3, W4, B7, my B1, F3, Q5)

1. From two fires, "Take what you need" fills the bag to 2 Potions and 1 Super Potion, once a day per keeper. The city's item is one a day. Measured: Glacia 64 to 73%, Blaze 57 to 67%, Marlo 23 to 35%, instead of 97/91/83% with a stocked bag.
2. Each item has one keeper's sentence: what it does, and that it helps when someone fights you.
3. A Ward and a Whetstone are used for you only when the rival's level is at or above the lead's.
4. The shelf object at Home holds the morning's three Potions from four fires; taking them is one tap.
5. Marina keeps selling the Tide Lure at four fires (or the shelf holds one a week).
6. Mom's parcel opens into motes. Chests read their own line, then what is inside, without essence amounts.
7. What you carry shows once you carry something, under the lantern in the pocket ("2 Potions, 1 Super Potion"), so the count survives the fourth fire.

Size: SMALL each. Tests: `itemtest`, `shoptest`, `itemsim`, `itemduelsim.py` again, `adventuretest`.

## 4. The merged list, ranked by what matters most to the player

| Rank | Item | From | Size |
|---|---|---|---|
| 1 | Free help fills to what you need, once a day (3.8.1) | my B1, their W4 | SMALL |
| 2 | The pocket does nothing mid-duel (3.5.3) | my B2 | SMALL |
| 3 | Letting go: moved and delayed confirm, last walker stays, walk-off, the pocket names who leads, no same-day farm (3.1) | their B4, my B3 | SMALL to MEDIUM |
| 4 | The level chip CSS line | their B6, my B4 | SMALL |
| 5 | Android Back closes the top overlay | my B6 | SMALL |
| 6 | The water's catch lands and gathers on the bank (3.4) | their B2, my B7 | SMALL to MEDIUM |
| 7 | Growing: name kept, "Grow" only when it will work, a short stay where the critter is (3.6) | their W2, my F2 | MEDIUM |
| 8 | The pocket: head, level and health per walker, fixed button order, Larger text, wick offer (3.5) | their W5, my F4, F7, F9, F10, B5 | SMALL |
| 9 | Items: one sentence each, Ward and Whetstone saved for hard duels, the carried count, the Lure after four fires (3.8.2 to 3.8.5, 3.8.7) | their W3, W4, my F3 | SMALL |
| 10 | The basket: a sleeper drawn, one vocabulary, sorted by level, no-dead-end swap, a page per row, Fern's line at the right moment (3.2) | their B5, my F5 | SMALL |
| 11 | The collection stays home: walker page back to the pocket with "Next walker", no Collection away, the book's switch and jump row, scroll kept (3.3, steps 1, 3, 4, 5) | their B1, my F5, F6 | SMALL |
| 12 | Settings on its own page, fires off the menus (3.7) | their B3, my F8 | SMALL |
| 13 | Chest words, Mom's motes (3.8.6) | their B7, W4 | SMALL |
| 14 | The paper page, the paper book and the paper map, drawn once together (3.3 step 2, W1) | their B1, W1 | MEDIUM |
| 15 | The words pass and the `telltest` rule | their W6 | SMALL |
| 16 | Dead menus and render work removed; old pouches kept silently (R1, Q8) | their R1 | SMALL |
| 17 | The shelf object at Home (3.8.4) | their W3 | SMALL to MEDIUM |
| 18 | A page that remembers more than the first day | their M1 | MEDIUM, optional |
| Open | Bringing today's keep along without the trip (3.2.6) | my F1 | MEDIUM, waiting on the creative director |

Order of building: 1 to 5 first (cheap, independent, they fix the exploits and the losses). Then 6 and 7, each logged over real time. Then 8 to 13. Then 14 with the paper drawing done once for every screen, so 11's layout is drawn once.

## 5. Back to the creative director

1. **Today's keep (3.2.6).** You did not answer my `02` question 1. Measured again: every keep after the first two or three of day one walks home, and using it costs about 11 taps and 100 tiles round trip. Is a "Gone home today" row in the pocket (today's keeps only, "Call back" swaps with a walker you pick) against "the house is the menu"? If yes, what is the smallest thing you would accept?
2. **Growing where it walks (3.6).** Can a walker's growth be a short stay in the world, with the basket kept for sleepers? Measured, the basket only costs about 11 taps and 100 tiles each time a walker grows, against 3 taps today.
3. **The type marks in the book (Q4).** In "by kind", is a row of the 8 type marks that jumps within the list inside your limit?
4. **The Lure after four fires (W3).** Marina selling it, or the shelf holding one a week: which fits "the help leaves"?

## 6. What I could not judge (in addition to `02` §5)

- **The bank gather's feel.** Whether 5 s of standing at the water after a bite feels like a reward or a wait can only be judged by playing; the times above are from the constants, not logged, because it is not built.
- **Growth as a stay.** Its 1.5 s is a starting value, to be logged over real time and judged on a phone.
- **Whether players find the type-mark row or the "by kind" switch** needs a person; I can only measure scroll heights.
- **The farm in Q3** is a ceiling from the light and the keep cost; whether players discover it without the "Releasing gives essence" line is not measurable here.
