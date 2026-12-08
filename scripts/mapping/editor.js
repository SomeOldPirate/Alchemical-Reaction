import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { normalizeSystemMapping } from "./schema.js";
import { actorTypes, getEffectiveSystemMapping, sourceForType } from "./resolver.js";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.MappingEditor";

/**
 * Settings menu for the GM's world mapping override: JSON in a text area, validated on save.
 * A visual editor is on the roadmap; this is the plain version.
 */
export class MappingEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-mapping-editor`,
    tag: "form",
    classes: ["ar-mapping-editor"],
    window: {
      title: `${L}.Title`,
      icon: "fa-solid fa-diagram-project",
      resizable: true
    },
    position: { width: 680, height: 720 },
    form: {
      handler: MappingEditor.#onSubmit,
      closeOnSubmit: false
    },
    actions: {
      loadCurrent: MappingEditor.#onLoadCurrent,
      clearOverride: MappingEditor.#onClearOverride
    }
  };

  static PARTS = {
    body: { template: modulePath("templates/mapping-editor.hbs"), scrollable: [".ar-mapping-errors"] },
    footer: { template: "templates/generic/form-footer.hbs" }
  };

  /** Text being edited; null means "show the saved override". */
  #text = null;

  /** Problems from the last validation. */
  #errors = [];

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const saved = getSetting(SETTINGS.MAPPING_OVERRIDE);
    const hasOverride = !!saved && !!Object.keys(saved).length;
    context.json = this.#text ?? (hasOverride ? JSON.stringify(saved, null, 2) : "");
    context.errors = this.#errors;
    context.system = game.system.title;
    context.types = actorTypes().map(type => ({
      type,
      label: game.i18n.localize(CONFIG.Actor.typeLabels?.[type] ?? type),
      source: game.i18n.localize(`${L}.Source.${sourceForType(type)}`)
    }));
    context.buttons = [
      { type: "button", action: "loadCurrent", icon: "fa-solid fa-file-import", label: `${L}.LoadCurrent` },
      { type: "button", action: "clearOverride", icon: "fa-solid fa-eraser", label: `${L}.Clear`, disabled: !hasOverride },
      { type: "submit", icon: "fa-solid fa-floppy-disk", label: `${L}.Save` }
    ];
    return context;
  }

  /** Keep whatever is typed when re-rendering. */
  #captureText() {
    const area = this.element?.querySelector("textarea[name=json]");
    if ( area ) this.#text = area.value;
  }

  /* -------------------------------------------- */

  /** Fill the text area with the mapping currently used below the override. */
  static async #onLoadCurrent() {
    this.#text = JSON.stringify(getEffectiveSystemMapping(), null, 2);
    this.#errors = [];
    await this.render();
  }

  /** Remove the world override, after confirming. */
  static async #onClearOverride() {
    this.#captureText();
    const confirmed = await DialogV2.confirm({
      window: { title: `${L}.ClearTitle` },
      content: `<p>${game.i18n.localize(`${L}.ClearConfirm`)}</p>`
    });
    if ( !confirmed ) return;
    await game.settings.set(MODULE_ID, SETTINGS.MAPPING_OVERRIDE, {});
    this.#text = null;
    this.#errors = [];
    ui.notifications.info(`${L}.Cleared`, { localize: true });
    await this.render();
  }

  /** Validate and save. Usable mappings are saved even with warnings, which stay listed. */
  static async #onSubmit(event, form, formData) {
    const text = String(formData.object.json ?? "").trim();
    this.#text = text;

    if ( !text ) {
      this.#errors = [];
      await game.settings.set(MODULE_ID, SETTINGS.MAPPING_OVERRIDE, {});
      ui.notifications.info(`${L}.Cleared`, { localize: true });
      return this.close();
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch(err) {
      this.#errors = [game.i18n.format(`${L}.InvalidJson`, { message: err.message })];
      return this.render();
    }

    const { mapping, errors } = normalizeSystemMapping(parsed);
    if ( mapping?.system && (mapping.system !== game.system.id) ) {
      errors.unshift(game.i18n.format(`${L}.WrongSystem`, { system: mapping.system, world: game.system.id }));
    }
    this.#errors = errors;
    if ( !mapping || (mapping.system && (mapping.system !== game.system.id)) ) return this.render();

    await game.settings.set(MODULE_ID, SETTINGS.MAPPING_OVERRIDE, mapping);
    this.#text = null;
    if ( errors.length ) {
      ui.notifications.warn(game.i18n.format(`${L}.SavedWithWarnings`, { count: errors.length }));
      return this.render();
    }
    ui.notifications.info(`${L}.Saved`, { localize: true });
    return this.close();
  }
}
