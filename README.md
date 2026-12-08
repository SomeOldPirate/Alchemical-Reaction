# Alchemical Reaction

A Foundry VTT v14 module that gives Foundry a cinematic, theatre-of-the-mind "stage"
presentation, while keeping all of Foundry's automation, systems and modules underneath.

> **Status: round 2 (stage view).** Stage scenes, backgrounds, overlays, title cards and
> crossfades work. The party strip, moods, GM palette and narrative chat come in later rounds.
> See `CHANGELOG.md`.

## Install

Copy (or `git clone`) this folder to `Data/modules/alchemical-reaction/`, then enable
**Alchemical Reaction** in a world's module settings. No build step is needed.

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

### World settings

| Setting | Default | |
| --- | --- | --- |
| Always show the stage to players | On | Players always see the stage in stage scenes and can't switch it off. |
| Players keep the sidebar on the stage | Off | Let players keep chat and the other sidebar tabs on the stage. |
| Scene crossfade (ms) | 800 | Fade length between scenes and backgrounds. 0 is instant. |

## API (so far)

```js
const api = game.modules.get("alchemical-reaction").api;
api.isStageActive();   // this client's own toggle
api.toggleStage();     // toggle; or toggleStage(true) / toggleStage(false)
```

Moods and mappings will be documented here as they are built.
