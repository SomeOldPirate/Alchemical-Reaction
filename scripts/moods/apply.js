import { MODULE_ID, SETTINGS } from "../constants.js";
import { StageSceneData } from "../scene-flags.js";
import { NEUTRAL_GRADE, createMood, findMood, getActiveMood, getMoods } from "./data.js";

const L = "ALCHEMICAL_REACTION.Mood";

/**
 * Apply a mood to the scene the GM is viewing. Every client follows the active-mood world
 * setting and crossfades to it; the music is started here, once, through core Playlist
 * documents (which every client then plays, with the playlist's or sound's own fade).
 * @param {object|string} moodOrId  A mood, or its id or name.
 */
export async function applyMood(moodOrId) {
  if ( !game.user.isGM ) return;
  const mood = (typeof moodOrId === "object") ? moodOrId : findMood(moodOrId);
  const scene = game.scenes.viewed;
  if ( !mood || !scene ) return;
  await game.settings.set(MODULE_ID, SETTINGS.ACTIVE_MOOD, { moodId: mood.id, sceneId: scene.id, at: Date.now() });
  await playMoodAudio(mood);
}

/** Back to the scene's own look. Music keeps playing. */
export async function clearMood() {
  if ( !game.user.isGM ) return;
  await game.settings.set(MODULE_ID, SETTINGS.ACTIVE_MOOD, { moodId: null, sceneId: null });
}

/**
 * Start a mood's playlist or track. With "stop others", every other playing playlist (and
 * every other track in the same playlist, for a single track) is stopped; core fades them out.
 */
async function playMoodAudio(mood) {
  const { playlist: playlistId, sound: soundId, stopOthers } = mood.audio;
  const playlist = playlistId ? game.playlists.get(playlistId) : null;
  if ( !playlist ) {
    if ( playlistId ) ui.notifications.warn(game.i18n.format(`${L}.MissingPlaylist`, { mood: mood.name }));
    return;
  }
  const sound = soundId ? playlist.sounds.get(soundId) : null;
  if ( soundId && !sound ) ui.notifications.warn(game.i18n.format(`${L}.MissingSound`, { mood: mood.name }));

  try {
    if ( stopOthers ) {
      for ( const other of game.playlists.playing ) {
        if ( other.id !== playlist.id ) await other.stopAll();
      }
      if ( sound ) {
        for ( const s of playlist.sounds ) {
          if ( s.playing && (s.id !== sound.id) ) await playlist.stopSound(s);
        }
      }
    }
    if ( sound ) {
      if ( !sound.playing ) await playlist.playSound(sound);
    }
    else if ( !playlist.playing ) await playlist.playAll();
  } catch(err) {
    console.error(`${MODULE_ID} | Could not start the music for mood "${mood.name}".`, err);
  }
}

/**
 * Save what the stage shows now as a new mood for this scene, and make it the active mood.
 * One click: the name can be changed afterwards in the mood manager.
 * @returns {Promise<object|null>}  The new mood.
 */
export async function saveCurrentAsMood() {
  if ( !game.user.isGM ) return null;
  const scene = game.scenes.viewed;
  if ( !scene ) return null;
  const sceneData = StageSceneData.fromScene(scene);
  const active = getActiveMood(scene);
  const state = moodStateFor(scene, sceneData, active);

  // Music: the first playing playlist, narrowed to its track if exactly one is playing.
  const playing = game.playlists.playing[0] ?? null;
  const playingSounds = playing ? playing.sounds.filter(s => s.playing) : [];

  const sceneName = scene.navName || scene.name;
  const count = getMoods().filter(m => m.scene === scene.id).length;
  const mood = await createMood({
    name: game.i18n.format(`${L}.SavedName`, { scene: sceneName, n: count + 1 }),
    scene: scene.id,
    background: { src: state.background.src, fit: state.background.fit },
    overlay: state.overlay
      ? { mode: "set", src: state.overlay.src, blend: state.overlay.blend, opacity: state.overlay.opacity }
      : { mode: "none" },
    audio: {
      playlist: playing?.id ?? null,
      sound: (playingSounds.length === 1) ? playingSounds[0].id : null,
      stopOthers: true
    },
    grade: foundry.utils.deepClone(active?.grade ?? NEUTRAL_GRADE)
  });
  await game.settings.set(MODULE_ID, SETTINGS.ACTIVE_MOOD, { moodId: mood.id, sceneId: scene.id, at: Date.now() });
  ui.notifications.info(game.i18n.format(`${L}.Saved`, { name: mood.name }));
  return mood;
}

/* -------------------------------------------- */
/*  Combining a scene and a mood                */
/* -------------------------------------------- */

/**
 * Work out the art, overlay, grade and title for a scene with an optional mood on top.
 * Mood parts that are empty leave the scene's own settings.
 * @param {Scene} scene
 * @param {StageSceneData} sceneData  The scene's stage flags.
 * @param {object|null} mood
 * @param {object} [level]  The Level to take the default background from.
 */
export function moodStateFor(scene, sceneData, mood, level = null) {
  level ??= ((canvas?.scene?.id === scene.id) ? canvas.level : null) ?? scene.initialLevel ?? null;
  const color = level?.background?.color;

  const background = {
    src: mood?.background.src || sceneData.background || level?.background?.src || null,
    color: (typeof color === "string") ? color : (color?.css ?? null),
    fit: mood?.background.fit || sceneData.fit
  };

  let overlay = sceneData.overlay.src
    ? { src: sceneData.overlay.src, blend: sceneData.overlay.blend, opacity: sceneData.overlay.opacity }
    : null;
  if ( mood?.overlay.mode === "none" ) overlay = null;
  else if ( (mood?.overlay.mode === "set") && mood.overlay.src ) {
    overlay = { src: mood.overlay.src, blend: mood.overlay.blend, opacity: mood.overlay.opacity };
  }

  const g = mood?.grade ?? NEUTRAL_GRADE;
  const tint = g.tint ? ((typeof g.tint === "string") ? g.tint : (g.tint.css ?? String(g.tint))) : null;
  const grade = { ...g, tint };

  const title = sceneData.title.enabled
    ? { name: scene.navName || scene.name, subtitle: sceneData.title.subtitle }
    : null;
  const moodTitle = mood?.title.enabled
    ? { name: mood.title.text || scene.navName || scene.name, subtitle: mood.title.subtitle }
    : null;

  return { background, overlay, grade, title, moodTitle };
}
