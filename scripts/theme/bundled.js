/**
 * Stage themes shipped with the module, keyed by system id. Each sets only theme tokens
 * (see TOKENS in themes.js) and uses fonts the system itself already loads, with fallbacks.
 */
export const BUNDLED_THEMES = {
  // GUMSHOE (Investigator): its default amber accent on near-neutral dark surfaces.
  investigator: {
    label: "GUMSHOE",
    tokens: {
      surface: "rgb(33 31 29 / 0.84)",
      surfaceStrong: "rgb(33 31 29 / 0.93)",
      surfaceSoft: "rgb(33 31 29 / 0.74)",
      border: "rgb(211 174 138 / 0.25)",
      text: "#ece6dc",
      muted: "rgb(236 230 220 / 0.62)",
      accent: "#d3ae8a",
      fill: "#a2563c",
      fontDisplay: "\"Federo\", \"Cormorant\", var(--font-h1, serif)",
      radius: "4px"
    }
  },

  // Between the Devil & the Deep: tarred wood, parchment and brass, in the system's own fonts.
  bdnd: {
    label: "Between the Devil & the Deep",
    tokens: {
      stageBg: "#120c08",
      surface: "rgb(44 30 22 / 0.86)",
      surfaceStrong: "rgb(44 30 22 / 0.94)",
      surfaceSoft: "rgb(44 30 22 / 0.76)",
      border: "rgb(194 181 155 / 0.3)",
      hover: "rgb(245 237 216 / 0.08)",
      text: "#f5edd8",
      muted: "rgb(245 237 216 / 0.66)",
      accent: "#c9971c",
      track: "rgb(245 237 216 / 0.14)",
      fill: "#8b0000",
      titleText: "#f5edd8",
      fontDisplay: "\"IM Fell English SC\", serif",
      fontBody: "\"Crimson Text\", \"Book Antiqua\", Palatino, serif",
      radius: "3px"
    }
  }
};
