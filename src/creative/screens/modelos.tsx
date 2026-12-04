"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Art from "@/creative/components/Art";
import CreativeShell from "@/creative/components/CreativeShell";
import { useBrand } from "@/creative/hooks/useBrand";
import { initialState } from "@/creative/lib/projects";
import { brandRepo } from "@/creative/lib/storage";
import { TEMPLATES } from "@/creative/templates";
import { FORMATS, Objective, OBJECTIVES } from "@/creative/types";

export default function Modelos() {
  const { brand, loaded } = useBrand();
  const [filter, setFilter] = useState<Objective | "todos">("todos");
  const list = useMemo(
    () => TEMPLATES.filter((t) => filter === "todos" || t.objective === filter),
    [filter]
  );
  const usedObjectives = Array.from(new Set(TEMPLATES.map((t) => t.objective)));

  return (
    <CreativeShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <h1 className="text-3xl sm:text-4xl font-semibold">O que você quer publicar?</h1>
        <p className="mt-2 text-lg text-clr1/80">
          Escolha um modelo. Ele já vem com as cores da sua marca.
        </p>

        {loaded && !brandRepo.isConfigured(brand) && (
          <div className="mt-6 rounded-lg bg-[#F7C04A]/30 border border-[#F7C04A] px-4 py-3">
            Cadastre sua marca para ver os modelos com seu nome, logotipo e cores.{" "}
            <Link href="/creative/marca" className="font-semibold underline">
              Configurar minha marca
            </Link>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-2">
          {(["todos", ...usedObjectives] as (Objective | "todos")[]).map((o) => (
            <button
              key={o}
              onClick={() => setFilter(o)}
              className={`px-4 py-2 rounded-full border font-semibold text-sm ${
                filter === o
                  ? "bg-clr1 text-clr2 border-clr1"
                  : "bg-white border-clr1/20 hover:border-clr1/50"
              }`}
            >
              {o === "todos" ? "Todos" : OBJECTIVES[o]}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3 items-start">
          {list.map((t) => (
            <Link
              key={t.id}
              href={`/creative/editor?template=${t.id}`}
              className="group block rounded-xl bg-white p-4 shadow-sm hover:shadow-lg transition"
            >
              <div className="flex justify-center rounded-lg overflow-hidden bg-clr1/5">
                {loaded && (
                  <Art
                    template={t}
                    state={initialState(t, brand)}
                    brand={{ ...brand, name: brand.name || "Sua Marca" }}
                    imageUrl={null}
                    width={t.format === "story" ? 200 : 260}
                  />
                )}
              </div>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-lg leading-tight">{t.name}</h2>
                  <p className="text-sm text-clr1/70 mt-1">{t.description}</p>
                </div>
                <span className="shrink-0 text-xs rounded-full bg-clr2 px-2 py-1 font-semibold">
                  {FORMATS[t.format].label}
                </span>
              </div>
              <span className="mt-4 inline-block font-semibold text-clr3 group-hover:underline">
                Usar este modelo →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </CreativeShell>
  );
}
