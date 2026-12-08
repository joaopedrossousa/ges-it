"use client";

import { MenuIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { NavLinks } from "./nav-links";

/**
 * Menu lateral do desktop. Começa recolhido (só ícones); expande ao passar o
 * mouse (ou ao receber o foco pelo teclado) e recolhe quando o mouse sai dele
 * (após um instante, para não piscar ao passar rente à borda), ao clicar ou
 * tocar fora, ao escolher um item, com Esc ou quando o foco sai dele. Expandido, fica por
 * cima do conteúdo: a tela não se desloca. O desenho recolhido é por CSS, com
 * a variante menu-recolhido (globals.css), ligada pelo atributo data-recolhido:
 * a largura anima e os textos aparecem com fade logo depois (somem na hora ao
 * recolher); os ícones ficam sempre na mesma posição.
 */
export function MenuLateral({ cabecalho }: { cabecalho: ReactNode }) {
  const [recolhido, setRecolhido] = useState(true);
  const ref = useRef<HTMLElement>(null);
  const timerSaida = useRef<ReturnType<typeof setTimeout>>(undefined);

  function cancelarSaida() {
    clearTimeout(timerSaida.current);
  }

  useEffect(() => cancelarSaida, []);

  // Clique (ou toque) fora do menu recolhe.
  useEffect(() => {
    if (recolhido) return;
    function aoApertar(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setRecolhido(true);
    }
    document.addEventListener("pointerdown", aoApertar);
    return () => document.removeEventListener("pointerdown", aoApertar);
  }, [recolhido]);

  return (
    // Reserva só a largura do menu recolhido; o expandido se sobrepõe à tela.
    <div className="sticky top-0 z-40 hidden h-svh w-14 shrink-0 md:block">
      <aside
        ref={ref}
        data-menu-lateral
        data-recolhido={recolhido ? "" : undefined}
        aria-label="Menu lateral"
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          cancelarSaida();
          setRecolhido(false);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          cancelarSaida();
          timerSaida.current = setTimeout(() => setRecolhido(true), 150);
        }}
        onFocus={() => setRecolhido(false)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setRecolhido(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setRecolhido(true);
            (document.activeElement as HTMLElement | null)?.blur();
          }
        }}
        onClick={(e) => {
          // Escolher uma tela recolhe o menu.
          if ((e.target as Element).closest("a[href]")) setRecolhido(true);
        }}
        className="absolute inset-y-0 left-0 flex w-60 flex-col overflow-x-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl transition-[width,box-shadow] duration-300 ease-in-out motion-reduce:transition-none menu-recolhido:w-14 menu-recolhido:shadow-none"
      >
        {/* Faixa da marca no topo do menu. */}
        <div className="h-1 shrink-0 bg-brand-blue" aria-hidden />
        <div className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-4">
          {cabecalho}
        </div>
        {/* Mesmo recuo nos dois estados: os ícones não saem do lugar ao expandir. */}
        <div className="flex-1 overflow-x-hidden overflow-y-auto p-2">
          <NavLinks />
        </div>
      </aside>
    </div>
  );
}

/**
 * Celular: botão do cabeçalho que abre o menu numa gaveta à esquerda. A gaveta
 * fecha sozinha ao navegar.
 */
export function MenuCelular() {
  return (
    <Suspense fallback={<GavetaMenu pathname={null} />}>
      <GavetaComRota />
    </Suspense>
  );
}

function GavetaComRota() {
  return <GavetaMenu pathname={usePathname()} />;
}

function GavetaMenu({ pathname }: { pathname: string | null }) {
  const [aberta, setAberta] = useState(false);
  // Fecha ao trocar de tela. Ajuste durante a renderização, sem efeito.
  const [rotaVista, setRotaVista] = useState(pathname);
  if (pathname !== rotaVista) {
    setRotaVista(pathname);
    setAberta(false);
  }

  return (
    <Sheet open={aberta} onOpenChange={setAberta}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon-sm" aria-label="Abrir menu" title="Abrir menu">
          <MenuIcon aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 max-w-[85vw]">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">Navegação do GesIT</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-3">
          <NavLinks />
        </div>
      </SheetContent>
    </Sheet>
  );
}
