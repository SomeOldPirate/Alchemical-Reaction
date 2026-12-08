# Alchemical Reaction

A Foundry VTT v14 module that gives Foundry a cinematic, theatre-of-the-mind "stage"
presentation, while keeping all of Foundry's automation, systems and modules underneath.

> **Status: round 1 (skeleton).** Stage view can be switched on and off; the stage itself is
> still an empty layer. See `CHANGELOG.md` for what each round adds.

## Install

Copy (or `git clone`) this folder to `Data/modules/alchemical-reaction/`, then enable
**Alchemical Reaction** in a world's module settings. No build step is needed.

Requires Foundry VTT v14.

## Use

- **Shift + S** toggles stage view on and off, for you only. Rebind it under
  *Configure Controls → Alchemical Reaction*.
- Turning stage view off returns the normal Foundry interface immediately.

## API (so far)

```js
const api = game.modules.get("alchemical-reaction").api;
api.isStageActive();   // true / false for this client
api.toggleStage();     // toggle; or toggleStage(true) / toggleStage(false)
```

Scene flags, moods and mappings will be documented here as they are built.
