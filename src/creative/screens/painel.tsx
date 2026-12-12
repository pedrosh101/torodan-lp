"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CreativeShell from "@/creative/components/CreativeShell";
import { useBrand } from "@/creative/hooks/useBrand";
import { deleteAsset } from "@/creative/lib/assets";
import { brandRepo, projectRepo } from "@/creative/lib/storage";
import { getTemplate } from "@/creative/templates";
import { FORMATS, Project } from "@/creative/types";

const primaryBtn =
  "inline-block bg-clr3 text-clr2 font-semibold px-6 py-3 rounded-md hover:opacity-90 text-center";

export default function Painel() {
  const { brand, loaded } = useBrand();
  const [projects, setProjects] = useState<Project[] | null>(null);

  useEffect(() => setProjects(projectRepo.list()), []);

  function remove(p: Project) {
    if (!window.confirm(`Excluir "${p.name}"? Essa ação não pode ser desfeita.`)) return;
    projectRepo.remove(p.id);
    const rest = projectRepo.list();
    // Libera as fotos que nenhum outro projeto usa.
    const inUse = new Set(rest.flatMap((r) => r.slides.map((s) => s.imageAssetId)));
    for (const s of p.slides) {
      if (s.imageAssetId && !inUse.has(s.imageAssetId)) {
        deleteAsset(s.imageAssetId).catch(() => undefined);
      }
    }
    setProjects(rest);
  }

  const configured = loaded && brandRepo.isConfigured(brand);

  return (
    <CreativeShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-semibold break-words">
              {configured ? `Olá, ${brand.name}!` : "Bem-vindo à Torodan Studio"}
            </h1>
            <p className="mt-2 text-lg text-clr1/80">
              Crie uma publicação para suas redes em poucos minutos.
            </p>
          </div>
          <Link href="/creative/modelos" className={primaryBtn}>
            + Criar nova arte
          </Link>
        </div>

        {loaded && !configured && (
          <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-xl">Comece por aqui</h2>
            <ol className="mt-3 space-y-2 list-decimal list-inside text-clr1/90">
              <li>Cadastre sua marca (nome, logotipo e cores) — leva 1 minuto.</li>
              <li>Escolha um modelo e preencha as informações.</li>
              <li>Baixe a arte pronta para postar.</li>
            </ol>
            <Link href="/creative/marca" className={`${primaryBtn} mt-5`}>
              Cadastrar minha marca
            </Link>
          </div>
        )}

        {configured && (
          <div className="mt-8 rounded-xl bg-white p-5 shadow-sm flex flex-wrap items-center gap-5">
            <div className="h-16 w-28 flex items-center justify-center overflow-hidden rounded bg-clr2">
              {brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logo} alt="Logotipo" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="font-semibold px-2 text-center leading-tight">{brand.name}</span>
              )}
            </div>
            <div className="flex-1 min-w-[160px]">
              <p className="font-semibold">{brand.name}</p>
              <p className="text-sm text-clr1/70">{brand.segment || "Segmento não informado"}</p>
            </div>
            <div className="flex -space-x-1">
              {[brand.primary, brand.secondary, brand.accent].map((c) => (
                <span key={c} className="h-8 w-8 rounded-full border border-black/10" style={{ background: c }} />
              ))}
            </div>
            <Link href="/creative/marca" className="font-semibold underline">
              Editar marca
            </Link>
          </div>
        )}

        <h2 className="mt-12 text-2xl font-semibold">Suas artes</h2>
        {projects && projects.length === 0 && (
          <p className="mt-3 text-clr1/70">
            Você ainda não criou nenhuma arte.{" "}
            <Link href="/creative/modelos" className="underline font-semibold">
              Escolha um modelo
            </Link>{" "}
            para começar.
          </p>
        )}
        <div className="mt-5 grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 items-start">
          {projects?.map((p) => {
            const t = getTemplate(p.templateId);
            return (
              <div key={p.id} className="rounded-xl bg-white p-3 shadow-sm">
                <Link
                  href={`/creative/editor?project=${p.id}`}
                  className="block rounded-lg overflow-hidden bg-clr1/5"
                >
                  {p.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.thumbnail} alt={p.name} className="w-full h-auto block" />
                  ) : (
                    <div className="aspect-[4/5]" />
                  )}
                </Link>
                <p className="mt-3 font-semibold truncate">{p.name}</p>
                <p className="text-xs text-clr1/60">
                  {FORMATS[p.format]?.short ?? ""}
                  {t?.carousel ? ` · carrossel (${p.slides.length})` : ""} ·{" "}
                  {new Date(p.updatedAt).toLocaleDateString("pt-BR")}
                </p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <Link
                    href={`/creative/editor?project=${p.id}`}
                    className="font-semibold text-clr3 hover:underline"
                  >
                    Editar
                  </Link>
                  <button onClick={() => remove(p)} className="text-clr1/60 hover:text-red-700">
                    Excluir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-10 text-xs text-clr1/50">
          Nesta versão de testes, suas artes ficam salvas neste navegador. Limpar os dados do
          navegador apaga os projetos — baixe as artes importantes.
        </p>
      </div>
    </CreativeShell>
  );
}
