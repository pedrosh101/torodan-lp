"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";

export type Snap = "peek" | "half" | "full";

const HANDLE_H = 28;

/**
 * Gaveta inferior arrastável para celulares. Fica "no fluxo" da página (não
 * cobre o conteúdo): ao subir, a prévia acima encolhe e continua visível,
 * então dá para ver cada alteração em tempo real.
 */
export default function BottomSheet({
  snap,
  onSnap,
  header,
  children,
}: {
  snap: Snap;
  onSnap: (s: Snap) => void;
  /** Linha sempre visível (abas). */
  header: ReactNode;
  children: ReactNode;
}) {
  const headerRef = useRef<HTMLDivElement>(null);
  const [vh, setVh] = useState(800);
  const [drag, setDrag] = useState<number | null>(null); // altura durante o arraste
  const start = useRef<{ y: number; h: number; moved: boolean } | null>(null);

  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const [headerH, setHeaderH] = useState(56);
  useEffect(() => {
    if (headerRef.current) setHeaderH(headerRef.current.offsetHeight);
  }, [header]);

  const peek = HANDLE_H + headerH;
  const heights: Record<Snap, number> = {
    peek,
    half: Math.round(vh * 0.44),
    full: Math.round(vh * 0.66),
  };
  const height = drag ?? heights[snap];

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, h: heights[snap], moved: false };
    setDrag(heights[snap]);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dy = s.y - e.clientY;
    if (Math.abs(dy) > 6) s.moved = true;
    setDrag(Math.max(peek, Math.min(heights.full, s.h + dy)));
  };
  const onPointerUp = useCallback(() => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!s.moved) {
      setDrag(null);
      onSnap(snap === "peek" ? "half" : "peek"); // toque: abre/fecha
      return;
    }
    const h = drag ?? s.h;
    const next = (Object.keys(heights) as Snap[]).reduce((best, k) =>
      Math.abs(heights[k] - h) < Math.abs(heights[best] - h) ? k : best
    );
    setDrag(null);
    onSnap(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag, snap, vh, peek]);

  return (
    <section
      aria-label="Editar arte"
      style={{ height }}
      className={`shrink-0 flex flex-col bg-clr2 border-t border-clr1/15 rounded-t-2xl shadow-[0_-8px_24px_rgba(0,0,0,0.12)] ${
        drag === null ? "transition-[height] duration-200 ease-out" : ""
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={snap === "peek" ? "Abrir painel de edição" : "Fechar painel de edição"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onSnap(snap === "peek" ? "half" : "peek");
        }}
        style={{ height: HANDLE_H, touchAction: "none" }}
        className="shrink-0 flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        <span className="h-1.5 w-12 rounded-full bg-clr1/25" />
      </div>
      <div ref={headerRef} className="shrink-0">
        {header}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </section>
  );
}
