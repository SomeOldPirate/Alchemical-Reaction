import { MODULE_ID } from "./constants.js";

/** Wait this long after the last nudge before writing, so a wheel spin is one update. */
const NUDGE_DELAY_MS = 350;

/** Pixels of trackpad scroll per step, for pixel-mode wheel events. */
const WHEEL_PIXELS_PER_STEP = 40;

const BOUNDED = new Set(["bar", "pips", "track"]);

/**
 * In-place editing for the party strip. No edit mode and no save button:
 *  - click a value to type a new one; Enter or blur commits, Escape cancels
 *  - mouse wheel, + / − keys, arrow keys or the small −/+ buttons nudge by the stat's step
 *  - click a box on a track or pips to set the value to it (click the last filled box to clear it)
 * Every write goes through actor.update, so permissions, system validation and other
 * modules' hooks all apply as normal.
 */
export class StatEditor {
  /**
   * @param {object} strip  The party strip. Needs getStat(actorId, index) → { actor, stat }
   *                        and renderCard(actorId).
   */
  constructor(strip) {
    this.strip = strip;
  }

  /** Optimistic values not yet confirmed by the server, keyed "actorId|path". */
  #pending = new Map();

  /** The card being typed into, if any: { actorId, input }. */
  #editing = null;

  /** Accumulated pixel-mode wheel delta. */
  #wheelAccumulator = 0;

  /** Is a value on this actor's card being typed into right now? */
  isEditing(actorId) {
    return this.#editing?.actorId === actorId;
  }

  /** A value waiting to be written, which displays should show instead of the actor's. */
  pendingValue(actorId, path) {
    return this.#pending.get(`${actorId}|${path}`)?.value;
  }

  /* -------------------------------------------- */
  /*  Listeners                                   */
  /* -------------------------------------------- */

  /** Attach delegated listeners to the strip's root element (once, on first render). */
  attach(root) {
    root.addEventListener("click", this.#onClick.bind(this));
    root.addEventListener("wheel", this.#onWheel.bind(this), { passive: false });
    root.addEventListener("keydown", this.#onKeyDown.bind(this));
  }

  /** Find the editable stat element an event happened in, with what it refers to. */
  #resolve(target) {
    const el = target.closest?.(".ar-stat[data-editable]");
    const card = el?.closest("[data-actor-id]");
    if ( !el || !card ) return null;
    const resolved = this.strip.getStat(card.dataset.actorId, Number(el.dataset.index));
    if ( !resolved?.stat?.valid || !resolved.stat.editable ) return null;
    return { el, ...resolved };
  }

  #onClick(event) {
    if ( event.target.closest("input") ) return;
    const hit = this.#resolve(event.target);
    if ( !hit ) return;

    const nudge = event.target.closest("[data-nudge]");
    if ( nudge ) {
      event.preventDefault();
      return this.nudge(hit, Number(nudge.dataset.nudge));
    }
    const box = event.target.closest(".ar-box[data-value]");
    if ( box ) {
      event.preventDefault();
      const n = Number(box.dataset.value);
      return this.#write(hit, (hit.stat.value === n) ? n - 1 : n, { immediate: true });
    }
    if ( event.target.closest(".ar-stat-value") ) {
      event.preventDefault();
      this.beginEdit(hit);
    }
  }

  #onWheel(event) {
    const hit = this.#resolve(event.target);
    if ( !hit || this.isEditing(hit.actor.id) ) return;
    event.preventDefault();
    // One step per wheel notch. A notch arrives as one event (of ~50-120 px in pixel mode);
    // trackpads send many small events, which add up to a step every WHEEL_PIXELS_PER_STEP.
    let step = 0;
    if ( event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ) {
      if ( Math.sign(event.deltaY) !== Math.sign(this.#wheelAccumulator) ) this.#wheelAccumulator = 0;
      this.#wheelAccumulator += event.deltaY;
      if ( Math.abs(this.#wheelAccumulator) >= WHEEL_PIXELS_PER_STEP ) {
        step = Math.sign(this.#wheelAccumulator);
        this.#wheelAccumulator = 0;
      }
    }
    else step = Math.sign(event.deltaY);
    if ( step ) this.nudge(hit, -step); // Wheel up (negative deltaY) increases.
  }

  #onKeyDown(event) {
    if ( event.target.closest("input") ) return;
    const hit = this.#resolve(event.target);
    if ( !hit || (event.target !== hit.el) ) return;
    const up = ["+", "=", "ArrowUp", "ArrowRight"].includes(event.key);
    const down = ["-", "_", "ArrowDown", "ArrowLeft"].includes(event.key);
    if ( up || down ) this.nudge(hit, up ? 1 : -1);
    else if ( (event.key === "Enter") || (event.key === "F2") ) this.beginEdit(hit);
    else return;
    // Keep Foundry's own keybindings (and the canvas) from seeing these keys.
    event.preventDefault();
    event.stopPropagation();
  }

  /* -------------------------------------------- */
  /*  Editing                                     */
  /* -------------------------------------------- */

  /** Nudge a value by a number of steps. Shows at once; writes after a short pause. */
  nudge(hit, steps) {
    const current = this.pendingValue(hit.actor.id, hit.stat.path) ?? hit.stat.value;
    if ( typeof current !== "number" ) return;
    this.#write(hit, current + (steps * hit.stat.step), { immediate: false });
  }

  /** Replace the value with a text input. */
  beginEdit(hit) {
    this.#endEdit(false);
    const { el, actor, stat } = hit;
    const valueEl = el.querySelector(".ar-stat-value");
    if ( !valueEl ) return;

    const input = document.createElement("input");
    input.type = "text";
    input.className = "ar-stat-input";
    input.inputMode = (stat.display === "text") ? "text" : "decimal";
    input.value = String(this.pendingValue(actor.id, stat.path) ?? stat.value ?? "");
    input.setAttribute("aria-label", stat.label);
    el.classList.add("ar-editing");
    // Beside the value's container, which is hidden while editing.
    (el.querySelector(".ar-stat-main") ?? valueEl).after(input);

    this.#editing = { actorId: actor.id, input, hit };
    let done = false;
    const finish = commit => {
      if ( done ) return;
      done = true;
      this.#endEdit(commit);
    };
    input.addEventListener("keydown", event => {
      event.stopPropagation();
      if ( event.key === "Enter" ) { event.preventDefault(); finish(true); }
      else if ( event.key === "Escape" ) { event.preventDefault(); finish(false); }
    });
    input.addEventListener("blur", () => finish(true));
    input.focus();
    input.select();
  }

  /** Close the text input, writing its value if asked. */
  #endEdit(commit) {
    const editing = this.#editing;
    if ( !editing ) return;
    this.#editing = null;
    const { input, hit } = editing;
    input.remove();
    hit.el.classList.remove("ar-editing");

    if ( commit ) {
      const text = input.value.trim();
      if ( hit.stat.display === "text" ) {
        if ( text !== String(hit.stat.value) ) this.#write(hit, text, { immediate: true });
      }
      else if ( text !== "" ) {
        const n = Number(text);
        if ( Number.isFinite(n) && (n !== hit.stat.value) ) this.#write(hit, n, { immediate: true });
      }
    }
    this.strip.renderCard(editing.actorId);
  }

  /* -------------------------------------------- */
  /*  Writing                                     */
  /* -------------------------------------------- */

  /**
   * Show a new value straight away, then write it to the actor.
   * @param {object} hit
   * @param {number|string} value
   * @param {object} options
   * @param {boolean} options.immediate  Write now, rather than after the nudge pause.
   */
  #write(hit, value, { immediate }) {
    const { actor, stat } = hit;
    if ( typeof value === "number" ) value = clamp(stat, value);
    const key = `${actor.id}|${stat.path}`;
    const previous = this.#pending.get(key);
    const unchanged = (value === (previous?.value ?? stat.value));
    if ( unchanged && !previous ) return;

    clearTimeout(previous?.timer);
    const entry = { actor, path: stat.path, value, timer: null };
    this.#pending.set(key, entry);
    this.strip.renderCard(actor.id);
    if ( immediate ) this.#flush(key, entry);
    else entry.timer = setTimeout(() => this.#flush(key, entry), NUDGE_DELAY_MS);
  }

  async #flush(key, entry) {
    try {
      await entry.actor.update({ [entry.path]: entry.value });
    } catch(err) {
      console.error(`${MODULE_ID} | Could not save ${entry.path} on ${entry.actor.name}.`, err);
      ui.notifications.error(game.i18n.format("ALCHEMICAL_REACTION.Notifications.SaveFailed", {
        actor: entry.actor.name
      }));
    } finally {
      // A newer nudge may have replaced this entry while the update was in flight.
      if ( this.#pending.get(key) === entry ) this.#pending.delete(key);
      this.strip.renderCard(entry.actor.id);
    }
  }

  /** Drop timers and the text input, e.g. when the strip closes. Pending nudges are written. */
  dispose() {
    this.#endEdit(false);
    for ( const [key, entry] of this.#pending ) {
      if ( entry.timer ) {
        clearTimeout(entry.timer);
        this.#flush(key, entry);
      }
    }
  }
}

/** Keep a value inside the stat's bounds, and free of floating-point dust. */
function clamp(stat, value) {
  const lo = stat.min ?? (BOUNDED.has(stat.display) ? 0 : -Infinity);
  const hi = stat.max ?? Infinity;
  const clamped = Math.min(Math.max(value, lo), hi);
  return Number(clamped.toFixed(6));
}
