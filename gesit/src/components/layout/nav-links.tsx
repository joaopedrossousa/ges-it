"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  FileChartColumnIcon,
  FileSpreadsheetIcon,
  CircleCheckBigIcon,
  HistoryIcon,
  HouseIcon,
  SquareKanbanIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  MonitorSmartphoneIcon,
  ReceiptTextIcon,
  StoreIcon,
  TagsIcon,
  UserCogIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useMenuRecolhido } from "@/hooks/use-menu-recolhido";

type Item = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Só a rota exata (o Dashboard e o Painel são prefixo das outras). */
  exato?: boolean;
};

type Grupo = { id: string; label: string; itens: Item[] };

/** Tela inicial, aberta logo após o login: primeiro item, fora dos grupos. */
const INICIO: Item = { href: "/inicio", label: "Início", icon: HouseIcon, exato: true };

const GRUPOS: Grupo[] = [
  {
    id: "ativos",
    label: "Ativos e Imobilizados",
    itens: [
      { href: "/", label: "Dashboard", icon: LayoutDashboardIcon, exato: true },
      { href: "/colaboradores", label: "Colaboradores", icon: UsersIcon },
      { href: "/dispositivos", label: "Dispositivos", icon: MonitorSmartphoneIcon },
      { href: "/relatorios", label: "Relatórios", icon: FileChartColumnIcon },
    ],
  },
  {
    id: "financeiro",
    label: "Gestão Financeira",
    itens: [
      { href: "/financeiro", label: "Painel", icon: WalletIcon, exato: true },
      { href: "/financeiro/lancamentos", label: "Lançamentos", icon: ReceiptTextIcon },
      { href: "/financeiro/servicos", label: "Serviços e Fornecedores", icon: ListChecksIcon },
      { href: "/financeiro/relatorios", label: "Relatórios", icon: FileSpreadsheetIcon },
    ],
  },
  {
    id: "atividades",
    label: "Atividades",
    itens: [
      { href: "/atividades", label: "Quadro", icon: SquareKanbanIcon, exato: true },
      { href: "/atividades/categorias", label: "Categorias", icon: TagsIcon },
      { href: "/atividades/concluidas", label: "Concluídas", icon: CircleCheckBigIcon },
    ],
  },
  {
    id: "administracao",
    label: "Administração",
    itens: [
      { href: "/lojas", label: "Lojas", icon: StoreIcon },
      { href: "/administracao/usuarios", label: "Usuários", icon: UserCogIcon },
      { href: "/auditoria", label: "Auditoria", icon: HistoryIcon },
    ],
  },
];

/** Todas as rotas do menu (o Início e as dos grupos). */
const ROTAS_MENU = [INICIO, ...GRUPOS.flatMap((g) => g.itens)].map((i) => i.href);

/**
 * Pré-carrega o shell de todas as telas do menu quando o navegador fica
 * ocioso. O <Link> só faz isso quando o link aparece na tela, e os itens dos
 * grupos recolhidos ficam ocultos (hidden): sem isto, a primeira ida a essas
 * telas esperaria o servidor antes de mostrar qualquer coisa. Com o Partial
 * Prefetching (next.config.ts), cada pré-carga traz só o shell estático
 * (títulos e esqueletos), não os dados.
 */
function usePrecarregarMenu() {
  const router = useRouter();
  useEffect(() => {
    const precarregar = () => ROTAS_MENU.forEach((href) => router.prefetch(href));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(precarregar, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(precarregar, 1000);
    return () => clearTimeout(id);
  }, [router]);
}

function isActive(pathname: string, { href, exato }: Item) {
  return exato ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function grupoDaRota(pathname: string | null) {
  if (pathname === null) return undefined;
  return GRUPOS.find((g) => g.itens.some((i) => isActive(pathname, i)))?.id;
}

/**
 * "lateral": o menu do <aside> do desktop, que pode estar recolhido (só
 * ícones, com dicas). "gaveta": a gaveta do celular, sempre expandida.
 */
type Local = "lateral" | "gaveta";

/**
 * Em rotas dinâmicas o pathname só existe em tempo de execução; o fallback
 * (menu sem item destacado) entra no shell estático pré-renderizado.
 */
export function NavLinks({ local = "gaveta" }: { local?: Local }) {
  return (
    <Suspense fallback={<MenuAgrupado local={local} pathname={null} />}>
      <LinksComDestaque local={local} />
    </Suspense>
  );
}

function LinksComDestaque({ local }: { local: Local }) {
  return <MenuAgrupado local={local} pathname={usePathname()} />;
}

function MenuAgrupado({ local, pathname }: { local: Local; pathname: string | null }) {
  usePrecarregarMenu();
  const recolhido = useMenuRecolhido();
  // Dicas só no menu lateral recolhido (na gaveta o texto está à vista).
  const dicas = local === "lateral" && recolhido;
  const atual = grupoDaRota(pathname);
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(atual ? [atual] : []));
  // Ao navegar para outro grupo, ele abre sozinho (os demais ficam como estão).
  // Ajuste durante a renderização, sem efeito: https://react.dev/learn/you-might-not-need-an-effect
  const [grupoVisto, setGrupoVisto] = useState(atual);
  if (atual !== grupoVisto) {
    setGrupoVisto(atual);
    if (atual && !abertos.has(atual)) setAbertos(new Set(abertos).add(atual));
  }

  function alternar(id: string) {
    const novo = new Set(abertos);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    setAbertos(novo);
  }

  return (
    <nav aria-label="Menu principal" className="flex flex-col gap-3">
      <LinkItem item={INICIO} pathname={pathname} dica={dicas} />
      {GRUPOS.map((g) => {
        const aberto = abertos.has(g.id);
        const listaId = `menu-grupo-${local}-${g.id}`;
        return (
          <div key={g.id} className="flex flex-col gap-1">
            {/* Recolhido: no lugar do título do grupo, um divisor; todos os itens à vista. */}
            <div aria-hidden className="mx-1 hidden h-px bg-sidebar-border menu-recolhido:block" />
            <button
              type="button"
              onClick={() => alternar(g.id)}
              aria-expanded={aberto}
              aria-controls={listaId}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 menu-recolhido:hidden text-left text-xs font-semibold transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                atual === g.id ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {g.label}
              <ChevronDownIcon
                aria-hidden
                className={cn("size-4 shrink-0 transition-transform", !aberto && "-rotate-90")}
              />
            </button>
            {/* Classe em vez do atributo hidden: o menu recolhido mostra todos os itens. */}
            <div
              id={listaId}
              className={cn("flex-col gap-1 menu-recolhido:flex", aberto ? "flex" : "hidden")}
            >
              {g.itens.map((item) => (
                <LinkItem key={item.href} item={item} pathname={pathname} dica={dicas} />
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function LinkItem({
  item,
  pathname,
  dica,
}: {
  item: Item;
  pathname: string | null;
  /** Mostrar o nome numa dica ao lado (menu recolhido, só com ícones). */
  dica: boolean;
}) {
  const active = pathname !== null && isActive(pathname, item);
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors menu-recolhido:justify-center menu-recolhido:px-0",
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {/* Recolhido, o nome continua para leitores de tela. */}
      <span className="truncate menu-recolhido:sr-only">{item.label}</span>
    </Link>
  );
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      {dica && <TooltipContent side="right">{item.label}</TooltipContent>}
    </Tooltip>
  );
}
