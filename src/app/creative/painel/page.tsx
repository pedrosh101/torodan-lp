import type { Metadata } from "next";
import Painel from "@/creative/screens/painel";

export const metadata: Metadata = { title: "Painel" };

export default function Page() {
  return <Painel />;
}
