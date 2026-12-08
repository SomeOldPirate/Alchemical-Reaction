/**
 * The compact view of a roll message: the total first, then the formula. Read only from the
 * message's own Roll objects, so it works for any system that rolls through core Rolls.
 */

/** Plain text from HTML, parsed inertly (no scripts, no image loads). */
export function plainText(html) {
  if ( !html ) return "";
  return new DOMParser().parseFromString(String(html), "text/html").body.textContent.trim();
}

/**
 * @param {ChatMessage} message
 * @returns {{hidden: boolean, total: string, formula: string, others: string[], flavor: string,
 *   speaker: string, natural: "max"|"min"|null}|null}  Null when the message has no rolls.
 */
export function summarizeRoll(message) {
  const rolls = (message.rolls ?? []).filter(r => r?.evaluated !== false);
  if ( !rolls.length ) return null;
  const speaker = message.alias || message.author?.name || "";
  const flavor = plainText(message.flavor);
  if ( !message.isContentVisible ) {
    return { hidden: true, total: "?", formula: "", others: [], flavor, speaker, natural: null };
  }
  const [first, ...rest] = rolls;
  return {
    hidden: false,
    total: String(first.total ?? "?"),
    formula: first.formula ?? "",
    others: rest.map(r => String(r.total ?? "?")),
    flavor,
    speaker,
    natural: naturalResult(first)
  };
}

/** A single die rolled alone: did it come up highest or lowest? */
function naturalResult(roll) {
  const dice = roll.dice ?? [];
  if ( dice.length !== 1 ) return null;
  const results = dice[0].results?.filter(r => r.active !== false) ?? [];
  if ( results.length !== 1 ) return null;
  const faces = dice[0].faces;
  if ( !faces || (faces < 3) ) return null;
  if ( results[0].result === faces ) return "max";
  if ( results[0].result === 1 ) return "min";
  return null;
}
