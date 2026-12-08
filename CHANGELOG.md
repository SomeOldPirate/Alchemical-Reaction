# Changelog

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
