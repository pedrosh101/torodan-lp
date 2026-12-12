// Armazenamento de fotos no navegador (IndexedDB).
// A interface (put/get/delete) é a mesma que teremos com o Cloudflare R2,
// então a troca futura não afeta o editor.

const DB_NAME = "torodan-creative";
const STORE = "assets";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      })
  );
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Cópia em memória: a foto aparece mesmo se o IndexedDB estiver indisponível
// (ex.: navegação privada em alguns celulares). Só não sobrevive ao recarregar.
const memory = new Map<string, Blob>();

export async function putAsset(blob: Blob): Promise<{ id: string; persisted: boolean }> {
  const id = uid();
  memory.set(id, blob);
  try {
    await run("readwrite", (s) => s.put(blob, id));
    return { id, persisted: true };
  } catch {
    return { id, persisted: false };
  }
}

export async function getAsset(id: string): Promise<Blob | undefined> {
  const cached = memory.get(id);
  if (cached) return cached;
  try {
    const blob = await run<Blob | undefined>("readonly", (s) => s.get(id));
    if (blob) memory.set(id, blob);
    return blob;
  } catch {
    return undefined;
  }
}

export async function deleteAsset(id: string): Promise<void> {
  memory.delete(id);
  try {
    await run("readwrite", (s) => s.delete(id));
  } catch {
    /* sem problema */
  }
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

function drawScaled(img: HTMLImageElement, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d")!, w, h };
}

/** Reduz a foto (lado maior ≤ 2000px) e converte para JPEG. */
export async function prepareImageFile(file: File): Promise<Blob> {
  const img = await loadImage(file);
  const { canvas, ctx, w, h } = drawScaled(img, 2000);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Falha ao processar a imagem."))),
      "image/jpeg",
      0.88
    )
  );
}

/** Logotipo pequeno (≤ 600px) em PNG, guardado como data URL na marca. */
export async function prepareLogoFile(file: File): Promise<string> {
  const img = await loadImage(file);
  const { canvas, ctx, w, h } = drawScaled(img, 600);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/png");
}
