"use client";

import type Konva from "konva";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Art from "@/creative/components/Art";
import EditorPanel from "@/creative/components/EditorPanel";
import { useAssetUrl } from "@/creative/hooks/useAssetUrl";
import { useBrand } from "@/creative/hooks/useBrand";
import { useElementSize } from "@/creative/hooks/useElementSize";
import { useHistory } from "@/creative/hooks/useHistory";
import { downloadStage, ExportFormat, renderStage } from "@/creative/lib/export";
import { newProject } from "@/creative/lib/projects";
import { projectRepo } from "@/creative/lib/storage";
import { getTemplate } from "@/creative/templates";
import { ArtState, Brand, FORMATS, Project, Template } from "@/creative/types";

type Status = "idle" | "saving" | "saved" | "error";

const iconBtn =
  "px-3 py-1.5 rounded-md border border-clr1/20 bg-white text-sm font-semibold hover:border-clr1/50 disabled:opacity-40 disabled:hover:border-clr1/20";

function pick(p: Project): ArtState {
  return {
    layoutId: p.layoutId,
    paletteId: p.paletteId,
    align: p.align,
    showLogo: p.showLogo,
    fields: p.fields,
    imageAssetId: p.imageAssetId,
  };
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
  const stageRef = useRef<Konva.Stage | null>(null);
  const imageUrl = useAssetUrl(state.imageAssetId);
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const fmt = FORMATS[template.format];
  const createdUrl = useRef(!isNew);

  // ---- tamanho da prévia: cabe na área disponível ----
  const availW = Math.max(0, size.width - 32);
  const availH = Math.max(0, size.height - 32);
  const width = Math.floor(
    Math.max(160, Math.min(availW, availH * (fmt.w / fmt.h)) || 160)
  );

  // ---- salvamento automático ----
  const latest = useRef({ state, name });
  latest.current = { state, name };
  const pending = useRef(false);

  const persist = useCallback(() => {
    const { state: s, name: n } = latest.current;
    const thumbnail = stageRef.current
      ? renderStage(stageRef.current, fmt.w, "jpg", 360)
      : initial.thumbnail;
    const project: Project = {
      ...initial,
      ...s,
      name: n.trim() || template.name,
      updatedAt: new Date().toISOString(),
      thumbnail,
    };
    const ok = projectRepo.save(project);
    pending.current = false;
    setStatus(ok ? "saved" : "error");
    if (ok && !createdUrl.current) {
      createdUrl.current = true;
      // Atualiza a URL sem navegar (o Next sincroniza com useSearchParams).
      window.history.replaceState(null, "", `/creative/editor?project=${project.id}`);
    }
  }, [fmt.w, initial, template.name]);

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
    return () => {
      window.removeEventListener("beforeunload", flush);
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

  function download(format: ExportFormat) {
    if (!stageRef.current) return;
    if (
      template.usesImage &&
      !state.imageAssetId &&
      !window.confirm("Sua arte ainda não tem uma foto. Baixar mesmo assim?")
    ) {
      return;
    }
    downloadStage(stageRef.current, fmt.w, format, name || template.name);
    if (pending.current) persist();
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-clr2  text-clr1">
      <header className="border-b border-clr1/10 bg-clr2 px-3 sm:px-5 py-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link href="/creative/painel" className="font-semibold text-sm hover:underline shrink-0">
          ← Painel
        </Link>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          aria-label="Nome do projeto"
          className="min-w-0 flex-1 basis-40 bg-transparent font-semibold text-base sm:text-lg px-2 py-1 rounded border border-transparent hover:border-clr1/20 focus:border-clr1/40 focus:outline-none"
        />
        <span className="text-xs text-clr1/60 w-24 text-right" aria-live="polite">
          {status === "saving" && "Salvando…"}
          {status === "saved" && "Salvo"}
          {status === "error" && (
            <span className="text-red-700">Falha ao salvar</span>
          )}
        </span>
        <button className={iconBtn} onClick={undo} disabled={!canUndo} title="Desfazer (Ctrl+Z)">
          ↶ Desfazer
        </button>
        <button className={iconBtn} onClick={redo} disabled={!canRedo} title="Refazer (Ctrl+Shift+Z)">
          ↷ Refazer
        </button>
        <button
          onClick={() => download("png")}
          className="bg-clr3 text-clr2 font-semibold px-4 py-1.5 rounded-md hover:opacity-90"
        >
          Baixar PNG
        </button>
        <button
          onClick={() => download("jpg")}
          className="bg-clr1 text-clr2 font-semibold px-4 py-1.5 rounded-md hover:opacity-90"
        >
          Baixar JPG
        </button>
      </header>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        <div
          ref={wrapRef}
          className="h-[70vh] lg:h-auto lg:flex-1 min-w-0 bg-clr1/5 flex items-center justify-center"
        >
          {size.width > 0 && (
            <div className="shadow-xl">
              <Art
                template={template}
                state={state}
                brand={brand}
                imageUrl={imageUrl}
                width={width}
                stageRef={stageRef}
                showHints
              />
            </div>
          )}
        </div>
        <aside className="lg:w-[400px] lg:shrink-0 lg:overflow-y-auto border-t lg:border-t-0 lg:border-l border-clr1/10 bg-clr2 px-5">
          <EditorPanel
            template={template}
            state={state}
            brand={brand}
            hasImage={!!state.imageAssetId}
            onChange={(u, key) => set(u, key)}
          />
        </aside>
      </div>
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
    setCtx(template ? { project: newProject(template, brand), template, isNew: true } : "notfound");
  }, [params, loaded, brand, ctx]);

  if (ctx === "notfound") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-clr2 text-clr1 ">
        <p className="text-xl">Não encontramos essa arte.</p>
        <Link href="/creative/modelos" className="bg-clr3 text-clr2 font-semibold px-5 py-2 rounded-md">
          Escolher um modelo
        </Link>
      </div>
    );
  }
  if (!ctx) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-clr2 text-clr1 ">
        Carregando…
      </div>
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
