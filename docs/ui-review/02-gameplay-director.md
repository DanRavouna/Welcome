# 02 Gameplay director: the interface from the player's thumb (Dec 2026)

Scope: every screen and element in `00-inventory.md`, judged from the seat of a player holding a 390 x 844 phone in portrait, left thumb on the stick, right thumb on the buttons. Nothing in the game was changed. Measured on the shipped build (`APP.build === 'review'`) with Playwright and real defaults (no seed hook, test mode off, 20 rolls). Scripts are in `/tmp/claude-0/s/031466073274/scratchpad/ui-gd/`: `geom.py` (HUD rectangles, the menu's default state), `session.py` (10 minutes in Moss Forest with a mid-game save) and `session_new.py` (6 minutes with a day-one save: one Lv 3 critter, 0 essence). The bots fight with the quick slash, walk onto every ready glow while rolls are left, close the card 2.5 s after it opens (1 s of reveal, 1.5 s to see the name and reach the button) and answer "Not now" to challenges. A bot is faster than a thumb and got lost for minutes in the mid-game run, so its counts are the shape of a session, not a person's. Not judgeable from here: touch feel, where a real thumb lands, reading while walking, sound, vibration, motion on a phone.

## 1. How the interface plays now

The world plays like a small action game: one verb (keep by staying), a lamp that burns down with the day, fights that never stop the clock. The interface around it plays like a phone app from another genre: four visual families (glass pills, pixel signs, white sheets, canvas text), a dashboard menu of tiles in accordions, a long settings-like Trainer page, and a full-screen spec sheet that stops the world after every keep. Dan's three sentences are one finding from three sides: the game measures and interrupts the player the way an app does, while its sentence asks the player to stay, keep, and carry their own light.

What the measurements say:

- **The keep stops the world, in bursts.** Day-one session: 14 keeps in 6 minutes, all 20 rolls spent. The first six came at 11, 28, 37, 50, 61 and 70 s: in that minute the world was stopped six times and stood still 17 of 60 seconds (28%), at the shortest possible glance (2.8 s a stop). Mid-game session: 8 keeps in 10 minutes, four of them in the first 43 s. Every keep opens the full-screen card, hides the HUD and pauses the world (`showKeptCard`, `app.js` 1297). The only way out is the back button at the top left (x 22 to 150, y 80 to 125): the farthest point from the right thumb, while the left thumb is on the stick. The game's main verb ends, every time, with a grip change to the hardest corner.
- **The stops fall where the player is most engaged.** Keeps come when critters are close and the player is hunting; then the rolls are gone and there are no more keeps that day (the day-one bot had none in its sixth minute, only the spent-day line).
- **The HUD at rest** holds seven things: the plank, three chips, the Menu button, the joystick (136 x 136 at x 16, y 688), the attack button (78 x 101 with its label, x 290, y 593) and the action button (127 x 118 with its label, x 247, y 700). About 16% of the screen and 42% of the bottom 250 px, where wild critters come at you from below. The player stands at the centre (y about 440). A long toast (195 x 152 at x 98, y 522) covers the band just under the player; a short one ends 3 px inside the attack button.
- **Thumb reach.** Bottom third (easy): stick, attack, action, dialog choices (right, y 610 to 700). Top eighth (a grip change): the Menu button (y 49 to 109), every screen's back button (left, y 80 to 125), every white sheet's close button, the menu's close (y 23 to 67). Everything that ends an interruption is at the top; everything that plays is at the bottom.
- **Taps** (from the world; the menu in its first-visit state: My critters open, Journey and Game folded; checked with real clicks):

| Goal | Taps there | Taps back | Note |
|---|---|---|---|
| See what you just kept | 0 (forced) | 1 (top left) | world paused throughout |
| Change the lead | 3 (Menu, Party, Lead) | 1 | in a fight: one hold-drag-release on the wheel |
| A critter's page | 3 + a scroll | 2 | the grid starts below the fold (y 570) |
| Evolve / let one go | 4 / 5 + a scroll | 2 | |
| Use a Charm or Ticket | 3 | 1 | its toast is hidden behind the Bag |
| Travel | 5 (Menu, Journey, Map, place, Travel here) | 0 | 4 once Journey stays open |
| Claim a daily quest | 4 | 1 | |
| Change a setting | 4 | 1 | lands at the bottom of the Trainer page |

- **Ten counters** reach the player: rolls (in two wordings, "14" with a lamp on the HUD and "⚡ 14/20" on every screen), essence, trainer level, species "5/48", party "3/3", quests "1/3 today", clues "1/4", badges "6/9", titles "2/8 earned" (of 12 listed), fires "1/4 kept", "Explored 10 of 30 places", per-zone "0/12 species found". The sentence has one counter worth seeing all day: the lamp.
- **Thirteen menu tiles go to seven places.** Trainer, Quests, Badges, Fires and Settings open one Trainer screen at different scroll offsets; Dex and Species open one Dex screen.

In short: the controls that play are well placed and duels never stop the clock; nearly everything else interrupts at the wrong moment, counts what the sentence does not care about, or waits behind a top-of-screen reach. The fix is mostly subtraction, and moving the few things that matter into the world.

## 2. Area by area

Verdicts: STAY, CHANGE, MERGE, INTO THE WORLD, GO. Costs: SMALL (an evening, a file or two), MEDIUM (a day, several files, snapshots to re-accept), LARGE (days, art or a new system). For every option: no save key or field is dropped (rule 3), new fields come with defaults, and snapshots are re-accepted only after reading the diff.

### 2.1 The HUD and the controls

| Element | Met | Needed in the moment | Verdict |
|---|---|---|---|
| Location plank | constant | on arrival | STAY (a sign, it drops in on a change); it becomes the way to the map (2.7) |
| Weather icon on the plank | constant | no, the world shows the weather | GO |
| Rolls lamp chip | constant | yes, it is the day | STAY: the one chip |
| Essence chip | constant | only at a shop, evolve, let go | GO from the HUD; shown where it is spent |
| Level chip | constant | no (gates are seals now) | GO from the HUD; on the trainer card |
| Menu button + red dot | constant, tapped few | no | CHANGE: the trainer's portrait (Dan: keep the trainer icon); the dot goes with the quests |
| Joystick | constant | yes | STAY (floating later, option C) |
| Attack button + move label | constant outdoors | in the wild and duels, not in towns | CHANGE: only where something can be fought |
| Verb wheel | few | yes; the world keeps running | STAY: the best control in the game |
| Action button + label | constant | only when something is near | CHANGE: appears when something is near |
| Exit tags "To <place>" | constant | at edges | CHANGE: cut off at the left edge; words over the world (glyphs: the creative director's call) |
| HP bar, floating numbers, KO | many | yes | STAY: the world's own language |
| Toast | many | sometimes | CHANGE (2.10) |

The disabled action button is the largest control, in the best spot, labelled with an instruction ("Walk up to a place") most of the time in the wild. The attack button in Sproutvale and city streets is a control with nothing to do. Both are the app habit of showing every button always.

- **A. Subtract.** The lamp is the only chip, beside the plank; essence and level leave the HUD; the action button is drawn only when `setNear()` has something (fading in with its label, always in the same place, so the gold button appearing becomes the hint that something here can be touched); the attack button only where wild critters live or a duel is on; the weather icon goes. Under the thumb nothing moves; the screen opens up. SMALL. Saves: none. Tests: `hudcheck`, `a11ytest` and anything reading `#c-ess`, `#c-lv` or "Walk up to a place"; keep the elements in the DOM, hidden, so tests can still read them.
- **B. One context button** for attack and action. MEDIUM. Near a sign with a critter charging, its meaning flips under the thumb: not recommended.
- **C. A floating joystick** (appears where the left thumb lands; no ring at rest). Frees the bottom-left corner. MEDIUM (`stick()`); tests drive `WORLD.input`, low risk. Only if a phone test says the ring is in the way.

**Recommendation: A now;** later, the lamp carried by the trainer as a lantern (LARGE: 8 facings of art), once Dan decides the HUD.

### 2.2 The menu and its sections

Met a few times a session; one tap to open; it pauses the world, which is right (the player chose to stop). The cost is inside: a profile card with an ID and a cloud line, three accordions whose state is remembered, thirteen tiles, a rail with close, "?" and sound. To find one of seven places the player reads a dashboard.

Per element: profile card STAY as the trainer card (its ID, with the five taps for dev tools, and the cloud line move to Game); accordions GO; Species and Party MERGE into the Dex (2.3); Dex, Bag, Map STAY; Quests and Badges GO; Journal MERGE into the Trainer page; Trainer STAY as the one icon; Fires INTO THE WORLD (2.7); Settings and Save MERGE into Game; rail "?" GO (it recites rules); sound on the rail or in Settings, not both.

- **A. Prune in place.** No accordions; five entries (Critters, Bag, Map, Trainer, Game, plus Dev) in the lower half of the overlay, inside the thumb's arc (today the first tile sits at y 167). Menu then one tap to anything. SMALL. Saves: `quests`, `earned`, badge data stay in the save, unread; `critter-roll:menu` becomes unused and harmless. Tests: `menutest`, `questtest`, `titletest`, `devtest`, `a11ytest`, `guidetest`.
- **B. The trainer is the menu.** The HUD button is the trainer's small portrait. Tapping it raises the trainer's card from the bottom (portrait, title worn, level as a ring), with four round entries under it (Critters, Bag, Map, Game). The Trainer page stops being a separate place: the card is the page, with the earned titles and the clues behind it. One reach to open, deliberate and rare; everything after in the bottom half. MEDIUM; same risks as A, plus `titletest`.
- **C. No menu, only the world** (the Dex at the Lab, the map at signposts). Makes a phone player walk home to change a lead. LARGE and wrong for a session game; keep the in-world doors (Lab terminal, Home desk) as extra ways in, as now.

**Recommendation: B, built as A first** (A is B's content). What quests and badges did for the loop goes elsewhere (2.12).

### 2.3 The critter pages: the Dex, a critter's page, the party, evolving, letting go

The Dex is a chosen stop and pausing there is right. What costs is how much stands before the first critter: the header "Critter Roll" with two chips, a back button named after a place, the toggle, a band with two counters, a line reciting the rules ("Tap a critter to evolve or release it. Releasing gives essence."), nine type chips, six sort chips, "Showing 5 of 5". With five critters, 570 px of controls to filter five things.

A critter's page is the same card the keep shows: species line, name, rarity, type, seed, height, weight, nature, level bar, sprite, four stat bars with numbers, ability, "strong vs" in capitals, four move tiles describing a turn-based game ("PWR 96 · 75% hit", "Blocks 60% of next hit", "weakens 3 turns"), flavour. The player meets those moves as quick, heavy, guard and special on the wheel; the card should say the same four words.

Party: a sheet with a help line about battles and fainting and "Power 522" (seen nowhere else); three taps out of a fight, where the wheel does it in one gesture (the model to follow). Evolve (a priced button, the reveal replayed) and Let it go (two taps to confirm) sit in the bottom bar and are fine.

- **A. Trim the Dex, correct the card.** The Dex opens on the grid, newest first, the party's three at the top as larger medallions (lead first); type and order fold behind one "Sort" control; the rule line and the band's counters go. The card: sprite first and large, name, type, level; the four verbs as on the wheel, one plain line each; stats as bars (numbers on tap); seed only in dev; one name (the critter's), the species small; always opens at its top (fixes the scroll carry-over). Menu, Critters, critter: 3 taps, no scroll for the newest. MEDIUM (`screen.html`, `base.js` and `game.js` `renderVals`). Tests: `dextest`, `evotest`, `letgotest`, `ptest`, `p18r`, `wtest`, `a11ytest`.
- **B. The party lives in the Dex.** The Party sheet goes; the three medallions at the top are the party; a critter's card gets "Walk with me" or "Lead" beside Evolve. Same tap count as now, one screen fewer, and the party is seen where the critters are. SMALL on top of A. Tests: `leadtest`, `menutest`.
- **C. The Lab basket.** The kept critters already sleep in the Lab (`critterbasket`); talking to one swaps it in. Beautiful for "what you keep comes home", too slow as the only way. MEDIUM, later, as an extra path.

Unfound species show type, body, habitat and ability; only the name and picture are hidden. The habitat ("lives in Ember Fields") is the useful hint for play; the rest tells what should be found. Show the silhouette and the habitat only. SMALL.

**Recommendation: A + B and the unfound species in one pass; C later if Dan wants the Lab to matter after the opening.**

### 2.4 The window after a keep

The change that matters most. The keep is played well now: knock it out, watch the light gather for 5 s while the critters near you let you be, walk onto it. Then the game takes it from you: a full-screen card titled "Wild critter" opens at the top of a long stat sheet, the world freezes, the HUD vanishes, and the way back is the top-left corner. Fourteen times in a six-minute day-one session, six of them in one minute. It plays the opposite of the keep's meaning ("what you keep comes with you when you go to it"): it lifts the critter out of the world onto a form.

In the moment the player needs to see that it was kept, which one (look, name, colour), what it cost (the lamp), and that it is now with them. Stats, nature, seed, size, moves, ability, flavour, evolve and let go can all wait for the menu.

- **A. The keep finishes in the world (recommended).** When you walk onto the ready glow:
  1. The glow flares once and the light takes the critter's shape: its sprite fades in where the glow was over 0.4 s, the particles drawn into it, with the existing keep sound.
  2. Its name floats up over it in the canvas lettering already used for "Level 15!", with a dot of its type colour, for about 1.5 s. A shiny gets its sparkle; a species kept for the first time gets a longer, brighter flare. No other words: no "Kept!", no "New species".
  3. The lamp chip's flame drops by the price at that moment: the cost is seen where it is paid.
  4. The critter turns to you, trots the short way to your side and fades into your light (0.6 s): it comes with you.
  5. The world never pauses. The calm already given within 2 tiles of a glow lasts 1.5 s longer, so the moment can be watched.
  6. In the menu, the Dex opens newest first and a critter not looked at yet wears a soft ring of its type colour: no red badge, no count, no dot on the Menu button. Its full card is read when the player chooses.
  7. Accessibility: the name is announced through the toast's live region without showing the toast ("Velling kept, Bloom"); with Reduce motion, sprite and name appear without the trot and the float.

  Under the thumb: no tap; the right thumb stays on attack, the left on the stick. Cost SMALL to MEDIUM (`action.js` `stepDown()` and `drawFx`; `app.js` the `keep` hook stops calling `showKeptCard`, adds the announcement; the Dex ring). Saves: one new field `unseen` (seeds, default `[]`). Tests: `acttest4` already closes whatever opened, so its checks hold, and gains a real-time check that no frame in the 2 s after a keep is paused; tests that expect `#screen` after a keep (`wtest`, `wplay`, `p18r`, `ptest`: check each) change their expectation.
- **B. A strip that does not stop the world.** A small band (portrait, name, type dot) slides in under the plank for 2.5 s; tapping it opens the card. SMALL. It asks nothing of the thumb, but its tap is at the top, and it is exactly the phone-notification pattern Dan calls a basic mobile app.
- **C. A half-sheet for a new species only,** the world running. MEDIUM. It lies over the stick and buttons: the player stops to clear it or plays through it.

**Recommendation: A.** If playtests show players never meet what they kept, add B's strip for the first keep of a species only, never for repeats.

**The wild critter card (fishing)** asks a real question (Keep / Let it go), so it may stop the world, but with the card trimmed as in 2.3 A, titled with the critter's name rather than "Wild critter", and the note without "tall grass" and without counting "free sightings". SMALL with 2.3 A.

### 2.5 The pouch

Old saves only: nothing adds orbs now. A HUD button and a card that says "Wild critter" and "Let it go, next (1)", with a stray "Keep it, or let it go back into the grass."

- **A. Leave it, fix the words.** SMALL, no risk.
- **B. The orbs go back to the world.** On the first entry into a wild place after loading, each held orb becomes a ready glow near the player (same price, same 10 s) and the pouch empties; button and card retire. It plays today's verb instead of keeping a dead one alive. MEDIUM (`openPouch`, a glow from a seed in `ACT`). Saves: `pouch` stays, as an empty array. Tests: `acttest4` step 4 changes; `compattest` loads an old save with orbs and sees them released.

**Recommendation: B; A if time is short.** (Keeping them free on load would give away a decision the player had not made.)

### 2.6 The shop and items

Reached by walking up and talking (good: the keeper is in the world), one line, then a white sheet. Fine under the thumb; the problems are what it says. Every shop is titled "Mira's stall". The Bag's potions say "In battle" though they are used for you. The Rare Charm (10 essence) and the Tide Lure are spent only in `encounter()` (`app.js` 32 to 38), which action mode reaches only through fishing: a player buys a charm for the hunt and it waits for a fishing line. Use toasts are hidden behind the Bag. "Take" in place of prices at two fires is the withdrawn-help beat and is good.

- **A. Correct and trim.** The sheet takes the keeper's name; the Bag lists only what is used by hand (Charm, Ticket, Lure) with the carried battle items as one quiet line; a Use shows its result inside the sheet. SMALL. Whether the Charm and Lure work on roaming critters (`spawnOne`) or stop being sold is a balance question for Dan (`itemsim.py`), MEDIUM if they are made to work. Tests: `itemtest`.
- **B. The stall as objects.** The items stand on Mira's counter; the action button reads "Potion, 3 essence"; one tap buys, no sheet. At two fires the prices simply vanish from the counter: the withdrawal is seen. MEDIUM; slower for several purchases.

**Recommendation: A now; B later for Mira only, whose "Take" is the one shop moment that carries the sentence.**

### 2.7 The map and travel

A few times a session, and the one menu screen that plays: it moves you. It is well drawn. Its costs: 5 taps from the world, "Daytime. The weather changes at 00:00." (a system clock told), "0/12 species found" per zone, "Explored 10 of 30 places", canvas labels in system-ui, and the travel toast repeating what the plank's drop already shows.

- **A. The plank opens the map.** The sign naming where you are, touched, shows where that is. 1 tap to the map, 2 to travel; a top-of-screen reach, acceptable for a deliberate act. SMALL. Tests: `maptest`, `a11ytest` (the plank becomes focusable).
- **B. The fires on the map; the counters off.** Each city's node carries its fire, unlit until kept. The Trainer page's "The four fires" list ("Behind a shut gate", "Waiting in Mossbrook") goes: the map shows it without telling it, and the next fire is the unlit one you can see. Drop the explored count, species counts and the clock line; keep the place card's status lines ("The gate is shut", "Find it on foot first"). SMALL to MEDIUM (`renderLayout`). Tests: `maptest`, `menutest`.
- **C. Travel from the road.** The map opens only at a signpost or a city's gate lamp ("Travel" on the action button): you set out from a road, not from a menu. MEDIUM; slower; test it with Dan before building.

**Recommendation: A + B, and the travel toast goes.**

### 2.8 Saves and account

Rare and necessary. One sheet holds the sync line, sign in, create account, forgot password, the save code, copy, restore, check code, a developer-facing "Play stats ... Send it to Claude", and Start over, in the order they were built. The "online" hint arrives at three critters kept, the first minute for most players. The summaries say "seals" and "1 seals" where the game says fires.

- **A. Reorder and fold.** Status and sign-in at the top; a folded "Move or back up this save" with code, copy and restore; play stats to Dev tools; Start over last, folded, its two-tap guard unchanged; the online hint on the second day's first load. SMALL (`#bk`, `checkHints`). Tests: `resettest`, `roundtriptest`; `supatest` and `shelfcloudtest` run by hand.
- **B. The account lives on the shelf** (`shelf.js` is already the one account): the game's Save keeps status, backup and Start over. MEDIUM, real cloud risk with two sign-in paths; a product decision for Dan.

**Recommendation: A.**

### 2.9 Settings

Rare. Nine switches at the bottom of the Trainer page (so "Settings" and "Trainer" open the same page); sound is also on the rail; three descriptions speak of the retired roll ("Chimes for rolls", "Buzz on Mythic rolls", "Skip the roll reveal"). Deeper: "Day and night", "Weather" and "Wildlife" switch off the world's meaning. Frost's stillness is its weather, the lantern road is its dusk, Moss's life is its growth; a player who turns them off plays a different game.

- **A. One Game sheet:** Sound, Music, Vibration, Reduce motion, Larger text, High contrast, then the save (2.8); words fixed. SMALL. Tests: `menutest`, `a11ytest`, `resettest`.
- **B. One "Lighter world" switch** for slow phones (fewer particles and ambient critters, weather drawn simpler, never removed); "Day and night" kept only as an accessibility choice for players who cannot read the dark tint. SMALL; the old fields (`daynight`, `weather`, `ambient`) stay and are read into the new switch. Tests: `ambienttest`, `nighttest`, the weather tests.

**Recommendation: A + B.** Whether a player may turn the weather off is a meaning question for the creative director and Dan.

### 2.10 Dialogs, toasts and hints

The dialog box is good: the pixel sign, the name tab, a typed line, tap to advance, choices stacked bottom right in the thumb's reach; pausing for a conversation is right. Two oddities: the Journal speaks as a person named "Journal", and the Watch's dawn dialog recites HP numbers.

The toast is the weak part: one box, centre bottom, 3.8 s, for everything (signs, trial beats, level-ups, items, fishing, travel, the seal line shown twice, a new title with an instruction, the help text, sync tips). It sits on the band under the player where fights happen, touches the attack button, and is invisible when fired behind a sheet. The trainer level-up waits as a gold banner on whatever screen opens next, maybe minutes later.

- **A. Cut.** The seal toast's repeat; the travel toast; the critter level toast (the floating "Level 15!" says it); the instruction half of the new-title toast ("Wear it from your Trainer card."); the "?" help; the gold banner, replaced by a floating "Level 9" over the trainer at the moment it happens. SMALL (`gymDone`, `travel`, `duelDone`, `screen.html`). Tests: `titletest`, snapshots that print toasts; `telltest` only gets easier.
- **B. Words where they belong.** World beats float over their object in the canvas lettering ("The fire takes it." over the fire, a sign's text over the sign while you stand there, "Lashed shut." over the door). The toast keeps only what has no place (sync, an item used, the spent day), moves under the plank, smaller, and waits while a sheet is open. MEDIUM (a world-text helper in `world.js`, many call sites); give it a test hook (`WORLD.lastSay()`) for the tests that read `#toast`.
- **C. Move only:** the toast under the plank, queued behind sheets. SMALL; fixes the collisions, not the habit.

**Recommendation: A now, then B.** Of the hints only two are left: `online` moves to the second day (2.8); `shop` may not be needed at all (Mira's stall by your door is the hint); if kept, fire it when the player first passes the stall with essence.

### 2.11 Duels

The game's best interface: never leaves the world, a small duel box at the top with Give up out of accidental reach, swaps in one gesture. Three problems under the thumb:
- The action button stays live in a duel as "Talk to Rowan" (shot `031`): the prime right-thumb spot holds a control you cannot want in a fight.
- The rest of the party is invisible except inside the wheel; you learn your second critter is hurt only by holding the button.
- Trainers show "0 of 2 down", leaders nothing, the Watch a bar to morning (good: a night is a length, not a body count).

- **A. The action button swaps in a duel.** Tap: send out the next standing party member (the wheel's order); hold: the wheel. The prime spot does the second most useful thing in a fight. SMALL to MEDIUM (`setNear()` during `ACT.duelInfo()`, the wheel's swap). Tests: `duelflowtest`, `verbtest`, `leadtest`.
- **B. Party pips:** three small marks beside the duel box in green, yellow, red or grey. SMALL.

**Recommendation: A + B, and drop the trainers' count** (it recites the rule of the fight; leaders and the Watch already do without). Challenges stay as dialogs: a meeting may stop the world.

### 2.12 The Trainer page: titles, fires, quests, badges

Dan's words decide two of these: the daily quests and the badges go. From the player's seat they fail on their own too: the quests are a checklist from a menu ("Win a battle with a type advantage", "Evolve a critter", "Win 2 battles") that sends you to a page to claim a reward, and the badges are a second achievement system beside the titles ("6/9 badges" beside "2/8 earned"). What they did must go somewhere:
- The quests gave a daily reason and 3 to 4 essence and 30 XP each. The city favours already give a daily reason from a person in the world (Bryn, Old Olaf, Ruby, Pearl, 4 essence); move the quests' essence there. The XP matters less now that gates are seals.
- The badges' rewards can go with nothing in their place.
- Titles stay (they are named after the road: Fire-keeper, Watchkeeper, The Ninth Seat), but only earned ones are listed: the unearned list with goals and rewards ("Discover 24 species (5/24) · +15 essence") tells the player what to do.
- The four fires move to the map (2.7 B).

The Trainer page that is left is short: the trainer card, the earned titles, the Journal's clues, which is what "keep the trainer icon" asks for. SMALL to MEDIUM (`screen.html`, `base.js` `renderVals`, `data.js` favour pay). Saves: `quests`, badge data and `earned` stay, unread; XP already earned stays earned. Tests: `questtest`, `titletest`, `menutest`, `hometest`, `wtest`; re-run `balancetest` and `milesim` for the essence move.

## 3. What to build first

1. **The keep finishes in the world** (2.4 A): no card, no pause; the critter takes shape, its name floats, the lamp dips, it comes to you; the Dex marks the unseen. The biggest change in how the game feels, and today's ask. SMALL to MEDIUM.
2. **Quests and badges go; the menu becomes the trainer's** (2.12, then 2.2 A, then B): seven destinations become five, no accordions, no red dot, one trainer icon; the quests' essence moves to the city favours. SMALL for the first step.
3. **The HUD subtracts** (2.1 A): one chip; the action button only when something is near; the attack button only where something can be fought. SMALL.
4. **Toasts cut** (2.10 A) and the online hint moved to day two. SMALL.
5. **The critter card tells the game as played; the party in the Dex** (2.3 A + B). MEDIUM.
6. **Duels: swap on the action button, party pips** (2.11 A + B). SMALL to MEDIUM.
7. **The map from the plank, the fires on the map** (2.7 A + B). SMALL to MEDIUM.
8. **Shop and Bag corrected** (2.6 A); Dan decides the Charm and Lure in action mode.
9. **Game = Settings + Save** (2.9 A, 2.8 A), play stats to Dev tools; the world switches merged (2.9 B) once Dan has said whether the weather may be turned off.
10. **Later, the meaning steps:** world beats as world text (2.10 B); the pouch's orbs back to the world (2.5 B); Mira's counter as objects (2.6 B); the lamp carried by the trainer (when Dan decides the HUD); travel from the road (2.7 C) and a floating stick (2.1 C) after a phone test.

None of this can say how it feels in the hand: the reach, the reveal's tempo, whether a name floating for 1.5 s is enough to know what you kept, and whether removing the card makes keeping feel lighter or emptier must be played on a phone by Dan.
