import type { Brand, Palette, PaletteId } from "../types";
import { readableOn } from "./color";

const LIGHT = "#FAF8F3";
const DARK = "#15151B";

export const PALETTES: { id: PaletteId; name: string }[] = [
  { id: "principal", name: "Principal" },
  { id: "claro", name: "Claro" },
  { id: "escuro", name: "Escuro" },
  { id: "invertido", name: "Invertido" },
];

export function buildPalette(id: PaletteId, brand: Brand): Palette {
  const { primary, secondary, accent } = brand;
  let bg: string;
  let panel: string;
  switch (id) {
    case "claro":
      bg = LIGHT;
      panel = primary;
      break;
    case "escuro":
      bg = DARK;
      panel = primary;
      break;
    case "invertido":
      bg = secondary;
      panel = primary;
      break;
    case "principal":
    default:
      bg = primary;
      panel = secondary;
  }
  return {
    bg,
    fg: readableOn(bg),
    panel,
    panelFg: readableOn(panel),
    accent,
    accentFg: readableOn(accent),
  };
}
