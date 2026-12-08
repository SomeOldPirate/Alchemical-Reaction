import { MODULE_ID } from "./constants.js";

const FLAG_KEY = "stage";
const L = "ALCHEMICAL_REACTION.SceneConfig";

/** CSS mix-blend-mode values offered for overlays. */
const BLEND_MODES = ["normal", "screen", "lighten", "overlay", "soft-light", "multiply", "darken", "color-dodge"];

/**
 * Per-scene stage options, stored at flags.alchemical-reaction.stage.
 * A DataModel so that missing or bad flag data always resolves to valid defaults.
 */
export class StageSceneData extends foundry.abstract.DataModel {
  static defineSchema() {
    const fields = foundry.data.fields;
    const media = () => new fields.FilePathField({
      categories: ["IMAGE", "VIDEO"], required: false, blank: true, nullable: true, initial: null
    });
    return {
      enabled: new fields.BooleanField({ initial: false }),
      background: media(),
      fit: new fields.StringField({
        required: true, blank: false, initial: "cover",
        choices: { cover: `${L}.Fit.Cover`, contain: `${L}.Fit.Contain`, center: `${L}.Fit.Center` }
      }),
      overlay: new fields.SchemaField({
        src: media(),
        blend: new fields.StringField({
          required: true, blank: false, initial: "screen",
          choices: Object.fromEntries(BLEND_MODES.map(m => [m, `${L}.Blend.${m}`]))
        }),
        opacity: new fields.AlphaField({ initial: 0.6 })
      }),
      title: new fields.SchemaField({
        enabled: new fields.BooleanField({ initial: true }),
        subtitle: new fields.StringField({ required: false, blank: true, initial: "" })
      })
    };
  }

  /**
   * Read a scene's stage options. Never throws: bad flag data falls back to defaults.
   * @param {Scene|null} scene
   * @returns {StageSceneData}
   */
  static fromScene(scene) {
    const raw = scene?.getFlag(MODULE_ID, FLAG_KEY) ?? {};
    try {
      return new this(foundry.utils.deepClone(raw));
    } catch(err) {
      console.warn(`${MODULE_ID} | Invalid stage options on scene "${scene?.name}", using defaults.`, err);
      return new this({});
    }
  }

  /** Is this scene flagged as a stage scene? */
  static isStageScene(scene) {
    return !!scene?.getFlag(MODULE_ID, FLAG_KEY)?.enabled;
  }
}

/* -------------------------------------------- */
/*  Scene config                                */
/* -------------------------------------------- */

/**
 * Add a "Stage" fieldset to the Basics tab of the scene config sheet. The inputs are
 * named under flags.alchemical-reaction.stage, so the sheet's own form submission saves
 * them; nothing in the sheet is overridden.
 * @param {foundry.applications.sheets.SceneConfig} app
 * @param {HTMLElement} element
 */
export function onRenderSceneConfig(app, element) {
  const tab = element.querySelector('[data-application-part="basics"]')
    ?? element.querySelector('.tab[data-tab="basics"]');
  if ( !tab || tab.querySelector(".ar-scene-config") ) return;

  const data = StageSceneData.fromScene(app.document);
  const schema = StageSceneData.schema;
  const base = `flags.${MODULE_ID}.${FLAG_KEY}`;
  const loc = key => game.i18n.localize(`${L}.${key}`);

  const fieldset = document.createElement("fieldset");
  fieldset.classList.add("ar-scene-config");
  const legend = document.createElement("legend");
  legend.textContent = loc("Legend");
  fieldset.append(legend);

  const add = (path, labelKey) => {
    const field = schema.getField(path);
    const group = field.toFormGroup(
      { label: loc(`${labelKey}.Label`), hint: loc(`${labelKey}.Hint`), localize: true },
      { name: `${base}.${path}`, value: foundry.utils.getProperty(data, path), localize: true }
    );
    fieldset.append(group);
  };

  add("enabled", "Enabled");
  add("background", "Background");
  add("fit", "Fit");
  add("overlay.src", "Overlay");
  add("overlay.blend", "OverlayBlend");
  add("overlay.opacity", "OverlayOpacity");
  add("title.enabled", "TitleEnabled");
  add("title.subtitle", "Subtitle");

  tab.append(fieldset);
}
