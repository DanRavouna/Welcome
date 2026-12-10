# Critter Roll: user interface inventory

A factual inventory of every user interface state a player can see in the shipped build (`games/critter-roll/index.html`, built from `src/world/`, `APP.build === 'review'`), for the two directors' assessment. Nothing in the game was changed. Judgements of meaning and proposals are left to the directors; the "Oddities" lines only record what was observed or what the code does.

- Screenshots: `shots/NNN-short-name.png`, 166 files, 390 x 844 CSS px at device scale 1 (seven are taller: the viewport was stretched to show a whole scrolling screen; they say "full" in their name). Colours were reduced to a 256-colour palette to keep the files small.
- How they were taken: Playwright (Chromium) on `file:///mnt/user-data/outputs/critter-roll-world.html` after `bash src/test-setup.sh`. Google Fonts (Nunito, Pixelify Sans) loaded through the proxy, so the type is the real one. Requests to `*.supabase.co` were blocked; the Supabase library itself loaded, so the Save panel shows the GitHub Pages sign-in form (status "Not signed in. Saved on this device only."). Scripts: `/tmp/claude-0/s/031466073274/scratchpad/ui-inv/` (`cr.py` helper, `a_new.py` ... `k_misc.py`).
- Saves used: a brand-new player (no save, no seed hook) for 001 to 010; otherwise an existing player written into `critter-roll:v2` before load: five critters (seeds 2 shiny St.3 Lv 14, 9 St.2, 57 St.2, 300 St.1, 1234 Mythic St.1), party 2/9/57, 120 essence, trainer Lv 8, 14 of 20 rolls left, one fire (Wren), Arena step 1, titles Explorer and First Step, a bag of items, ten places visited. Variants: two fires (shop), four fires (the Watch), a secret critter (Veilcrown), a single critter (the empty Dex). Time of day pinned with `window.__tod`, weather with `window.__weather`.
- Test hooks used only to reach a state, never to draw one: `WORLD.enter` / `WORLD.setPos` (instead of walking), `APP.talk`, `APP.mapSelect`, `APP.open`, `ACT.keepDemo(0,96)` (a wild critter knocked out in front of you, then the player walked onto the glow, as `acttest4` does), `window.__nightS=6` (a 6 s night of the Watch). One state is STAGED: the save conflict dialog (086), filled by hand with the same fields `showConflict()` fills, because a real conflict needs two cloud copies on the live project.
- Not judged from here: touch feel, timing, sound, vibration, motion on a real phone.

## Contents
1. Visual families (the two styles)
2. Opening: title, Fern, starter
3. The world HUD (every chip and button)
4. Toasts and hints
5. Dialog box and choices
6. The menu
7. The shared screen frame (`#screen`)
8. Dex: My critters, Species, Bonus species, empty
9. Critter detail card (evolve, let it go)
10. The card after a keep (keep by staying)
11. Wild critter card (fishing)
12. Pouch card
13. Party panel
14. Bag panel
15. Shop panel
16. Trainer screen (Trainer, Quests, Fires, Badges, Settings, titles)
17. Journal
18. World map and fast travel
19. Save panel, account, backup, start over, conflict
20. Developer tools
21. Duels: trainer, Arena, leader, the Watch
22. Moments: level-ups, the seal, new title, the spent day
23. Places with their own dialogs: city favours, Arena ladder, requests, clues, interiors
24. Accessibility settings as seen
25. States not captured, and why
26. Table: every UI element, where it appears, how often

---

## 1. Visual families (the two styles)

The interface is drawn in four distinct visual languages, often on the same screen:

| Family | Font | Look | Where |
|---|---|---|---|
| A. Glass pills | Nunito 700 to 900 | rounded (999px) pills and 16 to 24 px cards, translucent navy `rgba(14,26,56,.78)` or frosted white, gold `#FFC94D` primary buttons | HUD chips, Menu button, action/attack buttons and their labels, joystick, toast, duel box, menu, every `#screen` page, verb wheel |
| B. Pixel signs | Pixelify Sans 700 | square corners, hard 3 to 4 px borders, pixelated | location plank (wooden sign, `.plank`), dialog box and its name tab, dialog choice buttons |
| C. White sheet panels | Nunito | white `rgba(244,248,255,.95)` rounded 22 px sheet with a round navy close button | starter choice, Party, Bag, Shop, World map, Save, Developer tools, conflict dialog |
| D. Canvas-drawn | system-ui 800 11 px and pixel tags | drawn into the map, scroll with it | exit tags ("To Moss Forest"), lead HP bar, floating numbers ("+12 XP", "Level 15!", "Rowan sent out Quillet!", "Pouch full", "Needs 2 rolls"), "KO", sign posts, the keep glow |

The title screen is a fifth style of its own (SVG pixel house on `#0B1026`, Nunito caption).

## 2. Opening: title, Fern, starter

### 2.1 Title screen
- Shots: `001-title.png` (caption visible), `002-title-caption-faded.png` (after 5.6 s the caption fades out by CSS), `003-title-fading.png` (after the touch: the title fades over the world, which is already moving in).
- Reached: a new game only, once (`intro()` waits for `CLOUD.ready` up to 12 s, then `showTitle`). Silent until touched.
- Elements: SVG house with one lit window and a pulsing glow (`.title-glow`); an invisible 52 px round button over the window (`#title-light`, aria "Touch the light in the window"); "Critter Roll" (h1); caption "Touch the light" (fades after 5.6 s and does not come back).
- Code: `shell.html` `#title` (lines 245 to 261, CSS line 58 to 64); `app.js` `showTitle()`.
- Oddities: the only tap target is the unmarked window; once the caption has faded nothing on screen says where to touch.

### 2.2 Professor Fern, first line
- Shot: `004-fern-first-dialog.png`. Reached once, right after the title.
- Elements: dialog box (family B) named "Professor Fern": "Someone has the lamp on the west gate lit already. They do, most mornings." Tap to close. HUD hidden.
- Code: `app.js` `intro()` → `showDialog('Professor Fern', SAY.fern, null, openStarter)`.

### 2.3 Choose your partner
- Shot: `005-starter-choice.png`. Reached once.
- Elements: white sheet, title "Choose your partner", line "There is no wrong choice. You will find many more.", three cards (sprite on a sky/grass backdrop, name, gold button "Choose <name>", e.g. "Choose Mornub", "Choose Nibbris", "Choose Elmtuft"). No close button; no type, rarity or stats shown.
- Code: `shell.html` `#starter`; `app.js` `openStarter()`, `chooseStarter()`.

### 2.4 Fern, second line; the first minute
- Shots: `006-fern-go.png` ("Go on, then."), `007-hud-new-player.png` (the HUD in the first minute: Lv 1, 20 rolls, 0 essence, the attack button already labelled with the partner's first move, "Kindle Rush"; action button "Enter home"), `008-menu-new-player.png` (menu: title "Rookie", tile "1 critters kept"), `009-dex-new-player.png` (Dex with the partner only).
- Oddities: "1 critters kept" (plural for one) on the Dex tile.

## 3. The world HUD

All HUD parts live in `#hud` (`shell.html` lines 223 to 243). The HUD is hidden whenever a dialog, the menu, a panel, the map, the Save panel or a screen is open (`$('hud').hidden = true`).

Shots: `013-hud-day.png`, `016-hud-dawn.png`, `017-hud-dusk.png`, `018-hud-night.png` (tint only; HUD identical), `019-hud-weather-rain.png`, `014-hud-top-closeup.png`, `015-hud-bottom-closeup.png`, `102-hud-zone.png` (Moss Forest), `144-hud-four-fires-night.png`, `162-hud-no-critter.png` (no attack button when no critter is kept), `153-home-interior.png` and `155-lab-interior.png` (indoors: no attack button), `092-hud-high-contrast.png`.

| Element | As shown | What it does | Code |
|---|---|---|---|
| Location plank | wooden pixel sign with the place name ("Sproutvale", "Moss Forest", "Glacia's Pool", "The Long Watch" on two lines) | names the map; drops in on every map change (`plankDrop`, off with Reduce motion); not tappable | `#plank`, `#loc-name`; `app.js` `plank()` |
| Weather icon on the plank | small icon right of the name when the weather is not clear (`020-plank-weather-closeup.png`); aria "Weather: Rain", title = weather name | look only | `#loc-wx`; `renderWeather()` |
| Rolls chip ("the day's lamp") | lamp icon whose flame (`#c-oil`) is 12 px at 20 rolls and shrinks with the day; number of rolls left, no "/20" ("14", "0" in `121-hud-lamp-spent.png`); "Test" in test mode | look only | `#c-rolls`, `#c-oil`; `paint()` |
| Essence chip | violet diamond + number ("120") | look only | `#c-ess` |
| Level chip | "Lv 8" | look only | `#c-lv` |
| Menu button | round navy button, grid icon, "Menu" | opens the menu | `#b-menu`; `openMenu()` |
| Menu dot | red dot on the Menu button (`034-hud-menu-dot.png`) | shown when a daily quest is ready to claim | `#b-menu-dot`; `paint()` |
| Pouch icon | round button with a pouch glyph and a gold count bubble ("2"), under the Menu button; pops when the count changes (`115-hud-pouch.png`, `116-pouch-closeup.png`) | opens the pouch card | `#pouch`; `openPouch()`; interval in `start2()` |
| Duel box | glass pill with a coral border under the top bar: "Rowan  0 of 2 down  Give up"; leaders show only the name ("Glacia  Give up"); the Watch shows "Night 1", a bar to morning, "Give up" | Give up ends the duel | `#duel`; `start2()` interval (app.js ~1535) |
| Joystick | 132 px translucent ring, white knob, bottom left | move (pointer drag) | `#stick`, `#knob`; `stick()` |
| Attack button | 72 px coral round button, slash icon, label pill under it with the current move name ("Kindle Rush", "Shade Step", "Veil"); a dark wedge fills it during cooldown (`--cd`) | tap = use the chosen move; hold (or drag off it, for a charge move) = open the verb wheel | `#atk`, `#atk-label`; `start2()` (app.js 1518 to 1543) |
| Verb wheel | dimmed screen; four moves on an arc round the button ("Shade Step / quick", "Gloom Wave / heavy", "Veil / guard", "Hex / special"), bench critters further out ("Loxmane / swap · 100%", "Kiphorn / swap · 100%", or "fainted"); the hovered slot turns gold (`103-verb-wheel.png`, `104-verb-wheel-hover.png`) | release on a slot = choose that move, or swap in that critter; the button keeps the chosen move (`105-attack-label-changed.png`) | `#wheel`; `openWheel()`, `wheelHover()`, `closeWheel()` |
| Action button | 84 px gold round button, check mark, label pill under it; disabled (navy) with "Walk up to a place" when nothing is near | does the label | `#act`, `#act-label`; `setNear()`, `interact()` |
| Toast | glass rounded box, centred, bottom 170 px, 3.8 s | messages (section 4) | `#toast`; `toast()` |

Action button labels (all from `setNear()` and `stayLabel()`): "Walk up to a place" (disabled, `025-act-disabled.png`), "Talk to <name>" (`021-act-talk.png`, `029-act-talk-trainer.png`; trainers and townsfolk use the same wording), "Read sign" (`022-act-read-sign.png`), "Fish" (`096-act-fish.png`), "Enter home", "Enter lab", "Enter the arena", "Read quests" (quest board, `024-act-read-quests.png`), "Go in" (gym doors and the Watch door, `146-act-go-in.png`), "Go inside" (houses), "Browse" (shop doors), "Check your records" (Home desk, `154-act-check-records.png`), "Open the Dex" (Lab terminal), "Ring the bell", "Climb the stair" (the Watch lobby), "Examine" (`159-act-examine.png`), "Examine the arch" / "Enter the arch", "Open the chest", "Look" (trough, window), "Take a log", "Feed the fire", "Touch the lamp", "Take the core", "Use the socket", "Touch the furnace", "Stay" (chamber lamps, Wren's seedlings, the ninth seat, the window after the lamp), "The lamp", or an object's own `label`.

Canvas-drawn HUD-like marks (family D): exit tags "To <place>" at each map exit (e.g. "To Moss Forest", "To Sproutvale"; `world.js` `drawTag`, line ~1324); a 30 px HP bar over your lead critter (green, yellow under 50%, red under 25%; grey while down; "KO" when knocked out; `action.js` `drawFx`); floating numbers and words ("+12 XP", "+1 essence", "+1 trainer XP", "Level 15!", "<trainer> sent out <critter>!", "Needs 2 rolls", "Pouch full", "+ <name>"); wild critters' own bars and telegraph lines.

Oddities:
- The rolls chip shows "14" with a lamp; every `#screen` page shows the same value as "⚡ 14/20" with a lightning-bolt icon (section 7). The screen's aria reads "14 of 20 rolls left today"; the HUD's reads "The day's lamp: 14 left".
- The exit tag on the map ("To Moss Forest") and the sign toast ("West: Moss Forest, then Mossbrook.") both name the same road (`022`, `023`).
- An exit tag at the very left edge is cut by the screen ("st" for the west sign tag in `013`, `018`).
- High contrast styles `.loc`, a class no longer in the HUD markup (the plank replaced it); with High contrast on, the HUD plank and chips look the same as without (`092`).
- The attack button appears whenever a critter follows you outdoors, including in Sproutvale and city streets where nothing wild lives (`013`).
- The toast's position (bottom 170 px, centre) puts it directly beside the attack button at 390 px width (`023`, `026`, `122`).

## 4. Toasts and hints

One toast at a time (`#toast`, 3.8 s, replaced by the next). One-time hints queue through `hint()` / `pumpHints()` (4.6 s apart) and are saved in `state.hints`; every hint except `online` stops once one fire is kept.

Captured: `010-toast-hint-shop.png` ("Mira near your home sells potions and charms for essence."), `012-toast-online-tip.png` ("Tip: sign in (Menu, then Save) so your progress is saved online and follows you to other devices."), `011-toast-new-title.png` ("New title: First Step. Wear it from your Trainer card."), `023-toast-sign.png`, `026-toast-help.png` ("Walk with the joystick. Tall grass hides wild critters, sparkling grass hides rarer ones. The Arena is for battles."), `033-toast-gave-up.png` ("You gave up. No reward."), `078-toast-travel.png` ("You travel to Moss Forest."), `097-fishing-cast.png` ("You cast your line..."), `098-fishing-bite.png` ("Something bit!"), `122-toast-spent-day.png` ("The grass rustles. The day's light is spent."), `123-toast-critter-level.png` ("Velcolossus ★ grew to level 15!"), `126-toast-lashed-shut.png` ("Lashed shut."), `139-seal-toast-glacia.png` / `140-seal-toast-repeat.png` ("The pool goes still, and stays.", shown twice), `158-toast-after-bag-closed.png` ("+1 roll for today."), `161-toast-clue.png` ("You will remember this. (Journal)").

Every other toast in the code, by kind (not all captured):
- Items: "Rare Charm active for your next 3 wild encounters.", "Tide Lure set. Your next wild critter will be a species you have not kept, if this area has one.", "A Tide Lure is already set.", "You can use up to 3 Roll Tickets per day.", "You have all your rolls already. Save the ticket.", "Test mode already gives unlimited rolls. Keep the ticket for later.", "The Tide Lure worked: a species you have not kept yet!", "The Tide Lure stays set: you have kept every species of this area. Try another zone or route." (`useItem`, `encounter`).
- Fights: "<lead> was knocked out. Go, <next>!", "Your party is knocked out. They recover in a moment.", "Your party was knocked out. <trainer> wins this round. No penalty; you can try again.", "You gave up. No reward." / "... Your HP is kept; the night starts over." (Watch), "Your lead critter is not ready to fight here.", "Your party is not ready for the night.", "The watch is over. Longest: N nights.", "The watch is paused on night N. Your HP is kept; the night starts over when you return.", "Kindlemane joined you!", "<name> joined you!" (`action.js` 217 to 375, `app.js` `duelDone`, `startTrainer`, `towerLobby`).
- Places and objects: sign texts ("North: Frost Peaks, then Frosthold.", "South: Ember Fields, then Cinderport.", "West: Moss Forest, then Mossbrook.", "East: Tide Shore, then Coralbay.", "North: Vigil Peak.", zone and city signs), "The door is shut. Light shows under it.", "Nobody seems to be home.", lantern posts ("A lantern on a post. Cold.", "Lit before you got here.", "It stays lit."), gym trials ("You take a log.", "You already carry one.", "The fire takes it.", "It burns steadily.", "It is burning down.", "It is cold.", "Three fires. The slag cracks.", "It stays lit.", "It is still speaking.", "It is in bloom."), chests ("The chest is empty.", "You open the chest: ...!"), the rite and the forge ("The light burns steady.", "It is already lit.", "The lights gutter out.", "The fire bowl catches. One light burns.", "The lamp wakes. Two lights burn.", "The hull's lantern catches. The empty seat flares gold, and far to the north stone grinds aside.", "You lift the core of ...", "A socket, warm." / "A socket, cold.", "Both sockets wake. ...", "The furnace door is shut. The Forgemaster is watching it.", "The furnace roars quietly."), the rail ("... The newest is yours."), the logbook ("A book of names and floors, one line a night. The last line is yours: night N."), the seat ("The seat is warm."), chamber lamps ("The glass is warm.", "The glass is cold.", "The lamp burns steadily.", "Warm."), any object's own text, "Nothing happens." (`objectUse` and the use functions, app.js 892 to 1115).
- Fishing: "You need a critter first. Look in the tall grass!", "No sightings or rolls left today. Fishing uses them too.".
- Developer: "Developer tools unlocked: open Menu, Game, Dev tools. Test mode is also in Settings.", "Teleported to ...", "Added ...", "Adventure reset. ...", "Developer tools hidden. ...".

Oddities:
- A toast fired while a panel or the menu is open is invisible, because the toast lives inside `#hud`, which those views hide: the Bag's "Use" toasts (`157-bag-ticket-used-toast-hidden.png`: nothing shows; the text appears only if the Bag is closed within 3.8 s, `158`), and the dev-unlock toast fired from inside the menu (`087`: not visible).
- The seal toast is shown, then shown again 0.9 s later (`gymDone`: `toast(line); setTimeout(() => toast(line), 900)`).
- The help toast and two hints state rules ("Tall grass hides wild critters, sparkling grass hides rarer ones", "Mira ... sells potions and charms for essence").

## 5. Dialog box and choices

- Shots: `004`, `006`, `027-dialog-mira.png`, `030-dialog-choices-rematch.png`, `069-journal.png`, `070-journal-line2.png`, `128`/`129` (city favour), `131-dialog-talk-flavour.png`, `132-dialog-request.png`, `134`, `135`, `136` (Arena), `141-dialog-leader-challenge.png`, `143-dialog-leader-won.png`, `148-dialog-watch-begin.png`, `151`, `152` (Watch dawn), `160-dialog-look-closer.png`.
- Elements: full-width white pixel box (family B) at the bottom, navy name tab with a gold name ("Mira", "Professor Fern", "Journal", "You look closer", "Keeper of the Watch"), text typed 2 characters per 28 ms (instant with Reduce motion), a blinking red triangle when more follows. Tap the box: finish the line, then next line, then close. On the last line, choices appear stacked above the box on the right as pixel buttons.
- Choice sets in the game: "Battle!" / "Not now" (first challenge; `136`, `141`); "Rematch!" / "Not now" (a beaten trainer; `030`); "Begin the watch" / "Not now" (`148`); "Keep watching" / "Leave the watch" / "Not now" (a run in progress); "Night N+1" / "Rest" (dawn; `152`).
- Reached: every conversation, sign-free object with lines, the journal, every challenge; many times a session.
- Code: `shell.html` `#dlg` (359 to 365); `app.js` `showDialog()`, `typeLine()`, `finishLine()`, `advance()`, `endDialog()`; Enter/Space advance.
- Oddities: the Journal (a menu tile) opens as this same dialog box with the speaker "Journal" (section 17). Critter names carry their shiny star into dialog text ("You will bring Velcolossus ★, Loxmane, Kiphorn."). The Watch's dawn dialog states HP numbers ("Your party rests: Velcolossus ★ 296/323, Loxmane 231/231, Kiphorn 183/183."). The Arena's next rival talked to on a day already used says nothing (no dialog opens: "the gesture is the rule").

## 6. The menu

- Shots: `035-menu-default.png` (first visit: My critters open; Journey collapsed with a red "1 ready" badge), `036-menu-all-open.png`, `037-menu-all-open-scrolled.png`, `038-menu-all-closed.png`, `008-menu-new-player.png`, `088-menu-with-dev-tile.png`, `156-menu-rail-sound-off.png`, `093-menu-bigtext-contrast.png`.
- Reached: Menu button; several times a session.
- Elements:
  - Dark gradient over the world (tap outside closes).
  - Profile card: player avatar (the trainer sprite), title name ("Rookie", "Explorer", "First Step"), "ID 482913076" (tap 5 times within 1.5 s each to unlock developer tools), cloud line ("Not signed in. Saved on this device only."), level disc ("8") with an XP bar.
  - Three collapsible sections (open state saved in this browser, `critter-roll:menu`): **My critters** "Dex · Species · Party · Bag"; **Journey** "Map · Quests · Journal · Trainer · Badges · Fires"; **Game** "Settings · Save" (+ "Dev tools"). A collapsed header shows the tiles' badges ("1 ready").
  - Tiles (icon, label, subline, optional red badge): Dex "5 critters kept" (wide), Species "5/48", Party "3/3 critters", Bag "10 items", Map "Travel anywhere open", Quests "1/3 today" + "1 ready", Journal "1/4 clues", Trainer "Level 8", Badges "6/9", Fires "1/4 kept", Settings "Sound, motion", Save "Online, backup", Dev tools "Skip gates, teleport" (dev only).
  - Rail (right): × close, ? (How to play: closes the menu and shows the help toast), speaker (sound effects on/off; struck through when off, `156`).
- Where each tile goes: Dex → Critter Lab screen (My critters); Species → same screen, Species view; Party / Bag → panels; Map → world map; Quests, Trainer, Badges, Fires, Settings → the one Trainer screen, scrolled to "Daily quests", top, "Badges", "The four fires", "Settings"; Journal → dialog; Save → Save panel; Dev tools → developer panel.
- Code: `shell.html` `#menu` (366 to 382); `app.js` `menuTiles()`, `renderMenu()`, `toggleMenuGroup()`, `tile()`, `openMenu()`, `closeMenu()`.
- Oddities: five tiles open the same screen at different scroll offsets; "Badges 6/9" counts a different thing from "Titles 2/8"; the Settings tile's subline "Sound, motion" while the same sound toggle also sits on the rail; "1 critters kept".

## 7. The shared screen frame (`#screen`)

All of: Dex, Species, critter detail, Trainer screen, Wild critter, kept card, pouch card use one template (`screen.html`, view model `Base.renderVals()` in `base.js` ~792 and `Game.renderVals()` in `game.js` 372).

- Header pill (frosted white): h1 "Critter Roll" + two navy chips: "⚡ 14/20" (green lightning bolt) and "◇ 120" (essence).
- Nav pill: navy back button whose label is the current map's name ("‹ Sproutvale", "‹ Moss Forest"), then the screen title: "Critter Lab" (Dex), "Trainer", "Wild critter" (encounter, kept card, pouch card), "Critter" (roll tab without an encounter, unreachable).
- Level-up banner (gold, full width): "Trainer level 9! +2 essence" with "Close" (`125-levelup-banner.png`); shows on whatever screen opens next after a trainer level-up.
- Background: Dex and Trainer pages lay a light blue gradient over the world (`isMenu`); the critter cards (encounter, kept, pouch) only darken the world (38%).
- Oddities: the header always repeats the game title; the energy chip wording differs from the HUD (section 3); the back button names a place rather than saying back; the scroll position of the content area carries over between openings: a card opened after another one was scrolled opens scrolled (`120-pouch-card-next.png` opened at the scroll of `118`), and a critter opened from a scrolled Dex list opens with its card top above the fold (`048-critter-detail.png`).

## 8. Dex (Critter Lab)

### 8.1 My critters
- Shots: `039-dex-kept-list.png`, `040-dex-kept-list-full.png`, `041-dex-filter-type.png` (Dusk), `042-dex-shiny-only.png` (sort Rarity + ★ Shiny only), `043-dex-no-match.png`, `094-dex-bigtext-contrast.png`, `009-dex-new-player.png`.
- Reached: menu Dex tile, the Lab's "Open the Dex" terminal, the Lab door ("Enter lab" leads inside); a few times a session.
- Elements: toggle "My critters (5)" / "Species (5/48)"; blue gradient band "Kept critters" with "5 kept" and "4/8 types"; line "Tap a critter to evolve or release it. Releasing gives essence."; type chips "All types", Ember, Tide, Moss, Volt, Frost, Dusk, Stone, Bloom (coloured dots); sort chips "Kept order", "Newest", "Level", "Rarity", "Name", "★ Shiny only"; "Showing 5 of 5"; a two-column grid of round medallions (sprite on sky, "St.3 · Lv 14" pill, name, "Dusk · Common · Veil"); Mythic ones have a gold ring and a gold diamond. No-match card: "No critter matches these filters. Tap a chip again to clear it."
- Code: `screen.html` 133 to 139 and 203 to 258; `base.js` `renderVals` (`dexTypeChips`, `dexSortChips`, `caught`).
- Oddities: the hint line states the rules (evolve, release, essence). The ★ is part of the critter's name string ("Velcolossus ★").

### 8.2 Species
- Shots: `044-dex-species.png`, `045-dex-species-full.png`, `046-dex-species-unknown-selected.png`, `047-dex-species-not-yet-found.png`, `163-dex-bonus-species.png`.
- Elements: band "Species" "5/48 found"; chips "All species" / "Not yet found"; a navy panel for the selected species: icon, "#004 · Ember type · Squat body · lives in Ember Fields", name ("Cinderlump" or "Unknown species"), status ("Discovered · 1 kept" or "Not found yet. Keep one to discover it."), "Ability Blaze: Deals 15% more damage while below half HP." (+ "Appears more in <weather>." where one applies); eight type rows ("Ember 1/6") of six round cells (icon or black silhouette, number "001"); "Bonus species · 1/4" list (only kept secrets, e.g. "Veilcrown #049 · Dusk · Last Light"); "You have found every species. Nothing is missing." when the filter is empty.
- Oddities: an unfound species shows its type, body, habitat and ability in full; only name and picture are hidden.

### 8.3 Nothing kept yet
- Shot: `165-dex-empty.png`. Reached by letting the last critter go (nothing prevents it); rare.
- Elements: dashed card "Nothing kept yet", "Critters live in the tall grass. Keep the ones you like and they'll line up here.", gold "Back outside".
- Then the HUD has no attack button and no follower (`166-hud-no-critter.png`).

## 9. Critter detail card

- Shots: `048-critter-detail.png`, `049-critter-detail-full.png`, `050-critter-release-armed.png`, `051-critter-evolved.png`, `052-critter-evolved-after.png`, `053-critter-detail-shiny-stage3.png`, `164-critter-secret.png`.
- Reached: tap a critter in the Dex; occasional.
- Elements (one card, navy glass): "‹ Collection" back button; "#034 Gloamlump · St.2 · Lv 8" (species name, stage, level); the critter's own name in gold ("Kiphorn"); rarity pill ("Uncommon"); type pill ("Dusk type"); "Seed 57 · 1.9 m · 32.8 kg"; nature line ("Bold nature: higher DEF, lower SPD"); "Level 8 · 10/90 XP to level 9" with a bar; the sprite on a painted sky/grass stage (stage ring colour); "★ Shiny" ribbon and sparkles for shinies; four stat bars HP / ATK / DEF / SPD with numbers; "Ability · Veil: 5% chance to dodge a hit."; "Moves · strong vs BLOOM + FROST"; four move tiles ("Gloom Wave PWR 76", "Night Nibble PWR 96 · 75% hit", "Veil Blocks 60% of next hit", "Hex Hits + weakens 3 turns"); a flavour line ("Lives inside thunderclouds. Sneaks into backpacks to go on trips."). Bottom bar: "Let it go (+2)" (first tap: "Tap to confirm", red) and gold "Evolve (−15)" / "Evolve (−60)" / grey "Fully evolved". Secret critters: "It stays with you" (does nothing). Evolving replays the reveal animation.
- Code: `screen.html` 39 to 110, 453 to 458; `base.js` `renderVals` (`releaseLabel`, `evolveLabel`, `release`, `evolve`); `game.js` `renderVals` (`lvLine`).
- Oddities: the move tiles describe turn-based moves (power, "75% hit", "Blocks 60% of next hit", "3 turns") although every fight is now a real-time duel and the handoff says the 75% miss is gone; the strong-vs line is in capitals; two names on one card (species name in the small line, individual name in the title); the seed number is shown.

## 10. The card after a keep (keep by staying)

This is the window Dan finds "too aggressive". Captured after a real keep in action mode.
- Shots, in order: `106-keep-burst.png` (0.3 s after the knock-out: 200 white particles), `107-keep-gathering.png` (2.5 s), `108-keep-ready.png` (5.5 s: the ready glow), `109-kept-card-0ms.png` (the first frame after walking onto the glow), `110-kept-card-300ms.png` (black silhouette, shaking), `111-kept-card-750ms.png` (flash and glow), `112-kept-card-settled.png`, `113-kept-card-bottom.png`, `114-after-kept-card-closed.png` (back in the world).
- Reached: every keep (the action-mode keep is the game's main verb; each costs 1, 2 or 4 of the 20 daily rolls, so up to about 5 to 20 times a day). It opens the instant you or your critter touch the ready glow.
- What happens: `ACT` calls `keep` → `game.actKeep()` → `APP.showKeptCard(seed)`: the world pauses, the HUD disappears and the full-screen `#screen` opens on the roll tab with `encounter: 'kept'`. The reveal animation runs for 1 s (silhouette, shake, white flash, coloured glow; skipped with Reduce motion), with the "keep" sound.
- Elements: header "Critter Roll", "⚡ 13/20", "◇ 122" (the roll already spent); nav "‹ Moss Forest" + title "Wild critter"; the full critter card (section 9 content: species line "#045 Petalkin · St.1 · Lv 1", name "Velling", rarity, type, seed, size, nature, "Level 1 · 0/20 XP to level 2", sprite, stats, ability, four move tiles, flavour). No encounter note, no Keep / Let it go bar, no "Kept" mark: the only control is the back button, which returns to the map exactly where you were.
- Code: `app.js` `showKeptCard()` (1297); `game.js` `renderVals` (`enc === 'kept'` hides the bar); `action.js` `kill()`, `stepDown()`.
- Oddities: titled "Wild critter" although it is kept; it covers the whole screen and pauses the world in the middle of play, every keep; it is the same long stat card as the Dex detail, opened at the top; nothing on it says it was kept or what it cost except the header chip.

## 11. Wild critter card (fishing)

- Shots: `096-act-fish.png`, `097-fishing-cast.png`, `098-fishing-bite.png`, `099-encounter-wild-card.png`, `100-encounter-wild-card-bottom.png`, `101-encounter-kept.png`.
- Reached: the only remaining way to the classic encounter card: "Fish" at water, cast (toast), bite (toast, about 1 to 2.4 s), card. Grass encounters are switched off while action mode is active (`ACT.active()`); occasional.
- Elements: same frame, title "Wild critter"; card as section 9 without the level line; encounter note "Found in the tall grass of Sproutvale. Free sighting: 36 left today. Keep it, or let it go back into the grass."; bottom bar "Let it go" / gold "Keep (1 roll)" ("Keep (free, shiny!)", "Needs 2 rolls" disabled); after Keep: green "Kept" and "Back to exploring". Reveal animation on open.
- Code: `app.js` `fish()`, `encounter()`; `game.js` `encounter()`, `renderVals` (`encounterNote`, `keepLabel`, `leaveLabel`); `screen.html` 112 to 114, 428 to 433.
- Oddities: the note says "tall grass" for a fished critter; it counts "free sightings" for the player.

## 12. Pouch card

- Shots: `115-hud-pouch.png`, `116-pouch-closeup.png`, `117-pouch-card.png`, `118-pouch-card-bottom.png`, `119-pouch-card-kept.png`, `120-pouch-card-next.png`.
- Reached: only by a save that still holds orbs from the earlier orb system; no orb drops any more (no code adds to the pouch), so a new player never sees it.
- Elements: the card (title "Wild critter"); bar "Let it go, next (1)" / "Keep (1 roll)"; after keeping "Next critter (1)" / "Kept"; on the last one "Let it go" / "Back to exploring".
- Code: `app.js` `openPouch()`, `showPouchCard()`, `pouchNext()`; `game.js` `renderVals` (`pouchMode`).
- Oddities: the encounter note is blanked for the pouch, but the template still appends its second sentence, so the card shows only "Keep it, or let it go back into the grass." (`120`).

## 13. Party panel

- Shots: `054-party.png`, `055-party-lead-swapped.png`, `056-party-removed.png`, `095-party-bigtext-contrast.png`.
- Reached: menu Party tile; occasional.
- Elements: white sheet, "Party", ×; "Pick up to 3 critters. Your lead starts each battle; the others step in when it faints, or when you switch."; "3/3 in party"; one row per kept critter (party first, gold-tinted): sprite, name, gold "Lead" pill on the first, "Dusk · St.3 · Lv 14 · Power 522"; buttons "Lead" (non-lead party members), "Remove" (navy) / "Add" (disabled at 3/3).
- Swapping in a fight is done in the verb wheel (section 3), not here.
- Code: `shell.html` `#party`; `app.js` `renderParty()`, `setParty()`.
- Oddities: "Power" (sum of stats) appears only here; the help line speaks of battles and fainting.

## 14. Bag panel

- Shots: `057-bag.png`, `058-bag-charm-used.png`, `157-bag-ticket-used-toast-hidden.png`.
- Reached: menu Bag tile; occasional.
- Elements: "Bag", ×; note line ("Rare Charm active: 3 encounters left." / "Tide Lure is set for your next wild critter."); rows "Potion ×3 / Heals 40% HP in battle. / In battle", "Super Potion ×1 / Fully heals in battle.", "Rare Charm ×2 ... Use", "Roll Ticket ×1 / Gives back 1 roll today. Up to 3 per day. / Use" ("None" at 0), "Mossleaf Remedy", "Frost Ward", "Whetstone", "Tide Lure ... Use" (city items listed only when held).
- Code: `app.js` `ITEMS`, `renderBag()`, `useItem()`.
- Oddities: battle items say "In battle" and are used for you automatically in duels (handoff: "potions used for you"); the Use toasts are hidden by the panel (section 4); "Rare Charm" speaks of "wild encounters", which grass no longer produces in action mode.

## 15. Shop panel

- Shots: `027-dialog-mira.png` → `028-shop-mira.png` (one fire: prices), `130-shop-city.png` (Mossbrook, Herbalist Juniper), `162-shop-two-fires.png` (two fires: "Take").
- Reached: talk to a shopkeeper (Mira, Juniper, Tove, Bea, Marina, Pell): one dialog line, then the panel; occasional. At four fires Mira says her line and no panel opens.
- Elements: title "Mira's stall"; "You have 120 essence."; rows (name, description + "You have 3.") with a price button "3 ◆" (navy when affordable, faded when not) or "Take" (battle items from two fires); city shops add their own item (e.g. "Mossleaf Remedy 4 ◆"). The Roll Ticket is no longer sold.
- Code: `shell.html` `#shop`; `app.js` `renderShop()`, `buy()`, `priceOf()`.
- Oddities: every shop's panel is titled "Mira's stall" (the close button's aria too: "Close mira's stall"), including Juniper's in Mossbrook (`130`).

## 16. Trainer screen

One long screen reached from five menu tiles (Trainer, Quests, Badges, Fires, Settings), the Home door, the Home desk ("Check your records") and the quest board ("Read quests").
- Shots: `059-trainer-top.png`, `060-trainer-full.png` (whole screen), `061-trainer-from-quests.png`, `065-quest-claimed.png`, `062-trainer-from-fires.png`, `063-trainer-from-badges.png`, `066-badge-selected.png`, `064-trainer-from-settings.png`, `067-settings-bottom.png`, `068-title-worn.png`, `091-settings-with-test-mode.png`.
- Sections, top to bottom (`screen.html` 261 to 425):
  1. Band "Trainer" with "Lv 8" and "6/9 badges".
  2. Trainer card: "LV 8" disc, "Explorer · Lv 8", XP bar, "300/360 XP to level 9 · +2 essence per level".
  3. **Titles** "2/8 earned": two-column buttons; earned "Explorer / Wearing now · tap to remove" (gold) or "Earned · tap to wear"; unearned greyed with goal and reward ("Collector / Discover 24 species (5/24) · +15 essence", "Fire-keeper", "Top of the Ladder", "Ten Nights", "Watchkeeper", "Forge Keeper", "The Ninth Seat", "Three Sparks"); "Lamplighter" appears only once earned. Wearing one changes the menu's name.
  4. **The four fires** "1/4 kept": four cards with a star (coloured when kept) "Elder Wren / Kept", "Glacia / Behind a shut gate", "Waiting in <city>"; a gold "Fire-keeper" strip at four.
  5. **Daily quests** "1/3 done · new at midnight": three rows (icon, text such as "Win a battle with a type advantage", "Evolve a critter", "Win 2 battles", "Keep 2 critters", "Discover a new species", "Win a battle with a <type> critter"), green bar "1/1", "+3 essence · +30 XP", gold "Claim" → "Claimed".
  6. **Badges** "12 battle wins": a navy panel for the selected badge ("First keep", "Collect badge", "Keep your first critter.", "Earned 1/1" / "In progress 5/10"), then four rows by tier hexagon (I Collect: First keep, Collector, Full spectrum; II Rarity: Rare find, Legend; III Growth: Growth spurt, Apex; IV Battle: First win, Champion), each a round icon with "n/m".
  7. **Settings**: switches with a description each: Music, Sound effects, Vibration, Reduce motion, Day and night, Larger text, High contrast, Wildlife, Weather (+ "Test mode (developer)" once dev is unlocked).
  8. Test tools (only in test mode): "+10 essence", "Reset rolls", "New quests".
- Code: `base.js` `renderVals` (titles via `game.js`, `quests`, `badgeRows`, `bd`, `settingRows`); `app.js` `tile()` + `scrollToHeading()`.
- Oddities: "Titles 2/8 earned" while 12 titles are listed (13 with the hidden one); "6/9 badges" next to "2/8 earned" titles and "1/4 kept" fires: three separate achievement systems on one screen; the badge panel's pill reads "Collect badge" (row name + "badge"); daily quests and badges speak of battles and wins; city favours (section 23) are not on this screen although the code comment says their progress is "on the Quests card"; the Settings section sits at the bottom of the Trainer page, so the "Settings" tile and the "Trainer" tile open the same page; setting descriptions mention the retired roll ("Chimes for rolls", "Buzz on Mythic rolls", "Skip the roll reveal").

## 17. Journal

- Shots: `069-journal.png`, `070-journal-line2.png`.
- Reached: menu Journal tile; rare.
- Elements: the dialog box named "Journal", one line per tap: "Clues about the Sealed Arch: 1 of 4.", each clue's note or "Something on <place> you have not looked at closely.", then lines about the Arch, the Forge and the Lamp Tower once found.
- Code: `app.js` `journal()`.
- Oddities: a menu item that opens as a speaker dialog over the world rather than a page.

## 18. World map and fast travel

- Shots: `071-map.png`, `072-map-full.png`, `073-map-card-zone.png`, `074-map-card-shut.png`, `075-map-card-undiscovered.png`, `076-map-card-route.png`, `077-map-card-arena.png`, `078-toast-travel.png`.
- Reached: menu Map tile; a few times a session.
- Elements: white sheet "World map", ×; "Daytime. The weather changes at 00:00." (Night./Dawn./Dusk.); the painted canvas: sea, island, orange walked roads, grey unwalked, coloured place nodes with white glyphs (house, tree, snowflake, flame, waves, peak, ring, arrows), names under zones and visited cities, a yellow arrow over where you are, a dashed ring on the selection; place card: name, lines ("Home and the Lab"; "0/12 species found", "Elder Wren's fire: kept"; "Somewhere past Tide Shore, to the east"; "A path between places"; "Five rivals, one a day", "Off the Ashwood Trail"), weather word ("Clear"), status ("You are here", "The gate is shut", "Find it on foot first", "Reach it on foot"), and a navy "Travel here" button when travel is allowed; footer "Explored 10 of 30 places. Tap a place to see it and travel." Keyboard: arrows move the selection, Enter travels.
- Travel closes the map, changes map and toasts "You travel to Moss Forest.".
- Code: `shell.html` `#wmap`; `app.js` `openMap()`, `renderMap()`, `renderLayout()`, `placeCard()`, `renderCard()`, `mapSelect()`, `travel()`; `data.js` `MAP_LAYOUT`.
- Oddities: canvas labels use system-ui, not the game's fonts; the card counts species per zone.

## 19. Save panel, account, backup, start over, conflict

- Shots: `079-save-panel.png`, `080-save-panel-full.png`, `081-save-panel-bottom.png`, `082-save-start-over-armed.png`, `083-save-restore-check.png`, `084-save-restore-error.png`, `085-save-signin-error.png`, `086-save-conflict.png` (STAGED).
- Reached: menu Save tile; rare.
- Elements (white sheet "Your save", ×):
  - Sync row: green dot + "Not signed in. Saved on this device only." (+ "Sync now" when connected).
  - Account (GitHub Pages only; hidden on claude.ai): "Sign in to save online. Your progress then follows you to any phone or computer.", "Email", "Password (6+ characters)", gold "Sign in", navy "Create account", link "Forgot password?", message line ("Type your email address.", "One moment…", "Signed in. ..."). Signed in (not captured): "Signed in as <email>. The game saves online by itself while you play.", "Sign out", "Signing out removes the save from this device only. It stays in your account." Recovery (not captured): "Choose a new password", "Save new password".
  - Backup: "Extra safety: copy this code or download it as a file, and keep it somewhere safe.", "Your save code" (read-only box with `CRITTER1.…`), gold "Copy save code", "Download save file" (claude.ai only).
  - Restore: "Restore from a code" box ("Paste a save code here"), "Load a save file", "Check code" → message "Found a save with 5 critters, 5 species, level 8, 1 seals. This replaces your current game. Tap again to confirm." and the button becomes "Replace my save"; errors such as "That does not look like a Critter Roll save code.".
  - Play stats: "Play stats: a small daily log (time played, essence, battles, Tower) kept only in your save. Send it to Claude to tune the balance from real play.", "Copy play stats" (+ "Download play stats" on claude.ai).
  - Start over: "Start over: erases the save on this device and begins a new game. If you are signed in, sign out first; the account keeps the old save.", red "Start over" → "Erase and start over" (darker) + "This erases every critter, seal and step on this device. Tap again to start over." (15 s), then reload into the title.
  - Conflict dialog (`#cf`): "Choose a save", "This device and your account have different progress. Pick the one to keep; the other will be replaced.", "Your account" + summary + "Saved to your account <date>", gold "Keep account save", "This device" + summary + "Last played here <date>", "Keep this device's save".
- Code: `shell.html` `#bk`, `#cf`; `app.js` `openBackup()`, `renderAccount()`, `wireAccount()`, `exportCode()`, `readCode()`, the `bk-*` listeners, `showConflict()`; `cloud.js` `text()`.
- Oddities: one panel holds account, backup, restore, a developer-facing stats export that names Claude, and the destructive reset; "1 seals" in the summaries; the panel says "seals" while the rest of the game says "fires".

## 20. Developer tools

- Shots: `087-dev-unlocked.png`, `088-menu-with-dev-tile.png`, `089-dev-tools.png`, `090-dev-tools-full.png`, `091-settings-with-test-mode.png`.
- Reached: tap the menu ID five times; dev only.
- Elements: white sheet "Developer tools"; REQUIREMENTS toggles "Ignore level requirements", "Test mode (unlimited rolls)", "No trainer challenges" + note "Level requirements cover zones, routes, the Ascent and the Tower. Trainer level now: 8."; TELEPORT: one button per outdoor map (about 45, "(here)" on the current); PLAYER: "Level 5/10/15/20/30", "+100 essence", "Add a Lv 20 stage 3 critter"; ADVENTURE: "All clues", "Open the arch", "Clear the rubble", "Beat the Keeper", "Get Veilcrown", "Open the beacon door", "Keep the three tower lamps", "Beat the Warden", "Light the great lamp", "Get Wickling", "Open the forge door", "Wake both forge sockets", "Beat the Forgemaster", "Light the great furnace", "Get Slagback", "Reset the adventure" + a state line; DEVELOPER MODE "Hide developer tools".
- Code: `app.js` `openDev()`, `renderDev()`, `devAction()`.
- Oddities: the unlock toast is fired while the menu is open, so it is not seen (`087`); the Escape key closes the Party/Bag/Shop panels, the Save panel, the map, the menu and screens, but not this panel.

## 21. Duels

- Trainer duel: `029-act-talk-trainer.png` → `030-dialog-choices-rematch.png` (two lines, then "Rematch!" / "Not now") → `031-duel-trainer.png` (floating "Rowan sent out Quillet!"), `032-duel-trainer-later.png`; "Give up" → `033-toast-gave-up.png`. Trainers also challenge on sight (`canChallenge`).
- Arena duel: `136-dialog-arena-challenge.png` → `137-duel-arena.png` ("Bastian  0 of 3 down  Give up").
- Leader duel: `141-dialog-leader-challenge.png` → `142-duel-leader.png` (duel box shows only "Glacia  Give up") → `143-dialog-leader-won.png` (win line "The pool is still. It will stay that way now.", then the seal line "Nothing up here has moved since you came in.").
- The Watch: `149-duel-watch-night.png` ("Night 1", a yellow bar filling towards morning, "Give up"), `150-duel-watch-dawn-bar.png`, `151-dialog-watch-dawn.png`, `152-dialog-watch-dawn-choices.png`.
- In every duel: your lead's HP bar on the map, the attack button and verb wheel (bench swaps "swap · 100%" or "fainted"), floating numbers, the duel box. There is no separate party bar: the rest of the party is visible only in the wheel's swap slots (and in the Watch's dialogs as HP numbers).
- Code: `action.js` `startDuel`, `abortDuel`, `endDuel`, `drawFx`; `app.js` `challenge()`, `startTrainer()`, `duelDone()`, `towerLobby()`, `towerFloorStart()`, `towerAfterClose()`; duel box in `start2()`.
- Oddities: the duel box counts "0 of 2 down" for trainers but not for leaders; "Give up" is the only control in the box; the winner's essence and XP are not announced (by design, comments 02-F7).

## 22. Moments

- Critter level-up: `123-toast-critter-level.png`: floating "+XP" and "Level 15!" over the map, and the toast "Velcolossus ★ grew to level 15!" (the toast is shown 3.5 to 4.2 s later after a duel win).
- Trainer level-up: `124-trainer-levelup-world.png`: in the world only the "Lv" chip changes (plus sound and vibration); the gold banner "Trainer level 9! +2 essence / Close" waits for the next screen to open (`125-levelup-banner.png`), possibly much later.
- The seal (a fire kept): `138-gym-glacia.png`, `139-seal-toast-glacia.png`, `140-seal-toast-repeat.png`: when the trial is kept the toast line appears (twice), the gate opens, the fire is counted (The four fires "2/4"), and the trainer gains 100 XP silently (Lv 8 → 9 here). Wren's trial has no toast (the vines drawing back). The leader's duel afterwards ends with the seal line (`143`).
- New title: `011-toast-new-title.png`: "New title: First Step. Wear it from your Trainer card." (with "(+15 essence)" where paid).
- The spent day: `121-hud-lamp-spent.png` (lamp chip "0", smallest flame), `122-toast-spent-day.png`: "The grass rustles. The day's light is spent." when walking onto a ready glow (or meeting a fished critter) with no rolls left; repeated at most every 20 s.
- The keep sequence: section 10.

## 23. Places with their own dialogs

- City favour: `127-city-mossbrook.png`, `128-dialog-city-favour.png`, `129-dialog-city-favour-2.png`: Bryn says one of her lines, then "Today it is this: spot 5 wild critters in Moss Forest."; when done "Thank you." / "That is today's. Tomorrow there is another." (pays 4 essence). One giver per city (Bryn, Old Olaf, Ruby, Pearl). Progress is shown nowhere else.
- Townsfolk: `131-dialog-talk-flavour.png`: a weather or time-of-day remark first (from `flavor.js`), then the person's lines.
- Requests: `132-dialog-request.png`: Professor Fern ("Five already. I will start the page tonight." when met; otherwise the ask and "The page has N on it so far."); Sola, Dax, Nell in the zones.
- Arena: `133-arena.png`, `134-dialog-arena-juno.png`, `135-dialog-arena-not-yet.png` ("Three stand before me. Stand before them first."), `136`, `137`.
- Clues: `159-act-examine.png`, `160-dialog-look-closer.png` ("You look closer"), `161-toast-clue.png`.
- Interiors: `153-home-interior.png`, `154-act-check-records.png`, `155-lab-interior.png`.
- Vigil Peak and the Watch: `126-toast-lashed-shut.png` (before four fires), `144-hud-four-fires-night.png`, `145-vigil-peak.png`, `146-act-go-in.png`, `147-watch-lobby.png`, `148-dialog-watch-begin.png` (Keeper: "Someone comes to the door most nights.", the week's line, "You will bring <party>." + "Begin the watch" / "Not now").
- Oddity: the Arena's day-used rival gives no dialog at all; the plank "The Long Watch" wraps to two lines.

## 24. Accessibility settings as seen

- `092-hud-high-contrast.png`, `093-menu-bigtext-contrast.png`, `094-dex-bigtext-contrast.png`, `095-party-bigtext-contrast.png`: Larger text zooms every overlay by 1.25 (the screen header "Critter Roll" wraps to two lines, the menu tile text wraps); High contrast makes the menu and panels solid dark/white. The map HUD is untouched by both (Larger text says so; High contrast does not).
- Reduce motion (not shot): no reveal animation, no plank drop, instant dialog text, no title glow pulse.

## 25. States not captured, and why

- The roll tab without an encounter ("Critter" title, "Recreate a critter from its seed", "Load", "Back to my roll", "Roll a critter" / "Out of rolls today", "Preview only"): unreachable; every path to the roll tab now sets an encounter. The markup and view model remain (`screen.html` 116 to 131 and 435 to 451; `base.js` `rollAgain`, `loadSeed`). Likewise the `tabs` view model (Roll / Dex / Trainer) is built but not shown.
- The grass encounter card: grass encounters are off while action mode is active; only fishing opens the card (captured).
- Orb drops and "Pouch full": no code drops orbs now; the pouch card was captured with a seeded pouch.
- Signed-in account, password recovery, Sync now, Download buttons: need a real account on the live project (not touched) or claude.ai.
- The conflict dialog: captured STAGED (see top).
- "Your lead critter is not ready to fight here." and "Your party is not ready for the night.": need the lead to be knocked out at the moment of a challenge; texts listed in section 4.
- The Watch's loss, top-of-watch and run-in-progress dialogs, Kindlemane, the ninth seat, the window after the great lamp (Wickling), the Forge, the Lamp Tower, the Blaze and Coral trial toasts: late-game states; their texts are listed in sections 4 and 5 from the code.
- Rare grass stirring, weather other than rain, Reduce motion: world drawing rather than UI, or no visual UI change worth a shot.

## 26. Table: every UI element

Frequency key: **constant** (on screen nearly all the time), **many** (many times a session), **few** (a few times a session), **occasional** (some sessions), **rare** (a handful of times in the whole game), **once** (once per game), **dev** (developer only), **dead** (in the code, not reachable).

| Element | Screen(s) | Shots | How often |
|---|---|---|---|
| Title house, "Touch the light" | Title | 001 to 003 | once |
| Fern's opening lines | Dialog | 004, 006 | once |
| Starter cards, "Choose <name>" | Choose your partner | 005 | once |
| Location plank (+ weather icon) | HUD | 013 to 020 | constant |
| Rolls lamp chip | HUD | 014, 121 | constant |
| Essence chip | HUD | 014 | constant |
| Level chip | HUD | 014, 124 | constant |
| Menu button | HUD | 013, 034 | constant (tapped few) |
| Menu red dot | HUD | 034 | occasional |
| Joystick | HUD | 015 | constant |
| Action button + label | HUD | 021 to 025, 096, 146, 154, 159 | constant |
| Attack button + move label | HUD (outdoors with a critter) | 015, 102, 105 | constant |
| Verb wheel (moves, swaps) | HUD | 103, 104 | few |
| Pouch icon | HUD | 115, 116 | rare (old saves only) |
| Duel box (name, count, night bar, Give up) | HUD in duels | 031, 137, 142, 149, 150 | few |
| Exit tags "To <place>" | Map canvas | 007, 013 | constant |
| Lead HP bar, floating numbers, "KO" | Map canvas | 031, 123 | many |
| Keep particles and glow | Map canvas | 106 to 108 | many |
| Toast | HUD | section 4 | many |
| One-time hints (shop, online) | Toast | 010, 012 | once each |
| Help toast (?) | Menu rail → toast | 026 | rare |
| Dialog box, name tab, more arrow | Dialog | 004, 027, 131 | many |
| Dialog choices | Dialog | 030, 136, 148, 152 | few |
| Profile card (title, ID, sync, level) | Menu | 035 | few |
| Menu sections and tiles | Menu | 035 to 038 | few |
| Section badge "1 ready" | Menu | 035 | occasional |
| Rail: close, ?, sound | Menu | 035, 156 | few |
| Dev tools tile | Menu | 088 | dev |
| Screen header "Critter Roll", ⚡ n/20, essence | every `#screen` page | 039, 059, 099, 112 | many |
| Back button named after the place | every `#screen` page | 039 | many |
| Level-up banner | next `#screen` after a level | 125 | occasional |
| My critters / Species toggle | Dex | 039, 044 | occasional |
| Kept critters band, hint line | Dex | 039 | occasional |
| Type chips, sort chips, ★ Shiny only, count | Dex | 041 to 043 | occasional |
| Critter medallion grid | Dex | 039, 040 | occasional |
| "Nothing kept yet" card | Dex | 165 | rare |
| Species band, filter chips, species panel, 48-cell grid | Dex Species | 044 to 047 | occasional |
| Bonus species list | Dex Species | 163 | rare |
| Critter card (name, rarity, type, seed, nature, level, sprite, stats, ability, moves, flavour) | Detail, kept card, Wild critter, pouch card | 048, 099, 112, 117 | many (via the kept card) |
| "★ Shiny" ribbon | Card | 053 | rare |
| Let it go / Tap to confirm | Detail | 048, 050 | occasional |
| Evolve (−15/−60) / Fully evolved | Detail | 048, 051, 053 | occasional |
| It stays with you | Detail (secrets) | 164 | rare |
| "‹ Collection" | Detail | 050 | occasional |
| Reveal animation (silhouette, shake, flash) | Kept card, Wild critter, pouch card, evolve | 109 to 111 | many |
| Kept card (no buttons) | Kept card | 109 to 113 | many (every keep) |
| Encounter note | Wild critter | 100 | occasional |
| Let it go / Keep (n rolls) / Kept / Back to exploring | Wild critter, pouch card | 099, 101, 117, 119 | occasional |
| Fishing cast/bite toasts and bobber | HUD, map | 097, 098 | occasional |
| Party rows, Lead pill, Lead/Remove/Add | Party | 054 to 056 | occasional |
| Bag rows, Use / In battle / None, note line | Bag | 057, 058 | occasional |
| Shop rows, "n ◆" / Take, essence line | Shop | 028, 130, 162 | occasional |
| Trainer band, trainer card | Trainer screen | 059 | occasional |
| Titles grid | Trainer screen | 059, 068 | occasional |
| The four fires | Trainer screen | 062 | occasional |
| Daily quests, Claim / Claimed | Trainer screen | 061, 065 | few (daily) |
| Badge panel and badge rows | Trainer screen | 063, 066 | occasional |
| Settings switches | Trainer screen | 064, 067, 091 | rare |
| Test tools | Trainer screen | not shot | dev |
| Journal dialog | Dialog | 069, 070 | rare |
| World map canvas, place card, Travel here, explored count | World map | 071 to 077 | few |
| Travel toast | HUD | 078 | few |
| Sync line | Save panel, menu profile | 079, 035 | rare |
| Sign in / Create account / Forgot password | Save panel | 079, 085 | rare |
| Save code, Copy, Download | Save panel | 080, 081 | rare |
| Restore code, Load a save file, Check code / Replace my save | Save panel | 083, 084 | rare |
| Play stats copy / download | Save panel | 081 | rare |
| Start over / Erase and start over | Save panel | 082 | rare |
| Choose a save (conflict) | Conflict dialog | 086 (staged) | rare |
| Developer tools panel | Dev tools | 089, 090 | dev |
| Roll tools (seed recreate, Roll a critter) | roll tab | none | dead |
| Seal toast (twice) | HUD | 139, 140 | four times per game |
| Leader win + seal line | Dialog | 143 | four times per game |
| New title toast | HUD | 011 | rare |
| Spent-day line | Toast | 122 | occasional (daily) |
| Critter level toast | Toast | 123 | many |
| City favour dialog | Dialog | 128, 129 | occasional (daily) |
| Arena ladder lines | Dialog | 134 to 136 | occasional (one a day) |
| The Watch lobby / dawn dialogs | Dialog | 148, 151, 152 | occasional (two runs a day, late game) |
| "Lashed shut." | Toast | 126 | rare |
| Larger text / High contrast | all overlays | 092 to 095 | per player setting |
