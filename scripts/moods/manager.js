import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { createMood, deleteMood, getMood, getMoods } from "./data.js";
import { applyMood, clearMood, saveCurrentAsMood } from "./apply.js";
import { MoodEditor } from "./editor.js";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Mood";

/**
 * The GM's mood list. One click on a mood applies it; the buttons beside it edit or delete.
 * Moods saved for the viewed scene come first, then moods for any scene, then the rest.
 */
export class MoodManager extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-moods`,
    classes: ["ar-mood-manager"],
    window: {
      title: `${L}.Manager.Title`,
      icon: "fa-solid fa-masks-theater",
      resizable: true
    },
    position: { width: 340, height: "auto" },
    actions: {
      apply: MoodManager.#onApply,
      edit: MoodManager.#onEdit,
      remove: MoodManager.#onRemove,
      saveCurrent: MoodManager.#onSaveCurrent,
      create: MoodManager.#onCreate,
      clear: MoodManager.#onClear
    }
  };

  static PARTS = {
    list: { template: modulePath("templates/moods/manager.hbs"), scrollable: [".ar-mood-groups"] }
  };

  /** The open manager, if any. */
  static get instance() {
    return foundry.applications.instances.get(`${MODULE_ID}-moods`) ?? null;
  }

  /** Open the manager, or bring it to the front. */
  static open() {
    if ( !game.user.isGM ) return null;
    const app = MoodManager.instance ?? new MoodManager();
    app.render({ force: true });
    if ( app.rendered ) app.bringToFront();
    return app;
  }

  /** Re-render the open manager, if any. */
  static refresh() {
    const app = MoodManager.instance;
    if ( app?.rendered ) app.render();
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const scene = game.scenes.viewed;
    const active = getSetting(SETTINGS.ACTIVE_MOOD);
    const activeId = (active?.sceneId === scene?.id) ? active?.moodId : null;
    const sceneName = id => {
      const s = id ? game.scenes.get(id) : null;
      return s ? (s.navName || s.name) : null;
    };
    const row = mood => ({
      id: mood.id,
      name: mood.name,
      active: mood.id === activeId,
      where: sceneName(mood.scene),
      hasAudio: !!mood.audio.playlist,
      hasArt: !!(mood.background.src || (mood.overlay.mode !== "keep")),
      hasTitle: mood.title.enabled
    });
    const moods = getMoods();
    const groups = [
      { label: `${L}.Manager.ThisScene`, moods: moods.filter(m => scene && (m.scene === scene.id)) },
      { label: `${L}.Manager.AnyScene`, moods: moods.filter(m => !m.scene) },
      { label: `${L}.Manager.OtherScenes`, moods: moods.filter(m => m.scene && (m.scene !== scene?.id)), other: true }
    ].filter(g => g.moods.length).map(g => ({ ...g, moods: g.moods.map(row) }));

    Object.assign(context, {
      scene: scene ? (scene.navName || scene.name) : null,
      groups,
      empty: !moods.length,
      hasActive: !!activeId && !!getMood(activeId)
    });
    return context;
  }

  /* -------------------------------------------- */

  static async #onApply(event, target) {
    const id = target.closest("[data-mood-id]")?.dataset.moodId;
    if ( id ) await applyMood(id);
  }

  static #onEdit(event, target) {
    const id = target.closest("[data-mood-id]")?.dataset.moodId;
    if ( id ) MoodEditor.open(id);
  }

  /** Delete a mood: the one destructive action here, so it asks first. */
  static async #onRemove(event, target) {
    const id = target.closest("[data-mood-id]")?.dataset.moodId;
    const mood = getMood(id);
    if ( !mood ) return;
    const confirmed = await DialogV2.confirm({
      window: { title: `${L}.Manager.DeleteTitle` },
      content: `<p>${game.i18n.format(`${L}.Manager.DeleteConfirm`, { name: foundry.utils.escapeHTML(mood.name) })}</p>`
    });
    if ( !confirmed ) return;
    MoodEditor.closeFor(id);
    await deleteMood(id);
  }

  static async #onSaveCurrent() {
    await saveCurrentAsMood();
  }

  /** A blank mood for the viewed scene, opened straight in the editor. */
  static async #onCreate() {
    const mood = await createMood({ scene: game.scenes.viewed?.id ?? null });
    MoodEditor.open(mood.id);
  }

  static async #onClear() {
    await clearMood();
  }
}
