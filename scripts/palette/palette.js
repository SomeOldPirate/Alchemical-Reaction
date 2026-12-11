import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { applyMood, clearMood, saveCurrentAsMood } from "../moods/apply.js";
import { MoodManager } from "../moods/manager.js";
import { addMember, removeMember } from "../party-roster.js";
import { moodsContext, musicContext, partyContext, scenesContext } from "./panels.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Palette";

/** Panels the palette can open, with their button icons. */
const PANELS = {
  scenes: "fa-solid fa-map",
  moods: "fa-solid fa-masks-theater",
  music: "fa-solid fa-music",
  party: "fa-solid fa-users"
};

/** Gap kept between the palette and the window edge, in pixels. */
const EDGE = 4;

/**
 * The GM's floating toolbar on the stage: scenes, moods, music and the party strip, one click
 * each, plus "exit stage". Draggable by its grip and collapsible; where it sits and whether it
 * is collapsed are remembered per user.
 */
export class GMPalette extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} options
   * @param {Function} options.onExit  Called by the "exit stage" button.
   */
  constructor({ onExit, ...options } = {}) {
    super(options);
    this.#onExit = onExit;
  }

  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-palette`,
    classes: ["ar-palette"],
    tag: "aside",
    window: { frame: false, positioned: false },
    actions: {
      togglePanel: GMPalette.#onTogglePanel,
      toggleCollapsed: GMPalette.#onToggleCollapsed,
      exitStage: GMPalette.#onExitStage,
      activateScene: GMPalette.#onActivateScene,
      viewScene: GMPalette.#onViewScene,
      applyMood: GMPalette.#onApplyMood,
      saveMood: () => saveCurrentAsMood(),
      clearMood: () => clearMood(),
      openMoods: () => MoodManager.open(),
      togglePlaylist: GMPalette.#onTogglePlaylist,
      expandPlaylist: GMPalette.#onExpandPlaylist,
      toggleSound: GMPalette.#onToggleSound,
      stopMusic: GMPalette.#onStopMusic,
      addActor: GMPalette.#onAddActor,
      removeActor: GMPalette.#onRemoveActor,
      toggleStrip: () => game.settings.set(MODULE_ID, SETTINGS.STRIP_COLLAPSED, !getSetting(SETTINGS.STRIP_COLLAPSED))
    }
  };

  static PARTS = {
    bar: { template: modulePath("templates/palette/bar.hbs") },
    panel: { template: modulePath("templates/palette/panel.hbs"), scrollable: [".ar-palette-scroll"] }
  };

  #onExit;

  /** The open panel, or null. */
  #panel = null;

  /** Playlists showing their tracks. */
  #expanded = new Set();

  /** Text in the open panel's filter box. */
  #filter = "";

  #onResize = () => this.#place(this.#position());

  /** The stored position and collapsed state for this user. */
  #state() {
    const s = getSetting(SETTINGS.PALETTE) ?? {};
    return { left: Number.isFinite(s.left) ? s.left : 12, top: Number.isFinite(s.top) ? s.top : 12, collapsed: !!s.collapsed };
  }

  #position() {
    const { left, top } = this.#state();
    return { left, top };
  }

  async #saveState(changes) {
    await game.settings.set(MODULE_ID, SETTINGS.PALETTE, { ...this.#state(), ...changes });
  }

  /**
   * Insert after the stage chat or party strip: above the stage, strip and chat, below Foundry's
   * own interface and windows.
   * @override
   */
  _insertElement(element) {
    const existing = document.getElementById(element.id);
    if ( existing ) return existing.replaceWith(element);
    const anchor = document.getElementById(`${MODULE_ID}-chat`)
      ?? document.getElementById(`${MODULE_ID}-party-strip`)
      ?? document.getElementById(`${MODULE_ID}-stage`) ?? document.getElementById("board");
    if ( anchor ) anchor.after(element);
    else document.body.append(element);
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const collapsed = this.#state().collapsed;
    if ( collapsed ) this.#panel = null;
    context.collapsed = collapsed;
    context.panel = this.#panel;
    context.buttons = Object.entries(PANELS).map(([id, icon]) => ({
      id, icon, label: `${L}.${id}.Title`, open: id === this.#panel
    }));
    switch ( this.#panel ) {
      case "scenes": context.scenes = scenesContext(); break;
      case "moods": context.moods = moodsContext(); break;
      case "music": context.music = musicContext(this.#expanded); break;
      case "party": context.party = partyContext(); break;
    }
    context.showFilter = !!context[this.#panel]?.filter;
    context.title = this.#panel ? `${L}.${this.#panel}.Title` : null;
    return context;
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const el = this.element;
    el.addEventListener("pointerdown", this.#onDragStart.bind(this));
    el.addEventListener("keydown", event => {
      if ( (event.key === "Escape") && this.#panel ) {
        event.stopPropagation();
        const panel = this.#panel;
        // Close it and put keyboard focus back on the button that opened it.
        this.#setPanel(null).then(() => this.element?.querySelector(`[data-panel="${panel}"]`)?.focus());
      }
    });
    el.addEventListener("input", event => {
      if ( !event.target.matches("input[data-filter]") ) return;
      this.#filter = event.target.value;
      this.#applyFilter();
    });
    window.addEventListener("resize", this.#onResize);
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    this.element.classList.toggle("ar-collapsed", context.collapsed);
    this.#place(this.#position());
    const input = this.element.querySelector("input[data-filter]");
    if ( input ) {
      input.value = this.#filter;
      this.#applyFilter();
    }
  }

  /** @override */
  async _preClose(options) {
    await super._preClose(options);
    window.removeEventListener("resize", this.#onResize);
  }

  /* -------------------------------------------- */
  /*  Updates from outside                        */
  /* -------------------------------------------- */

  /**
   * Redraw the open panel if it shows something that changed.
   * @param {string} [panel]  The panel the change concerns; omitted, any open panel.
   */
  refresh(panel) {
    if ( !this.rendered || !this.#panel ) return;
    if ( panel && (panel !== this.#panel) ) return;
    this.#renderPanel();
  }

  /** Redraw the panel, keeping the GM's place in the filter box if they were typing. */
  async #renderPanel() {
    const active = document.activeElement;
    const typing = !!active?.matches("input[data-filter]") && this.element.contains(active);
    const caret = typing ? active.selectionStart : null;
    await this.render({ parts: ["panel"] });
    const input = typing ? this.element.querySelector("input[data-filter]") : null;
    if ( input ) {
      input.focus();
      input.setSelectionRange(caret, caret);
    }
  }

  /** Open a panel (or close it with null). */
  #setPanel(panel) {
    if ( panel !== this.#panel ) this.#filter = "";
    this.#panel = panel;
    return this.render();
  }

  /* -------------------------------------------- */
  /*  Placement and dragging                      */
  /* -------------------------------------------- */

  /** Position the palette, kept inside the window, and pick which way its panel opens. */
  #place({ left, top }) {
    const el = this.element;
    if ( !el ) return { left, top };
    const bar = el.querySelector(".ar-palette-bar") ?? el;
    const maxLeft = Math.max(EDGE, window.innerWidth - bar.offsetWidth - EDGE);
    const maxTop = Math.max(EDGE, window.innerHeight - bar.offsetHeight - EDGE);
    const x = Math.round(Math.min(Math.max(EDGE, left), maxLeft));
    const y = Math.round(Math.min(Math.max(EDGE, top), maxTop));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.classList.toggle("ar-open-up", y > (window.innerHeight / 2));
    el.classList.toggle("ar-open-left", x > (window.innerWidth / 2));
    return { left: x, top: y };
  }

  #onDragStart(event) {
    const grip = event.target.closest("[data-drag]");
    if ( !grip || (event.button !== 0) ) return;
    event.preventDefault();
    const el = this.element;
    const start = { x: event.clientX, y: event.clientY, left: el.offsetLeft, top: el.offsetTop };
    let last = { left: start.left, top: start.top };
    grip.setPointerCapture(event.pointerId);
    el.classList.add("ar-dragging");
    const move = e => {
      last = this.#place({ left: start.left + e.clientX - start.x, top: start.top + e.clientY - start.y });
    };
    const end = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", end);
      grip.removeEventListener("pointercancel", end);
      el.classList.remove("ar-dragging");
      if ( (last.left !== start.left) || (last.top !== start.top) ) this.#saveState(last);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
  }

  /** Hide rows that do not match the filter text. */
  #applyFilter() {
    const text = this.#filter.trim().toLocaleLowerCase();
    for ( const row of this.element.querySelectorAll("[data-filter-text]") ) {
      row.hidden = !!text && !row.dataset.filterText.toLocaleLowerCase().includes(text);
    }
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  static #onTogglePanel(event, target) {
    const panel = target.dataset.panel;
    this.#setPanel(panel === this.#panel ? null : panel);
  }

  static async #onToggleCollapsed() {
    this.#panel = null;
    await this.#saveState({ collapsed: !this.#state().collapsed });
    this.render();
  }

  static #onExitStage() {
    this.#onExit?.();
  }

  /** One click moves everyone to the scene. */
  static async #onActivateScene(event, target) {
    const scene = game.scenes.get(target.closest("[data-id]")?.dataset.id);
    if ( scene && !scene.active ) await scene.activate();
  }

  /** Look at a scene yourself, without moving the players. */
  static async #onViewScene(event, target) {
    const scene = game.scenes.get(target.closest("[data-id]")?.dataset.id);
    if ( scene ) await scene.view();
  }

  static async #onApplyMood(event, target) {
    const id = target.closest("[data-id]")?.dataset.id;
    if ( id ) await applyMood(id);
  }

  static async #onTogglePlaylist(event, target) {
    const playlist = game.playlists.get(target.closest("[data-id]")?.dataset.id);
    if ( !playlist ) return;
    if ( playlist.playing ) await playlist.stopAll();
    else await playlist.playAll();
  }

  static #onExpandPlaylist(event, target) {
    const id = target.closest("[data-id]")?.dataset.id;
    if ( !id ) return;
    if ( this.#expanded.has(id) ) this.#expanded.delete(id);
    else this.#expanded.add(id);
    this.#renderPanel();
  }

  static async #onToggleSound(event, target) {
    const playlist = game.playlists.get(target.closest("[data-playlist-id]")?.dataset.playlistId);
    const sound = playlist?.sounds.get(target.closest("[data-id]")?.dataset.id);
    if ( !sound ) return;
    if ( sound.playing ) await playlist.stopSound(sound);
    else await playlist.playSound(sound);
  }

  static async #onStopMusic() {
    await Promise.all(game.playlists.playing.map(p => p.stopAll()));
  }

  static async #onAddActor(event, target) {
    const actor = game.actors.get(target.closest("[data-id]")?.dataset.id);
    if ( actor ) await addMember(actor);
  }

  static async #onRemoveActor(event, target) {
    const actor = game.actors.get(target.closest("[data-id]")?.dataset.id);
    if ( actor ) await removeMember(actor);
  }
}
