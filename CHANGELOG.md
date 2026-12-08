# Changelog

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
