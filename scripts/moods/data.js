import { MODULE_ID, SETTINGS, getSetting } from "../constants.js";

const L = "ALCHEMICAL_REACTION.Mood";

/** CSS blend modes offered for a mood's overlay (same list as scene overlays). */
export const BLEND_MODES = ["normal", "screen", "lighten", "overlay", "soft-light", "multiply", "darken", "color-dodge"];

/** A neutral colour grade: no change to the stage. */
export const NEUTRAL_GRADE = Object.freeze({
  brightness: 1, contrast: 1, saturation: 1, hue: 0, tint: null, tintStrength: 0
});

/** Ready-made grades for the mood editor. */
export const GRADE_PRESETS = Object.freeze({
  neutral: NEUTRAL_GRADE,
  warm: { brightness: 1.05, contrast: 1.05, saturation: 1.15, hue: -8, tint: "#ff9a3c", tintStrength: 0.15 },
  cold: { brightness: 0.95, contrast: 1.05, saturation: 0.8, hue: 10, tint: "#5aa0ff", tintStrength: 0.2 },
  night: { brightness: 0.6, contrast: 1.15, saturation: 0.55, hue: 15, tint: "#2b3d7a", tintStrength: 0.35 },
  sepia: { brightness: 1, contrast: 0.95, saturation: 0.5, hue: 0, tint: "#a7783e", tintStrength: 0.45 },
  noir: { brightness: 0.9, contrast: 1.35, saturation: 0, hue: 0, tint: null, tintStrength: 0 },
  blood: { brightness: 0.85, contrast: 1.2, saturation: 1.1, hue: 0, tint: "#b0141c", tintStrength: 0.35 },
  dream: { brightness: 1.1, contrast: 0.85, saturation: 1.3, hue: 25, tint: "#c58cff", tintStrength: 0.2 }
});

/**
 * One mood: a saved bundle of atmosphere. Every part is optional; an empty part leaves the
 * scene's own setting alone.
 */
export class MoodData extends foundry.abstract.DataModel {
  static defineSchema() {
    const fields = foundry.data.fields;
    const media = () => new fields.FilePathField({
      categories: ["IMAGE", "VIDEO"], required: false, blank: true, nullable: true, initial: null
    });
    const ratio = (initial, max = 2) => new fields.NumberField({
      required: true, nullable: false, min: 0, max, step: 0.05, initial
    });
    return {
      id: new fields.StringField({ required: true, blank: false, initial: () => foundry.utils.randomID() }),
      name: new fields.StringField({ required: true, blank: false, initial: () => game.i18n.localize(`${L}.DefaultName`) }),
      scene: new fields.StringField({ required: false, blank: true, nullable: true, initial: null }),
      background: new fields.SchemaField({
        src: media(),
        fit: new fields.StringField({
          required: true, blank: true, initial: "",
          choices: { "": `${L}.Fit.Scene`, cover: "ALCHEMICAL_REACTION.SceneConfig.Fit.Cover",
            contain: "ALCHEMICAL_REACTION.SceneConfig.Fit.Contain", center: "ALCHEMICAL_REACTION.SceneConfig.Fit.Center" }
        })
      }),
      overlay: new fields.SchemaField({
        mode: new fields.StringField({
          required: true, blank: false, initial: "keep",
          choices: { keep: `${L}.Overlay.Keep`, none: `${L}.Overlay.None`, set: `${L}.Overlay.Set` }
        }),
        src: media(),
        blend: new fields.StringField({
          required: true, blank: false, initial: "screen",
          choices: Object.fromEntries(BLEND_MODES.map(m => [m, `ALCHEMICAL_REACTION.SceneConfig.Blend.${m}`]))
        }),
        opacity: new fields.AlphaField({ initial: 0.6 })
      }),
      audio: new fields.SchemaField({
        playlist: new fields.StringField({ required: false, blank: true, nullable: true, initial: null }),
        sound: new fields.StringField({ required: false, blank: true, nullable: true, initial: null }),
        stopOthers: new fields.BooleanField({ initial: true })
      }),
      title: new fields.SchemaField({
        enabled: new fields.BooleanField({ initial: false }),
        text: new fields.StringField({ required: false, blank: true, initial: "" }),
        subtitle: new fields.StringField({ required: false, blank: true, initial: "" })
      }),
      grade: new fields.SchemaField({
        brightness: ratio(1),
        contrast: ratio(1),
        saturation: ratio(1),
        hue: new fields.NumberField({ required: true, nullable: false, min: -180, max: 180, step: 5, initial: 0 }),
        tint: new fields.ColorField({ required: false, nullable: true, initial: null }),
        tintStrength: new fields.AlphaField({ initial: 0 })
      })
    };
  }
}

/**
 * The world's mood library, stored as one world setting. A DataModel so it validates on
 * every write and can migrate later.
 */
export class MoodLibrary extends foundry.abstract.DataModel {
  static defineSchema() {
    const fields = foundry.data.fields;
    return {
      moods: new fields.ArrayField(new fields.SchemaField(MoodData.defineSchema()))
    };
  }
}

/* -------------------------------------------- */
/*  Reading                                     */
/* -------------------------------------------- */

/** Every mood in the world, as plain objects. */
export function getMoods() {
  const library = getSetting(SETTINGS.MOODS);
  // The stored source: plain JSON (colours as "#rrggbb" strings), safe to clone and re-save.
  const source = (typeof library?.toObject === "function") ? library.toObject() : library;
  return Array.isArray(source?.moods) ? source.moods : [];
}

export function getMood(id) {
  return getMoods().find(m => m.id === id) ?? null;
}

/** Find a mood by id or, failing that, by name (case-insensitive). */
export function findMood(idOrName) {
  const moods = getMoods();
  const lower = String(idOrName).toLowerCase();
  return moods.find(m => m.id === idOrName) ?? moods.find(m => m.name.toLowerCase() === lower) ?? null;
}

/**
 * The mood active on a scene, if any. The active mood is stored with the scene it was
 * applied to, so moving to another scene leaves that scene's own look.
 */
export function getActiveMood(scene) {
  const active = getSetting(SETTINGS.ACTIVE_MOOD);
  if ( !scene || !active?.moodId || (active.sceneId !== scene.id) ) return null;
  return getMood(active.moodId);
}

/* -------------------------------------------- */
/*  Writing (GM)                                */
/* -------------------------------------------- */

async function writeMoods(moods) {
  if ( !game.user.isGM ) return;
  await game.settings.set(MODULE_ID, SETTINGS.MOODS, { moods });
}

/** Add a mood, validated against the schema. Returns the stored mood. */
export async function createMood(data = {}) {
  const mood = new MoodData(data).toObject();
  await writeMoods([...getMoods().map(m => foundry.utils.deepClone(m)), mood]);
  return mood;
}

/** Change part of a mood. */
export async function updateMood(id, changes) {
  const moods = getMoods().map(m => foundry.utils.deepClone(m));
  const index = moods.findIndex(m => m.id === id);
  if ( index < 0 ) return null;
  const merged = foundry.utils.mergeObject(moods[index], changes, { inplace: false });
  merged.id = id;
  moods[index] = new MoodData(merged).toObject();
  await writeMoods(moods);
  return moods[index];
}

/** Remove a mood; clear it if it is active. */
export async function deleteMood(id) {
  await writeMoods(getMoods().filter(m => m.id !== id).map(m => foundry.utils.deepClone(m)));
  if ( getSetting(SETTINGS.ACTIVE_MOOD)?.moodId === id ) {
    await game.settings.set(MODULE_ID, SETTINGS.ACTIVE_MOOD, { moodId: null, sceneId: null });
  }
}
