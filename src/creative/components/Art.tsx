"use client";

import dynamic from "next/dynamic";
import { FORMATS } from "../types";
import type { ArtCanvasProps } from "./ArtCanvas";

// Konva só funciona no navegador: carregamos o canvas sem SSR.
const ArtCanvas = dynamic(() => import("./ArtCanvas"), { ssr: false });

/** Renderiza uma arte; reserva o espaço antes do canvas carregar. */
export default function Art(props: ArtCanvasProps) {
  const fmt = FORMATS[props.template.format];
  return (
    <div
      style={{ width: props.width, height: (props.width * fmt.h) / fmt.w }}
      className="bg-black/5"
    >
      <ArtCanvas {...props} />
    </div>
  );
}
