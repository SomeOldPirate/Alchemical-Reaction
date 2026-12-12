import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { insertLayer } from "../layers.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Chat";

/** Messages kept on screen; older ones scroll off the top. */
const LIMIT = 50;

/** Messages loaded from the log when the stage chat opens. */
const BACKLOG = 20;

/** Longest wait for Dice So Nice to finish showing a roll before the result appears. */
const DICE_WAIT_MS = 6000;

/**
 * Chat on the stage, restyled rather than replaced. Every message, rolls included, is the
 * system's own card as core draws it (ChatMessage#renderHTML, so every module's
 * renderChatMessageHTML additions are there). The real chat log is untouched and stays the
 * place for everything when stage view is off.
 *
 * It keeps its history, newest at the bottom, scrolling. Two looks, chosen per user: a
 * translucent panel, or cards straight on the stage that dim after a while and come back
 * to full strength while the pointer is over them.
 */
export class StageChat extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-chat`,
    classes: ["ar-stage-chat"],
    tag: "section",
    window: { frame: false, positioned: false },
    // Core's own message buttons, which the real chat log handles for its copy of each card.
    actions: {
      deleteMessage: StageChat.#onDeleteMessage,
      expandRoll: StageChat.#onExpandRoll
    }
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
    insertLayer(element, ["party-strip", "stage"]);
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
    el.addEventListener("keydown", this.#onKeyDown.bind(this));
    const recent = game.messages.contents.filter(m => m.visible).slice(-BACKLOG);
    for ( const message of recent ) await this.addMessage(message, { isNew: false, settled: true });
    this.#scrollToEnd();
  }

  /* -------------------------------------------- */
  /*  Messages                                    */
  /* -------------------------------------------- */

  /**
   * Show a message (or redraw it in place, if it is already shown).
   * @param {ChatMessage} message
   * @param {object} [options]
   * @param {boolean} [options.isNew=true]     A message just posted: wait for dice animations.
   * @param {boolean} [options.settled=false]  Old history: show it already dimmed.
   */
  async addMessage(message, { isNew = true, settled = false } = {}) {
    if ( !this.rendered || !message?.visible ) return;
    const draw = (this.#drawn.get(message.id) ?? 0) + 1;
    this.#drawn.set(message.id, draw);
    if ( isNew || message._dice3danimating ) await waitForDice(message);
    const entry = await this.#buildEntry(message);
    revealDice(entry);
    if ( settled ) entry.classList.add("ar-settled");
    if ( !this.rendered || (this.#drawn.get(message.id) !== draw) ) return;

    const existing = this.#entries.get(message.id);
    if ( existing?.isConnected ) {
      // A redraw keeps the entry's place in time: no new entrance, no fresh hold.
      entry.classList.toggle("ar-settled", existing.classList.contains("ar-settled") || !isNew);
      existing.replaceWith(entry);
    }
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
    if ( message.isRoll ) entry.classList.add("ar-roll");
    entry.append(await renderCore(message));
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
    while ( log.children.length > LIMIT ) this.#removeEntry(log.firstElementChild.dataset.messageId);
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

  /** The card's trash button, for those allowed to delete it (core only shows it to them). */
  static async #onDeleteMessage(event, target) {
    event.preventDefault();
    const id = target.closest("[data-message-id]")?.dataset.messageId;
    await game.messages.get(id)?.delete();
  }

  /** Click a roll to show its dice, as in the chat log. */
  static #onExpandRoll(event, target) {
    event.preventDefault();
    target.classList.toggle("expanded");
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

/**
 * Dice So Nice hides a roll's result while its dice are in the air, and when they land it
 * shows it again only in Foundry's own chat log. A card is drawn here once the dice have
 * landed (or as history), so whatever it hid can be shown.
 */
function revealDice(entry) {
  for ( const el of [entry, ...entry.querySelectorAll(".dsn-hide")] ) {
    el.classList.remove("dsn-hide");
    delete el.dataset.dsnAnimId;
  }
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
