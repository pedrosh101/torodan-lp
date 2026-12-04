import type { Metadata } from "next";
import { Suspense } from "react";
import EditorScreen from "@/creative/screens/editor";

export const metadata: Metadata = { title: "Editor" };

export default function Page() {
  // useSearchParams exige Suspense no App Router.
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-clr2 text-clr1">
          Carregando…
        </div>
      }
    >
      <EditorScreen />
    </Suspense>
  );
}
