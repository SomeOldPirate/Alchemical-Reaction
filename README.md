# Alchemical Reaction

A Foundry VTT v14 module that gives Foundry a cinematic, theatre-of-the-mind "stage"
presentation, while keeping all of Foundry's automation, systems and modules underneath.

> **Status: round 7 (narrative chat).** Stage scenes, the data mapping, the party strip, moods,
> the GM palette and stage chat work. The final polish comes in round 8.
> See `CHANGELOG.md`.

## Install

In Foundry's **Add-on Modules → Install Module**, paste this manifest URL:

```
https://github.com/SomeOldPirate/Alchemical-Reaction/releases/latest/download/module.json
```

Foundry then offers updates whenever a new release is published. Or copy (or `git clone`) this
folder to `Data/modules/alchemical-reaction/`. Either way, enable **Alchemical Reaction** in a
world's module settings. No build step is needed.

### Publishing a release

Push a tag like `v0.6.0` (matching `version` in `module.json`), or publish a GitHub release
with that tag. The release workflow creates the release if needed, with that version's
CHANGELOG section as its notes, and attaches `module.json` and `alchemical-reaction.zip`, with
the version and download link set from the tag. The manifest URL above then offers it.

Requires Foundry VTT v14.

## Making a stage scene

Open a scene's configuration. On the **Basics** tab, under **Alchemical Reaction stage**:

| Option | What it does |
| --- | --- |
| Stage scene | Show this scene on the stage instead of the canvas. Scenes without it show normal Foundry. |
| Stage image | Image or video (webm, mp4) for the stage. Empty: use the background of the level being viewed. |
| Fit | Cover (fill, crop edges), Contain (whole image, letterboxed) or Centre (actual size). |
| Ambient overlay | Optional looping video or image over the stage image: rain, fog, embers. |
| Overlay blend / opacity | How the overlay mixes in. Screen suits light effects on a dark background. |
| Title card / subtitle | Fade the scene name, and an optional subtitle, in and out when people arrive. |

These are stored in the scene's flags at `flags.alchemical-reaction.stage`.

## Use

- **Shift + S** toggles stage view on and off, for you only. Rebind it under
  *Configure Controls → Alchemical Reaction*. The stage shows only in stage scenes.
- Turning stage view off returns the normal Foundry interface immediately.
- **Shift + M** (GM) opens the mood list; see [Moods](#moods).
- As GM on the stage, the [GM palette](#gm-palette) gives one-click scenes, moods, music and
  party strip changes.

### World settings

| Setting | Default | |
| --- | --- | --- |
| Always show the stage to players | On | Players always see the stage in stage scenes and can't switch it off. |
| Players keep the sidebar on the stage | Off | Let players keep chat and the other sidebar tabs on the stage. |
| Scene crossfade (ms) | 800 | Fade length between scenes and backgrounds. 0 is instant. |

## Party strip

A row of character cards along the bottom of the stage, shown whenever the stage is.

- **Who is on it:** every player-owned actor, by name, with no setup. As GM, drag an actor from
  the Actors directory onto the strip to add it (a ship, a hireling), drag cards to reorder them,
  and right-click a card to remove it or reset the strip. Changes apply to everyone.
- **Each card** shows the portrait, name, optional subtitle and up to four values from the
  mapping, as bars, pips, tracks, numbers or text. Values update live, whatever changed them.
- **Edit in place** (owners and the GM), with no edit mode and no save button:
  - click a value and type; **Enter** or clicking away saves, **Escape** cancels;
  - **mouse wheel** over a value, or the small **− / +** buttons, nudge it;
  - with a value focused (Tab to it), **+ / −** or the arrow keys nudge it;
  - click a box on a track or pips to set the value there; click the last filled box to clear it.
  Nudges show at once and save after a short pause, so a fast wheel spin is one update.
  Changed values pulse briefly.
- **Hover** a card to see every mapped value; **click the portrait** to open the system's own sheet.
- **Action buttons** (rolls) appear on cards you own, if the mapping defines them.
- **Collapse** to portraits only with the chevron at the end of the strip, or a keybinding you
  set under *Configure Controls → Alchemical Reaction*. This is per user.

## Moods

A mood is a saved bundle of atmosphere: art, overlay, colour grade, music and an optional title
card. As GM, open the mood list with **Shift + M** or the masks button in the token controls.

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
  (warm, cold, night, sepia, noir, blood, dream). The grade fades with the crossfade setting.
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
  collapsed state are remembered per user. Panels open towards the middle of the screen.
- Long lists get a **filter** box. **Escape** closes the open panel.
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

## Data mapping

The party strip (next round) reads actors through a **mapping**: which values to show and how
to draw them. The module never hard-codes a system. It uses the first of these that has an
entry for the actor's type:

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
  "system": "gumshoe",
  "actorTypes": {
    "character": {
      "portrait": "img",
      "subtitle": "system.occupation",
      "stats": [
        { "label": "Health",    "value": "system.health.value",    "max": "system.health.max",    "display": "bar" },
        { "label": "Stability", "value": "system.stability.value", "max": "system.stability.max", "display": "bar" },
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

- Each action has a `label`, an optional `icon` (`fa-dice` or `fa-solid fa-dice`) and exactly
  one target:
  - `"function": "rollTest"`: calls `actor.rollTest(...args)`. A path such as `"skills.roll"` works too. Optional `"args": [...]`.
  - `"uuid": "Macro.abc123"`: runs that macro, with `actor` and `event` in its scope.
  - `"callback": "my-id"`: calls a function registered with `api.registerAction`.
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
Hooks.once("alchemicalReaction.ready", api => {
  api.registerMapping("my-system", { actorTypes: { character: { stats: [ /* … */ ] } } });
  api.registerAction("my-system.roll", (actor, { event, action }) => actor.roll());
});

const api = game.modules.get("alchemical-reaction").api;
api.getMapping(actor);   // the resolved mapping for this actor, with its source
api.getStats(actor);     // the mapped values read from this actor (invalid ones: valid: false)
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
| `getMapping(actor)` | Resolve the mapping in use for an actor. |
| `getStats(actor)` | Read the mapped portrait, subtitle and values from an actor. Never throws. |

The hook `alchemicalReaction.mappingChanged` fires when a mapping is registered or the world
override changes.

