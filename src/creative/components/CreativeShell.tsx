"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import logo from "../../../public/logo.png";
import "../lib/fonts"; // carrega as fontes das artes (também usadas nas prévias)

const NAV = [
  { href: "/creative/painel", label: "Painel" },
  { href: "/creative/modelos", label: "Modelos" },
  { href: "/creative/marca", label: "Minha marca" },
];

export default function CreativeShell({
  children,
  bg = "bg-clr2",
}: {
  children: ReactNode;
  bg?: string;
}) {
  const pathname = usePathname();
  return (
    <div className={`min-h-screen flex flex-col text-clr1 ${bg}`}>
      <header className="bg-clr2 border-b border-clr1/10">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/creative" className="flex items-center gap-3 shrink-0">
            <Image src={logo} alt="Torodan" width={120} priority className="w-[92px] sm:w-[120px] h-auto" />
            <span className="font-semibold text-clr3 text-base sm:text-lg">Studio</span>
          </Link>
          <nav className="flex items-center gap-0.5 sm:gap-1 text-[13px] sm:text-base font-semibold">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`px-2 sm:px-3 py-2 rounded-md whitespace-nowrap ${
                  pathname === n.href
                    ? "bg-clr3 text-clr2"
                    : "hover:bg-clr3/15 text-clr1"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-clr1/10 py-6 text-center text-sm text-clr1/70">
        Torodan Studio · versão de testes ·{" "}
        <Link href="/" className="underline">
          voltar ao site da Torodan
        </Link>
      </footer>
    </div>
  );
}
