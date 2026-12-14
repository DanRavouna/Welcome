# Critter Roll: the interface, read for meaning (creative director)

Written Dec 10 2026 against `docs/ui-review/00-inventory.md` and its screenshots (`shots/NNN`), the handoff's first two sections, `docs/review/brief.md`, `docs/process.md` and the art report's F9 and F27. Nothing in the game was changed. Feel under a thumb, tempo, sound, and whether pixel type reads at arm's length cannot be judged from here; every recommendation needs Dan's hand on it.

The sentence: **home is something someone keeps lit for you, and the journey ends when you become the one who keeps it (you no longer need someone to keep it for you).**

Dan on the UI, taken as given: "too much like a basic mobile app"; "daily quests section and badges gotta go"; "many icons point to the same place, only keep the trainer icon"; "the critter window is too aggressive".

---

## 1. What the interface says now

The world was rebuilt as a statement; the interface was not. Side by side (`013-hud-day.png`) they argue: the land says "a hand-made country where people keep lights for someone who has not arrived yet"; the frame says "free-to-play app, here are your currencies".

Read the HUD as a sentence: *you have 14 of something, 120 of something else, you are level 8, there is a menu, press the gold tick.* Only one of those belongs to the meaning, the day's lamp, and it is the smallest thing up there, a 14 px flame beside a number that says it again (`014`). At night (`018`) the world darkens and the HUD stays as it was by day: the place the player looks at most never learns that it is night, the time the game is about.

The menu (`035`, `036`) is a stock dashboard: a profile card with an account ID and an XP disc, three collapsible groups, twelve frosted tiles with icons from an icon set, a red "1 ready" badge. Five tiles open one long Trainer page at different scroll points (`060`), which holds three achievement systems counting three different things (titles 2/8, badges 6/9, fires 1/4), daily quests asking "Win 2 battles" in a game without turn-based battles, and the settings at the bottom.

The critter pages speak a trading-card language: seed numbers, two names per card, stat bars, "PWR 96 · 75% hit" for moves that no longer work that way (`049`), a gold Evolve priced in currency, and "Let it go (+2)", which makes letting go, half of the sentence, a sale.

The window after a keep (`110`, `112`) is the worst and the most frequent. At the end of the most tender act in the game (a critter's light gathering itself while you wait, you walking into it) the world freezes, the HUD vanishes, a black silhouette shakes on a full-screen card titled "Wild critter", and a stat sheet appears, up to twenty times a day. "Too aggressive" is exact: it is a slot-machine reveal ("Critter *Roll*") bolted onto an act that now means something else.

What already works, and shows the way: the wooden place plank (a sign someone put up), the dialog box (cream page, navy ink, Pixelify Sans: `027`, `143`), the Watch's bar towards morning (`149`), the title's one lit window (`001`), and the shop that stops selling once you carry four fires. Everything else is neutral app furniture, or it tells ("Tall grass hides wild critters, sparkling grass hides rarer ones"; "Releasing gives essence."), or it says something else (currency, levels, quests, badges, "No reward.").

The deepest miss is structural. The sentence is about being looked after, then not needing it. An interface is the most constant looking-after a game does: it labels every road, names every verb, counts everything for you. It is exactly the scaffolding the handoff says the game "should gradually and visibly withdraw", and it never withdraws: the HUD at four fires is identical to the HUD in the first minute (`007`, `144`). The world already holds the answer. Mom: "Your trainer records are on the desk. I keep them tidy for you." Fern: "I will start the page tonight." Somebody keeps the records for you. That is what the interface should be.

---

## 2. Area by area

Verdicts: STAY, CHANGE, MERGE, INTO THE WORLD, GO. Costs: SMALL (a day or less), MEDIUM (a few days), LARGE (a week or more).

### 2.1 The HUD

- **Place plank**: STAY; it is the model for the rest. **Weather icon** on it: GO (the world shows the rain; aria moves to the plank).
- **Day's lamp chip**: CHANGE into the main HUD element: the one light you carry.
- **Essence chip**: GO from the HUD; shown only where it is spent (shop, evolve). **Level chip**: GO (gates are seals now; the level says nothing).
- **Menu button**: CHANGE into the trainer portrait (Dan). **Red dot**: GO with quests. **Pouch icon**: GO (dead orb system, old saves only).
- **Joystick**: STAY, flat. **Attack button**: hidden where nothing wild lives (Sproutvale, cities), as it already is indoors. **Verb wheel**: keep the mechanic, label slots by the type's verb and mark, not "quick / heavy / guard / special"; swap slots show the sprite and a bar, not "swap · 100%".
- **Action button**: a gold tick means "confirm"; idle it reads "Walk up to a place", an instruction on screen all day. CHANGE: it appears only when something is near, with a pixel mark of the verb (speak, look, take, stay) and the label.
- **Exit tags** "To Moss Forest": words on the map, where Dan removed words over buildings, and cut at the screen edge (`013`). CHANGE: the region's mark on a post; the words show until you have walked that way once, then only the mark (support withdrawn as you learn the road; aria keeps the name).
- **HP bar over the lead**: STAY, shown in a fight or when hurt. **Floating "+12 XP", "+1 essence", "+1 trainer XP"**: GO; "Level 15!" becomes a small flash.

Options:
- **A. The lamp HUD** (SMALL). Plank top left, trainer portrait top right, under it the day's lamp drawn as the west gate's pixel lantern at 24 to 28 px, flame height the day, the count small under it (aria unchanged: "The day's lamp: 14 left"). Bottom: joystick, the action button when near, the attack button where wild things live. Means: you carry one thing, a light, the same light the road keeps for you.
- **B. The lamp that follows the day and the road** (MEDIUM, on A). The HUD takes the world's night tint while the flame stays the only warm thing; a spent day is a cold wick. After the great lamp, on a day you have lit Home's window, the HUD lamp carries the same small mark as the posts you light; the light in your hand and the light at home become one, and yours. It changes the drawing, never the count, and must never look like a bug.
- **C. No HUD** (LARGE). The trainer sprite carries the lantern in the world; the portrait is the only overlay. Most diegetic, hardest to read; not now.

Recommendation: **A now, B after Dan has played A.**

### 2.2 The menu

Verdicts: profile card CHANGE (portrait stays; ID, sync line and level disc leave it); Dex, Species, Party MERGE into one critters page; Bag MERGE behind it; Map STAY as a page; Quests and Badges GO (Dan); Titles GO as a list; Fires MERGE into the journal; the Trainer page GO (nothing is left once those go); Journal CHANGE into a page; Settings and Save MERGE into one back page; "?" GO (its toast recites rules); the rail's sound toggle GO (Settings has it).

Options:
- **A. The book** (MEDIUM). The portrait opens one book with four ribbons, each a pixel mark: *who walks with you* (critters, party row on top, species behind), *the map*, *the journal*, *the back page* (save, account, settings, the ID that still unlocks developer tools on five taps). It opens where you last closed it. Means: the records someone keeps for you, which you carry.
- **B. The house is the menu** (LARGE). The portrait opens only a pocket; critters are read at the Lab, records at Home's desk, the map on signposts, settings on the title. Most diegetic, but reading your critters becomes a walk home, and settings and save must stay one or two taps away anyway.
- **C. Trim in place** (SMALL). Portrait instead of the grid button; Quests, Badges, Trainer and Fires tiles deleted; Settings and Save on one tile; one flat list of five tiles. Dan's three complaints fixed, no new structure, still an app menu.

Recommendation: **C this week (literally what Dan asked), A as the target.** Keep B's two world doors that exist already: Home's desk ("Check your records") opens the journal, the Lab terminal ("Open the Dex") opens the critters page.

**What happens to titles, quests and badges.** Their saved fields stay untouched (rule 3); only the UI goes. Three questions for the gameplay director: the essence the species titles and quests pay (`milesim.py` sized it); the worn title shown as the menu name; the Sproutvale quest board ("Read quests"), which loses its content. My proposals: the city favours (Bryn, Old Olaf, Ruby, Pearl) are already the daily ask done right, a person asking, so the board holds their notes; the titles that carry the sentence (Fire-keeper, Watchkeeper, Lamplighter, The Ninth Seat) become how people greet you after the act, not goals in a list; unearned goals are never shown ("Uncover a secret (0/1)" spoils the ninth seat today).

### 2.3 The critter pages

**The Dex list** (`039`) opens with "Critter Roll" and "⚡ 14/20" (a lightning bolt where the HUD has a lamp), a gradient band, a line telling the rules, nine type chips, six sort chips, a count, then medallions. It means inventory management; it should mean the ones who walk with you and the ones asleep at the Lab, written down by someone who cares. Header, bolt, band and rule line GO; the chips fold into one filter row that opens on demand; medallions STAY with the name only, the stage as a drawing rather than "St.3 · Lv 14".

**Species** (`044`): a numbered grid of black silhouettes, "5/48 found", and a panel that gives an unfound species' type, body, habitat and ability in full. It means a checklist; it should mean the page Fern keeps of what lives in the land. Pages per region with the place's mark (which says where to look without words); numbers GO; an unfound species is a faint outline and its region, nothing more.

**A critter's page** (`049`, `053`): two names, seed, size, nature, XP bar, stat bars, an ability sentence, "strong vs BLOOM + FROST", four turn-based move tiles, a generated flavour line that often contradicts the critter (a Bloom critter that "lives at the bottom of tide pools"). Verdicts: one name (the given one, the species small under it); seed GO; move tiles GO, replaced by its type's one verb, named and drawn ("Root Bind", "Deep Freeze"); stats as four small marks behind "more"; the flavour line becomes a memory, where and when it was kept ("Kept in Moss Forest, on a rainy morning"), a new optional save field with no line for older critters.

**Evolving** (`051`) replays the wild reveal (black silhouette, shake, flash): a re-roll of your own friend. It should mean being tended while you grow. CHANGE: the old sprite grows into the new one in place, no blackout; the price on the button only, not "(−60)" in gold.

**Letting go** (`050`): red "Tap to confirm" and "+2" essence. The ending is a letting go (the keepers let you go), and a paid release in alarm red says the opposite. CHANGE: a quiet ink "Let it go"; the second tap stays (irreversible), its armed state reads "Let it go, then" in the same ink; the page shows the critter turning and walking out of frame. Whether it still pays is the gameplay director's call; if it does, the number leaves the button.

**The party** (`054`): "Pick up to 3 critters. Your lead starts each battle; the others step in when it faints", "Power 522". MERGE into one row of three at the top of the critters page, the first larger (it walks ahead of you in the world, which already says "lead"); Power and the help line GO.

Options:
- **A. Trim the card** (SMALL): every GO above, family B styling. Less wrong; still a card.
- **B. Fern's book** (MEDIUM): a cream page per critter, the sprite large on paper with its type's colour as a wash (not a painted sky stage), the given name in Pixelify, its verb drawn, the memory line, the marks and ability under a fold, Evolve and Let it go as two ink words. The list is the same paper, sprites standing in a row. Means: the record someone keeps of the ones you keep.
- **C. The critter in the world** (MEDIUM, on A or B): touching your follower shows a small slip beside it (name, verb, HP) without pausing.

Recommendation: **A now, B as the target**, C only if Dan wants the book opened less.

### 2.4 The window after a keep ("too aggressive")

The glow plays the meaning (what you keep gathers itself while you wait, and comes with you when you go to it). Then the instant you touch it, the world stops, the HUD goes, and the "Wild critter" card opens with a shaking silhouette; nothing on it says "kept"; the only way out is a back button named after the place. It means a loot box. Verdict: the card GOES from the keep.

- **A. It comes with you** (SMALL). Walking into the glow, the light flows into the space behind you; the new critter forms there out of the same white particles, walks with you for three seconds, a slip with its name in its type colour rises over it for 1.5 s, the "keep" sound plays, and it walks off towards home (to the Lab basket, where kept critters already sleep). No pause. Its page waits in the book with a small warm "new" mark. Reduce motion: the slip only.
- **B. A note, not a window** (SMALL). A paper slip a third of the screen high slides up (dialog-box style: sprite, name, type mark), leaves by itself after 3 s; touching the sprite opens its page. The world keeps running.
- **C. Homecoming** (MEDIUM, on A). The day's keeps are read at home: entering the Lab, Fern has them on the page, one line per critter kept today, their sprites in the basket. Means: what you keep comes home with you; the reveal is a return, the sentence's first half played every day.

Recommendation: **A now, then C.** The keep cost and the roll spend are untouched; `acttest4` and anything calling `showKeptCard` change.

The **fishing card** (`099`) keeps the choice at the water as B's slip with "Keep" and "Let it go"; fix "Found in the tall grass" for a fished critter. The **pouch card** goes: old orbs are quietly retired on load (or turned into something, gameplay's call); the save field stays.

### 2.5 The shop

The arc is right and rare: one fire, you pay; two fires, Mira gives ("Take"); four fires, she has nothing to give because you no longer need it. The panel (`028`, `162`) hides that arc behind a store, titled "Mira's stall" in every town (a bug).

- **A. A conversation** (SMALL). Mira's line, then dialog choices "A potion, 3 ◆" / "A charm, 10 ◆" / "Nothing today"; at two fires no prices and her line changes; at four, her line only. Means: a person looking after you.
- **B. Her counter** (MEDIUM). Items drawn on the stall; walk to one; the action button reads "Take" or the price.
- **C. Restyle the panel** (SMALL). Family B, the right name, "Take" as a hand-over.

Recommendation: **A.** Essence shows here and on Evolve, nowhere else.

### 2.6 The bag

Seven rows (`057`), "In battle" on items used for you anyway, Rare Charm promising "wild encounters" grass no longer gives in action mode, its Use toasts hidden behind the panel. MERGE as a short pocket list behind the critters page: items used for you show a count and no button (looked after, quietly); usable ones keep "Use"; their toast shows when the book closes. Dead effects are the gameplay director's.

### 2.7 The map and travel

The canvas (`072`) is good work: the orange walked roads already say "the roads you have walked". The frame is app: "Daytime. The weather changes at 00:00.", "0/12 species found", "Explored 10 of 30 places", system-ui labels, a teleport toast.

- **A. Restyle** (SMALL): family B frame; the weather clock, explored count and species counts GO; labels in Pixelify; the place card keeps name, mark, its fire as a small drawn flame, and the button.
- **B. Your own map** (MEDIUM): a page of the book on which only what you walked is inked, what you saw from a road pencilled, the rest blank paper with the coast; after the beacon, each post you lit is a warm dot on its road. Means: your record of the roads kept, visibly kept by you at the end.
- **C. Travel as walking** (MEDIUM, gameplay's call): a dotted line drawn along inked roads instead of a teleport; travel only along lit roads.

Recommendation: **A now, B as the book's map.** C goes to the gameplay director.

### 2.8 Saves and account

One sheet (`080`): sync line, sign in, save code, restore, "Play stats ... Send it to Claude to tune the balance", and the red two-tap Start over. It is out of the fiction and should stay plain and safe; it should not be dressed as meaning.

- **A. The back page** (SMALL): same flow, kept-page styling, at the back of the book under Settings. Play stats move to developer tools (they name Claude and are for tuning). Fix "1 seals" and say "fires". A small mark on the portrait when a signed-in save is not online.
- **B. The account on the shelf** (LARGE): the shelf's `shelf.js` already is the one account for engine games; moving Critter Roll's account there would let the cartridge only play (`process.md` 8). Touches `cloud.js` and `supatest.py`; only with Dan and a full cloud test.
- **C. Home's desk holds the save** (MEDIUM): charming, adds nothing a player needs.

Recommendation: **A.** B is a future shelf decision.

### 2.9 Settings

At the bottom of the Trainer page (`064`); descriptions still speak of rolls ("Chimes for rolls", "Buzz on Mythic rolls", "Skip the roll reveal"); Larger text and High contrast do not reach the HUD, and Larger text clips menu tiles (`093`). Accessibility is a promise, not a metaphor: its own place on the back page, plain words, corrected descriptions, both settings extended to the HUD, the sound toggle only here (SMALL).

### 2.10 Dialogs, toasts and hints

The dialog box STAYS and becomes the model for everything; its choices STAY. The Watch's dawn line stops reciting HP ("Velcolossus ★ 296/323"): three small figures with bars above the box. The shiny star leaves name strings and becomes a mark beside the sprite.

Toasts: a glass bubble on top of the attack button (`122`), invisible behind any open panel.
- Hints that state rules ("?" help, "Tall grass hides...", "Mira near your home sells...") GO; Fern and Pip point at what you can see, the world says the rest.
- The online tip STAYS once (it protects progress), after the first fire, as a note on the back page with the portrait mark.
- "You will remember this. (Journal)" becomes a warm mark on the journal ribbon. "New title..." GOES with titles. "You gave up. No reward." becomes "You walk away." The seal toast shown twice is a bug. "Velcolossus ★ grew to level 15!" GOES as a toast (a flash over the critter instead).
- Object lines ("The glass is warm.", "It stays lit.", "Lashed shut.") STAY: the world speaking in short observations.
- Style: a paper slip in the dialog recipe, top-centre under the plank, never over a thumb control, queued while the book is open (SMALL).

The trainer level-up banner (`125`) GOES with the level.

### 2.11 The journal

A speaker dialog that counts ("Clues about the Sealed Arch: 1 of 4.", `069`). A: a page with each thing you looked at as its small drawing (the clue `ART` exists) and the line its person said; blanks marked with the place for what is not found; no count (SMALL). B: A plus the four fires as four flames across the top (lit when kept; unlit shows only the place's mark, never "Behind a shut gate"), and the arch, tower and forge drawn as found (MEDIUM). Recommend **B**: it absorbs the Fires tile, and it agrees with the world, where the sprouts by Home already grow by one per fire.

### 2.12 Duels

The pill "Rowan 0 of 2 down Give up" (`031`); leaders show only a name; the Watch shows "Night 1" and a bar to morning (`149`), the one duel element that plays its meaning.

- **A. Restyle and trim** (SMALL): a paper slip, the rival's critters as pips that darken as they fall, a small "Leave", the Watch's bar as a strip of sky from night to dawn.
- **B. Into the world** (MEDIUM): the rival's remaining critters stand behind them; in the Watch, the lobby's windows pale towards dawn as the night runs.

Recommendation: **A now, B for the Watch**, whose meaning is time passing in that room.

### 2.13 The opening and developer tools

Title (`001`) STAYS, with the art report's F10 (draw Home), F11 (caption only after 8 s untouched), F12 (a real glow); "Critter Roll" set in Pixelify. Starter (`005`): "There is no wrong choice. You will find many more." reassures by telling. A (SMALL): kept-page styling, no line, touch the sprite itself. B (MEDIUM): Fern sets three down at the door and you walk to one, so the first act is the game's act. Recommend B if the gameplay director agrees about the first minute. Developer tools stay hidden behind five taps on the ID, now at the foot of the back page; Escape should close them (bug).

---

## 3. One visual language: the kept page

**Every piece of interface is a page or a sign someone keeps: ink on paper or wood, with one warm light that only ever means a light kept.**

Why it fits: the game is about being looked after and then keeping it yourself, and the interface is the most constant looking-after in any game. Drawn as the records someone keeps (Mom's records on the desk, Fern's page, the road signs, the plank), it says hundreds of times a session "someone wrote this down for you" without a word. Pages and signs are made by hand, so they can change hands: the same language can show, late on, that the record is now kept by you. The dialog box and the plank already speak it and both reviews find them working, so it is known to read on a phone.

- **Paper and ink.** Cream paper (`#F8F8F8`, the dialog box's, or a warmer `#F6F0E2` if Dan prefers), a 3 px navy ink border (`#1E2A4A`) with the dialog's 2 px inner line (`#8FA3C8`). Square corners or a 2 px pixel notch. No pills, no 16 to 24 px radii, no blur, no gradients, no soft shadows; only the plank's hard `0 4px 0`. Road signs stay wood.
- **One warm colour, meaning only light.** Lamp gold (`#FFD27A`/`#FFC94D`) for the day's lamp, kept fires, the window, the "new" mark, and nothing else. Today it is on every primary button, on Mythic, on the worn title: it means "press me" and "rare". Primary buttons become ink on paper; Mythic gets its own mark. Red only for real danger (Start over).
- **Critters keep their colours**: type colours are the only other colour on a page.
- **Type.** Pixelify Sans for names, labels, buttons, headings (what a sign or tab carries); Nunito for any sentence, at 15 px or more; Larger text scales both, HUD included; a setting for plain type everywhere.
- **Marks, not icons.** Every icon a pixel mark on the world's grid, from the family of symbolic marks Dan asked for over buildings (the map's house, tree, snowflake, flame, wave). No stock grid, magnifier, flag, trophy.
- **Night reaches the frame.** Paper greys towards blue at night; the lamp stays warm. At night the interface is dark with one light in it, as the title is.
- **Words are names or verbs.** No counts the player did not ask for ("Explored 10 of 30", "5/48", "1/3 today"), no rule sentences, no announced rewards. Real decisions (the lamp, a price) keep small numbers.
- **Withdrawal.** Help that the player outgrows (exit-post words, first-hour hints, verb labels) fades slowly enough never to look like a bug; marks and aria labels stay.

---

## 4. What must not change

- Every save key and field (`critter-roll:v2`, `critter-roll:world`, `critter-roll:id`, quests, badges, titles, pouch, claimed flags): the UI can go, the data stays; new fields (the keep memory) get safe defaults.
- The account flow's safety: sign-out syncs first; the conflict dialog with both summaries and dates; restore checks before replacing; Start over's two taps and 15 s window; the save code always reachable; sync state visible; local fallback when the library fails.
- The second tap on Let it go.
- Accessibility: every setting; Reduce motion honoured by every new animation here (keep slip, evolve growth, let-go walk); aria labels on every control; 44 px targets; `axe` contrast in `hubtest` and `menutest`; Larger text and High contrast extended to the HUD (a fix).
- The developer route and the hooks the tests drive (`APP.open`, `mapSelect`, `openMenu`, `openBackup`, `setParty`, `buy`, `useItem`): renamed screens keep their entry points; snapshots re-accepted only after reading each diff.
- The five things that already work: plank, dialog box, the title's window, the Watch's bar, the shop that stops selling at four fires.

---

## 5. What to build first

1. **The keep without a window** (2.4 A, SMALL): Dan's complaint today, on the main verb, up to twenty times a day.
2. **Take out what Dan named** (2.2 C, SMALL): Quests, Badges, Titles list, Trainer page, menu dot, level-up banner; the grid button becomes the trainer portrait. Save fields untouched; the essence they paid settled with the gameplay director first.
3. **The lamp HUD** (2.1 A, SMALL): plank, portrait, lamp; essence, level and weather icon off; attack button gone in towns; action button only when near; floating XP gone; toasts under the plank and queued; the seal toast once.
4. **The kept page as CSS** (section 3 with art F9, MEDIUM): one pass on `shell.html` and `screen.html`; the "Critter Roll ⚡ 14/20" header removed; Larger text and High contrast on the HUD. After this the game looks like one thing.
5. **Trim the critter page and fold the party in** (2.3 A, SMALL).
6. **The shop as a conversation** (2.5 A, SMALL).
7. **The back page: settings and save** (2.8 A, 2.9, SMALL).
8. **The book** (2.2 A, MEDIUM): four ribbons, the journal with the four flames (2.11 B), the map restyled (2.7 A), Fern's book (2.3 B).
9. **Night in the frame and the lamp that becomes yours** (2.1 B, MEDIUM): the interface playing the ending; only after Dan has played 1 to 8.
10. **Homecoming, your own map, the Watch's dawn in the room, the starter in the world** (2.4 C, 2.7 B, 2.12 B, 2.13 B): each station-sized, grey-boxed with Dan before building, as `process.md` asks.

For each: `bash src/run-tests.sh @smoke` and `@ui`, the touched snapshots read and accepted one by one, the new keep sequence logged over real time (as `acttest4` does), and Dan on his phone.
