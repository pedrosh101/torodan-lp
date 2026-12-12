"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Art, { FitArt } from "@/creative/components/Art";
import CreativeShell from "@/creative/components/CreativeShell";
import { useBrand } from "@/creative/hooks/useBrand";
import { useElementSize } from "@/creative/hooks/useElementSize";
import { initialState } from "@/creative/lib/projects";
import { brandRepo } from "@/creative/lib/storage";
import { TEMPLATES } from "@/creative/templates";
import { Brand, FORMATS, Format, Objective, OBJECTIVES, Template } from "@/creative/types";

type TypeFilter = "todos" | "post" | "carrossel";

function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="shrink-0 w-16 text-xs font-semibold uppercase tracking-wide text-clr1/60">
        {label}
      </span>
      {/* Rola na horizontal em telas pequenas */}
      <div className="flex gap-2 overflow-x-auto py-1 -mx-1 px-1">
        {options.map((o) => (
          <button
            key={o.id}
            onClick={() => onChange(o.id)}
            aria-pressed={value === o.id}
            className={`shrink-0 px-4 h-10 rounded-full border font-semibold text-sm ${
              value === o.id
                ? "bg-clr1 text-clr2 border-clr1"
                : "bg-white border-clr1/20 hover:border-clr1/50"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Prévia do modelo: um post, ou os primeiros slides lado a lado no caso de carrosséis. */
function Preview({ template, brand, format }: { template: Template; brand: Brand; format: Format }) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const st = initialState(template, brand, format);
  const shown = st.slides.slice(0, 3);
  if (!template.carousel) {
    return (
      <FitArt
        template={template}
        state={st}
        slide={st.slides[0]}
        brand={brand}
        imageUrl={null}
        maxWidth={st.format === "story" ? 210 : 280}
      />
    );
  }
  const gap = 8;
  const each = Math.max(0, Math.floor((size.width - gap * (shown.length - 1)) / shown.length));
  return (
    <div ref={ref} className="w-full flex gap-2 justify-center">
      {each > 0 &&
        shown.map((slide, i) => (
          <Art
            key={i}
            template={template}
            state={st}
            slide={slide}
            slideIndex={i}
            slideCount={st.slides.length}
            kindOrdinal={st.slides.slice(0, i + 1).filter((s) => s.kind === slide.kind).length}
            brand={brand}
            imageUrl={null}
            width={each}
          />
        ))}
    </div>
  );
}

export default function Modelos() {
  const { brand, loaded } = useBrand();
  const [format, setFormat] = useState<Format | "todos">("todos");
  const [type, setType] = useState<TypeFilter>("todos");
  const [objective, setObjective] = useState<Objective | "todos">("todos");

  const list = useMemo(
    () =>
      TEMPLATES.filter(
        (t) =>
          (format === "todos" || t.formats.includes(format)) &&
          (type === "todos" || (type === "carrossel") === !!t.carousel) &&
          (objective === "todos" || t.objective === objective)
      ),
    [format, type, objective]
  );
  const usedObjectives = Array.from(new Set(TEMPLATES.map((t) => t.objective)));
  const previewBrand = { ...brand, name: brand.name || "Sua Marca" };

  return (
    <CreativeShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        <h1 className="text-2xl sm:text-4xl font-semibold">O que você quer publicar?</h1>
        <p className="mt-2 text-base sm:text-lg text-clr1/80">
          Escolha um modelo. Ele já vem com as cores da sua marca — e você muda o formato depois.
        </p>

        {loaded && !brandRepo.isConfigured(brand) && (
          <div className="mt-6 rounded-lg bg-[#F7C04A]/30 border border-[#F7C04A] px-4 py-3">
            Cadastre sua marca para ver os modelos com seu nome, logotipo e cores.{" "}
            <Link href="/creative/marca" className="font-semibold underline">
              Configurar minha marca
            </Link>
          </div>
        )}

        <div className="mt-6 space-y-1">
          <Chips<Format | "todos">
            label="Formato"
            value={format}
            onChange={setFormat}
            options={[
              { id: "todos", label: "Todos" },
              ...(Object.keys(FORMATS) as Format[]).map((f) => ({ id: f, label: FORMATS[f].label })),
            ]}
          />
          <Chips<TypeFilter>
            label="Tipo"
            value={type}
            onChange={setType}
            options={[
              { id: "todos", label: "Todos" },
              { id: "post", label: "Post único" },
              { id: "carrossel", label: "Carrossel" },
            ]}
          />
          <Chips<Objective | "todos">
            label="Objetivo"
            value={objective}
            onChange={setObjective}
            options={[
              { id: "todos", label: "Todos" },
              ...usedObjectives.map((o) => ({ id: o, label: OBJECTIVES[o] })),
            ]}
          />
        </div>

        <p className="mt-5 text-sm text-clr1/60" aria-live="polite">
          {list.length} {list.length === 1 ? "modelo" : "modelos"}
        </p>

        {list.length === 0 && (
          <p className="mt-6 text-clr1/70">
            Nenhum modelo com esses filtros.{" "}
            <button
              className="underline font-semibold"
              onClick={() => {
                setFormat("todos");
                setType("todos");
                setObjective("todos");
              }}
            >
              Limpar filtros
            </button>
          </p>
        )}

        <div className="mt-4 grid gap-5 sm:gap-8 sm:grid-cols-2 lg:grid-cols-3 items-start">
          {list.map((t) => {
            const f: Format = format === "todos" ? t.defaultFormat : format;
            const href =
              `/creative/editor?template=${t.id}` + (format === "todos" ? "" : `&format=${f}`);
            return (
              <Link
                key={t.id}
                href={href}
                className="group block rounded-xl bg-white p-3 sm:p-4 shadow-sm hover:shadow-lg transition"
              >
                <div className="flex justify-center rounded-lg overflow-hidden bg-clr1/5 p-2">
                  {loaded && <Preview template={t} brand={previewBrand} format={f} />}
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-lg leading-tight">{t.name}</h2>
                    <p className="text-sm text-clr1/70 mt-1">{t.description}</p>
                  </div>
                  <span className="shrink-0 text-xs rounded-full bg-clr2 px-2.5 py-1 font-semibold whitespace-nowrap">
                    {t.carousel ? `Carrossel · ${t.carousel.sequence.length}` : FORMATS[f].short}
                  </span>
                </div>
                <p className="mt-2 text-xs text-clr1/60">
                  {t.formats.map((x) => FORMATS[x].short).join(" · ")}
                </p>
                <span className="mt-3 inline-block font-semibold text-clr3 group-hover:underline">
                  Usar este modelo →
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </CreativeShell>
  );
}
