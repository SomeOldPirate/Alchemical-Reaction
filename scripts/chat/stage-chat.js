import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { summarizeRoll } from "./roll-summary.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Chat";

/** Messages kept on screen. */
const LIMITS = { panel: 50, fade: 6 };

/** Messages loaded from the log when the panel opens (fading mode starts empty). */
const BACKLOG = 20;

/** Longest wait for Dice So Nice to finish showing a roll before the result appears. */
const DICE_WAIT_MS = 6000;

/**
 * Chat on the stage, restyled rather than replaced. Messages are drawn by core
 * (ChatMessage#renderHTML, so every module's renderChatMessageHTML additions are there);
 * rolls show as a compact card with the total first and the full card one click away.
 * The real chat log is untouched and stays the place for everything when stage view is off.
 *
 * Two modes, chosen per user: a translucent panel with recent history, or messages that
 * appear over the stage and fade away.
 */
export class StageChat extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-chat`,
    classes: ["ar-stage-chat"],
    tag: "section",
    window: { frame: false, positioned: false }
  };

  static PARTS = {
    chat: { template: modulePath("templates/chat/stage-chat.hbs") }
  };

  /** "panel" or "fade". */
  get mode() {
    return (getSetting(SETTINGS.CHAT_MODE) === "panel") ? "panel" : "fade";
  }

  /** Shown entries by message id. */
  #entries = new Map();

  /** Incremented per message draw, so a slow draw cannot replace a newer one. */
  #drawn = new Map();

  /**
   * Insert after the party strip, before the GM palette, so the palette's panels stay on top.
   * @override
   */
  _insertElement(element) {
    const existing = document.getElementById(element.id);
    if ( existing ) return existing.replaceWith(element);
    const anchor = document.getElementById(`${MODULE_ID}-party-strip`)
      ?? document.getElementById(`${MODULE_ID}-stage`) ?? document.getElementById("board");
    if ( anchor ) anchor.after(element);
    else document.body.append(element);
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    // Players without the sidebar have no other way to type; everyone else keeps core's input.
    context.input = !game.user.isGM && !getSetting(SETTINGS.PLAYER_SIDEBAR);
    return context;
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const el = this.element;
    el.classList.add(`ar-mode-${this.mode}`);
    el.addEventListener("click", this.#onClick.bind(this));
    el.addEventListener("keydown", this.#onKeyDown.bind(this));
    el.addEventListener("animationend", event => {
      if ( event.animationName !== "ar-chat-fade" ) return;
      const entry = event.target.closest(".ar-chat-entry");
      if ( entry && (event.target === entry) ) this.#removeEntry(entry.dataset.messageId);
    });
    if ( this.mode === "panel" ) {
      const recent = game.messages.contents.filter(m => m.visible).slice(-BACKLOG);
      for ( const message of recent ) await this.addMessage(message, { isNew: false });
      this.#scrollToEnd();
    }
  }

  /* -------------------------------------------- */
  /*  Messages                                    */
  /* -------------------------------------------- */

  /**
   * Show a message (or redraw it in place, if it is already shown).
   * @param {ChatMessage} message
   * @param {object} [options]
   * @param {boolean} [options.isNew=true]  A message just posted: wait for dice animations.
   */
  async addMessage(message, { isNew = true } = {}) {
    if ( !this.rendered || !message?.visible ) return;
    const draw = (this.#drawn.get(message.id) ?? 0) + 1;
    this.#drawn.set(message.id, draw);
    if ( isNew ) await waitForDice(message);
    const entry = await this.#buildEntry(message);
    if ( !this.rendered || (this.#drawn.get(message.id) !== draw) ) return;

    const existing = this.#entries.get(message.id);
    if ( existing?.isConnected ) existing.replaceWith(entry);
    else {
      const atEnd = this.#isAtEnd();
      this.element.querySelector(".ar-chat-log").append(entry);
      this.#trim();
      if ( atEnd || isNew ) this.#scrollToEnd();
    }
    this.#entries.set(message.id, entry);
  }

  /** A message changed: redraw it if it is shown, or show it if it just became visible. */
  async updateMessage(message) {
    if ( !this.rendered ) return;
    if ( !message.visible ) return this.#removeEntry(message.id);
    if ( this.#entries.has(message.id) ) await this.addMessage(message, { isNew: false });
  }

  deleteMessage(id) {
    this.#removeEntry(id);
  }

  async #buildEntry(message) {
    const entry = document.createElement("li");
    entry.className = "ar-chat-entry";
    entry.dataset.messageId = message.id;
    if ( message.whisper?.length ) entry.classList.add("ar-whisper");
    const roll = message.isRoll ? summarizeRoll(message) : null;
    if ( roll ) {
      entry.classList.add("ar-roll");
      entry.append(rollCard(roll));
    }
    else entry.append(await renderCore(message));
    return entry;
  }

  #removeEntry(id) {
    this.#entries.get(id)?.remove();
    this.#entries.delete(id);
    this.#drawn.delete(id);
  }

  /** Keep only the newest entries. */
  #trim() {
    const log = this.element.querySelector(".ar-chat-log");
    const limit = LIMITS[this.mode];
    while ( log.children.length > limit ) this.#removeEntry(log.firstElementChild.dataset.messageId);
  }

  #isAtEnd() {
    const log = this.element.querySelector(".ar-chat-log");
    return (log.scrollHeight - log.scrollTop - log.clientHeight) < 24;
  }

  #scrollToEnd() {
    const log = this.element.querySelector(".ar-chat-log");
    log.scrollTop = log.scrollHeight;
  }

  /* -------------------------------------------- */
  /*  Interaction                                 */
  /* -------------------------------------------- */

  /** Click a compact roll card to show the full core card under it; click again to hide it. */
  async #onClick(event) {
    const toggle = event.target.closest("[data-ar-toggle]");
    if ( !toggle ) return;
    event.preventDefault();
    const entry = toggle.closest(".ar-chat-entry");
    const message = game.messages.get(entry?.dataset.messageId);
    if ( !message ) return;
    const open = !entry.classList.contains("ar-expanded");
    let full = entry.querySelector(".ar-chat-full");
    if ( open && !full ) {
      full = document.createElement("div");
      full.className = "ar-chat-full";
      full.append(await renderCore(message));
      entry.append(full);
    }
    entry.classList.toggle("ar-expanded", open);
    toggle.setAttribute("aria-expanded", String(open));
    if ( open && this.#isAtEnd() ) this.#scrollToEnd();
  }

  /** Enter sends through core's own chat processing (so /r, /w and the rest work); Shift + Enter is a new line. */
  async #onKeyDown(event) {
    const area = event.target.closest(".ar-chat-form textarea");
    if ( !area ) return;
    event.stopPropagation(); // Keep typing away from Foundry's keybindings.
    if ( (event.key !== "Enter") || event.shiftKey || event.isComposing ) return;
    event.preventDefault();
    const text = area.value.trim();
    if ( !text ) return;
    area.value = "";
    try {
      await ui.chat.processMessage(text);
    } catch(err) {
      area.value = text;
      console.error(`${MODULE_ID} | Could not send the chat message.`, err);
      ui.notifications.error(`${L}.SendFailed`, { localize: true });
    }
  }
}

/* -------------------------------------------- */

/** Core's own rendering of a message, with every module's hooks applied. */
async function renderCore(message) {
  try {
    return await message.renderHTML();
  } catch(err) {
    console.error(`${MODULE_ID} | Could not render chat message ${message.id}.`, err);
    const p = document.createElement("p");
    p.textContent = message.alias ?? "";
    return p;
  }
}

/** The compact roll card. */
function rollCard(roll) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ar-roll-card";
  button.dataset.arToggle = "";
  button.setAttribute("aria-expanded", "false");
  button.dataset.tooltip = game.i18n.localize(`${L}.ShowCard`);
  if ( roll.natural ) button.classList.add(`ar-natural-${roll.natural}`);

  const text = document.createElement("span");
  text.className = "ar-roll-text";
  const who = document.createElement("span");
  who.className = "ar-roll-speaker";
  who.textContent = roll.speaker;
  text.append(who);
  if ( roll.flavor ) {
    const flavor = document.createElement("span");
    flavor.className = "ar-roll-flavor";
    flavor.textContent = roll.flavor;
    text.append(flavor);
  }
  if ( roll.formula ) {
    const formula = document.createElement("span");
    formula.className = "ar-roll-formula";
    formula.textContent = roll.formula;
    text.append(formula);
  }

  const total = document.createElement("span");
  total.className = "ar-roll-total";
  total.textContent = roll.total;
  if ( roll.hidden ) total.dataset.tooltip = game.i18n.localize(`${L}.Hidden`);
  button.append(text, total);
  for ( const other of roll.others ) {
    const extra = document.createElement("span");
    extra.className = "ar-roll-other";
    extra.textContent = other;
    button.append(extra);
  }
  return button;
}

/**
 * Hold a new roll until Dice So Nice has shown its dice, so the stage does not give the result
 * away first. Without Dice So Nice, or for anything but a roll, resolves at once.
 */
function waitForDice(message) {
  if ( !message.isRoll || !game.modules.get("dice-so-nice")?.active ) return Promise.resolve();
  return new Promise(resolve => {
    let id = null;
    const done = () => {
      clearTimeout(timer);
      Hooks.off("diceSoNiceRollComplete", id);
      resolve();
    };
    const timer = setTimeout(done, DICE_WAIT_MS);
    id = Hooks.on("diceSoNiceRollComplete", messageId => {
      if ( messageId === message.id ) done();
    });
  });
}
