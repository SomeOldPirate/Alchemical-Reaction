import { MODULE_ID } from "../constants.js";

/** Named callbacks registered through the API. */
const callbacks = new Map();

/**
 * Register a named callback that mappings can reference with { "callback": id }.
 * It is called as fn(actor, { event, action }).
 * @param {string} id
 * @param {Function} fn
 * @returns {boolean}
 */
export function registerAction(id, fn) {
  if ( (typeof id !== "string") || !id || (typeof fn !== "function") ) {
    console.error(`${MODULE_ID} | registerAction needs an id string and a function.`);
    return false;
  }
  callbacks.set(id, fn);
  return true;
}

/**
 * Run a mapping action for an actor. Failures are reported, never thrown.
 * @param {Actor} actor
 * @param {object} action   A normalised action from the mapping.
 * @param {object} [options]
 * @param {Event} [options.event]
 */
export async function runAction(actor, action, { event } = {}) {
  try {
    if ( action.function ) {
      const parts = action.function.split(".");
      const name = parts.pop();
      const owner = parts.length ? foundry.utils.getProperty(actor, parts.join(".")) : actor;
      const fn = owner?.[name];
      if ( typeof fn !== "function" ) throw new Error(`actor.${action.function} is not a function`);
      return await fn.apply(owner, action.args ?? []);
    }
    if ( action.uuid ) {
      const macro = await foundry.utils.fromUuid(action.uuid);
      if ( macro?.documentName !== "Macro" ) throw new Error(`no macro found at ${action.uuid}`);
      return await macro.execute({ actor, event });
    }
    if ( action.api ) {
      const parts = action.api.split(".");
      const name = parts.pop();
      const owner = foundry.utils.getProperty(globalThis, parts.join("."));
      const fn = owner?.[name];
      if ( typeof fn !== "function" ) throw new Error(`${action.api} is not a function (is its system active?)`);
      return await fn.call(owner, actor, ...(action.args ?? []));
    }
    if ( action.callback ) {
      const fn = callbacks.get(action.callback);
      if ( !fn ) throw new Error(`no callback registered as "${action.callback}"`);
      return await fn(actor, { event, action });
    }
  } catch(err) {
    console.error(`${MODULE_ID} | Action "${action.label}" failed for ${actor.name}.`, err);
    ui.notifications.error(game.i18n.format("ALCHEMICAL_REACTION.Notifications.ActionFailed", {
      action: game.i18n.localize(action.label), actor: actor.name
    }));
  }
}
