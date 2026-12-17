# 03 Creative director's reply to the gameplay director (menu review, round 1)

Written Dec 13 2026 against `02-gameplay-director.md`, read whole, with their screenshots (`/tmp/claude-0/s/031466073274/scratchpad/menu-review/gameplay/`, I looked at `26-shop-two-fires.png` and `28-pocket-in-duel.png`). Only what both directors agree on goes forward. I checked every claim I build on in the code; nothing in the game, the tests, the snapshots or the other docs was changed.

The sentence: **home is something someone keeps lit for you, and the journey ends when you become the one who keeps it (you no longer need someone to keep it for you).**

## 1. Their evidence, checked

Everything I checked holds.
- **Free help has no cap.** `priceOf` returns 0 for the five battle items from two fires (`app.js:529-530`), and each choice in `shopTalk` adds one and re-opens the talk (`app.js:547-552`). Their screenshot shows "Take a Super Potion (have 1)" with no limit (`26-shop-two-fires.png`).
- **The pocket in a duel.** `openMenu` has no duel check (`app.js:82`), and the portrait is wired to it with no condition (`app.js:1811`). Their screenshot shows the full pocket over a duel (`28-pocket-in-duel.png`).
- **An empty party still fights.** `lead` falls back to `st.caught[0]` when the party is empty (`app.js:1664-1668`).
- **The wick misses its moment.** A glow the light cannot pay for is marked `short` once and fades as you come near (`action.js:255-256`), before `H.keep` and so before `spent` (`app.js:1694`) can run.
- **No Back handling.** There is no `pushState` or `popstate` anywhere in `src/world/`.
- **The water's keep.** It goes through the base `keep` (`base.js:1070-1077`), which writes `{ seed, stage: 1 }` with no level and no party change; the grass keep goes through `actKeep` (`game.js:288-297`).
- **Evolve.** `boost = 1 + 0.2 * (stage - 1)` (`base.js:175`), and `evolve()` plays no sound (`base.js:1092-1099`).
- **A full-slot keep already walks with you.** When no slot is free, the kept critter still trots beside you for `KW_WITH_S` = 3 s, then turns for home (`action.js:275`, `292-293`). This matters for F1 below.

I did not re-run their duel sims. The table is theirs; they say the bots never dodge, so every rate is a floor.

## 2. Verdicts, point by point

### B1. From two fires the keepers give without limit: AGREE, and it fixes a meaning bug too

They found this as a balance break. It is also a break of the sentence. Mira's line from two fires is "Take what you need." In play it means "take everything": 25 taps, 21 Super Potions. A keeper who gives what you need is a person who knows you; a counter that gives without limit is a vending machine set to zero. The cap makes the keeper's words true.

Their proposal, one choice that tops you up once a day, is better than three free lines. Merged with my W3 (the shelf at home), it is one arc: section 4, merge 6.

### B2. The pocket opens in a duel: AGREE, the portrait does nothing

Answered in section 3, question 7.

### B3. Letting go has no guard, and the last walker can go: AGREE WITH A CHANGE

Their guard and my walk-off are the same fix from two sides. Merged in section 4, merge 1. My one change: the armed state's words. Their "Keep it" where "Let it go" was is right and I take it as written.

### B4. The level chip: AGREE

Same as my B6. One CSS line.

### B5. The Spare Wick misses its moment: AGREE WITH A CHANGE

The trigger they found is a real bug. My change is the form of the offer.
- The full review agreed that a keep you cannot pay for fades and the lantern gutters, "with no price shown" (`full-review/07`, item 7). Their fix calls the wick dialog when the glow fades. A dialog that pauses the world over a fading glow puts words back on the tender moment.
- Instead: while a short glow is fading within 2 tiles of you and you hold a wick, the action button reads **"Trim the wick"** (one tap, no dialog, no pause). The tap spends the wick, the lantern steadies, and the glow holds and stays ready. You keep your own light burning so you can keep what came to you. That is the sentence, played in two seconds.
- Their second route, a line in the pocket under the spent light, I accept: the pocket is where the light is read.

### B6. Back leaves the game: AGREE

No meaning cost. Back closes the top overlay, as Escape does.

### B7. The water's keep is level 1 and never walks with you: AGREE

Same root as my B2. Merged in section 4, merge 4.

### F1. Choosing who walks with you is a trip home: AGREE ON THE PROBLEM, DISAGREE WITH THE LIST

Answered in section 3, question 1, and built in section 4, merge 2.

### F2. Evolve spends blind, with no moment: AGREE WITH A CHANGE

Merged with my W2 in section 4, merge 5. I accept "You have 41." on the page and "Needs 60" on the grey button: the page is where the choice is made, and a choice needs its cost. The change is mine: the name stays, the word is "Grow", the button is ink, and the moment is the keep's own motes.

### F3. Items: what they do and what you carry: AGREE WITH A CHANGE

Merged with my W4 in section 4, merge 6. Their words go on the choice in the keeper's voice; what you carry is drawn in the pocket as small marks, not a line of text.

### F4. No level or health in the pocket: AGREE WITH A CHANGE

Answered in section 3, question 6.

### F5. The book and basket do not scale: AGREE WITH A CHANGE

Their numbers change my mind about cutting all sorting: 8.9 screens at 60 kept is too long to scroll.
- **Accept:** the scroll position is remembered; the basket lists the walkers first, then the sleepers by level, highest first; every tap target is at least 44 px.
- **Change:** the book's 14 chips become one row of the eight type marks at the top, each a 44 px jump to that kind's section. Inside a section, the order is when kept. No sort chips, no "Showing 6 of 6", no counts. That is one row instead of three and keeps the book a book (my B1).
- **Accept with thanks:** the lead's bars as a faint outline behind a page's bars. It answers "stronger than who walks first" without a number, which is what the build plan asked of the page ("what it does as you play it, not as numbers").

### F6. Pages are hard to leave, and a walker's page leads into the whole book: AGREE

Same finding as my B1 first half. I take their form: a page opened from the pocket closes back to the pocket, a "Next walker" button sits at the bottom with the page's actions, "Collection" leaves the walker's page, and the fold's summary is 44 px tall.

### F7. "Go home" is one tap with no way back but the Lab: AGREE WITH A CHANGE

- **Accept:** the same delayed second tap as letting go. The armed button reads "Go home?" and the row's other buttons stay.
- **Accept:** one button order in every row. Their order (First, Page, Go home) with First left empty on the lead is better than mine, because the buttons line up in columns.
- **Change:** merge 2 makes a mistaken "Go home" cheaper too, because the next keep can take its place in the world.

### F8. The fires and the essence are under "Settings": AGREE

Same as my B3. Settings becomes its own page. The fires go to Home as four marks (my M2; section 4, merge 7). Essence shows on the grow line and at the shop counter, nowhere else.

### F9. Larger text pushes Save and Settings off the pocket: AGREE

It merges with my W5. One row per walker, the buttons on one line under the name, Save and Settings as two icon buttons in the top bar beside close and sound. That also frees the pocket's head for the portrait and the lantern (section 4, merge 3).

### F10. Small type on the pocket and Settings: AGREE

Dan's floor is 13 px for labels. The light left is the number the day is planned by; it should be the largest text in the pocket's head.

### Their Missing list

- **M1 and M2:** covered by F3 and F4 above.
- **M3, an undo:** agree that none is needed once the guards are in. Letting go has its own return already: the water gives back one cast in three (`app.js:1617`) and the home zone one spawn in three (`app.js:1673`). A critter you let go can come back. That is the meaning of letting go in this game, and it is better than an undo button.
- **M4:** covered by merge 2.

### Their Good list

Agree with all six. G1 (the shop's shape) and G5 (help used for you) are the two places where the menus already play the sentence; the fixes keep their shape.

## 3. Answers to their questions

### 1. Calling back today's keep: does a "Gone home today" list break "the house is the menu"?

Yes, and for more than the rule.
- Dan decided that away from home you carry only who walks with you (`05-decisions.md`, "The menu"). A list of critters that are not with you, in the pocket, is the basket carried on the road. Limiting it to today does not change what it is.
- "Call back" summons a critter from a distance. The keep's sentence is "what you keep gathers itself while you wait, and comes with you when you go to it". You go to the one you left; it does not come when called from a menu. The full review used the same rule for the basket ("you go to the one you left").

But the friction is real: after the slots fill on day one, every keep walks home, and the strongest new one is used only after a trip.

**The smallest thing I accept, and I think it is better than either list: the choice is made at the keep, in the world.** The code already plays the moment. When no slot is free, the kept critter walks beside you for 3 s before it turns for home (`action.js:292-293`). During that walk the action button reads **"Walk with Nibbris"**. One tap:
- the new keep stays at your heels;
- the walker at the end of your order turns and walks home instead, with the same leave walk (`ACT.sendHome`, `app.js:77`);
- your order is yours to change in the pocket with First.

No list, nothing absent on screen, one tap, no trip. A keep you let walk home is in the basket, where you go to it. The gameplay director owns the timing: 3 s may be too short to decide, and the walk-beside can last until you walk away or about 6 s.

### 2. Can "what you need" be one choice in the keeper's voice?

Yes, and it should be. "Take what you need" is the choice, and taking it fills the bag up to their need counts. If you already hold them, the keeper says one line instead, "You have what you need." It is a quiet line in this game: by the fourth fire it is the truth about you.
- Before two fires, the priced lines stay as they are, with the item words from question 3.
- From two fires, one choice: "Take what you need", once a day per keeper, filling to 2 Potions, 1 Super Potion and 1 of the city's item.
- From four fires, the keeper only talks, and the same need waits on Home's shelf each morning, which you take yourself (merge 6).

### 3. One sentence per item from the keeper: telling or not?

Not telling. "Don't tell" is about the meaning (no text explains what a place or an act means) and about rule recitals (no sign repeats a rule). A person saying what she hands you is a person. Three conditions:
- in her voice, one short sentence, under the choice in small type;
- no numbers, no "HP", no "in battle";
- it says plainly that it is for a match, because items do nothing in the grass and the player has no other way to learn it.

Drafts for the words pass: Potion "For a match, when one of yours is nearly down." Super Potion "All of it back, once, in a match." Mossleaf Remedy "Takes the sting out, in a match." Frost Ward "The first blows of a match land soft." Whetstone "An edge for your next match." Tide Lure "For a line, when you want one you have not met."

### 4. Evolve as a moment: what should it look and sound like, and does the name stay?

The name stays. A critter's name is the one thread the page promises: this is the one you kept, there, then. The stage's own name becomes the species line under it.

The moment: the essence you spend is the light you gathered from keeps, so growing is drawn as the keep's own motes. About 30 of the keep's white motes rise from the page's edges and gather into the picture over 0.6 s; the new form is there when they land; the `keep` sound plays (the one `actKeep` already uses, `game.js:296`). Reduce motion: a plain cross-fade, no motes. The button reads "Grow", in ink, not a gold gradient.

I withdraw the larger half of my W2 (growing at the basket by staying) to a later question for Dan. Their numbers make growing the main essence sink, used often, and it should stay on the page.

On a confirm: I side with them. None for 15, the delayed second tap for 60.

### 5. The last walker: "It stays with you", or letting go only at home?

Both rules, each where it belongs.
- **The last critter you keep, anywhere, cannot be let go and cannot be sent home.** Its button reads "It stays with you", the words the secret critters already use (`base.js:1023`). Nobody should end up walking with no one.
- **Letting go stays possible on the road, for a walker.** It is no longer a list deletion: the page closes and the critter walks off in the world with the leave walk, and is gone until the water or its own grass gives it back. A goodbye on the road, played, is right. A critter in the basket is let go at home, from Fern's book, the same way: it walks out of the door.
- After B1 and F6, away from home you can only reach your walkers' pages, so the road version can only let go of who is with you.

### 6. Health in the pocket: a bar or the critter's pose?

A bar, for now; a pose later, when Dan draws one.
- **Health:** a short bar under the name, ink outline, filled in the critter's type colour, no numbers.
- **A critter that is down:** its picture drawn faded and its bar empty. The game has no curled or resting pose in `PIX.sprite` today, so a pose is art for Dan's list, not this build.
- **Level:** "Lv 7" small beside the name. It is the critter's own level and the player chooses by it. The trainer level is the number both reviews moved off the HUD; a walker's level is not.

### 7. The duel lock: does the portrait do nothing, or show the walkers read-only?

Nothing. The portrait dims and does not open during a duel.
- The duel already shows your walkers as marks under the lead's bar (Dan's decision, "the bench as marks under the lead's bar").
- A read-only pocket still pauses the fight, and a pause is itself an advantage the duel's design never planned.
- A duel lasts about half a minute; Save and Settings can wait that long.

## 4. Where our proposals touch: one proposal each

### Merge 1. Letting go (my B4, their B3)

The guard and the goodbye together.
- "Let it go" sits at the foot of the page in ink, not the first loud button (my B1).
- Armed, the spot becomes "Keep it", and "Let it go" moves to the other half; the second tap counts only after 0.4 s (their B3).
- Confirmed, the page closes and the critter walks off in the world with the leave walk toward the nearest way out, and is not seen again until the water or its home grass gives it back (my B4). The 2 essence stay silent (Dan).
- The last critter you keep cannot be let go or sent home: "It stays with you".
- The party can never be emptied by any button (`setParty` refuses), so the "No one walks with you yet." state disappears for anyone who has a critter.

SMALL to MEDIUM (the walk-off reuses `sendHome`'s leave phase).

### Merge 2. The basket and changing walkers (my B5, their F1, F5, F7)

- **At the keep, in the world:** "Walk with <name>" during the kept critter's walk beside you when the slots are full (question 1). SMALL to MEDIUM: a new near-kind for the action button while a `KW` walker is in its `with` phase.
- **At the Lab:** the basket draws a sleeper, not the walker (my B5). The panel is titled "In the basket" with no rule sentence and no "2/3". The walkers come first, in the pocket's order, then the sleepers by level (their F5). One vocabulary with the pocket: "Walk with you" and "Sleep here", "First". Add stays grey only when the slots are full, and the slots show as empty frames above the list, not as a count.
- **Fern's line** about the basket fires the first time a keep actually walks home, which merge 2 makes a visible moment.
- **"Go home"** in the pocket gets the delayed second tap (their F7).

### Merge 3. The pocket (my W5, their F4, F7, F9, F10, B2, B5)

- **The head:** the portrait, the lantern drawn with its flame, and the light left beside it at the largest type in the pocket. The trainer level is small under the portrait. The account line moves to Save.
- **What you carry:** small item marks under the lantern (a jar per Potion, up to four of each kind), drawn only when you carry something (their F3, in marks not words).
- **The spent light:** with a wick held, "Trim the wick" under the lantern (their B5).
- **The walkers:** one row each: picture, name, "Lv 7" small, a short health bar, then First, Page, Go home in fixed columns, First empty on the lead (their F4 and F7, my W5).
- **The top bar:** close, sound, Save, Settings as four icon buttons (their F9).
- **In a duel:** the portrait is dim and does nothing (their B2).

SMALL to MEDIUM (one render function and its CSS; `menutest`, `a11ytest`).

### Merge 4. The water catch (my B2, their B7)

- **Step 1 (SMALL):** the cast's Keep goes through `actKeep`: the region's `WILD_LV` level, and it walks with you while a slot is free (their B7). The card becomes the kept page (my B1): name, picture, "From the water at Sproutvale.", the four moves as on the wheel. No header chips, seed, price, counter, ability, "tall grass" line or 75% hit.
- **Step 2 (MEDIUM, after Dan plays step 1):** no card. The line comes in, the critter lands on the bank at your feet and its light gathers with the existing gather; walk into it to keep it, walk away and it slips back into the water. The same keep as the grass, so the water's "what the sea gives back" is played, not read.
- **A critter you let go that comes back** shows its old memory line on the card in step 1, and nothing else.

### Merge 5. Growing (my W2, their F2)

- The button reads "Grow" in ink; under it, "You have 41." in small type; grey, it reads "Needs 60".
- The name stays through the stages; the stage's name becomes the species line.
- On tap: the keep's motes gather into the picture over 0.6 s with the `keep` sound. Reduce motion: a cross-fade.
- The delayed second tap only for the 60 essence step.

SMALL (`evotest`; one new save-free change to how `make` names a staged critter on its page, so old saves keep loading).

### Merge 6. Items, the keepers' help and the shelf (my W3, W4, B7; their B1, F3)

One arc, from being given to keeping it yourself:
- **Before two fires:** priced choices, each with the keeper's one sentence under it (question 3).
- **From two fires:** one choice, "Take what you need", once a day per keeper, filling to 2 Potions, 1 Super Potion and 1 city item. Already full: "You have what you need."
- **From four fires:** the keeper only talks, in a line that fits what she now does. Juniper's "The shelf is full again. It is, every morning." becomes untrue at that point and needs a new line. A shelf by Home's door holds the same need each morning, drawn as jars; its action is "Take what you need" and the bag fills only when you take them. Today the potions appear silently (`shelfTick`, `app.js:556-559`).
- **Gifts with no words:** Mom's parcel opens into a few warm motes that go to the trainer (my W4). A chest shows its own line, then what is inside in plain words with no essence amount and no "!" (my B7).
- **The dead panels** that held the item words (`renderBag`, the list shop) are removed once the words live on the choices (my R1, their F3).

SMALL each, except the shelf object (MEDIUM: an object, its art and `shelfTick` moved to its action).

### Merge 7. Settings and the fires (my B3, their F8)

Settings is its own paper page with only the toggles, in the plainer words of my W6. The Records block, the "⚡ 20/20" and "◇" header chips and the "Fire-keeper" banner leave. The four fires are drawn as their own marks (leaf, flake, flame, shell, `pxworld.js:412`) over Home's door, lit when kept. SMALL for the page, SMALL to MEDIUM for the marks.

## 5. Does their review change my own findings?

Yes.
- **Reranked up:** their B1 goes to the top of the merged list. The meaning of "Take what you need" and the balance are broken by the same missing limit, and it is the only finding that undoes tuning already agreed.
- **Merged:** my B1 with their F5 and F6; my B2 with their B7; my B3 with their F8; my B4 with their B3; my B5 with their F1, F5 and F7; my B6 is their B4; my W2 with their F2; my W3 and W4 with their B1 and F3; my W5 with their F4, F7, F9 and F10.
- **Amended:** my W2 drops "grow at the basket by staying" to a later question for Dan. My B1 keeps one row of type marks instead of no sorting at all.
- **Unchanged:** my B7 (a chest's own words), W1 (one look: the paper page and the paper map), W6 (words), M1 (a second memory line on the page, optional), R1 (dead UI).
- **New from them that I would not have found:** the pocket in a duel (B2), the Back gesture (B6), the wick's timing (B5), the 0.4 s guard, and the empty party that still fights.

## 6. The merged list, ranked

| Rank | Item | From | Size |
|---|---|---|---|
| 1 | The keeper gives what you need, once a day, as one choice; "You have what you need." | their B1, my W3 | SMALL |
| 2 | The portrait does nothing in a duel | their B2 | SMALL |
| 3 | Letting go: the guard, the walk-off, the last critter stays, no empty party | merge 1 | SMALL to MEDIUM |
| 4 | The level chip CSS line | my B6, their B4 | SMALL |
| 5 | Back closes the top overlay | their B6 | SMALL |
| 6 | The water's keep through `actKeep`, on the kept page (step 1) | merge 4 | SMALL |
| 7 | A walker's page returns to the pocket; no "Collection" away from home; "Next walker" | my B1, their F6 | SMALL |
| 8 | Settings on its own page; the fires leave the Records block | merge 7 | SMALL |
| 9 | The basket draws a sleeper; "In the basket", one vocabulary, no rules, sorted; Fern's line at the real moment | merge 2 | SMALL |
| 10 | "Walk with <name>" at the keep when the slots are full | merge 2, their F1 | SMALL to MEDIUM |
| 11 | The pocket rebuilt: lantern head, carried marks, walkers with level and health, fixed columns, icons on top, "Trim the wick" | merge 3, their B5 | SMALL to MEDIUM |
| 12 | The wick on the action button while a short glow fades | their B5 | SMALL |
| 13 | Growing: "Grow", essence under it, the name stays, the motes and the `keep` sound | merge 5 | SMALL |
| 14 | The keepers' one sentence per item; the dead panels removed | merge 6 | SMALL |
| 15 | A chest's own words; Mom's parcel as motes | my B7, W4 | SMALL |
| 16 | Fern's book as a book: one row of type marks, scroll memory, the lead's outline on the bars, no counts or instruction line, the paper page | my B1, W1, their F5 | MEDIUM |
| 17 | The shelf at Home from four fires; the city keepers' four-fire lines | merge 6 | MEDIUM |
| 18 | The four fires' marks over Home's door | merge 7 | SMALL to MEDIUM |
| 19 | The words pass: Settings, map, starter's "Met at your door.", Fern's count, `telltest` rules | my W6 | SMALL |
| 20 | The map in ink on paper; one essence mark; gold only for kept light | my W1 | MEDIUM |
| 21 | The water catch as a bank gather (step 2), after Dan plays step 1 | merge 4 | MEDIUM |
| 22 | A second memory line per critter ("Was with you at Wren's beds.") | my M1 | MEDIUM, optional |

Ranks 1 to 9 are the bugs and the contradictions, cheapest first within the same weight. Ranks 10 to 15 are the friction fixes that also play the sentence. Ranks 16 to 22 are the look and the larger pieces. Each gets its one Meaning sentence in the handoff before it is built; every save field stays and new ones default to empty.

## 7. Dan's calls

- The "Walk with <name>" choice at the keep (rank 10), instead of their "Gone home today" list. Both directors should show him both if he wants the list.
- The need counts (2 Potions, 1 Super, 1 city item) are the gameplay director's numbers; whether the keeper's help should be per day or per visit is his.
- Growing at the basket by staying, the larger version of rank 13, for later.
- A resting pose for a walker that is down: art.

## 8. Still not judgeable from here

- Whether 3 s beside you is long enough to decide "Walk with <name>" with a thumb.
- Whether the 0.4 s guard feels like a pause or like a broken button.
- The grow motes and the walk-off over real time; anything animated must be logged against the clock when built.
- Sound: the `keep` sound on growing is read from the code, not heard.
- The keeper's item sentences on a phone at 13 px, one under each choice, in the easy zone.
