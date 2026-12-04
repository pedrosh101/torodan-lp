import type { Metadata } from "next";
import Marca from "@/creative/screens/marca";

export const metadata: Metadata = { title: "Minha marca" };

export default function Page() {
  return <Marca />;
}
