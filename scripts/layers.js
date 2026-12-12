import { MODULE_ID } from "./constants.js";

/**
 * Insert one of the module's full-screen layers into the page, in the module's layer order:
 * board, stage, party strip, chat, GM palette, then Foundry's #interface.
 *
 * Every layer is a direct child of <body>. A position: fixed element is placed against the
 * window only if no ancestor has a transform, filter or containment; Foundry may wrap the
 * canvas in such a container, so a layer is never put inside whatever holds #board, only
 * after the body-level element that contains it.
 *
 * @param {HTMLElement} element
 * @param {string[]} after  Ids of the module's layers this one sits above, nearest first
 *                          (without the module prefix). The board is always the last resort.
 */
export function insertLayer(element, after = []) {
  const existing = document.getElementById(element.id);
  if ( existing && (existing !== element) ) {
    existing.remove();
  }
  for ( const id of after ) {
    const anchor = document.getElementById(`${MODULE_ID}-${id}`);
    if ( anchor?.parentElement === document.body ) return anchor.after(element);
  }
  const board = bodyLevel(document.getElementById("board"));
  if ( board ) return board.after(element);
  const ui = document.getElementById("interface");
  if ( ui?.parentElement === document.body ) return ui.before(element);
  document.body.prepend(element);
}

/** The child of <body> that contains an element, or null. */
function bodyLevel(element) {
  let node = element;
  while ( node && (node.parentElement !== document.body) ) node = node.parentElement;
  return node ?? null;
}
