"use client";

import { ChangeEvent, ReactNode, useRef, useState } from "react";
import { prepareImageFile, putAsset } from "../lib/assets";
import { buildPalette, PALETTES } from "../lib/palettes";
import { getKind, getLayout } from "../templates";
import {
  AlignChoice,
  ArtState,
  Brand,
  FieldKey,
  FORMATS,
  Format,
  Slide,
  Template,
  frameOf,
} from "../types";

/** Pista gravada ao abrir a galeria; se a página recarregar, ela ainda estará lá. */
export const PICKER_FLAG = "torodan-creative:picker";

export type TabId = "slides" | "content" | "photo" | "layout" | "style";

export type SlideOps = {
  add: (kindId: string) => void;
  duplicate: () => void;
  remove: () => void;
  move: (dir: -1 | 1) => void;
};

const inputCls =
  "w-full rounded-md border border-clr1/20 bg-white px-3 py-2.5 text-base text-clr1 focus:outline-none focus:ring-2 focus:ring-clr3";

const chip = (active: boolean) =>
  `px-3.5 py-2.5 rounded-md border text-sm font-semibold transition ${
    active
      ? "bg-clr1 text-clr2 border-clr1"
      : "bg-white text-clr1 border-clr1/20 hover:border-clr1/50"
  }`;

const smallBtn =
  "px-3 py-2 rounded-md border border-clr1/20 bg-white text-sm font-semibold hover:border-clr1/50 disabled:opacity-40";

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="py-4 border-b border-clr1/10 last:border-0">
      {title && (
        <h3 className="font-semibold text-xs uppercase tracking-wide text-clr1/60 mb-3">
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

export function getTabs(template: Template, slide: Slide): { id: TabId; label: string }[] {
  const kind = getKind(template, slide.kind);
  return [
    ...(template.carousel ? [{ id: "slides" as const, label: "Slides" }] : []),
    { id: "content" as const, label: "Texto" },
    ...(kind.usesImage ? [{ id: "photo" as const, label: "Foto" }] : []),
    { id: "layout" as const, label: "Layout" },
    { id: "style" as const, label: "Estilo" },
  ];
}

export function PanelTabBar({
  tabs,
  tab,
  onTab,
}: {
  tabs: { id: TabId; label: string }[];
  tab: TabId;
  onTab: (t: TabId) => void;
}) {
  return (
    <div role="tablist" className="flex gap-1 px-3 pb-2 overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={tab === t.id}
          onClick={() => onTab(t.id)}
          className={`flex-1 min-w-[64px] h-10 rounded-full text-sm font-semibold ${
            tab === t.id ? "bg-clr1 text-clr2" : "text-clr1 hover:bg-clr1/10"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

type Props = {
  template: Template;
  state: ArtState;
  /** Slide em edição. */
  index: number;
  brand: Brand;
  hasImage: boolean;
  onChange: (updater: (s: ArtState) => ArtState, key?: string) => void;
  ops: SlideOps;
  /** Mostra todas as seções (desktop) ou só a aba escolhida (celular). */
  tab?: TabId;
  /** Chamado logo antes de abrir a galeria (o editor salva o projeto). */
  onBeforePick?: () => void;
};

export default function EditorPanel(props: Props) {
  const { tab } = props;
  const sections: TabId[] = ["slides", "content", "photo", "layout", "style"];
  return (
    <div>
      {sections.map((id) => (tab ? tab === id : true) && <Block key={id} id={id} {...props} />)}
    </div>
  );
}

function Block({ id, template, state, index, brand, hasImage, onChange, ops, onBeforePick }: Props & { id: TabId }) {
  const slide = state.slides[index];
  const kind = getKind(template, slide.kind);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ type: "error" | "warn" | "info"; text: string } | null>(null);
  const carousel = template.carousel;

  const patchSlide = (fn: (s: Slide) => Slide, key?: string) =>
    onChange(
      (st) => ({ ...st, slides: st.slides.map((s, i) => (i === index ? fn(s) : s)) }),
      key
    );

  function openPicker() {
    // Celulares com pouca memória podem recarregar a página enquanto a galeria está
    // aberta: salvamos o projeto antes e deixamos uma pista para avisar ao voltar.
    onBeforePick?.();
    try {
      window.sessionStorage.setItem(PICKER_FLAG, String(Date.now()));
    } catch {
      /* sem problema */
    }
    fileRef.current?.click();
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    try {
      window.sessionStorage.removeItem(PICKER_FLAG);
    } catch {
      /* sem problema */
    }
    const file = input.files?.[0];
    if (!file) {
      setNote({ type: "error", text: "O navegador não entregou o arquivo escolhido. Tente de novo." });
      return;
    }
    setBusy(true);
    setNote({ type: "info", text: `Arquivo recebido: ${file.name || "foto"} (${(file.size / 1048576).toFixed(1)} MB).` });
    try {
      // Sem checar file.type: alguns celulares enviam o tipo vazio (ex.: HEIC).
      const img = await prepareImageFile(file, (text) => setNote({ type: "info", text }));
      const { id: assetId, persisted } = putAsset(img.blob);
      // A foto entra na arte imediatamente; a gravação permanente acontece em segundo plano.
      patchSlide((s) => ({ ...s, imageAssetId: assetId }));
      setNote({
        type: "info",
        text: `Foto pronta (${img.from.w}×${img.from.h} → ${img.to.w}×${img.to.h}, ${Math.round(img.blob.size / 1024)} KB).`,
      });
      persisted.then((ok) => {
        if (!ok) {
          setNote({
            type: "warn",
            text: "A foto aparece agora, mas não foi possível guardá-la neste navegador (modo privado?); ela some ao recarregar.",
          });
        }
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setNote({
        type: "error",
        text: `Não conseguimos abrir essa imagem. Tente uma foto JPG ou PNG. (${detail})`,
      });
    } finally {
      setBusy(false);
      // Só limpa o campo no fim, depois de ler o arquivo.
      input.value = "";
    }
  }

  switch (id) {
    case "slides": {
      if (!carousel) return null;
      const addable = carousel.addable.map((k) => getKind(template, k));
      const full = state.slides.length >= carousel.max;
      return (
        <Section title={`Slide ${index + 1} de ${state.slides.length} · ${kind.name}`}>
          <div className="flex flex-wrap gap-2">
            <button className={smallBtn} onClick={() => ops.move(-1)} disabled={index === 0}>
              ← Mover
            </button>
            <button className={smallBtn} onClick={() => ops.move(1)} disabled={index === state.slides.length - 1}>
              Mover →
            </button>
            <button className={smallBtn} onClick={ops.duplicate} disabled={full}>
              Duplicar
            </button>
            <button
              className={`${smallBtn} text-red-700`}
              onClick={ops.remove}
              disabled={state.slides.length <= carousel.min}
            >
              Remover
            </button>
          </div>
          <p className="text-sm font-semibold mt-4 mb-2">Adicionar slide</p>
          <div className="flex flex-wrap gap-2">
            {addable.map((k) => (
              <button key={k.id} className={chip(false)} onClick={() => ops.add(k.id)} disabled={full}>
                + {k.name}
              </button>
            ))}
          </div>
          {full && <p className="text-xs text-clr1/60 mt-2">Limite de {carousel.max} slides.</p>}
        </Section>
      );
    }

    case "content":
      return (
        <Section title="Conteúdo">
          <div className="space-y-4">
            {kind.fields.map((f) => (
              <label key={f.key} className="block">
                <span className="block text-sm font-semibold mb-1">{f.label}</span>
                {f.multiline ? (
                  <textarea
                    rows={f.maxLength > 90 ? 4 : 2}
                    maxLength={f.maxLength}
                    value={slide.fields[f.key] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      patchSlide(
                        (s) => ({ ...s, fields: { ...s.fields, [f.key as FieldKey]: e.target.value } }),
                        `field:${index}:${f.key}`
                      )
                    }
                    className={`${inputCls} resize-none`}
                  />
                ) : (
                  <input
                    type="text"
                    maxLength={f.maxLength}
                    value={slide.fields[f.key] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      patchSlide(
                        (s) => ({ ...s, fields: { ...s.fields, [f.key as FieldKey]: e.target.value } }),
                        `field:${index}:${f.key}`
                      )
                    }
                    className={inputCls}
                  />
                )}
              </label>
            ))}
          </div>
        </Section>
      );

    case "photo":
      if (!kind.usesImage) return null;
      return (
        <Section title="Foto">
          <p className="text-sm text-clr1/70 mb-3">{kind.imageLabel}</p>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={openPicker}
              disabled={busy}
              className="bg-clr3 text-clr2 font-semibold px-4 py-2.5 rounded-md hover:opacity-90 disabled:opacity-60"
            >
              {busy ? "Enviando…" : hasImage ? "Trocar foto" : "Escolher foto"}
            </button>
            {hasImage && (
              <button
                type="button"
                onClick={() => patchSlide((s) => ({ ...s, imageAssetId: null }))}
                className="px-4 py-2.5 rounded-md border border-clr1/20 bg-white font-semibold hover:border-clr1/50"
              >
                Remover
              </button>
            )}
          </div>
          {note && (
            <p
              role="status"
              className={`text-sm mt-2 ${
                note.type === "error" ? "text-red-700" : note.type === "warn" ? "text-amber-700" : "text-clr1/70"
              }`}
            >
              {note.text}
            </p>
          )}
        </Section>
      );

    case "layout": {
      return (
        <>
          <Section title="Formato">
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(FORMATS) as Format[]).map((f) => {
                const allowed = template.formats.includes(f);
                const active = state.format === f;
                const fr = FORMATS[f];
                return (
                  <button
                    key={f}
                    type="button"
                    disabled={!allowed}
                    onClick={() => onChange((s) => ({ ...s, format: f }))}
                    title={allowed ? fr.label : "Este modelo não está disponível nesse formato"}
                    className={`flex flex-col items-center gap-1.5 rounded-md border py-2.5 px-1 text-xs font-semibold ${
                      active
                        ? "bg-clr1 text-clr2 border-clr1"
                        : "bg-white border-clr1/20 hover:border-clr1/50"
                    } disabled:opacity-35 disabled:hover:border-clr1/20`}
                  >
                    <span
                      className={`block border-2 rounded-sm ${active ? "border-clr2" : "border-clr1"}`}
                      style={{ width: 22 * (fr.w / fr.h) + 6, height: 28 }}
                    />
                    {fr.short}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-clr1/60 mt-2">
              {FORMATS[state.format].label} · {FORMATS[state.format].w}×{FORMATS[state.format].h}px
              {template.carousel && " · carrosséis usam Feed ou Quadrado"}
            </p>
          </Section>
          {kind.layouts.length > 1 && (
            <Section title="Composição">
              <div className="flex flex-wrap gap-2">
                {kind.layouts.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => patchSlide((s) => ({ ...s, layoutId: l.id }))}
                    className={chip(getLayout(kind, slide.layoutId).id === l.id)}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </Section>
          )}
        </>
      );
    }

    case "style": {
      const layers = getLayout(kind, slide.layoutId).build(frameOf(state.format));
      const hasAlignable = layers.some((l) => l.type === "text" && l.alignable);
      const hasTitle = layers.some((l) => l.type === "text" && l.field === "title");
      const titleSwatches = [
        { value: "auto", label: "Automática (segue a paleta)", color: null },
        { value: "#FFFFFF", label: "Branco", color: "#FFFFFF" },
        { value: "#14141A", label: "Escuro", color: "#14141A" },
        { value: "accent", label: "Cor de destaque da marca", color: brand.accent },
        { value: "primary", label: "Cor principal da marca", color: brand.primary },
        { value: "secondary", label: "Cor secundária da marca", color: brand.secondary },
      ];
      return (
        <>
          <Section title="Cores">
            <div className="grid grid-cols-2 gap-2">
              {PALETTES.map((p) => {
                const pal = buildPalette(p.id, brand);
                const active = state.paletteId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChange((s) => ({ ...s, paletteId: p.id }))}
                    className={`flex items-center gap-3 rounded-md border px-3 py-2.5 text-left bg-white ${
                      active ? "border-clr1 ring-2 ring-clr1" : "border-clr1/20 hover:border-clr1/50"
                    }`}
                  >
                    <span className="flex -space-x-1">
                      {[pal.bg, pal.panel, pal.accent].map((c, i) => (
                        <span
                          key={i}
                          className="h-6 w-6 rounded-full border border-black/10"
                          style={{ background: c }}
                        />
                      ))}
                    </span>
                    <span className="text-sm font-semibold">{p.name}</span>
                  </button>
                );
              })}
            </div>
            {template.carousel && (
              <p className="text-xs text-clr1/60 mt-2">A paleta vale para todos os slides.</p>
            )}
          </Section>

          {hasAlignable && (
            <Section title="Alinhamento do texto">
              <div className="flex gap-2">
                {(
                  [
                    ["auto", "Original"],
                    ["left", "Esquerda"],
                    ["center", "Centro"],
                  ] as [AlignChoice, string][]
                ).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onChange((s) => ({ ...s, align: v }))}
                    className={chip(state.align === v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Section>
          )}

          {hasTitle && (
            <Section title="Cor do título">
              <div className="flex flex-wrap items-center gap-2.5">
                {titleSwatches.map((sw) => {
                  const active = (slide.titleColor ?? "auto") === sw.value;
                  return (
                    <button
                      key={sw.value}
                      type="button"
                      title={sw.label}
                      aria-label={sw.label}
                      aria-pressed={active}
                      onClick={() =>
                        patchSlide((s) => {
                          const next = { ...s };
                          if (sw.value === "auto") delete next.titleColor;
                          else next.titleColor = sw.value;
                          return next;
                        })
                      }
                      className={`h-10 w-10 rounded-full border-2 flex items-center justify-center text-xs font-semibold ${
                        active ? "border-clr1 ring-2 ring-clr1 ring-offset-2 ring-offset-clr2" : "border-clr1/25"
                      }`}
                      style={sw.color ? { background: sw.color } : undefined}
                    >
                      {sw.color ? "" : "A"}
                    </button>
                  );
                })}
                <label
                  title="Outra cor"
                  className="relative h-10 w-10 rounded-full border-2 border-dashed border-clr1/40 flex items-center justify-center cursor-pointer text-lg"
                >
                  +
                  <input
                    type="color"
                    aria-label="Escolher outra cor para o título"
                    value={/^#[0-9a-fA-F]{6}$/.test(slide.titleColor ?? "") ? slide.titleColor : "#FFFFFF"}
                    onChange={(e) => patchSlide((s) => ({ ...s, titleColor: e.target.value.toUpperCase() }))}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>
              </div>
              <p className="text-xs text-clr1/60 mt-2">
                {slide.titleColor ? "Cor personalizada neste slide." : "Automática: segue a paleta."}
              </p>
              {template.carousel && slide.titleColor && (
                <button
                  type="button"
                  className={`${smallBtn} mt-3`}
                  onClick={() =>
                    onChange((st) => ({
                      ...st,
                      slides: st.slides.map((s) => ({ ...s, titleColor: slide.titleColor })),
                    }))
                  }
                >
                  Aplicar a todos os slides
                </button>
              )}
            </Section>
          )}

          <Section title="Marca">
            <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={state.showLogo}
                onChange={(e) => onChange((s) => ({ ...s, showLogo: e.target.checked }))}
                className="h-5 w-5 accent-clr3"
              />
              <span>Mostrar logotipo</span>
            </label>
          </Section>
        </>
      );
    }
  }
}
