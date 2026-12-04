import { useEffect, useState } from "react";
import { DEFAULT_BRAND, brandRepo } from "../lib/storage";
import type { Brand } from "../types";

/** Lê a marca salva (somente no cliente, para evitar divergência de hidratação). */
export function useBrand() {
  const [brand, setBrand] = useState<Brand>(DEFAULT_BRAND);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setBrand(brandRepo.get());
    setLoaded(true);
  }, []);
  return { brand, loaded };
}
