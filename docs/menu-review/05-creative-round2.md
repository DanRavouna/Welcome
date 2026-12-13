# 05 Creative director, round 2: settling the open points (menu review)

Written Dec 13 2026 against `04-gameplay-reply.md`, read whole. Their reply answers my `01`; my `03` crossed it, so some of their questions were already answered there. Below are only the points still open between us. Dan's word for this review: "I don't want to guide anything, ask them until they come to a decision." So every point ends in one decision I would build; where I still differ, I give my final position and the smallest concession I accept. Art Dan draws himself is built now as a placeholder. Dan's rule: only what both directors agree on goes forward. New claims were checked in the code. Nothing in the game, the tests, the snapshots or the other docs was changed.

The sentence: **home is something someone keeps lit for you, and the journey ends when you become the one who keeps it (you no longer need someone to keep it for you).**

## 1. The open points

### 1. Bringing today's keep along without a trip home: COUNTER (final position and my one concession)

We agree on the problem, measured by them: from day one every keep after the first two or three walks home, and using it costs about 11 taps and 100 tiles there and back.

**My final position: "Walk with <name>" at the keep, in the world.** I answered their question in `03` (question 1); here it is restated with their concern built in.
- When no walker slot is free, the kept critter already walks beside you before it turns for home (`KW_WITH_S` = 3 s, `action.js:275`, `292-293`). The walker is visible to the rest of the code through `ACT.kept()` (`action.js:613`), so the action button can see it.
- While it walks beside you, the action button reads **"Walk with Nibbris"**. One tap: it stays at your heels, and the walker at the end of your order turns and walks home instead, with the same leave walk.
- One tap, against their three (portrait, "Call back", pick a walker). Nothing absent is shown on the road, and nothing is called from a distance.

**Why not their row.** Dan decided that away from home you carry only who walks with you (`05-decisions.md`). A "Gone home today" list is the basket's list carried on the road; limiting it to today does not change what it is. And "Call back" summons; the keep's sentence is that what you keep "comes with you when you go to it". The basket stays where you go for the ones you let walk home.

**My concession, the largest I can make, and it answers their "decide later":** a full-slot keep does not turn for home after 3 s. It walks behind your walkers, unchosen, **until you leave the place** (the next map change). While you are on that map:
- stand by any of them and the action button reads "Walk with <name>"; one tap swaps it with the last walker in your order, and that walker joins the unchosen ones behind you;
- several keeps can trail you, so you can compare today's keeps before choosing, which was the point of their row;
- when you leave the place, every unchosen keep turns and walks home with the leave walk, and the basket holds them.

This keeps their gain (decide later, compare, no trip, one tap) and keeps the rule (nothing absent in the pocket; you go to what you keep, and it is right behind you). The pocket's walker rows stay as they are. If the trail grows long, the gameplay director sets a cap (I suggest four unchosen; a fifth keep sends the oldest home). This is the version I would build. I do not accept a list of absent critters in the pocket.

### 2. Growing where it walks: AGREE (their version, with two conditions)

In `03` I already gave up "only at the basket": growth is the main essence sink and the cheapest strength, and a trip each time is the wrong price. Their §3.6 is better than my own `03` version, because it removes the price from sight.

**Agreed:**
- the name stays through the stages, and the stage's name becomes the species line;
- no gold button and no number; "Grow" in ink appears on a page only when the essence suffices (15, then 60, unchanged), and nothing shows otherwise. I withdraw my "You have 41." and "Needs 60" from `03`;
- a walker grows beside you in the world: "Grow" closes the page, and the keep's motes gather into it while the essence goes in silently; a sleeper grows at the basket the same way;
- Reduce motion: the change only.

**My two conditions:**
1. **It is a stay.** The motes gather only while you stand still, about 1.5 s; moving pauses them, standing again resumes them. That is the game's one verb (`!WORLD.moving()`, as at the beds, the lamps and the gates), so growing is "being tended while you grow", played.
2. **No confirm.** With no price shown and the button present only when it will work, a second tap adds nothing. Not even for the 60 step.

**The sound: `keep`** (`game.js:296`), because the essence that goes in is the light gathered from keeps. They suggested `light` or `claim`; `light` stays for lights that are kept (gates, window, posts), and `claim` is the shop's sound. My smallest concession: `claim` if they find `keep` too long under a 1.5 s stay.

### 3. Letting go pays essence only for a critter kept on an earlier day: AGREE

Their arithmetic holds: a Common keep costs 1 light (`KEEP_COST`, `data.js:89`) and letting go pays 2 (`base.js:837`), so keep-then-release is a farm, and a released critter comes back one spawn in three on its home zone (`app.js:1673`). The keep's date is already saved: `keptMemo` writes `d` (`app.js:112`); the starter (`app.js:459`) and the secret critters (`app.js:1050`) use the same memo.

It also reads right. A critter kept and let go the same day was never yet walked with; nothing is given back for it. A critter that walked with you and goes home to its shore leaves something behind. Silent either way (Dan).

**Agreed version:** the 2 essence only when `d` is before today; a critter with no `d` (older saves) pays as now.

### 4. The water catch lands on the bank, and casting no longer spends the daily free casts: AGREE, with one condition on how it lands

Their answer to my question 1 is the version I wanted most: the cast ends in the grass's own gather, at the same price and odds, through `actKeep`, at the region's level, joining a free slot. I checked the rule they drop: a cast still goes through `game.encounter`, which spends one of the 40 free "sightings" a day (`FREE_SIGHTINGS`, `data.js:87`; `game.js:101-106`) and then a light per cast. The hunt stopped counting sightings; with the bank gather a cast is free and only a keep costs light, as in the grass. "The daily resource is light, never a roll" (`full-review/07`, item 16).

**My one condition: it comes out of the water, it is not knocked down.** `ACT.keepDemo` places a critter already "down" (`action.js:614`). On the bank that must not read as a fight: no health bar, no hit burst, no knock-out. The critter rises with the line, lands at your feet, and its light gathers. This is "what the sea gives back", played.

**Agreed, with what follows from it:**
- odds, the lure, the charm and the returns are unchanged (chosen before it lands);
- a critter you let go that comes back shows its own memory line over it as it gathers;
- a glow the light cannot pay for fades at your feet like any other, and the wick is offered the same way as in the grass (point 5 in section 2);
- once the old pouch critters go into the basket (section 2, point 6), the old roll card has no route left and goes with them.

### 5. The Tide Lure with no seller after the fourth fire: AGREE, Marina keeps selling it

Checked: Tide Shore opens at three fires (`GATES.tide = 3`, `data.js:92`), and from four fires every keeper only talks (`shopTalk`, `app.js:548`), so the Lure is on sale for a short window. One more Lure sits in a Reef Causeway chest (`world.js:600`), once.

**Marina, not the shelf.** "The help leaves" is about being looked after: the five battle items that become free at two fires and stop at four (`HELP_ITEMS`, `app.js:529`). The Lure was never one of them; it is never free (`priceOf` keeps its price). It is not help, it is a tool for reaching toward what you have not met yet, bought by someone who now keeps their own way. A Lure on Home's shelf each week would put it on the wrong side of the line: home giving you hunting gear.

**Agreed version:** from four fires, Marina talks and still sells the one item that was never help, the Tide Lure, at its price. In code: at four fires the shop offers only items outside `HELP_ITEMS`, which leaves the Lure at Coralbay and nothing elsewhere. One rule, no check on a name. Her line at four fires stays hers ("The crate comes back half full with every tide. It always does.", `app.js:693`).

### 6. Items used only when the rival is at or above the lead's level: AGREE

Checked: the Ward and the Whetstone are spent at the start of every duel (`action.js:403`), and the rival's level is at hand there (`duel.tr.lv`, set in `app.js:1381` and `1398`, read in `action.js:386`).

It reads right. Being looked after means help that knows when it is needed. A Ward spent on a route trainer you already outgrew is help that does not know you. The keeper's sentence carries it, without telling a rule: the Ward's line becomes theirs, "For when someone you face hits hard."

**Agreed version:** a Ward and a Whetstone are used for you only when the rival's level is at or above the lead's. Potions keep today's rule (under 30% HP, any duel). No tap, no word on screen.

## 2. Settled in passing

These were left with two options or not answered in `04`. I settle them here unless the gameplay director objects.

1. **The pocket in a duel.** The portrait is dim and does nothing (my `03`, question 7). A read-only pocket still pauses the fight.
2. **The wick.** On the action button while a short glow fades within 2 tiles ("Trim the wick", one tap, no dialog, the glow holds), plus their line under the lantern in the pocket. Their `04` keeps the dialog route; I ask for the button instead, so the fading glow carries no words (`full-review/07`, item 7).
3. **The book.** Their Q4 version: newest first, one "by when / by kind" switch at the bottom, and in "by kind" a row of the eight type marks (44 px each) that jumps to that kind. That is inside my limit, and it answers their `04` question 3.
4. **The basket's swap.** Their Q7: "Walk with you" is never greyed; with every slot full it turns the walkers' buttons into "Sleep here" for one choice. Agree. And a page reachable from each row: agree.
5. **What you carry in the pocket.** Small item marks under the lantern, each with its count beside it ("2"), drawn only when you carry something, with the full names in the screen-reader text. A mark and a number read in under a second; a sentence of item names does not fit the head. If they need words, the names can sit under the marks at 13 px.
6. **Old pouch critters.** Their Q8: kept silently into the basket with the "new" mark, at level 1. Agree. The pouch button and the card go.
7. **"Let it go?" and "Go home?"** as the armed labels, never "Tap to confirm" (their note on `telltest`). Agree.
8. **Free help: per day, per keeper.** Their "Take what you need" fills the bag to 2 Potions and 1 Super Potion once a day per keeper, with the city item one a day. Already agreed in `03`; "You have what you need." when the bag is already there. Per visit would let a player walk out and back in for a refill, which is the unlimited help under another name; per day matches Mom's table and the shelf, which are also one a day.
9. **A walker that is down: a placeholder pose now.** In the pocket its picture is drawn lying on its side (the sprite turned 90 degrees, faded), with its health bar empty. Built now as a placeholder, the way the last UI rework built the lantern; Dan replaces it with a drawn resting pose when he draws one.
10. **The four fires at Home: build them, as placeholder marks.** The fires' own marks (`pxworld.js:412`) over Home's door, lit when kept. Once the Records block goes this is the only place the fires are seen together, and it costs one drawing call. Placeholder until Dan's art.
11. **A second memory line per critter: build it, last.** "Was with you at Wren's beds.", in Fern's voice, at most three, a new optional save field with an empty default.
12. **Growing at the basket by staying only:** not built. Settled in point 2 above: a walker grows where it walks, a sleeper at the basket.

## 3. Proposed agreed list

Ranked by what matters most, one line each. Every item keeps old saves loading (rule 3), new fields default to empty, snapshots are re-accepted only after reading the diff, and each piece gets its one Meaning sentence in the handoff before it is built.

1. **Free help without limit (SMALL)** → "Take what you need" fills to 2 Potions and 1 Super Potion once a day per keeper, the city item one a day; "You have what you need." when full. Re-run `itemduelsim.py`.
2. **The pocket works mid-duel (SMALL)** → the portrait is dim and does nothing while `ACT.dueling()`.
3. **Letting go (SMALL to MEDIUM)** → "Let it go" at the foot of the page in ink; armed, "Keep it" stays in place and "Let it go?" moves to the other half, counting only after 0.4 s; the critter walks off in the world; the last critter "stays with you"; the party can never be emptied; the 2 essence only for a critter kept on an earlier day. "Go home?" gets the same guard.
4. **The level chip on the HUD (SMALL)** → `#c-lv[hidden]{display:none}` and a `hudcheck` assertion.
5. **Back leaves the game (SMALL)** → one history entry per open overlay; `popstate` closes the top one.
6. **The water catch (SMALL to MEDIUM)** → the caught critter rises onto the bank at your feet and gathers (no health bar, no hit), keeps through `actKeep` at the region's level and joins a free slot; casting spends no sightings; odds, lure, charm and returns unchanged; a returning critter shows its memory line.
7. **Growing (MEDIUM)** → the name stays; "Grow" in ink only when it will work, no number; a walker grows beside you while you stand still (about 1.5 s of the keep's motes), a sleeper at the basket; no confirm; the `keep` sound.
8. **The pocket (SMALL)** → the portrait and the lantern with the light left at 13 px or more; the level small; the account line on Save; each walker with its level and a short health bar, buttons on one line in the order Page, First, Go home; item marks with counts; "Trim the wick" when the light is spent; Larger text never scrolls at 390 x 844.
9. **Items (SMALL)** → one keeper's sentence under each choice (what it does, and that it helps when someone fights you); the Ward and Whetstone used only against a rival at or above the lead's level; at four fires a keeper sells only what was never help, so Marina keeps the Tide Lure.
10. **The basket (SMALL)** → it draws a sleeper; a plain title, no rule sentence, no count; walkers first, then sleepers by level; "Walk with you" never greyed, swapping when full; a page from each row; Fern's line when a keep really goes home.
11. **Today's keep without a trip (SMALL to MEDIUM)** → a full-slot keep walks behind your walkers until you leave the place; standing by it, "Walk with <name>" swaps it with the last walker in one tap; leaving the place sends the unchosen home (a cap of about four trailing). No list in the pocket.
12. **The collection stays home (SMALL)** → a walker's page closes back to the pocket with "Next walker"; no "Collection" away from Home and the Lab; the book newest first, a "by when / by kind" switch, the eight-mark jump row in "by kind"; the scroll position kept; the lead's bars as a faint outline on a page; the fold's summary 44 px.
13. **Settings on its own page (SMALL)** → the toggles only; the fires block, the header chips and "Fire-keeper" leave; which fire is kept stays on each region's map card.
14. **The wick's moment (SMALL)** → "Trim the wick" on the action button while a short glow fades within 2 tiles; the glow holds.
15. **Chests and Mom's parcel (SMALL)** → a chest reads its own line, then what is inside with no essence amount and no "!"; Mom's parcel opens into a few motes.
16. **The paper look (MEDIUM)** → Fern's book, the page and the map drawn once in ink on paper; one essence mark; gold only for kept light; the map keeps its 48 px places and a 44 px "Go there" low in the card.
17. **Words (SMALL)** → Settings, map, the starter's "Met at your door.", Fern's count; `telltest` bans "tap", "battle", "level-up" and "X of Y" in menu text.
18. **Dead menus (SMALL)** → the Bag panel, the list shop, the pouch card and the badge, quest and title render work go; old pouch critters go silently into the basket; every save field stays.
19. **The shelf at Home from four fires (SMALL to MEDIUM)** → a shelf by the door with the morning's Potions drawn as jars; taking them is one tap; the bag fills only then.
20. **The fires at Home (SMALL to MEDIUM)** → the four fires' own marks over Home's door, lit when kept; placeholder marks until Dan's art.
21. **A second memory line per critter (MEDIUM)** → "Was with you at Wren's beds.", in Fern's voice, at most three; built last.
22. **A walker that is down (SMALL)** → a placeholder resting pose in the pocket (the sprite lying on its side, faded, its bar empty) until Dan draws one.

## HOLD

None from my side. The one point where we still differ is item 11; my final position and my concession are in section 1, point 1. Everything else above is a decision I would build as written.

## No calls left for Dan

Per Dan's word, nothing is left for him to choose:
- today's keep: the trail behind you until you leave the place (item 11);
- the keeper's help: per day, per keeper (section 2, point 8);
- growing: where the critter is, as a short stay, never only at the basket (item 7);
- the sound of growing: `keep` (item 7);
- a walker that is down: a placeholder pose now, Dan's art later (item 22);
- the fires at Home and the second memory line: built (items 20, 21).

## Still not judgeable from here

- Whether "Walk with <name>" is found by a thumb, and whether a trail of up to four unchosen keeps reads as company or as clutter on a phone.
- The bank gather's feel: rising, landing and 5 s at the water after a bite. Nothing is built, so the times are from the constants, not logged.
- The 1.5 s grow stay, the walk-off after letting go, the 0.4 s guard. Each must be logged over real time when built.
- Any sound.

## Round 4: the last numbers

Written against `06-gameplay-final.md`, read whole. They accepted the trail, growing as written with the essence spent only when the motes land, and every point settled in passing. I accept their four rules for the trail (the button only while you stand still, never during a fight, Reduce motion joins the trail at once, the cap) and the shelf at Home holding 2 Potions and 1 Super Potion, filling to the need. That is the keepers' own need, so home keeps what the keepers kept. The three numbers:

1. **Trailing keeps: agreed, two.** Their reason is measured and it is mine too: you choose by standing near one, and on a 12-tile-wide screen, three walkers and two trailing keeps are already five critters around you. My four was not measured. A third keep sends the oldest home with the leave walk, and the basket holds it, which is where you go to what you kept.
2. **City items in the keeper's daily help: agreed, one Ward or Whetstone in total, the Remedy free.** Their sims put the Remedy inside the noise (61/57/20 against the need's 64/57/23), so it changes nothing in a fight. It also keeps the meaning: every keeper can still hand you something of her own each day (Juniper her Remedy always; Tove or Bea theirs when you carry neither), and "You have what you need." is said when you do.
3. **The wick's window: agreed, from the moment the short glow is ready, while within 2 tiles.** During the gather nothing should hint that the light is short; a button then would be a price shown early, which the full review took off the tender moments (`full-review/07`, item 7). From ready, the glow is being offered to you, and trimming your own wick to take it is the right act. Checked: whether a glow is short is decided once as it gathers (`m.short`, `action.js:255`), so the button can read it from the first ready frame.

Nothing is left open between us on the menus.
