# 07 UI rework: the build plan (Dec 2026)

Built from Dan's answers (`05-decisions.md`), the income and items decision (`06-income-and-items.md`), and the creative director's sign-off on it. **Approved by Dan on 2026-12-11, with the three recommendations: Mom's table, two Potions and 8 essence in the Highland Pass chest, and no Bag page.**

## How it is delivered

- **Where the work happens.** All work goes on a branch, `ui-rework`, in `DanRavouna/Welcome`. `main` and the shelf stay as they are until Dan says the preview is right (his rollout decision; it overrides the usual "push to main" for this work only).
- **The preview.** One private claude.ai page plays the branch's build. It uses one URL, updated at the end of every phase, so Dan can play each phase on his phone as it lands.
- **Shipping.** When Dan approves, the branch is merged to `main`, the full suite runs, and the merge is pushed. The shelf updates through the usual Pages deploy.
- **Saves.** Every save key and field keeps loading: `quests`, `earned`, `titles`, `title`, the badge data, `bag`, `charm`, `lure`, `hints` and `critter-roll:menu` stay, unread where their system is gone. New fields have defaults. Existing saves load with no message.
- **Tests at every phase:**
  - `@smoke` and the groups the phase touches;
  - the full suite before each preview update;
  - snapshots re-accepted one by one, only after the diff is read;
  - a real-time log, frame value against the clock, for anything that moves.
- **Retired tests.** A test of a removed system (`questtest`, the badge and Trainer-page parts of `menutest` and `titletest`) is retired as "pre-rework", the way earlier reviews retired theirs, not deleted silently.

## The meaning, one sentence per piece (goes in the handoff's Meaning section)

- **The house is the menu.** What you have kept lives where you are kept: you go home to read it.
- **The keep walks with you.** A kept critter is not a card you dismiss; it comes along a little, then goes home ahead of you.
- **The lantern in your hand.** The day's light is something you carry, not a number you watch.
- **The shop is a person.** You are served by someone, and later given to, then only talked with.
- **Slips and object lines.** The world speaks where things are; the screen only holds what has no place.
- **Mom's table (if Dan takes the creative director's alternative).** You are looked after without being asked, until you no longer need it.

## Phases

Each phase ends with a preview update for Dan.

### Phase 1: Take out, and re-plumb the income (S)

What Dan sees:
- **Gone:** the Quests, Badges and Trainer pages, the red dot, the "?", the level banner and titles.
- **The Quest board** becomes the city favours' notes.

The economy, as decided in 06:
- favours pay 6 essence and 40 XP;
- the first 18 knock-outs a day pay essence;
- Fern pays the species milestones in person, with a line that names the page, never the reward;
- Forge Keeper and The Ninth Seat pay nothing;
- the Rare Charm leaves Mira's shop, and held charms still work on the line with honest words;
- the Glacier Coast chest gives a Tide Lure;
- the Tide Lure's words name the water.

Two choices for Dan, below:
- Mom's favour or Mom's table;
- the Highland Pass chest.

Code: `data.js` (`CQ_REWARD`, `ACT_ESS_CAP`, `TITLES` unused), `base.js` (`XP.quest`, quest claims off), `game.js` (title pay off), `app.js` (Fern's request, menu entries, shop filter), `world.js` (chests, board label).

Tests:
- `citytest`, `itemtest`, `fishtest`, `titletest` (rewritten for Fern);
- `balancetest`, `statstest`;
- `roundtriptest` and `compattest`: an old save that already earned Explorer is not paid twice;
- `econ.py` and `milesim.py ACT=1` re-run against 06's rows.

### Phase 2: The look, "the kept page" (M)

This comes before the new pieces so that each is drawn once.
- One CSS pass on `shell.html` and `screen.html`: ink on paper or wood, square corners, no glass or blur.
- Pixel type for labels at 13 px or more, the rounded type for sentences, pixel marks for icons, gold only for kept light, and the frame dims at night.
- Placeholder shapes, built so Dan's art can replace frames, marks and the portrait file by file.
- Larger text and High contrast are extended to the HUD.

Tests: `a11ytest`, the contrast checks in `hubtest` and `menutest`, and every screenshot-reading test.

### Phase 3: The keep comes with you and goes home (S–M)

- **In the world:** the ready glow takes the critter's shape, its name rises in its type colour, it trots beside you about 3 s, then walks off toward home. No window, no pause.
- **Its page** waits with a "new" mark. A first-ever species gets a soft ring of its type colour until its page is looked at.
- **Unchanged:** Dan's tuned gather, ready and fade timings, the keep cost, Reduce motion (name only), and the screen-reader announcement.
- **Save:** a new `unseen` list (default empty).

Tests: `acttest4` gains a real-time check that no frame is paused in the 3 s after a keep and that the walker leaves. The tests that expect the keep screen (`wtest`, `wplay`, `p18r`, `ptest`) change their expectation.

### Phase 4: HUD and controls (M)

- **The HUD:** the place sign top left; the portrait top right with the level chip under it; essence leaves the HUD.
- **Buttons only when useful:** the attack button only where something can be fought, the action button only when something is near.
- **The floating joystick:** it appears where the left thumb lands on the left half, fades on release, and nothing is drawn at rest.
- **The wheel:** fixed marks for quick, heavy and guard on slots 1 to 3, the type's verb on slot 4.
- **Duels:** the action button swaps in the next critter; the rival's critters are marks in a slip at the top with "Leave"; the bench is marks under the lead's bar; the Watch's dawn is a strip of sky.

Tests:
- `hudcheck`, `a11ytest`, `verbtest`, `duelflowtest`, `leadtest`, `nighttest`, `towertest`;
- everything that reads `#c-ess` or `#c-lv` (the hidden elements stay in the page for them);
- a real-time log of the joystick appearing and fading.

### Phase 5: The lantern in the world (L)

- The trainer carries a lantern; its flame is the day's light, shrinking with each keep. The HUD lamp chip goes. Touching the portrait shows the count of keeps left.
- The lantern needs art for every facing and walk frame. Placeholders are pixel shapes in the current sprite style, to be replaced by Dan's art.
- The lamp's screen-reader text stays ("The day's lamp: 14 left").

Tests: a real-time log of the flame against keeps and the clock, plus screenshot checks by day, night and the Watch.

### Phase 6: Toasts become slips and object lines (M)

- **Cut:** repeats, rule hints and instructions.
- **Slips:** the remaining news is a small paper slip under the place sign, held while a page is open.
- **Object lines:** these float over their object in pixel lettering ("The fire takes it.").
- **Kept:** the live region for screen readers, and a `WORLD.lastSay()` hook for the tests that read `#toast` today.

Tests: `telltest`, plus the snapshots that print toasts (read one by one).

### Phase 7: The house is the menu, and the critter pages (L)

**At Home**, three new objects the action button reaches:
- the shelf is Fern's book: one paper page per critter, the species, where and when it was kept;
- the wall map;
- the journal on the table (today's clues page).

The records desk becomes the shelf.

**At the Lab**, the basket holds who sleeps there: you pick the party there from the kept critters. The Dex terminal leads to the same book.

**Away from home**, touching the portrait offers:
- the three walkers: swap their order, read their pages;
- save;
- settings (the world switches unchanged).

The five-tap developer route moves to the save page's ID.

**The map** opens only from the wall map and from road signposts. The "To Sproutvale" exit tags become signposts the action button reaches. Travel still goes only to places reached on foot.

**A critter's page:**
- the four moves as on the wheel, type verb first;
- no turn-based numbers;
- one name;
- where and when it was kept. A new optional memory on kept critters defaults to none, so older critters show no line.

**Letting go** keeps its second tap and pays 2 essence silently.

**The starter:** Fern sets three critters by Home's door; you walk to one, confirm, and it follows. No choice screen.

Tests:
- `menutest` (rewritten), `dextest`, `evotest`, `letgotest`, `ptest`, `p18r`;
- `guidetest`, `hometest`, `openingtest` (the new starter), `devtest`, `maptest`, `a11ytest`.

### Phase 8: The shop as a conversation (S)

- The keeper speaks; items are choices that stay after each purchase until "Nothing today". Each keeper has their own name. Essence shows here.
- At two fires the keeper gives instead of selling; at four, only talks.
- `buy` and `useItem` hooks kept.

Tests: `itemtest`, `citytest`, `itemsim`.

### Phase 9: Hand-over

- **The handoff:** the core gets 3 to 5 lines per new system and the Meaning sentences; the archive gets the long notes.
- **Checks:** the full suite, then `supatest` and `shelfcloudtest` by hand (the save page moved).
- **The final preview** for Dan's verdict, then the merge to `main` on his word.

## Decisions Dan still has to make

1. **Mom on day one.**
   - **Gameplay director:** a paid favour from Mom on Home's board.
   - **Creative director objects:** a paid task from Mom makes being looked after into a chore, and its ask lists Frost critters a day-one player cannot reach.
   - **The creative director's alternative:** Mom leaves something on Home's table each morning (about 6 essence or a Potion), unasked and with no line. It stops after the fourth fire, and the table is simply empty.
   - **My recommendation:** the table. Its essence matches the favour up to the fourth fire; `econ.py` is re-run in phase 1 to confirm.
2. **The Highland Pass chest.**
   - **Gameplay director:** 18 essence in place of the charm.
   - **Creative director:** that reads as loot on a road whose props all say "someone left this for whoever comes"; give two Potions plus its current 8 essence instead.
   - **My recommendation:** two Potions and 8 essence.
3. **The Bag, which your answers did not place.**
   - The portrait away from home offers walkers, save and settings, but no Bag.
   - Battle items are used for you in duels. Three items are used by hand: the Tide Lure, held Rare Charms and held Roll Tickets.
   - **My recommendation:** no Bag page. The lure and charm are offered at the water when you cast ("Set the lure?"), a held ticket is offered when the day's light runs out, and the counts show at the shop.

## What this plan cannot promise

- **Feel:** whether the floating joystick, the walking keep, the lantern and the shop's rhythm feel right on a phone cannot be judged from here. The preview exists for that.
- **Art:** the lantern (phase 5) and the paper frames are placeholders until Dan's art.
- **Size:** phases 5 and 7 are the largest and touch the most tests. I cannot say how many sessions they take.
