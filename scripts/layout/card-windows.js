import { BODY_CLASSES, MODULE_ID } from "../constants.js";

/**
 * Card windows (prototype): on the stage, a document sheet opens as a single card in the
 * middle of the screen, with the scene still showing on either side and its header buttons
 * in a column beside it. Only one card is open at a time; opening another closes the first.
 *
 * Images shown to players (Foundry's image popout) become cards too, sized to the picture.
 *
 * It is still the system's own sheet: this only places it and adds a class for the CSS.
 * With the stage off nothing here runs, and turning the stage off takes the class away.
 */

const CARD_CLASS = "ar-card-window";

/** Documents whose sheets become cards. */
const CARD_DOCUMENTS = new Set(["Actor", "Item", "JournalEntry", "JournalEntryPage"]);

/** Gap round the card and between the card and the party strip, in pixels. */
const EDGE = 16;

/** Room kept beside the card for its button column. */
const BESIDE = 56;

/**
 * The card's width: the width the sheet was designed for, so its layout is never squeezed;
 * a third of the screen, within reason, for a sheet that sizes itself. Never wider than the
 * screen leaves room for.
 */
function cardWidth(app) {
  const own = Number(app.options?.position?.width);
  const fallback = Math.min(760, Math.max(520, window.innerWidth * 0.34));
  const width = (Number.isFinite(own) && (own > 0)) ? own : fallback;
  return Math.round(Math.min(width, cardArea().width));
}

/** The open card, if any. */
let current = null;

const onStage = () => document.body.classList.contains(BODY_CLASSES.STAGE);

const isImage = app => app instanceof foundry.applications.apps.ImagePopout;

function isCardApp(app) {
  if ( app.options?.window?.frame === false ) return false;
  return isImage(app) || CARD_DOCUMENTS.has(app.document?.documentName);
}

/** The left edge of whatever is docked on the right (rails, an open panel, party portraits). */
function rightObstacle() {
  const selectors = [
    `#${MODULE_ID}-party-strip .ar-card`,
    `#${MODULE_ID}-palette .ar-palette-bar`,
    `#${MODULE_ID}-palette .ar-palette-panel:not([hidden])`,
    "#sidebar-tabs",
    "#sidebar-content.expanded"
  ];
  let left = window.innerWidth;
  for ( const el of document.querySelectorAll(selectors.join(", ")) ) {
    const rect = el.getBoundingClientRect();
    if ( !rect.width || (getComputedStyle(el).opacity === "0") ) continue;
    left = Math.min(left, rect.left);
  }
  return left;
}

/**
 * The room a card has: below the mode switch, above the dice bar, and clear of what is docked
 * on the right (kept centred, so the same margin is left on both sides).
 */
function cardArea() {
  const modeSwitch = document.querySelector(`#${MODULE_ID}-stage-bar .ar-mode-switch`);
  const top = modeSwitch ? Math.round(modeSwitch.getBoundingClientRect().bottom + (EDGE / 2)) : EDGE;
  const dice = document.querySelector(`#${MODULE_ID}-stage-bar .ar-dice-bar`)?.getBoundingClientRect();
  const bottom = (dice?.height && (dice.top > window.innerHeight * 0.5)) ? dice.top - (EDGE / 2) : window.innerHeight - EDGE;
  const margin = Math.max(EDGE + BESIDE, window.innerWidth - rightObstacle() + EDGE + BESIDE);
  return { top, height: Math.round(bottom - top), width: Math.max(320, window.innerWidth - (2 * margin)) };
}

/** Where a sheet card sits: centred, as tall as the room allows. */
function cardRect(app) {
  const width = cardWidth(app);
  const { top, height } = cardArea();
  return { left: Math.round((window.innerWidth - width) / 2), top, width, height };
}

/** Padding round a picture inside its card (core's figure padding, both sides). */
const FIGURE_PADDING = 32;

/** Where an image card sits: the picture as large as fits, at its own shape, centred in the room. */
function imageRect(app, element) {
  const area = cardArea();
  const media = element.querySelector("figure img, figure video");
  // Core sized the window to the picture before rendering; the element knows once it has loaded.
  const naturalW = media?.naturalWidth || media?.videoWidth || Number(app.options.position?.width) || 0;
  const naturalH = media?.naturalHeight || media?.videoHeight || Number(app.options.position?.height) || 0;
  const ratio = (naturalW > 0) && (naturalH > 0) ? naturalW / naturalH : 1;
  const caption = element.querySelector("figcaption")?.offsetHeight ?? 0;
  const roomW = area.width - FIGURE_PADDING;
  const roomH = area.height - FIGURE_PADDING - caption;
  let w = Math.min(roomW, roomH * ratio, Math.max(naturalW, 480));
  const h = w / ratio;
  w = Math.round(w + FIGURE_PADDING);
  const height = Math.round(h + FIGURE_PADDING + caption);
  return {
    left: Math.round((window.innerWidth - w) / 2),
    top: Math.round(area.top + ((area.height - height) / 2)),
    width: w,
    height
  };
}

/** Hook: renderApplicationV2. Turn a newly opened sheet into the card. */
export function onRenderApplication(app, element, context, options) {
  if ( !onStage() || !isCardApp(app) || !options.isFirstRender ) return;
  element.classList.add(CARD_CLASS);
  if ( isImage(app) ) {
    app.setPosition(imageRect(app, element));
    // Fit again once the picture has loaded and its real shape is known.
    const media = element.querySelector("figure img, figure video");
    const loaded = media && (media.complete || (media.readyState >= 1));
    if ( media && !loaded ) {
      const refit = () => { if ( app.rendered && element.classList.contains(CARD_CLASS) ) app.setPosition(imageRect(app, element)); };
      media.addEventListener(media.tagName === "VIDEO" ? "loadedmetadata" : "load", refit, { once: true });
    }
  }
  else app.setPosition(cardRect(app));
  if ( current && (current !== app) && current.rendered ) current.close();
  current = app;
}

/** Hook: closeApplicationV2. */
export function onCloseApplication(app) {
  if ( app === current ) current = null;
}

/** The stage was turned off: open sheets go back to being ordinary windows. */
export function releaseCards() {
  for ( const el of document.querySelectorAll(`.${CARD_CLASS}`) ) el.classList.remove(CARD_CLASS);
  current = null;
}
