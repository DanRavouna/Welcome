# src/game: the home screen's code

The build (`tools/build.py`) joins every `NNN-name.js` file here, in number order, inside one function, and puts the result in
the page. So all files share one scope: a name declared in one file can be used in any other.

- **Order matters.** A `const` or `let` exists only from the line that declares it, and the files run top to bottom when the
  page starts. Code that runs while the page starts may only use what an earlier file (or an earlier line) declared. A
  `function` declaration is the exception: it can be used anywhere. The build syntax-checks the joined script with node; a name
  used but declared nowhere is found by `tools/check_names.js` (see `HANDOFF.md`).
- **Numbers go in tens** (`010`, `020`...). A part split off a section takes the numbers just after it (`190` the deep sky,
  `191` to `194` its parts). A new section takes a free number where it belongs; no file needs renaming.
- **`000-shared.js` comes first**: the tools every section uses (`appBridge`, the one way a feature talks to the Android app;
  `two` / `hm` / `ymd` for times and dates; `makeEl`, `safeColor`).
- **Each file starts with its section's banner** (`// ===` title) or sub-heading (`// ----`), saying what it is.
- **Formatting**: Prettier with `space-cube-launcher/.prettierrc.json`. `tools/format.js` formats all the scripts (and `src/styles.css`) and
  proves the scripts' syntax trees did not change (how to run it is at its top).

Which file holds what: `docs/architecture.md`, "`src/game/`, in order".
