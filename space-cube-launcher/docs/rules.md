# Space Cube: what Dan has decided

These came out of long back-and-forth. Do not reopen them without asking him. Quotes are his.

## Working with Dan
- He reads on a phone. Lead with the answer, keep it short, plain words. He often replies "Simpler".
- When you are unsure what he means, **ask before building**. ("So not really, ask questions", "I feel confusion ask questions".) A mockup first is welcome for anything visual.
- He answers "Y" to go ahead. "Dont start" means give ideas only.
- Never guess a number or a fact. If you do not know, say so. Real-world data must come from a reputable primary source, checked in the session (NASA, JPL, CDS).
- Never claim something was verified on the phone. You cannot see the phone.
- "When i say update a file, i mean i want you to output a file for me to integrate."
- Tests by area: before pushing, run only the group of what changed, never every test for a one-area change. `all` only for the build or the test helper; a line added to shared code (the frame loop) runs only the groups it is for ("Why did you run the full tests?", 2026-12-10). ("Why are you running warp animations when we are working on the calendar", 2026-12-10.)
- Fix things for the whole game, never for one case. ("Are you hard fixing only the solar system or is this applying to the whole game ?")

## The home screen
- No groups screen and no sorting screen (2026-12-21, "Remove it": their buttons had been hidden since November). The apps are still kept in groups by category behind the scenes, for search and the wells.

## The game
- **Where you are** = a place (a star system or a landmark) + in a star system, the planet you are at, or the star itself. Home is Saturn in our system. Nothing else is special about it.
- **A jump to a star lands at the star**, for every star, ours included (2026-11-24: "when jumping to sol it should go to the sun not saturn", then "Y" to every star). From the star you jump on to its planets. The star is a body of its system like a planet: tagged, locked on and jumped to the same way.
- **Warp range**: you can jump to stars within 20 ly of where you are. Our own system and the landmarks can be reached from anywhere.
- Stars beyond 20 ly are plain dots: no tag, cannot be tapped. ("If the name tag is dimmer i can still see it !": a dimmed tag still counts as seen, so far stars get no tag at all.)
- **Sizes in the sky are real** ("Real sky sizes"), with a smallest dot of 9 px.
- **Sky scale (decided so far, 2026-11-24/25, paused by Dan)**: warpable stars can all be one size: they are far by concept. Showing distance through size is for flights only (bodies you fly to). Numbers agreed earlier, kept in `skyScale` in `tools/catalog-hand.json`: closest point 50 px at full brightness; star at 20 ly 5 px at 80%; between them a curve 70% straight line + 30% exponential. Not built.
- **The bodies of the system you're in** (planets) are the exception, chosen 2026-11-24 ("D"), because nearly all are far under a pixel and looked alike: their dot follows their real sky size compressed (6 to 84 px on a log scale, real order kept; real size beyond 84 px; calibrated so Jupiter seen from Saturn is about 74 px: "Jupiter size should be 5 times", "the user must really see it if it's that close"), and their brightness follows the light they really send you (star light, distance, size, albedo).
- Every star system shows its star and its planets on their orbits; you can see, lock on and jump between them. The same for our system and all others ("Uniformize all planets").
- **Warp visuals**: a route line is drawn, also for far jumps. Far jumps hold in hyperspace 2 to 4 s by distance ("to show we re traveling far"): dense blue-white streaks over a dark veil, a small glow where you're heading. No white light (2026-11-24: "it hurts the eyes"; his reference: a classic hyperspace star-streak picture). On arrival the target starts at the size it had on screen before the jump and only grows. The sky picture of a landmark cross-fades into its 3D close-up.
- Ships and squadrons are left behind when you warp. They steer around the whale and each other.

## The calendar (2026-11-26)
- Tap the clock to open it, tap again to close it; no close button. The screen reload is its own button in Settings.
- It lives in the wake-up / sleep window: the same window, the same opening (the ship's line, full width, then splitting and narrowing) and closing (folding into a line that leaves with sparks).
- Opens on Month at today, with the chosen day's events below. WEEK / MONTH / YEAR switch; the arrows move by month, week or year; in YEAR a month opens it.
- Google and Samsung calendars through Android's calendar store. The add form picks among the phone's calendars that take new events, by their own names and colours (no check on a name), the last used first.
- SEARCH by name through everything the calendars hold; coming up first, then the past. A result opens its day.
- Reminders: 30 min before, 10 min before and at the start. The phone vibrates and the event is drawn in like the wake-up window; if the launcher is not on screen, an Android notification (tapping it opens the reminder), like the checklists. All-day events: once, at the wake-up checklist's time.

## The battery test (2026-11-27)
- A card in Settings: Start, use the phone as usual, Stop. The results stay until the next test.
- It records the battery (level, charge counter, plugged in or not) and whether Space Cube is on screen: every minute on screen, every 5 minutes otherwise, and at every change. The page records its own work per frame while it draws.
- Results: on screen against off screen (time, drain per hour, average draw), frame work, worst frame, frames a second, and a graph of the battery with the on-screen stretches shaded and the work per frame below. Plugged-in time is left out.

## Driving the ship (2026-11-27, Dan asleep: the details below are Claude's choices, to confirm)
- Dan: a forward pedal on the left above the left pod ("it's more of a forward pedal"), a laser button above the right pod (lasers like the chase squadrons'), gyro steering, a reticle in the middle only once you shoot, gone 10 s after the last shot.
- Your lasers always meet in the reticle's centre: no wobble, and they fly in your view's frame, so turning the phone never throws them off (Dan, 2026-12-10). The squadrons' shots keep a small wobble.
- Your lasers hit ships, never whales: 3 hits and the ship breaks apart, its polygons flying off and fading (Dan, 2026-12-10; "we'll set up life later"). One press of FIRE is one hit (its two bolts count once).
- The pieces fly 3 to 5 s each before they fade (Dan, 2026-12-10).
- The messages inbox has CLEAR ALL: every chat marked read at once (Dan, 2026-12-14).
- Less clutter (Dan, 2026-12-10): the throttle is vertical; the throttle and FIRE stay tucked in the console until you pull them up from it; pulling down, or 10 s unused, puts them back. No "search to launch an app" text on the empty home.
- The console is the Saturn skin (Dan, 2026-12-17): silver hull from his art (`shell.jpg`), tilted hollow yellow wells with the favourite names, a cyan LCD search pill, navy type; no green cubes in the wells. The app cubes float in the wells as before. Tapping one makes that cube itself jump out of the well at the screen (no generated cube) (Dan, 2026-12-18). Text on the cyan screens (clock, search, music tray) is in the Sega Saturn BIOS font (Dan, 2026-12-18). Both reach the screen's edges, behind the status bar and the gesture bar (Dan, 2026-12-18). Only the clock (top) and the console (bottom) are Saturn; the keyboard, windows, picker, Settings and map keep the holographic look (Dan, 2026-12-18).
- The pedal is a throttle slider (Dan, 2026-12-10): it stays where you leave it, and its end is 10x the old top speed (the first tick is the old top speed). Chosen: anything that stops driving (a window, the map, pause) sets it back to STOP, so nothing flies on its own.
- Driving with the throttle is not a warp: ships keep coming, so you can shoot while moving; they still fall behind at your speed, so you can gain on one (Dan, 2026-12-10).
- Your speed comes from what you're heading for, not the nearest body; the throttle flies you to the other planets of the system: aim near one and you fly straight at it, its distance counts down, and you arrive there (Dan, 2026-12-10).
- Chosen: the gyro steers only while you drive (pedal or fire in use, and 10 s after), so the home screen never turns by itself; untouched, nothing listens. Turning the phone turns space the opposite way in the camera's frame (all three axes, roll included), like a window. A tap on FIRE fires once, holding it keeps firing. The buttons show only on the plain home view (not over app cubes, groups or the keyboard). The pedal flies through the planet scene you're at and never into a body; at a landmark it only gives the feeling of thrust. A free position is not saved.

## Messages (2026-12-09)
- Instagram, Messenger and WhatsApp (2026-12-10) messages answered from the home screen, each chat in its app's name and colour, through the phone's notifications (notification access, given once in Android's settings, from Settings > Messages). Instagram has no way in for a personal account; unofficial logins were ruled out (account risk).
- An instant answer tool, no history (Dan, 2026-12-10, replacing the saved conversations): only chats with unread messages are listed; opening a chat is reading it, and the app then forgets its messages. The app's button (INSTAGRAM, MESSENGER, WHATSAPP) opens the chat in its app, with its history and photos. LATER became CLOSE.
- A badge by the clock, a small cyan scanline screen with corner brackets (Dan's pick, 2026-12-10), counts the conversations with unread messages (gone when none are unread); tapping it lists them. Opening a chat in the window marks it read; a message that only comes back because its app re-posted the notification does not count again. A new message while the home screen is idle is drawn in, in the shared window, with a buzz. SEND answers through the notification's own Reply action, while that notification is up.

## The music tray (2026-12-09)
- The phone's own music files (not streaming apps), played in the background with Android's notification and lock-screen controls.
- A CD tray pulled down from the clock: the clock's width, its chrome rim and cyan glass, hanging from the middle of the clock's bezel behind it and floating with it. Push it up to close. A tap on the clock still opens the calendar.
- Albums only (no artists, songs list, shuffle, repeat, queue or playlists). Playback goes album by album and stops at the album's end.
- The playing album's cover is printed on the disc, which spins while it plays. Tap the disc: it ejects into the tray's edge and the albums fill the tray. Tap an album: its cover slides with a spring into the header and its songs drop in. Tap a song: the songs slide out and the disc loads out of the edge like a CD drive, settling slowly.
- Only while music plays does the tray's edge stay out under the clock (song, pause).
- Opening the calendar (or any window) closes the CD player all the way, edge included; the edge comes back when the window closes (Dan, 2026-12-10).

## The weather (2026-12-18)
- In the clock's cyan screen, in place of TIME: an icon and the temperature (layout 1 of 5). TIME comes back after 3 hours without a new reading.
- Where: the phone's approximate location (Dan chose it over a city typed in Settings); Android is asked once.
- A tap on the weather (the left third of the clock's screen, only while it shows) opens the week in the same window as the calendar; the rest of the clock opens the calendar. The two never overlap (Dan).
- Source: Open-Meteo, credited with a link in the week only; no credit next to the clock (Dan, 2026-12-19: "leave it as it is", knowing the licence asks for a link next to every place the data shows).

## The keyboard (2026-12-10)
- Every text box types with the app's own chrome keyboard, never the phone's: search, the message reply, the calendar's search and title. A ?123 key swaps to a page of symbols (Dan's pick of four). GO is the box's Enter and is labelled for it (SEND for a reply). Lowercase only.

## The star map
- "This is only a map not the game." It records and shows; the game is where things happen.
- A place appears on the map as **???** only once its **name tag was shown on screen** in the game (or you locked on to it). It is revealed (name, facts, picture) when you **visit** it. Never seen = not on the map at all. Landmarks follow the same rule.
- Our own system is known from the start.
- **JUMP** on the map works only for places you have visited, and for the planets of a star system you have visited. Never on ???.
- 3D, rotatable, pinch to zoom, more detail as you zoom in (his reference: the Metroid Prime map). Stars are sorted into categories, each with its own icon.
- "Current location" is shown by a small ship. There is no reset button (he asked to remove it).
