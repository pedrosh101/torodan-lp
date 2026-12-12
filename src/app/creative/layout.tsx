import type { Metadata } from "next";

// Em desenvolvimento: fora dos buscadores até o lançamento.
export const metadata: Metadata = {
  title: { default: "Torodan Studio", template: "%s · Torodan Studio" },
  description: "Artes profissionais para redes sociais, sem aprender design.",
  robots: { index: false, follow: false },
};

export default function CreativeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
