import type Konva from "konva";
// Nome dos nós de dica visual (ocultados na exportação).
export const HINT_NAME = "ui-hint";

export type ExportFormat = "png" | "jpg";

function slug(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "arte"
  );
}

/** Gera a imagem na resolução real do formato (ex.: 1080×1350). */
export function renderStage(
  stage: Konva.Stage,
  designWidth: number,
  format: ExportFormat,
  maxOutputWidth = designWidth
): string {
  const hints = stage.find(`.${HINT_NAME}`);
  hints.forEach((n) => n.visible(false));
  stage.batchDraw();
  const url = stage.toDataURL({
    pixelRatio: maxOutputWidth / stage.width(),
    mimeType: format === "png" ? "image/png" : "image/jpeg",
    quality: 0.95,
  });
  hints.forEach((n) => n.visible(true));
  stage.batchDraw();
  return url;
}

export function downloadStage(
  stage: Konva.Stage,
  designWidth: number,
  format: ExportFormat,
  name: string
) {
  const url = renderStage(stage, designWidth, format);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug(name)}.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
