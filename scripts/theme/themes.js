import { MODULE_ID, SETTINGS, getSetting } from "../constants.js";
import { BUNDLED_THEMES } from "./bundled.js";

/**
 * Stage themes. A theme is a set of token values (colours, fonts, corner rounding) for the
 * module's own surfaces, plus optional variants that apply while <body> has a given class
 * (for a system's own day and night modes). Themes are turned into one <style> element in the
 * module's CSS layer, targeting only the module's elements, and removed when nothing needs it.
 */

/** Theme tokens, the CSS variable each sets, and how its value is checked. */
export const TOKENS = {
  stageBg: ["--ar-stage-bg", "color"],
  surface: ["--ar-surface", "color"],
  surfaceStrong: ["--ar-surface-strong", "color"],
  surfaceSoft: ["--ar-surface-soft", "color"],
  border: ["--ar-border", "color"],
  hover: ["--ar-hover", "color"],
  text: ["--ar-text", "color"],
  muted: ["--ar-muted", "color"],
  accent: ["--ar-accent", "color"],
  track: ["--ar-track", "color"],
  fill: ["--ar-fill", "color"],
  good: ["--ar-good", "color"],
  bad: ["--ar-bad", "color"],
  titleText: ["--ar-title-text", "color"],
  fontDisplay: ["--ar-font-display", "font-family"],
  fontBody: ["--ar-font-body", "font-family"],
  radius: ["--ar-radius", "border-radius"]
};

/** The module's themed elements. */
const SURFACES = ["stage", "party-strip", "palette", "chat", "theme-preview"]
  .map(id => `#${MODULE_ID}-${id}`).join(", ");

const STYLE_ID = `${MODULE_ID}-theme`;

/** Themes registered by systems and modules, by system id. */
const registered = new Map();

/** What currently needs the theme applied (the stage, the theme settings window). */
const holders = new Set();

/* -------------------------------------------- */
/*  Validation                                  */
/* -------------------------------------------- */

/** Is this a usable value for a token? Rejects anything that could break out of a declaration. */
function validValue(kind, value) {
  if ( (typeof value !== "string") || !value.trim() || /[;{}<>\\]/.test(value) ) return false;
  // var() fallbacks cannot be checked by CSS.supports; allow them for fonts only.
  if ( (kind === "font-family") && value.includes("var(") ) return /^[\w\s"',.()-]+$/.test(value);
  return CSS.supports(kind, value);
}

/** Keep only valid tokens. Returns [tokens, problems]. */
function cleanTokens(tokens, where) {
  const clean = {};
  const problems = [];
  for ( const [key, value] of Object.entries(tokens ?? {}) ) {
    const spec = TOKENS[key];
    if ( !spec ) problems.push(`${where}: unknown token "${key}"`);
    else if ( !validValue(spec[1], value) ) problems.push(`${where}: invalid value for "${key}"`);
    else clean[key] = value.trim();
  }
  return [clean, problems];
}

/**
 * Check a theme and keep its usable parts.
 * @param {object} theme  { label?, tokens, variants?: { [bodyClass]: tokens } }
 * @returns {{theme: object|null, problems: string[]}}
 */
export function normalizeTheme(theme, where = "theme") {
  if ( !theme || (typeof theme !== "object") ) return { theme: null, problems: [`${where}: not an object`] };
  const [tokens, problems] = cleanTokens(theme.tokens, where);
  const variants = {};
  for ( const [cls, values] of Object.entries(theme.variants ?? {}) ) {
    if ( !/^[A-Za-z_][\w-]*$/.test(cls) ) {
      problems.push(`${where}: invalid body class "${cls}"`);
      continue;
    }
    const [clean, more] = cleanTokens(values, `${where} (${cls})`);
    problems.push(...more);
    if ( Object.keys(clean).length ) variants[cls] = clean;
  }
  const label = (typeof theme.label === "string") ? theme.label : "";
  return { theme: { label, tokens, variants }, problems };
}

/* -------------------------------------------- */
/*  Registry and resolution                     */
/* -------------------------------------------- */

/**
 * Register a stage theme for a system (API). Replaces any earlier one for that system.
 * @returns {boolean}  False if nothing usable was in it.
 */
export function registerTheme(systemId, theme) {
  const { theme: clean, problems } = normalizeTheme(theme, `Theme for "${systemId}"`);
  for ( const p of problems ) console.warn(`${MODULE_ID} | ${p}`);
  if ( !clean || (!Object.keys(clean.tokens).length && !Object.keys(clean.variants).length) ) return false;
  registered.set(systemId, clean);
  if ( systemId === game.system?.id ) refreshTheme();
  return true;
}

/** The theme for the running system, if one is registered or bundled. */
export function getSystemTheme(systemId = game.system?.id) {
  if ( registered.has(systemId) ) return registered.get(systemId);
  const bundled = BUNDLED_THEMES[systemId];
  return bundled ? normalizeTheme(bundled, `Bundled theme "${systemId}"`).theme : null;
}

/** The GM's choices, turned into tokens on top of the base theme. */
function overrideTokens(settings) {
  const tokens = {};
  if ( settings.accent ) tokens.accent = String(settings.accent);
  const font = name => `"${String(name).replace(/["\\]/g, "")}", var(--font-body, sans-serif)`;
  if ( settings.fontDisplay ) tokens.fontDisplay = font(settings.fontDisplay);
  if ( settings.fontBody ) tokens.fontBody = font(settings.fontBody);
  if ( Number.isFinite(settings.radius) ) tokens.radius = `${settings.radius}px`;
  return cleanTokens(tokens, "Theme settings")[0];
}

/** The theme in use: the base (system or default) and the GM's overrides. */
export function getTheme() {
  const settings = readSettings();
  const base = (settings.base === "default") ? null : getSystemTheme();
  return {
    base: base ? "system" : "default",
    label: base?.label ?? "",
    tokens: base?.tokens ?? {},
    variants: base?.variants ?? {},
    overrides: overrideTokens(settings)
  };
}

function readSettings() {
  const raw = getSetting(SETTINGS.THEME);
  return (typeof raw?.toObject === "function") ? raw.toObject() : (raw ?? {});
}

/* -------------------------------------------- */
/*  Applying                                    */
/* -------------------------------------------- */

const declarations = tokens => Object.entries(tokens)
  .map(([key, value]) => `${TOKENS[key][0]}: ${value};`).join(" ");

/** The CSS for a resolved theme. Overrides use a doubled selector so they beat variants. */
export function buildThemeCss(theme) {
  const rules = [];
  if ( Object.keys(theme.tokens).length ) rules.push(`:is(${SURFACES}) { ${declarations(theme.tokens)} }`);
  for ( const [cls, tokens] of Object.entries(theme.variants) ) {
    rules.push(`body.${cls} :is(${SURFACES}) { ${declarations(tokens)} }`);
  }
  if ( Object.keys(theme.overrides).length ) {
    rules.push(`:is(${SURFACES}):is(${SURFACES}) { ${declarations(theme.overrides)} }`);
  }
  return rules.length ? `@layer alchemical-reaction {\n${rules.join("\n")}\n}` : "";
}

/** Write (or remove) the theme's <style> element to match the current state. */
export function refreshTheme() {
  const existing = document.getElementById(STYLE_ID);
  const css = holders.size ? buildThemeCss(getTheme()) : "";
  if ( !css ) return existing?.remove();
  const style = existing ?? Object.assign(document.createElement("style"), { id: STYLE_ID });
  if ( style.textContent !== css ) style.textContent = css;
  if ( !existing ) document.head.append(style);
}

/** Something starts needing the theme (the stage showing, the settings window open). */
export function holdTheme(key) {
  holders.add(key);
  refreshTheme();
}

/** It no longer does; the <style> element goes when nothing holds it. */
export function releaseTheme(key) {
  holders.delete(key);
  refreshTheme();
}
