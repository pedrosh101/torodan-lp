import Konva from "konva";
import { useEffect, useMemo, useState } from "react";
import { Circle, Group, Image as KImage, Layer as KLayer, Line, Rect, Stage, Text } from "react-konva";
import { CONDENSED_FONT, FONT_STYLES, ensureFonts } from "../lib/fonts";
import { mix, rgba } from "../lib/color";
import { HINT_NAME } from "../lib/export";
import { buildPalette } from "../lib/palettes";
import { getKind, getLayout } from "../templates";
import {
  ArrowLayer,
  ArtState,
  Brand,
  FORMATS,
  Fill,
  GradientLayer,
  ImageLayer,
  Layer,
  PagerLayer,
  Palette,
  RectLayer,
  Slide,
  Template,
  TextLayer,
  frameOf,
} from "../types";

// Telas 3× (iPhones) gastam muita memória no canvas: 2× já é nítido e evita
// que o navegador do celular recarregue a página ao voltar da galeria.
if (typeof window !== "undefined") {
  Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
}

export type ArtCanvasProps = {
  template: Template;
  /** Opções globais da arte (formato, paleta, alinhamento, logo). */
  state: Pick<ArtState, "format" | "paletteId" | "align" | "showLogo">;
  /** Slide a desenhar (posts simples têm um só). */
  slide: Slide;
  slideIndex?: number;
  slideCount?: number;
  /** Posição deste slide entre os do mesmo tipo (1, 2, 3…), para "{n}". */
  kindOrdinal?: number;
  brand: Brand;
  /** URL (blob:) da foto escolhida pelo usuário. */
  imageUrl: string | null;
  /** Largura em pixels na tela; a altura segue a proporção do formato. */
  width: number;
  stageRef?: { current: Konva.Stage | null };
  /** Mostra dicas visuais (ex.: "Adicione sua foto") — nunca exportadas. */
  showHints?: boolean;
  /** Chamado quando fontes, foto e logotipo já estão desenhados. */
  onReady?: () => void;
  /** Chamado se o navegador não conseguir exibir a foto. */
  onImageError?: () => void;
};

const resolve = (fill: Fill, p: Palette): string =>
  fill.startsWith("#") ? fill : p[fill as keyof Palette];

/** Cor de título escolhida pelo usuário (token da marca ou hex). */
export function resolveTitleColor(value: string, brand: Brand): string {
  if (value === "accent") return brand.accent;
  if (value === "primary") return brand.primary;
  if (value === "secondary") return brand.secondary;
  return value;
}

function useHtmlImage(url: string | null, onError?: () => void): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) {
      setImg(null);
      return;
    }
    let cancelled = false;
    const el = new window.Image();
    el.onload = () => !cancelled && setImg(el);
    el.onerror = () => {
      if (cancelled) return;
      setImg(null);
      onError?.();
    };
    el.src = url;
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);
  return img;
}

function roundedPath(
  ctx: Konva.Context,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

// ---------- camadas ----------

function RectNode({ l, p }: { l: RectLayer; p: Palette }) {
  const size = l.circle ? Math.min(l.w, l.h) : undefined;
  return (
    <Rect
      x={l.x}
      y={l.y}
      width={size ?? l.w}
      height={size ?? l.h}
      cornerRadius={l.circle ? (size as number) / 2 : l.radius ?? 0}
      fill={resolve(l.fill, p)}
      opacity={l.opacity ?? 1}
    />
  );
}

function GradientNode({ l, p }: { l: GradientLayer; p: Palette }) {
  const c = resolve(l.color, p);
  const [from, to] =
    l.dir === "down"
      ? [{ x: 0, y: 0 }, { x: 0, y: l.h }]
      : [{ x: 0, y: l.h }, { x: 0, y: 0 }];
  return (
    <Rect
      x={l.x}
      y={l.y}
      width={l.w}
      height={l.h}
      fillLinearGradientStartPoint={from}
      fillLinearGradientEndPoint={to}
      fillLinearGradientColorStops={[
        0,
        rgba(c, 0),
        0.55,
        rgba(c, l.opacity * 0.78),
        1,
        rgba(c, l.opacity),
      ]}
    />
  );
}

function fitFontSize(
  text: string,
  l: TextLayer,
  family: string,
  weight: number
): number {
  const lineHeight = l.lineHeight ?? 1.2;
  // Linha única: mede a largura natural; demais: mede a altura com quebra.
  const probe = new Konva.Text({
    text,
    ...(l.single ? { wrap: "none" } : { width: l.w, wrap: "word" }),
    fontFamily: family,
    fontStyle: String(weight),
    lineHeight,
  });
  const min = Math.round(l.size * (l.minScale ?? 0.55));
  let size = l.size;
  while (size > min) {
    probe.fontSize(size);
    const fits = l.single ? probe.width() <= l.w : probe.height() <= l.h;
    if (fits) break;
    size -= 2;
  }
  probe.destroy();
  return Math.max(size, min);
}

function TextNode({
  l,
  value,
  p,
  brand,
  userAlign,
  fontsKey,
  colorOverride,
}: {
  l: TextLayer;
  value: string;
  p: Palette;
  brand: Brand;
  userAlign: ArtState["align"];
  fontsKey: number;
  colorOverride?: string;
}) {
  const fonts = FONT_STYLES[brand.fontStyle];
  const family =
    l.font === "condensed" ? CONDENSED_FONT : l.font === "display" ? fonts.display : fonts.body;
  const weight = l.font === "condensed" ? 400 : l.weight ?? (l.font === "display" ? 700 : 400);
  const content = l.upper ? value.toUpperCase() : value;
  const size = useMemo(
    () => fitFontSize(content, l, family, weight),
    // fontsKey: remede quando as fontes terminam de carregar
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [content, l, family, weight, fontsKey]
  );
  const align = l.alignable && userAlign !== "auto" ? userAlign : l.align ?? "left";
  return (
    <Text
      x={l.x}
      y={l.y}
      width={l.w}
      height={l.h}
      text={content}
      fontFamily={family}
      fontStyle={String(weight)}
      fontSize={size}
      lineHeight={l.lineHeight ?? 1.2}
      fill={colorOverride ?? resolve(l.color, p)}
      align={align}
      verticalAlign={l.valign ?? "top"}
      wrap={l.single ? "none" : "word"}
      ellipsis
    />
  );
}

function ImageNode({
  l,
  p,
  brand,
  image,
  showHints,
  fontsKey,
}: {
  l: ImageLayer;
  p: Palette;
  brand: Brand;
  image: HTMLImageElement | null;
  showHints: boolean;
  fontsKey: number;
}) {
  const radius = l.circle ? Math.min(l.w, l.h) / 2 : l.radius ?? 0;
  const clip =
    radius > 0
      ? (ctx: Konva.Context) => roundedPath(ctx, l.x, l.y, l.w, l.h, radius)
      : undefined;

  // Logotipo ausente → usa o nome da marca como "logotipo" tipográfico.
  if (l.source === "logo" && !image) {
    const asText: TextLayer = {
      type: "text",
      x: l.x,
      y: l.y,
      w: l.w,
      h: l.h,
      size: 44,
      font: "display",
      color: l.color ?? "fg",
      align: l.anchorX ?? "left",
      valign: "middle",
      minScale: 0.35,
    };
    return (
      <TextNode
        l={asText}
        value={brand.name}
        p={p}
        brand={brand}
        userAlign="auto"
        fontsKey={fontsKey}
      />
    );
  }

  if (!image) {
    // Espaço reservado para a foto (a dica não é exportada).
    return (
      <Group clipFunc={clip}>
        <Rect
          x={l.x}
          y={l.y}
          width={l.w}
          height={l.h}
          fillLinearGradientStartPoint={{ x: 0, y: 0 }}
          fillLinearGradientEndPoint={{ x: l.w, y: l.h }}
          fillLinearGradientColorStops={[
            0,
            mix(p.accent, p.bg, 0.25),
            1,
            mix(p.accent, p.panel, 0.55),
          ]}
        />
        {showHints && (
          <Text
            name={HINT_NAME}
            x={l.x}
            y={l.y}
            width={l.w}
            height={l.h}
            text="Adicione sua foto"
            align="center"
            verticalAlign="middle"
            fontFamily={FONT_STYLES[brand.fontStyle].body}
            fontStyle="600"
            fontSize={Math.max(22, Math.min(l.w, l.h) * 0.06)}
            fill={p.accentFg}
            opacity={0.8}
          />
        )}
      </Group>
    );
  }

  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  const boxRatio = l.w / l.h;
  const imgRatio = iw / ih;

  if (l.fit === "cover") {
    let cw = iw;
    let ch = ih;
    if (imgRatio > boxRatio) cw = ih * boxRatio;
    else ch = iw / boxRatio;
    return (
      <Group clipFunc={clip}>
        <KImage
          image={image}
          x={l.x}
          y={l.y}
          width={l.w}
          height={l.h}
          crop={{ x: (iw - cw) / 2, y: (ih - ch) / 2, width: cw, height: ch }}
        />
      </Group>
    );
  }

  // contain
  let w = l.w;
  let h = l.w / imgRatio;
  if (h > l.h) {
    h = l.h;
    w = l.h * imgRatio;
  }
  const ax = l.anchorX ?? "center";
  const x = ax === "left" ? l.x : ax === "right" ? l.x + l.w - w : l.x + (l.w - w) / 2;
  const y = l.y + (l.h - h) / 2;
  return <KImage image={image} x={x} y={y} width={w} height={h} />;
}

function PagerNode({ l, p, index, count }: { l: PagerLayer; p: Palette; index: number; count: number }) {
  const color = resolve(l.color, p);
  const r = 6;
  const gap = 18;
  const active = 26;
  const total = (count - 1) * (2 * r + gap) + active + (count > 0 ? 0 : 0);
  let x = l.x + (l.w - total) / 2;
  const dots = [];
  for (let i = 0; i < count; i++) {
    const on = i === index;
    dots.push(
      on ? (
        <Rect key={i} x={x} y={l.y - r} width={active} height={2 * r} cornerRadius={r} fill={color} />
      ) : (
        <Circle key={i} x={x + r} y={l.y} radius={r} fill={color} opacity={0.4} />
      )
    );
    x += (on ? active : 2 * r) + gap;
  }
  return <>{dots}</>;
}

function ArrowNode({ l, p }: { l: ArrowLayer; p: Palette }) {
  const s = l.w;
  return (
    <Group x={l.x} y={l.y}>
      <Line
        points={[0, s / 2, s, s / 2]}
        stroke={resolve(l.color, p)}
        strokeWidth={Math.max(4, s * 0.075)}
        lineCap="round"
      />
      <Line
        points={[s * 0.62, s * 0.2, s, s / 2, s * 0.62, s * 0.8]}
        stroke={resolve(l.color, p)}
        strokeWidth={Math.max(4, s * 0.075)}
        lineCap="round"
        lineJoin="round"
      />
    </Group>
  );
}

// ---------- componente principal ----------

export default function ArtCanvas({
  template,
  state,
  slide,
  slideIndex = 0,
  slideCount = 1,
  kindOrdinal = 1,
  brand,
  imageUrl,
  width,
  stageRef,
  showHints = false,
  onReady,
  onImageError,
}: ArtCanvasProps) {
  const fmt = FORMATS[state.format];
  const scale = width / fmt.w;
  const palette = useMemo(
    () => buildPalette(state.paletteId, brand),
    [state.paletteId, brand]
  );
  const kind = getKind(template, slide.kind);
  const layers = useMemo(
    () => getLayout(kind, slide.layoutId).build(frameOf(state.format)),
    [kind, slide.layoutId, state.format]
  );

  const photo = useHtmlImage(imageUrl, onImageError);
  const logoImg = useHtmlImage(brand.logo);

  const [fontsKey, setFontsKey] = useState(0);
  useEffect(() => {
    let cancelled = false;
    ensureFonts(brand.fontStyle).then(() => !cancelled && setFontsKey((k) => k + 1));
    return () => {
      cancelled = true;
    };
  }, [brand.fontStyle]);

  // Avisa quando tudo que depende de arquivos externos já foi desenhado.
  const ready =
    fontsKey > 0 && (!imageUrl || !!photo) && (!brand.logo || !!logoImg);
  useEffect(() => {
    if (!ready || !onReady) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => onReady()));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const visible = (l: Layer): boolean => {
    if (l.type === "image" && l.source === "logo") {
      if (!state.showLogo) return false;
      if (!brand.logo && !brand.name.trim()) return false;
    }
    if (!l.showIf) return true;
    if (l.showIf === "image") return !!photo;
    if (l.showIf === "logo") return state.showLogo;
    if (l.showIf === "carousel") return slideCount > 1;
    if (l.showIf === "notLast") return slideCount > 1 && slideIndex < slideCount - 1;
    return (slide.fields[l.showIf] ?? "").trim().length > 0;
  };

  return (
    <Stage
      width={width}
      height={fmt.h * scale}
      scaleX={scale}
      scaleY={scale}
      ref={(node) => {
        if (stageRef) stageRef.current = node;
      }}
    >
      <KLayer key={fontsKey} listening={false}>
        {layers.map((l, i) => {
          if (!visible(l)) return null;
          switch (l.type) {
            case "rect":
              return <RectNode key={i} l={l} p={palette} />;
            case "gradient":
              return <GradientNode key={i} l={l} p={palette} />;
            case "pager":
              return <PagerNode key={i} l={l} p={palette} index={slideIndex} count={slideCount} />;
            case "arrow":
              return <ArrowNode key={i} l={l} p={palette} />;
            case "text": {
              const value = l.field
                ? slide.fields[l.field] ?? ""
                : (l.literal ?? "").replace("{n}", String(kindOrdinal).padStart(2, "0"));
              return (
                <TextNode
                  key={i}
                  l={l}
                  value={value}
                  p={palette}
                  brand={brand}
                  userAlign={state.align}
                  fontsKey={fontsKey}
                  colorOverride={
                    l.field === "title" && slide.titleColor
                      ? resolveTitleColor(slide.titleColor, brand)
                      : undefined
                  }
                />
              );
            }
            case "image":
              return (
                <ImageNode
                  key={i}
                  l={l}
                  p={palette}
                  brand={brand}
                  image={l.source === "logo" ? logoImg : photo}
                  showHints={showHints}
                  fontsKey={fontsKey}
                />
              );
          }
        })}
      </KLayer>
    </Stage>
  );
}
