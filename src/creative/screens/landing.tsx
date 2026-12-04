"use client";

import Link from "next/link";
import Art from "@/creative/components/Art";
import CreativeShell from "@/creative/components/CreativeShell";
import { initialState } from "@/creative/lib/projects";
import { DEFAULT_BRAND } from "@/creative/lib/storage";
import { getTemplate } from "@/creative/templates";
import { Brand } from "@/creative/types";

const demoBrand: Brand = {
  ...DEFAULT_BRAND,
  name: "Sua Marca",
  footer: "@suamarca",
};

const demos = [
  { id: "promo-destaque", palette: "principal" as const, layout: "a" },
  { id: "evento-convite", palette: "claro" as const, layout: "a" },
  { id: "depoimento-card", palette: "invertido" as const, layout: "b" },
];

const steps = [
  { n: "1", t: "Cadastre sua marca", d: "Nome, logotipo e cores. Uma vez só." },
  { n: "2", t: "Escolha o que publicar", d: "Promoção, produto, evento, depoimento…" },
  { n: "3", t: "Preencha e baixe", d: "Título, preço e foto. A arte monta sozinha." },
];

const segments = [
  "Pousadas e hotéis",
  "Restaurantes e cafeterias",
  "Imobiliárias",
  "Pequenos comércios",
  "Profissionais autônomos",
  "Prestadores de serviços",
];

export default function CreativeLanding() {
  return (
    <CreativeShell>
      <section className="bg-clr1 text-clr2">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-24 grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <p className="font-semibold text-[#F7C04A] mb-4">Torodan Creative</p>
            <h1 className="text-4xl lg:text-6xl font-semibold leading-tight">
              Artes profissionais para suas redes,{" "}
              <span className="font-serif italic font-light">sem aprender design.</span>
            </h1>
            <p className="mt-6 text-xl leading-8 text-clr2/90">
              Você diz o que quer comunicar. A gente monta a arte com a identidade visual do seu
              negócio. Em menos de dois minutos.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/creative/painel"
                className="bg-clr3 hover:bg-clr2 hover:text-clr1 text-clr2 font-semibold px-7 py-3 rounded text-xl"
              >
                Começar agora
              </Link>
              <Link
                href="/creative/modelos"
                className="border border-clr2/60 hover:bg-clr2 hover:text-clr1 font-semibold px-7 py-3 rounded text-xl"
              >
                Ver modelos
              </Link>
            </div>
          </div>
          <div className="flex justify-center items-start gap-4">
            {demos.map((d, i) => {
              const t = getTemplate(d.id)!;
              return (
                <div
                  key={d.id}
                  className={`shadow-2xl ${i === 1 ? "mt-10" : i === 2 ? "hidden sm:block" : ""}`}
                >
                  <Art
                    template={t}
                    state={{ ...initialState(t, demoBrand), paletteId: d.palette, layoutId: d.layout }}
                    brand={demoBrand}
                    imageUrl={null}
                    width={i === 0 ? 210 : 190}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <h2 className="text-3xl lg:text-4xl font-semibold">
          Não é um editor de design.{" "}
          <span className="font-serif italic font-light">É um formulário que vira arte.</span>
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-xl bg-white p-6 shadow-sm">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F7C04A] font-semibold">
                {s.n}
              </span>
              <h3 className="mt-4 text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 text-clr1/80">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
          <h2 className="text-3xl font-semibold">Feito para pequenos negócios</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {segments.map((s) => (
              <li key={s} className="rounded-full bg-clr2 px-5 py-2 font-semibold">
                {s}
              </li>
            ))}
          </ul>
          <Link
            href="/creative/painel"
            className="mt-10 inline-block bg-clr3 text-clr2 font-semibold px-7 py-3 rounded text-xl hover:opacity-90"
          >
            Criar minha primeira arte
          </Link>
        </div>
      </section>
    </CreativeShell>
  );
}
