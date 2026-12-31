import { MODULE_ID, SETTINGS, getSetting, modulePath } from "./constants.js";
import { getStats } from "./mapping/values.js";
import { runAction } from "./mapping/actions.js";
import { addMember, getMembers, removeMember, resetRoster, setOrder } from "./party-roster.js";
import { StatEditor } from "./stat-editor.js";
import { insertLayer } from "./layers.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const L = "ALCHEMICAL_REACTION.PartyStrip";

const CARD_TEMPLATE = modulePath("templates/party-strip/card.hbs");
const STAT_PARTIAL = modulePath("templates/party-strip/stat.hbs");

/** Stats shown on the card itself; the hover panel shows all of them. */
const PRIMARY_STATS = 4;

/** Pips and tracks longer than this are drawn as bars. */
const MAX_BOXES = 20;

/** Length of the pulse on a changed value; matches the ar-pulse animation in the CSS. */
const PULSE_MS = 650;

/** Drag type for reordering cards, distinct from Foundry's own document drags. */
const CARD_DRAG_TYPE = "application/x-alchemical-reaction-card";

/**
 * The party strip: a row of character cards along the bottom of the stage.
 *
 * Each card is its own render part ("card-<actorId>"), so a change to one actor re-renders
 * one card, not the strip. Parts are configured per render from the roster.
 */
export class PartyStrip extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-party-strip`,
    classes: ["ar-party-strip"],
    tag: "section",
    window: {
      frame: false,
      positioned: false
    },
    actions: {
      openSheet: PartyStrip.#onOpenSheet,
      runAction: PartyStrip.#onRunAction,
      toggleCollapse: PartyStrip.#onToggleCollapse
    }
  };

  static PARTS = {
    controls: { template: modulePath("templates/party-strip/controls.hbs") }
  };

  /** Members as of the current render. */
  #members = [];

  /** The last card data built per actor, for the editor and for click handlers. */
  #cards = new Map();

  /** Last shown value per actor and path, to pulse values that changed. */
  #previous = new Map();

  /** When each "actorId|path" last changed, so a pulse carries on across re-renders. */
  #pulseStarted = new Map();

  /** Cards (or "*" for the whole strip) whose re-render waited for typing to finish. */
  #deferred = new Set();

  editor = new StatEditor(this);

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  /** @override */
  _configureRenderOptions(options) {
    this.#members = getMembers();
    super._configureRenderOptions(options);
  }

  /** @override */
  _configureRenderParts(options) {
    const base = super._configureRenderParts(options);
    const parts = {};
    for ( const actor of this.#members ) {
      parts[`card-${actor.id}`] = { template: CARD_TEMPLATE, templates: [STAT_PARTIAL] };
    }
    parts.controls = base.controls;
    return parts;
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.isGM = game.user.isGM;
    context.collapsed = getSetting(SETTINGS.STRIP_COLLAPSED);
    context.empty = !this.#members.length;
    return context;
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    const partContext = await super._preparePartContext(partId, context, options);
    if ( !partId.startsWith("card-") ) return partContext;
    const actor = game.actors.get(partId.slice(5));
    return { ...partContext, card: actor ? this.#buildCard(actor) : null };
  }

  /**
   * After the mixin places the parts, remove cards that left the roster and put the rest in
   * roster order (the mixin only replaces or appends part elements).
   * @override
   */
  _replaceHTML(result, content, options) {
    const focus = captureStatFocus(content);
    super._replaceHTML(result, content, options);
    const order = this.#members.map(a => a.id);
    const wanted = new Set(order);
    const cards = new Map();
    for ( const el of content.querySelectorAll(":scope > .ar-card") ) {
      if ( !wanted.has(el.dataset.actorId) || cards.has(el.dataset.actorId) ) el.remove();
      else cards.set(el.dataset.actorId, el);
    }
    // Only move cards that are out of place: moving an element drops its keyboard focus.
    let previous = null;
    for ( const id of order ) {
      const el = cards.get(id);
      if ( !el ) continue;
      const expected = previous ? previous.nextElementSibling : content.firstElementChild;
      if ( el !== expected ) {
        if ( previous ) previous.after(el);
        else content.prepend(el);
      }
      previous = el;
    }
    const controls = content.querySelector(":scope > .ar-strip-controls");
    if ( controls && (controls !== content.lastElementChild) ) content.append(controls);
    restoreStatFocus(content, focus);
  }

  /** Place the strip just above the stage layer, still below Foundry's interface. @override */
  _insertElement(element) {
    insertLayer(element, ["stage"]);
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.editor.attach(this.element);
    this.#attachDragDrop(this.element);
    this._createContextMenu(() => this.#contextEntries(), ".ar-card", {
      fixed: true,
      jQuery: false,
      hookName: "getAlchemicalReactionPartyStripEntries",
      parentClassHooks: false
    });
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    this.applyCollapsed();
  }

  /** @override */
  async _preClose(options) {
    await super._preClose(options);
    this.editor.dispose();
  }

  /** Show cards as portraits only, or in full, from this user's setting. */
  applyCollapsed() {
    this.element?.classList.toggle("ar-collapsed", !!getSetting(SETTINGS.STRIP_COLLAPSED));
  }

  /* -------------------------------------------- */
  /*  Targeted updates                            */
  /* -------------------------------------------- */

  /** Re-render one actor's card, or wait if its value is being typed into. */
  renderCard(actorId) {
    if ( !this.rendered ) return;
    if ( !this.#members.some(a => a.id === actorId) ) return;
    if ( this.editor.isEditing(actorId) ) {
      this.#deferred.add(actorId);
      return;
    }
    if ( this.#deferred.has("*") ) return this.renderStrip();
    this.#deferred.delete(actorId);
    this.render({ parts: [`card-${actorId}`] });
  }

  /** Re-render every card (membership, order or mapping changed). Waits for typing to finish. */
  renderStrip() {
    if ( !this.rendered ) return;
    if ( this.#members.some(a => this.editor.isEditing(a.id)) ) {
      this.#deferred.add("*");
      return;
    }
    this.#deferred.clear();
    this.render();
  }

  /** An actor changed. Membership may have changed too, if its ownership did. */
  onActorUpdated(actor, changes) {
    if ( "ownership" in changes ) return this.renderStrip();
    this.renderCard(actor.id);
  }

  /** Look up a stat as last rendered, for the editor. */
  getStat(actorId, index) {
    const card = this.#cards.get(actorId);
    const actor = game.actors.get(actorId);
    if ( !card || !actor ) return null;
    return { actor, stat: card.stats[index] };
  }

  /* -------------------------------------------- */
  /*  Card data                                   */
  /* -------------------------------------------- */

  #buildCard(actor) {
    const data = getStats(actor);
    const previous = this.#previous.get(actor.id);
    const shown = new Map();

    const stats = data.stats.map((raw, index) => {
      const pending = this.editor.pendingValue(actor.id, raw.path);
      const stat = (pending === undefined) ? { ...raw } : { ...raw, value: pending };
      shown.set(stat.path, stat.value);
      const key = `${actor.id}|${stat.path}`;
      const now = performance.now();
      if ( previous?.has(stat.path) && (previous.get(stat.path) !== stat.value) ) this.#pulseStarted.set(key, now);
      const started = this.#pulseStarted.get(key);
      const elapsed = (started === undefined) ? Infinity : now - started;
      if ( elapsed >= PULSE_MS ) this.#pulseStarted.delete(key);
      return decorateStat(stat, index, (elapsed < PULSE_MS) ? Math.round(elapsed) : null);
    });
    this.#previous.set(actor.id, shown);

    const card = {
      id: actor.id,
      name: actor.name,
      portrait: data.portrait,
      subtitle: data.subtitle,
      stats,
      primary: stats.slice(0, PRIMARY_STATS),
      hasMore: stats.length > PRIMARY_STATS,
      actions: actor.isOwner ? data.actions.map(a => ({ ...a, label: game.i18n.localize(a.label) })) : [],
      draggable: game.user.isGM,
      owner: actor.isOwner,
      // Only offer the sheet to someone who may open it (Limited or better), as core does.
      canView: actor.testUserPermission(game.user, "LIMITED")
    };
    this.#cards.set(actor.id, card);
    return card;
  }

  /* -------------------------------------------- */
  /*  Click actions                               */
  /* -------------------------------------------- */

  static #actorFor(target) {
    return game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
  }

  /** Open the system's own sheet. */
  static #onOpenSheet(event, target) {
    openSheet(PartyStrip.#actorFor(target));
  }

  /** Run one of the mapping's actions. */
  static #onRunAction(event, target) {
    const actor = PartyStrip.#actorFor(target);
    const action = this.#cards.get(actor?.id)?.actions[Number(target.dataset.index)];
    if ( actor && action ) runAction(actor, action, { event });
  }

  static #onToggleCollapse() {
    game.settings.set(MODULE_ID, SETTINGS.STRIP_COLLAPSED, !getSetting(SETTINGS.STRIP_COLLAPSED));
  }

  /* -------------------------------------------- */
  /*  Context menu                                */
  /* -------------------------------------------- */

  #contextEntries() {
    const actorOf = target => game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
    return [
      {
        label: `${L}.OpenSheet`,
        icon: "fa-solid fa-id-card",
        onClick: (event, target) => openSheet(actorOf(target))
      },
      {
        label: `${L}.Remove`,
        icon: "fa-solid fa-user-minus",
        visible: () => game.user.isGM,
        onClick: (event, target) => {
          const actor = actorOf(target);
          if ( actor ) removeMember(actor);
        }
      },
      {
        label: `${L}.Reset`,
        icon: "fa-solid fa-users-rays",
        visible: () => game.user.isGM,
        onClick: () => resetRoster()
      }
    ];
  }

  /* -------------------------------------------- */
  /*  Drag and drop (GM)                          */
  /* -------------------------------------------- */

  #attachDragDrop(root) {
    root.addEventListener("dragstart", event => {
      const card = event.target.closest?.(".ar-card[draggable='true']");
      if ( !card || !game.user.isGM ) return;
      event.dataTransfer.setData(CARD_DRAG_TYPE, card.dataset.actorId);
      event.dataTransfer.effectAllowed = "move";
      card.classList.add("ar-dragging");
    });

    root.addEventListener("dragend", () => this.#clearDropMarkers());

    root.addEventListener("dragover", event => {
      if ( !game.user.isGM ) return;
      const types = event.dataTransfer.types;
      const reordering = types.includes(CARD_DRAG_TYPE);
      if ( !reordering && !types.includes("text/plain") ) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = reordering ? "move" : "copy";
      this.#clearDropMarkers(false);
      const card = event.target.closest(".ar-card");
      if ( card ) card.classList.add(isAfter(event, card) ? "ar-drop-after" : "ar-drop-before");
      else root.classList.add("ar-drop-target");
    });

    root.addEventListener("dragleave", event => {
      if ( !root.contains(event.relatedTarget) ) this.#clearDropMarkers(false);
    });

    root.addEventListener("drop", event => this.#onDrop(event));
  }

  async #onDrop(event) {
    if ( !game.user.isGM ) return;
    event.preventDefault();
    this.#clearDropMarkers();
    const targetCard = event.target.closest(".ar-card");

    // Reorder an existing card.
    const draggedId = event.dataTransfer.getData(CARD_DRAG_TYPE);
    if ( draggedId ) {
      const ids = this.#members.map(a => a.id).filter(id => id !== draggedId);
      let index = ids.length;
      if ( targetCard && (targetCard.dataset.actorId !== draggedId) ) {
        index = ids.indexOf(targetCard.dataset.actorId) + (isAfter(event, targetCard) ? 1 : 0);
      }
      ids.splice(index, 0, draggedId);
      return setOrder(ids);
    }

    // Add an actor dragged from the Actors directory.
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if ( data?.type !== "Actor" || !data.uuid ) return;
    const actor = await foundry.utils.fromUuid(data.uuid);
    if ( !actor || actor.pack || (actor.documentName !== "Actor") ) {
      ui.notifications.warn(`${L}.WorldActorsOnly`, { localize: true });
      return;
    }
    if ( actor.isToken ) return ui.notifications.warn(`${L}.WorldActorsOnly`, { localize: true });
    await addMember(actor);
  }

  #clearDropMarkers(includeDragging = true) {
    const root = this.element;
    if ( !root ) return;
    root.classList.remove("ar-drop-target");
    for ( const el of root.querySelectorAll(".ar-drop-before, .ar-drop-after") ) {
      el.classList.remove("ar-drop-before", "ar-drop-after");
    }
    if ( includeDragging ) root.querySelector(".ar-dragging")?.classList.remove("ar-dragging");
  }
}

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

/**
 * Note which stat has keyboard focus inside the strip, so it can be focused again after
 * its card is re-rendered (re-rendering replaces the element).
 */
function captureStatFocus(content) {
  const active = document.activeElement;
  if ( !active?.matches?.(".ar-stat") || !content.contains(active) ) return null;
  return {
    actorId: active.closest("[data-actor-id]")?.dataset.actorId,
    index: active.dataset.index,
    inDetails: !!active.closest(".ar-card-details")
  };
}

function restoreStatFocus(content, focus) {
  if ( !focus || content.contains(document.activeElement) ) return;
  const card = content.querySelector(`.ar-card[data-actor-id="${focus.actorId}"]`);
  const scope = card?.querySelector(focus.inDetails ? ".ar-card-details" : ".ar-card-body");
  scope?.querySelector(`.ar-stat[data-index="${focus.index}"]`)?.focus({ preventScroll: true });
}

function isAfter(event, card) {
  const rect = card.getBoundingClientRect();
  // The strip is a column on the stage layout and a row otherwise.
  const column = getComputedStyle(card.parentElement).flexDirection.startsWith("column");
  if ( column ) return event.clientY > (rect.top + (rect.height / 2));
  return event.clientX > (rect.left + (rect.width / 2));
}

/**
 * Add what the templates need to draw a stat: its text, bar fill or boxes.
 * @param {object} stat   A stat from getStats, possibly with a pending value.
 * @param {number} index  Its position in the mapping, used by the editor.
 * @param {number|null} pulseElapsed  Milliseconds into its change pulse, or null for none.
 */
function decorateStat(stat, index, pulseElapsed) {
  const s = { ...stat, index, pulse: pulseElapsed !== null, pulseOffset: `-${pulseElapsed ?? 0}ms` };
  let display = s.display;
  if ( ["pips", "track"].includes(display) && ((s.max ?? 0) > MAX_BOXES) ) display = "bar";
  s.display = display;
  s.isBar = display === "bar";
  s.isBoxes = (display === "pips") || (display === "track");
  s.isNumeric = typeof s.value === "number";

  if ( !s.valid ) s.text = "—";
  else if ( (s.max !== null) && (display !== "text") ) s.text = `${s.value} / ${s.max}`;
  else s.text = String(s.value);
  s.tooltip = `${s.label}: ${s.text}`;

  if ( s.valid && s.isBar ) {
    const fraction = (s.max > 0) ? Math.min(Math.max(s.value / s.max, 0), 1) : 0;
    s.fill = `${Math.round(fraction * 1000) / 10}%`;
    s.negative = s.value < 0;
  }
  if ( s.valid && s.isBoxes ) {
    s.boxes = Array.from({ length: Math.max(0, s.max) }, (_, i) => ({ value: i + 1, filled: i < s.value }));
  }
  s.nudgeable = s.valid && s.editable && s.isNumeric;
  return s;
}

/**
 * Open an actor's sheet exactly as the Actors sidebar does: the sheet keeps its own size and
 * the position the user last left it at. Never pass position options here.
 * @param {Actor} [actor]
 */
function openSheet(actor) {
  const sheet = actor?.sheet;
  if ( !sheet ) return;
  if ( sheet.rendered ) sheet.bringToFront();
  else sheet.render({ force: true });
}
