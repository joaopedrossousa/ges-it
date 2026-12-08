"use client";

import { useSyncExternalStore } from "react";

import { ATRIBUTO_MENU_RECOLHIDO, CHAVE_MENU } from "@/lib/menu-lateral";

function assinarMenu(aoMudar: () => void) {
  const observador = new MutationObserver(aoMudar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [ATRIBUTO_MENU_RECOLHIDO],
  });
  return () => observador.disconnect();
}

export const lerMenuRecolhido = () => document.documentElement.hasAttribute(ATRIBUTO_MENU_RECOLHIDO);

/**
 * Se o menu lateral está recolhido, lido do atributo do <html> (posto antes
 * da pintura pelo SCRIPT_MENU). No servidor e na hidratação vale "expandido";
 * o desenho não depende disto (é por CSS), só as dicas e os rótulos de acesso.
 */
export function useMenuRecolhido() {
  return useSyncExternalStore(assinarMenu, lerMenuRecolhido, () => false);
}

export function definirMenuRecolhido(recolhido: boolean) {
  document.documentElement.toggleAttribute(ATRIBUTO_MENU_RECOLHIDO, recolhido);
  try {
    localStorage.setItem(CHAVE_MENU, recolhido ? "recolhido" : "expandido");
  } catch {
    // Sem localStorage (modo privado restrito): vale só nesta página.
  }
}
