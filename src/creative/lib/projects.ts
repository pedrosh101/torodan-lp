import { getTemplate } from "../templates";
import { uid } from "./assets";
import type { ArtState, Brand, Project, Template } from "../types";

export function initialState(template: Template, brand: Brand): ArtState {
  return {
    layoutId: template.layouts[0].id,
    paletteId: "principal",
    align: "auto",
    showLogo: true,
    fields: {
      ...template.defaults,
      // O rodapé padrão da marca preenche a arte automaticamente.
      footer: brand.footer.trim() || template.defaults.footer || "",
    },
    imageAssetId: null,
  };
}

export function newProject(template: Template, brand: Brand): Project {
  const now = new Date().toISOString();
  return {
    version: 1,
    id: uid(),
    name: template.name,
    templateId: template.id,
    createdAt: now,
    updatedAt: now,
    ...initialState(template, brand),
  };
}

export function templateOf(project: Project) {
  return getTemplate(project.templateId);
}
