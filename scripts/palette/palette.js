import { MODULE_ID, SETTINGS, getSetting, modulePath } from "../constants.js";
import { applyMood, clearMood, saveCurrentAsMood } from "../moods/apply.js";
import { MoodManager } from "../moods/manager.js";
import { addMember, removeMember } from "../party-roster.js";
import { moodsContext, musicContext, partyContext, scenesContext } from "./panels.js";
import { insertLayer } from "../layers.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.Palette";

/** Panels the palette can open, with their button icons. */
const PANELS = {
  scenes: "fa-solid fa-map",
  moods: "fa-solid fa-masks-theater",
  music: "fa-solid fa-music",
  party: "fa-solid fa-users"
};

/** Body property holding the rail's height, so Foundry's own tab rail can sit below it. */
const RAIL_HEIGHT = "--ar-palette-rail-height";

/** Body class while a palette panel is docked open. */
const DOCK_OPEN = "ar-palette-docked";

/**
 * The GM's tools on the stage, docked on the right like Alchemy's GM panel: a rail of
 * buttons (scenes, moods, music, party) above Foundry's own sidebar tabs, each opening its
 * panel in the docked column. A palette panel and Foundry's sidebar share that column, so
 * opening one closes the other. Leaving the stage is the Story / Tactical switch.
 */
export class GMPalette extends HandlebarsApplicationMixin(ApplicationV2) {

  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-palette`,
    classes: ["ar-palette"],
    tag: "aside",
    window: { frame: false, positioned: false },
    actions: {
      togglePanel: GMPalette.#onTogglePanel,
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

  /** The open panel, or null. */
  #panel = null;

  /** Playlists showing their tracks. */
  #expanded = new Set();

  /** Text in the open panel's filter box. */
  #filter = "";

  /** Keeps Foundry's tab rail below ours as the rail changes size. */
  #railObserver = new ResizeObserver(entries => {
    const height = entries[0]?.borderBoxSize?.[0]?.blockSize ?? entries[0]?.contentRect.height ?? 0;
    document.body.style.setProperty(RAIL_HEIGHT, `${Math.round(height)}px`);
  });

  /** Foundry's sidebar opened: it takes the docked column, so our panel closes. */
  #onSidebar = (sidebar, collapsed) => {
    if ( !collapsed && this.#panel ) this.#setPanel(null);
  };

  /**
   * Insert after the stage chat or party strip: above the stage, strip and chat, below Foundry's
   * own interface and windows.
   * @override
   */
  _insertElement(element) {
    insertLayer(element, ["chat", "party-strip", "stage"]);
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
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
    this.#hook = Hooks.on("collapseSidebar", this.#onSidebar);
  }

  /** The collapseSidebar hook id. */
  #hook = null;

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    document.body.classList.toggle(DOCK_OPEN, !!this.#panel);
    // A render replaces the rail element: watch the new one.
    this.#railObserver.disconnect();
    const rail = this.element.querySelector(".ar-palette-bar");
    if ( rail ) this.#railObserver.observe(rail);
    const input = this.element.querySelector("input[data-filter]");
    if ( input ) {
      input.value = this.#filter;
      this.#applyFilter();
    }
  }

  /** @override */
  async _preClose(options) {
    await super._preClose(options);
    this.#railObserver.disconnect();
    Hooks.off("collapseSidebar", this.#hook);
    document.body.style.removeProperty(RAIL_HEIGHT);
    document.body.classList.remove(DOCK_OPEN);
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

  /** Open a panel (or close it with null). It shares the docked column with Foundry's sidebar. */
  #setPanel(panel) {
    if ( panel !== this.#panel ) this.#filter = "";
    this.#panel = panel;
    if ( panel && ui.sidebar?.expanded ) ui.sidebar.collapse();
    return this.render();
  }

  /* -------------------------------------------- */
  /*  Filter                                      */
  /* -------------------------------------------- */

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
