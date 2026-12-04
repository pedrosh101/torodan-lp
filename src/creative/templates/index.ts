import {
  FieldDef,
  FieldKey,
  GradientLayer,
  ImageLayer,
  RectLayer,
  Template,
  TextLayer,
} from "../types";

// Os templates são dados, não código de interface: cada layout é uma lista de
// camadas posicionadas em pixels de design (1080 de largura). O editor só
// preenche os campos — o usuário nunca mexe nas camadas.

// ---------- helpers de construção ----------
const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: RectLayer["fill"],
  o: Partial<RectLayer> = {}
): RectLayer => ({ type: "rect", x, y, w, h, fill, ...o });

const grad = (
  x: number,
  y: number,
  w: number,
  h: number,
  o: Partial<GradientLayer> = {}
): GradientLayer => ({
  type: "gradient",
  x,
  y,
  w,
  h,
  color: "bg",
  dir: "down",
  opacity: 0.92,
  ...o,
});

const text = (
  field: FieldKey,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  o: Partial<TextLayer> = {}
): TextLayer => ({
  type: "text",
  field,
  x,
  y,
  w,
  h,
  size,
  font: "body",
  color: "fg",
  showIf: field,
  // Preços ficam sempre em uma linha só.
  ...(field === "price" ? { single: true } : {}),
  ...o,
});

const photo = (
  x: number,
  y: number,
  w: number,
  h: number,
  o: Partial<ImageLayer> = {}
): ImageLayer => ({ type: "image", source: "image", x, y, w, h, fit: "cover", ...o });

const logo = (
  x: number,
  y: number,
  w: number,
  h: number,
  o: Partial<ImageLayer> = {}
): ImageLayer => ({
  type: "image",
  source: "logo",
  x,
  y,
  w,
  h,
  fit: "contain",
  anchorX: "left",
  ...o,
});

const FOOTER: FieldDef = {
  key: "footer",
  label: "Contato / rodapé",
  placeholder: "@seunegocio · (38) 99999-9999",
  maxLength: 60,
};

// ---------- templates ----------

const promoDestaque: Template = {
  id: "promo-destaque",
  name: "Promoção em destaque",
  description: "Foto grande, preço em selo e chamada curta.",
  objective: "promocao",
  format: "feed",
  usesImage: true,
  imageLabel: "Foto do produto ou serviço",
  fields: [
    { key: "title", label: "Título", placeholder: "Promoção de fim de semana", multiline: true, maxLength: 60 },
    { key: "subtitle", label: "Detalhe", placeholder: "Válida até domingo", maxLength: 60 },
    { key: "price", label: "Preço", placeholder: "R$ 49,90", maxLength: 16 },
    FOOTER,
  ],
  defaults: {
    title: "Promoção de fim de semana",
    subtitle: "Válida até domingo, enquanto durarem os estoques.",
    price: "R$ 49,90",
  },
  layouts: [
    {
      id: "a",
      name: "Foto no topo",
      layers: [
        rect(0, 0, 1080, 1350, "bg"),
        photo(0, 0, 1080, 790),
        rect(72, 836, 96, 8, "accent"),
        text("title", 72, 868, 640, 220, 78, { font: "display", alignable: true, valign: "top", lineHeight: 1.1 }),
        rect(750, 650, 258, 258, "accent", { circle: true, showIf: "price" }),
        text("price", 764, 650, 230, 258, 54, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.4 }),
        text("subtitle", 72, 1100, 936, 100, 36, { alignable: true, valign: "top" }),
        text("footer", 72, 1244, 640, 44, 28, { alignable: true, valign: "middle" }),
        logo(760, 1216, 248, 100, { anchorX: "right", color: "fg" }),
      ],
    },
    {
      id: "b",
      name: "Foto total",
      layers: [
        rect(0, 0, 1080, 1350, "bg"),
        photo(0, 0, 1080, 1350),
        grad(0, 420, 1080, 930),
        logo(72, 72, 260, 100, { color: "#FFFFFF" }),
        rect(762, 72, 246, 246, "accent", { circle: true, showIf: "price" }),
        text("price", 774, 72, 222, 246, 50, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.4 }),
        text("title", 72, 700, 936, 300, 92, { font: "display", alignable: true, valign: "bottom", lineHeight: 1.08 }),
        text("subtitle", 72, 1030, 936, 110, 38, { alignable: true, valign: "top" }),
        rect(72, 1196, 120, 6, "accent"),
        text("footer", 72, 1222, 936, 44, 28, { alignable: true, valign: "middle" }),
      ],
    },
  ],
};

const promoStory: Template = {
  id: "promo-story",
  name: "Promoção em Stories",
  description: "Formato vertical com preço em destaque.",
  objective: "promocao",
  format: "story",
  usesImage: true,
  imageLabel: "Foto do produto ou serviço",
  fields: [
    { key: "title", label: "Título", placeholder: "Oferta imperdível", multiline: true, maxLength: 50 },
    { key: "subtitle", label: "Detalhe", placeholder: "Só hoje", maxLength: 40 },
    { key: "price", label: "Preço", placeholder: "R$ 39,90", maxLength: 16 },
    FOOTER,
  ],
  defaults: {
    title: "Oferta imperdível",
    subtitle: "Só hoje!",
    price: "R$ 39,90",
  },
  layouts: [
    {
      id: "a",
      name: "Foto total",
      layers: [
        rect(0, 0, 1080, 1920, "bg"),
        photo(0, 0, 1080, 1920),
        grad(0, 640, 1080, 1280),
        logo(72, 280, 300, 110, { color: "#FFFFFF" }),
        text("title", 72, 1000, 936, 360, 112, { font: "display", alignable: true, valign: "bottom", lineHeight: 1.06 }),
        rect(72, 1400, 400, 120, "accent", { radius: 60, showIf: "price" }),
        text("price", 92, 1400, 360, 120, 54, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.5 }),
        text("subtitle", 500, 1400, 508, 120, 38, { valign: "middle", showIf: "subtitle" }),
        text("footer", 72, 1580, 936, 50, 32, { alignable: true, valign: "middle" }),
      ],
    },
    {
      id: "b",
      name: "Cartão de foto",
      layers: [
        rect(0, 0, 1080, 1920, "bg"),
        logo(72, 270, 300, 110, { color: "fg" }),
        photo(72, 420, 936, 800, { radius: 48 }),
        rect(742, 1090, 266, 266, "accent", { circle: true, showIf: "price" }),
        text("price", 756, 1090, 238, 266, 54, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.4 }),
        text("title", 72, 1290, 640, 250, 88, { font: "display", alignable: true, valign: "top", lineHeight: 1.08 }),
        text("subtitle", 72, 1560, 936, 80, 38, { alignable: true, valign: "top" }),
        text("footer", 72, 1650, 936, 44, 30, { alignable: true, valign: "middle" }),
      ],
    },
  ],
};

const produtoVitrine: Template = {
  id: "produto-vitrine",
  name: "Vitrine de produto",
  description: "Apresente um produto com descrição e preço.",
  objective: "produto",
  format: "square",
  usesImage: true,
  imageLabel: "Foto do produto",
  fields: [
    { key: "title", label: "Nome do produto", placeholder: "Café especial da casa", multiline: true, maxLength: 50 },
    { key: "description", label: "Descrição", placeholder: "Grãos selecionados, torra média e sabor marcante.", multiline: true, maxLength: 140 },
    { key: "price", label: "Preço", placeholder: "R$ 24,90", maxLength: 16 },
    FOOTER,
  ],
  defaults: {
    title: "Café especial da casa",
    description: "Grãos selecionados, torra média e sabor marcante.",
    price: "R$ 24,90",
  },
  layouts: [
    {
      id: "a",
      name: "Lado a lado",
      layers: [
        rect(0, 0, 1080, 1080, "bg"),
        photo(540, 0, 540, 1080),
        logo(72, 72, 300, 90, { color: "fg" }),
        text("title", 72, 220, 430, 300, 66, { font: "display", alignable: true, valign: "top", lineHeight: 1.08 }),
        text("description", 72, 540, 430, 220, 30, { alignable: true, valign: "top", lineHeight: 1.3 }),
        rect(72, 800, 340, 110, "accent", { radius: 55, showIf: "price" }),
        text("price", 92, 800, 300, 110, 56, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.45 }),
        text("footer", 72, 972, 430, 44, 26, { alignable: true, valign: "middle" }),
      ],
    },
    {
      id: "b",
      name: "Foto em cima",
      layers: [
        rect(0, 0, 1080, 1080, "bg"),
        photo(0, 0, 1080, 580),
        text("title", 72, 624, 640, 170, 60, { font: "display", alignable: true, valign: "top", lineHeight: 1.08 }),
        text("description", 72, 804, 640, 130, 28, { alignable: true, valign: "top", lineHeight: 1.3 }),
        rect(740, 640, 268, 110, "accent", { radius: 55, showIf: "price" }),
        text("price", 756, 640, 236, 110, 50, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.45 }),
        logo(760, 960, 248, 80, { anchorX: "right", color: "fg" }),
        text("footer", 72, 976, 640, 44, 26, { alignable: true, valign: "middle" }),
      ],
    },
  ],
};

const eventoConvite: Template = {
  id: "evento-convite",
  name: "Convite para evento",
  description: "Anuncie data, horário e local de um evento.",
  objective: "evento",
  format: "feed",
  usesImage: true,
  imageLabel: "Foto do evento",
  fields: [
    { key: "title", label: "Nome do evento", placeholder: "Noite de música ao vivo", multiline: true, maxLength: 50 },
    { key: "subtitle", label: "Data e horário", placeholder: "Sábado, 20h", maxLength: 40 },
    { key: "description", label: "Local e detalhes", placeholder: "Rua Direita, 100 · Entrada gratuita", multiline: true, maxLength: 100 },
    FOOTER,
  ],
  defaults: {
    title: "Noite de música ao vivo",
    subtitle: "Sábado, às 20h",
    description: "Rua Direita, 100 · Entrada gratuita",
  },
  layouts: [
    {
      id: "a",
      name: "Foto redonda",
      layers: [
        rect(0, 0, 1080, 1350, "bg"),
        logo(72, 72, 200, 80, { color: "fg" }),
        rect(230, 76, 620, 620, "accent", { circle: true }),
        photo(250, 96, 580, 580, { circle: true }),
        text("title", 72, 740, 936, 230, 90, { font: "display", align: "center", alignable: true, valign: "middle", lineHeight: 1.08 }),
        rect(190, 990, 700, 100, "accent", { radius: 50, showIf: "subtitle" }),
        text("subtitle", 210, 990, 660, 100, 42, { single: true, weight: 600, color: "accentFg", align: "center", valign: "middle", minScale: 0.5 }),
        text("description", 72, 1114, 936, 90, 32, { align: "center", alignable: true, valign: "top" }),
        text("footer", 72, 1240, 936, 44, 28, { align: "center", alignable: true, valign: "middle" }),
      ],
    },
    {
      id: "b",
      name: "Foto total",
      layers: [
        rect(0, 0, 1080, 1350, "bg"),
        photo(0, 0, 1080, 1350),
        grad(0, 300, 1080, 1050, { opacity: 0.94 }),
        logo(72, 72, 260, 100, { color: "#FFFFFF" }),
        text("title", 72, 600, 936, 330, 104, { font: "display", alignable: true, valign: "bottom", lineHeight: 1.06 }),
        rect(72, 962, 120, 8, "accent"),
        text("subtitle", 72, 990, 936, 70, 44, { weight: 600, alignable: true, valign: "middle" }),
        text("description", 72, 1072, 936, 110, 32, { alignable: true, valign: "top" }),
        text("footer", 72, 1236, 936, 44, 28, { alignable: true, valign: "middle" }),
      ],
    },
  ],
};

const depoimento: Template = {
  id: "depoimento-card",
  name: "Depoimento de cliente",
  description: "Transforme elogios em prova social.",
  objective: "depoimento",
  format: "square",
  usesImage: true,
  imageLabel: "Foto do cliente (opcional)",
  fields: [
    { key: "description", label: "Depoimento", placeholder: "Atendimento incrível!", multiline: true, maxLength: 220 },
    { key: "subtitle", label: "Nome do cliente", placeholder: "Maria Souza", maxLength: 40 },
    FOOTER,
  ],
  defaults: {
    description: "Atendimento incrível e resultado acima do esperado. Recomendo de olhos fechados!",
    subtitle: "Maria Souza",
  },
  layouts: [
    {
      id: "a",
      name: "Citação",
      layers: [
        rect(0, 0, 1080, 1080, "bg"),
        { type: "text", literal: "“", x: 96, y: 40, w: 200, h: 220, size: 260, font: "display", color: "accent", valign: "top", lineHeight: 1 },
        text("description", 96, 250, 888, 470, 54, { font: "display", alignable: true, valign: "middle", lineHeight: 1.25, weight: 700 }),
        rect(96, 766, 96, 8, "accent"),
        text("subtitle", 96, 794, 888, 64, 38, { weight: 600, alignable: true, valign: "middle" }),
        text("footer", 96, 950, 560, 44, 26, { alignable: true, valign: "middle" }),
        logo(700, 930, 284, 84, { anchorX: "right", color: "fg" }),
      ],
    },
    {
      id: "b",
      name: "Cartão com foto",
      layers: [
        rect(0, 0, 1080, 1080, "bg"),
        rect(72, 72, 936, 936, "panel", { radius: 48 }),
        rect(116, 116, 168, 168, "accent", { circle: true, showIf: "image" }),
        photo(124, 124, 152, 152, { circle: true, showIf: "image" }),
        { type: "text", literal: "”", x: 790, y: 90, w: 170, h: 220, size: 240, font: "display", color: "accent", align: "right", valign: "top", lineHeight: 1 },
        text("description", 120, 320, 840, 440, 48, { font: "display", color: "panelFg", alignable: true, valign: "middle", lineHeight: 1.25, weight: 700 }),
        text("subtitle", 120, 790, 840, 60, 36, { weight: 600, color: "panelFg", alignable: true, valign: "middle" }),
        text("footer", 120, 910, 540, 44, 26, { color: "panelFg", alignable: true, valign: "middle" }),
        logo(690, 888, 270, 84, { anchorX: "right", color: "panelFg" }),
      ],
    },
  ],
};

const aviso: Template = {
  id: "aviso-comunicado",
  name: "Comunicado",
  description: "Avisos, horários e novidades só com texto.",
  objective: "aviso",
  format: "feed",
  usesImage: false,
  fields: [
    { key: "title", label: "Título", placeholder: "Novo horário de atendimento", multiline: true, maxLength: 70 },
    { key: "description", label: "Mensagem", placeholder: "Agora também abrimos aos sábados, das 9h às 13h.", multiline: true, maxLength: 240 },
    FOOTER,
  ],
  defaults: {
    title: "Novo horário de atendimento",
    description: "A partir de segunda, passamos a atender também aos sábados, das 9h às 13h. Esperamos você!",
  },
  layouts: [
    {
      id: "a",
      name: "Rodapé em faixa",
      layers: [
        rect(0, 0, 1080, 1350, "bg"),
        rect(72, 200, 120, 12, "accent"),
        text("title", 72, 244, 936, 420, 108, { font: "display", alignable: true, valign: "top", lineHeight: 1.08 }),
        text("description", 72, 700, 936, 400, 42, { alignable: true, valign: "top", lineHeight: 1.35 }),
        rect(0, 1180, 1080, 170, "panel"),
        text("footer", 72, 1180, 640, 170, 30, { color: "panelFg", alignable: true, valign: "middle", showIf: "footer" }),
        logo(740, 1210, 268, 110, { anchorX: "right", color: "panelFg" }),
      ],
    },
    {
      id: "b",
      name: "Bloco de cor",
      layers: [
        rect(0, 0, 1080, 1350, "bg"),
        rect(0, 0, 1080, 760, "panel"),
        logo(72, 72, 260, 80, { color: "panelFg" }),
        text("title", 72, 200, 936, 500, 112, { font: "display", color: "panelFg", alignable: true, valign: "middle", lineHeight: 1.08 }),
        text("description", 72, 830, 936, 300, 42, { alignable: true, valign: "top", lineHeight: 1.35 }),
        rect(72, 1196, 120, 6, "accent"),
        text("footer", 72, 1222, 936, 44, 28, { alignable: true, valign: "middle" }),
      ],
    },
  ],
};

export const TEMPLATES: Template[] = [
  promoDestaque,
  promoStory,
  produtoVitrine,
  eventoConvite,
  depoimento,
  aviso,
];

export function getTemplate(id: string | undefined | null): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getLayout(template: Template, layoutId: string) {
  return template.layouts.find((l) => l.id === layoutId) ?? template.layouts[0];
}
