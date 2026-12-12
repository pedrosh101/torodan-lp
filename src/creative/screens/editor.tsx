"use client";

import type Konva from "konva";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Art from "@/creative/components/Art";
import BottomSheet, { Snap } from "@/creative/components/BottomSheet";
import EditorPanel, { getTabs, PanelTabBar, PICKER_FLAG, SlideOps, TabId } from "@/creative/components/EditorPanel";
import ExportMenu, { ExportRequest } from "@/creative/components/ExportMenu";
import type { ExportJob } from "@/creative/components/Exporter";
import { useAsset, useAssetUrl } from "@/creative/hooks/useAssetUrl";
import { useBrand } from "@/creative/hooks/useBrand";
import { useElementSize } from "@/creative/hooks/useElementSize";
import { useHistory } from "@/creative/hooks/useHistory";
import { useMediaQuery } from "@/creative/hooks/useMediaQuery";
import {
  canShareFiles,
  downloadFiles,
  ExportFile,
  shareFiles,
  slug,
  thumbnailOf,
} from "@/creative/lib/export";
import { kindOrdinal, newProject, newSlide } from "@/creative/lib/projects";
import { projectRepo } from "@/creative/lib/storage";
import { getKind, getTemplate } from "@/creative/templates";
import { ArtState, Brand, Format, FORMATS, Project, Slide, Template } from "@/creative/types";

// O exportador usa Konva: só no navegador.
const Exporter = dynamic(() => import("@/creative/components/Exporter"), { ssr: false });

type Status = "idle" | "saving" | "saved" | "error";

const iconBtn =
  "h-10 min-w-10 px-2.5 rounded-md border border-clr1/20 bg-white text-lg leading-none font-semibold hover:border-clr1/50 disabled:opacity-35";

function pick(p: Project): ArtState {
  return {
    format: p.format,
    paletteId: p.paletteId,
    align: p.align,
    showLogo: p.showLogo,
    slides: p.slides,
  };
}

function SlideThumb({
  template,
  state,
  index,
  brand,
  active,
  onClick,
}: {
  template: Template;
  state: ArtState;
  index: number;
  brand: Brand;
  active: boolean;
  onClick: () => void;
}) {
  const slide = state.slides[index];
  const { url } = useAsset(slide.imageAssetId);
  return (
    <button
      onClick={onClick}
      aria-label={`Slide ${index + 1}`}
      aria-current={active}
      className={`relative shrink-0 rounded-md overflow-hidden ${
        active ? "ring-2 ring-clr3 ring-offset-2 ring-offset-clr2" : "opacity-80 hover:opacity-100"
      }`}
    >
      <Art
        template={template}
        state={state}
        slide={slide}
        slideIndex={index}
        slideCount={state.slides.length}
        kindOrdinal={kindOrdinal(state.slides, index)}
        brand={brand}
        imageUrl={url}
        width={46}
      />
      <span className="absolute left-0 top-0 bg-clr1/80 text-clr2 text-[10px] font-semibold px-1 rounded-br">
        {index + 1}
      </span>
    </button>
  );
}

function EditorScreen({
  initial,
  isNew,
  template,
  brand,
}: {
  initial: Project;
  isNew: boolean;
  template: Template;
  brand: Brand;
}) {
  const { state, set, undo, redo, canUndo, canRedo } = useHistory<ArtState>(pick(initial));
  const initialState = useRef(state).current;
  const [name, setName] = useState(initial.name);
  const [status, setStatus] = useState<Status>("idle");
  const [idx, setIdx] = useState(0);
  const [tab, setTab] = useState<TabId>("content");
  const [snap, setSnap] = useState<Snap>("half");
  const [job, setJob] = useState<(ExportJob & { mode: "download" | "share" }) | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const thumbRef = useRef<string | undefined>(initial.thumbnail);
  const createdUrl = useRef(!isNew);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const count = state.slides.length;
  const cur = Math.min(idx, count - 1);
  const slide = state.slides[cur];
  const kind = getKind(template, slide.kind);
  const imageUrl = useAssetUrl(slide.imageAssetId);
  const fmt = FORMATS[state.format];
  const carousel = !!template.carousel;
  const tabs = getTabs(template, slide);
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "content";

  useEffect(() => setCanShare(canShareFiles()), []);

  // Voltou da galeria? Se o navegador recarregou a página enquanto ela estava aberta,
  // a pista gravada ao abrir o seletor continua aqui. Se a página sobreviveu, ela mesma
  // apaga a pista pouco depois de voltar.
  useEffect(() => {
    try {
      const t = Number(window.sessionStorage.getItem(PICKER_FLAG));
      if (t && Date.now() - t < 10 * 60_000) {
        window.sessionStorage.removeItem(PICKER_FLAG);
        setTab("photo");
        setBanner(
          "O navegador recarregou a página enquanto a galeria estava aberta (comum em celulares com pouca memória). Seu projeto foi salvo — escolha a foto novamente."
        );
      }
    } catch {
      /* sem problema */
    }
    const clearSoon = () => {
      if (document.visibilityState !== "visible") return;
      setTimeout(() => {
        try {
          window.sessionStorage.removeItem(PICKER_FLAG);
        } catch {
          /* sem problema */
        }
      }, 4000);
    };
    document.addEventListener("visibilitychange", clearSoon);
    return () => document.removeEventListener("visibilitychange", clearSoon);
  }, []);

  // ---- tamanho da prévia: cabe na área disponível ----
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const margin = isDesktop ? 32 : 20;
  const availW = Math.max(0, size.width - margin);
  const availH = Math.max(0, size.height - margin);
  const width = Math.floor(
    Math.max(120, Math.min(availW, availH * (fmt.w / fmt.h)) || 120)
  );

  // ---- salvamento automático ----
  const latest = useRef({ state, name, cur });
  latest.current = { state, name, cur };
  const pending = useRef(false);

  const persist = useCallback(() => {
    const { state: s, name: n, cur: c } = latest.current;
    // A miniatura é a capa (slide 1) — só a atualizamos quando ela está na tela.
    if (stageRef.current && (c === 0 || !thumbRef.current)) {
      thumbRef.current = thumbnailOf(stageRef.current);
    }
    const project: Project = {
      ...initial,
      ...s,
      name: n.trim() || template.name,
      updatedAt: new Date().toISOString(),
      thumbnail: thumbRef.current,
    };
    const ok = projectRepo.save(project);
    pending.current = false;
    setStatus(ok ? "saved" : "error");
    if (ok && !createdUrl.current) {
      createdUrl.current = true;
      // Atualiza a URL sem navegar (o Next sincroniza com useSearchParams).
      window.history.replaceState(null, "", `/creative/editor?project=${project.id}`);
    }
  }, [initial, template.name]);

  const persistRef = useRef(persist);
  persistRef.current = persist;

  useEffect(() => {
    if (state === initialState && name === initial.name) return;
    pending.current = true;
    setStatus("saving");
    const t = setTimeout(() => persistRef.current(), 700);
    return () => clearTimeout(t);
  }, [state, name, initialState, initial.name]);

  // Não perder alterações se o usuário sair rapidamente.
  useEffect(() => {
    const flush = () => pending.current && persistRef.current();
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  // ---- atalhos de desfazer/refazer (fora de campos de texto) ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ---- slides (carrossel) ----
  const max = template.carousel?.max ?? 1;
  const ops: SlideOps = {
    add: (kindId) => {
      if (count >= max) return;
      const s = newSlide(template, kindId, brand);
      set((st) => {
        const arr = [...st.slides];
        arr.splice(cur + 1, 0, s);
        return { ...st, slides: arr };
      });
      setIdx(cur + 1);
    },
    duplicate: () => {
      if (count >= max) return;
      set((st) => {
        const arr = [...st.slides];
        const src = st.slides[cur];
        arr.splice(cur + 1, 0, { ...src, fields: { ...src.fields } });
        return { ...st, slides: arr };
      });
      setIdx(cur + 1);
    },
    remove: () => {
      if (count <= (template.carousel?.min ?? 1)) return;
      set((st) => ({ ...st, slides: st.slides.filter((_, i) => i !== cur) }));
      setIdx(Math.max(0, cur - 1));
    },
    move: (dir) => {
      const j = cur + dir;
      if (j < 0 || j >= count) return;
      set((st) => {
        const arr = [...st.slides];
        [arr[cur], arr[j]] = [arr[j], arr[cur]];
        return { ...st, slides: arr };
      });
      setIdx(j);
    },
  };

  // ---- exportação ----
  function missingPhoto(s: Slide) {
    const k = getKind(template, s.kind);
    return k.usesImage && !k.imageOptional && !s.imageAssetId;
  }

  function requestExport(r: ExportRequest) {
    const indices = r.scope === "all" ? state.slides.map((_, i) => i) : [cur];
    const missing = indices.filter((i) => missingPhoto(state.slides[i])).length;
    if (
      missing > 0 &&
      !window.confirm(
        missing === 1
          ? "Um dos slides ainda não tem foto. Baixar mesmo assim?"
          : `${missing} slides ainda não têm foto. Baixar mesmo assim?`
      )
    ) {
      return;
    }
    setJob({ format: r.format, indices, name: name || template.name, mode: r.mode });
    if (pending.current) persist();
  }

  const onExported = useCallback(
    async (files: ExportFile[]) => {
      const current = job;
      setJob(null);
      if (!current || files.length === 0) {
        window.alert("Não foi possível gerar a imagem. Tente novamente.");
        return;
      }
      try {
        if (current.mode === "share") await shareFiles(files, current.name);
        else await downloadFiles(files, slug(current.name), true);
      } catch {
        // Compartilhar pode falhar (ex.: permissão expirou): cai para o download.
        await downloadFiles(files, slug(current.name), true);
      }
    },
    [job]
  );

  const stripAddKind = template.carousel?.addable[0];
  const tabBar = <PanelTabBar tabs={tabs} tab={activeTab} onTab={(t) => { setTab(t); if (snap === "peek") setSnap("half"); }} />;
  const panel = (
    <EditorPanel
      template={template}
      state={state}
      index={cur}
      brand={brand}
      hasImage={!!slide.imageAssetId}
      onChange={(u, key) => set(u, key)}
      ops={ops}
      tab={isDesktop ? undefined : activeTab}
      onBeforePick={() => persistRef.current()}
    />
  );

  // data-lenis-prevent: o site usa Lenis (scroll suave global), que captura a roda do
  // mouse e impediria a rolagem do painel lateral.
  return (
    <div data-lenis-prevent className="h-dvh flex flex-col bg-clr2 text-clr1 overflow-hidden">
      <header className="shrink-0 border-b border-clr1/10 bg-clr2 px-2 sm:px-5 py-2 flex items-center gap-2">
        <Link
          href="/creative/painel"
          aria-label="Voltar ao painel"
          className="h-10 px-2.5 inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
        >
          <span aria-hidden>←</span>
          <span className="hidden sm:inline text-sm">Painel</span>
        </Link>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          aria-label="Nome do projeto"
          className="min-w-0 flex-1 bg-transparent font-semibold text-base sm:text-lg px-2 py-1 rounded border border-transparent hover:border-clr1/20 focus:border-clr1/40 focus:outline-none"
        />
        <span className="hidden sm:block text-xs text-clr1/60 w-24 text-right" aria-live="polite">
          {status === "saving" && "Salvando…"}
          {status === "saved" && "Salvo"}
          {status === "error" && <span className="text-red-700">Falha ao salvar</span>}
        </span>
        <button className={iconBtn} onClick={undo} disabled={!canUndo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer">
          ↶
        </button>
        <button className={iconBtn} onClick={redo} disabled={!canRedo} title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer">
          ↷
        </button>
        <ExportMenu carousel={carousel} busy={!!job} canShare={canShare} onExport={requestExport} />
      </header>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          {banner && (
            <div role="alert" className="shrink-0 flex items-start gap-3 bg-[#F7C04A]/30 border-b border-[#F7C04A] px-4 py-2.5 text-sm">
              <span className="flex-1">{banner}</span>
              <button onClick={() => setBanner(null)} aria-label="Fechar aviso" className="font-semibold px-1">
                ✕
              </button>
            </div>
          )}
          <div
            ref={wrapRef}
            className="flex-1 min-h-0 bg-clr1/5 flex items-center justify-center overflow-hidden"
          >
            {size.width > 0 && (
              <div className="shadow-xl">
                <Art
                  template={template}
                  state={state}
                  slide={slide}
                  slideIndex={cur}
                  slideCount={count}
                  kindOrdinal={kindOrdinal(state.slides, cur)}
                  brand={brand}
                  imageUrl={imageUrl}
                  width={width}
                  stageRef={stageRef}
                  showHints
                  onImageError={() =>
                    setBanner("A foto foi processada, mas o navegador não conseguiu exibi-la. Tente outra foto.")
                  }
                />
              </div>
            )}
          </div>

          {carousel && (
            <div
              className="shrink-0 flex items-center gap-2.5 overflow-x-auto px-3 py-2.5 bg-clr2 border-t border-clr1/10"
              aria-label="Slides do carrossel"
            >
              {state.slides.map((_, i) => (
                <SlideThumb
                  key={i}
                  template={template}
                  state={state}
                  index={i}
                  brand={brand}
                  active={i === cur}
                  onClick={() => setIdx(i)}
                />
              ))}
              {stripAddKind && count < max && (
                <button
                  onClick={() => ops.add(stripAddKind)}
                  aria-label="Adicionar slide"
                  className="shrink-0 h-14 w-11 rounded-md border-2 border-dashed border-clr1/30 text-clr1/60 text-xl hover:border-clr1/60"
                >
                  +
                </button>
              )}
              <span className="shrink-0 text-xs text-clr1/60 pl-1">
                {kind.name}
              </span>
            </div>
          )}
        </div>

        {isDesktop ? (
          <aside className="w-[400px] shrink-0 overflow-y-auto border-l border-clr1/10 bg-clr2 px-5">
            {panel}
          </aside>
        ) : (
          <BottomSheet snap={snap} onSnap={setSnap} header={tabBar}>
            {panel}
          </BottomSheet>
        )}
      </div>

      {job && (
        <Exporter job={job} template={template} state={state} brand={brand} onDone={onExported} />
      )}
    </div>
  );
}

export default function EditorScreenPage() {
  const params = useSearchParams();
  const { brand, loaded } = useBrand();
  const [ctx, setCtx] = useState<
    { project: Project; template: Template; isNew: boolean } | "notfound" | null
  >(null);

  useEffect(() => {
    if (!loaded || ctx) return;
    const projectId = params.get("project");
    const templateId = params.get("template");
    if (projectId) {
      const project = projectRepo.get(projectId);
      const template = project ? getTemplate(project.templateId) : undefined;
      setCtx(project && template ? { project, template, isNew: false } : "notfound");
      return;
    }
    const template = getTemplate(templateId);
    const f = params.get("format") as Format | null;
    setCtx(
      template
        ? { project: newProject(template, brand, f ?? undefined), template, isNew: true }
        : "notfound"
    );
  }, [params, loaded, brand, ctx]);

  if (ctx === "notfound") {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-clr2 text-clr1">
        <p className="text-xl">Não encontramos essa arte.</p>
        <Link href="/creative/modelos" className="bg-clr3 text-clr2 font-semibold px-5 py-2.5 rounded-md">
          Escolher um modelo
        </Link>
      </div>
    );
  }
  if (!ctx) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-clr2 text-clr1">Carregando…</div>
    );
  }
  return (
    <EditorScreen
      key={ctx.project.id}
      initial={ctx.project}
      isNew={ctx.isNew}
      template={ctx.template}
      brand={brand}
    />
  );
}
