// Persistência local (localStorage). Todo acesso ao armazenamento passa por
// aqui, para trocar por API + Prisma/PostgreSQL na Fase 2 sem tocar nas telas.

import type { Brand, Project } from "../types";
import { migrateProject } from "./projects";

const BRAND_KEY = "torodan-creative:brand:v1";
const PROJECTS_KEY = "torodan-creative:projects:v1";

// Paleta do site da Torodan como padrão inicial.
export const DEFAULT_BRAND: Brand = {
  name: "",
  segment: "",
  logo: null,
  primary: "#3F497F",
  secondary: "#F8F5E4",
  accent: "#F7C04A",
  fontStyle: "moderna",
  footer: "",
};

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // armazenamento cheio ou bloqueado
  }
}

function readAll(): Project[] {
  return (read<unknown[]>(PROJECTS_KEY) ?? [])
    .map(migrateProject)
    .filter((p): p is Project => !!p);
}

export const brandRepo = {
  get(): Brand {
    return { ...DEFAULT_BRAND, ...(read<Partial<Brand>>(BRAND_KEY) ?? {}) };
  },
  save(brand: Brand): boolean {
    return write(BRAND_KEY, brand);
  },
  isConfigured(brand: Brand): boolean {
    return brand.name.trim().length > 0;
  },
};

export const projectRepo = {
  list(): Project[] {
    return [...readAll()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  get(id: string): Project | null {
    return readAll().find((p) => p.id === id) ?? null;
  },
  save(project: Project): boolean {
    const all = readAll();
    const i = all.findIndex((p) => p.id === project.id);
    if (i >= 0) all[i] = project;
    else all.push(project);
    return write(PROJECTS_KEY, all);
  },
  remove(id: string): Project | null {
    const all = readAll();
    const removed = all.find((p) => p.id === id) ?? null;
    write(PROJECTS_KEY, all.filter((p) => p.id !== id));
    return removed;
  },
};
