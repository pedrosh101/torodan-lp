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

// Cópia em memória: a foto aparece mesmo se o IndexedDB estiver indisponível ou
// travado (ocorre no Safari/iOS em alguns casos). Só não sobrevive ao recarregar.
const memory = new Map<string, Blob>();

/**
 * Guarda a foto. Devolve o id NA HORA (a foto já pode ser usada na arte) e uma
 * promessa que diz se a gravação permanente funcionou (com limite de 4 s).
 */
export function putAsset(blob: Blob): { id: string; persisted: Promise<boolean> } {
  const id = uid();
  memory.set(id, blob);
  const write = run("readwrite", (s) => s.put(blob, id)).then(() => true);
  const timeout = new Promise<boolean>((r) => setTimeout(() => r(false), 4000));
  return { id, persisted: Promise.race([write, timeout]).catch(() => false) };
}

export async function getAsset(id: string): Promise<Blob | undefined> {
  const cached = memory.get(id);
  if (cached) return cached;
  try {
    const timeout = new Promise<undefined>((r) => setTimeout(() => r(undefined), 4000));
    const blob = await Promise.race([run<Blob | undefined>("readonly", (s) => s.get(id)), timeout]);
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

type Decoded = { source: CanvasImageSource; w: number; h: number; done: () => void };

/** Decodifica a imagem (aplicando a rotação EXIF) por createImageBitmap ou <img>. */
async function decode(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return { source: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() };
    } catch {
      /* tenta o método tradicional */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("formato de imagem não suportado"));
      el.src = url;
    });
    // O URL só é liberado depois de desenhar no canvas (iOS decodifica sob demanda).
    return {
      source: img,
      w: img.naturalWidth,
      h: img.naturalHeight,
      done: () => URL.revokeObjectURL(url),
    };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function sniffType(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "image/png";
  if (bytes[0] === 0x52 && bytes[8] === 0x57) return "image/webp";
  if (bytes[4] === 0x66 && bytes[5] === 0x74) return "image/heic"; // ftyp
  return "application/octet-stream";
}

function dataUrlToBlob(url: string): Blob {
  const [head, b64] = url.split(",");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: /:(.*?);/.exec(head)?.[1] ?? "image/jpeg" });
}

function render(d: Decoded, maxSide: number, opaque: boolean) {
  const scale = Math.min(1, maxSide / Math.max(d.w, d.h));
  const w = Math.max(1, Math.round(d.w * scale));
  const h = Math.max(1, Math.round(d.h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  if (opaque) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(d.source, 0, 0, w, h);
  return canvas;
}

/**
 * Reduz a foto (lado maior ≤ 1800px) e converte para JPEG.
 * Lê os bytes do arquivo de uma vez: em alguns celulares o arquivo do seletor
 * deixa de ser legível depois de um tempo ou se o campo for limpo.
 */
export async function prepareImageFile(file: File): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length === 0) throw new Error("arquivo vazio");
  const blob = new Blob([bytes], { type: file.type || sniffType(bytes) });
  const d = await decode(blob).catch((e) => {
    if (blob.type === "image/heic" || blob.type === "image/heif") {
      throw new Error("formato HEIC não suportado por este navegador");
    }
    throw e;
  });
  try {
    const canvas = render(d, 1800, true);
    const out = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.86)
    );
    return out ?? dataUrlToBlob(canvas.toDataURL("image/jpeg", 0.86));
  } finally {
    d.done();
  }
}

/** Logotipo pequeno (≤ 600px) em PNG, guardado como data URL na marca. */
export async function prepareLogoFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const d = await decode(new Blob([bytes], { type: file.type || sniffType(bytes) }));
  try {
    return render(d, 600, false).toDataURL("image/png");
  } finally {
    d.done();
  }
}
