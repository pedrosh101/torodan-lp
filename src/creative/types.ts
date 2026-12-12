// Tipos centrais da Torodan Studio.
// Os projetos são salvos como JSON simples (ver `Project`) para que possam
// ser reabertos e, no futuro, migrados para PostgreSQL/Prisma sem mudanças.

export type FieldKey = "title" | "subtitle" | "description" | "price" | "footer";

export type Format = "feed" | "square" | "story";

export const FORMATS: Record<Format, { label: string; short: string; w: number; h: number }> = {
  feed: { label: "Feed 4:5", short: "Feed", w: 1080, h: 1350 },
  square: { label: "Quadrado 1:1", short: "Quadrado", w: 1080, h: 1080 },
  story: { label: "Stories 9:16", short: "Stories", w: 1080, h: 1920 },
};

/** Medidas que os layouts usam para se adaptar a cada formato. */
export type Frame = {
  w: number;
  h: number;
  format: Format;
  /** Margem lateral. */
  pad: number;
  /** Primeiro y seguro para conteúdo (Stories reservam o topo para a interface do app). */
  top: number;
  /** Último y seguro para conteúdo. */
  bottom: number;
};

export function frameOf(format: Format): Frame {
  const { w, h } = FORMATS[format];
  const story = format === "story";
  return { w, h, format, pad: 72, top: story ? 260 : 72, bottom: story ? h - 270 : h - 72 };
}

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

/** "carousel": só em carrosséis; "notLast": exceto no último slide. */
type Cond = FieldKey | "image" | "logo" | "carousel" | "notLast";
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
  /** …ou um texto fixo do template ({n} = número do slide, ex.: 01). */
  literal?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  font: "display" | "body" | "condensed";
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

/** Bolinhas de paginação do carrossel. */
export type PagerLayer = LayerBase & {
  type: "pager";
  x: number;
  y: number;
  w: number;
  color: Fill;
};

/** Seta "deslize →". */
export type ArrowLayer = LayerBase & {
  type: "arrow";
  x: number;
  y: number;
  /** Tamanho (largura) da seta. */
  w: number;
  color: Fill;
};

export type Layer =
  | RectLayer
  | GradientLayer
  | TextLayer
  | ImageLayer
  | PagerLayer
  | ArrowLayer;

export type FieldDef = {
  key: FieldKey;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength: number;
};

export type LayoutDef = {
  id: string;
  name: string;
  /** Monta as camadas para o formato pedido. */
  build: (f: Frame) => Layer[];
};

/** Tipo de slide (posts simples têm um só: "main"). */
export type SlideKind = {
  id: string;
  name: string;
  fields: FieldDef[];
  usesImage: boolean;
  /** Foto não obrigatória (não pede confirmação ao baixar sem foto). */
  imageOptional?: boolean;
  imageLabel?: string;
  defaults: Partial<Record<FieldKey, string>>;
  layouts: LayoutDef[];
};

export type Template = {
  id: string;
  name: string;
  description: string;
  objective: Objective;
  /** Formatos em que o modelo funciona. */
  formats: Format[];
  defaultFormat: Format;
  kinds: SlideKind[];
  /** Presente apenas em carrosséis. */
  carousel?: {
    /** Sequência inicial de slides (ids de `kinds`). */
    sequence: string[];
    /** Tipos que o usuário pode adicionar. */
    addable: string[];
    min: number;
    max: number;
  };
};

// ---------- Projetos ----------

export type AlignChoice = "auto" | TextAlign;

export type Slide = {
  kind: string;
  layoutId: string;
  fields: Partial<Record<FieldKey, string>>;
  /** Id da foto salva no armazenamento de assets. */
  imageAssetId: string | null;
  /** Cor do título: "accent" | "primary" | "secondary" (da marca) ou #hex. Ausente = automática. */
  titleColor?: string;
};

/** Estado editável de uma arte (é o que entra no histórico de desfazer). */
export type ArtState = {
  format: Format;
  paletteId: PaletteId;
  align: AlignChoice;
  showLogo: boolean;
  /** Posts simples têm 1 slide; carrosséis têm vários. */
  slides: Slide[];
};

export type Project = ArtState & {
  version: 2;
  id: string;
  name: string;
  templateId: string;
  createdAt: string;
  updatedAt: string;
  /** Miniatura JPEG (data URL) para a lista de projetos. */
  thumbnail?: string;
};
