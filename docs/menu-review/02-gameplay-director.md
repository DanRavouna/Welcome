# Critter Roll: the menus, played for what the player does (gameplay director)

Dan: "Run a similar review w the directors but this time for the menu features, how to handle the critters, objects menus ect..."

Scope: everything a player does with critters and objects outside the world's own verbs: the pocket (the portrait), a critter's page, Fern's book, the Lab basket, the shop conversation, items in and out of a fight, the map, Save and Settings. Judged on a 390 x 844 phone in portrait, one hand. The build is branch `menu-review` (`APP.build === 'review'`, the full review merged). Read first: `CLAUDE.md`, the handoff core, `docs/ui-review/05-decisions.md`, `06-income-and-items.md`, `07-build-plan.md`, `docs/full-review/07-agreed.md`. Code read: `src/world/app.js`, `game.js`, `base.js`, `action.js`, `data.js`, `shell.html`, `screen.html`. Meaning, look and words are the creative director's; I flag them only where they change what the player can do. Nothing in the game, the tests, the snapshots or other docs was changed.

How it was measured:
- **Play scripts** in `/tmp/claude-0/s/031466073274/scratchpad/menu-review/gameplay/` (`s1.py` to `s19.py`, helpers in `h.py`). Chromium at 390 x 844, device scale 1, real defaults (no seed hook), day and clear weather pinned. Every task was done with real clicks on the real buttons (`page.click`, `page.mouse.click`); taps were counted as they were made, and target sizes read from bounding boxes.
- **The save**: a mid-game player in Frosthold. Trainer level 6 (three walker slots), one fire (Wren), 10 kept critters (Lv 2 to 9, one at stage 2), three walking, 41 essence, a bag of 2 Potions, 1 Super Potion, 1 Remedy, 1 Tide Lure, 1 Spare Wick. Variants: 60 kept critters (`s10`, `s11`), two fires (`s12`), no walkers (`s5`), Larger text (`s18`).
- **Walking** is counted in tiles: the shortest walkable path (BFS over `WORLD.solidAt`), timed at the measured walk speed of 4.2 tiles a second (`s6`).
- **Items in duels**: `itemduelsim.py`, a copy of `src/duelsim.py` that gives the duel a bag (`BAG=super:3`), so the real `lookAfter` and duel-start code use it. 150 fights a row, `mash` bot (it does not dodge, so it is a floor), party `2:8,1:7,1:6`. At 150 fights a rate is good to about ±4 points. Raw output: `itemsim.txt`.
- **Screenshots** `01-hud-frosthold.png` to `34-after-cast.png` in the same folder. I looked at each one.

Thumb zones used below (right hand, 844 px tall): **easy** is the bottom third (y over 560), **stretch** the middle (280 to 560), **hard** the top (under 280), with the top-left corner the hardest.

## 1. How the menus play today

The pocket is one tap away from anywhere and it works: three walkers, a "First" button, the day's light, Save and Settings. The shop is the best menu in the game: the keeper speaks, the shelf is already up as four big choices in the easy zone, and two purchases take four taps. Healing needs no menu at all, and items are used for you in duels.

The trouble sits around the edges of these good parts. The free help from two fires has no limit, and with it the hardest trainer goes from 9% to 83%. The pocket keeps working in the middle of a duel. A critter can be let go by two fast taps, or left with nobody walking while a critter still fights for you. The player never sees what an item does, what they carry once the shops stop, how much essence an Evolve leaves them, or which walker is hurt. Changing who walks with you is still a trip home.

### The tasks, measured

Taps count every tap from the world back to the world. "Screens" are the overlays passed through.

| Task | Taps | Screens | Problems |
|---|---|---|---|
| See the day's keeps left | 2 (portrait, tap outside) | pocket | 12 px text (`02-pocket.png`); the same count also sits on the Settings page as "20/20" |
| Make another walker lead | 3 (portrait, First, outside) | pocket | Works mid-duel too (B2). No level or health shown to choose by (F4) |
| Read a walker's page | 3 (portrait, Page, back) | pocket, page | Back goes to the world, not the pocket: three pages cost 9 taps. Back is top-left, the hardest zone |
| Compare two critters | 6 at home (book, card, fold, back, card, fold) | book, page x2 | Stat bars carry no numbers; the list loses its place on back (F5) |
| Send a walker home | 2 (portrait, Go home) | pocket | No confirm; the only undo is a trip to the Lab (F7) |
| Bring a kept critter to walk with you, from Frosthold | 8 taps, about 50 tiles (12 s), 2 place changes, then 3 taps and a walk back | map, basket | F1 |
| Find one critter among 60 kept | 1 to 3 in the book, then scroll up to 8.9 screens | book | Basket: 5.5 screens, no filter (F5) |
| Let a critter go | 4 away (portrait, Page, Let it go, confirm); 3 at home | pocket, page | Two taps 60 ms apart release it; the last walker can go (B3) |
| Evolve | 3 away (portrait, Page, Evolve) | pocket, page | No essence shown, no confirm, no sound, no word on the gain (F2) |
| Heal | 0 | none | 3% a second when quiet; health shown only as a tiny bar over the lead; bench health never shown (F4) |
| Use an item in a fight | 0 | none | Duels only; wild fights never use items, and nothing says so (F3) |
| Use an item out of a fight | 2 at the water (Fish, Tie on a Tide Lure) | dialog | The Spare Wick is offered only in one timing case (B5) |
| See what an item does | not possible | none | The two panels that hold the words cannot be reached (F3) |
| See what you carry | 1 at a shop ("(have 2)") | shop | Nowhere else; after four fires, nowhere at all (F3) |
| Buy two things | 4 (talk, item, item, Nothing today) | dialog | Good (G1). From two fires: unlimited and free (B1) |
| See your essence | 1 at a shop, or 2 (portrait, Settings) | shop or Settings | Not on the page where Evolve spends it (F2) |
| Open the map | 1 at a signpost or Home's wall | map | Posts are a median 9 to 14 tiles away (G3) |
| Save | 2 (portrait, Save) | save page | Page is 1162 px tall; fine |
| Settings | 2 (portrait, Settings) | Records page | Lands under "The four fires" (F8) |
| See your fires | 2, then scroll up | Records page | Only reachable through "Settings" (F8) |
| Close an overlay | 1 | | Pocket: tap outside (easy). Pages: top-left only (hard). Android Back leaves the game (B6) |

## 2. Findings, most important first

Sizes: SMALL (an evening, a file or two), MEDIUM (a day, several files, snapshots to re-accept), LARGE (days, a new system or art). For every proposal: no save key or field is dropped (rule 3), new fields get defaults, snapshots are re-accepted only after reading the diff, and the piece gets its one Meaning sentence in the handoff before it is built.

### Broken (bugs, exploits, dead ends)

#### B1. From two fires, the keepers give without limit, and a full bag wins every duel

**What I measured.**
- From two fires every battle item costs 0 (`app.js:529-530`, `HELP_ITEMS` and `priceOf`), and each tap on "Take a Super Potion" adds one. There is no cap per tap, per visit or per day (`app.js:547-555`). In `s12.py`, 25 taps at Quartermaster Tove gave 21 Super Potions and 5 Frost Wards for 0 essence (`26-shop-two-fires.png`).
- In a duel, a Super Potion is used for you each time the lead drops under 30% HP, with no limit per duel (`action.js:305-309`, called on every hit at `action.js:338`). A Ward and a Whetstone are used at every duel's start (`action.js:403`).

Win rates, `mash`, party `2:8,1:7,1:6`, 150 fights each:

| Bag | Glacia | Blaze | Captain Marlo |
|---|---|---|---|
| empty | 38% | 37% | 9% |
| 2 Potions | 56% | 45% | 14% |
| 1 Super | 57% | 47% | 16% |
| 2 Potions, 1 Super | 64% | 57% | 23% |
| 2 Potions, 1 Super, 1 Ward | 73% | 67% | 35% |
| 3 Supers | 73% | 62% | 28% |
| 10 Supers | 91% | 75% | 55% |
| 10 Supers, 1 Ward, 1 Whetstone | **97%** | **91%** | **83%** |

**Why it matters.** The full review tuned every duel to 55 to 70% on mash (`full-review/07`, item 3). Twenty taps at a counter undo it, and Marlo, the hardest trainer, becomes a formality. It also turns "Take what you need" into "take everything": a player who learns it stops reading fights. The decision behind free help (the keeper gives what you need, then only talks) is right; the missing piece is "what you need".

**Proposal (SMALL).** The keeper tops you up to what you need instead of giving one per tap: free items fill the bag up to 2 Potions, 1 Super Potion and 1 of the city's item, once a day per keeper. The choice reads "Take what you need" and sets those counts. Paid items before two fires are unchanged. From the table, a full "need" bag (2 Potions, 1 Super, 1 Ward) lifts Glacia and Blaze into or just above the 55 to 70% band and leaves Marlo a fight (35%). Old saves keep whatever they hold. Re-run `itemduelsim.py` and `itemtest`, `shoptest`, `itemsim` after.

#### B2. The pocket opens in the middle of a duel and everything in it works

**What I measured** (`s14.py`, `s15.py`, `28-pocket-in-duel.png`). The portrait stays on the HUD in a duel (`app.js:1811`, no duel check in `openMenu`, `app.js:82`). Opening it pauses the fight. From there, mid-duel:
- "First" reorders the walkers while paused. The fighter changes on close, with none of the duel's swap delay (the duel's own swap is the action button, one at a time).
- "Page", then "Evolve", gives the fighting critter +20% stats mid-fight (health keeps its share, `action.js:113-116`).
- "Page", then "Let it go", released the critter that was fighting; the duel went on with the next one.
- "Go home" sends the fighter walking off the map.
- Making a knocked-out walker "First" leaves the pocket saying it "walks first" while another fights.

**Why it matters.** A pause with a full party editor is a second, stronger swap system that the duel's design never planned, and a way to lose a critter by accident in the most stressful moment.

**Proposal (SMALL).** While `ACT.dueling()`, the portrait does nothing (or opens the pocket read-only: names and health, no buttons). `duelflowtest` gains the check.

#### B3. Letting go has no real guard, and the last walker can go

**What I measured.**
- The confirm is a second tap in the same place (`base.js:1079-1090`, "Tap to confirm" replaces "Let it go" at the same spot, 174 x 56 at the bottom-left, the easiest zone). Two taps 60, 150 or 250 ms apart released the critter every time (`s17.py`).
- A walker's page away from home has "Let it go" (`03-page-top.png`). With one walker, "Go home" is hidden (`app.js:66`, `party.length > 1`) but "Let it go" is not. Letting it go leaves `party: []` (`s4.py`).
- With nobody walking, the pocket says "No one walks with you yet." (`10-pocket-empty.png`), but a critter still leads: `H.lead` falls back to the newest kept critter (`app.js:1664-1668`). In `s5.py` Morclaw led and fought with an empty party.
- Undo does not exist. A released critter can come back one spawn in three on its home zone (`app.js:1673`), which a player cannot plan on.

**Why it matters.** It is the only destructive act in the menus. It sits in the thumb's easiest spot, a fast double tap does it, and the back button that would save you is in the hardest spot.

**Proposal (SMALL).**
- The confirm needs a pause: the second tap counts only after 0.4 s, and it moves to the other half (the armed state shows "Keep it" where "Let it go" was, "Let it go" where "Evolve" was).
- The last walker cannot be let go or sent home ("It stays with you", as the secret critters do).
- With an empty party, the pocket names who actually leads (or `setParty` refuses to empty).
- Whether letting go happens on the road at all is the creative director's question (their B4); measured, the road version costs 4 taps and the home version 3 plus the walk.

Tests: `letgotest` (the delay, the last walker), `menutest` (empty party).

#### B4. The trainer level chip is still on the HUD

**What I measured.** `paint()` sets `$('c-lv').hidden = true` (`app.js:15`, full review item 9), but the chip shows "Lv 6" under the portrait (`01-hud-frosthold.png`). `.chip{display:inline-flex}` (`shell.html:84`) beats the `hidden` attribute, and only `#c-esschip[hidden]` has a rule (`shell.html:306`). `getComputedStyle` reads `display: flex` with `hidden: true` (`s2.py`).

**Proposal (SMALL).** Add `#c-lv[hidden]{display:none}` and a `hudcheck` assertion that it is not drawn. The creative director found the same (their B6).

#### B5. The Spare Wick is offered only if you happen to stand on the glow as it finishes

**What I measured** (`s7.py`, `s7b.py`; light spent, one wick held).
- Standing on a gathering glow: at 5.0 s the dialog "The day's light is spent. You have a spare wick." appeared.
- Stepping away while it gathered, then walking onto the ready glow: it faded at once and nothing was offered.

The reason is `action.js:255-256`: a glow the light cannot pay for is marked `short` and fades as you come near, before `H.keep` (and so `H.spent`, the wick offer, `app.js:1694`) is ever called. It only gets through when the glow turns ready in the same frame you are on it. A shy critter that settles with no light left never offers it either (`action.js:433-436`).

**Why it matters.** "A held ticket is offered when the day's light runs out" (`ui-review/07`, decision 3) became true only by accident of timing, so held wicks (a bought item for old saves, a chest reward) mostly sit unused.

**Proposal (SMALL).** When a short glow fades within 2 tiles of you, call `H.spent()` once (the same 20 s throttle). Also offer "Use a spare wick" in the pocket under "The day's light is spent" when one is held (one tap, the one place the player already looks for the count).

#### B6. The Android Back gesture leaves the game instead of closing the open page

**What I measured** (`s16.py`). With the pocket open, the browser's Back went from the game to the shelf (`index.html`). There is no `history.pushState` or `popstate` anywhere in `src/world/`. On Android, Back is the thumb's natural "close", and every page here closes only with a top-left or top-right button.

**Why it matters.** The save is safe (local first), but the player is thrown out to the shelf and has to come back in through the title. I could not try this on a phone; the browser test is the same history call.

**Proposal (SMALL).** Push one history entry when any overlay opens (pocket, page, book, basket, map, save, dialog with choices); `popstate` closes the top overlay, as the Escape key already does (`app.js` keydown, `Escape`). `transitiontest` or `menutest` gains a `go_back()` check.

#### B7. A critter kept from the water is level 1 and never walks with you, and its card is the old battle card

**What I measured** (`s19.py`, `34-after-cast.png`).
- The cast opens the old encounter card: "PWR 46", "PWR 57 · 75% hit", "Heals 2% ... every round", "Hits + weakens 3 turns", "Seed 383958", "St.1 · Lv 1". None of these numbers exist in the action fights.
- Its Keep (`base.js:1070-1077`) writes `{ seed, stage: 1 }`: no `lv`, so level 1, and no party change. A keep in the grass goes through `actKeep` (`game.js:288-297`): the level it came at, and it walks with you while a slot is free.

**Why it matters.** Full review item 2 ("keeping is never a step back") holds everywhere but the water. A player who uses a Tide Lure (12 essence) gets a Lv 1 critter that goes to the basket.

**Proposal (SMALL to MEDIUM).** The water's keep goes through `actKeep` with a level from the region's `WILD_LV` band, and the card shows the kept page's four moves (no numbers). Whether the cast should end in the bank gather instead is the creative director's question 1; either way it should use `actKeep`. Tests: `fishtest`, `keeptest`.

### Friction (it works, but costs too much or hides what you need)

#### F1. Choosing who walks with you is still a trip home, and every keep after the first day goes there

**What I measured** (`s6.py`).
- From the middle of Frosthold to the basket: walk 8 tiles to a signpost, "Look at the map", tap Sproutvale, "Travel here", walk 37 tiles from Home's door to the Lab, "Enter lab", walk about 5 tiles, "Look in the basket", "Remove", "Add", close. **8 taps, about 50 tiles (12 s), 2 place changes.** Getting back is 3 more taps and a walk to a post or Home's wall map.
- A keep joins only while a walker slot is free (`game.js:294`). The slots fill with the first two or three keeps of day one; at about 16 keeps a day (`06-income-and-items.md` 3.3), every later keep walks home. The strongest new keep of the day is used only after that trip.
- The basket's Add is disabled while three walk; a swap is always Remove then Add, with no word on why Add is grey (`15-basket.png`).

**Why it matters.** The full review's "Go home" (2 taps) fixed sending away; bringing one in is unchanged. "What you keep comes with you" works on day 1 and stops after.

**Proposal (MEDIUM), for the creative director and Dan.** Keep the basket as the place to choose. Add one thing to the pocket: the critters kept *today* that walked home are listed under the walkers as "Gone home today", each with "Call back" (it swaps with the walker you pick, and the one sent walks home). Today only, so the house stays where the collection lives. Measured cost: 3 taps instead of 11 and a round trip. If the creative director objects, the fallback is SMALL: when slots are full, the keep's walk-home toast is the moment, and the pocket's first open after it offers that one swap once.

#### F2. Evolve spends essence blind, with no word on what it gives and no moment when it happens

**What I measured** (`s4.py`, `03-page-top.png`, `06-after-evolve.png`).
- The page shows "Evolve (−15)" and no essence (the book has no header, `game.js:392`). Essence is visible only at a shop counter or in the Settings page's header (`20-settings.png`).
- One tap evolves: no confirm, no sound (the `evolve` event only feeds the old quest progress and the play stats, `base.js:610`, `game.js:48`; `evolve()` plays nothing, `base.js:1092-1099`), no change shown. The sprite and the name swap (Kipvy became Kipmane).
- After it, "Evolve (−60)" is grey with 26 essence, and nothing says why.
- What it gives is never shown: stage 2 is +20% to every stat and stage 3 is +40% (`base.js:175`, `boost = 1 + 0.2 * (stage - 1)`), the worth of about 7 and 13 levels at 3% a level (`game.js:22`). It is the cheapest strength in the game and the main essence sink (`full-review/07` item 14).

**Proposal (SMALL).**
- Under the button, one line: "You have 41." (or the creative director's words); the grey button reads "Needs 60".
- On tap, a 0.6 s change on the card with the existing `light` or `claim` sound (Reduce motion: none).
- Whether a confirm is needed is open; I would not add one for a 15 essence spend, and I would for 60.

Tests: `evotest`.

#### F3. Items: what they do is never shown, what you carry is shown only at a shop, and potions never help in a wild fight

**What I measured.**
- Item descriptions exist only in `renderBag` and `renderShop` (`app.js:502-540`). The Bag panel has no opener ("no Bag page"), and the shop panel opens only where a shop has no keeper (`app.js:1538`); every shop has one (`shoptest`). The shop conversation's choices carry a name, a price and "(have N)", nothing more (`app.js:551`, `18-shop.png`). The descriptions are unreachable.
- What you carry shows only on those shop choices. From four fires the keepers only talk (`app.js:548`), so the count is shown nowhere.
- Potions, Remedies, Wards and Whetstones act only in duels (`action.js:338`, `403`). A wild fight never uses them, and no word says so. The old words still say "in battle".
- Before two fires, what is worth buying is clear in the numbers: 1 Super (7) helps as much as 2 Potions (6), and a Ward (5) adds about 10 points (table in B1). The player cannot see any of it.

**Proposal (SMALL).** Each shop choice gets a second line, the keeper's own short sentence of what it does ("For when it is nearly down." / "Takes the edge off the next few blows."), in the creative director's words. The pocket's light line gains what you carry when you carry something ("2 Potions, 1 Super Potion"), so the count survives the fourth fire. No Bag page.

#### F4. The pocket does not show a walker's level or health, and the bench's health is never shown

**What I measured.**
- Walker rows show name, type and "walks first" (`app.js:63-68`, `02-pocket.png`). No level, no health.
- Health heals by itself: the lead at 3% a second after a few quiet seconds (15% to 100% in 29 s, logged against the clock in `s5.py`); the bench at 1.5% a second, and a knocked-out bench critter comes back at 25% after 40 s (`action.js:453-454`). Outside a duel, health shows only as a bar about 30 x 4 px over the lead (`12-hurt-lead.png`).
- So before talking to a trainer, the player cannot tell whether the second walker is still down.

**Proposal (SMALL).** The walker row shows "Lv 7" and a short health bar (from `ACT.benchList()` and `ACT.hero`, already exposed). Read-only, no numbers needed.

#### F5. The book and the basket do not scale to a real collection

**What I measured** (`s10.py`, `s11.py`, 60 kept critters).
- Fern's book: the list is 6606 px (8.9 screens). The type chips cut it well (Stone: 5 of 60, one tap), but the chips are 36 px tall, under 44 (`23-book-60.png`).
- After reading a page from the middle of the list (scrolled to 4000 px), "Collection" brings you back to the top (`scrollTop` 0). Reading five critters in a row means scrolling five times.
- The basket: 4674 px (5.5 screens), no filter, ordered by a hidden "power" after the walkers (`app.js:490-491`).
- The page's "How it fights" stat bars have no numbers (`game.js:409`) and are drawn against 200 (Kipvy at Lv 7: HP 27 fills 14%, ATK 57 fills 28%; Morclaw at Lv 9: HP 69 fills 35%). Comparing two critters by eye across two pages is guesswork (`25-page-howitfights.png`).

**Proposal (SMALL).**
- Remember the book's scroll position when a page opens, and restore it on back.
- The basket sorts by level, highest first, after the walkers, and gets the same one-tap type choice as the book (or the creative director's single "by kind / by when" switch; their question 4: the book is 1.9 screens at 10 kept, 3.3 at 20, 4.7 at 30 and 8.9 at 60 (`s20.py`); I would want the switch from about 20).
- Chips at 44 px.
- Comparing: when a walker's page is open, the stat bars draw the lead's bars as a faint outline behind, so "stronger or weaker than who walks first" is read at a glance. No numbers.

#### F6. Pages are hard to leave one-handed, and a walker's page leads into the whole book

**What I measured** (`s3.py`).
- A page's back button sits top-left, 120 x 44 (`03-page-top.png`), the hardest spot for a right thumb. The destructive "Let it go" is at the bottom-left, the easiest.
- A page opened from the pocket returns to the world, not the pocket: three walkers' pages cost 9 taps.
- Under it, a "Collection" link, 127 x 20 px, opens the full book with every kept critter, Evolve and Let it go, anywhere (`05-collection-away.png`). Dan's decision is "only the walkers' pages away from home" (`05-decisions.md`). The creative director raised it (their B1).
- "How it fights" is a 300 x 18 px target.

**Proposal (SMALL).** A page opened from the pocket closes back to the pocket, with a "Next walker" button at the bottom beside the actions, so three pages are 4 taps. "Collection" leaves the walker's page. The fold's summary gets 44 px of height.

#### F7. "Go home" is one tap, with no way back but the Lab

**What I measured.** "Go home" acts at once: the menu closes and the critter walks off (`app.js:77`). Bringing it back is the F1 trip. In the lead's row, "Go home" sits where the other rows have "First" (`02-pocket.png`), and with Larger text the buttons wrap differently per row (`31-pocket-bigtext.png`).

**Proposal (SMALL).** The same armed second tap as letting go ("Go home?"), with the B3 delay. Every row puts its buttons in the same order (First, Page, Go home), with First left empty on the lead.

#### F8. The four fires and the essence count are found under "Settings"

**What I measured** (`s9.py`, `21-settings-top.png`). The pocket's Settings opens the Records page scrolled to its Settings block (`app.js:100`). Above it sit "The four fires" (the only place your fires are listed) and a header with "20/20" light and the essence count (the only place essence shows outside a shop). A player looking for their progress or their essence has no reason to open Settings.

**Proposal (SMALL, with the creative director).** Settings gets its own page (their B3). The fires go where the creative director places them (their M2). Essence goes on the evolve line (F2) and the shop counter, nowhere else.

#### F9. Larger text pushes Save and Settings off the pocket

**What I measured** (`s18.py`, `31-pocket-bigtext.png`). With Larger text the pocket is 681 px of content in a 647 px panel. The Save and Settings tiles sit at the bottom edge with their labels cut off, and each walker row wraps its buttons onto two lines in a different order.

**Proposal (SMALL).** Under Larger text, the walker rows put their three buttons on one line below the name (each at least 44 px), and Save and Settings join the top bar as two icon buttons beside close and sound. `menutest` checks the panel does not scroll at 390 x 844 with Larger text.

#### F10. Small type on the pocket and Settings

**What I measured** (`s9.py`). The pocket's "The day's light: 20 left" is 12 px and its cloud line 11 px. On the Records page, the fires' status is 11 px and the settings' descriptions 12 px. Dan's floor is 13 px for labels (`05-decisions.md`). This is the creative director's area; I list it because the light left is a number the player plans the day with.

### Missing

- **M1. Health and level in the pocket** (F4).
- **M2. What an item does and what you carry** (F3).
- **M3. An undo**. A let-go or a send-home mistake costs a trip or the critter. With the B3 and F7 guards, I do not think an undo is needed.
- **M4. A way to bring today's keep along without a trip** (F1).

### Good, keep

- **G1. The shop conversation.** One tap on the keeper and the four choices are already up, each 278 x 48 px in the bottom-right, the easiest zone. Each purchase is one tap, the choices stay, "(have N)" and the counter update at once. Two purchases took 4 taps (`s8.py`, `18-shop.png`). Fix the limit (B1) and the missing words (F3); keep the shape.
- **G2. The pocket.** One tap from anywhere, every target at least 44 px at normal text, a tap anywhere outside closes it (that is the easy zone), and "First" keeps the focus on the walker you moved (`menutest`).
- **G3. The map is never far.** On ten maps, the nearest signpost is a median 9 to 14 tiles away (2 to 3.5 s), 15 to 30 tiles at the 90th percentile (`s13.py`). A place's tap area is a 48 px disc (`app.js:241`), and "Travel here" sits low in the card (`14-map-town-selected.png`).
- **G4. Healing needs no menu.** Stand still and the lead is whole in under 30 s.
- **G5. Help used for you.** In a duel, items act at the right moment with zero taps. At the water, the lure is offered at the cast (2 taps) and asked again only when what you carry changes (`app.js:1599-1606`).
- **G6. The page's actions** are 174 x 56 at the bottom, where a thumb rests. Only their guard is wrong (B3).

## 3. Questions for the creative director

1. **Calling back today's keep (F1).** Does a "Gone home today" list in the pocket, limited to the day's keeps, break "the house is the menu"? If yes, what is the smallest thing you would accept that saves the trip home for the strongest new keep?
2. **The keeper's "what you need" (B1).** The numbers say the keeper should top you up to about 2 Potions, 1 Super Potion and 1 city item once a day. Can that be one choice in the keeper's voice ("Take what you need") rather than three priced lines?
3. **Item words (F3).** One short sentence per item, said by the keeper on the choice: is that telling, by your rule, or is it a person describing what they hand you?
4. **Evolve as a moment (F2).** What should the 0.6 s look and sound like, so it reads as growing and not as a purchase? Should the name stay (your W2)?
5. **The last walker (B3).** Is "It stays with you" right for the last walker, or should letting go be home-only, as your B4 suggests? Measured, the road version is 4 taps and the home version 3 taps plus a walk.
6. **Health in the pocket (F4).** A bar or the critter's own pose (curled up when hurt)? I need it read in under a second.
7. **The duel lock (B2).** Should the portrait do nothing in a duel, or show the walkers read-only? Both fix the exploit.

## 4. What I would build first

1. **B1**, the keeper's "what you need" cap, then `itemduelsim.py` again on Glacia, Blaze and Marlo. It is the one finding that breaks the balance the full review tuned. SMALL.
2. **B2**, the pocket locked in duels. SMALL.
3. **B3** and **F7**, the delayed confirm, the last walker kept, the pocket naming who really leads. SMALL.
4. **B4**, the level chip CSS line, and **B6**, Back closes the top overlay. SMALL each.
5. **F2**, **F3**, **F4**: essence on the evolve line, one item sentence and the carried count, level and health on the walker rows. Together they answer "what will this do, and what do I have", the question the menus never answer today. SMALL each.
6. **B5** (the wick), **B7** (the water's keep through `actKeep`), **F5** (scroll memory, basket sort), **F6** (page back to pocket). SMALL each.
7. **F1** after the creative director and Dan decide. MEDIUM.

Tests to run when built: `@smoke`, then `itemtest`, `shoptest`, `itemsim`, `duelflowtest`, `letgotest`, `menutest`, `evotest`, `fishtest`, `keeptest`, `baskettest`, `dextest`, `hudcheck`, `a11ytest`, `compattest`.

## 5. What I could not judge

- **Touch on a phone.** Reach and target sizes come from bounding boxes at 390 x 844, not a thumb. The double-tap release (B3) used mouse clicks 60 to 250 ms apart; a real thumb's double tap may differ.
- **The Back gesture** was tested as the browser's history call, not on an Android device.
- **Sound.** No sound was heard; the missing evolve sound is read from the code.
- **Feel and tempo.** The 29 s heal, the gather timing that decides the wick offer, and the pause a duel gets from the pocket were logged over real time; whether they feel right can only be judged by playing.
- **People.** Whether players find the basket, read the shop's choices, or ever notice that potions do nothing in the grass needs someone playing it. The duel bots never dodge, so every win rate is a floor.
