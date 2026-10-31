import { loadFont } from "@remotion/google-fonts/HankenGrotesk";
import { loadFont as loadHand } from "@remotion/google-fonts/Caveat";

// Colour tokens from the app (app/globals.css, PRD 9.1). Article colours only ever appear inside a pill.
export const light = {
  bg: "#FBFBF9",
  surface: "#FFFFFF",
  ink: "#101110",
  ink2: "#55574F",
  line: "#E9EAE5",
  secondary: "#ECEDE8",
  brand: "#2B7A55",
  brandInk: "#1F6B49",
  brandWash: "#E3F1E9",
  wrong: "#BC2F28",
  wrongWash: "#FBE9E7",
};

export const dark = {
  bg: "#0E1110",
  surface: "#181C1A",
  ink: "#F2F4F0",
  ink2: "#A9AFA8",
  line: "#262B28",
  secondary: "#202522",
  brand: "#2B7A55",
  brandInk: "#6FCB9C",
  brandWash: "#17281F",
  wrong: "#FF8177",
  wrongWash: "#3A1D1A",
};

export type Palette = typeof light;

export const articles = {
  der: { fg: "#2463C7", bg: "#E6EEFB" },
  die: { fg: "#BC2F28", bg: "#FBE9E7" },
  das: { fg: "#1F7A4A", bg: "#E3F2E9" },
} as const;

export type Article = keyof typeof articles;

export const font = loadFont("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] }).fontFamily;
export const hand = loadHand("normal", { weights: ["700"], subsets: ["latin"] }).fontFamily;
