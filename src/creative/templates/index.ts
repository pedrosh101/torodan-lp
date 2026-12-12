import {
  ArrowLayer,
  FieldDef,
  FieldKey,
  Format,
  Frame,
  GradientLayer,
  ImageLayer,
  Layer,
  PagerLayer,
  RectLayer,
  SlideKind,
  Template,
  TextLayer,
} from "../types";

// Os templates são dados: cada layout é uma função do formato (Frame) que devolve
// uma lista de camadas posicionadas em pixels de design (1080 de largura).
// O mesmo layout se adapta a Feed, Quadrado e Stories — o usuário só preenche
// campos, nunca mexe nas camadas.

const DARK = "#101014" as const;
const WHITE = "#FFFFFF" as const;
const ALL: Format[] = ["feed", "square", "story"];
const POST: Format[] = ["feed", "square"]; // carrosséis do Instagram: 4:5 ou 1:1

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

const literal = (
  value: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  o: Partial<TextLayer> = {}
): TextLayer => ({
  type: "text",
  literal: value,
  x,
  y,
  w,
  h,
  size,
  font: "display",
  color: "fg",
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

const pager = (f: Frame, color: PagerLayer["color"]): PagerLayer => ({
  type: "pager",
  x: 0,
  y: f.bottom + 22,
  w: f.w,
  color,
  showIf: "carousel",
});

const arrow = (f: Frame, color: ArrowLayer["color"], y = f.bottom - 70): ArrowLayer => ({
  type: "arrow",
  x: f.w - f.pad - 64,
  y,
  w: 64,
  color,
  showIf: "notLast",
});

/** Divide a faixa [y0, y1] em caixas proporcionais aos pesos. */
function split(y0: number, y1: number, weights: number[], gap = 14) {
  const total = Math.max(0, y1 - y0 - gap * (weights.length - 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  let y = y0;
  return weights.map((wt) => {
    const h = (total * wt) / sum;
    const box = { y: Math.round(y), h: Math.round(h) };
    y += h + gap;
    return box;
  });
}

const FOOTER: FieldDef = {
  key: "footer",
  label: "Contato / rodapé",
  placeholder: "@seunegocio · (38) 99999-9999",
  maxLength: 60,
};

const single = (
  kind: Omit<SlideKind, "id" | "name">
): SlideKind[] => [{ id: "main", name: "Arte", ...kind }];

// ---------- 1. Promoção em destaque ----------

const promoDestaque: Template = {
  id: "promo-destaque",
  name: "Promoção em destaque",
  description: "Foto grande, preço em selo e chamada curta.",
  objective: "promocao",
  formats: ALL,
  defaultFormat: "feed",
  kinds: single({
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
        build: (f) => {
          const photoH = Math.round(f.h * 0.54);
          const y0 = photoH + 44;
          const [t, s, ft] = split(y0 + 28, f.bottom, [5, 2, 1]);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            photo(0, 0, f.w, photoH),
            rect(72, y0, 96, 8, "accent"),
            text("title", 72, t.y, 640, t.h, 78, { font: "display", alignable: true, valign: "top", lineHeight: 1.1, minScale: 0.45 }),
            rect(750, photoH - 100, 258, 258, "accent", { circle: true, showIf: "price" }),
            text("price", 764, photoH - 100, 230, 258, 54, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.4 }),
            text("subtitle", 72, s.y, 936, s.h, 36, { alignable: true, valign: "top", minScale: 0.45 }),
            text("footer", 72, ft.y, 640, ft.h, 28, { alignable: true, valign: "middle" }),
            logo(760, ft.y + ft.h / 2 - 40, 248, 80, { anchorX: "right", color: "fg" }),
          ];
        },
      },
      {
        id: "b",
        name: "Foto total",
        build: (f) => {
          const [t, s, ft] = split(Math.round(f.h * 0.5), f.bottom, [5, 2, 1], 26);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            photo(0, 0, f.w, f.h),
            grad(0, Math.round(f.h * 0.28), f.w, f.h - Math.round(f.h * 0.28)),
            logo(72, f.top, 260, 100, { color: WHITE }),
            rect(762, f.top, 246, 246, "accent", { circle: true, showIf: "price" }),
            text("price", 774, f.top, 222, 246, 50, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.4 }),
            text("title", 72, t.y, 936, t.h, 92, { font: "display", alignable: true, valign: "bottom", lineHeight: 1.08, minScale: 0.45 }),
            text("subtitle", 72, s.y, 936, s.h, 38, { alignable: true, valign: "top", minScale: 0.45 }),
            rect(72, ft.y - 16, 120, 6, "accent"),
            text("footer", 72, ft.y, 936, ft.h, 28, { alignable: true, valign: "middle" }),
          ];
        },
      },
      {
        id: "c",
        name: "Cartão de foto",
        build: (f) => {
          const cardY = f.top + 110;
          const cardH = Math.round((f.bottom - cardY) * 0.5);
          const cardB = cardY + cardH;
          const [t, s, ft] = split(cardB + 70, f.bottom, [5, 2, 1]);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            logo(72, f.top, 300, 90, { color: "fg" }),
            photo(72, cardY, 936, cardH, { radius: 48 }),
            rect(742, cardB - 170, 266, 266, "accent", { circle: true, showIf: "price" }),
            text("price", 756, cardB - 170, 238, 266, 54, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.4 }),
            text("title", 72, t.y, 640, t.h, 88, { font: "display", alignable: true, valign: "top", lineHeight: 1.08, minScale: 0.45 }),
            text("subtitle", 72, s.y, 936, s.h, 38, { alignable: true, valign: "top", minScale: 0.45 }),
            text("footer", 72, ft.y, 936, ft.h, 30, { alignable: true, valign: "middle" }),
          ];
        },
      },
    ],
  }),
};

// ---------- 2. Vitrine de produto ----------

const produtoVitrine: Template = {
  id: "produto-vitrine",
  name: "Vitrine de produto",
  description: "Apresente um produto com descrição e preço.",
  objective: "produto",
  formats: ALL,
  defaultFormat: "square",
  kinds: single({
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
        build: (f) => {
          const [t, d, p, ft] = split(f.top + 130, f.bottom, [4, 3, 2, 1], 16);
          const ph = Math.min(110, p.h);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            photo(540, 0, 540, f.h),
            logo(72, f.top, 300, 90, { color: "fg" }),
            text("title", 72, t.y, 430, t.h, 66, { font: "display", alignable: true, valign: "top", lineHeight: 1.08, minScale: 0.45 }),
            text("description", 72, d.y, 430, d.h, 30, { alignable: true, valign: "top", lineHeight: 1.3, minScale: 0.5 }),
            rect(72, p.y, 340, ph, "accent", { radius: ph / 2, showIf: "price" }),
            text("price", 92, p.y, 300, ph, 56, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.45 }),
            text("footer", 72, ft.y, 430, ft.h, 26, { alignable: true, valign: "middle" }),
          ];
        },
      },
      {
        id: "b",
        name: "Foto em cima",
        build: (f) => {
          const photoH = Math.round(f.h * 0.5);
          const y0 = photoH + 44;
          const [t, d, ft] = split(y0, f.bottom, [3, 2, 1], 16);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            photo(0, 0, f.w, photoH),
            text("title", 72, t.y, 640, t.h, 60, { font: "display", alignable: true, valign: "top", lineHeight: 1.08, minScale: 0.45 }),
            text("description", 72, d.y, 640, d.h, 28, { alignable: true, valign: "top", lineHeight: 1.3, minScale: 0.5 }),
            rect(740, y0, 268, 110, "accent", { radius: 55, showIf: "price" }),
            text("price", 756, y0, 236, 110, 50, { font: "display", color: "accentFg", align: "center", valign: "middle", minScale: 0.45 }),
            logo(760, f.bottom - 80, 248, 80, { anchorX: "right", color: "fg" }),
            text("footer", 72, ft.y, 640, ft.h, 26, { alignable: true, valign: "middle" }),
          ];
        },
      },
    ],
  }),
};

// ---------- 3. Convite para evento ----------

const eventoConvite: Template = {
  id: "evento-convite",
  name: "Convite para evento",
  description: "Anuncie data, horário e local de um evento.",
  objective: "evento",
  formats: ALL,
  defaultFormat: "feed",
  kinds: single({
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
        build: (f) => {
          const d = Math.min(620, Math.round(f.h * 0.4));
          const y0 = f.top + 24;
          const x0 = (f.w - d) / 2;
          const [t, s, de, ft] = split(y0 + d + 56, f.bottom, [4, 1.3, 1.1, 0.6], 16);
          const sh = Math.min(100, s.h);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            logo(72, f.top, 200, 80, { color: "fg" }),
            rect(x0 - 20, y0 - 20, d + 40, d + 40, "accent", { circle: true }),
            photo(x0, y0, d, d, { circle: true }),
            text("title", 72, t.y, 936, t.h, 90, { font: "display", align: "center", alignable: true, valign: "middle", lineHeight: 1.08, minScale: 0.4 }),
            rect(190, s.y, 700, sh, "accent", { radius: sh / 2, showIf: "subtitle" }),
            text("subtitle", 210, s.y, 660, sh, 42, { single: true, weight: 600, color: "accentFg", align: "center", valign: "middle", minScale: 0.45 }),
            text("description", 72, de.y, 936, de.h, 32, { align: "center", alignable: true, valign: "top", minScale: 0.5 }),
            text("footer", 72, ft.y, 936, ft.h, 28, { align: "center", alignable: true, valign: "middle" }),
          ];
        },
      },
      {
        id: "b",
        name: "Foto total",
        build: (f) => {
          const [t, s, de, ft] = split(Math.round(f.h * 0.42), f.bottom, [4, 0.9, 1.4, 0.7], 18);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            photo(0, 0, f.w, f.h),
            grad(0, Math.round(f.h * 0.2), f.w, f.h - Math.round(f.h * 0.2), { opacity: 0.94 }),
            logo(72, f.top, 260, 100, { color: WHITE }),
            text("title", 72, t.y, 936, t.h, 104, { font: "display", alignable: true, valign: "bottom", lineHeight: 1.06, minScale: 0.4 }),
            rect(72, s.y - 14, 120, 8, "accent"),
            text("subtitle", 72, s.y, 936, s.h, 44, { weight: 600, alignable: true, valign: "middle", minScale: 0.5 }),
            text("description", 72, de.y, 936, de.h, 32, { alignable: true, valign: "top", minScale: 0.5 }),
            text("footer", 72, ft.y, 936, ft.h, 28, { alignable: true, valign: "middle" }),
          ];
        },
      },
    ],
  }),
};

// ---------- 4. Depoimento ----------

const depoimento: Template = {
  id: "depoimento-card",
  name: "Depoimento de cliente",
  description: "Transforme elogios em prova social.",
  objective: "depoimento",
  formats: ALL,
  defaultFormat: "square",
  kinds: single({
    usesImage: true,
    imageOptional: true,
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
        build: (f) => {
          const [d, n, ft] = split(f.top + 170, f.bottom, [6, 0.9, 0.8], 24);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            literal("“", 96, f.top - 32, 200, 220, 260, { color: "accent", valign: "top", lineHeight: 1 }),
            text("description", 96, d.y, 888, d.h, 54, { font: "display", alignable: true, valign: "middle", lineHeight: 1.25, weight: 700, minScale: 0.45 }),
            rect(96, n.y - 22, 96, 8, "accent"),
            text("subtitle", 96, n.y, 888, n.h, 38, { weight: 600, alignable: true, valign: "middle" }),
            text("footer", 96, ft.y, 560, ft.h, 26, { alignable: true, valign: "middle" }),
            logo(700, ft.y + ft.h / 2 - 42, 284, 84, { anchorX: "right", color: "fg" }),
          ];
        },
      },
      {
        id: "b",
        name: "Cartão com foto",
        build: (f) => {
          const [d, n, ft] = split(f.top + 250, f.bottom - 40, [6, 0.9, 0.8], 20);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            rect(72, f.top, 936, f.bottom - f.top, "panel", { radius: 48 }),
            rect(116, f.top + 44, 168, 168, "accent", { circle: true, showIf: "image" }),
            photo(124, f.top + 52, 152, 152, { circle: true, showIf: "image" }),
            literal("”", 790, f.top + 18, 170, 220, 240, { color: "accent", align: "right", valign: "top", lineHeight: 1 }),
            text("description", 120, d.y, 840, d.h, 48, { font: "display", color: "panelFg", alignable: true, valign: "middle", lineHeight: 1.25, weight: 700, minScale: 0.45 }),
            text("subtitle", 120, n.y, 840, n.h, 36, { weight: 600, color: "panelFg", alignable: true, valign: "middle" }),
            text("footer", 120, ft.y, 540, ft.h, 26, { color: "panelFg", alignable: true, valign: "middle" }),
            logo(690, ft.y + ft.h / 2 - 42, 270, 84, { anchorX: "right", color: "panelFg" }),
          ];
        },
      },
    ],
  }),
};

// ---------- 5. Comunicado ----------

const aviso: Template = {
  id: "aviso-comunicado",
  name: "Comunicado",
  description: "Avisos, horários e novidades só com texto.",
  objective: "aviso",
  formats: ALL,
  defaultFormat: "feed",
  kinds: single({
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
        build: (f) => {
          const bandBottom = f.bottom + 72;
          const bandY = bandBottom - 170;
          const [t, d] = split(f.top + 44, bandY - 40, [5, 4], 32);
          return [
            rect(0, 0, f.w, f.h, "bg"),
            rect(72, f.top, 120, 12, "accent"),
            text("title", 72, t.y, 936, t.h, 108, { font: "display", alignable: true, valign: "top", lineHeight: 1.08, minScale: 0.4 }),
            text("description", 72, d.y, 936, d.h, 42, { alignable: true, valign: "top", lineHeight: 1.35, minScale: 0.5 }),
            rect(0, bandY, f.w, 170, "panel"),
            text("footer", 72, bandY, 640, 170, 30, { color: "panelFg", alignable: true, valign: "middle" }),
            logo(740, bandY + 30, 268, 110, { anchorX: "right", color: "panelFg" }),
          ];
        },
      },
      {
        id: "b",
        name: "Bloco de cor",
        build: (f) => {
          const panelH = Math.round(f.h * 0.52);
          const titleY = f.top + 110;
          return [
            rect(0, 0, f.w, f.h, "bg"),
            rect(0, 0, f.w, panelH, "panel"),
            logo(72, f.top, 260, 80, { color: "panelFg" }),
            text("title", 72, titleY, 936, panelH - titleY - 50, 112, { font: "display", color: "panelFg", alignable: true, valign: "middle", lineHeight: 1.08, minScale: 0.4 }),
            text("description", 72, panelH + 56, 936, f.bottom - 70 - (panelH + 56), 42, { alignable: true, valign: "top", lineHeight: 1.35, minScale: 0.5 }),
            rect(72, f.bottom - 56, 120, 6, "accent"),
            text("footer", 72, f.bottom - 44, 936, 44, 28, { alignable: true, valign: "middle" }),
          ];
        },
      },
    ],
  }),
};

// ---------- Carrosséis ----------

/** Slide de fechamento compartilhado pelos carrosséis. */
const ctaKind = (title: string, description: string): SlideKind => ({
  id: "cta",
  name: "Fechamento",
  usesImage: false,
  fields: [
    { key: "title", label: "Chamada final", placeholder: "Qual é o seu favorito?", multiline: true, maxLength: 70 },
    { key: "description", label: "Mensagem", placeholder: "Salve este post e marque quem precisa conhecer.", multiline: true, maxLength: 160 },
    FOOTER,
  ],
  defaults: { title, description },
  layouts: [
    {
      id: "a",
      name: "Fundo de cor",
      build: (f) => {
        const y0 = Math.round(f.h * 0.3);
        const [t, d] = split(y0 + 40, f.bottom - 100, [4, 3], 28);
        return [
          rect(0, 0, f.w, f.h, "bg"),
          logo(72, f.top, 260, 100, { color: "fg" }),
          rect(72, y0, 120, 10, "accent"),
          text("title", 72, t.y, 936, t.h, 96, { font: "display", alignable: true, valign: "top", lineHeight: 1.06, minScale: 0.4 }),
          text("description", 72, d.y, 936, d.h, 40, { alignable: true, valign: "top", lineHeight: 1.35, minScale: 0.5 }),
          text("footer", 72, f.bottom - 56, 936, 56, 30, { alignable: true, valign: "middle" }),
          pager(f, "fg"),
        ];
      },
    },
  ],
});

// Referência: capa com título condensado sobre foto escura, slides por item com
// título/local e seta de "deslize", e rodapé com paginação.
const rankingLista: Template = {
  id: "carrossel-ranking",
  name: "Carrossel: Ranking / Lista",
  description: "Capa + um slide por item (pratos, lugares, produtos…) + fechamento.",
  objective: "produto",
  formats: POST,
  defaultFormat: "feed",
  kinds: [
    {
      id: "cover",
      name: "Capa",
      usesImage: true,
      imageLabel: "Foto de capa",
      fields: [
        { key: "title", label: "Título da capa", placeholder: "Os melhores pratos da cidade", multiline: true, maxLength: 60 },
        { key: "subtitle", label: "Chamada", placeholder: "Seleção da casa", maxLength: 40 },
      ],
      defaults: { title: "Os melhores pratos da cidade", subtitle: "Seleção da casa" },
      layouts: [
        {
          id: "a",
          name: "Centralizada",
          build: (f) => {
            const ty = Math.round(f.h * 0.2);
            const th = Math.round(f.h * 0.42);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              photo(0, 0, f.w, f.h),
              rect(0, 0, f.w, f.h, DARK, { opacity: 0.5 }),
              logo(72, f.top, 260, 100, { color: WHITE }),
              text("title", 72, ty, 936, th, 150, { font: "condensed", upper: true, color: "accent", align: "center", valign: "middle", lineHeight: 0.98, minScale: 0.4 }),
              text("subtitle", 72, ty + th + 16, 936, 70, 44, { weight: 600, color: WHITE, align: "center", valign: "top" }),
              arrow(f, WHITE),
              pager(f, WHITE),
            ];
          },
        },
        {
          id: "b",
          name: "Título embaixo",
          build: (f) => {
            const [t, s] = split(Math.round(f.h * 0.4), f.bottom - 110, [6, 1], 20);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              photo(0, 0, f.w, f.h),
              grad(0, Math.round(f.h * 0.25), f.w, f.h - Math.round(f.h * 0.25), { color: DARK, opacity: 0.92 }),
              logo(72, f.top, 260, 100, { color: WHITE }),
              text("title", 72, t.y, 936, t.h, 150, { font: "condensed", upper: true, color: "accent", valign: "bottom", lineHeight: 0.98, minScale: 0.4 }),
              text("subtitle", 72, s.y, 780, s.h, 42, { weight: 600, color: WHITE, valign: "top" }),
              arrow(f, WHITE),
              pager(f, WHITE),
            ];
          },
        },
      ],
    },
    {
      id: "item",
      name: "Item da lista",
      usesImage: true,
      imageLabel: "Foto do item",
      fields: [
        { key: "title", label: "Nome", placeholder: "Pizza da vizinhança", multiline: true, maxLength: 50 },
        { key: "subtitle", label: "Local / detalhe", placeholder: "Centro", maxLength: 40 },
        { key: "description", label: "Descrição (opcional)", placeholder: "Massa fininha e borda crocante.", multiline: true, maxLength: 120 },
      ],
      defaults: { title: "Nome do lugar", subtitle: "Bairro" },
      layouts: [
        {
          id: "a",
          name: "Título embaixo",
          build: (f) => {
            const [t, s, d] = split(Math.round(f.h * 0.62), f.bottom - 80, [3, 1.1, 1.5], 14);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              photo(0, 0, f.w, f.h),
              grad(0, Math.round(f.h * 0.4), f.w, f.h - Math.round(f.h * 0.4), { color: DARK, opacity: 0.9 }),
              logo(72, f.top, 260, 100, { color: WHITE }),
              text("title", 72, t.y, 800, t.h, 76, { font: "display", color: WHITE, valign: "bottom", lineHeight: 1.08, minScale: 0.45 }),
              text("subtitle", 72, s.y, 800, s.h, 36, { weight: 600, color: "accent", valign: "middle" }),
              text("description", 72, d.y, 800, d.h, 30, { color: WHITE, valign: "top", lineHeight: 1.3, minScale: 0.5 }),
              arrow(f, WHITE),
              pager(f, WHITE),
            ];
          },
        },
        {
          id: "b",
          name: "Título no topo",
          build: (f) => {
            const [s, t, d] = split(f.top + 10, Math.round(f.h * 0.52), [1, 3, 1.4], 12);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              photo(0, 0, f.w, f.h),
              grad(0, 0, f.w, Math.round(f.h * 0.6), { color: DARK, dir: "up", opacity: 0.9 }),
              text("subtitle", 72, s.y, 800, s.h, 34, { weight: 600, color: "accent", valign: "bottom" }),
              text("title", 72, t.y, 800, t.h, 84, { font: "display", color: WHITE, valign: "top", lineHeight: 1.06, minScale: 0.45 }),
              text("description", 72, d.y, 800, d.h, 30, { color: WHITE, valign: "top", lineHeight: 1.3, minScale: 0.5 }),
              grad(0, Math.round(f.h * 0.8), f.w, f.h - Math.round(f.h * 0.8), { color: DARK, opacity: 0.75 }),
              logo(72, f.bottom - 80, 260, 80, { color: WHITE }),
              arrow(f, WHITE),
              pager(f, WHITE),
            ];
          },
        },
      ],
    },
    ctaKind("Qual é o seu favorito?", "Salve este post e marque quem precisa conhecer."),
  ],
  carousel: {
    sequence: ["cover", "item", "item", "item", "cta"],
    addable: ["item", "cta"],
    min: 2,
    max: 10,
  },
};

const dicasSequencia: Template = {
  id: "carrossel-dicas",
  name: "Carrossel: Dicas passo a passo",
  description: "Capa + passos numerados + fechamento. Só texto, direto ao ponto.",
  objective: "aviso",
  formats: POST,
  defaultFormat: "feed",
  kinds: [
    {
      id: "cover",
      name: "Capa",
      usesImage: false,
      fields: [
        { key: "title", label: "Título da capa", placeholder: "5 dicas para cuidar das suas plantas", multiline: true, maxLength: 70 },
        { key: "subtitle", label: "Chamada", placeholder: "Deslize para ver", maxLength: 50 },
      ],
      defaults: { title: "5 dicas para economizar na sua rotina", subtitle: "Deslize para ver" },
      layouts: [
        {
          id: "a",
          name: "Título grande",
          build: (f) => {
            const y0 = Math.round(f.h * 0.26);
            const [t, s] = split(y0 + 40, f.bottom - 90, [5, 1.3], 24);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              logo(72, f.top, 260, 100, { color: "fg" }),
              rect(72, y0, 120, 10, "accent"),
              text("title", 72, t.y, 936, t.h, 116, { font: "display", alignable: true, valign: "top", lineHeight: 1.05, minScale: 0.4 }),
              text("subtitle", 72, s.y, 780, s.h, 42, { alignable: true, valign: "middle", minScale: 0.5 }),
              arrow(f, "fg"),
              pager(f, "fg"),
            ];
          },
        },
        {
          id: "b",
          name: "Bloco de cor",
          build: (f) => {
            const panelH = Math.round(f.h * 0.64);
            const ty = f.top + 110;
            return [
              rect(0, 0, f.w, f.h, "bg"),
              rect(0, 0, f.w, panelH, "panel"),
              logo(72, f.top, 260, 80, { color: "panelFg" }),
              text("title", 72, ty, 936, panelH - ty - 50, 112, { font: "display", color: "panelFg", alignable: true, valign: "middle", lineHeight: 1.05, minScale: 0.4 }),
              text("subtitle", 72, panelH + 40, 780, f.bottom - 100 - (panelH + 40), 42, { alignable: true, valign: "middle", minScale: 0.5 }),
              arrow(f, "fg"),
              pager(f, "fg"),
            ];
          },
        },
      ],
    },
    {
      id: "step",
      name: "Passo / dica",
      usesImage: false,
      fields: [
        { key: "title", label: "Título", placeholder: "Planeje as compras da semana", multiline: true, maxLength: 60 },
        { key: "description", label: "Explicação", placeholder: "Faça uma lista antes de sair e evite compras por impulso.", multiline: true, maxLength: 200 },
      ],
      defaults: {
        title: "Título da dica",
        description: "Explique a dica em uma ou duas frases curtas e objetivas.",
      },
      layouts: [
        {
          id: "a",
          name: "Número grande",
          build: (f) => {
            const [t, d] = split(f.top + 270, f.bottom - 110, [2.2, 3], 24);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              literal("{n}", 72, f.top, 500, 260, 230, { font: "condensed", color: "accent", valign: "top", lineHeight: 1 }),
              text("title", 72, t.y, 936, t.h, 80, { font: "display", alignable: true, valign: "top", lineHeight: 1.08, minScale: 0.45 }),
              text("description", 72, d.y, 936, d.h, 42, { alignable: true, valign: "top", lineHeight: 1.35, minScale: 0.5 }),
              arrow(f, "fg"),
              pager(f, "fg"),
            ];
          },
        },
        {
          id: "b",
          name: "Cartão",
          build: (f) => {
            const cardB = f.bottom - 90;
            const [t, d] = split(f.top + 250, cardB - 100, [2.2, 3], 24);
            return [
              rect(0, 0, f.w, f.h, "bg"),
              rect(72, f.top, 936, cardB - f.top, "panel", { radius: 48 }),
              rect(120, f.top + 44, 150, 150, "accent", { circle: true }),
              literal("{n}", 120, f.top + 44, 150, 150, 72, { color: "accentFg", align: "center", valign: "middle" }),
              text("title", 120, t.y, 840, t.h, 76, { font: "display", color: "panelFg", alignable: true, valign: "top", lineHeight: 1.08, minScale: 0.45 }),
              text("description", 120, d.y, 840, d.h, 40, { color: "panelFg", alignable: true, valign: "top", lineHeight: 1.35, minScale: 0.5 }),
              { ...arrow(f, "panelFg", cardB - 100), x: f.w - 120 - 64 },
              pager(f, "fg"),
            ];
          },
        },
      ],
    },
    ctaKind("Gostou? Salve para consultar depois", "Compartilhe com quem também precisa dessas dicas."),
  ],
  carousel: {
    sequence: ["cover", "step", "step", "step", "cta"],
    addable: ["step", "cta"],
    min: 2,
    max: 10,
  },
};

export const TEMPLATES: Template[] = [
  promoDestaque,
  rankingLista,
  produtoVitrine,
  eventoConvite,
  dicasSequencia,
  depoimento,
  aviso,
];

export function getTemplate(id: string | undefined | null): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getKind(template: Template, kindId: string): SlideKind {
  return template.kinds.find((k) => k.id === kindId) ?? template.kinds[0];
}

export function getLayout(kind: SlideKind, layoutId: string) {
  return kind.layouts.find((l) => l.id === layoutId) ?? kind.layouts[0];
}

export const isCarousel = (t: Template) => !!t.carousel;

export type { Layer };
