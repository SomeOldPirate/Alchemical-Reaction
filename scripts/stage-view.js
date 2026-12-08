import { MODULE_ID, modulePath } from "./constants.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * The full-screen stage layer. It sits directly above the canvas (#board) and below
 * Foundry's own interface and windows, so sheets, dialogs and notifications stay on top.
 * The canvas itself is never removed or modified.
 *
 * Round 1: an empty layer. Scene art, overlays and title cards arrive in round 2.
 */
export class StageView extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-stage`,
    classes: ["ar-stage-view"],
    tag: "section",
    window: {
      frame: false,
      positioned: false
    }
  };

  static PARTS = {
    stage: { template: modulePath("templates/stage-view.hbs") }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.sceneName = game.scenes.viewed?.name ?? "";
    return context;
  }

  /**
   * Insert the layer right after the canvas instead of at the end of <body>, so that it
   * stacks above #board but below #interface and every application window.
   * @override
   */
  _insertElement(element) {
    const existing = document.getElementById(element.id);
    if ( existing ) return existing.replaceWith(element);
    const board = document.getElementById("board");
    if ( board ) board.after(element);
    else document.body.prepend(element);
  }
}
