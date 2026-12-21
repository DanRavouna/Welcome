# src/game: the home screen's code

The build (`tools/build.py`) joins every `NNN-name.js` file here, in number order, inside one function, and puts the result in
the page. So all files share one scope: a name declared in one file can be used in any other.

- **Order matters.** A `const` or `let` exists only from the line that declares it, and the files run top to bottom when the
  page starts. Code that runs while the page starts may only use what an earlier file (or an earlier line) declared. A
  `function` declaration is the exception: it can be used anywhere. The build syntax-checks the joined script with node; the
  rest is checked by `tools/check_names.js`, which `tests/run.sh` runs first (below).
- **Declare a function name once.** This script is not strict: a second `function` with the same name silently replaces the
  first. The check stops on it.
- **Numbers go in tens** (`010`, `020`...). A part split off a section takes the numbers just after it (`190` the deep sky,
  `191` to `194` its parts; `260` the calendar, `261` its search, adding and reminders). A new section takes a free number
  where it belongs; no file needs renaming. A section and its parts are one owner (below).
- **Each piece of state has one owner.** A variable (`let`, `var`) is changed only by its own section; another section asks the
  owner (a function there: `setMotion`, `showFacts`, `holdArrival`, `pauseLoop`...). Reading it from anywhere is fine. When
  another section really must change it too, the owner's header names it with the reason (today only `selected` in
  `220-input`), and the check stops on any other.
- **`000-shared.js` comes first**: the tools every section uses (`appBridge`, the one way a feature talks to the Android app;
  `two` / `hm` / `ymd` for times and dates; `makeEl`, `safeColor`).
- **Each file starts with its section's banner** (`// ===` title) or sub-heading (`// ----`), saying what it is. The header
  ends with `Used by other files:`, the names this file declares that other files use (written by
  `tools/check_names.js --write`: run it after the check says the line differs, and read the change, it is what the file now
  shares), and, only where needed, `Changed by other files:` (written by hand, with the reason).
- **A Settings card belongs to its section** (`routineCard` in `240-checklists`, `deepSkyCard` in `190-deep-sky`, `msgCard`,
  `batCard`, `exitCard`); `renderCfg` (`340-settings-panel`) only lists them in order.
- **Shared tools**: `hash32` / `rng` (a fixed number for a name, seeded random numbers) and `glow` are defined once in the
  catalogue (`src/catalogue.js`, also used by the star map); `000-shared.js` takes `hash32` and `rng` from it. `buzz` (in
  `060-apps-data`) is the one way to make the phone vibrate.
- **Formatting**: Prettier with `space-cube-launcher/.prettierrc.json`. `tools/format.js` formats all the scripts (and `src/styles.css`) and
  proves the scripts' syntax trees did not change (how to run it is at its top).

Which file holds what: `docs/architecture.md`, "`src/game/`, in order".
