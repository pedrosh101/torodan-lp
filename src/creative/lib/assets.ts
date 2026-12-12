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

export type PreparedImage = {
  blob: Blob;
  /** Dimensões originais (já com a rotação da câmera aplicada) e finais. */
  from: { w: number; h: number };
  to: { w: number; h: number };
};

/** Largura/altura e orientação EXIF de um JPEG, lidas só do cabeçalho (sem decodificar). */
function jpegInfo(b: Uint8Array): { w: number; h: number; orientation: number } | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  let orientation = 1;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = b[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78) {
      // "Exif": procura a tag de orientação (0x0112) no IFD0
      const t = i + 10;
      const le = b[t] === 0x49;
      const u16 = (o: number) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
      const u32 = (o: number) =>
        le
          ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0
          : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
      const ifd = t + u32(t + 4);
      const n = u16(ifd);
      for (let k = 0; k < n && ifd + 2 + k * 12 + 12 < b.length; k++) {
        const e = ifd + 2 + k * 12;
        if (u16(e) === 0x0112) orientation = u16(e + 8);
      }
    }
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      const h = (b[i + 5] << 8) | b[i + 6];
      const w = (b[i + 7] << 8) | b[i + 8];
      return { w, h, orientation };
    }
    i += 2 + len;
  }
  return null;
}

/**
 * Decodifica a imagem JÁ REDUZIDA (createImageBitmap com resize): fotos de 50/108 MP
 * de celulares Xiaomi/Samsung estouram a memória se decodificadas em tamanho cheio.
 */
async function decode(
  blob: Blob,
  size: { w: number; h: number } | null,
  maxSide: number
): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const opts: ImageBitmapOptions = { imageOrientation: "from-image" };
      if (size && Math.max(size.w, size.h) > maxSide) {
        const k = maxSide / Math.max(size.w, size.h);
        opts.resizeWidth = Math.max(1, Math.round(size.w * k));
        opts.resizeHeight = Math.max(1, Math.round(size.h * k));
        opts.resizeQuality = "medium";
      }
      const bmp = await createImageBitmap(blob, opts);
      return { source: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() };
    } catch {
      /* tenta o método tradicional */
    }
  }
  return decodeWithImg(blob);
}

async function decodeWithImg(blob: Blob): Promise<Decoded> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("formato de imagem não suportado"));
      el.src = url;
    });
    // O URL só é liberado depois de desenhar no canvas (alguns navegadores decodificam sob demanda).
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
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas indisponível");
  if (opaque) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(d.source, 0, 0, w, h);
  return { canvas, ctx, w, h };
}

/** Desenho em branco/transparente (falha silenciosa de GPU/memória em alguns celulares)? */
function looksBlank(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  const seen = new Set<string>();
  for (let iy = 1; iy <= 3; iy++) {
    for (let ix = 1; ix <= 3; ix++) {
      const p = ctx.getImageData(Math.floor((w * ix) / 4), Math.floor((h * iy) / 4), 1, 1).data;
      seen.add(`${p[0] >> 3},${p[1] >> 3},${p[2] >> 3},${p[3] > 0}`);
    }
  }
  return seen.size === 1;
}

/**
 * Reduz a foto (lado maior ≤ 1800px) e converte para JPEG.
 * Lê os bytes do arquivo de uma vez: em alguns celulares o arquivo do seletor
 * deixa de ser legível depois de um tempo ou se o campo for limpo antes.
 */
export async function prepareImageFile(
  file: File,
  onStep?: (text: string) => void
): Promise<PreparedImage> {
  const MAX = 1800;
  onStep?.("Lendo o arquivo…");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length === 0) throw new Error("arquivo vazio");
  const type = file.type || sniffType(bytes);
  const blob = new Blob([bytes], { type });

  // Dimensões "em pé" (com a rotação da câmera) sem decodificar a imagem inteira.
  const info = jpegInfo(bytes);
  const size = info
    ? info.orientation >= 5 && info.orientation <= 8
      ? { w: info.h, h: info.w }
      : { w: info.w, h: info.h }
    : null;

  onStep?.(
    `Processando a foto${size ? ` (${size.w}×${size.h}, ${(bytes.length / 1048576).toFixed(1)} MB)` : ""}…`
  );

  const attempt = async (d: Decoded) => {
    try {
      const r = render(d, MAX, true);
      return { ...r, blank: looksBlank(r.ctx, r.w, r.h), d };
    } catch (e) {
      d.done();
      throw e;
    }
  };

  let result = await decode(blob, size, MAX)
    .then(attempt)
    .catch((e) => {
      if (type === "image/heic" || type === "image/heif") {
        throw new Error("formato HEIC não suportado por este navegador");
      }
      throw e;
    });
  result.d.done();

  if (result.blank) {
    // Segunda tentativa por outro caminho (elemento <img>).
    onStep?.("Tentando outro método de leitura…");
    const second = await decodeWithImg(blob).then(attempt);
    second.d.done();
    if (!second.blank) result = second;
  }

  const { canvas, w, h } = result;
  const out = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.86)
  );
  return {
    blob: out ?? dataUrlToBlob(canvas.toDataURL("image/jpeg", 0.86)),
    from: size ?? { w: result.d.w, h: result.d.h },
    to: { w, h },
  };
}

/** Logotipo pequeno (≤ 600px) em PNG, guardado como data URL na marca. */
export async function prepareLogoFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const d = await decode(new Blob([bytes], { type: file.type || sniffType(bytes) }), null, 600);
  try {
    return render(d, 600, false).canvas.toDataURL("image/png");
  } finally {
    d.done();
  }
}
