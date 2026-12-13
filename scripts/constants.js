/** Shared identifiers. Kept separate so every file can import them without circular imports. */
export const MODULE_ID = "alchemical-reaction";

/** Body classes toggled per client. All restyling of Foundry's UI is scoped under these. */
export const BODY_CLASSES = Object.freeze({
  STAGE: "ar-stage",
  HIDE_SIDEBAR: "ar-stage-hide-sidebar",
  CHAT: "ar-stage-chat-on",
  BARE: "ar-stage-bare"
});

/** Setting keys. */
export const SETTINGS = Object.freeze({
  STAGE_ACTIVE: "stageActive",
  FORCE_PLAYER_STAGE: "forcePlayerStage",
  PLAYER_SIDEBAR: "playerSidebar",
  PLAYER_DICE: "playerDice",
  CROSSFADE_DURATION: "crossfadeDuration",
  MAPPING_OVERRIDE: "mappingOverride",
  PARTY_ROSTER: "partyRoster",
  STRIP_COLLAPSED: "stripCollapsed",
  MOODS: "moods",
  ACTIVE_MOOD: "activeMood",
  PALETTE: "palette",
  CHAT_MODE: "chatMode",
  ACCENT: "accentColor"
});

/** Path helper for files inside the module folder. */
export const modulePath = path => `modules/${MODULE_ID}/${path}`;

/** Read one of this module's settings. */
export const getSetting = key => game.settings.get(MODULE_ID, key);
