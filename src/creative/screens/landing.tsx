"use client";

import Link from "next/link";
import Art from "@/creative/components/Art";
import CreativeShell from "@/creative/components/CreativeShell";
import { useElementSize } from "@/creative/hooks/useElementSize";
import { initialState } from "@/creative/lib/projects";
import { DEFAULT_BRAND } from "@/creative/lib/storage";
import { getTemplate } from "@/creative/templates";
import { Brand, FORMATS, Format, PaletteId } from "@/creative/types";

const demoBrand: Brand = { ...DEFAULT_BRAND, name: "Sua Marca", footer: "@suamarca" };

type Demo = { id: string; palette: PaletteId; layout?: string; format?: Format; slide?: number };

const heroDemos: Demo[] = [
  { id: "promo-destaque", palette: "principal" },
  { id: "evento-convite", palette: "claro" },
  { id: "depoimento-card", palette: "invertido", layout: "b" },
];

const carouselDemos: Demo[] = [0, 1, 2, 4].map((slide) => ({
  id: "carrossel-ranking",
  palette: "principal" as const,
  slide,
}));

function DemoArt({ d, width }: { d: Demo; width: number }) {
  const t = getTemplate(d.id)!;
  const st = { ...initialState(t, demoBrand, d.format), paletteId: d.palette };
  const i = d.slide ?? 0;
  const slide = { ...st.slides[i], layoutId: d.layout ?? st.slides[i].layoutId };
  return (
    <Art
      template={t}
      state={st}
      slide={slide}
      slideIndex={i}
      slideCount={st.slides.length}
      kindOrdinal={st.slides.slice(0, i + 1).filter((s) => s.kind === slide.kind).length}
      brand={demoBrand}
      imageUrl={null}
      width={Math.floor(width)}
    />
  );
}

/** Vitrine do topo: ocupa a largura disponível (2 cartões no celular, 3 no desktop). */
function HeroShowcase() {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const count = size.width < 520 ? 2 : 3;
  const gap = 12;
  const each = (size.width - gap * (count - 1)) / count;
  return (
    <div ref={ref} className="w-full">
      {size.width > 0 && (
        <div className="flex items-start justify-center" style={{ gap }}>
          {heroDemos.slice(0, count).map((d, i) => (
            <div key={d.id} className={`shadow-2xl ${i === 1 ? "mt-8 sm:mt-10" : ""}`}>
              <DemoArt d={d} width={each} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const steps = [
  { n: "1", t: "Cadastre sua marca", d: "Nome, logotipo e cores. Uma vez só." },
  { n: "2", t: "Escolha o que publicar", d: "Promoção, produto, evento, depoimento, carrossel…" },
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
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16 lg:py-24 grid gap-10 lg:gap-12 lg:grid-cols-2 items-center">
          <div>
            <p className="font-semibold text-[#F7C04A] mb-3 sm:mb-4">Torodan Studio</p>
            <h1 className="text-[2rem] leading-tight sm:text-5xl lg:text-6xl font-semibold">
              Artes profissionais para suas redes,{" "}
              <span className="font-serif italic font-light">sem aprender design.</span>
            </h1>
            <p className="mt-5 sm:mt-6 text-lg sm:text-xl leading-7 sm:leading-8 text-clr2/90">
              Você diz o que quer comunicar. A gente monta a arte com a identidade visual do seu
              negócio. Em menos de dois minutos.
            </p>
            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Link
                href="/creative/painel"
                className="bg-clr3 hover:bg-clr2 hover:text-clr1 text-clr2 font-semibold px-7 py-3.5 rounded text-lg sm:text-xl text-center"
              >
                Começar agora
              </Link>
              <Link
                href="/creative/modelos"
                className="border border-clr2/60 hover:bg-clr2 hover:text-clr1 font-semibold px-7 py-3.5 rounded text-lg sm:text-xl text-center"
              >
                Ver modelos
              </Link>
            </div>
          </div>
          <HeroShowcase />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold">
          Não é um editor de design.{" "}
          <span className="font-serif italic font-light">É um formulário que vira arte.</span>
        </h2>
        <div className="mt-8 sm:mt-10 grid gap-4 sm:gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-xl bg-white p-5 sm:p-6 shadow-sm">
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
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
          <h2 className="text-2xl sm:text-3xl font-semibold">Carrosséis que fazem sentido juntos</h2>
          <p className="mt-2 text-base sm:text-lg text-clr1/80 max-w-2xl">
            Capa, itens e fechamento no mesmo estilo, com paginação e seta de “deslize”. Você
            edita um slide de cada vez e baixa tudo de uma vez.
          </p>
          {/* Rola na horizontal no celular */}
          <div className="mt-6 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-4 overflow-x-auto pb-3">
            {carouselDemos.map((d, i) => (
              <div key={i} className="shrink-0 shadow-lg">
                <DemoArt d={d} width={200} />
              </div>
            ))}
          </div>

          <h2 className="mt-12 sm:mt-14 text-2xl sm:text-3xl font-semibold">
            O mesmo modelo, em qualquer formato
          </h2>
          <p className="mt-2 text-base sm:text-lg text-clr1/80 max-w-2xl">
            Feed, quadrado ou Stories: troque o formato no editor e a arte se reorganiza sozinha.
          </p>
          <div className="mt-6 -mx-4 px-4 sm:mx-0 sm:px-0 flex items-end gap-4 overflow-x-auto pb-3">
            {(["feed", "square", "story"] as Format[]).map((f) => (
              <figure key={f} className="shrink-0">
                <div className="shadow-lg">
                  <DemoArt
                    d={{ id: "promo-destaque", palette: "claro", format: f }}
                    width={f === "story" ? 160 : 200}
                  />
                </div>
                <figcaption className="mt-2 text-sm font-semibold text-center">
                  {FORMATS[f].label}
                </figcaption>
              </figure>
            ))}
          </div>

          <h2 className="mt-12 sm:mt-14 text-2xl sm:text-3xl font-semibold">
            Feito para pequenos negócios
          </h2>
          <ul className="mt-5 flex flex-wrap gap-2.5 sm:gap-3">
            {segments.map((s) => (
              <li key={s} className="rounded-full bg-clr2 px-4 sm:px-5 py-2 font-semibold text-sm sm:text-base">
                {s}
              </li>
            ))}
          </ul>
          <Link
            href="/creative/painel"
            className="mt-8 sm:mt-10 inline-block bg-clr3 text-clr2 font-semibold px-7 py-3.5 rounded text-lg sm:text-xl hover:opacity-90"
          >
            Criar minha primeira arte
          </Link>
        </div>
      </section>
    </CreativeShell>
  );
}
