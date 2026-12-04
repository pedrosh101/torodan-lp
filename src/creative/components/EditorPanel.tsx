import { ChangeEvent, ReactNode, useRef, useState } from "react";
import { prepareImageFile, putAsset } from "../lib/assets";
import { buildPalette, PALETTES } from "../lib/palettes";
import {
  AlignChoice,
  ArtState,
  Brand,
  FieldKey,
  FORMATS,
  Template,
} from "../types";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="py-5 border-b border-clr1/10 last:border-0">
      <h3 className="font-semibold text-sm uppercase tracking-wide text-clr1/60 mb-3">
        {title}
      </h3>
      {children}
    </section>
  );
}

const inputCls =
  "w-full rounded-md border border-clr1/20 bg-white px-3 py-2 text-clr1 focus:outline-none focus:ring-2 focus:ring-clr3";

const chip = (active: boolean) =>
  `px-3 py-2 rounded-md border text-sm font-semibold transition ${
    active
      ? "bg-clr1 text-clr2 border-clr1"
      : "bg-white text-clr1 border-clr1/20 hover:border-clr1/50"
  }`;

type Props = {
  template: Template;
  state: ArtState;
  brand: Brand;
  hasImage: boolean;
  onChange: (updater: (s: ArtState) => ArtState, key?: string) => void;
};

export default function EditorPanel({ template, state, brand, hasImage, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fmt = FORMATS[template.format];
  const hasAlignable = template.layouts
    .find((l) => l.id === state.layoutId)
    ?.layers.some((l) => l.type === "text" && l.alignable);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Escolha um arquivo de imagem (JPG, PNG ou WebP).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const blob = await prepareImageFile(file);
      const id = await putAsset(blob);
      onChange((s) => ({ ...s, imageAssetId: id }));
    } catch {
      setError("Não foi possível usar essa imagem. Tente outra.");
    } finally {
      setBusy(false);
    }
  }

  const setField = (key: FieldKey, value: string) =>
    onChange((s) => ({ ...s, fields: { ...s.fields, [key]: value } }), `field:${key}`);

  return (
    <div>
      <Section title="Conteúdo">
        <div className="space-y-4">
          {template.fields.map((f) => (
            <label key={f.key} className="block">
              <span className="block text-sm font-semibold mb-1">{f.label}</span>
              {f.multiline ? (
                <textarea
                  rows={f.maxLength > 90 ? 4 : 2}
                  maxLength={f.maxLength}
                  value={state.fields[f.key] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => setField(f.key, e.target.value)}
                  className={`${inputCls} resize-none`}
                />
              ) : (
                <input
                  type="text"
                  maxLength={f.maxLength}
                  value={state.fields[f.key] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => setField(f.key, e.target.value)}
                  className={inputCls}
                />
              )}
            </label>
          ))}
        </div>
      </Section>

      {template.usesImage && (
        <Section title="Foto">
          <p className="text-sm text-clr1/70 mb-3">{template.imageLabel}</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFile}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="bg-clr3 text-clr2 font-semibold px-4 py-2 rounded-md hover:opacity-90 disabled:opacity-60"
            >
              {busy ? "Enviando…" : hasImage ? "Trocar foto" : "Escolher foto"}
            </button>
            {hasImage && (
              <button
                type="button"
                onClick={() => onChange((s) => ({ ...s, imageAssetId: null }))}
                className="px-4 py-2 rounded-md border border-clr1/20 bg-white font-semibold hover:border-clr1/50"
              >
                Remover
              </button>
            )}
          </div>
          {error && <p className="text-sm text-red-700 mt-2">{error}</p>}
        </Section>
      )}

      {template.layouts.length > 1 && (
        <Section title="Composição">
          <div className="flex flex-wrap gap-2">
            {template.layouts.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onChange((s) => ({ ...s, layoutId: l.id }))}
                className={chip(state.layoutId === l.id)}
              >
                {l.name}
              </button>
            ))}
          </div>
        </Section>
      )}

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
                className={`flex items-center gap-3 rounded-md border px-3 py-2 text-left bg-white ${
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

      <Section title="Marca">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={state.showLogo}
            onChange={(e) => onChange((s) => ({ ...s, showLogo: e.target.checked }))}
            className="h-5 w-5 accent-clr3"
          />
          <span>Mostrar logotipo</span>
        </label>
        <p className="text-xs text-clr1/60 mt-3">
          Formato: {fmt.label} · {fmt.w}×{fmt.h}px
        </p>
      </Section>
    </div>
  );
}
