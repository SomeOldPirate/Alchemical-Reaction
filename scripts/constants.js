/** Shared identifiers. Kept separate so every file can import them without circular imports. */
export const MODULE_ID = "alchemical-reaction";

/** Body class that switches the client into stage view. All restyling is scoped under it. */
export const STAGE_BODY_CLASS = "ar-stage";

/** Setting keys. */
export const SETTINGS = Object.freeze({
  STAGE_ACTIVE: "stageActive"
});

/** Path helper for files inside the module folder. */
export const modulePath = path => `modules/${MODULE_ID}/${path}`;
