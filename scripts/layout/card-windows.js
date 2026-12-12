import { BODY_CLASSES, MODULE_ID } from "../constants.js";

/**
 * Card windows (prototype): on the stage, a document sheet opens as a single card in the
 * middle of the screen, with the scene still showing on either side and its header buttons
 * in a column beside it. Only one card is open at a time; opening another closes the first.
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
  return Math.round(Math.min(width, window.innerWidth - (2 * (EDGE + BESIDE))));
}

/** The open card, if any. */
let current = null;

const onStage = () => document.body.classList.contains(BODY_CLASSES.STAGE);

function isCardApp(app) {
  const name = app.document?.documentName;
  return CARD_DOCUMENTS.has(name) && (app.options?.window?.frame !== false);
}

/** Where a card sits: centred, below the mode switch, down to the party strip. */
function cardRect(app) {
  const width = cardWidth(app);
  const modeSwitch = document.querySelector(`#${MODULE_ID}-stage-bar .ar-mode-switch`);
  const top = modeSwitch ? Math.round(modeSwitch.getBoundingClientRect().bottom + (EDGE / 2)) : EDGE;
  const strip = document.getElementById(`${MODULE_ID}-party-strip`);
  const stripTop = strip?.getBoundingClientRect().top;
  const bottom = (stripTop && (stripTop > window.innerHeight * 0.5)) ? stripTop - EDGE : window.innerHeight - EDGE;
  return {
    left: Math.round((window.innerWidth - width) / 2),
    top,
    width,
    height: Math.round(bottom - top)
  };
}

/** Hook: renderApplicationV2. Turn a newly opened sheet into the card. */
export function onRenderApplication(app, element, context, options) {
  if ( !onStage() || !isCardApp(app) || !options.isFirstRender ) return;
  element.classList.add(CARD_CLASS);
  app.setPosition(cardRect(app));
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
