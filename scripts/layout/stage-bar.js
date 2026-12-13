import { BODY_CLASSES, MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { insertLayer } from "../layers.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Dice on the dice bar. */
const DICE = [4, 6, 8, 10, 12, 20];

/**
 * The stage bar (prototype): a Story / Tactical switch at the top centre, and a dice bar.
 * Both are children of one frameless element; each is fixed to its own edge by the CSS.
 *
 * - Story is the stage; Tactical leaves the stage for Foundry's own canvas (the same as
 *   Shift + S, which brings the stage back).
 * - The eye hides everything on the stage but the art, and this switch, until pressed again.
 * - Each die rolls one of itself to chat, as the user's own character if they have one.
 *   The GM can hide the dice from players (the dice button beside the eye, or the setting).
 * - Players without the sidebar get a log out button, since the sidebar's is out of reach.
 */
export class StageBar extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor({ onTactical, ...options } = {}) {
    super(options);
    this.#onTactical = onTactical;
  }

  #onTactical;

  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-stage-bar`,
    classes: ["ar-stage-bar"],
    tag: "section",
    window: { frame: false, positioned: false },
    actions: {
      tactical: StageBar.#onTacticalClick,
      toggleBare: StageBar.#onToggleBare,
      rollDie: StageBar.#onRollDie,
      togglePlayerDice: StageBar.#onTogglePlayerDice,
      logOut: () => game.logOut()
    }
  };

  static PARTS = {
    bar: { template: modulePath("templates/layout/stage-bar.hbs") }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.dice = DICE.map(faces => ({ faces, label: `d${faces}` }));
    context.bare = document.body.classList.contains(BODY_CLASSES.BARE);
    context.isGM = game.user.isGM;
    context.playerDice = getSetting(SETTINGS.PLAYER_DICE);
    context.showDice = context.isGM || context.playerDice;
    return context;
  }

  /** Above the GM palette, still below Foundry's interface. @override */
  _insertElement(element) {
    insertLayer(element, ["palette", "chat", "party-strip", "stage"]);
  }

  /** @override */
  async close(options) {
    document.body.classList.remove(BODY_CLASSES.BARE);
    return super.close(options);
  }

  static #onTacticalClick() {
    this.#onTactical?.();
  }

  static #onToggleBare() {
    document.body.classList.toggle(BODY_CLASSES.BARE);
    this.render();
  }

  static #onTogglePlayerDice() {
    if ( !game.user.isGM ) return;
    game.settings.set(MODULE_ID, SETTINGS.PLAYER_DICE, !getSetting(SETTINGS.PLAYER_DICE));
  }

  static async #onRollDie(event, target) {
    const faces = Number(target.dataset.faces);
    const roll = await new Roll(`1d${faces}`).evaluate();
    const actor = game.user.character;
    await roll.toMessage({
      speaker: actor ? ChatMessage.getSpeaker({ actor }) : ChatMessage.getSpeaker(),
      flavor: `d${faces}`
    });
  }
}
