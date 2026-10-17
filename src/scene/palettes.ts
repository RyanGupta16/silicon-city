// Scene palettes. Colours are authored in sRGB hex; three converts them to linear for the shaders.
// accents: one per district (rim + lit cells). signal: data pulses. copper: traces, metal bands.

export type Palette = {
  name: string;
  wafer: string; // background / fog
  body: string; // block walls
  ground: string; // die substrate
  copper: string;
  signal: string;
  accents: string[]; // length 7
  haze: string; // light pollution hanging over the streets
  neon: string[]; // length 7: each district's city-light colour (signs, crowns, beams, holograms)
};

export const PALETTES: Record<string, Palette> = {
  // A: every district its own neon hue (M1 look).
  spectrum: {
    name: "Spectrum",
    wafer: "#07050b",
    body: "#0b0812",
    ground: "#1a1424",
    copper: "#d8894a",
    signal: "#9be8f5",
    accents: ["#5fd4e8", "#e8a25f", "#9d7bff", "#4fe0b0", "#ff7a8a", "#7fa8ff", "#f2d27a"],
    haze: "#3a1f2c",
    neon: ["#ffb347", "#3ee6a8", "#b07cff", "#ff4b3e", "#ff4fa3", "#4fa8ff", "#ffe066"],
  },
  // B: one metal family. Districts differ by temperature within copper→gold; cyan is reserved for data.
  copper: {
    name: "Copper & Signal",
    wafer: "#06040a",
    body: "#0c0910",
    ground: "#18121c",
    copper: "#c9813f",
    signal: "#6fe3f2",
    accents: ["#f0a560", "#e48a4c", "#f5c27a", "#d9733f", "#f3b06b", "#e89a58", "#ffd28f"],
    haze: "#3a1f2c",
    neon: ["#ffb347", "#3ee6a8", "#b07cff", "#ff4b3e", "#ff4fa3", "#4fa8ff", "#ffe066"],
  },
  // C: cool die, warm wiring. Districts in ice/teal/steel; copper traces carry the warmth.
  coldsilicon: {
    name: "Cold Silicon",
    wafer: "#05050b",
    body: "#090a12",
    ground: "#12131f",
    copper: "#d48a4a",
    signal: "#ffcf8a",
    accents: ["#7fe3f0", "#5ec8e0", "#9fd8ff", "#62e0c8", "#8fb8ff", "#74d0f0", "#b0f0ff"],
    haze: "#3a1f2c",
    neon: ["#ffb347", "#3ee6a8", "#b07cff", "#ff4b3e", "#ff4fa3", "#4fa8ff", "#ffe066"],
  },
};

export const DEFAULT_PALETTE = "copper";
