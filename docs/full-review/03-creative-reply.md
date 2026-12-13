# 03 Creative director's reply to the gameplay director (round 1)

Written Dec 13 2026 against `02-gameplay-director.md`, read whole. Dan's rule for this exchange: only what both directors agree on goes forward. I checked every claim I could in the code; nothing in the game, the tests or the other docs was changed.

## 1. Their evidence, checked

Everything I checked holds.
- **Keep level.** A keep is written as `{ seed, stage: 1 }` plus the memo (`game.js:292`). The wild critter you fought was rolled at `lead.lv ± 1` and `lead.stage` (`app.js:1592-1594`).
- **Party writes.** `party` is written only by the starter (`app.js:441`) and `setParty` (`app.js:481`).
- **The two walls.** The furnace refuses until Hale is in `cleared` (`app.js:1131-1132`), and the seat waits on the Keeper (`app.js:974`). Hale is Lv 18 and Orlen Lv 17, both size 5 at stage 3 (`app.js:710`, `742`). Glacia is Lv 1, size 4, pick 0.75.
- **Rare grass.** It needs no wild critter near (`action.js:468-472`).
- **The door critter.** It is a normal spawn (`action.js:142`).
- **The attack slot.** It is written only by `setSel` (`action.js:582`).
- **The level.** It gates only `lvGates` saves (`game.js:197`) and pays +2 essence per level (`base.js:86-89`).
- **Help after four fires.** `MOM_GIFT` is 6 (`app.js:1142`).

I did not re-run their duel sims. The tables are theirs, and they say themselves that the bots never dodge.

One claim needs a correction. **C8** proposes trimming a road's lamps "so they stay lit through the night of darkness" as a post-game essence sink. But the night of darkness happens before the lamp: it is `keptDark()`, four fires held and `lampLit` not yet set (`app.js:847`). After the lamp there is no such night. What the posts do after the lamp is burn only on days you light the window (`app.js:827`, `893`). The proposal has to be restated against that rule; see C8 below.

## 2. Verdicts, point by point

### B1. What you keep never makes you stronger: ACCEPT, with one change for meaning

This is a bug of meaning I missed. The keep's own sentence in the handoff is "what you keep gathers itself while you wait, and comes with you when you go to it". In play it comes with you only as far as a basket, at level 1. So the critter you go to is not the one you get.

1. **A keep remembers the level it was met at:** accept as written.
2. **A keep walks with you while there is room:** accept. The UI rework's sentence ("it comes along a little, then goes home ahead of you") becomes "it walks with you while there is room; when there is none, it goes home ahead of you". I will add that sentence to the handoff when this is built.
   - My one change: the pocket's new button reads **"Go home"**, not "Home".
   - The critter it sends walks off the screen toward Sproutvale, the same walk-away the full-party keep already plays. It does not vanish from a list. A kept critter is not a card you dismiss; that was agreed in the UI review.
3. **Re-run the duel tables:** accept.

### B2. The difficulty curve runs backwards, and the end is a wall: AMEND

I accept the problem whole. The fix for the route trainers and the bands is theirs, and I accept the band method and the targets as written (points 1, 2, 3 and 5).

I amend point 4 (Orlen and Hale tuned to about 55%). Lowering them fixes the numbers, but the meaning stays broken. The seat ("who is counted") and the fire ("the work") are two of the three things that must be kept, and they open only to whoever beats their keeper. That is gatekeeping, and the handoff names it as exactly what the keepers must not do: "their 'prove you can carry it' is letting go, not gatekeeping." The game already has the right shape for it: the Watch ends a night at dawn if you are still standing (`night {len, t}` in `action.js`).

**Amended point 4.** Orlen's and Hale's duels are watches, not wins.
- The duel has a length (the Watch's formula, about 30 s). If your party is still standing when it ends, the keeper steps aside ("You held it."), and the seat or the furnace opens. Knocking all their critters out also counts.
- They are tuned so that a 4-fire party lasts about 55 to 70% of the time on `mash`, not wins 55%.
- Maren already steps aside without a fight. The three keepers of the three kept things then each let go: one by sitting down, two once you have shown you can stand there.

Cost is SMALL, because the code path exists (`night`, `dawn()`, `actDuelEnd`).

### B3. A stuck chaser keeps the rare grass silent: ACCEPT

Accept as written. Their "walks back to its home cell" is the right image: a critter that loses interest goes home rather than freezing. It is also the first step of my B1 (section 3, conflict 1).

### B4. Choosing who walks with you is a trip home: ACCEPT

Accept. The basket staying the only place to bring someone back is right: you go to the one you left. It uses B1's "Go home" button, walking, as amended above.

### C1. The road needs no critters: ACCEPT, with two changes for meaning

This is Wren's "grow together" played. I like it more than anything else in their review.

1. **The lead helps a little whatever its type; the region's kind helps more.** As written, only the region's type helps at Glacia, Blaze and Coral, so a player who brings the partner who came from home gets nothing. "Grow together" is first about the one beside you.
   - Proposal: any lead standing within reach adds a small bonus at every trial (Wren x1.25, Blaze +10% burn, Glacia and Coral nothing).
   - The region's kind adds their numbers on top.
2. **Coral's pre-glow only on the first round, and only once ever.** Their "first round only" is right. I would add "the first time you play the hall": after that the lamps call with no help, because what is answered is the light, not the critter. It is a hint that leaves, like every other help in the game.

No words, as they say. The city favours already ask for the region's types, which is the hint.

### C2. The verbs sit behind a wheel and never come back to the quick slash: ACCEPT

Accept all three points. The verbs are where the fights carry their place's meaning (stillness, feeding, return). A control that teaches you not to use them is a bug of meaning as well as of play.
- The ring pulse in the type's colour is a hint, not a text.
- Point 1 still needs Dan's yes, as they say.

### C3. Wild critters copy your lead: AMEND (the table, given a meaning)

I accept the problem and the mechanism (a floor and a ceiling per region, `clamp` in `H.foe`). I amend what the table expresses, so that it is not only "harder further away".
- The table becomes each place's **temperament**: its level band (their numbers) and its share of restless critters, the ones that charge.
- Moss Forest and Sproutvale ("being kept, being tended") are gentle and almost never restless. Ember and Ashwood ("the fire that has to be fed") are the most restless. The climbs are cold and still but high in level.
- Danger then has a geography, as they want, and it says what each place means. This is the combined solution to conflict 1 in section 3.

### C4. The trainer level is the HUD's only number: ACCEPT

Accept. It is my B5's level point, from their side. Take `#c-lv` off the HUD and keep `xp` in the save. The pocket may keep the level in the card under the portrait; I asked for it to leave the top of the pocket, and I can live with it there as long as it is not the first word.

Their optional "walker slots by level: 2, then 3 from level 3": I accept it as Dan's call. It gives the number one honest job early ("more walk with you as you grow") and then ends it.

### C5. The first fight at the door is an even fight with anything: ACCEPT

Accept: Lv 1, Common, melee, 1 light. As they note, with my B1 the door critter walks up to you while Fern speaks, so the first keep is a stay. Their version is the floor if mine is not built.

### C6. The keeper, both critters and both bars stack on one spot: ACCEPT, merged with my B2

Accept both points. My B2 already moves each keeper off the dais to her work (Wren at the far bed, Glacia at the pool's edge). Their spawn rule (critters enter 3 tiles in front of the keeper, the keeper steps back one tile) then works from wherever she stands. The lead's bar in the duel box is a plain readability fix; no meaning is at stake.

### C7. The day's light cannot be read while you play: ACCEPT, merged with my B3

Accept: the lantern's light pool sized by the light left, and the glow that dims as you approach when you cannot pay. It is the same element as my B3, the hand lantern's halo drawn after the night tint.

The merged spec:
- One light pool from the lantern, drawn in the post-tint `glows` pass, its radius set by the light left (about 1.5 tiles at 20, nothing at 0).
- By day it is a faint warm disc; at night it is the circle you walk in.
- A glow you cannot pay for dims as you approach (their wording), and the lantern gutters once (mine). The floating "Needs 2 rolls" goes (my B5).
- The "20/20" pill goes from the critter page and Fern's book. That is my B5 too: the same screen, which I saw headed "Critter Roll" with the lightning bolt.

### C8. After the fourth fire the daily loop thins out: AMEND

I accept the problem. I amend the solution for two reasons.
1. **The factual one.** As shown in section 1, there is no night of darkness after the lamp to trim the posts through.
2. **The meaning one.** Paying essence for a light puts a price on the very act the game is about. The UI agreement was that "gold is only for kept light", and that the light is kept by staying, never bought.

**Amended C8.**
- **With B1 built, essence has its sink back.** Every kept critter that walks with you at its met level is worth evolving (15, then 60). So the post-game sink is the party you chose, not a new system. Re-run the `ui-review/06` economy for days 30 to 60 with B1 to confirm it.
- **What the post-game day does is my C1: the successor.**
  - After the lamp, on a day you lit the window, a small new trainer stands by Fern at dawn and walks out of the west gate under the lamp you lit.
  - From then on, a post you stay beside on a road keeps burning even on days your window is dark. The stay is the price, nothing else, and it is saved per post, for the one coming behind you.
  - That is their idea (keep the light for others) without a coin.
- **Their smaller alternative, Fern's milestones past 48** (shinies, the four secrets, paid in person): accept as well.

## 3. Where our findings pull against each other, and one solution for each

### Conflict 1: wild critters come to the one who stays (my B1) against keeps that grow you and fights that train the party (their B1, B2, C3, C5)

My B1 makes the main keep a stay. Their B1 and B2 need the party to grow, and today that growth comes from knock-outs (critter XP per kill, `actKill`). If nothing charges, fewer fights mean slower growth, and their duel bands slip.

**Combined solution: temperament by place, and the same growth for a stay as for a blow.**
1. **Two kinds of wild critter: shy and restless.** Each region's share of restless critters comes from the C3 table (Moss Forest about 0%, Frost about 20%, Tide about 30%, Ember and Ashwood about 50%, the climbs about 30%). Night Dusk visitors are always restless. A critter you strike first becomes restless.
2. **Shy critters do not chase.**
   - They drift away when you walk at them.
   - They come toward you while you stand still within 4 tiles (`!WORLD.moving()`, the trials' rule).
   - One that reaches you settles, and the existing gather plays with no blow.
3. **Restless critters chase as today.** At 0 HP they fall into the same gather.
4. **Either way the keep remembers its level** (their B1), and the lead earns the same critter XP for a settled keep as for a knock-out (the lead stood with you). Growth does not depend on which way you keep.
5. Knock-outs of restless critters still pay essence and XP, so the action game and its daily caps stay whole.
6. Their B3 (a chaser that cannot close distance walks home) applies to restless critters, and the rare-grass test ignores shy ones.
7. Their C5 door critter is shy, Lv 1, Common, 1 light. It walks up while Fern speaks.

This keeps the fights where they mean something (the work, the night, the trainers, the Arena) and makes the stay the daily verb. The gameplay director owns the shares, the drift speed and the XP numbers. Verify with `openingtest` (first keep with no attack), `raregrasstest`, `acttest4` over real time, and `actsim2` for the growth rate against B2's bands.

### Conflict 2: the keeper's duel as practice (my B2) against the keeper as the band's hardest fight (their B2)

I wanted the duel to stop reading as conquest. They want the keeper to be the band's last and hardest fight, so that growth shows.

**Combined solution.**
- The seal stays at the trial, as now.
- The duel stays, after the seal and only when you talk to her, tuned as the band's hardest fight (their numbers).
- It is framed in her voice as standing with her ("Walk the beds with me a while.", "Stand with me. Do not move first."). The four "come back tomorrow" lines are rewritten in the trial's voice, and `telltest` bans "battle", "team" and "challenge" from leader lines.
- She is found at her work, off the dais, and her critters enter 3 tiles in front of her (their C6).
- I drop my point about moving the leader's XP and essence to `gymDone`. The hard fight keeps its reward; the meaning is carried by the words and the staging.

### Conflict 3: the end's walls (their B2) against the keepers letting go (the theme)

This is section 2's B2 amendment.
- Orlen and Hale end like a Watch night: if you are still standing when it runs out, they step aside.
- They are tuned by the gameplay director to the 4-fire party.
- That serves their "no wall" and the theme's "letting go, not gatekeeping" with one existing mechanic.

### Conflict 4: the post-game sink (their C8) against "light is never bought" (UI agreement)

This is section 2's C8 amendment.
- B1 gives essence its sink back (evolving the critters who walk with you).
- The post-game act is staying at posts that then burn for the successor, priced in time, not essence.

### Conflict 5: the route trainers (my C4) against the duel bands (their B2)

My C4 has the route trainers stop spotting you and offer a duel instead. Their B2 needs those trainers fought, as the band ladder that shows growth.

**Combined solution.**
- Trainers keep their places and their bands.
- The sight line still turns them toward you and they still offer, with an "!" and their first line, but the world does not pause and the `spotted` track does not play.
- One line of theirs, then a choice: "Not now" walks on. Their band tuning is untouched; only the imposition goes.
- The opening lines become observations (my C4).

## 4. Does their review change my own findings?

Yes, in four ways.
- **Merges.**
  - My B3 (the night darkens every light, including the lantern) and their C7 become one item, the lantern's light pool, kept at my B3's rank. The windows half of my B3 (`05-art` F5) stays separate and unchanged.
  - My B5's level point merges with their C4.
  - My B5's "Needs 2 rolls" and the "20/20" pill merge with their C7.
  - My B2 merges with their C6.
- **Rerank.** Their B1 (keeps never come with you) goes into my list as a broken finding, second only to my B1, because it breaks the keep's own sentence. My B1 is now the combined solution of conflict 1.
- **Amended.** My B2 drops the reward move (conflict 2). My C4 becomes conflict 5's solution: offer, not pause. My C1 (the successor) absorbs their C8's post-game.
- **Unchanged.** My B4 (the palettes commented out at `pxworld.js:26`, still the cheapest fix in either review), B6 (one template for every room; the Watch's lamps off-screen), C2 (the title's visual language and the name), C3 (music), C5 ("someone" said sixteen times) and C6 (the Arena toward "who is counted").

**Still not judgeable from here:** whether "stand still and it comes" reads without words under a thumb; any sound; the duel numbers until the gameplay director re-runs them with the new keeps.
