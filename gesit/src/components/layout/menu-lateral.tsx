"use client";

import { MenuIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { definirMenuRecolhido, lerMenuRecolhido, useMenuRecolhido } from "@/hooks/use-menu-recolhido";

import { NavLinks } from "./nav-links";

/** Botão no pé do menu lateral que recolhe (só ícones) ou expande o menu. */
export function BotaoRecolherMenu() {
  const recolhido = useMenuRecolhido();
  const rotulo = recolhido ? "Expandir menu" : "Recolher menu";

  const botao = (
    <button
      type="button"
      onClick={() => definirMenuRecolhido(!lerMenuRecolhido())}
      aria-expanded={!recolhido}
      aria-label={rotulo}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none menu-recolhido:justify-center menu-recolhido:px-0"
    >
      {/* Ícone e texto seguem o atributo só por CSS: certos já na 1ª pintura. */}
      <PanelLeftCloseIcon aria-hidden className="size-4 shrink-0 menu-recolhido:hidden" />
      <PanelLeftOpenIcon aria-hidden className="hidden size-4 shrink-0 menu-recolhido:block" />
      <span className="truncate menu-recolhido:hidden">Recolher menu</span>
    </button>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>{botao}</TooltipTrigger>
      {/* Expandido, o texto já está à vista: sem dica. */}
      {recolhido && <TooltipContent side="right">{rotulo}</TooltipContent>}
    </Tooltip>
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
