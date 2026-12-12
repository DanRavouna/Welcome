# 04 Gameplay director's reply to the creative director (Dec 12 2026)

This answers `01-creative-director.md` and `03-creative-reply.md`. I changed nothing and played nothing. Feel under a thumb cannot be judged from here.

## 1. Agree

- Shoulder flames appear only near a lamp that can take one now; if the follower crowds them, keep only the lean.
- Whether level stops opening gates goes to Dan in one plain sentence, as his decision, reversible by one flag.
- The people at the gates withdraw along the road: lit for you, Wren beside you once, alone, from the far side, then the plaza lamp.
- The guttering hint goes. The half-lit lamp is the honest "not yet".
- A small sign of the region comes through each opening gate: optional, built last, cut first.
- Build order: the leaf in step 2 and Wren in step 4.
- `CITY_QUESTS`, essence and dailies are never keys (01 §5).
- No gate closes again, waits for the device's night, or answers to level on a new save (01 §5).

## 2. Agree if changed

- **A closed gate leaf (a rope at the Peak) that swings open on the last pane.**
  - Change: a player arriving from the far side appears on the gap itself (Sproutvale's `arrive.n` is `[21.9, 1.2]`; `exitLocked` only locks the way out), and landing on a closed leaf reads as a bug too. So the leaf opens in the frame you arrive, as the lamp lights. The leaf only draws; `barricadeAt` still blocks.
- **Wren beside you at the first lamp** (their §3). I have moved this point here from "disagree", with four changes:
  - Change 1: a figure, not an NPC entry. A second `wren` would confuse `npcHome` (`data.js`, first map holding the id) and put a "Talk" target beside a stay with no button.
  - Change 2: she stands on the far side of the lamp; NPCs are solid (`npcAt`), so she never blocks the road.
  - Change 3: no camera move, pause or input lock. She is there while `gym:wren` is set and `gate:route-mf-gate` is not, and walks back when the pane takes.
  - Change 4: she is already at the lamp when you leave the hall, so she is the pull from the garden to it. That is the play reason I accept her.
- **Frost Peaks shows Sproutvale's north lamp early.**
  - Change: a lamp in another map cannot be in view; each map is its own screen. Uniform instead: every gate lamp is drawn on both sides of its gap with one state (`gateLamp` places the twin on the far map's exit). Guess: I have not checked every far side has a free spot (`gateLamp` returns null when none).

## 3. Disagree

- **A new lamp in Coralbay, lit by your fourth fire as you leave** (their question 1). I agree with the aim: the cause should be seen where you stand. I disagree with a new lamp that lights, for two reasons in play:
  - Coralbay's gates are already open, so a lamp lighting there points nowhere.
  - It adds a second kind of lamp, one that lights for you, not by you.

  **Counter-proposal, inside the rule we already share.** Coralbay already has a lamp kept for you: the `harborlamp` "Left on." (`world.js` `addSpot` `c-lamp`, at 20,12 on the road from the entry to the gym), and Coral's seal line names it: "already lit when I came down this morning". While `keptDark()` holds (`app.js`: four seals, no great lamp), it is dark like the west lamp. You walk out of the hall past the lamp someone left on for you, and it is out: the night of darkness begins where you stand and points home. Same rule, one more lamp, no new kind.
  - Guess: I have not read how `harborlamp`'s lit state is computed (`objState` sends only `postlamp` to `lampState`).
  - What would change my mind: if the first person watched after Coral lingers in Coralbay or goes back to the hall, a darkening reads as an ending rather than a push. Then I take your lit lamp, placed at the north exit toward Frosthold and the Ascent, so it at least points somewhere.

## 4. Answers to their open questions

1. **Is the night of darkness enough of a pull after Coral?** Not as it stands: it starts in Sproutvale, where you are not. Start it at Coralbay's harbour lamp (§3); home then holds the dark window and the plaza lamp you can now fill.
2. **Panes left to right in the order the fires were won?** Yes. Panes fill from the left and take the colour and mark of the fire given; for seal-only saves that matches the cold marks exactly, so a half-lit lamp reads "the next one, on the right". An out-of-order `lvGates` save shows what it gave.
3. **Wren at the first lamp, or a cutscene?** Keep her, with §2's changes; it is a cutscene only if the game takes the thumb, and it doesn't.

## 5. What is still open

- **The Coralbay pull:** the harbour lamp going dark (mine) or a lamp lit at the north exit (yours). Both S: build mine, keep yours as the fallback, decided by watching one player leave Coral's hall.
- **For Dan:** whether level stops opening new gates on his own save.
- **Not judgeable here:** the leaf and 3 px marks on a phone, silent Wren as waiting or bug, the 1.2 s pane tempo.
