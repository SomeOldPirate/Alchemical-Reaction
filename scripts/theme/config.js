import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { getSystemTheme, holdTheme, releaseTheme } from "./themes.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Theme";

/** The GM's theme choices: a base, and optional overrides on top of it. */
export class ThemeSettings extends foundry.abstract.DataModel {
  static defineSchema() {
    const fields = foundry.data.fields;
    return {
      base: new fields.StringField({ required: true, blank: false, initial: "system", choices: ["system", "default"] }),
      accent: new fields.ColorField({ required: false, nullable: true, initial: null }),
      fontDisplay: new fields.StringField({ required: false, blank: true, initial: "" }),
      fontBody: new fields.StringField({ required: false, blank: true, initial: "" }),
      radius: new fields.NumberField({ required: false, nullable: true, integer: true, min: 0, max: 16, initial: null })
    };
  }
}

/**
 * Settings menu for the stage theme. Changes save and show at once, on the preview here and
 * on the stage behind it; there is no save button.
 */
export class ThemeConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-theme-config`,
    tag: "form",
    classes: ["ar-theme-config"],
    window: {
      title: `${L}.Title`,
      icon: "fa-solid fa-palette",
      resizable: false
    },
    position: { width: 460, height: "auto" },
    form: {
      handler: ThemeConfig.#onSubmit,
      submitOnChange: true,
      closeOnSubmit: false
    },
    actions: {
      reset: ThemeConfig.#onReset
    }
  };

  static PARTS = {
    body: { template: modulePath("templates/theme-config.hbs") }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const raw = getSetting(SETTINGS.THEME);
    const settings = (typeof raw?.toObject === "function") ? raw.toObject() : new ThemeSettings(raw ?? {}).toObject();
    const system = getSystemTheme();
    const fonts = Object.keys(CONFIG.fontDefinitions ?? {}).sort((a, b) => a.localeCompare(b));
    const fontChoices = { "": game.i18n.localize(`${L}.FromBase`) };
    for ( const f of fonts ) fontChoices[f] = f;
    Object.assign(context, {
      settings,
      fields: ThemeSettings.schema.fields,
      baseChoices: {
        system: system
          ? game.i18n.format(`${L}.Base.System`, { name: system.label || game.system.title })
          : game.i18n.format(`${L}.Base.SystemNone`, { system: game.system.title }),
        default: game.i18n.localize(`${L}.Base.Default`)
      },
      fontChoices,
      idPrefix: this.id,
      radiusValue: settings.radius ?? "",
      hasOverrides: !!(settings.accent || settings.fontDisplay || settings.fontBody || Number.isFinite(settings.radius))
    });
    return context;
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    holdTheme(this.id); // The preview needs the theme even when the stage is off.
  }

  /** @override */
  _onClose(options) {
    super._onClose(options);
    releaseTheme(this.id);
  }

  static async #onSubmit(event, form, formData) {
    const data = foundry.utils.expandObject(formData.object);
    const radius = (data.radius === "" || data.radius === null || data.radius === undefined) ? null : Number(data.radius);
    const value = new ThemeSettings({
      base: data.base,
      accent: data.accent || null,
      fontDisplay: data.fontDisplay ?? "",
      fontBody: data.fontBody ?? "",
      radius: Number.isFinite(radius) ? radius : null
    }).toObject();
    await game.settings.set(MODULE_ID, SETTINGS.THEME, value);
    this.render();
  }

  /** Back to the base theme's own colours, fonts and corners (keeps the base choice). */
  static async #onReset() {
    const raw = getSetting(SETTINGS.THEME);
    const base = (typeof raw?.toObject === "function") ? raw.base : (raw?.base ?? "system");
    await game.settings.set(MODULE_ID, SETTINGS.THEME, new ThemeSettings({ base }).toObject());
    this.render();
  }
}
