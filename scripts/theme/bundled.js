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
  },

  // CBR+PNK: the system's black-on-yellow sheets by day, yellow-on-black under its night
  // setting (the system puts cp-theme-night on <body>), in Orbitron and Barlow Condensed.
  "cbrpnk-mk2": {
    label: "CBR+PNK",
    tokens: {
      stageBg: "#0b0b0c",
      surface: "rgb(255 230 0 / 0.9)",
      surfaceStrong: "rgb(255 230 0 / 0.96)",
      surfaceSoft: "rgb(255 230 0 / 0.82)",
      border: "rgb(11 11 12 / 0.4)",
      hover: "rgb(11 11 12 / 0.1)",
      text: "#0b0b0c",
      muted: "#5b5520",
      accent: "#0b0b0c",
      track: "rgb(11 11 12 / 0.16)",
      fill: "#d3002d",
      good: "#00804a",
      bad: "#d3002d",
      titleText: "#ffe600",
      fontDisplay: "\"Orbitron\", \"Eurostile\", monospace",
      fontBody: "\"Barlow Condensed\", \"Arial Narrow\", sans-serif",
      radius: "0px"
    },
    variants: {
      "cp-theme-night": {
        surface: "rgb(16 16 18 / 0.88)",
        surfaceStrong: "rgb(16 16 18 / 0.95)",
        surfaceSoft: "rgb(16 16 18 / 0.78)",
        border: "rgb(255 230 0 / 0.3)",
        hover: "rgb(255 230 0 / 0.08)",
        text: "#f0ead0",
        muted: "#8f8a70",
        accent: "#ffe600",
        track: "rgb(240 234 208 / 0.12)",
        fill: "#ff0080",
        good: "#2fd18a",
        bad: "#ff4d6d"
      }
    }
  },

  // Blades in the Dark (Duskwall): soot and ash, blood for stress and electroplasm blue
  // for marks, in Oswald and Crimson Pro.
  duskwall: {
    label: "Blades in the Dark",
    tokens: {
      stageBg: "#0d0c0b",
      surface: "rgb(22 20 18 / 0.86)",
      surfaceStrong: "rgb(22 20 18 / 0.94)",
      surfaceSoft: "rgb(22 20 18 / 0.76)",
      border: "rgb(207 202 192 / 0.22)",
      hover: "rgb(242 238 230 / 0.08)",
      text: "#f2eee6",
      muted: "rgb(242 238 230 / 0.62)",
      accent: "#5fd6d9",
      track: "rgb(242 238 230 / 0.12)",
      fill: "#b23a2c",
      good: "#7fae82",
      bad: "#d0584a",
      titleText: "#f2eee6",
      fontDisplay: "\"Oswald\", \"Arial Narrow\", sans-serif",
      fontBody: "\"Crimson Pro\", \"Iowan Old Style\", Georgia, serif",
      radius: "2px"
    }
  },

  // Vaesen: the sheets' sepia ink and pale paper, turned dark for the stage, in Acme and
  // Linux Libertine.
  vaesen: {
    label: "Vaesen",
    tokens: {
      stageBg: "#140b08",
      surface: "rgb(65 32 23 / 0.86)",
      surfaceStrong: "rgb(65 32 23 / 0.94)",
      surfaceSoft: "rgb(65 32 23 / 0.76)",
      border: "rgb(214 201 194 / 0.28)",
      hover: "rgb(241 239 236 / 0.08)",
      text: "#f1efec",
      muted: "rgb(241 239 236 / 0.64)",
      accent: "#d6c9c2",
      track: "rgb(241 239 236 / 0.13)",
      fill: "#af9c8d",
      titleText: "#f9f8f6",
      fontDisplay: "\"Acme\", serif",
      fontBody: "\"Libertine\", \"Linux Libertine\", Georgia, serif",
      radius: "3px"
    }
  }
};
