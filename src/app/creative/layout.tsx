import type { Metadata } from "next";

// Em desenvolvimento: fora dos buscadores até o lançamento.
export const metadata: Metadata = {
  title: { default: "Torodan Creative", template: "%s · Torodan Creative" },
  description: "Artes profissionais para redes sociais, sem aprender design.",
  robots: { index: false, follow: false },
};

export default function CreativeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
