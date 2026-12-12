import type { FontStyle } from "../types";

// Fontes abertas (OFL) servidas localmente via @fontsource — podem ser
// exportadas nas artes dos clientes sem problemas de licença.
import "@fontsource/poppins/latin-400";
import "@fontsource/poppins/latin-600";
import "@fontsource/poppins/latin-700";
import "@fontsource/playfair-display/latin-700";
import "@fontsource/anton/latin-400";

/** Fonte condensada de títulos de capa (carrosséis). */
export const CONDENSED_FONT = "Anton";

export const FONT_STYLES: Record<
  FontStyle,
  { label: string; display: string; body: string }
> = {
  moderna: { label: "Moderna", display: "Poppins", body: "Poppins" },
  elegante: { label: "Elegante", display: "Playfair Display", body: "Poppins" },
};

/** Garante que as fontes estão carregadas antes de desenhar no canvas. */
export async function ensureFonts(style: FontStyle): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const f = FONT_STYLES[style];
  const sample = "AaÇçãõéÊ R$ 0123456789";
  await Promise.all([
    document.fonts.load(`700 48px "${f.display}"`, sample),
    document.fonts.load(`400 48px "${f.body}"`, sample),
    document.fonts.load(`600 48px "${f.body}"`, sample),
    document.fonts.load(`700 48px "${f.body}"`, sample),
    document.fonts.load(`400 48px "${CONDENSED_FONT}"`, sample),
  ]).catch(() => undefined);
}
