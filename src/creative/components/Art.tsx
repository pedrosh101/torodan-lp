"use client";

import dynamic from "next/dynamic";
import { useElementSize } from "../hooks/useElementSize";
import { FORMATS } from "../types";
import type { ArtCanvasProps } from "./ArtCanvas";

// Konva só funciona no navegador: carregamos o canvas sem SSR.
const ArtCanvas = dynamic(() => import("./ArtCanvas"), { ssr: false });

/** Renderiza uma arte; reserva o espaço antes do canvas carregar. */
export default function Art(props: ArtCanvasProps) {
  const fmt = FORMATS[props.state.format];
  return (
    <div
      style={{ width: props.width, height: (props.width * fmt.h) / fmt.w }}
      className="bg-black/5 animate-pulse [&:has(canvas)]:animate-none"
    >
      <ArtCanvas {...props} />
    </div>
  );
}

/**
 * Arte que ocupa a largura do contêiner (até `maxWidth`) — evita estouro em
 * telas pequenas, onde larguras fixas não cabem.
 */
export function FitArt({
  maxWidth,
  className = "",
  ...props
}: Omit<ArtCanvasProps, "width"> & { maxWidth: number; className?: string }) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const fmt = FORMATS[props.state.format];
  const width = Math.min(maxWidth, size.width);
  return (
    <div ref={ref} className={`w-full flex justify-center ${className}`}>
      {width > 0 ? (
        <Art {...props} width={Math.floor(width)} />
      ) : (
        <div style={{ aspectRatio: `${fmt.w}/${fmt.h}`, width: "100%", maxWidth }} />
      )}
    </div>
  );
}
