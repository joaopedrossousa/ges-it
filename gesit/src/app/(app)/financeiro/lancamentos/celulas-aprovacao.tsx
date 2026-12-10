"use client";

import { cn } from "cn";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Carregando } from "@/components/carregando";
import { Input } from "@/components/ui/input";
import { executarAcao } from "@/lib/executar-acao";
import { rotuloAprovacao } from "@/lib/financeiro";

import { alterarAprovacaoLancamento, alterarIdAprovacaoLancamento } from "../actions";

/** Mesmas cores da célula estática: Não OK em vermelho, sem aprovação apagado. */
function classeAprovacao(ok: boolean | null) {
  return ok === false ? "font-medium text-destructive" : ok === null ? "text-muted-foreground" : undefined;
}

/**
 * Coluna Aprovação: um clique alterna OK ⇄ Não OK e grava na hora
 * (sem aprovação, o primeiro clique marca OK). Mostra o novo valor de
 * imediato e volta ao anterior se a gravação falhar.
 */
export function AprovacaoClicavel({
  lancamentoId,
  nome,
  aprovacaoOk,
}: {
  lancamentoId: string;
  /** fornecedor · descrição · identificador, para o leitor de tela. */
  nome: string;
  aprovacaoOk: boolean | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [valor, setValorOtimista] = useOptimistic(aprovacaoOk);
  const proximo = valor !== true;
  const rotuloProximo = rotuloAprovacao(proximo);

  function alternar() {
    startTransition(async () => {
      setValorOtimista(proximo);
      const result = await executarAcao(() => alterarAprovacaoLancamento(lancamentoId, proximo));
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={isPending}
      title={`Clique para marcar "${rotuloProximo}"`}
      aria-label={`Aprovação de ${nome}: ${valor === null ? "não informada" : rotuloAprovacao(valor)}. Marcar ${rotuloProximo}`}
      className={cn(
        "-mx-2 -my-1 inline-flex min-w-16 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-left whitespace-nowrap transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait",
        classeAprovacao(valor),
      )}
    >
      {rotuloAprovacao(valor)}
      {isPending && <Carregando decorativo tamanho="sm" />}
    </button>
  );
}

/**
 * Coluna ID da Aprovação: clicar abre um campo na própria célula.
 * Enter ou sair do campo grava; Esc cancela. Vazio apaga o ID.
 */
export function IdAprovacaoEditavel({
  lancamentoId,
  nome,
  idAprovacao,
}: {
  lancamentoId: string;
  nome: string;
  idAprovacao: string | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [valor, setValorOtimista] = useOptimistic(idAprovacao);
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  // Enter/Esc fecham o campo; o blur que vem junto não pode gravar de novo.
  const fechado = useRef(false);
  const botao = useRef<HTMLButtonElement>(null);

  function abrir() {
    fechado.current = false;
    setTexto(valor ?? "");
    setEditando(true);
  }

  function fechar(gravar: boolean, devolverFoco: boolean) {
    if (fechado.current) return;
    fechado.current = true;
    setEditando(false);
    if (devolverFoco) requestAnimationFrame(() => botao.current?.focus());

    const novo = texto.trim() || null;
    if (!gravar || novo === (valor ?? null)) return;
    startTransition(async () => {
      setValorOtimista(novo);
      const result = await executarAcao(() =>
        alterarIdAprovacaoLancamento(lancamentoId, novo ?? ""),
      );
      if (!result.ok) toast.error(result.error);
    });
  }

  if (editando) {
    return (
      <Input
        autoFocus
        value={texto}
        maxLength={100}
        onChange={(e) => setTexto(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => fechar(true, false)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            fechar(true, true);
          } else if (e.key === "Escape") {
            e.preventDefault();
            fechar(false, true);
          }
        }}
        aria-label={`ID da aprovação de ${nome}`}
        placeholder="ID"
        className="-mx-2 -my-1 h-7 w-28 px-2 font-mono text-xs md:text-xs"
      />
    );
  }

  return (
    <button
      ref={botao}
      type="button"
      onClick={abrir}
      disabled={isPending}
      title={valor ? "Clique para editar o ID da aprovação" : "Clique para informar o ID da aprovação"}
      aria-label={`ID da aprovação de ${nome}: ${valor ?? "não informado"}. Editar`}
      className={cn(
        "-mx-2 -my-1 inline-flex min-w-16 cursor-text items-center gap-1.5 rounded-md px-2 py-1 text-left font-mono text-xs whitespace-nowrap transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait",
        !valor && "text-muted-foreground",
      )}
    >
      {valor ?? "—"}
      {isPending && <Carregando decorativo tamanho="sm" />}
    </button>
  );
}
