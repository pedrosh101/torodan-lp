"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FitArt } from "@/creative/components/Art";
import CreativeShell from "@/creative/components/CreativeShell";
import { useBrand } from "@/creative/hooks/useBrand";
import { prepareLogoFile } from "@/creative/lib/assets";
import { normalizeHex } from "@/creative/lib/color";
import { FONT_STYLES } from "@/creative/lib/fonts";
import { initialState } from "@/creative/lib/projects";
import { brandRepo, DEFAULT_BRAND } from "@/creative/lib/storage";
import { getTemplate } from "@/creative/templates";
import { Brand, FontStyle, SEGMENTS } from "@/creative/types";

const input =
  "w-full rounded-md border border-clr1/20 bg-white px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-clr3";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div>
      <span className="block text-sm font-semibold mb-1">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          aria-label={label}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 rounded border border-clr1/20 bg-white p-1 cursor-pointer"
        />
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value.toUpperCase());
          }}
          onBlur={() => setText(normalizeHex(text, value))}
          className={`${input} font-mono`}
          maxLength={7}
        />
      </div>
    </div>
  );
}

export default function Marca() {
  const { brand: saved, loaded } = useBrand();
  const [draft, setDraft] = useState<Brand>(DEFAULT_BRAND);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const template = getTemplate("promo-destaque")!;

  useEffect(() => {
    if (loaded) setDraft(saved);
  }, [loaded, saved]);

  const update = (patch: Partial<Brand>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setStatus("idle");
  };

  async function onLogo(file?: File) {
    if (!file) return;
    setLogoError(null);
    try {
      update({ logo: await prepareLogoFile(file) });
    } catch {
      setLogoError("Não foi possível ler esse arquivo. Tente um PNG ou JPG.");
    }
  }

  function save() {
    setStatus(brandRepo.save({ ...draft, name: draft.name.trim() }) ? "saved" : "error");
  }

  const previewBrand = { ...draft, name: draft.name || "Sua Marca" };
  const previewState = initialState(template, previewBrand);

  return (
    <CreativeShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 grid gap-8 lg:gap-10 lg:grid-cols-[1fr_380px]">
        <div className="order-2 lg:order-1">
          <h1 className="text-2xl sm:text-4xl font-semibold">Identidade visual</h1>
          <p className="mt-2 text-lg text-clr1/80">
            Preencha uma vez. Todas as suas artes usam esses dados automaticamente.
          </p>

          <div className="mt-8 space-y-6 max-w-xl">
            <label className="block">
              <span className="block text-sm font-semibold mb-1">Nome do negócio</span>
              <input
                value={draft.name}
                onChange={(e) => update({ name: e.target.value })}
                maxLength={40}
                placeholder="Ex.: Pousada Vale do Sol"
                className={input}
              />
            </label>

            <label className="block">
              <span className="block text-sm font-semibold mb-1">Segmento</span>
              <select
                value={draft.segment}
                onChange={(e) => update({ segment: e.target.value })}
                className={input}
              >
                <option value="">Selecione…</option>
                {SEGMENTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="block text-sm font-semibold mb-1">Logotipo</span>
              <div className="flex items-center gap-4">
                <div className="h-20 w-32 rounded-md border border-dashed border-clr1/30 bg-white flex items-center justify-center overflow-hidden">
                  {draft.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.logo} alt="Logotipo" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-xs text-clr1/50 px-2 text-center">Sem logotipo</span>
                  )}
                </div>
                <div className="flex flex-col gap-2 items-start">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      onLogo(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="bg-clr3 text-clr2 font-semibold px-4 py-2 rounded-md hover:opacity-90"
                  >
                    {draft.logo ? "Trocar logotipo" : "Enviar logotipo"}
                  </button>
                  {draft.logo && (
                    <button
                      type="button"
                      onClick={() => update({ logo: null })}
                      className="text-sm underline"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-clr1/60 mt-2">
                Sem logotipo, usamos o nome do negócio nas artes. PNG com fundo transparente fica melhor.
              </p>
              {logoError && <p className="text-sm text-red-700 mt-1">{logoError}</p>}
            </div>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
              <ColorField label="Cor principal" value={draft.primary} onChange={(v) => update({ primary: v })} />
              <ColorField label="Cor secundária" value={draft.secondary} onChange={(v) => update({ secondary: v })} />
              <ColorField label="Cor de destaque" value={draft.accent} onChange={(v) => update({ accent: v })} />
            </div>

            <div>
              <span className="block text-sm font-semibold mb-2">Estilo das letras</span>
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(FONT_STYLES) as FontStyle[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => update({ fontStyle: k })}
                    className={`rounded-md border px-4 py-3 text-left bg-white ${
                      draft.fontStyle === k
                        ? "border-clr1 ring-2 ring-clr1"
                        : "border-clr1/20 hover:border-clr1/50"
                    }`}
                  >
                    <span
                      className="block text-2xl"
                      style={{ fontFamily: `"${FONT_STYLES[k].display}", serif`, fontWeight: 700 }}
                    >
                      {draft.name || "Sua Marca"}
                    </span>
                    <span className="text-sm text-clr1/70">{FONT_STYLES[k].label}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="block text-sm font-semibold mb-1">Contato padrão (rodapé das artes)</span>
              <input
                value={draft.footer}
                onChange={(e) => update({ footer: e.target.value })}
                maxLength={60}
                placeholder="@seunegocio · (38) 99999-9999"
                className={input}
              />
            </label>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={save}
                disabled={!draft.name.trim()}
                className="bg-clr1 text-clr2 font-semibold px-6 py-3 rounded-md hover:opacity-90 disabled:opacity-40"
              >
                Salvar identidade
              </button>
              {status === "saved" && (
                <span className="text-clr3 font-semibold">
                  Salvo!{" "}
                  <Link href="/creative/modelos" className="underline">
                    Escolher um modelo →
                  </Link>
                </span>
              )}
              {status === "error" && (
                <span className="text-red-700">
                  Não foi possível salvar. Tente um logotipo menor.
                </span>
              )}
            </div>
          </div>
        </div>

        <aside className="order-1 lg:order-2 lg:sticky lg:top-6 self-start">
          <p className="text-sm font-semibold text-clr1/60 uppercase tracking-wide mb-3">
            Prévia
          </p>
          <div className="shadow-xl mx-auto" style={{ maxWidth: 340 }}>
            {loaded && (
              <FitArt
                template={template}
                state={previewState}
                slide={previewState.slides[0]}
                brand={previewBrand}
                imageUrl={null}
                maxWidth={340}
              />
            )}
          </div>
        </aside>
      </div>
    </CreativeShell>
  );
}
