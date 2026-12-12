import { useEffect, useState } from "react";
import { getAsset } from "../lib/assets";

/**
 * Converte um asset salvo (IndexedDB/memória) em URL utilizável pelo canvas.
 * `ready` é true quando não há asset ou quando a leitura terminou (com ou sem sucesso).
 */
export function useAsset(assetId: string | null): { url: string | null; ready: boolean } {
  const [state, setState] = useState<{ id: string | null; url: string | null }>({
    id: null,
    url: null,
  });
  useEffect(() => {
    if (!assetId) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    getAsset(assetId)
      .then((blob) => {
        if (cancelled) return;
        if (blob) objectUrl = URL.createObjectURL(blob);
        setState({ id: assetId, url: objectUrl });
      })
      .catch(() => !cancelled && setState({ id: assetId, url: null }));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assetId]);
  if (!assetId) return { url: null, ready: true };
  return state.id === assetId ? { url: state.url, ready: true } : { url: null, ready: false };
}

export function useAssetUrl(assetId: string | null): string | null {
  return useAsset(assetId).url;
}
