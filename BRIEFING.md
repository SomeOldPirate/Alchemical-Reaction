# Alchemical Reaction — handoff briefing

For a Claude Code session picking this up, ideally one that can drive a live Foundry VTT v14
world in a browser. Written 12 Dec 2026, at version **0.10.0** (commit `0d69618` on `main`).

## What it is

A Foundry VTT **v14-only** module (id `alchemical-reaction`) by Mark (GitHub `SomeOldPirate`).
It turns a scene into a **"stage"** for theatre-of-the-mind play: full-screen scene art instead of
the map canvas, with a party strip, a narrative chat and a GM palette layered over it. It is a
pure presentation layer and system-agnostic; per-system knowledge lives only in data mappings.

Repo: https://github.com/SomeOldPirate/Alchemical-Reaction. `README.md` documents every feature,
setting and API. `CHANGELOG.md` has a section per version.

### Constraints from the design brief (keep to these)

- v14 only (`compatibility.minimum` and `verified` are both "14"). **ApplicationV2 +
  HandlebarsApplicationMixin** only; no deprecated APIs; no core patching, no libWrapper.
- All CSS inside `@layer alchemical-reaction`, scoped to the module's own elements or to
  `body.ar-stage*` classes, using `--ar-*` variables, never `!important`.
- Every string in `lang/en.json` under `ALCHEMICAL_REACTION`. No build step.
- Fully reversible: with the stage off (or the module disabled) the page must be exactly
  stock Foundry.
- UX: no edit modes or save buttons, one-click common actions, at most two clicks for anything,
  quiet feedback, dialogs only for destructive actions.

## Features, by build round

1. Skeleton and the stage toggle (Shift + S, per client; the GM can force it on players).
2. **Stage view** (`scripts/stage-view.js`, `scene-flags.js`). The scene config gets a "Stage"
   fieldset: background, fit, overlay, title card. Crossfades between slides.
3. **Data mapping** (`scripts/mapping/`). A mapping is resolved from a world override, then a
   system-registered one, then a bundled one, then an automatic one built from trackable
   attributes. Includes a JSON mapping editor.
4. **Party strip** (`party-strip.js`, `stat-editor.js`, `party-roster.js`): actor cards with
   bars, pips, tracks and numbers; in-place edit, mouse wheel, nudges; roster by drag and drop.
5. **Moods** (`scripts/moods/`): a library of colour grade + art + music + title card, applied
   live to every client.
6. **GM palette** (`scripts/palette/`): a rail docked on the right above Foundry's sidebar tabs
   (0.12), with Scenes, Moods, Music and Party panels in the docked column.
7. **Stage chat** (`scripts/chat/`): fade or panel mode, compact roll cards that wait for
   Dice So Nice, click to show the full card.
8. Polish: shared theme tokens and a queued stage refresh, so rapid toggling is safe.
9. **Bundled mappings** for `investigator` (GUMSHOE), `bdnd` (Between the Devil & the Deep),
   `cbrpnk-mk2` (CBR+PNK), `duskwall` (Mark's Blades in the Dark) and `vaesen`. Round 9 added
   **counted stats** (`"count": true`, for harm or condition slots) and **`api` actions**
   (`"api": "game.duskwall.roll.action"` calls a system's roll function with the actor first).

Later fixes:

- **0.9.1** made every layer a direct child of `<body>` (`scripts/layers.js`). It was meant as
  a fix for the shifted stage, but that diagnosis was wrong.
- **0.9.2** was the real fix. `stage-view.hbs` had three root elements, and Foundry requires one
  per template part, so the stage, and everything rendered after it, never appeared.
- **0.10.0** simplified theming at Mark's request. There is now one neutral look that follows
  Foundry's `theme-light` / `theme-dark` interface, plus one world setting, *Stage accent
  colour*. `api.registerTheme` is kept for systems; bundled per-system themes were removed.

Layer order in the DOM: whatever holds `#board`, then the stage, party strip, chat, GM palette,
then `#interface`. Body classes: `ar-stage`, `ar-stage-hide-sidebar`, `ar-stage-chat-on` (0.10.1; it was `ar-stage-chat`, which clashed with the chat panel class). In stage
mode the CSS hides `#scene-controls`, `#scene-navigation`, `#hotbar` and `#players`, and
`#sidebar` for players unless the GM allows it.

## Open bugs (seen by Mark in a live v14 world with CBR+PNK, and in the Demo world)

**Both fixed in 0.10.1** (found live): the body class `ar-stage-chat` matched the chat panel's
own class, so `<body>` got `position: fixed`, a 22rem width and `pointer-events: none`. v14
windows are direct children of `<body>`, so they were offset and their buttons ignored clicks.
The notes below are kept for history.

### 1. Windows opened in stage mode can't be closed with their X

- Clicking the window's X does nothing. **Escape does close it.**
- Seen with the CBR+PNK runner sheet opened from the party strip.
- What has been ruled out in code:
  - **Module listeners:** none on `document` or `window`. All
    click, wheel and keydown handlers are scoped to the module's own elements.
  - **Pointer rules:** no stage-mode CSS touches `pointer-events` outside the module's elements.
  - **Covering layers:** the only full-screen layer is the stage view, which is opaque and has
    no `z-index`. The strip, chat and palette are small fixed boxes.
- Not yet known:
  - what actually receives the click;
  - whether the X works with the stage off;
  - where v14 puts windows in the DOM, and their `z-index` relative to our layers.
- **First step:** with the stage on and a sheet open, run `document.elementFromPoint` on the
  close button's centre and see what sits on top. The snippet below does this.

### 2. A sheet opened from the strip appears half off the bottom-right of the screen

- Its top-left was at about (1248, 606) on a roughly 2000×1110 viewport, with the rest below the
  bottom edge.
- **Suspects:**
  - the page itself scrolling in stage mode;
  - a positioning container that differs from the viewport;
  - a remembered position.
- **Check:** `scrollY`, `document.scrollingElement.scrollTop`, the window's
  `style.left` / `style.top`, and its parent element.

Possibly the same root cause as bug 1.

Diagnostic snippet (stage on, a sheet open, paste in the console):

```js
(() => { const app = [...foundry.applications.instances.values()].find(a => a.rendered && a.element?.querySelector?.('[data-action="close"]')); if (!app) return console.log("no open window found"); const btn = app.element.querySelector('[data-action="close"]'); const r = btn.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const path = []; for (let e = hit; e && e !== document.documentElement; e = e.parentElement) path.push(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "")); console.log(JSON.stringify({ app: app.id, onTop: btn.contains(hit), hit: path.slice(0, 6).join(" < "), windowParent: app.element.parentElement?.id || app.element.parentElement?.tagName, z: getComputedStyle(app.element).zIndex, pos: [app.element.style.left, app.element.style.top, Math.round(app.element.getBoundingClientRect().height)], view: [innerWidth, innerHeight, scrollY, document.scrollingElement.scrollTop], body: [...document.body.children].map(e => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "")).join(",") })); })();
```

## Never tested live

The stage only began rendering in 0.9.2, so the party strip, stage chat, GM palette and moods
have hardly been exercised in real Foundry. The README's **Compatibility checklist** is the list
to work through. 1.0.0 is planned once it passes.

## Lessons so far: where the off-Foundry tests misled

The previous sessions could not run Foundry. They tested against hand-made browser pages with a
fake ApplicationV2 and Handlebars, which no longer exist in that environment. Two of those fakes
hid real bugs:

- **Template roots:** Foundry requires **exactly one root element per template part**. The fake
  accepted several.
- **v14 DOM unknown:** nothing about v14's real page structure was verified: where `#board`
  lives, where windows go, which elements carry `theme-light` / `theme-dark`. The light/dark
  selector covers both `body.theme-light` and `body:has(> #interface.theme-light)`.

Anything that depends on Foundry's DOM or internals should be checked in the live world.

## Unanswered questions to Mark

- Which other BD&D ship stats should the strip show? It shows Hands, Cannons, Provisions and
  Booty now.
- Does "General Ability" read well as the Ability Test chat card title?
- Should players keep the sidebar by default in stage mode?
- Do system chat-card buttons (e.g. CBR+PNK's Resist / Inflict Harm) work on the stage chat?

## Release process

- **Commits:** author `Mark`, email `noreply@example.com`.
- **Version bump:** each version updates `module.json` `version` and `download` (`.../releases/download/vX.Y.Z/alchemical-reaction.zip`).
- **Publishing:** pushing a `vX.Y.Z` tag runs `.github/workflows/release.yml`. It builds the zip,
  sets the version in `module.json`, and creates the GitHub release with the CHANGELOG section as
  notes. The `manifest` URL points at the latest release's `module.json`.
- The cloud sessions so far couldn't push tags or create releases, so Mark has published them
  himself. 0.8.x to 0.10.1 were never released; 0.11.0 was released from a local session.
- **Local install** for testing: copy the repo folder into `Data/modules/alchemical-reaction`,
  or install from a zip built with
  `git archive --format=zip --prefix=alchemical-reaction/ -o alchemical-reaction.zip HEAD`.

## Alchemy-style layout (released in 0.11.0, 12 Dec 2026)

Mark's goal: Foundry should look and feel like Alchemy VTT in play, keeping Foundry's automation.
Reference screenshots of Alchemy are in `~/Work/alchemy-reference/` (not in the repo).
The idea: stage mode lays out and restyles Foundry's own pieces instead of adding more
widgets on top. First cut, all scoped to `body.ar-stage`:

- (Removed after 0.12.1: `card-windows.js` centred sheets as cards. Rule now: the module never
  positions, resizes or styles windows it doesn't own; the party bar opens sheets with
  `sheet.rendered ? bringToFront() : render({ force: true })`, no position options.)
- `scripts/layout/stage-bar.js` + `templates/layout/stage-bar.hbs`: Story / Tactical switch at
  top centre (GM; Tactical = stage off), an eye that hides everything but the art, and a
  d4–d20 dice bar bottom-left under the stage chat.
- CSS: Foundry's sidebar restyled as a pill of tab icons and a rounded docked panel.

Not yet: scenes carrying music/ambience/combat music (Moods still separate), Foundry's own
chat in place of the stage chat, Tactical as the same scene's map, a centred handout view,
the depth (parallax) overlay.
