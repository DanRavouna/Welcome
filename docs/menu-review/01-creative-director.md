# Critter Roll: the menus, read for meaning (creative director)

Written Dec 13 2026 for Dan's request: "Run a similar review w the directors but this time for the menu features, how to handle the critters, objects menus ect...". Read against `CLAUDE.md` ("Meaning comes first"), the handoff's first sections, Dan's menu decisions (`docs/ui-review/05-decisions.md`), the build plan (`docs/ui-review/07-build-plan.md`) and the last whole-game review (`docs/full-review/07-agreed.md`). Code read: `src/world/app.js` (pocket, basket, shop talk, items, chests, Home's objects, hints), `src/world/base.js` and `src/world/game.js` (the screen that draws the book, a critter's page, the catch card, Settings and the four fires), `src/world/screen.html`, `src/world/shell.html`, `src/world/data.js`, `src/world/world.js` (Home and the Lab), `src/world/adventure.js` (chests).

I played the built game (`file:///mnt/user-data/outputs/critter-roll-world.html`, branch `menu-review`) at 390x844, device scale 1, with taps on the real buttons:
- a new player with real defaults: title, Fern, the three by the door, the first walker, the pocket, its page, Save, Settings;
- a seeded mid-game save (six kept, three walkers, items in the bag, 40 essence, one fire): the pocket (First, Go home, Page), a page with its fold open, Let it go armed, the book reached from the pocket in Mossbrook, the species view, Juniper's and Mira's shops (a purchase), every object at Home, Mom, the Lab basket and terminal, a cast with the lure offered, the catch, the spent light with a wick offered, the wall map;
- the same keepers, Mom, Mom's table, the basket and the Settings page at 0, 2 and 4 fires;
- evolving, letting go a walker away from home, then letting go every critter;
- a road chest on Hermit's Cliff;
- the pocket at night.

Screenshots and scripts are in `/tmp/claude-0/s/031466073274/scratchpad/menu-review/creative/` (prefixes: `n-` new player, `m-` mid-game, `s0-`/`s2-`/`s4-` by fires, `e-` evolve and letting go, `c-` chest). Nothing in the game, the tests or the snapshots was changed.

The sentence: **home is something someone keeps lit for you, and the journey ends when you become the one who keeps it (you no longer need someone to keep it for you).**

---

## 1. What the menus mean today, as played

The world now speaks the sentence well: you meet your partner at your own door, a keep walks beside you and then goes home ahead of you, the shop is a person who stops selling and starts giving, the map hangs on the wall at home, the journal lies on the table, the pocket holds only who walks with you. Then you touch "Page", and you are in another game. A dark slate card with a gold name, a sky backdrop, "0.9 m · 56.7 kg", a red "Let it go" and a gold "Evolve (−60)" sit under a header that says "Critter Lab", even in Mossbrook (`m-04-page.png`). One tap back and you are in the full Dex, away from home, with eight type filters, six sort orders, "6 kept · 4/8 types" and the line "Tap a critter to evolve or release it. Releasing gives essence." (`m-08-collection-away.png`). The water gives you the oldest screen of all: the turn-based roll card, with a seed number, "PWR 108 · 75% hit" (a miss chance the game removed), "Keep (1 light)", a lightning bolt "20/20" and "Found in the tall grass" for a critter you pulled from a pond (`m-44-catch.png`). Settings live on a page called "Records" under a star-badge board of the four fires with a gold "Fire-keeper" title (`n12b-settings-top.png`, `s4-31-records.png`). Letting go, the act the game calls return, is a list deletion that works anywhere, on your last critter too, and leaves "No one walks with you yet." (`e-10-pocket-none.png`). As played, the menus say: *the world keeps you, the screens count you.* What you do with a critter in the world is tender (meet, walk, send home); what you do with it in a menu (grow it, let it go, read it) is a database. The places where objects should speak (a chest's oiled hinges, Mom's parcel, the shelf at home) are either silent or loot.

---

## 2. Findings, most important first

### Broken or contradicting

#### B1. A critter's page and Fern's book are still the Dex, and the Dex follows you out of the house

**What I saw.**
- The page reached from the pocket in Mossbrook is headed "Mossbrook | Critter Lab" (`m-04-page.png`; `game.js:388` maps the `dex` tab to "Critter Lab"). Its "Collection" button (`screen.html:44`) opens the whole collection there, on the road (`m-08-collection-away.png`, `m-09-species.png`). Dan's decision: "Only the walkers' pages ... the full collection is at home" (`05-decisions.md`, "The menu").
- At Home, "Read Fern’s book" opens the same screen, also headed "Critter Lab" (`m-21-home-book.png`). Nothing on it is Fern's: no hand, no book, no page. The Lab's own pin-board already says the right thing: "Pages in Fern’s hand, pinned in order. The newest ones are about a trainer with your name." (`world.js:821`).
- The list is a database: eight type chips and six sort chips (`base.js:825-834`), "Showing 6 of 6", "6 kept", "4/8 types", cards with "St.2 · Lv 12" and "Ember · Common · Blaze" (rarity and ability), and the instruction "Tap a critter to evolve or release it. Releasing gives essence." (`screen.html:220`). That last line tells a rule, and it says out loud what Dan decided must be silent ("Letting go still pays 2 essence, silently"; `base.js:837` even says so in its comment).
- The species view is an encyclopedia: "#001 · Ember type · Blob body · lives in Ember Fields", "Ability Blaze: Deals 15% more damage while below half HP.", "16/48 found", "6/6" per type (`m-09-species.png`).
- The page itself is the old glass card in a paper frame: a dark slate panel, the name in gold, a blue-sky backdrop, height and weight, "Level 10", an orange "Let it go" and a gold-gradient "Evolve (−60)" button side by side (`m-04-page.png`, `e-05-evolve-1.png`). The one line the build plan asked for, "Kept in Frost Peaks, at night in the snow.", is the last thing on the page, below the fold on a phone (`m-04-page.png` vs `m-06-page-fold-bottom.png`).

**Why it matters.** "The house is the menu: what you have kept lives where you are kept: you go home to read it." The pocket's Page button undoes that sentence in one tap. And "the kept page: what you have kept is written in ink on paper, not lit on glass; gold is only for kept light". The page you read most often is glass with a gold name and a gold buy button. Every element of a screen plays the meaning together (CLAUDE.md); here the frame says "paper", the card inside says "app".

**Proposal (MEDIUM).**
- Away from home, Page opens only that walker's page; its back button returns to the pocket. No "Collection" outside Home and the Lab (one condition on where the page was opened from).
- Fern's book is titled "Fern’s book", not "Critter Lab", and drawn as paper: ink text on the page colour, the critter drawn on the paper with no sky card, the name in ink, square corners. The first line under the name is where and when it was kept; the verbs follow; "How it fights" stays folded below.
- The book's list: one page per critter in the order kept, a small type mark on each, nothing else. The chips, the counts and the instruction line go. If the gameplay director needs a sort for large collections, one quiet "by kind / by when" switch at the bottom, never at the top.
- The species view: Fern's drawings of the kinds you have met and blanks for the ones you have not, no numbers, no ability text; the line "lives in Ember Fields" can stay in her words ("Seen in Ember Fields.").
- Height and weight go (trivia the page never needed); the level stays small.

#### B2. The water gives you the oldest screen in the game, with moves that no longer exist

**What I saw.** A cast ends in `encounter()` (`app.js:1618`), which opens the roll card (`m-44-catch.png`, `m-44b-catch-scroll.png`):
- header "Critter Roll" with a lightning bolt "20/20" and "◇ 53";
- "#020 Sparkbun · St.1 · Lv 1" and "Seed 990084 · 1.1 m · 87.9 kg" (`game.js:399-400`);
- "Ability · Static: 20% chance to daze whoever hits it.", "Moves · strong vs TIDE + DUSK", and four turn-based moves: "Arc Dash PWR 77", "Buzz Slap PWR 108 · 75% hit", "Blocks 60% of next hit", "Hits + dazes 2 turns". The page's own rewrite of the moves only runs for a critter you own (`game.js:403`), so the card shows the kit the action game replaced, including the 75% miss the handoff says is gone;
- "Found in the tall grass of Sproutvale. Free sighting: 39 left today. Keep it, or let it go back into the grass." (`game.js:428`), for a critter pulled from a pond;
- "Keep (1 light)" in gold and "Let it go" (`game.js:417`).

This is also the screen on which a critter you let go comes back to you: one cast in three returns one of them (`app.js:1617`).

**Why it matters.** The water is where "what the sea gives back" is played (Tide Shore's meaning), and the return of a critter you let go is the most meaning-heavy meeting in the daily loop. It is met as a slot machine card with a seed number, a price, a rule recital, a counter and wrong words. The full review agreed that "the tender moments carry no counters, prices or tips" (`07-agreed.md`, item 9); the water was missed.

**Proposal (MEDIUM; the gameplay director owns the price and the odds).**
- Best: the catch is played like every other keep. The line comes in, the critter lands on the bank at your feet and its light gathers there with the existing gather (`ACT` keep phase); walking into it keeps it at the usual price; walking away leaves it to slip back into the water. No card.
- If that is too large for now: the catch shows the kept page from B1 (name, picture, "From the water at Sproutvale.", the verbs as on the wheel), with "Keep" and "Let it go back" and no header, chips, seed, price, counter or ability.
- A critter you let go that comes back gets one line on that card or over the bank: its own memory line from when you kept it ("Kept in Frost Peaks, at night in the snow."). Nothing else needs saying.

#### B3. Settings live on a "Records" page of badges, titles and counters

**What I saw.** Settings opens `openScreen('badges')` and scrolls down to the toggles (`app.js:100`, "settings share the page with the four fires"). Above them (`n12b-settings-top.png`, `s4-31-records.png`):
- a header "Critter Roll" with "⚡ 20/20" and "◇ 80", and the page title "Records" (`game.js:388`);
- "The four fires" drawn as four star badges with "0/4 kept" (`screen.html:277-287`), each with "Behind a shut gate" or "Waiting in Wren’s Garden" (`game.js:445`);
- at four fires, a gold-gradient banner "Fire-keeper" (`screen.html:281`), which is the old title of the same name (`data.js:126`). Titles were removed by Dan's decision.

**Why it matters.** The four fires are the quest's spine and they are played in the world (each gate's lamp has one pane per fire, `gates-review/07`; the fires' own marks exist, leaf, flake, flame, shell, `pxworld.js:412`). Here they are a trophy case with stars and a rank, which is the conquest reading the revamp removed. The lightning bolt "20/20" is the roll counter that the lantern replaced. And a player looking for "Music" opens a page called "Records".

**Proposal (SMALL).**
- Settings becomes its own short paper page titled "Settings": the toggles and nothing above them.
- The fires block, the header chips and the "Fire-keeper" banner leave the menus. If the gameplay director wants the fires readable somewhere, they are the four marks drawn over Home's door or on the hearth (lit when kept, the same marks as the gate panes), seen, not counted.

#### B4. Letting go is a list deletion, anywhere, even of the last critter

**What I saw.** "Let it go", then "Tap to confirm", and the critter is gone from the list (`m-07-letgo-armed.png`, `e-06-after-letgo.png`; `base.js:1079-1090`). It works on a walker in Mossbrook, on the partner you met at your door, and on your last critter: I let all three go and the pocket said "No one walks with you yet." (`e-10-pocket-none.png`). Nothing happens in the world; the walker simply is not at your heels when the page closes (`e-07-world-after-letgo.png`). In the code, letting go is return: the critter goes back to its own shore and can be met again on the water (`base.js:1085`).

**Why it matters.** The game built "the keep walks with you: a kept critter is not a card you dismiss". Keeping is played in the world, and "Go home" is played in the world (the walker walks off toward Sproutvale, `app.js:77`, `ACT.sendHome`). Letting go, the one act the game frames as return, is the only critter act left as a card you dismiss. "No one walks with you yet" is also wrong for someone who had three.

**Proposal (SMALL to MEDIUM).**
- Keep Dan's second tap and the silent 2 essence. After the confirm, the page closes and the critter walks off in the world toward where it was kept (reuse the `leave` phase that `sendHome` uses), and is not seen again until the water gives it back.
- The last critter cannot be let go: the button reads "It stays with you", the same words the secret critters already use (`base.js:1023`).
- The red-bordered "Let it go" stops being the first and loudest button on every page (B1): it sits at the foot of the page, in ink.

#### B5. The Lab basket shows the critter that is walking with you, and is labelled as a battle roster

**What I saw.**
- The basket in the Lab draws the follower's sprite (`app.js:992`, `critterbasket` returns `APP_FOLLOWER()`), so the critter at your heels is also asleep in the basket (`m-30-lab.png`). The critters that really sleep there are never seen.
- "Look in the basket" opens a panel titled "Party": "Pick up to 3 critters. Your lead starts each battle; the others step in when it faints, or when you switch." and "2/3 in party", with "Lead", "Remove" and "Add" (`m-31-basket.png`; `shell.html:405-408`, `app.js:488-499`). At trainer level 1 or 2 only two may walk, and it says "Pick up to 3" over "2/2 in party" with "Add" greyed out (`e-02-basket-lv1.png`).
- The pocket names the same acts differently: "Walking with you", "walks first", "First", "Go home" (`m-02-pocket.png`; `app.js:64-70`).
- Fern's one line about the basket, "It’ll sleep in the basket at the Lab.", fires the moment you hold two critters (`app.js:412`). But a second keep joins your walkers while a slot is free (`game.js:294`), and a new player always has a free slot then. So the one sentence that introduces the basket is false at the moment it is said.

**Why it matters.** Dan's decision: "the Lab basket is who sleeps there". The basket is the image of the sentence for critters: a place where someone keeps them for you while you walk. Drawing the wrong critter in it, titling it "Party" and reciting battle rules over it says roster, not home.

**Proposal (SMALL).**
- The basket draws one of the critters that is not walking (the most recently kept), curled; empty blanket when all walk.
- The panel is titled for what it is ("In the basket" or "Who walks with you"), with no rule sentence and no "2/3": the walkers on top as they appear in the pocket, the sleepers below. Its verbs are the pocket's: "Walk with you" / "Sleep here" and "First". One vocabulary for both critter menus.
- Fern's line fires the first time a keep actually goes to the basket (party full) or the first time you send one home.

#### B6. The trainer level is still on the HUD

**What I saw.** "Lv 10" sits under the portrait on every map (`m-10-gohome-0.png`, `m-20-home.png`, `c-02-opened.png`). The code hides it (`app.js:15`, `$('c-lv').hidden = true`, "full review 07, item 9: the trainer level leaves the HUD"), but `.chip{display:inline-flex}` (`shell.html:84`) overrides the `hidden` attribute, and `#c-lv` is missing from the `[hidden]` rules that fix this for the essence chip (`shell.html:306`). In play: `hidden` is true, the computed display is `flex`.

**Why it matters.** An agreed change looks built in the code and is not built on screen. The only number the HUD shows is the one both directors agreed to take off it.

**Proposal (SMALL, one line).** Add `#c-lv[hidden]{display:none}` beside `#c-esschip[hidden]`. Add a check to `hudcheck` that the chip is not displayed.

#### B7. A chest's own words are never read, and its contents are announced as loot

**What I saw.** Every chest carries a line that plays the tending motif: "A chest, crusted with salt. The hinges are oiled.", "A chest, rimed over. The lid gives easily.", "A chest, blackened on one side only." (`world.js:568`, `583`, `597`). The action button says "Open the chest" and opens it at once; the floating line is "You open the chest: 2 Potions and 8 essence!" (`app.js:1018`; `c-02-opened.png`), then "The chest is empty." The chest's own text is never shown.

**Why it matters.** The build plan chose the chest's contents so they read as "someone left this for whoever comes" (07-build-plan, decision 2). The words that carry that are written and never displayed; what is displayed is an inventory receipt with an exclamation mark.

**Proposal (SMALL).** The first open shows the chest's own line over it, then what is inside in plain words, with no amounts of essence and no "!": "A small chest under the overhang. Two Potions, wrapped." The essence goes in silently, as Mom's does. "The chest is empty." can stay.

### Weak

#### W1. Three visual languages in one menu system, and gold for buying

**What I saw.**
- Paper (the kept page, done well): the pocket, dialogs, the shop talk, the basket, Save (`m-02-pocket.png`, `m-11b-shop-choices.png`, `n11-save.png`).
- Glass: the critter page and the catch card (slate panel, gold name, sky card; B1, B2).
- App: the world map is a grey node diagram on a glossy sea, with a rounded navy "Travel here" pill, the weather word "Clear" in link blue, "Explored 3 of 30 places. Tap a place to see it and travel." and "Daytime. The weather changes at 00:00." (`m-21-home-wallmap.png`; `app.js:170`, `237`).
- Gold is used for: the critter's name, the "Evolve" gradient button (`base.js:1027`, `primaryBg`), "Keep (1 light)", the "Fire-keeper" banner, the "new" diamond in the book. Kept light is none of these.
- Essence is drawn three ways: "◆" at the shop counter, "◇" in the Records header and on the catch card, and no mark at all on "Evolve (−60)".

**Why it matters.** Dan approved one look for a reason: a menu is part of the place. The map is "the map on the wall" at Home; it should look like a map someone drew, not a transit app.

**Proposal (MEDIUM, one CSS and canvas pass).** The page and the catch card as in B1/B2. The map in ink on paper: the roads you have walked inked, the ones you have not left as faint pencil, no count line and no clock line, a square "Go there" button. One essence mark everywhere. Gold only where a light is kept (the kept fires' marks, the window, a lit post on the map).

#### W2. Growing is a gold buy button, and the critter's name changes when it grows

**What I saw.** "Evolve (−15)" on the page; tap it and the picture and the name change at once, with no moment (`e-03-page-before.png` "Kipsly", `e-05-evolve-1.png` "Kiporest"; `base.js:1092-1097`). The walker you knew by one name in the pocket, the basket and the duel slip is suddenly called something else. The species line ("Gloamkin") stays the same.

**Why it matters.** Moss Forest's meaning is "being tended while you grow" and Wren's word is "grow together". Growth is the one critter change that could carry that, and today it is a purchase in a list. A name that changes when it grows also breaks the one continuity the page promises: this is the critter you kept, there, then.

**Proposal (MEDIUM; the price and the sink are the gameplay director's).**
- A critter's name is kept through its stages (the stage's own name can become its species line).
- Growing happens where it sleeps: at the basket, by staying beside it while the essence is drawn in, the way a trimmed post draws essence after the lamp (full review item 14). With too little essence it stirs and settles back. No price on the button; the page simply shows it grown the next time you read it.
- If that is too large, at least: no gold button, the word "Grow" in ink, and the page plays the existing keep motes once over the picture.

#### W3. After the fourth fire, "the shelf at home" is told, not there

**What I saw.** At four fires Mira says "Nothing left on the shelf. There is some at your house." and Mom "I stopped dusting the shelf. You know where things are." (`app.js:378`, `381`). The Potions appear in the bag silently each morning (`shelfTick`, `app.js:556-559`). There is no shelf object at Home to see or take them from (Home's objects: `world.js:818`). Juniper, at four fires, offers nothing and says "The shelf is full again. It is, every morning." (`s4` run), which now contradicts what she does.

**Why it matters.** The fourth fire is the hinge of the theme (the help leaves, you keep yourself). The help leaving is played well with Mira; what replaces it is only said. "Becoming the one who keeps it" should be something you do at home.

**Proposal (SMALL to MEDIUM).** A shelf object by Home's door with the morning's jars drawn on it; "Take what you need" as its action, which takes them. The bag fills only when you take them. The four city keepers at four fires get one line that fits what they now do (the LIT_LINES voice: "I keep it full out of habit.").

#### W4. Mom's gift and the shop leave you unsure what you were given

**What I saw.**
- Mom's table: a small red parcel by the table, "Take it", and then nothing: 6 essence added, no line, no sound you can see, and essence is nowhere on screen (`s0-20-home.png`, `s0-21-after-gift.png`; `app.js:1218`).
- The shop talk names things and prices only: "Mossleaf Remedy · 4 ◆ (have 1)" (`m-11b-shop-choices.png`). What a Ward or a Whetstone does is never said; the item descriptions exist (`app.js:470-479`) but the talk does not use them.
- Before two fires Mira opens with "Potions. Take what you need." over a list of prices (`m-40b-mira-choices.png`); the line promises what the second fire makes true.

**Why it matters.** "Unasked and with no line" was my own proposal for Mom's table, and it stands. But being looked after has to be felt ("withdrawn support must be felt, not look like a bug"), and a gift that cannot be seen is neither felt when given nor missed when it stops.

**Proposal (SMALL).** The parcel, when taken, opens into a few warm motes that go into the trainer (the keep's motes, no words, no number). Each keeper says, the first time you hover an item, one sentence in her voice about it ("For when it stings." for the Remedy; the gameplay director should say whether players need more). Mira's first line before two fires: "Potions."

#### W5. The pocket is ragged, and it opens on a number

**What I saw.** The pocket starts with "Level" and a big "10" with an XP bar, then "The day’s light: 20 left" and "Not signed in. Saved on this device only." (`m-02-pocket.png`). The walker rows wrap their buttons unevenly: the lead has "Go home" beside its name and "Page" on a line of its own; the others have "First" beside the name and "Go home"/"Page" below, so each walker takes three rows (`m-02-pocket.png`, `e-01-night-pocket.png`).

**Why it matters.** The portrait is "you"; touching it should show who walks with you and the light you carry. A level heading the pocket and an account notice on every open are the two things the full review moved away from the tender places.

**Proposal (SMALL).** The pocket's head is the trainer's portrait and the lantern drawn with its flame and "20 left" small beside it; the level small under the portrait; the account line only on Save. One row per walker: picture, name, then the buttons in a fixed order on one line (Page, First, Go home), the same in every row.

#### W6. Words that tell, count or describe a game that is gone

**What I saw.**
- Settings (`base.js:968-978`): "Background tunes for each area and battle.", "Chimes for keeps, duels and level-ups.", "Buzz on Mythic finds, wins and level-ups (Android).", "Skip the reveal and the hit shakes." (the reveal is the roll card's), "The map HUD stays the same."
- The book: "Tap a critter to evolve or release it. Releasing gives essence." (B1).
- The basket: the battle rule sentence (B5).
- The map: "Explored 3 of 30 places. Tap a place to see it and travel." and the weather clock (W1).
- The starter's page says "Kept in Sproutvale, in the daytime." (`app.js:459` uses the keep memory); you did not keep that one, you met it at your door.
- Fern's request: "The page has 3 on it so far." (`app.js:572`, her `progress`); the board: "(Done.)", "(Ready.)" (`boardUse`).

**Proposal (SMALL).** Settings: "Music.", "Sounds of the world.", "Buzz on the big moments (Android).", "Fewer shakes and flashes.", "Menus and words 25% bigger."; the book, basket and map lines go; the starter's page reads "Met at your door." (a flag in `chooseStarter`); Fern says "The page is filling up." until it is full. `telltest` gets a rule that menu text never contains "tap", "battle", "level-up" or "X of Y".

### Missing

#### M1. A page that remembers only the first day

**What I saw.** A kept critter's page holds one memory: where and when it was kept (`game.js:9-16`, `keptLine`). Nothing it did with you after that is written anywhere, even for a starter that walked to all four fires.

**Why it matters.** "Its page remembers where and when you kept it" was built. The sentence is about time spent keeping; the book is Fern's notes about you ("The newest ones are about a trainer with your name."). A critter that stood beside you at Wren's beds is part of that story.

**Proposal (MEDIUM, optional, after B1).** One more line per page, written in Fern's voice the first time a critter is with you at a fire's trial or a deep place: "Was with you at Wren’s beds." At most three such lines. New optional save field with an empty default.

#### M2. No place where the fires you carry are seen without counting

Covered by B3's proposal (the four marks at Home). Listed here so it is not lost if B3 is built as "just remove the block".

### Redundant

#### R1. Dead menus still in the page

**What I saw.** The Bag panel (`shell.html:412`, `renderBag` `app.js:502`) is never opened since "no Bag page". The list-style shop panel (`openPanel('shop')`) is only a fallback. The catch pouch card (`app.js:1442-1460`, "Pouch full", "Next critter (n)") is reachable only from old saves that hold a pouch. `base.js` still builds the badge rows, the quests and the title list on every render (`base.js:841-909`, `game.js:448-455`).

**Proposal (SMALL).** Remove the panels and the render work; keep every save field (rule 3). Old pouch entries become kept-light glows at the Lab door on first load, or are kept silently (the gameplay director's call).

### Good, keep as is

- **The pocket's shape.** Walkers, Save, Settings, and nothing that belongs to the house (`app.js:59-71`, `menutest`).
- **"Go home".** The walker walks off toward Sproutvale (`app.js:77`). The right act; B4 copies it.
- **Met at the door.** The three by Home's door, "Nibbris looks up at you.", "Walk with Nibbris" / "Not yet" (`n05-starter-ask.png`).
- **Items offered where they are used.** "Your line / Something on the line first?" with "Tie on a Tide Lure", "Use a Rare Charm", "Just cast", asked again only when what you carry changes (`app.js:1603-1606`, `m-42-cast-offer.png`). "The day’s light is spent. You have 2 spare wicks." with "Use a wick" / "Not today" (`m-45-ticket-offer.png`). The Spare Wick is the best item name in the game.
- **The shop as a person.** A talk that stays open, "Here." after a purchase (`m-11c-shop-bought.png`), "Take a Potion" from two fires, only talk from four, and after the lamp "The lamp over the stall was on when I opened. I had not lit it."
- **Help that works without a menu.** Potions are used for you in a duel under 30% (`action.js:305-309`).
- **The verbs in one line each** on the page (`game.js:2-7`), and the memory line ("Kept in Frost Peaks, at night in the snow.").
- **"It stays with you"** on the critters the deep places gave you.
- **Home's objects as the menu:** the wall map, the journal on the table (now without counts: "Clues about the Sealed Arch."), Fern's book on the shelf, Mom's "Fern’s book is on the shelf. I dust it for you." then "I stopped dusting the shelf.", the Lab's pinned pages.
- **The paper dims at night** (`e-01-night-pocket.png`).

---

## 3. Questions for the gameplay director

1. **The water (B2).** Can a cast end in the same gather as a keep in the grass (the critter lands on the bank and gathers), with today's light cost and odds? If not, is a plain kept page with "Keep" and "Let it go back" enough for you?
2. **Growing (W2).** If growing moves to the basket as a stay that draws essence silently, does it still work as the main essence sink after the fourth fire (full review item 14)? Do players need to see the price before they stay?
3. **Letting go (B4).** Is the 2 essence still needed? Should letting go stay possible on the road, or only at the Lab, where the basket is?
4. **The book's filters (B1).** At what collection size does a player need sorting? I would cut the chips; one "by kind / by when" switch at the bottom is my limit.
5. **Items with no words (W4).** Does a player need to know what a Ward or a Whetstone does before buying one, or is a keeper's one sentence enough? Should the Ward and the Whetstone keep being used for you on the next duel without asking?
6. **Essence on the page.** Essence is shown only at the shop counter. Is that a problem when a player wants to grow a critter?
7. **The walker slots.** The basket's "Pick up to 3" is wrong at levels 1 and 2. Do you want the slot count shown at all, or only the greyed "Walk with you" when no slot is free?
8. **Old pouch saves (R1).** Should held pouch critters be kept silently or offered once?

---

## 4. What I would build first

1. **B6**, the level chip CSS line (one line, plus a `hudcheck` assertion).
2. **B5**, the basket: draw a sleeper, one vocabulary with the pocket, no rule sentence, Fern's line at the right moment.
3. **B3**, Settings on its own page; the fires block, the header chips and "Fire-keeper" leave.
4. **B1**, part one: no "Collection" away from home; "Fern’s book" as the title; the instruction line and the counts go.
5. **B7**, the chest's own words.
6. **B4**, letting go walks off; the last critter stays.
7. **B2**, the catch (the kept page first, the bank gather after the gameplay director's answer).
8. **W1/B1** part two, the paper page and the paper map, together, so each is drawn once.
9. **W3**, the shelf at home; **W2**, growing at the basket, after the gameplay director's numbers.

Each piece gets its one Meaning sentence in the handoff before it is built (CLAUDE.md). Old saves keep every field (`pouch`, `titles`, `earned`, `quests`, `bag`), and new fields default to empty.

---

## 5. What I could not judge

- **Touch.** Whether the pocket's buttons are easy to hit with a thumb, and whether two taps to let go feel like enough of a pause. I clicked with Playwright.
- **Feel and tempo.** The walk-off after "Go home" (and the one I propose for letting go), the motes over Mom's parcel, any growth moment. Anything animated must be logged over real time when built.
- **Sound.** I played with sound off; the `claim` chime on Mom's table and in the shop were read from the code, not heard.
- **A real day.** I teleported with seeded saves. How often a player opens the book, casts a line or lets a critter go in a real session is inferred from the code. My seeded critters' memory lines (a Bloom critter "kept in Frost Peaks") are artefacts of the seeds, not of the game.
- **Phone readability.** The 13 px pixel type on the pocket buttons and the species grid at arm's length on a real screen.
