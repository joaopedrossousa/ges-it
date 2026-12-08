/**
 * Menu lateral recolhível (desktop). A preferência fica no localStorage e o
 * estado vive num atributo do <html>, posto por um script antes da pintura
 * (como o tema): o CSS (variante menu-recolhido do globals.css) desenha o
 * menu já no tamanho certo, sem piscar e sem divergência de hidratação.
 */

/** Chave do localStorage: "recolhido" ou "expandido". */
export const CHAVE_MENU = "gesit-menu";

/** Atributo do <html> presente quando o menu está recolhido. */
export const ATRIBUTO_MENU_RECOLHIDO = "data-menu-recolhido";

/** Sem preferência salva, o menu começa recolhido em telas abaixo disto (px). */
export const LARGURA_MENU_EXPANDIDO = 1024;

/**
 * Script inline que roda antes do menu ser pintado. Sem preferência salva,
 * recolhe em telas estreitas (tablet/notebook pequeno).
 */
export const SCRIPT_MENU = `(function(){try{var p=localStorage.getItem(${JSON.stringify(CHAVE_MENU)});var r=p?p==="recolhido":window.innerWidth<${LARGURA_MENU_EXPANDIDO};if(r)document.documentElement.setAttribute(${JSON.stringify(ATRIBUTO_MENU_RECOLHIDO)},"")}catch(e){}})()`;
