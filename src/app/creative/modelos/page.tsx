import type { Metadata } from "next";
import Modelos from "@/creative/screens/modelos";

export const metadata: Metadata = { title: "Modelos" };

export default function Page() {
  return <Modelos />;
}
