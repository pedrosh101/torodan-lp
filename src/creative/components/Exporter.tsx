"use client";

import Konva from "konva";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAsset } from "../hooks/useAssetUrl";
import { kindOrdinal } from "../lib/projects";
import type { ExportFile, ExportFormat } from "../lib/export";
import { slug } from "../lib/export";
import { ArtState, Brand, FORMATS, Template } from "../types";
import ArtCanvas from "./ArtCanvas";

export type ExportJob = {
  format: ExportFormat;
  /** Índices dos slides a gerar. */
  indices: number[];
  name: string;
};

let savedRatio: number | null = null;
function holdPixelRatio() {
  if (savedRatio === null) savedRatio = Konva.pixelRatio;
  Konva.pixelRatio = 1;
}
function releasePixelRatio() {
  if (savedRatio !== null) Konva.pixelRatio = savedRatio;
  savedRatio = null;
}

function ExportSlide({
  template,
  state,
  index,
  brand,
  format,
  onBlob,
}: {
  template: Template;
  state: ArtState;
  index: number;
  brand: Brand;
  format: ExportFormat;
  onBlob: (blob: Blob | null) => void;
}) {
  const slide = state.slides[index];
  const { url, ready } = useAsset(slide.imageAssetId);
  const stageRef = useRef<Konva.Stage | null>(null);
  const done = useRef(false);

  const capture = useCallback(async () => {
    if (done.current || !stageRef.current) return;
    done.current = true;
    try {
      const blob = (await stageRef.current.toBlob({
        pixelRatio: 1,
        mimeType: format === "png" ? "image/png" : "image/jpeg",
        quality: 0.95,
      })) as Blob | null;
      onBlob(blob);
    } catch {
      onBlob(null);
    }
  }, [format, onBlob]);

  // Segurança: se algo não carregar, exporta mesmo assim após 10 s.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(capture, 10_000);
    return () => clearTimeout(t);
  }, [ready, capture]);

  if (!ready) return null;
  return (
    <ArtCanvas
      template={template}
      state={state}
      slide={slide}
      slideIndex={index}
      slideCount={state.slides.length}
      kindOrdinal={kindOrdinal(state.slides, index)}
      brand={brand}
      imageUrl={url}
      width={FORMATS[state.format].w}
      stageRef={stageRef}
      onReady={capture}
    />
  );
}

/**
 * Gera as imagens em resolução real (ex.: 1080×1350), uma por vez, num canvas
 * fora da tela — independe do tamanho da prévia e poupa memória no celular.
 */
export default function Exporter({
  job,
  template,
  state,
  brand,
  onDone,
}: {
  job: ExportJob;
  template: Template;
  state: ArtState;
  brand: Brand;
  onDone: (files: ExportFile[]) => void;
}) {
  const [step, setStep] = useState(0);
  const files = useRef<ExportFile[]>([]);

  // Pixel ratio 1 só durante a exportação (evita canvases gigantes em telas 3×).
  // Precisa valer já na primeira renderização, antes de o Stage ser criado.
  useState(() => holdPixelRatio());
  useEffect(() => {
    holdPixelRatio();
    return releasePixelRatio;
  }, []);

  const onBlob = useCallback(
    (blob: Blob | null) => {
      const index = job.indices[step];
      if (blob) {
        const n = String(index + 1).padStart(2, "0");
        const base = slug(job.name);
        files.current.push({
          name: job.indices.length > 1 || state.slides.length > 1 ? `${base}-${n}.${job.format}` : `${base}.${job.format}`,
          blob,
        });
      }
      if (step + 1 < job.indices.length) setStep(step + 1);
      else onDone(files.current);
    },
    [job, step, state.slides.length, onDone]
  );

  return (
    <div
      aria-hidden
      style={{ position: "fixed", left: -10000, top: 0, width: FORMATS[state.format].w, pointerEvents: "none" }}
    >
      <ExportSlide
        key={step}
        template={template}
        state={state}
        index={job.indices[step]}
        brand={brand}
        format={job.format}
        onBlob={onBlob}
      />
    </div>
  );
}
