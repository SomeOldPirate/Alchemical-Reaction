import { MODULE_ID, SETTINGS, getSetting, modulePath } from "./constants.js";
import { StageSceneData } from "./scene-flags.js";
import { getActiveMood } from "./moods/data.js";
import { moodStateFor } from "./moods/apply.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** How long to wait for a new background to load before fading to it anyway. */
const MEDIA_TIMEOUT_MS = 4000;

/**
 * The full-screen stage layer. It sits directly above the canvas (#board) and below
 * Foundry's own interface and windows, so sheets, dialogs and notifications stay on top.
 * The canvas itself is never removed or modified.
 *
 * The template renders once; after that, scene art is swapped by crossfading "slides"
 * inside .ar-stage-layers, so a change never re-renders the whole layer.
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

  /** Identity of what the current slide shows, to skip no-op updates. */
  #slideKey = null;

  /** Incremented per slide build so a slow load cannot land after a newer one. */
  #buildId = 0;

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

  /** @override */
  async _preClose(options) {
    await super._preClose(options);
    this.element?.querySelectorAll(".ar-stage-slide").forEach(disposeSlide);
  }

  /* -------------------------------------------- */

  /**
   * Show a scene on the stage, crossfading from whatever is showing now.
   * @param {Scene} scene
   * @param {object} [options]
   * @param {boolean} [options.titleCard=false]  Play the title card (on a scene change).
   */
  async showScene(scene, { titleCard = false, moodChanged = false } = {}) {
    if ( !this.rendered ) return;
    const state = resolveSceneState(scene);
    this.#applyGrade(state.grade);
    const key = JSON.stringify([state.background, state.overlay]);

    // Titles: the scene's on arriving from another scene; the mood's when a mood is applied.
    const title = (moodChanged && state.moodTitle) ? state.moodTitle : (titleCard ? state.title : null);

    if ( key !== this.#slideKey ) {
      this.#slideKey = key;
      const buildId = ++this.#buildId;
      const slide = createSlide(state);
      await waitForMedia(slide);
      if ( (buildId !== this.#buildId) || !this.rendered ) return disposeSlide(slide);
      this.#crossfadeTo(slide);
    }

    if ( title ) this.#playTitle(title);
  }

  /**
   * Colour grade: CSS filters on the art and a tint layer above it, both transitioning over
   * the crossfade duration so a mood change fades in with its art.
   */
  #applyGrade(grade) {
    const el = this.element;
    const duration = Math.max(0, Number(getSetting(SETTINGS.CROSSFADE_DURATION)) || 0);
    el.style.setProperty("--ar-grade-duration", `${duration}ms`);
    el.style.setProperty("--ar-grade-brightness", String(grade.brightness));
    el.style.setProperty("--ar-grade-contrast", String(grade.contrast));
    el.style.setProperty("--ar-grade-saturation", String(grade.saturation));
    el.style.setProperty("--ar-grade-hue", `${grade.hue}deg`);
    el.style.setProperty("--ar-grade-tint-strength", String(grade.tint ? grade.tintStrength : 0));
    if ( grade.tint ) el.style.setProperty("--ar-grade-tint", grade.tint);
  }

  /* -------------------------------------------- */

  /** Fade a new slide in over the current ones, then remove the old ones. */
  #crossfadeTo(slide) {
    const container = this.element.querySelector(".ar-stage-layers");
    const duration = Math.max(0, Number(getSetting(SETTINGS.CROSSFADE_DURATION)) || 0);
    const previous = Array.from(container.children);
    slide.style.setProperty("--ar-fade-duration", `${duration}ms`);
    container.append(slide);
    void slide.offsetWidth; // Commit the starting opacity so the transition runs.
    slide.classList.add("ar-visible");
    setTimeout(() => previous.forEach(disposeSlide), duration + 50);
  }

  /** Play the title card: fade in, hold, fade out, then remove itself. */
  #playTitle({ name, subtitle }) {
    const host = this.element.querySelector(".ar-stage-title-host");
    host.replaceChildren();
    const card = document.createElement("div");
    card.classList.add("ar-stage-title");
    const h = document.createElement("h1");
    h.textContent = name;
    card.append(h);
    if ( subtitle ) {
      const p = document.createElement("p");
      p.textContent = subtitle;
      card.append(p);
    }
    // animationend fires for the fade-in too; only the fade-out removes the card.
    card.addEventListener("animationend", event => {
      if ( event.animationName === "ar-title-out" ) card.remove();
    });
    host.append(card);
  }
}

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

/**
 * Work out what the stage should show for a scene: its stage options, the Level this client
 * is viewing (v14 keeps scene art on Levels; the old Scene#background is a deprecated shim,
 * so it is not read here), and the active mood on top.
 * @param {Scene} scene
 */
function resolveSceneState(scene) {
  return moodStateFor(scene, StageSceneData.fromScene(scene), getActiveMood(scene));
}

/** Build the DOM for one slide: background colour, background media and optional overlay. */
function createSlide({ background, overlay }) {
  const slide = document.createElement("div");
  slide.classList.add("ar-stage-slide", `ar-fit-${background.fit}`);
  if ( background.color ) slide.style.setProperty("--ar-slide-color", background.color);
  if ( background.src ) slide.append(createMedia(background.src, "ar-stage-background"));
  if ( overlay ) {
    const el = createMedia(overlay.src, "ar-stage-overlay");
    el.style.mixBlendMode = overlay.blend;
    el.style.opacity = String(overlay.opacity);
    slide.append(el);
  }
  return slide;
}

/** An <img> or a muted, looping <video>, depending on the file extension. */
function createMedia(src, className) {
  const isVideo = foundry.helpers.media.VideoHelper.hasVideoExtension(src);
  const el = document.createElement(isVideo ? "video" : "img");
  el.classList.add(className);
  if ( isVideo ) {
    Object.assign(el, { autoplay: true, loop: true, muted: true, playsInline: true, preload: "auto" });
    el.setAttribute("muted", "");
  }
  else {
    el.alt = "";
    el.decoding = "async";
  }
  el.src = src;
  return el;
}

/** Resolve once every image or video in a slide can be shown, or after a timeout. */
function waitForMedia(slide) {
  const waits = Array.from(slide.querySelectorAll("img, video"), el => new Promise(resolve => {
    if ( el instanceof HTMLImageElement ) return el.decode().then(resolve, resolve);
    if ( el.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA ) return resolve();
    el.addEventListener("loadeddata", resolve, { once: true });
    el.addEventListener("error", resolve, { once: true });
  }));
  const timeout = new Promise(resolve => setTimeout(resolve, MEDIA_TIMEOUT_MS));
  return Promise.race([Promise.all(waits), timeout]);
}

/** Remove a slide, stopping and releasing any video in it. */
function disposeSlide(slide) {
  for ( const video of slide.querySelectorAll("video") ) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  slide.remove();
}
