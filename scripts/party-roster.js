import { MODULE_ID, SETTINGS, getSetting } from "./constants.js";

/**
 * The party roster: which actors the party strip shows, and in what order.
 *
 * By default every player-owned actor is a member. The world setting only stores the GM's
 * changes to that default, so new player characters join automatically:
 *   added:   actor ids shown even though no player owns them
 *   removed: player-owned actor ids the GM has taken off the strip
 *   order:   actor ids in the GM's chosen order; members not listed follow, by name
 */

/** Read the roster setting, tolerating missing or malformed data. */
function readRoster() {
  const raw = getSetting(SETTINGS.PARTY_ROSTER) ?? {};
  const ids = v => (Array.isArray(v) ? v.filter(id => typeof id === "string") : []);
  return { added: ids(raw.added), removed: ids(raw.removed), order: ids(raw.order) };
}

/** The actors on the strip, in order. */
export function getMembers() {
  const roster = readRoster();
  const removed = new Set(roster.removed);
  const members = new Map();
  for ( const actor of game.actors ) {
    if ( actor.hasPlayerOwner && !removed.has(actor.id) ) members.set(actor.id, actor);
  }
  for ( const id of roster.added ) {
    const actor = game.actors.get(id);
    if ( actor ) members.set(id, actor);
  }
  const rank = new Map(roster.order.map((id, i) => [id, i]));
  return Array.from(members.values()).sort((a, b) => {
    const ra = rank.get(a.id) ?? Infinity;
    const rb = rank.get(b.id) ?? Infinity;
    if ( ra !== rb ) return ra - rb;
    return a.name.localeCompare(b.name, game.i18n.lang);
  });
}

/** Is this actor on the strip? */
export function isMember(actor) {
  return getMembers().some(a => a.id === actor.id);
}

/* -------------------------------------------- */
/*  GM edits                                    */
/* -------------------------------------------- */

async function writeRoster(roster) {
  if ( !game.user.isGM ) return;
  await game.settings.set(MODULE_ID, SETTINGS.PARTY_ROSTER, roster);
}

/** Put an actor on the strip, at the end. */
export async function addMember(actor) {
  const roster = readRoster();
  roster.removed = roster.removed.filter(id => id !== actor.id);
  if ( !actor.hasPlayerOwner && !roster.added.includes(actor.id) ) roster.added.push(actor.id);
  const order = getMembers().map(a => a.id).filter(id => id !== actor.id);
  roster.order = [...order, actor.id];
  await writeRoster(roster);
}

/** Take an actor off the strip. */
export async function removeMember(actor) {
  const roster = readRoster();
  roster.added = roster.added.filter(id => id !== actor.id);
  roster.order = roster.order.filter(id => id !== actor.id);
  if ( actor.hasPlayerOwner && !roster.removed.includes(actor.id) ) roster.removed.push(actor.id);
  await writeRoster(roster);
}

/** Save a new order for the strip. */
export async function setOrder(ids) {
  const roster = readRoster();
  roster.order = ids.filter(id => typeof id === "string");
  await writeRoster(roster);
}

/** Back to the default: every player-owned actor, by name. */
export async function resetRoster() {
  await writeRoster({ added: [], removed: [], order: [] });
}
