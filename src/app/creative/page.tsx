import type { Metadata } from "next";
import CreativeLanding from "@/creative/screens/landing";

export const metadata: Metadata = { title: "Artes para redes sociais sem complicação" };

export default function Page() {
  return <CreativeLanding />;
}
