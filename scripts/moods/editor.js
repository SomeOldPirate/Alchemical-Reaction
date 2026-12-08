import { MODULE_ID, modulePath } from "../constants.js";
import { GRADE_PRESETS, MoodData, getMood, updateMood } from "./data.js";
import { applyMood } from "./apply.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Mood";

/** Fields where an empty input means "not set". */
const NULLABLE = ["scene", "background.src", "overlay.src", "audio.playlist", "audio.sound", "grade.tint"];

/** Changes that alter which inputs are shown, so the form must be drawn again. */
const STRUCTURAL = ["audio.playlist", "overlay.mode", "title.enabled"];

/**
 * Edit one mood. Every change saves as it is made (no save button); while the mood is the
 * active one, the stage on every client follows the edit live.
 */
export class MoodEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor({ moodId, ...options } = {}) {
    super({ id: `${MODULE_ID}-mood-${moodId}`, ...options });
    this.moodId = moodId;
  }

  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["ar-mood-editor"],
    window: {
      icon: "fa-solid fa-masks-theater",
      resizable: true
    },
    position: { width: 480, height: "auto" },
    form: {
      handler: MoodEditor.#onSubmit,
      submitOnChange: true,
      closeOnSubmit: false
    },
    actions: {
      preset: MoodEditor.#onPreset,
      applyMood: MoodEditor.#onApply
    }
  };

  static PARTS = {
    body: { template: modulePath("templates/moods/editor.hbs"), scrollable: [""] }
  };

  /** Open the editor for a mood, or bring an open one to the front. */
  static open(moodId) {
    if ( !game.user.isGM || !getMood(moodId) ) return null;
    const app = foundry.applications.instances.get(`${MODULE_ID}-mood-${moodId}`) ?? new MoodEditor({ moodId });
    app.render({ force: true });
    if ( app.rendered ) app.bringToFront();
    return app;
  }

  /** Close the editor for a mood that is going away. */
  static closeFor(moodId) {
    foundry.applications.instances.get(`${MODULE_ID}-mood-${moodId}`)?.close();
  }

  /** The library changed: redraw open editors, except for changes they made themselves. */
  static refreshAll() {
    for ( const app of foundry.applications.instances.values() ) {
      if ( !(app instanceof MoodEditor) || !app.rendered || app.#writing ) continue;
      if ( !getMood(app.moodId) ) app.close();
      else app.render();
    }
  }

  /** True while this editor's own change is being saved. */
  #writing = false;

  /** @override */
  get title() {
    const name = getMood(this.moodId)?.name ?? "";
    return game.i18n.format(`${L}.Editor.Title`, { name });
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const mood = getMood(this.moodId);
    const playlist = mood?.audio.playlist ? game.playlists.get(mood.audio.playlist) : null;
    const sceneChoices = { "": game.i18n.localize(`${L}.Editor.AnyScene`) };
    for ( const s of game.scenes ) sceneChoices[s.id] = s.navName || s.name;
    const playlistChoices = { "": game.i18n.localize(`${L}.Editor.NoMusic`) };
    for ( const p of game.playlists ) playlistChoices[p.id] = p.name;
    if ( mood?.audio.playlist && !playlist ) playlistChoices[mood.audio.playlist] = game.i18n.localize(`${L}.Editor.Missing`);
    const soundChoices = { "": game.i18n.localize(`${L}.Editor.WholePlaylist`) };
    for ( const s of playlist?.sounds ?? [] ) soundChoices[s.id] = s.name;

    Object.assign(context, {
      mood,
      fields: MoodData.schema.fields,
      sceneChoices,
      playlistChoices,
      soundChoices,
      idPrefix: this.id,
      hasPlaylist: !!playlist,
      sceneName: (() => { const s = game.scenes.get(mood?.scene) ?? game.scenes.viewed; return s ? (s.navName || s.name) : ""; })(),
      overlaySet: mood?.overlay.mode === "set",
      presets: Object.keys(GRADE_PRESETS).map(key => ({ key, label: `${L}.Grade.Preset.${key}` }))
    });
    return context;
  }

  /* -------------------------------------------- */

  /** Save a change. Empty inputs become "not set"; an empty name is ignored. */
  static async #onSubmit(event, form, formData) {
    const before = getMood(this.moodId);
    if ( !before ) return this.close();
    const flat = { ...formData.object };
    for ( const key of NULLABLE ) if ( (key in flat) && !flat[key] ) flat[key] = null;
    if ( ("name" in flat) && !String(flat.name ?? "").trim() ) delete flat.name;

    // A new playlist starts with "whole playlist" unless the chosen track belongs to it.
    if ( ("audio.playlist" in flat) && (flat["audio.playlist"] !== before.audio.playlist) ) {
      const playlist = game.playlists.get(flat["audio.playlist"]);
      if ( !playlist?.sounds.get(flat["audio.sound"]) ) flat["audio.sound"] = null;
    }

    const changes = foundry.utils.expandObject(flat);
    const structural = STRUCTURAL.some(key => (key in flat)
      && (flat[key] !== foundry.utils.getProperty(before, key)));
    await this.#save(changes);
    if ( structural || (changes.name !== undefined && changes.name !== before.name) ) this.render({ window: { title: this.title } });
  }

  /** Write a change without redrawing this form under the GM's cursor. */
  async #save(changes) {
    this.#writing = true;
    try {
      await updateMood(this.moodId, changes);
    } catch(err) {
      console.error(`${MODULE_ID} | Could not save the mood.`, err);
      ui.notifications.error(`${L}.Editor.SaveFailed`, { localize: true });
    } finally {
      this.#writing = false;
    }
  }

  /** Replace the colour grade with a ready-made one. */
  static async #onPreset(event, target) {
    const preset = GRADE_PRESETS[target.dataset.preset];
    if ( !preset ) return;
    await this.#save({ grade: { ...preset } });
    this.render();
  }

  static async #onApply() {
    await applyMood(this.moodId);
  }
}
