import type Konva from "konva";
import { makeZip } from "./zip";

// Nome dos nós de dica visual (ocultados na exportação).
export const HINT_NAME = "ui-hint";

export type ExportFormat = "png" | "jpg";
export type ExportFile = { name: string; blob: Blob };

export function slug(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "arte"
  );
}

/** Miniatura JPEG (data URL) do canvas visível — usada na lista de projetos. */
export function thumbnailOf(stage: Konva.Stage, outputWidth = 360): string {
  const hints = stage.find(`.${HINT_NAME}`);
  hints.forEach((n) => n.visible(false));
  stage.batchDraw();
  const url = stage.toDataURL({
    pixelRatio: outputWidth / stage.width(),
    mimeType: "image/jpeg",
    quality: 0.8,
  });
  hints.forEach((n) => n.visible(true));
  stage.batchDraw();
  return url;
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Navegador consegue abrir a folha de compartilhar com arquivos (celulares)? */
export function canShareFiles(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

/** Baixa os arquivos (ZIP quando houver mais de um e `zip` for true). */
export async function downloadFiles(files: ExportFile[], zipName: string, zip: boolean) {
  if (files.length > 1 && zip) {
    saveBlob(await makeZip(files), `${zipName}.zip`);
  } else {
    for (const f of files) saveBlob(f.blob, f.name);
  }
}

/** Abre a folha de compartilhar (permite "Salvar imagem" na galeria do celular). */
export async function shareFiles(files: ExportFile[], title: string) {
  const list = files.map((f) => new File([f.blob], f.name, { type: f.blob.type }));
  try {
    await navigator.share({ files: list, title });
  } catch (e) {
    if ((e as DOMException)?.name !== "AbortError") throw e;
  }
}
