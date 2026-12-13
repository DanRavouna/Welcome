# 07 The menu review: what both directors agree on (Dec 13 2026)

Dan's request: "Run a similar review w the directors but this time for the menu features, how to handle the critters, objects menus ect..." and, for the last rounds, "I don't want to guide anything, ask them until they come to a decision."

The exchange:
- `01` creative director's review;
- `02` gameplay director's review;
- `03` creative director's reply;
- `04` gameplay director's reply;
- `05` creative director's round 2, with "Round 4: the last numbers" at its end;
- `06` gameplay director's final word.

This list holds only what both directors signed. Every point ends in one decision. Nothing is left for Dan, and nothing here is built yet.

For every item:
- old saves keep loading (rule 3), new fields get safe defaults, and no field is dropped (the save notes are below the list);
- snapshots are re-accepted only after reading the diff;
- the item's one-sentence Meaning goes into the handoff's Meaning section before it is built (CLAUDE.md);
- after each item: `bash src/run-tests.sh @smoke` plus the groups named in the item; the full suite once before merging to `main`.

Sizes:
- **small**: an evening, a file or two;
- **medium**: a day, several files, snapshots to re-accept.

File names are in `src/world/` unless a path is given. Numbers marked "sim" come from `itemduelsim.py` (a copy of `src/duelsim.py` with the bag wired in; mash bot, which never dodges; party 2:8, 1:7, 1:6; 150 fights per rival; about plus or minus 4 points).

## The agreed list, ranked by what matters most to the player

### 1. The keepers' help without limit

Today, from two fires, the five battle items are free and every tap gives one more (`HELP_ITEMS`, `priceOf`, `app.js:529-530`; `shopTalk`, `app.js:547-555`). In the sim, a bag of 10 Super Potions with a Ward and a Whetstone takes Marlo from 9% to 83%.

Raised by the gameplay director (B1), merged with the creative director's W3 and W4. Size: small.

Build:
- From two fires, a keeper offers one choice, "Take what you need", once a day per keeper. It fills the bag up to 2 Potions and 1 Super Potion (it never adds above that).
- The keeper's own city item (`CITY_ITEM`, `data.js:119`) comes with it, one a day. The Frost Ward and the Whetstone count together: the keeper offers either only when you carry neither. The Mossleaf Remedy is offered every day.
- If the bag already holds the need: "You have what you need."
- Per day, not per visit (per visit is the same unlimited help by walking out and back in).

Numbers (sim; Glacia, Blaze, Marlo): empty 38/37/9; the need (2 Potions, 1 Super) 64/57/23; the need with the Remedy 61/57/20 (inside the noise); with a Ward 73/67/35; with a Whetstone 84/72/35. The cap stops the stacked bag (need, Ward, Whetstone, Remedy) at 92/80/59.

Files: `app.js` (`shopTalk`, `priceOf`), `data.js` (the need counts).
Test: `shoptest` (one choice, fills to the need, once a day per keeper, the line when full, the Ward/Whetstone rule, reload the next day); re-run `itemduelsim.py` and expect the numbers above. Groups `@keeping @words`.

Meaning: a keeper who gives what you need is someone who knows you, not a counter that never empties.

### 2. The pocket opens in a duel

`openMenu` has no duel check (`app.js:82`) and the portrait opens it with no condition (`app.js:1811`). Mid-duel the full pocket pauses the fight and allows reorder, grow, let go and send home.

Raised by the gameplay director (B2). Size: small.

Build: while `ACT.dueling()`, the portrait is dimmed and does nothing. No read-only pocket. Duels lasted 18 to 44 s in every sim, so Save and Settings can wait.

Files: `app.js` (the portrait handler, `openMenu`), `shell.html` (the dimmed style).
Test: `duelflowtest` and `menutest` (tap the portrait mid-duel: no pocket, the duel's clock keeps running; after the duel it opens). Groups `@action @hud`.

Meaning: in a fight you are with the one who fights for you; the rest waits.

### 3. Letting go

Today letting go is two taps on the page, anywhere, of anyone. Two taps 60 to 250 ms apart released every time. The last walker can go, and an empty party still fights led by `caught[0]` (`app.js:1664-1668`). Letting go pays 2 essence (`base.js:837`) while a Common keep costs 1 light (`KEEP_COST`, `data.js:89`), and a released critter comes back one spawn in three on its home zone (`app.js:1673`): keep and release is a farm of up to 40 essence a day.

Raised by both (their B4, his B3). Size: small to medium.

Build:
- "Let it go" sits at the foot of the page, in ink.
- Armed: "Keep it" stays where "Let it go" was, "Let it go?" moves to the other half, and it only counts after 0.4 s. "Go home?" in the pocket gets the same guard.
- A walker let go on the road: the page closes and it walks off in the world with the leave walk (`sendHome`'s leave phase, at most 2.4 s at 76.8 px/s, about 5.8 tiles). With Reduce motion its name fades in place instead (`sendHome` sets `calm: false` today, `action.js:281`).
- A sleeper is let go at home, from the basket or Fern's book.
- The last walker, and the last critter, cannot be let go or sent home. The button reads "It stays with you" (the secret critters' words, `base.js:1023`). `setParty` refuses an empty party.
- The 2 essence are paid only when the critter was kept on an earlier day (the `d` date in `keptMemo`, `app.js:112`). A critter with no `d` (older saves) pays as now. Silent either way.

Files: `base.js` (the page's buttons, `releaseGain`), `app.js` (the guard, the pocket's "Go home?", `setParty`), `action.js` (the walk-off under Reduce motion).
Test: new assertions in `menutest` (the guard: a second tap before 0.4 s does nothing; the last walker shows "It stays with you"; the party is never empty); a real-time log of the walk-off in `keptwalktest`; the `d` rule with a same-day and an earlier-day keep; `compattest` with a caught entry with no `d`; `telltest` (no "tap"). Groups `@hud @action @savegame @words`.

Meaning: a critter you let go walks back to where it came from, and it can come back; the one who walks with you last stays.

### 4. The level chip shows when it should be hidden

`.chip{display:inline-flex}` (`shell.html:84`) beats the `hidden` attribute; only `#c-esschip[hidden]` is covered (`shell.html:306`). The level chip (`#c-lv`, `shell.html:363`) shows on the HUD.

Raised by both (his B4, their B6). Size: small.

Build: `#c-lv[hidden]{display:none}`.

Files: `shell.html`.
Test: a `hudcheck` assertion that the hidden chip takes no space. Group `@hud`.

Meaning: the HUD draws only what the moment needs; you are the portrait, not a number.

### 5. Back leaves the game

There is no `pushState` or `popstate` in `src/world/`. Android's Back gesture leaves the page with a page or the pocket open.

Raised by the gameplay director (B6). Size: small.

Build: each overlay that opens pushes one history entry; `popstate` closes the top one, in this order: dialog, page, panel, map, Save, pocket. Escape follows the same order. In the world with nothing open, Back leaves as today.

Files: `app.js`.
Test: a new test in `@hud` that opens the pocket, then a page, and steps back twice through `history.back()`, then checks the world is showing and nothing was saved differently.

Meaning: the hand that closes a page does not close the house.

### 6. The water's catch lands on the bank

Today a cast opens the old roll card; its Keep writes the critter at Lv 1, with no party, through the old path (`base.js:1070-1077`), not `actKeep` (`game.js:288-297`). A cast spends one of the 40 free sightings a day (`FREE_SIGHTINGS`, `data.js:87`; `game.js:101-106`) and then a light per cast.

Raised by both (their B2, his B7 and Q1). Size: small to medium, built once (no card step first).

Build:
- The odds, the lure, the charm and the returns are rolled as now, before it lands.
- The critter rises with the line and lands at your feet in the gather phase. No health bar, no hit burst, no knock-out look (`keepDemo`, `action.js:614`, spawns it down, so the bank version needs its own draw flag).
- Stay, and it keeps through `actKeep`, at the region's level (`WILD_LV`), at the usual light price, joining a free walker slot (or the trail, item 11). Walk away and it slips back into the water. Measured cast to kept: 6.6 to 8 s.
- Casting spends no sightings and no light; only the keep costs light, as in the grass. The check that stops a cast when the light is spent goes (`app.js:1602`).
- A glow the light cannot pay for fades at your feet like any other, and the wick is offered as in item 14.
- A critter you let go that comes back shows its own memory line over it as it gathers.
- The old roll card has no route left and goes with item 18.

Files: `app.js` (`fish`, the cast), `action.js` (a bank spawn in the gather phase), `game.js` (`actKeep` for the water).
Test: `fishtest` (cast, land, gather, keep at the region's level, joins a free slot, no card), `keeptest`, a real-time log of rise, land and gather; `p18r` changes (casts no longer count). Groups `@keeping @motion @action`.

Meaning: what the sea gives back lands at your feet, and you keep it the way you keep anything: by staying.

### 7. Growing

Today growing is a gold buy button with a price; the name changes on one tap (Kipvy became Kipmane), so the pocket, the basket and the duel slip show a name the player never saw. Growth is the main essence sink: 15 then 60 (`base.js:838`), 225 for three walkers against about 50 essence a day.

Raised by both (their W2, his F2, Q2, Q6). Size: medium.

Build:
- The name stays through the stages; the stage's name becomes the species line.
- On a page, "Grow" in ink shows only when the essence suffices (15, then 60). No number, no price, nothing otherwise.
- A walker grows where it walks: "Grow" closes the page; while you stand still, about 30 of the keep's motes gather into it over about 1.5 s; moving pauses them, standing again resumes them. The `keep` sound plays (`game.js:296`).
- A sleeper grows at the basket the same way.
- No confirm. The essence is spent when the motes land, not on the tap: leaving the map or opening the pocket before they land spends nothing and grows nothing.
- Reduce motion: the change only.

Files: `base.js` (the page's button, the name), `app.js` (the page closing, the stay), `action.js` or `vfx.js` (the motes), `game.js` (spending on landing).
Test: `evotest`; new assertions: the button only when affordable, the name unchanged after growing, nothing spent when the pocket opens mid-stay; a real-time log of the stay (motes against the clock, paused while moving). Groups `@critters @hud @motion`.

Meaning: growing is being tended while you grow: the light you gathered settles into the one who walks with you while you stay beside it.

### 8. The pocket rebuilt

Today a non-lead walker takes three lines; with Larger text, Save and Settings drop under the screen edge at 390 x 844; level and health show nowhere.

Raised by both (their W5, his F4, F7, F9, F10). Size: small.

Build:
- The head: the portrait and the lantern drawn with its flame, the light left beside it at 13 px or more; the trainer level small under the portrait; the account line moves to Save.
- Under the lantern, small marks for what you carry, each with its count ("2"), only when you carry something; the full names in the screen-reader text.
- When the light is spent and a Spare Wick is held, "Trim the wick" sits under the lantern (today it is only offered as a dialog when a keep is refused, `offerTicket`, `app.js:1593`, `1694`).
- One row per walker: picture, name, "Lv 7" small, a short health bar (ink outline, the critter's type colour, no numbers; from `ACT.hero` and `ACT.benchList()`, which give health out of duels and while the pocket is open), then Page, First, Go home on one line under the name, in fixed columns, First left empty on the lead.
- A walker that is down: its picture faded with an empty bar (the placeholder pose is item 22).
- The top bar: close, sound, Save, Settings as four icon buttons, each at least 44 px.
- Larger text never scrolls at 390 x 844.

Files: `app.js` (`renderMenu`), `shell.html`.
Test: `menutest` (row order, columns, level and bar per walker), `a11ytest` (Larger text at 390 x 844, no overflow, 44 px targets), `hudcheck`, `lanterntest`. Group `@hud`.

Meaning: what you carry is a light and the ones who walk with you, each with how far they can still go.

### 9. Items and keepers' words

Today the items' words sit only in the Bag panel, which nothing opens (`app.js:470-479`). From four fires every keeper only talks (`app.js:548`), so the Tide Lure can no longer be bought; Tide Shore opens at three fires (`GATES.tide`, `data.js:92`). The Ward and the Whetstone are spent at the start of every duel (`action.js:403`).

Raised by both (their W4, his F3 and Q5). Size: small.

Build:
- Each choice has one keeper's sentence: Potion "For a match, when one of yours is nearly down."; Super Potion "All of it back, once, in a match."; Mossleaf Remedy "Takes the sting out, in a match."; Frost Ward "For when someone you face hits hard."; Whetstone "An edge for your next match."; Tide Lure "For a line, when you want one you have not met."
- Mira's "Potions." before two fires.
- A Ward and a Whetstone are used for you only when the rival's level (`duel.tr.lv`) is at or above the lead's. Potions keep today's rule (under 30% HP, any duel).
- From four fires a keeper sells only what was never help (outside `HELP_ITEMS`). That leaves the Tide Lure at Coralbay, at its price, and nothing elsewhere. Marina's line stays (`app.js:693`).

Files: `app.js` (`shopTalk`), `data.js` (item lines), `action.js` (the Ward/Whetstone rule).
Test: `shoptest` (the lines, the Lure at four fires, no other item at four fires), `itemtest`, a duel against a lower-level rival that keeps the Ward. Groups `@keeping @words`.

Meaning: help that knows when it is needed; and the one tool for reaching what you have not met is bought by someone who now keeps their own way.

### 10. The basket

Today the basket draws the walker, is titled as a battle roster with a rule sentence and "2/3", and has no page per row.

Raised by both (their B5, his F1, F5, Q7). Size: small.

Build:
- It draws the most recently kept sleeper, curled; an empty blanket when all walk.
- A plain title, no rule sentence, no count. The walkers first, in the pocket's order, then the sleepers by level, highest first. Empty frames above the list show the free slots.
- One vocabulary with the pocket: "Walk with you", "Sleep here", "First". "Walk with you" is never grey; with every slot full it turns the walkers' buttons into "Sleep here" for one choice.
- Each row opens that critter's page.
- Fern's line fires the first time a keep really goes to the basket, or the first time you send one home.

Files: `app.js` (the basket panel), `world.js` or `pxworld.js` (the basket drawing).
Test: `baskettest`, `menutest`, `hometest`. Groups `@critters @hud @places`.

Meaning: who sleeps at home is drawn there, and choosing who walks with you is a swap, never a closed door.

### 11. Today's keep without a trip home

Today, from day one, every keep after the first two or three walks home: the kept critter walks beside you 2.99 s (measured, `KW_WITH_S` = 3, `action.js:275`), then turns home for at most 2.4 s. With Reduce motion it only shows its name for 1.5 s. Taking it along means the Lab: 8 taps and about 50 tiles from Frosthold, about 11 taps and 100 tiles there and back.

Raised by the gameplay director (F1); the trail is the creative director's. Size: small to medium.

Build:
- A keep that finds every walker slot full does not turn home. It follows behind your walkers until the map changes. The code already drops the kept walkers on any map change (`KW = []`, `action.js:445`), and the critter is already in the basket in the save.
- At most two keeps trail you. A third keep sends the oldest home with the leave walk.
- While you stand still (`WORLD.moving()` false, `action.js:444`), the action button reads "Walk with <name>" for the trailing keep nearest to you. It never shows while a wild critter fights you or in a duel (the Quick button sits about 28 px above the action button). Talking, posts, signs and gates win the button over it.
- One tap swaps it with the last walker in your order; that walker joins the trail.
- Reduce motion: the keep skips the shape and the name rise and joins the trail at once.
- Nothing absent shows in the pocket.

Files: `action.js` (`keptWalker`, `stepKept`, the trail and its cap), `app.js` (the action button's label and priority, the swap).
Test: `keptwalktest` (a real-time log: a full-slot keep stays behind you past 3 s; a third keep sends the oldest home; the button only while standing, never in a fight; one tap swaps; a map change sends them home; Reduce motion joins at once). Groups `@keeping @action @hud`.

Meaning: what you keep comes with you when you go to it; today's keep stays at your heels while you are still here, and you choose by stopping.

### 12. The collection stays home

Today the pocket's Page opens the whole Dex away from home; a page's back sits top left; the book scrolls 8.9 screens at 60 kept (6606 px) and returns to the top after a page.

Raised by both (their B1, his F5, F6). Size: small (medium with the paper look, item 16).

Build:
- Away from home, Page opens only that walker's page; it closes back to the pocket; a "Next walker" button sits at the bottom with the page's actions (three pages: 4 taps instead of 9). No "Collection" outside Home and the Lab.
- Fern's book: newest first, one "by when / by kind" switch at the bottom; in "by kind" a row of the eight type marks, each a 44 px jump to that kind; inside a kind, the order is when kept. The other chips, "Showing 6 of 6", counts and the instruction line go.
- The scroll position is kept when you come back from a page (not saved).
- On a walker's page, the lead's bars as a faint outline behind its own, no numbers. The fold's summary is at least 44 px tall (today 300 x 18). Height and weight go; the level stays, small.

Files: `app.js`, `screen.html`, `runtime.js`, `base.js` (the page).
Test: `dextest` (no chips but the switch and the mark row, jumps, scroll kept), `menutest`, `a11ytest`. Groups `@critters @hud`.

Meaning: the house is the menu: what you keep lives at home, and away from home you carry only who walks with you.

### 13. Settings on its own page

Today Settings sit on a "Records" page with badges, titles, the fires and the essence.

Raised by both (their B3, his F8). Size: small.

Build: Settings is its own page with only the toggles, in plainer words. The Records block, the "⚡ 20/20" and "◇" header chips and the "Fire-keeper" banner leave. Which fire is kept stays on each region's map card (`app.js:149`). Essence shows only at the keeper's counter before four fires.

Files: `app.js`, `shell.html`.
Test: `menutest`, `a11ytest`, `devtest` (the dev tools still reachable). Groups `@hud`.

Meaning: the fires are seen where they burn, not counted on a page of records.

### 14. "Trim the wick" at the short glow

Today a Spare Wick is offered only as a dialog when a keep is refused for the light. A glow the light cannot pay for gathers to half; when you come within 1.2 tiles of it while it is ready, it fades in 0.8 s (`FADE_S`, `action.js:226`; `action.js:256`).

Raised by both (his B5, their B5). Size: small.

Build: while you hold a Spare Wick and a short glow is ready (or fading) within 2 tiles, the action button reads "Trim the wick" (up to 10.8 s: 10 s ready, `READY_S`, plus the fade). One tap, no dialog, no pause: the wick is spent through the usual path (3 a day, `tickets`), the lantern steadies, the glow holds and stays ready. Nothing shows during the gather. Whether a glow is short is decided once as it gathers (`m.short`, `action.js:255`).

Files: `action.js` (the glow's state to the button), `app.js` (the label, `useItem` for the ticket).
Test: a new assertion in `keptwalktest` or `lanterntest`: with the light spent and a wick held, the button shows from ready, not during the gather; one tap keeps the glow; the count of wicks drops by one. Groups `@keeping @action`.

Meaning: you keep your own light burning so you can keep what came to you.

### 15. Chests and Mom's parcel

Today the chests' own lines (`world.js:568`, `583`, `597`) are never read, and opening says "You open the chest: ... !" with essence amounts (`app.js:1018`).

Raised by the creative director (B7, W4). Size: small.

Build: one tap ("Open the chest"); the chest reads its own line, then what is inside, with no essence amount and no "!". Mom's parcel (`app.js:1215`) opens into a few motes.

Files: `app.js` (`chestUse`, Mom's table).
Test: `adventuretest`, `reworktest`, `telltest`. Groups `@adventure @words`.

Meaning: what you find was left for you by someone, and you are told what it is, not what it is worth.

### 16. The paper look

Today the menus use three visual languages, and gold marks buying.

Raised by the creative director (W1). Size: medium.

Build: Fern's book, the page and the map drawn once in ink on paper; one essence mark; gold only for kept light. The map keeps a place's tap disc of about 48 px (`mapPick`, `app.js:241`) and a "Go there" at least 44 px tall, low in the card; the walked roads stay readable at a glance.

Files: `shell.html`, `screen.html`, `app.js`.
Test: `a11ytest`, `maptest`, `dextest`, `hudcheck`. Groups `@hud @places`.

Meaning: what you have kept is written in ink on paper, not lit on glass; gold is only for kept light.

### 17. Words

Raised by the creative director (W6), with the gameplay director's `telltest` note. Size: small.

Build: plainer words for Settings and the map; the starter's "Met at your door."; Fern's count goes; "Let it go?" and "Go home?" as the armed words. `telltest` bans "tap", "battle", "level-up" and "X of Y" in menu text.

Files: `app.js`, `data.js`, `src/telltest.py`.
Test: `telltest`. Group `@words`.

Meaning: the menus speak like the people of the game, and never recite a rule.

### 18. Dead menus

Raised by the creative director (R1), with the gameplay director's order. Size: small.

Build, in this order: the item words move into the keeper's talk (item 9) before the Bag panel goes; then the list-style shop panel, the pouch button and the roll card (after item 6), and the badge, quest and title render work go. Old pouch critters go into the basket (save notes). Every save field stays.

Files: `app.js`, `shell.html`, `base.js`, `game.js`.
Test: `shoptest`, `acttest4` (its pouch checks change), `titletest`, `reworktest`, `compattest`, `roundtriptest`. Groups `@keeping @savegame`.

Meaning: nothing in the house is a screen from a game that is gone.

### 19. The shelf at Home from four fires

Today, from four fires, `shelfTick` silently tops the bag up to 3 Potions on the day's first load (`app.js:556-558`).

Raised by the creative director (W3), with the gameplay director's need. Size: small to medium.

Build: a shelf by Home's door with the morning's need drawn as jars: 2 Potions and 1 Super Potion. Its action is "Take what you need": one tap fills the bag to the need (never above). Nothing fills until you take it. Once a day (the `shelfDay` flag). Juniper's line "The shelf is full again. It is, every morning." needs a new line at four fires.

Numbers (sim): 3 Potions 55/46/19; the need 64/57/23.

Files: `app.js` (`shelfTick` moved to the shelf's action), `world.js` (the shelf object), `pxworld.js` (its drawing).
Test: `shoptest` or `reworktest` (from four fires: nothing fills on load; the shelf fills to the need on one tap, once a day), `hometest`. Groups `@keeping @places`.

Meaning: home keeps what the keepers kept, and you are the one who takes it from the shelf.

### 20. The fires at Home

Raised by the creative director (M2). Size: small to medium.

Build: the four fires' own marks (leaf, flake, flame, shell, `pxworld.js:412`) over Home's door, lit when kept. Placeholder marks until Dan draws them.

Files: `pxworld.js`, `world.js`.
Test: `hometest`, `letgotest` (Home's window still lit as before). Groups `@places @draw`.

Meaning: the fires you were trusted with are seen together over your own door.

### 21. A second memory line per critter

Raised by the creative director (M1). Size: medium. Built last.

Build: besides where and when it was kept, a critter's page holds at most three lines in Fern's voice, such as "Was with you at Wren's beds.". A new optional field on each kept entry, empty by default.

Files: `app.js`, `base.js`.
Test: `roundtriptest`, `compattest` (an entry without the field loads), `telltest`. Group `@savegame`.

Meaning: a page remembers more than the first day, the way you remember who walked with you.

### 22. A walker that is down

Raised by the creative director (question 6 of `03`). Size: small.

Build: in the pocket, a down walker's picture lies on its side (the sprite turned 90 degrees), faded, its bar empty. A placeholder until Dan draws a resting pose.

Files: `app.js`.
Test: `menutest` with a down walker. Group `@hud`.

Meaning: a friend who is down rests; it is not crossed out.

## Build order (separate from the ranking)

1. Cheap and independent, first: items 4, 2, 5, then 3.
2. Items 1 and 19 together, then 9, and re-run `itemduelsim.py` once all three are in.
3. Item 6 before item 18 (the roll card goes only once the water no longer opens it); item 9 before item 18 (the item words move before the Bag panel goes).
4. Item 8 with item 22 and the pocket half of item 14.
5. Item 10 before item 11 (the trail's swap uses the basket's swap rules).
6. The rest in rank order; item 21 last.

## Save compatibility

No field is removed. Every field below stays readable.
- **Old pouch critters** (`pouch`, `pouchCard`): on load, each seed held in `pouch` and not already kept goes into `caught` at Lv 1, stage 1, with the "new" mark (the `unseen` list), silently. The `pouch` list is then left empty, so it is not moved twice; the field itself and `pouchCard` stay in the save.
- **The free-cast counters** (`sight` with its `day` and `n`, `encounterPaid`): nothing writes them once casts stop spending sightings; they stay in the save and still load. The play stats keep their sightings column (it reads 0).
- **The help counters**: today the free help has no counter. The new once-a-day choice stores one date per keeper in the adventure flags, next to `shelfDay`; a missing date means not taken today. `tickets` (`day`, `count`, 3 wicks a day) is unchanged. `shelfDay` keeps its meaning (taken today).
- **The bag** (`bag`, `BAG0`, `data.js:118`): unchanged. A bag above the need from today's free help is kept; "Take what you need" only fills up to the need and never takes anything away.
- **Letting go**: entries with no `d` date pay 2 as today.
- **Growing**: a growth only writes when the motes land, so a reload mid-stay leaves the critter and the essence as they were.
- **The trail**: nothing new is saved; a trailing keep is already in the basket.
- **The second memory line**: a new optional field, empty by default.
- **Removed screens** (the Bag panel, the list shop, the roll card, badges, quests, titles): their fields (`titles` and the others) stay in the save and still load; `titletest` and `reworktest` already pin this.
- `compattest` and `roundtriptest` run after every item that touches the save.

## HOLD points

None. The last open points (the trail's cap, the city item, the wick's window) were settled in round 4 (`05`, "Round 4: the last numbers").

## What neither director could judge

- **Touch:** whether a thumb finds "Walk with <name>" when standing still; whether two trailing keeps read as company or as clutter on a phone; the 0.4 s guard under a thumb.
- **Tempo:** the 1.5 s grow stay, the walk-off, the rise and landing at the bank, "Trim the wick" in time. Each must be logged over real time when built; its feel can only be judged on a phone.
- **Sound:** the `keep` sound on growing and every other sound was read from the code, never heard.
- **Phone readability:** the item marks, the short health bars, the faded down pose and the paper look on a real screen.
- **People:** the sims' bot never dodges, so every win rate is a floor; how often a real player keeps, grows and lets go in a day is not known.
