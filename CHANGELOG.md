# Changelog

## 0.12.2 — Sheets open as Foundry windows

- **Sheets open as normal Foundry windows again.** Clicking a character in the party bar
  opens its sheet exactly as the Actors sidebar does: at the sheet's own size, where you last
  left it, draggable and resizable. If it is already open it is brought to the front. The
  module no longer moves, resizes or restyles any window it does not own, so the centred
  "card" sheets and image cards from 0.11 are gone.

## 0.12.1 — Log out, and the GM's dice switch

- **Log out for players.** Players without the sidebar (where Foundry keeps its Log Out) get a
  log out button at the end of the dice bar.
- **Hide the dice bar from players.** A new world setting, "Players see the dice bar" (on by
  default). The GM can also flip it during play with the dice button beside the eye at the
  top; it is struck through while the dice are hidden. The GM always keeps the dice.

## 0.12.0 — Docked layout

Layout closer to Alchemy's: the bottom of the scene is clear except for the dice, and the
GM's tools are docked on the right.

- **GM palette docked on the right.** Scenes, Moods, Music and Party are a rail of buttons
  above Foundry's own sidebar tabs. A panel opens in a column at the right edge, where
  Foundry's sidebar opens, and the rails move aside for it; opening one closes the other. No
  more floating toolbar to drag about; Tactical at the top leaves the stage.
- **Party as portraits on the right**, beside the rails (at the very edge for players without
  the sidebar). Pointing at a portrait shows the full card: every value, editable as before,
  and the action buttons. Click the portrait for the sheet. Drag to reorder (GM).
- **Dice bar at the bottom centre.** The stage chat drops down to the bottom left.
- Sheets and shown images open between the mode switch and the dice bar, clear of the dock.
- The party panel's toggle and the keybinding now show or hide the party portraits.

## 0.11.1 — Players: handouts and portraits

- **Images shown to players open as cards on the stage**, as large as fits between the top of
  the screen and the party strip, at the picture's own shape. Like sheets, one card at a time.
- **Party strip:** a character's portrait only opens their sheet for players allowed to see it.
  For anyone else it is just a picture, instead of a button that only showed a permission
  warning. It updates as soon as the GM changes who can see the character.

## 0.11.0 — Alchemy-style stage

Stage mode now lays out and restyles Foundry's own pieces, closer to how Alchemy VTT feels in
play, instead of adding more widgets on top. Turning the stage off still leaves stock Foundry.

- **Sheets open as cards.** Actor, item and journal sheets open in the middle of the screen at
  the width the sheet was designed for, with the scene visible either side. Their buttons sit
  in a small pill beside the card. Opening another sheet closes the first. They are still the
  system's own sheets.
- **Story / Tactical switch** at the top (GM). Tactical turns the stage off.
- **Hide everything:** an eye button hides all panels so only the art shows.
- **Dice bar:** d4 to d20 buttons at the bottom left; rolls go to chat as your character.
- **Stage chat shows the system's own chat cards**, with their buttons working (Resist, Inflict
  Harm and so on), instead of a compact total. Cards dim after a while rather than vanishing,
  and the history stays: point at the chat to read back. It loads the last 20 messages.
- The GM can delete messages from the stage chat with the trash button, and click a roll to
  see its dice.
- **Fixed:** with Dice So Nice, roll results in the stage chat stayed hidden.
- Foundry's sidebar is restyled as a pill of tab icons above a rounded panel.

## 0.10.1 — Windows work on the stage

- **Fixed: in stage mode, windows could not be closed with their X, and opened half off
  screen.** The body class that marks "stage chat on" was `ar-stage-chat`, the same class as
  the stage chat panel itself, so the panel's styling landed on `<body>` too: it shrank the
  page to a 22rem box at the bottom left and turned pointer events off. Foundry v14 places
  windows directly in `<body>`, so every window was offset by that box and its header
  buttons ignored the mouse (Escape still worked). The body class is now `ar-stage-chat-on`.
- **Fixed:** the GM palette could sit underneath a system's own toolbar in the top-left corner
  (CBR+PNK's, for one), grip included, so it could not be used or dragged away. It now sits
  level with Foundry's application layer, still below the sidebar and windows.
- **Fixed:** compact roll cards in the stage chat were held at core's fixed button height.
- Checked in a live v14 world (CBR+PNK and Between the Devil & the Deep): sheets open on
  screen and close with their X, the party strip, stage chat, all four palette panels and the
  player view work, and turning the stage off leaves the page as stock Foundry.

## 0.10.0 — Simpler theming

- **One neutral look for every system**, instead of a theme per system. The party strip, chat
  and GM palette follow Foundry's own light or dark interface (*Configure Settings → User
  Interface*); the stage and title cards stay dark over the scene art.
- **One setting: *Stage accent colour*** (world, GM), in the ordinary module settings with a
  colour picker. It replaces the *Choose theme* window, with its base theme, font and corner
  options and preview, which is gone.
- **Removed the bundled themes** for GUMSHOE, Between the Devil & the Deep, CBR+PNK, Blades in
  the Dark and Vaesen. Matching each system's look meant keeping colours and fonts in step
  with every system's own updates. The bundled **mappings** are unchanged.
- **Kept `api.registerTheme`**: a system or module can still supply its own stage look, and
  it wins over the light or dark look; the GM's accent colour wins over everything.
- The old *Stage theme* world setting is no longer read. Nothing needs doing; any choices saved
  in it are simply ignored.

## 0.9.2 — Stage view renders

- **Fixed: stage view never rendered.** Foundry requires each template part to render
  exactly one element, and the stage's template had three side by side, so rendering failed
  ("Template part "stage" must render a single HTML element"). The page switched into stage
  mode around a stage that wasn't there: Foundry's own canvas showed through, the scene
  looked shifted, and the party strip, stage chat and GM palette (rendered after the stage)
  never appeared. The template now has a single root.
- **Fixed:** the mood editor could fail the same way if its mood was deleted while it was
  open.
- **Tests:** the test pages now enforce Foundry's one-element rule and treat any page error as
  a failure; before, they quietly accepted what Foundry rejects, which is how this got through.

## 0.9.1 — Layer placement hardening

- The stage, party strip, chat and palette are now always direct children of `<body>`, placed
  after whatever holds the canvas, through one shared helper (`scripts/layers.js`). This keeps
  them covering the window even if Foundry wraps the canvas in a container. It was released
  as the fix for the shifted stage, but that diagnosis was wrong: the real cause is fixed in
  0.9.2.

## 0.9.0 — Round 9: CBR+PNK, Blades in the Dark and Vaesen

- **Bundled mappings and themes** for three more systems, each checked against the system's
  own data models:
  - **CBR+PNK** (`cbrpnk-mk2`, 3.1.0): runners (Stress, Harm, Debt, Cred; Action Roll,
    Resist, Flashback, Take a Breather), hunters (Threat) and tracks. Black-on-yellow theme
    in Orbitron and Barlow Condensed, with a yellow-on-black variant that follows the system's
    Night setting.
  - **Blades in the Dark** (`duskwall`, 0.9.1): scoundrels (Stress, Trauma, Harm, Coin; Action
    Roll, Resist), crews (Tier, Rep, Heat, Wanted, Coin; Engagement Roll), factions and clocks.
    Soot-and-ash theme in Oswald and Crimson Pro.
  - **Vaesen** (`vaesen`, 7.3.1): player characters (Physical and Mental conditions,
    Experience, Resources), NPCs and headquarters. Sepia theme in Acme and Libertine. No roll
    buttons: Vaesen's rolls need its sheet open.
- **Counted stats** (`"count": true`): show how many slots of a row are filled (harm boxes,
  condition checkboxes) from one path or a list of paths. `max` defaults to the slot count;
  counted stats are read-only on the strip.
- **System API actions** (`"api": "game.…"`): an action can call a function the system puts
  under `game`, with the actor first. The bundled CBR+PNK and Blades mappings use this to reach
  the systems' own roll dialogs. A missing function is reported, never thrown.
- **Fixed:** light themes. Empty pips and boxes, the − / + buttons, the inline edit field
  and some hover backgrounds still assumed dark surfaces (on a yellow card they were invisible
  or black on black). They now follow the theme tokens.

## 0.8.0 — Round 8: polish, themes and compatibility

- **Themes** (`scripts/theme/`): the stage, party strip, chat and GM palette share one set of
  theme tokens (colours, fonts, corner rounding). A theme overrides only those tokens, through
  one generated `<style>` element inside the module's CSS layer, removed when the stage is off.
  - Bundled themes for GUMSHOE (`investigator`) and Between the Devil & the Deep (`bdnd`),
    using fonts those systems already load.
  - **Stage theme** settings menu (GM): base theme (matches the system, or the module default)
    plus optional accent colour, heading and text fonts (from `CONFIG.fontDefinitions`) and
    corner rounding, with a live preview and no save button.
  - `api.registerTheme(systemId, theme)` and `api.getTheme()`. Themes can carry variants that
    apply while `<body>` has a class, for a system's own night mode. Every value is checked
    (`CSS.supports`, no characters that could end a declaration); bad ones are dropped with a
    warning.
- **Styles** reworked onto the shared tokens: no colours left hard-coded in components; title
  cards keep their own light colour over the art whatever the theme.
- **Stage refreshes are queued**: calls that arrive while one runs merge into one more run, so
  toggling the stage quickly, or changing the chat mode mid-refresh, can no longer leave a
  half-built or half-closed stage. Checked with ten and eleven rapid toggles, which end exactly
  at the full stage or the stock page.
- **Fixed:** the GM palette's scene headings showed raw keys (`Palette.Scenes.*` against the
  lang file's `Palette.scenes.*`).
- **Fixed:** the party strip's bar level used `--ar-fill`, the same name as the theme's fill
  colour; it is now `--ar-bar-level`.
- **Accessibility:** the strip's − / + buttons have spoken labels ("Decrease Health"); Escape in
  the GM palette returns focus to the panel's button.
- **Localisation pass:** every key used in code and templates exists in `lang/en.json`, none
  is unused, and no English is written into templates or scripts.
- **Deprecation sweep:** every Foundry API the module calls was checked against the v14 type
  definitions; none is deprecated.
- **README** rewritten as the full guide: settings, themes, a section for system authors
  (mapping and theme registration), the compatibility checklist and known limits.

## 0.7.0 — Round 7: narrative chat

- **Stage chat** (`scripts/chat/stage-chat.js`): frameless ApplicationV2 on the stage, inserted
  above the stage and strip and below the GM palette. The real chat log is left alone.
  - Client setting **Chat on the stage**: fading messages (default), a translucent panel with
    recent history, or off. Changing it, or whether players keep the sidebar, restarts the chat.
  - Messages are drawn by core `ChatMessage#renderHTML`, so `renderChatMessageHTML` additions
    from systems and modules appear; only messages the user can see (`message.visible`) show.
  - Follows `createChatMessage`, `updateChatMessage` and `deleteChatMessage` from any source.
- **Compact roll cards** (`scripts/chat/roll-summary.js`): speaker, flavour (as plain text,
  parsed inertly), formula and a large total read from the message's Rolls; extra rolls' totals
  beside it; a lone die's highest or lowest result marked. Blind or hidden results show "?".
  One click shows core's full card beneath; another hides it.
- **Fading**: each message holds about 12 seconds, then fades and is removed; hover pauses it,
  an opened card stays. The newest six are kept; the panel keeps fifty.
- **Dice So Nice**: a new roll waits for `diceSoNiceRollComplete` (up to six seconds).
- **Message box** for players without the sidebar, sending through `ui.chat.processMessage`.
- Core's floating chat notifications are hidden on the stage while stage chat is on.
- Release workflow: a pushed version tag now creates the GitHub release too.

## 0.6.0 — Round 6: GM palette

- **GM palette** (`scripts/palette/`): frameless ApplicationV2 toolbar for the GM on the stage,
  inserted above the stage and party strip and below Foundry's interface and windows. Buttons
  for scenes, moods, music, party strip and exit stage; each opens a panel where the common
  action is one click.
  - Scenes: `Scene#activate` on click, `Scene#view` from the eye button.
  - Moods: apply, Save current, Clear, and the full mood list.
  - Music: `Playlist#playAll` / `stopAll` per playlist, `playSound` / `stopSound` per track,
    Stop all.
  - Party strip: add and remove actors, collapse the strip.
- Draggable by its grip and collapsible; position and collapsed state are a user-scoped
  setting, so they follow the GM between browsers. The palette stays inside the window and
  its panels open towards the middle of the screen.
- Panels redraw on scene, playlist, sound, actor, mood and roster changes from any source,
  keeping the filter text and focus. Escape closes the panel.
- **Manifest links** in `module.json` (`url`, `manifest`, `download`, `bugs`, `readme`,
  `changelog`) and a release workflow that attaches `module.json` and the zip to each
  published GitHub release.

## 0.5.0 — Round 5: moods

- **Mood library** (`scripts/moods/data.js`): a world setting typed by a DataModel, so every
  write is validated. A mood holds art (image or video, fit), overlay (keep, none or replace),
  colour grade, music (playlist or one track, optionally stopping other music) and a title card.
- **Active mood** (world setting `{ moodId, sceneId, at }`): every client follows it. It belongs
  to the scene it was applied in, so changing scene shows that scene's own look.
- **Stage** crossfades to the mood's art and applies its grade: CSS filters on the art and a
  tint layer above it, fading over the crossfade duration. Applying a mood plays its title card.
- **Mood list** (`scripts/moods/manager.js`, GM): one click applies; Save current, New, Clear;
  edit and delete (with confirmation) per mood. Opened with Shift + M, the masks button in the
  token controls, or `api.moods.open()`.
- **Mood editor** (`scripts/moods/editor.js`): saves on every change, no save button; grade
  presets; an active mood updates on every client while it is edited.
- **Music** goes through core Playlist documents (`playAll`, `playSound`, `stopAll`,
  `stopSound`), so fades are the playlist's and sound's own. Missing playlists or tracks warn
  and the rest of the mood still applies.
- **API:** `api.moods.list / apply / clear / saveCurrent / open`.

## 0.4.0 — Round 4: party strip

- **Party strip** (`scripts/party-strip.js`): frameless ApplicationV2 above the stage, below
  Foundry's interface, shown with the stage. One render part per card (`card-<actorId>`), so a
  change re-renders that card only; cards that leave are removed and the rest kept in roster order.
- **Roster** (`scripts/party-roster.js`): every player-owned actor by default. The world setting
  stores only the GM's changes (added, removed, order), so new player characters join on their own.
  GM: drag actors in from the Actors directory, drag cards to reorder, right-click to remove or reset.
- **In-place editing** (`scripts/stat-editor.js`): click to type (Enter or blur saves, Escape
  cancels); wheel, − / + buttons, + / − and arrow keys nudge by the stat's `step`; click a pip or
  track box to set it. Values are clamped to the stat's min and max. Nudges show at once and are
  written after 350 ms of quiet; typed values are written at once. Writes use `actor.update`.
  An outside change to a card that is being typed into waits until typing ends.
- **Live updates** from `updateActor`, `createActor`, `deleteActor`, the mapping-changed hook, and
  create/update/delete of Items and ActiveEffects on an actor (which can change derived values).
- Hover panel with every mapped value; portrait opens the system sheet; action buttons on cards the
  user owns; changed values pulse; invalid values show a dash.
- Collapse to portraits only, per user (client setting), from a button or an unbound keybinding.

## 0.3.2 — Round 3: Between the Devil & the Deep mapping

- **Bundled mapping for Between the Devil & the Deep** (`bdnd`), checked against the system's
  release 2.1.0. Captains: Health Risk and Stability Risk as tracks, Booty, Coin. NPCs: the two
  Risk tracks. Ships: Hands, Cannons, Provisions, Booty, with the ship's class as subtitle.
  Captains and NPCs get Ability Test (the system's ability chooser), Stability Test and Clutch
  Test actions, calling the same actor methods as the system's sheet.

## 0.3.1 — Round 3: GUMSHOE mapping

- **Bundled mapping for the official GUMSHOE system** (`investigator`), checked against the
  system's source (lumphammer/gumshoe-fvtt, 7 Dec 2026). PCs: Health and Stability bars (with
  their negative minimums) and Hit Threshold. NPCs: Health bar and Hit Threshold. It reads the
  actor's `system.resources`, which the system keeps in sync with the matching abilities in both
  directions, so editing on the strip will edit the ability.
- **Automatic fallback asks the actor first**, then its type. Systems with dynamic attributes
  (GUMSHOE resources, Simple Worldbuilding attributes) expose them only on an actor, and asking by
  type could surface unhelpful schema fields instead.

## 0.3.0 — Round 3: data mapping

- **Resolver** (`scripts/mapping/resolver.js`): world override → registered → bundled → automatic,
  per actor type. A `"*"` entry covers types without their own entry. A source with no entry
  for a type falls through to the next.
- **Automatic fallback** (`scripts/mapping/auto.js`): built from
  `TokenDocument.implementation.getTrackedAttributes()`, by actor type, or from the actor's own
  data for systems without a data model for that type. Bars first, then values, first four.
  Labels come from `getTrackedAttributeChoices` where Foundry has one, else from the path.
- **Schema** (`scripts/mapping/schema.js`): validation and normalisation. Never throws; bad
  entries are dropped or fixed with a warning. Adds optional `min`, `step` and action `args`.
  The brief's `"macro": "actor.rollTest"` shorthand is accepted.
- **Values** (`scripts/mapping/values.js`): `getStats(actor)` reads a mapping against an actor.
  Paths that don't resolve become `valid: false` (to be drawn as a dash) and warn once.
- **Actions** (`scripts/mapping/actions.js`): function path on the actor, macro by UUID, or
  registered callback. Failures show a notification, never an uncaught error.
- **Mapping editor**: *Module Settings → Edit mapping* (GM only). JSON override, validated on save,
  with a per-type list of which source is in use and *Load current mapping*. Removing the
  override asks for confirmation.
- **API**: `registerMapping`, `registerAction`, `getMapping`, `getStats` join `isStageActive`
  and `toggleStage`. The API now exists from `init`; `alchemicalReaction.ready` fires at `setup`.
  New hook `alchemicalReaction.mappingChanged`.

## 0.2.0 — Round 2: stage view

- **Stage scenes.** New "Alchemical Reaction stage" fieldset on the Basics tab of the scene
  configuration, saved to `flags.alchemical-reaction.stage`: Stage scene, stage image, fit
  (cover / contain / centre), ambient overlay with blend mode and opacity, title card on/off and
  subtitle. Flag data is read through a DataModel, so bad or missing data falls back to defaults.
- **Background.** The stage shows the stage image if set, otherwise the background of the Level
  this client is viewing (v14 keeps scene art on Levels; the deprecated `Scene#background` shim is
  not used). Images and videos (webm, mp4) are supported; videos play muted and looped.
- **Overlay.** Optional looping video or image over the background, with CSS blend mode and opacity.
- **Title card.** Scene name (navigation name if set) and subtitle fade in and out when the client
  arrives from a different scene. Not shown on world load, on toggling, or on a level change.
- **Crossfade.** Scene, level and stage-option changes crossfade. New world setting
  *Scene crossfade (ms)*, default 800. The new art is loaded before the fade starts (up to 4 s).
- **Stage only in stage scenes.** Non-stage scenes always show normal Foundry, whatever the toggle.
- **Players.** New world settings *Always show the stage to players* (default on) and *Players keep
  the sidebar on the stage* (default off). With the defaults, players in a stage scene see only
  the stage: no scene controls, navigation, hotbar, players list or sidebar.
- Shift + S now tells you when stage view is on but the scene is not a stage scene, and tells a
  player when the GM keeps the stage on.

## 0.1.0 — Round 1: skeleton

- `module.json` for Foundry v14 (`compatibility.minimum` and `verified` set to 14).
- Client setting `stageActive` (hidden) holding this client's stage state.
- Keybinding **Toggle stage view**, default Shift + S, rebindable, available to every user.
- Body class `ar-stage` toggled per client; while on, it hides scene controls, scene
  navigation, the hotbar and the players list. The sidebar stays for now.
- Empty `StageView` layer (frameless ApplicationV2) inserted directly after `#board`, so it
  sits above the canvas and below Foundry's interface and windows.
- Minimal API: `isStageActive()`, `toggleStage([force])`.
- All strings in `lang/en.json` under `ALCHEMICAL_REACTION`; all CSS inside
  `@layer alchemical-reaction`.
