// Tipos centrais da Torodan Creative.
// Os projetos são salvos como JSON simples (ver `Project`) para que possam
// ser reabertos e, no futuro, migrados para PostgreSQL/Prisma sem mudanças.

export type FieldKey = "title" | "subtitle" | "description" | "price" | "footer";

export type Format = "feed" | "square" | "story";

export const FORMATS: Record<Format, { label: string; w: number; h: number }> = {
  feed: { label: "Feed 4:5", w: 1080, h: 1350 },
  square: { label: "Feed quadrado", w: 1080, h: 1080 },
  story: { label: "Stories", w: 1080, h: 1920 },
};

export type Objective =
  | "promocao"
  | "produto"
  | "evento"
  | "depoimento"
  | "aviso";

export const OBJECTIVES: Record<Objective, string> = {
  promocao: "Divulgar promoção",
  produto: "Apresentar produto",
  evento: "Anunciar evento",
  depoimento: "Publicar depoimento",
  aviso: "Comunicado",
};

export type PaletteId = "principal" | "claro" | "escuro" | "invertido";
export type FontStyle = "moderna" | "elegante";
export type TextAlign = "left" | "center" | "right";

/** Tokens de cor usados pelos templates; resolvidos a partir da marca + paleta. */
export type ColorToken = "bg" | "fg" | "panel" | "panelFg" | "accent" | "accentFg";
export type Palette = Record<ColorToken, string>;
/** Token de cor ou cor hexadecimal literal. */
export type Fill = ColorToken | `#${string}`;

export type Brand = {
  name: string;
  segment: string;
  /** Data URL (PNG) já redimensionada. */
  logo: string | null;
  primary: string;
  secondary: string;
  accent: string;
  fontStyle: FontStyle;
  /** Texto padrão do rodapé das artes (ex.: @instagram · WhatsApp). */
  footer: string;
};

export const SEGMENTS = [
  "Pousada ou hotel",
  "Restaurante ou cafeteria",
  "Imobiliária",
  "Pequeno comércio",
  "Profissional autônomo",
  "Prestador de serviços",
  "Outro",
] as const;

// ---------- Templates ----------

type Cond = FieldKey | "image" | "logo";
type LayerBase = { showIf?: Cond };

export type RectLayer = LayerBase & {
  type: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  fill: Fill;
  radius?: number;
  /** Desenha um círculo (usa o menor lado). */
  circle?: boolean;
  opacity?: number;
};

export type GradientLayer = LayerBase & {
  type: "gradient";
  x: number;
  y: number;
  w: number;
  h: number;
  color: Fill;
  /** "down": transparente em cima → opaco embaixo. */
  dir: "down" | "up";
  opacity: number;
};

export type TextLayer = LayerBase & {
  type: "text";
  /** Campo editável que alimenta o texto… */
  field?: FieldKey;
  /** …ou um texto fixo do template. */
  literal?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  font: "display" | "body";
  weight?: 400 | 600 | 700;
  color: Fill;
  align?: TextAlign;
  valign?: "top" | "middle" | "bottom";
  /** Se true, o alinhamento escolhido pelo usuário substitui `align`. */
  alignable?: boolean;
  upper?: boolean;
  lineHeight?: number;
  /** Linha única: reduz a fonte até caber na largura (ex.: preços). */
  single?: boolean;
  /** Fração mínima do tamanho ao reduzir para caber (padrão 0.55). */
  minScale?: number;
};

export type ImageLayer = LayerBase & {
  type: "image";
  source: "image" | "logo";
  x: number;
  y: number;
  w: number;
  h: number;
  fit: "cover" | "contain";
  anchorX?: "left" | "center" | "right";
  radius?: number;
  circle?: boolean;
  /** Cor do nome da marca quando não há logotipo. */
  color?: Fill;
};

export type Layer = RectLayer | GradientLayer | TextLayer | ImageLayer;

export type FieldDef = {
  key: FieldKey;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength: number;
};

export type LayoutDef = { id: string; name: string; layers: Layer[] };

export type Template = {
  id: string;
  name: string;
  description: string;
  objective: Objective;
  format: Format;
  fields: FieldDef[];
  usesImage: boolean;
  imageLabel?: string;
  defaults: Partial<Record<FieldKey, string>>;
  layouts: LayoutDef[];
};

// ---------- Projetos ----------

export type AlignChoice = "auto" | TextAlign;

/** Estado editável de uma arte (é o que entra no histórico de desfazer). */
export type ArtState = {
  layoutId: string;
  paletteId: PaletteId;
  align: AlignChoice;
  showLogo: boolean;
  fields: Partial<Record<FieldKey, string>>;
  /** Id da foto salva no armazenamento de assets. */
  imageAssetId: string | null;
};

export type Project = ArtState & {
  version: 1;
  id: string;
  name: string;
  templateId: string;
  createdAt: string;
  updatedAt: string;
  /** Miniatura JPEG (data URL) para a lista de projetos. */
  thumbnail?: string;
};
