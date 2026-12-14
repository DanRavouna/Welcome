# 04 Gameplay director's reply to the creative director (Dec 2026)

Answers `01-creative-director.md` from the player's thumb, using the measurements in `02-gameplay-director.md`: a day-one session kept 14 critters in 6 minutes, 6 of them in the first minute, so the world stood still 28% of that minute; the HUD covers 42% of the bottom 250 px; everything that ends an interruption sits in the top eighth of the screen. Nothing in the game was changed. Feel, reach and tempo on a real phone cannot be judged from here.

## 1. Where we agree

- **The reading.** The world was rebuilt as a statement and the interface was not. The interface is the most constant looking-after in the game and should withdraw. The plank, the dialog box, the title's window, the Watch's bar and Mira's "Take" already work. I add one measured fact: what plays sits at the bottom of the screen and what interrupts sits at the top, so every interruption ends with a grip change.
- **HUD.** The plank stays. The weather icon, essence chip, level chip, red dot, pouch icon and floating "+12 XP" / "+1 essence" go. The menu button becomes the trainer's portrait. The lamp is the one thing carried. The attack button is hidden where nothing wild lives. The action button appears only when something is near, with a mark for its verb. The exit tags show their words until you have walked that way once, then only the mark (help withdrawn as you learn). The HP bar shows in a fight or when hurt. "Level 15!" becomes a flash.
- **Menu.** Prune now (your C is my A), with quests, badges, the Trainer page and the dot gone and Settings and Save on one entry. A richer structure comes later. Keep the two world doors (Home's desk, the Lab terminal).
- **Critter pages.** We agree on these:
  - one name;
  - no seed;
  - the rule line, gradient band and counters go;
  - filters fold behind one control;
  - the party becomes a row of three at the top of the critters page, with Power and the help line gone;
  - unfound species show an outline and their region only;
  - evolving grows the sprite in place with no blackout;
  - letting go is quiet ink and keeps its second tap;
  - the flavour line becomes a memory of where and when the critter was kept, as a new optional field.
- **The keep.** The card goes from the keep. No pause, the name in the type's colour for about 1.5 s, the keep sound, a quiet "new" mark in the book, the cost and the roll spend untouched, Reduce motion honoured. Your homecoming (C) comes later.
- **Fishing card.** It becomes a slip with Keep and Let it go, and "Found in the tall grass" is fixed.
- **Shop.** Every shop shows its keeper's name, the arc of one fire / two fires / four fires stays, and essence is shown only where it is spent.
- **Bag.** It becomes a pocket list behind the critters page. Items used for you show a count and no button.
- **Map.** Restyle now. The weather clock, explored count and species counts go, the labels use the game's type, and each city's fire is drawn on its card.
- **Saves.** Your A (my A): plain and safe, play stats to developer tools, "fires" instead of "seals", Start over kept with its guard.
- **Settings.** Words fixed; Larger text and High contrast extended to the HUD; the sound toggle in one place only.
- **Dialogs and toasts.** The dialog box stays and is the model. Toasts become paper slips under the plank, queued while a page is open. Hints that state rules go. The seal toast is shown once. "New title" goes. "You gave up. No reward." becomes "You walk away." The Watch's dawn line stops reciting HP. The star leaves name strings. The level-up banner goes.
- **The kept page.** Ink on paper and wood, gold only for light, marks not icons, words that are names or verbs, night reaching the frame. I sign it, with the thumb conditions in section 4.
- **Must not change.** Your section 4 in full.
- **The opening.** Yes to the starter in the world (your 2.13 B). Fern sets three critters down at the door and you walk to one, so the first act is the game's act. It costs a few seconds before the first keep, which `openingtest` measures; the gain is that the first thing your thumb does is walk.

## 2. Where we disagree, with counter-proposals

1. **The verb wheel's labels** (yours: label slots by the type's verb and mark, not quick / heavy / guard / special).
   - Slots 1 to 3 do the same job for every critter: a quick slash, a blow you feed by holding, a guard you hold. Only slot 4 is the type's verb.
   - In a fight the thumb picks by position and role, not by name. If every slot carries a type's verb, the player has to relearn the wheel each time they swap critters.
   - Counter: the four slots keep fixed positions. Slots 1 to 3 carry one small pixel mark each, the same for every critter (a short slash, a gathering fist, a raised shield), and the move's name stays above it. Slot 4 carries the type's mark and the verb's name ("Deep Freeze"), larger and in the type colour.
   - Swap slots show the sprite and an HP bar instead of "swap · 100%", as you propose.
   - Under the thumb: hold the attack button, the arc opens in the same place every time, slide to the role, release.
2. **The critter page's moves** (yours: the move tiles are replaced by the type's one verb).
   - Counter: the page shows the same four as the wheel, with the type verb first and large (named, drawn, one plain line of what it does) and the other three as their marks and names on one row. The page then teaches the wheel instead of contradicting it.
3. **What the kept critter does after it forms.**
   - Yours: it forms behind you, walks with you 3 s, then walks off towards home. Mine: it forms where the glow was, trots to you and fades into your light.
   - Merged: it forms where the glow was (the place of the act), trots to your side, walks with you about 3 s, then turns and walks off the screen towards home (the Lab basket).
   - That plays both halves: it comes with you when you go to it, and what you keep comes home.
   - Thumb rules:
     - the walker cannot be hit, does not block, and cannot be targeted;
     - two walkers at most at once (the bot made a keep every 9 to 17 s at its busiest);
     - the calm around the glow lasts 1.5 s longer so the moment can be watched.
4. **Settings.** Your section 4 keeps every setting. I proposed merging "Weather" and "Wildlife" into one "Lighter world" switch, because turning them off removes Frost's stillness and Moss's life.
   - Counter: keep every switch and its saved field, and change only what "off" means. Weather "off" draws it lighter (fewer particles, no screen tint) but never removes stillness or wind direction. Wildlife "off" removes the ambient critters only on phones that are struggling.
   - If Dan wants a true off, it stays. This is a decision for Dan.
5. **Duels.** Your report does not touch the action button, which still reads "Talk to Rowan" mid-fight (shot `031`).
   - Counter: during a duel the action button swaps critters. A tap sends out the next standing party member; a hold opens the wheel.
   - Your rival pips go in the duel slip, replacing "0 of 2 down". The player's own bench shows as three pips under the lead's HP bar in the world, so a hurt second critter is seen without opening anything.
6. **The book's layout** (your menu A, the target). I sign the book on two conditions:
   - its four ribbons sit along the bottom edge, inside the right thumb's arc, not down the side or across the top;
   - closing it is a downward swipe or a ribbon tap at the bottom, not a corner button.
   - It opens where it was last closed. Today every close button is in the top eighth; the book must not repeat that.
7. **Travel as walking** (your 2.7 C, left to me).
   - Travel stays a jump, because this is a session game and five-minute players need the Arena in one move. It stays limited to places reached on foot, as now ("Find it on foot first").
   - The jump is drawn as a 1 to 1.5 s dotted line along the roads you inked.
   - "Only along lit roads" would lock travel until the late game; I do not recommend it.
   - The plank (the place sign) opens the map, so travel is one tap to the map and two to go.
8. **Night reaching the HUD** (your 2.1 B).
   - Yes for the paper and the lamp. The two thumb controls must keep axe contrast against the night world, and the action button's mark must stay readable in the Watch's lobby at night.
   - Test it on a phone at night before it ships.
9. **The fishing slip pauses the world.** A slip is a decision, and a critter charging while you choose is unfair. The world pauses for that slip only, as a dialog does. Its Keep and Let it go sit bottom right, where dialog choices already are.
10. **Shop as a conversation** (your A). I agree on one condition: the choices stay open after a purchase.
    - Mira's line changes ("Another?") and the list stays; "Nothing today" closes it.
    - Otherwise buying three potions costs three conversations.
    - City shops list at most four items plus "Nothing today", stacked compactly in the bottom right.

## 3. Answers to your three questions, and my open questions

**The essence the removed systems paid.**

What each system paid, from the code:

- **Daily quests:** 2 to 4 essence each (keep 2, win 3, type advantage 3, type 4, evolve 4, species 3; `base.js` `questDefs`) and 30 trainer XP each. Three a day comes to about 9 essence and 90 XP a day.
- **Badges:** nothing.
- **Species titles:** paid once, 10 / 15 / 20 / 40 at 12 / 24 / 36 / 48 species (85 in all). Forge Keeper and The Ninth Seat pay 20 each.

The other income, for comparison:

- the first 15 kills of a day pay 1 to 3 essence each, about 15 to 25 a day (`ACT_ESS_CAP`);
- city favours pay 4 each (`CQ_REWARD`), one per city reached.

Prices: Potion 3, Super Potion 7, Charm 10, Evolve 15 and 60.

Proposal:
1. City favours pay 6 essence and 30 XP instead of 4 essence (`CQ_REWARD`), and `ACT_ESS_CAP` goes from 15 to 18. Together this makes up the roughly 9 a day for a player with one or two cities. Verify with `balancetest`, `itemsim` and `milesim` before accepting.
2. The species milestones move into the world. Fern pays them when you talk to her after reaching 12 / 24 / 36 / 48 ("The page has twelve on it now."). Her request system already exists, and it ties to your Fern's book.
3. Forge Keeper's and The Ninth Seat's 20 essence go. Those acts are their own reward, and paying for the ending says the wrong thing.

The quest XP matters only for old saves that still have level gates (`lvGates`) and for the 2 essence per trainer level; the favours' 30 XP covers most of it.

**The quest board.** I sign your proposal and add how it behaves:
- The action button reads "Read the board".
- It opens the dialog box in the board's voice, one line per note from the people of the cities you have reached ("Bryn, Mossbrook: five wild critters seen in Moss Forest."). There are no rewards, no progress bars and no claim button.
- You finish a note by going back to the person, who pays, as now. Done notes are taken down.
- On day one, before Mossbrook, the board holds one note from Sproutvale (for example Mom: one more for the Lab basket). It pays like a favour, so a new player still has a daily ask.
- Saves: the `cq` field is unchanged. Tests: `citytest`, `questtest`.

**Titles as how people greet you.** I sign it.
- Each title is said by the person tied to its place: Fire-keeper by Mom, Top of the Ladder by Juno at the Arena, Ten Nights and Watchkeeper by the Keeper of the Watch, Forge Keeper by Hale, The Ninth Seat by Orlen, Lamplighter by Mom at the window.
- It is said in full once when earned, then used as an opening greeting.
- Unearned titles are never shown.
- The species titles move to Fern (above). Three Sparks has no person and is dropped.
- There is no title to wear any more. The saved `titles` and `title` fields stay. Tests: `titletest` is rewritten to read the greetings.

**My open questions that your report settles.**
- Titles and fires on the Trainer page: settled. The Trainer page goes, the fires go into the journal (your 2.11 B) and onto the map cards, and titles become greetings.
- The Journal: settled as a page in the book. I withdraw "Journal into the Trainer page".
- The online hint: your "after the first fire" is better than my "day two", because by then there is real progress to protect.

**My open questions it does not settle.**
- Whether the Rare Charm and the Tide Lure should work on roaming critters. Today they only work when fishing. I recommend making them work: the next three spawns on this map get rare odds, the next spawn is a species you do not have. It is a small change in `spawnOne`; `itemsim` checks the price.
- Whether letting go still pays (2 essence). See section 6.

## 4. The merged proposal

Every area keeps every save key and field (new fields only with defaults), keeps the hooks the tests drive (`APP.open`, `openMenu`, `mapSelect`, `openBackup`, `setParty`, `buy`, `useItem`, `ACT.*`), runs `@smoke` and `@ui` plus the named tests, and re-accepts snapshots one by one after reading them.

### 4.1 HUD and controls
- **Recommended: the lamp HUD.**
  - Top: the plank on the left, which opens the map when touched. On the right, the trainer's portrait (the menu), with the day's lamp under it as the gate's pixel lantern, its flame the day and a small count.
  - Bottom: the joystick; the attack button only where something can be fought; the action button only when something is near, with its verb's mark and label (swap during a duel); the wheel with fixed role marks and the type verb on slot 4.
- **Alternative for Dan:** the same, plus a floating joystick that appears under the left thumb and leaves the corner empty at rest (MEDIUM).
- **Size:** SMALL.
- **Risk:** no save changes. Tests: `hudcheck`, `a11ytest`, `verbtest`, anything reading `#c-ess`, `#c-lv` or "Walk up to a place". Keep the hidden elements in the DOM.
- **Must not change:** the stick, attack and action positions (the thumb has learned them); the wheel's hold-slide-release and Ember's drag-off; aria labels on every control; 44 px targets.

### 4.2 Menu
- **Recommended now: the trainer's short list.**
  - Touching the portrait opens one flat list of four entries, no folding, sitting in the lower half: Critters (with the Bag behind it), Map, Journal, and the back page (settings, save, account, the ID).
  - Quests, Badges, the Trainer page, the red dot and the "?" are gone.
- **Target:** your book with four ribbons along the bottom edge, opening where it was last closed and closed by a downward swipe.
- **Alternative for Dan:** the house is the menu (critters read at the Lab, records at Home), keeping the portrait's pocket for the back page. LARGE.
- **Size:** SMALL now, MEDIUM for the book.
- **Risk:** saves keep `quests`, `earned`, the badge data, `titles` and `critter-roll:menu`, unread. Tests: `menutest`, `questtest`, `titletest`, `devtest` (five taps on the ID must keep working on the back page), `a11ytest`, `guidetest`, `hometest`, `wtest`.
- **Must not change:** the five-tap developer route; the Home desk and Lab terminal doors; one tap from the world to the menu.

### 4.3 Critter pages (the Dex, a critter, the party, evolve, let go)
- **Recommended: trim now, Fern's book as the target.**
  - The critters page opens with the party's three on top (lead first and larger), then the critters, newest first. Each has its sprite and name; the stage is drawn, not written. One filter control is folded.
  - A critter's page: sprite large, given name, species small, type; its four moves as on the wheel (verb first and large); stats behind "more"; where and when it was kept. Evolve grows it in place. "Let it go" is in quiet ink with its second tap, and it walks out of frame.
- **Alternative for Dan:** your C. Touching your follower in the world shows a small slip (name, verb, HP) without pausing, so the book is opened less.
- **Size:** SMALL for the trim, MEDIUM for the book.
- **Risk:** saves get a new optional memory on each kept critter (map and date, default none; older critters show no line); `caught` entries are otherwise unchanged. Tests: `dextest`, `evotest`, `letgotest`, `leadtest`, `ptest`, `p18r`, `a11ytest`.
- **Must not change:** the second tap on Let it go; evolve prices; the party limit of three; the wheel as the in-fight swap.

### 4.4 The keep
- **Recommended: it comes with you, and goes home.**
  - On the ready glow the light takes the critter's shape where it fell (0.4 s, the keep sound), its name rises in its type colour (1.5 s), and the lamp's flame drops by the price.
  - It trots to your side, walks with you about 3 s, then walks off towards home. The world never pauses, nothing is tapped, and its page waits in the book with a warm "new" mark.
- **Then:** homecoming (your C). At the Lab, Fern's page lists today's keeps and their sprites sleep in the basket.
- **Alternative for Dan:** a paper slip (sprite, name, type mark) under the plank for 3 s, touch to open the page, for a first-of-its-species keep only.
- **Size:** SMALL to MEDIUM.
- **Risk:** saves get a new `unseen` field (default empty). Tests: `acttest4` gains a real-time check that no frame in the 3 s after a keep is paused and that the walker leaves; the tests expecting `#screen` after a keep (`wtest`, `wplay`, `p18r`, `ptest`) change their expectation; the fishing card is untouched apart from its trim.
- **Must not change:** keep costs, the 5 s gather, the 10 s ready window, the calm within 2 tiles, the spent-day line, the name announced to screen readers, Reduce motion (name only).

### 4.5 Shop and items
- **Recommended: a conversation that stays open.**
  - Mira's line, then choices bottom right ("A potion, 3 ◆", "A charm, 10 ◆", "Nothing today"). After a purchase her line changes and the choices stay until "Nothing today".
  - At two fires the prices go ("Take a potion"); at four, her line only. The pocket list (behind the critters page) keeps Use for Charm, Ticket and Lure, showing the result in the list.
- **Alternative for Dan:** Mira's counter as objects; walk to an item and the action button reads its price.
- **Size:** SMALL; MEDIUM for the counter, or if the Charm and Lure are made to work on roaming critters.
- **Risk:** saves keep `bag`, `charm`, `lure`. Tests: `itemtest`, `itemsim`, `citytest`; `buy`/`useItem` hooks kept.
- **Must not change:** prices, the "Take" at two fires, nothing sold at four fires, the keeper's own name on every shop.

### 4.6 Map and travel
- **Recommended: the restyled map, opened from the plank.**
  - Touching the place sign opens the map: the game's type, the walked roads inked, each place's mark, a city's fire drawn on its card. No clock line, no explored count, no species counts.
  - Choose a place, then "Travel here". The jump is drawn as a short dotted line along the roads you walked.
- **Target:** your own map, a book page where only what you walked is inked and the posts you lit are warm dots.
- **Alternative for Dan:** travel only from a signpost or a gate lamp.
- **Size:** SMALL; MEDIUM for your own map.
- **Risk:** no save changes (`visited` already exists). Tests: `maptest`, `a11ytest` (the plank becomes focusable); the `mapSelect`/`travel` hooks kept.
- **Must not change:** travel only to places reached on foot; the place card's status lines ("The gate is shut", "Find it on foot first"); keyboard selection.

### 4.7 Saves and settings
- **Recommended: the back page.**
  - Settings first, in plain words: Sound, Music, Vibration, Reduce motion, Larger text and High contrast (both now reaching the HUD), Day and night, Weather, Wildlife.
  - Then the save: status and sign-in at the top; "Move or back up this save" folded; Start over last, folded, its two taps unchanged; the ID at the foot.
  - Play stats move to developer tools.
- **Alternative for Dan:** the account moves to the shelf (`shelf.js`), and the game keeps status, backup and Start over. LARGE, cloud risk.
- **Size:** SMALL.
- **Risk:** saves are untouched; setting fields are unchanged. Tests: `menutest`, `resettest`, `roundtriptest`, `a11ytest`, `hubtest` contrast; `supatest` and `shelfcloudtest` run by hand.
- **Must not change:**
  - every setting and its field;
  - sign-out syncs first;
  - the conflict dialog with both summaries;
  - restore checks before replacing;
  - Start over's two taps and 15 s window;
  - the save code always reachable;
  - local fallback.

### 4.8 Dialogs, toasts and hints
- **Recommended: the dialog box for words, slips for news, the world for beats.**
  - Conversations stay the box, with choices bottom right. Messages that have no place (an item used, sync, the spent day) are small paper slips under the plank, never over the thumb controls, waiting while a page is open.
  - Cut: the seal repeat, travel, critter level (a flash instead), "New title", the "?" help, rule hints. The online note comes after the first fire.
  - Later, object lines float over their object ("The fire takes it.").
- **Alternative for Dan:** keep the toast but move it under the plank and queue it, with no world text.
- **Size:** SMALL; MEDIUM for world text.
- **Risk:** saves keep the `hints` field. Tests: `telltest` (only easier), `titletest`, the snapshots that print toasts; a `WORLD.lastSay()` hook for tests that read object lines.
- **Must not change:** the dialog's typing and tap-to-advance, Enter and Space, choice placement, the live region for screen readers, object lines as short observations.

### 4.9 Duels
- **Recommended: a slip at the top and swap under the thumb.**
  - The duel slip holds the rival's name, their critters as pips that darken as they fall, and a small "Leave". The Watch shows its strip of sky from night to dawn.
  - During a duel the action button swaps to the next standing critter (a hold opens the wheel). Your bench shows as three pips under your lead's HP bar.
  - The Watch's dawn shows three small figures with bars instead of HP numbers.
- **Alternative for Dan:** into the world, with the rival's remaining critters standing behind them and the lobby's windows paling towards dawn (your B, for the Watch first).
- **Size:** SMALL to MEDIUM.
- **Risk:** no save changes. Tests: `duelflowtest`, `verbtest`, `leadtest`, `nighttest`, `towertest`.
- **Must not change:** duels never leave the world; "Leave" stays out of accidental reach at the top; a challenge is a dialog with "Not now"; potions are used for you.

### 4.10 The visual language
- **Recommended: the kept page.**
  - Every piece of interface is ink on cream paper or wood, with square or notched corners and hard shadows only. Lamp gold means only a kept light. Type colours are the only other colour. Names and buttons use Pixelify; sentences use Nunito at 15 px or more. Marks, not stock icons. Night greys the paper while the lamp stays warm.
  - Thumb conditions:
    - the attack button wears the lead's type colour (distinct from the paper action button, and never gold);
    - both thumb controls keep axe contrast against day, night and the Watch;
    - no Pixelify below 13 px;
    - 44 px targets.
- **Alternative for Dan:** keep today's glass pills and only remove gold from buttons and fix the fonts (SMALL, half the effect).
- **Size:** MEDIUM (one pass on `shell.html` and `screen.html`, with art F9).
- **Risk:** no save changes. Tests: `a11ytest`, `hubtest` and `menutest` contrast, every screenshot-reading test; snapshots re-read.
- **Must not change:** the plank, the dialog box, the title's window; Larger text and High contrast (extended, not replaced).

## 5. Build order

1. **The keep comes with you and goes home** (4.4): today's ask, on the main verb, 14 times in a six-minute first day.
2. **Take out what Dan named** (4.2 now, plus 3's essence moves): Quests, Badges, the Trainer page, the dot, the banner, the portrait as the button; favours to 6 essence and 30 XP, the kill cap to 18, Fern pays the species milestones, the board holds the notes, titles as greetings. Simulate before pushing.
3. **The lamp HUD** (4.1) with the duel swap and pips (4.9).
4. **Toasts to slips, the cuts** (4.8, first part).
5. **The kept page as CSS** (4.10): after this the game looks like one thing.
6. **The critter page trimmed and the party on top; the wheel's marks** (4.3, 2.1).
7. **The shop as a conversation; the pocket list; the Charm and Lure decision** (4.5).
8. **The back page** (4.7) and **the map from the plank, restyled** (4.6).
9. **The book** (4.2 target, 4.3 Fern's book, the journal with four flames, the map as a page), with ribbons at the bottom.
10. **The meaning steps, each grey-boxed with Dan first:**
    - homecoming at the Lab;
    - the starter in the world;
    - night and the lamp that becomes yours in the HUD;
    - your own map;
    - object lines in the world;
    - the Watch's dawn in the room;
    - the pouch's orbs back as glows.

## 6. Decisions only Dan can make

- **The keep's walker:** both of us: it forms, walks with you about 3 s and walks home; Dan decides whether a slip for a new species is also wanted.
- **The menu's target:** creative: the book with four ribbons; gameplay: the same, but only if the ribbons and closing are at the bottom edge. The alternative is the house as the menu.
- **The verb wheel's labels:** creative: the type's verb and mark on every slot; gameplay: fixed role marks on slots 1 to 3, the type verb on slot 4.
- **The critter page's moves:** creative: only the type's verb; gameplay: all four as on the wheel, the verb first.
- **Weather and Wildlife switches:** creative: every setting stays as it is; gameplay: keep the switches but "off" draws lighter and never removes stillness.
- **Letting go:** creative: no "+2" on the button, payment left to gameplay; gameplay: keep paying 2 silently (a small trickle, no exploit since keeps cost rolls). Dan: pay or not.
- **The essence moves:** gameplay proposes favours at 6, a kill cap of 18, species milestones paid by Fern, and the two ending titles' 20 essence dropped; creative agrees in principle. Dan confirms after the sims.
- **The Rare Charm and Tide Lure:** gameplay: make them work on roaming critters; the other choice is to stop selling them.
- **The fishing slip:** gameplay: the world pauses for that decision; creative: not stated. Dan confirms.
- **Travel:** both: travel stays a jump to places reached on foot, drawn along walked roads; Dan decides whether it should be signposts only.
- **The account on the shelf:** both: later, a shelf decision.
- **The trainer level:** both: it leaves the HUD and the menu. Dan says whether it is shown anywhere (gameplay: only on the back page, for old saves with level gates).
