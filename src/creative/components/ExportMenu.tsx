"use client";

import { useEffect, useRef, useState } from "react";
import type { ExportFormat } from "../lib/export";

export type ExportRequest = {
  format: ExportFormat;
  scope: "current" | "all";
  mode: "download" | "share";
};

export default function ExportMenu({
  carousel,
  busy,
  canShare,
  onExport,
}: {
  carousel: boolean;
  busy: boolean;
  canShare: boolean;
  onExport: (r: ExportRequest) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const items: { label: string; hint?: string; req: ExportRequest }[] = carousel
    ? [
        { label: "Todos os slides", hint: "ZIP com PNGs", req: { format: "png", scope: "all", mode: "download" } },
        { label: "Todos os slides", hint: "ZIP com JPGs", req: { format: "jpg", scope: "all", mode: "download" } },
        { label: "Só este slide", hint: "PNG", req: { format: "png", scope: "current", mode: "download" } },
        ...(canShare
          ? [{ label: "Salvar no celular", hint: "todos os slides", req: { format: "png", scope: "all", mode: "share" } as ExportRequest }]
          : []),
      ]
    : [
        { label: "Baixar PNG", hint: "melhor qualidade", req: { format: "png", scope: "current", mode: "download" } },
        { label: "Baixar JPG", hint: "arquivo menor", req: { format: "jpg", scope: "current", mode: "download" } },
        ...(canShare
          ? [{ label: "Salvar no celular", hint: "galeria / compartilhar", req: { format: "png", scope: "current", mode: "share" } as ExportRequest }]
          : []),
      ];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        className="bg-clr3 text-clr2 font-semibold px-4 h-10 rounded-md hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
      >
        {busy ? "Gerando…" : "Baixar ▾"}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-64 rounded-lg border border-clr1/15 bg-white p-1 shadow-xl"
        >
          {items.map((it, i) => (
            <button
              key={i}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onExport(it.req);
              }}
              className="w-full text-left rounded-md px-3 py-2.5 hover:bg-clr2 flex flex-col"
            >
              <span className="font-semibold text-clr1">{it.label}</span>
              {it.hint && <span className="text-xs text-clr1/60">{it.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
