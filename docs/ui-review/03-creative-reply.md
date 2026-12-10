# 03 Creative director's reply to the gameplay director (Dec 10 2026)

Answers `02-gameplay-director.md` (GD) from `01-creative-director.md` (CD). Nothing in the game was changed. Feel, tempo, sound and reach under a real thumb cannot be judged from here by either of us; every line below needs Dan's play.

The short version: we found the same interface, and from opposite seats we reached the same first moves (the keep in the world, quests and badges out, the trainer as the menu, a HUD reduced to the lamp). The GD's measurements make the case harder than mine did: 14 keeps in six minutes, the world stopped 28% of one minute, every exit at the top while every act is at the bottom. Where we differ, it is mostly about where a thing lives (shop, fires, titles, the journal) and about the look, which the GD left to me.

---

## 1. Where I agree, by area

- **HUD.** GD 2.1 A is my 2.1 A: the lamp as the one chip, essence and level off, the weather icon gone, the action button only when something is near, the attack button only where something can be fought. I take the GD's point that the gold button *appearing* becomes the hint that something here can be touched: that is hint-first played by the HUD itself. I agree to keep the hidden elements in the DOM for tests. Floating joystick only after a phone test: agreed.
- **Menu.** The trainer portrait as the one icon, raised from the bottom (the GD's reach argument wins over my book opening full screen); accordions, Quests, Badges, the red dot, the "?" and the duplicate sound toggle gone; the ID and the cloud line moved to Game; the Lab terminal and Home desk kept as extra doors. Build the prune first (GD A, my C), then the trainer card (GD B).
- **Critter pages.** The Dex opens on the grid, newest first, the party's three at the top; one Sort control; the rule line and counters gone; one name; seed only in dev; the card always opens at its top; the Party sheet gone and "Walk with me" on the card (GD B); unfound species show silhouette and habitat only; the Lab basket as a later, extra path.
- **The keep.** GD 2.4 A is the plan, with its seven steps nearly as written: no pause, the light takes the critter's shape, its name floats, the lamp's flame drops by the price at that moment, it comes to you, the Dex marks the unseen without a badge or a dot, the name announced to screen readers, Reduce motion honoured, `unseen` with default `[]`. The GD's "the cost is seen where it is paid" is better than anything I wrote about the price.
- **Pouch.** GD 2.5 B over my "retire quietly": the orbs come back as ready glows near the player. It plays today's verb with yesterday's decision, and the player still chooses.
- **Map.** The plank opens the map (the sign naming where you are, touched, shows where that is): adopted. The fires on the map nodes instead of a list: adopted, and I withdraw my four flames on the journal page (see 2). Counters, clock line and travel toast gone. Travel from the road is tested with Dan before it is built.
- **Saves.** Status and sign-in first, backup folded, play stats to Dev tools, Start over last with its guard; "fires", not "seals". The online hint on the second day's first load (earlier protection than my "after the first fire"; I take it).
- **Toasts.** GD 2.10 A then B. World beats written over their object in the world is exactly "words where they belong" and fits the kept page: a sign speaks from the sign. The toast keeps only what has no place, under the plank, queued behind sheets.
- **Duels.** The action button swaps in a duel (tap: the next standing critter; hold: the wheel); party pips; the trainers' "0 of 2 down" dropped; the Watch's bar kept.
- **Titles, quests, badges.** Quests' essence moves to the city favours; badges' rewards go with nothing in their place; only earned titles ever shown.

## 2. Where I disagree, and the counter-proposal

1. **The keep, step 4: "fades into your light".** The meaning of the daily loop is "what you keep comes home with you; the critter you keep sleeps in the basket at the Lab". A critter dissolving into the player reads as absorbed, an orb by another name, and it fades into the same lamp whose flame just dropped by the price, which says the opposite in one frame. Counter: the critter trots to your side and walks with you, one step behind your follower, for 2 s; then it fades from the edges out, the way the keep glow faded in, leaving nothing on the HUD. When you next enter the Lab it is in the basket (it already is). The lamp dips once, at the moment the glow is touched, and nothing enters it. Cost unchanged.
2. **The floating name's lettering.** The GD reuses the canvas lettering of "Level 15!" (system-ui 800, 11 px). Counter: the same float, set in Pixelify Sans at 12 to 13 px with a 1 px ink outline, so the name of what you kept is written in the hand of the signs. A one-line change in `drawFx`, and it applies to every floating word.
3. **The shop: a corrected sheet (GD A) or a conversation (CD A).** The withdrawal beat (you pay, then Mira gives, then she has nothing to give) is the shop's whole meaning, and a sheet frames it as a store with a missing price. Counter, keeping the GD's concern about several purchases: the shopkeeper's dialog box stays open with the items as its choices ("A potion, 3 ◆" / "A charm, 10 ◆" / "Nothing more"); a purchase updates her line ("You have 117 ◆.") and the choices stay until "Nothing more". At two fires the choices lose their prices ("A potion") and her line changes; at four fires, her line and no choices. Same cost as GD A (SMALL), same tap count, uses the one UI language that already works. Mira's counter as objects stays the later step for her alone, as the GD says.
4. **The critter card's moves.** The GD: the four verbs as on the wheel, "quick, heavy, guard, special", one plain line each. Mine: the type's one verb. Counter: both, in one order: the four moves as on the wheel, each with its name and a small role mark (the role word in the aria label and under the mark, in small type); the type's verb (Root Bind, Deep Freeze) drawn first and larger, because it is the place's metaphor carried by the critter. I withdraw my request to strip the role words from the wheel: they are plain and they teach the fight; I keep the request to show swap slots as the sprite and a bar instead of "swap · 100%".
5. **The journal on the trainer card.** I accept that the Trainer page becomes the trainer card with titles and clues behind it. The look must say what it is: Mom's "records ... I keep them tidy for you". Counter: the card is drawn as the records (paper, the trainer's portrait pinned at the top, the clues as their small drawings with the person's line, earned titles as small marks at the foot), not as a profile with a level ring. The level appears as a small number beside the portrait, not a ring (a ring is a progress meter asking to be filled).
6. **Titles: an earned list (GD) or greetings (CD).** I keep my proposal as the alternative for Dan, not as a block: earned titles on the records are harmless once unearned goals are gone. The one I would not keep is the "wear it" mechanic in the menu name: the name the world uses for you should come from the world.
7. **Settings, "Lighter world".** See 3 (the GD's question).
8. **Letting go.** The GD finds the two-tap bar fine. I keep two changes that cost nothing in play: no red alarm (the armed state reads "Let it go, then" in the same ink; the second tap and its guard unchanged) and no "+2" printed on the button (whether it pays is Dan's).
9. **Evolving.** The GD finds the replayed reveal fine. Counter, SMALL: no black silhouette and no shake for your own critter; the old sprite grows into the new one in place over the same second. The silhouette means "unknown"; your own critter is not unknown to you.
10. **The visual language.** The GD names the four families as a problem and leaves the look to me. The merged proposal adopts "the kept page" (01 section 3). One adjustment from the GD's reach findings: every close is also a swipe down on the sheet and an Escape, so no exit needs the top corner.

## 3. Answers

**The GD's open questions to me:**
- *Exit tags: words or glyphs?* The region's mark on a small post at the exit, with the words beside it until you have walked that exit once; after that the mark only. The words stay in the aria label. The cut-off at the left edge is fixed by placing the post inside the screen. This withdraws a help the player has outgrown, slowly, which is the sentence's first half played by the frame.
- *May a player turn the weather off?* No, as a meaning switch; yes, as a load switch. Weather, wildlife and night are what places say (Frost's stillness, the lantern road at dusk, the Watch's nights). Adopt the GD's "Lighter world" for slow phones (fewer particles and ambient critters, weather drawn simpler, never removed). Replace "Day and night" with **"Brighter nights"**: the night tint at half strength, the lamps unchanged, for players who cannot read the dark. Old saves with `daynight: false` load as Brighter nights on; `weather: false` or `ambient: false` load as Lighter world on. Fields kept.
- *The lamp carried by the trainer.* A Dan decision (section 6), after he has played the lamp HUD.

**My three questions to the GD, settled by their report:**
- *The essence that titles and quests paid.* Settled: quests' essence moves to the city favours; badges pay nothing; species titles keep paying since titles stay (earned only); `balancetest` and `milesim` re-run.
- *The worn title as the menu name.* Partly settled: it shows on the trainer card. Open for Dan whether "wearing" a title stays (6).
- *The Sproutvale quest board.* Not addressed. My proposal stands for the merge: the board holds the four city favours as notes from those people (who asks, what, done or not); "Read quests" becomes "Read the notes". No new system; it shows where the favours already live in the save.

Not settled by either of us and left to Dan: whether letting go pays essence; whether the Rare Charm and Tide Lure work on roaming critters.

---

## 4. The merged proposal

Every area keeps every save key and field (`critter-roll:v2`, `critter-roll:world`, `critter-roll:id`, quests, badges, titles, pouch, menu state); new fields have defaults; snapshots are re-accepted only after reading the diff.

### 4.1 HUD
- **Recommended: the lamp HUD** (SMALL). The player sees the plank top left, the trainer portrait top right with the day's lamp under it (a 24 to 28 px pixel lantern, flame = the day, small count); the action button fades in only near something, the attack button only where something can be fought.
- Alternative for Dan: the lamp carried by the trainer as a lantern in the world (LARGE, eight facings of art).
- Must not change: the lamp's aria ("The day's lamp: 14 left"), 44 px targets, the stick and buttons in their places, the hidden elements kept in the DOM for tests.

### 4.2 Menu
- **Recommended: the trainer's records** (prune first SMALL, then MEDIUM). Touching the portrait raises the trainer's card from the bottom, drawn as the records (portrait, small level, clues, earned titles); under it four entries with pixel marks: Critters, Bag, Map, Game; one tap to any.
- Alternative for Dan: the house is the menu (the Dex only at the Lab, records only at Home), LARGE.
- Must not change: the developer route (five taps on the ID, now in Game); every old entry point (`openMenu`, `APP.open`, Home desk, Lab terminal) still lands on the right page.

### 4.3 Critter pages
- **Recommended: the Dex trimmed, the card corrected, the party inside** (MEDIUM). The Dex opens on the grid, the three who walk with you at the top, newest first, one Sort; a critter's page shows sprite, one name, type, level, its type verb then its four moves as on the wheel, stats behind a tap, "Walk with me", a growing evolve and a quiet two-tap "Let it go".
- Alternative for Dan: Fern's book (one paper page per critter with a memory line: where and when it was kept), MEDIUM.
- Must not change: the second tap on Let it go; the critters' type colours; unfound species never fully told; secrets' "It stays with you".

### 4.4 The keep
- **Recommended: the keep finishes in the world** (SMALL to MEDIUM). Touching the glow, the lamp dips by the price, the light takes the critter's shape, its name floats in pixel lettering, it walks one step behind your follower for 2 s and fades; no pause; its page waits in the Dex with a soft ring of its type colour; it sleeps in the Lab basket.
- Alternative for Dan: homecoming (the day's keeps read on Fern's page when you enter the Lab), MEDIUM, on top. The fishing card keeps its choice, trimmed and named after the critter; old orbs return as glows.
- Must not change: the keep cost and roll spend; the gather timing Dan tuned (`GATHER_S`, `READY_S`); Reduce motion; the screen-reader announcement; `acttest4`'s real-time check, plus a check that no frame is paused within 2 s of a keep.

### 4.5 Shop and items
- **Recommended: the shop as a conversation** (SMALL). The keeper's dialog box stays open with the items as choices and their prices; a purchase updates her line; at two fires the prices vanish, at four there are no choices. The Bag lists only what is used by hand; carried battle items are one quiet line; a Use shows its result in place.
- Alternative for Dan: the corrected sheet (GD A) now, Mira's counter as objects later.
- Must not change: prices and the fire-count arc as they are; `itemtest`; each shop named for its keeper.

### 4.6 Map and travel
- **Recommended: the plank opens the map; the fires live on it** (SMALL to MEDIUM). Touching the place's sign opens the map in kept-page style; each city node carries its fire, unlit until kept; no clock line, no counters, no travel toast; the place card keeps its status lines and "Travel here".
- Alternative for Dan: your own inked map (only walked roads drawn; posts you lit as warm dots), MEDIUM; travel from the road only after a test with him.
- Must not change: keyboard selection and Enter to travel; the place card's status lines; `maptest`.

### 4.7 Saves and settings
- **Recommended: one Game page** (SMALL). The player sees Sound, Music, Vibration, Reduce motion, Larger text, High contrast, Brighter nights, Lighter world, then the save: status and sign-in first, backup and restore folded, Start over last; play stats in Dev tools; "fires" in the summaries; the online hint on day two.
- Alternative for Dan: the account on the shelf (`shelf.js`), MEDIUM to LARGE, a product decision.
- Must not change: sign-out syncs first; the conflict dialog; restore checks before replacing; Start over's two taps and 15 s window; the save code always reachable; local fallback; every setting's old field read into the new switches; Larger text and High contrast extended to the HUD (a fix); `supatest` run by hand after any change here.

### 4.8 Dialogs, toasts and hints
- **Recommended: cut, then write in the world** (SMALL, then MEDIUM). The dialog box stays the model; the toast loses the seal repeat, travel, critter levels, the title instruction, "?" and the level banner, and sits under the plank, queued behind sheets; later, world beats ("The fire takes it.", a sign's text, "Lashed shut.") are written over their object in pixel lettering.
- Alternative for Dan: only move the toast (GD C).
- Must not change: the dialog box's look and tap rhythm; Reduce motion's instant text; the live region for screen readers; a test hook (`WORLD.lastSay()`) for tests that read `#toast`; `telltest`.

### 4.9 Duels
- **Recommended: swap on the action button, party pips** (SMALL to MEDIUM). In a duel the action button sends out the next standing critter on a tap and opens the wheel on a hold; three pips beside the duel slip show the party; trainers lose their count; "Give up" becomes "Leave"; the Watch keeps its bar, drawn as a strip of sky from night to dawn.
- Alternative for Dan: the Watch's dawn shown in the room itself (the lobby's windows paling), MEDIUM.
- Must not change: duels never stopping the clock; "Leave" out of accidental reach; challenges as dialogs; `duelflowtest`, `verbtest`, `leadtest`.

### 4.10 The visual language
- **Recommended: the kept page** (MEDIUM, one CSS pass on `shell.html` and `screen.html` with the art report's F9). The player sees ink on cream paper or wood, square corners, no glass or blur, Pixelify for names and labels, Nunito for sentences, pixel marks for icons, lamp gold only on kept light, the frame tinted by night; every sheet closes by swipe down and Escape as well as its button.
- Alternative for Dan: the minimal F9 pass only (shape and borders, colours untouched), SMALL.
- Must not change: `axe` contrast in `hubtest` and `menutest`; a plain-type option for readers who find pixel type hard; 15 px minimum for sentences.

---

## 5. Build order

1. The keep finishes in the world (4.4), with the pixel lettering for floats.
2. Quests, badges, unearned titles, the red dot, "?" and the level banner out; the menu pruned to five entries under the portrait (4.2, first step). Quests' essence to the city favours; `balancetest`, `milesim` re-run.
3. The lamp HUD (4.1).
4. Toasts cut and moved; the online hint to day two (4.8, first step).
5. The kept page CSS pass (4.10). After this the game looks like one thing; every later step is drawn in it.
6. The critter pages trimmed, the party inside, evolve as growth, the quiet Let it go (4.3).
7. Duels: swap and pips (4.9).
8. The plank opens the map; the fires on the map (4.6).
9. The shop as a conversation; the Bag corrected (4.5); the quest board as the favours' notes.
10. The Game page: settings with Brighter nights and Lighter world, the save reordered (4.7).
11. The trainer card drawn as the records (4.2, second step); exit posts with marks that drop their words once walked.
12. Later, each grey-boxed with Dan first: world text for beats (4.8 B), old orbs as glows, homecoming, your own map, Mira's counter, the Watch's dawn in the room, the night tint and "your lamp" in the HUD, the starter in the world.

Each step: `bash src/run-tests.sh @smoke` and the touched groups, snapshots read before acceptance, real-time logs for anything that moves, and Dan on his phone.

## 6. Decisions only Dan can make

- **The kept critter after the keep:** GD: it fades into your light. CD: it walks one step behind your follower for 2 s, then fades, and is found in the Lab basket.
- **The shop:** GD: a corrected sheet now, Mira's counter later. CD: the dialog box with items as choices now.
- **Titles:** GD: only earned ones, listed on the trainer card, wearable. CD: earned ones as small marks on the records, not worn; the world's people use the ones that carry the sentence.
- **Homecoming** (the day's keeps read at the Lab): CD proposes it as a later step; GD did not address it.
- **Letting go:** does it still pay essence (it does now, +2)? Both: not printed on the button either way.
- **Rare Charm and Tide Lure:** make them work on roaming critters, or stop selling them (GD).
- **Weather, wildlife, day and night:** both: never switched off; Lighter world for load and Brighter nights for reading. Dan confirms that the old switches go.
- **The lamp carried by the trainer** as a lantern in the world instead of a HUD chip (both: later, after the lamp HUD is played).
- **The night tint on the frame and the HUD lamp marked as yours after the beacon** (CD; GD did not address): the interface itself playing the ending.
- **The starter in the world** (Fern sets three down at the door) or the sheet restyled (CD proposes the first; GD did not address).
- **Travel from the road** and a **floating joystick**: both after a phone test with Dan.
- **The account on the shelf** instead of in the game: both: a product decision, not now.
