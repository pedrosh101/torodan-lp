import { getKind, getTemplate } from "../templates";
import { uid } from "./assets";
import type { ArtState, Brand, Project, Slide, Template } from "../types";

export function newSlide(template: Template, kindId: string, brand: Brand): Slide {
  const kind = getKind(template, kindId);
  const fields = { ...kind.defaults };
  // O rodapé padrão da marca preenche a arte automaticamente.
  if (kind.fields.some((f) => f.key === "footer")) {
    fields.footer = brand.footer.trim() || kind.defaults.footer || "";
  }
  return { kind: kind.id, layoutId: kind.layouts[0].id, fields, imageAssetId: null };
}

export function initialState(template: Template, brand: Brand, format?: ArtState["format"]): ArtState {
  const sequence = template.carousel?.sequence ?? [template.kinds[0].id];
  return {
    format: format && template.formats.includes(format) ? format : template.defaultFormat,
    paletteId: "principal",
    align: "auto",
    showLogo: true,
    slides: sequence.map((k) => newSlide(template, k, brand)),
  };
}

export function newProject(template: Template, brand: Brand, format?: ArtState["format"]): Project {
  const now = new Date().toISOString();
  return {
    version: 2,
    id: uid(),
    name: template.name,
    templateId: template.id,
    createdAt: now,
    updatedAt: now,
    ...initialState(template, brand, format),
  };
}

/** Posição do slide `index` entre os do mesmo tipo (1, 2, 3…). */
export function kindOrdinal(slides: Slide[], index: number): number {
  const kind = slides[index]?.kind;
  return slides.slice(0, index + 1).filter((s) => s.kind === kind).length;
}

/** Converte projetos salvos na versão 1 (um único layout) para o formato atual. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function migrateProject(raw: any): Project | null {
  if (!raw || typeof raw !== "object" || typeof raw.templateId !== "string") return null;
  const template = getTemplate(raw.templateId);
  if (!template) return raw as Project;
  if (Array.isArray(raw.slides)) return raw as Project;
  const slide: Slide = {
    kind: template.kinds[0].id,
    layoutId: raw.layoutId ?? template.kinds[0].layouts[0].id,
    fields: raw.fields ?? {},
    imageAssetId: raw.imageAssetId ?? null,
  };
  const { layoutId, fields, imageAssetId, ...rest } = raw;
  void layoutId; void fields; void imageAssetId;
  return {
    ...rest,
    version: 2,
    format: template.defaultFormat,
    slides: [slide],
  } as Project;
}
