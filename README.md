# Alchemical Reaction

A Foundry VTT v14 module that gives Foundry a cinematic, theatre-of-the-mind **stage**: full-screen
scene art, a live party strip, one-click moods, a GM palette and chat restyled for the stage. All
of Foundry's own automation, systems and modules keep working underneath, and turning the stage
off returns stock Foundry at once.

> **Status: 0.8.0, feature-complete for version 1.** Waiting on the live-world checklist below
> before 1.0.0. See `CHANGELOG.md`.

- [Install](#install)
- [Stage scenes](#stage-scenes)
- [Using the stage](#using-the-stage)
- [Party strip](#party-strip)
- [Moods](#moods)
- [GM palette](#gm-palette)
- [Chat on the stage](#chat-on-the-stage)
- [Themes](#themes)
- [Data mapping](#data-mapping)
- [API](#api) and [supporting Alchemical Reaction in a system](#supporting-alchemical-reaction-in-a-system)
- [Compatibility checklist](#compatibility-checklist)

## Install

In Foundry's **Add-on Modules → Install Module**, paste this manifest URL:

```
https://github.com/SomeOldPirate/Alchemical-Reaction/releases/latest/download/module.json
```

Foundry then offers updates whenever a new release is published. Or copy (or `git clone`) this
folder to `Data/modules/alchemical-reaction/`. Either way, enable **Alchemical Reaction** in a
world's module settings. No build step is needed. Requires Foundry VTT v14.

### Publishing a release

Push a tag like `v0.8.0` (matching `version` in `module.json`), or publish a GitHub release with
that tag. The release workflow creates the release if needed, with that version's CHANGELOG
section as its notes, and attaches `module.json` and `alchemical-reaction.zip`, with the version
and download link set from the tag. The manifest URL above then offers it.

## Stage scenes

Open a scene's configuration. On the **Basics** tab, under **Alchemical Reaction stage**:

| Option | What it does |
| --- | --- |
| Stage scene | Show this scene on the stage instead of the canvas. Scenes without it show normal Foundry. |
| Stage image | Image or video (webm, mp4) for the stage. Empty: the background of the level being viewed. |
| Fit | Cover (fill, crop edges), Contain (whole image, letterboxed) or Centre (actual size). |
| Ambient overlay | Optional looping video or image over the stage image: rain, fog, embers. |
| Overlay blend / opacity | How the overlay mixes in. Screen suits light effects on a dark background. |
| Title card / subtitle | Fade the scene name, and an optional subtitle, in and out when people arrive. |

These are stored in the scene's flags at `flags.alchemical-reaction.stage`. Scene changes
crossfade; the canvas underneath is never changed.

## Using the stage

| Key | |
| --- | --- |
| **Shift + S** | Stage view on or off, for you only. The stage shows only in stage scenes. |
| **Shift + M** | (GM) The mood list. |
| *unbound* | Collapse or expand the party strip. |

Rebind any of these under *Configure Controls → Alchemical Reaction*. On the stage, the map
controls, scene navigation, hotbar and player list are hidden; players also lose the sidebar
unless the GM allows it.

### Settings

| Setting | Who | Default | |
| --- | --- | --- | --- |
| Always show the stage to players | World | On | Players always see the stage in stage scenes and can't switch it off. |
| Players keep the sidebar on the stage | World | Off | Let players keep chat and the other sidebar tabs on the stage. |
| Scene crossfade (ms) | World | 800 | Fade length between scenes, backgrounds and moods. 0 is instant. |
| Chat on the stage | Each user | Fading | Fading messages, a translucent panel, or off. See [Chat](#chat-on-the-stage). |
| Stage theme | World (GM) | Matches the system | Colours and fonts. See [Themes](#themes). |
| Party strip mapping | World (GM) | — | Which actor values the strip shows. See [Data mapping](#data-mapping). |

## Party strip

A row of character cards along the bottom of the stage, shown whenever the stage is.

- **Who is on it:** every player-owned actor, by name, with no setup. As GM, drag an actor from
  the Actors directory onto the strip to add it (a ship, a hireling), drag cards to reorder them,
  and right-click a card to remove it or reset the strip. The GM palette does the same in one
  click. Changes apply to everyone.
- **Each card** shows the portrait, name, optional subtitle and up to four values from the
  mapping, as bars, pips, tracks, numbers or text. Values update live, whatever changed them.
- **Edit in place** (owners and the GM), with no edit mode and no save button:
  - click a value and type; **Enter** or clicking away saves, **Escape** cancels;
  - **mouse wheel** over a value, or the small **− / +** buttons, nudge it;
  - with a value focused (Tab to it), **+ / −** or the arrow keys nudge it, **Enter** types;
  - click a box on a track or pips to set the value there; click the last filled box to clear it.

  Nudges show at once and save after a short pause, so a fast wheel spin is one update. Changed
  values pulse briefly.
- **Hover** a card (or Tab into it) to see every mapped value; **click the portrait** to open the
  system's own sheet.
- **Action buttons** (rolls) appear on cards you own, if the mapping defines them.
- **Collapse** to portraits only with the chevron at the end of the strip. This is per user.

## Moods

A mood is a saved bundle of atmosphere: art, overlay, colour grade, music and an optional title
card. As GM, open the mood list with **Shift + M**, the masks button in the token controls, or
the GM palette.

- **Apply:** click a mood's name. Every client crossfades to it; its music starts, and with *Stop
  other music* ticked every other playlist and track fades out. The active mood is outlined.
- **Save current:** one click saves what the stage shows now, with the playing playlist (or
  track, if exactly one is playing), as a new mood for this scene, and makes it active. Rename
  it in its editor.
- **New** makes an empty mood for this scene and opens it. **Clear** goes back to the scene's
  own look; the music keeps playing.
- **Edit** (pen) opens the mood. Every change saves as you make it; while the mood is active the
  stage follows your edits live. Empty parts leave the scene's own settings: no image keeps the
  scene's image, and the overlay can be kept, removed or replaced.
- **Colour grade:** brightness, contrast, saturation, hue shift and a tint colour, with presets
  (warm, cold, night, sepia, noir, blood, dream). The grade fades with the crossfade and only
  ever affects the art, never the interface.
- **Delete** (bin) asks first. A deleted active mood is cleared.

Moods are listed under the scene they were saved for, then moods for any scene, then other
scenes; any mood can be applied anywhere. A mood stays with the scene it was applied in:
leaving the scene shows the next scene's own look, and coming back shows the mood again.

## GM palette

A small floating toolbar, shown only to the GM and only on the stage.

| Button | Panel |
| --- | --- |
| Scenes | Navigation scenes in their order, then the rest. Click a scene to move everyone there; the eye views it yourself only. Stage scenes are marked. |
| Moods | Moods for this scene and for any scene. Click to apply; **Save current** and **Clear** at the top; the full mood list at the bottom. |
| Music | Every playlist. Click to play or stop it; the arrow shows its tracks, and a click plays or stops one. **Stop all** at the top. |
| Party strip | Who is on the strip, with × to remove, and every other actor, one click to add. The strip's portraits-only toggle is at the top. |
| Exit | Leave stage view (Shift + S comes back). |

- **Drag** the grip to move the palette; the chevron collapses it to a stub. Its position and
  collapsed state are remembered per user, across browsers. Panels open towards the middle of
  the screen.
- Long lists get a **filter** box. **Escape** closes the open panel and returns focus to its
  button.
- Every panel follows changes made anywhere else (the sidebar, another GM, a macro) while open.

## Chat on the stage

Chat is restyled for the stage, not replaced: Foundry's own chat log is untouched, and
everything (commands, whispers, modules that add to chat) works exactly as before.

Each user picks how chat looks for them on the stage, under *Configure Settings → Alchemical
Reaction → Chat on the stage*:

| Mode | |
| --- | --- |
| Messages over the stage that fade away (default) | New messages appear at the lower left and fade after about 12 seconds. Hovering them pauses the fade. |
| A translucent chat panel | Recent history in a see-through panel, newest at the bottom. |
| Off | Foundry's own chat only. |

- **Rolls** show as a compact card: who rolled, the flavour, the formula and the **total**, large.
  A single die's highest or lowest result is coloured. **Click the card** for the full roll
  card underneath; click again to fold it away. Blind rolls show "?" to players.
- Messages are drawn by Foundry itself (`ChatMessage#renderHTML`), so content that other
  modules add to messages appears here too. Buttons that a system wires up only inside the
  sidebar chat log may not respond on the stage; use the sidebar for those.
- With **Dice So Nice**, a roll's result waits until the 3D dice have landed.
- **Players without the sidebar** get a message box under the chat: Enter sends (through
  Foundry's own chat, so `/r`, `/w` and the rest work), Shift + Enter starts a new line.
- Foundry's own floating chat cards are hidden on the stage while stage chat is on, so
  messages do not show twice.

## Themes

The stage, party strip, chat and GM palette share one theme: colours, fonts and corner rounding.
Mood grading never touches it, and title cards always stay light over the art.

- **Matches the system** (default): systems with a theme bundled here or registered through
  the API get it automatically. Bundled, each in the system's own fonts:
  - **GUMSHOE**: amber on dark neutrals.
  - **Between the Devil & the Deep**: tarred wood, parchment and brass.
  - **CBR+PNK**: black on yellow, like its sheets; it switches to yellow on black when the
    system's own theme setting is on Night.
  - **Blades in the Dark** (Duskwall): soot and ash, blood-red stress, electroplasm-blue marks.
  - **Vaesen**: the sheets' sepia ink and pale paper, turned dark for the stage.

  Other systems get the default.
- **Alchemical Reaction default**: dark glass with a warm gold accent.
- **Your own changes** on top of either: accent colour, heading font, text font (any font
  Foundry knows, including the system's own) and corner rounding. *Module Settings →
  Alchemical Reaction → Choose theme*. The window shows a live preview, the stage behind it
  changes as you go, and *Clear my changes* goes back to the base theme.

The theme is one `<style>` element inside the module's CSS layer, targeting only the module's
own elements, and it is removed whenever the stage is off.

## Data mapping

The party strip reads actors through a **mapping**: which values to show and how to draw them.
The module never hard-codes a system. It uses the first of these that has an entry for the
actor's type:

1. **World override**: your own mapping for this world, under *Module Settings → Alchemical
   Reaction → Edit mapping*. The editor lists which source each actor type uses now, and
   *Load current mapping* fills in that mapping as a starting point.
2. **Registered**: supplied by the system or another module through the API.
3. **Bundled**: shipped with this module, in `scripts/mapping/bundled/`. These are also the
   reference examples of hand-written mappings:
   - **GUMSHOE** (`investigator`): PCs show Health and Stability as bars and Hit Threshold;
     NPCs show Health and Hit Threshold.
   - **Between the Devil & the Deep** (`bdnd`): captains show Health Risk and Stability Risk as
     tracks (they fill up towards Taken Out), Booty and Coin, with Ability, Stability and Clutch
     Test buttons; NPCs show the two Risk tracks and the same tests; ships show Hands, Cannons,
     Provisions and Booty, with the ship's class as the subtitle.
   - **CBR+PNK** (`cbrpnk-mk2`): runners show Stress (a track), Harm (filled harm slots, out
     of five), Debt and Cred, with their handle as the subtitle and Action Roll, Resist,
     Flashback and Take a Breather buttons; hunters show Threat; tracks show their progress.
   - **Blades in the Dark** (`duskwall`): scoundrels show Stress, Trauma, Harm (filled harm
     slots, out of six) and Coin, with Action Roll and Resist buttons; crews show Tier, Rep,
     Heat, Wanted and Coin, with an Engagement Roll button; factions show Tier and Status;
     clocks show their segments.
   - **Vaesen** (`vaesen`): player characters show Physical and Mental conditions (boxes
     ticked, Broken included, out of four), Experience and Resources; NPCs show their two
     condition tracks; headquarters show Development Points. Vaesen rolls open from its sheets,
     so there are no roll buttons; click a portrait for the sheet. Vaesen creatures use the
     automatic mapping.
4. **Automatic**: built from the system's trackable attributes, the same list Foundry offers
   for token bars, read from the actor itself (so systems with dynamic attributes work) and
   from its type if the actor gives nothing. Value + max pairs become bars, single values become
   numbers; the first four are shown. No setup needed.

**GUMSHOE settings with Sanity (or another resource):** add it with a world override. Click
*Load current mapping* and add to the `pc` stats:
`{ "label": "Sanity", "value": "system.resources.sanity.value", "max": "system.resources.sanity.max", "display": "bar" }`

### Writing a mapping

```json
{
  "system": "my-system",
  "actorTypes": {
    "character": {
      "portrait": "img",
      "subtitle": "system.occupation",
      "stats": [
        { "label": "Health",    "value": "system.health.value",    "max": "system.health.max",    "display": "bar" },
        { "label": "Stability", "value": "system.stability.value", "max": "system.stability.max", "display": "bar" },
        { "label": "Stress",    "value": "system.stress.value",    "max": 9,                      "display": "track" },
        { "label": "Sanity",    "value": "system.sanity.value",    "display": "number" }
      ],
      "actions": [
        { "label": "Roll", "icon": "fa-dice", "function": "rollTest" }
      ]
    }
  }
}
```

- `actorTypes` is keyed by actor type. A `"*"` entry covers every type without its own entry.
- `system` is optional in a world override; if it names a different system, the override is ignored.
- `portrait` (default `"img"`) and `subtitle` are dot paths into the actor.
- Each stat has:

| Key | | |
| --- | --- | --- |
| `label` | required | Plain text or a localisation key. |
| `value` | required | Dot path, e.g. `system.health.value`. |
| `max`, `min` | optional | Dot path or a number. `bar`, `pips` and `track` need a `max`. |
| `display` | optional | `bar`, `pips`, `number`, `text` or `track` (a row of boxes). Default: `bar` if there is a `max`, else `number`. |
| `editable` | optional | Default `true` (for owners and the GM). Set `false` for derived values. |
| `step` | optional | How much the mouse wheel and + / − change the value. Default 1. |
| `count` | optional | `true` to show how many slots are filled instead of a number. See below. |

- **Counted stats.** Some systems keep harm or conditions as a row of text boxes or
  checkboxes, not a number. With `"count": true`, `value` may be one dot path or a list of
  them, each leading to an array, an object or a single value. Every entry is a slot; a slot
  is filled if it holds text, `true` or a number other than 0. The stat shows the number of
  filled slots, and `max` defaults to the number of slots. Counted stats can't be edited
  from the strip (what goes in a slot belongs on the sheet), and can't use `text`.

  ```json
  { "label": "Harm", "value": ["system.harm.level1", "system.harm.level2"], "count": true, "display": "pips" }
  ```

- Each action has a `label`, an optional `icon` (`fa-dice` or `fa-solid fa-dice`) and exactly
  one target:
  - `"function": "rollTest"`: calls `actor.rollTest(...args)`. A path such as `"skills.roll"` works too. Optional `"args": [...]`.
  - `"uuid": "Macro.abc123"`: runs that macro, with `actor` and `event` in its scope.
  - `"callback": "my-id"`: calls a function registered with `api.registerAction`.
  - `"api": "game.mysystem.roll.action"`: calls a function the system puts under `game`,
    as `fn(actor, ...args)`, with its parent object as `this`. Use it for a system roll API
    that takes the actor first. Only paths under `game.` are accepted.
  - The shorthand `"macro"` is also accepted: `"actor.rollTest"` is a function, a UUID
    containing `Macro.` is a macro, anything else is a callback.
- Mistakes never break the module. Bad entries are dropped or fixed, with a warning in the
  console (and in the editor). A path that doesn't exist on an actor shows as a dash, and
  is logged once.

## API

Available from `init` at `game.modules.get("alchemical-reaction").api`. The hook
`alchemicalReaction.ready` fires at `setup` (after every module's `init`) with the API as
its argument, so it is the safe place to register.

```js
const api = game.modules.get("alchemical-reaction").api;
api.getMapping(actor);   // the resolved mapping for this actor, with its source
api.getStats(actor);     // the mapped values read from this actor (invalid ones: valid: false)
api.getTheme();          // the theme in use: base, tokens, variants and the GM's overrides
api.isStageActive();     // this client's own stage toggle
api.toggleStage();       // toggle; or toggleStage(true) / toggleStage(false)

// Moods (applying, clearing and saving are GM only)
api.moods.list();            // every mood, as plain objects
api.moods.apply("Storm");    // by id or name
api.moods.clear();
api.moods.saveCurrent();
api.moods.open();            // the mood list
```

| Member | |
| --- | --- |
| `registerMapping(systemId, mapping)` | Add or replace a system's mapping. Returns `false` if nothing usable was in it. |
| `registerAction(id, fn)` | Register a named callback, called as `fn(actor, { event, action })`. |
| `registerTheme(systemId, theme)` | Add or replace a system's stage theme. Returns `false` if nothing usable was in it. |
| `getMapping(actor)` | Resolve the mapping in use for an actor. |
| `getStats(actor)` | Read the mapped portrait, subtitle and values from an actor. Never throws. |
| `getTheme()` | The theme in use. |

The hook `alchemicalReaction.mappingChanged` fires when a mapping is registered or the world
override changes.

### Supporting Alchemical Reaction in a system

A system (or a module for it) can ship its own mapping and theme, so the stage fits it with no
setup. Both are plain data; nothing breaks if Alchemical Reaction is not installed.

```js
Hooks.once("alchemicalReaction.ready", api => {
  api.registerMapping("my-system", {
    actorTypes: {
      character: {
        subtitle: "system.playbook",
        stats: [
          { label: "MYSYS.Stress", value: "system.stress.value", max: 9, display: "track" },
          { label: "MYSYS.Coin", value: "system.coin", display: "number" }
        ],
        actions: [{ label: "MYSYS.Roll", icon: "fa-dice", callback: "my-system.roll" }]
      }
    }
  });
  api.registerAction("my-system.roll", actor => game.mySystem.roll(actor));

  api.registerTheme("my-system", {
    label: "My System",
    tokens: {
      accent: "#ffe600",
      surface: "rgb(16 16 18 / 0.85)",
      text: "#f0ead0",
      fontDisplay: "\"Orbitron\", sans-serif",   // a font the system already loads
      radius: "0"
    },
    // Optional: different values while <body> has a class, e.g. the system's own night mode.
    variants: { "my-night-mode": { accent: "#00e5ff" } }
  });
});
```

Theme tokens (all optional; anything left out keeps the default):

| Token | Used for |
| --- | --- |
| `stageBg` | Behind the art, where it doesn't fill the screen. |
| `surface`, `surfaceStrong`, `surfaceSoft` | Cards; toolbars and pop-up panels; large see-through panels. |
| `border`, `hover` | Outlines; hovered buttons. |
| `text`, `muted` | Text; secondary text. |
| `accent` | Highlights, filled boxes, active choices. |
| `track`, `fill` | Empty and filled parts of bars. |
| `good`, `bad` | A die's highest and lowest result; negative values. |
| `titleText` | Title cards (always over the art). |
| `fontDisplay`, `fontBody` | Names, headings and totals; everything else. CSS `font-family` values. |
| `radius` | Corner rounding, e.g. `"6px"` or `"0"`. |

Colours are any CSS colour. Each value is checked; one that isn't valid is dropped with a
console warning, and the rest still apply.

## Compatibility checklist

Foundry can't run where this module is built, so each release is checked by hand in a live v14
world. Copy this list into the release's notes and tick it off.

**Worlds**

- [ ] **Simple Worldbuilding**: the automatic mapping shows something sensible with almost no
  trackable data.
- [ ] **D&D 5e**: a large system with many modules around it; strip, rolls and chat behave.
- [ ] **GUMSHOE**: bundled mapping and theme; Health and Stability edits sync with the sheet.
- [ ] **Between the Devil & the Deep**: bundled mapping and theme; Risk tracks and tests.
- [ ] **CBR+PNK**: bundled mapping and theme, day and Night; harm count follows the sheet;
  the four roll buttons open the system's own rolls.
- [ ] **Blades in the Dark (Duskwall)**: scoundrel, crew, faction and clock cards; Stress and
  Coin edits sync; Action, Resist and Engagement buttons work.
- [ ] **Vaesen**: conditions count up as boxes are ticked on the sheet; NPC tracks; theme fonts
  (Acme, Libertine) load.

**Modules alongside**

- [ ] **Dice So Nice**: 3D dice render above the stage; roll totals wait for them.
- [ ] **A full UI theme** (e.g. Dorako UI): the stage is still readable. Note clashes; don't
  fix their styles.
- [ ] **A chat enhancer** (e.g. Monk's): chat works with the stage off; no duplicate messages
  on the stage.
- [ ] **A module that adds sidebar tabs**: the tabs come back correctly when the stage is off.

**Every release**

- [ ] No console errors or deprecation warnings on load, with the module alone and alongside
  the modules above.
- [ ] Turn the stage on and off ten times (Shift + S, quickly too): no leftover styling or
  elements.
- [ ] Edit a value on the strip as a player and as the GM; it saves and syncs to a second client.
- [ ] Apply a mood; a second client crossfades to it, with its music and title card.
- [ ] Switch scenes from the GM palette; players follow, with the title card.
- [ ] Roll as a player on the stage; the compact card shows, and the full card opens.
- [ ] Change the theme; the stage, strip, chat and palette all follow.
- [ ] Disable the module and reload: the world looks exactly like stock Foundry.

### Known limits

- Buttons that a system wires up only inside the sidebar chat log may not work on the stage
  chat; use the sidebar for those.
- The party strip, chat and palette sit between the stage and Foundry's own interface. If a
  UI module puts something large over the lower part of the screen, it may cover them.
- Fonts in themes must already be loaded (by Foundry or the system); the module bundles none.
