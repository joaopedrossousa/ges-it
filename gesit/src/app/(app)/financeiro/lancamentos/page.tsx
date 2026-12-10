import { cn } from "cn";
import { PencilIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Fragment, Suspense } from "react";

import { SituacaoPagamentoBadge, SituacaoVencimentoBadge } from "@/components/financeiro/badges";
import { NomeFinanceiro } from "@/components/financeiro/nome-financeiro";
import { ResumoMes, ResumoMesCarregando } from "@/components/financeiro/resumo-mes";
import { LinkAnexoLancamento } from "@/components/link-anexo-lancamento";
import { TabelaCarregando } from "@/components/tabela-carregando";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TIPO_DESPESA_LABEL,
  competenciaDoMes,
  formatarMes,
  mesAtualEmPalmas,
  nomeFinanceiro,
  resumirLancamentos,
  rotuloAprovacao,
  rotuloModalidade,
  somarValores,
} from "@/lib/financeiro";
import {
  LIMITE_LANCAMENTOS_MES,
  buscarLancamentosDoMes,
  listarServicosFinanceirosOpcoes,
  type LancamentoLinha,
} from "@/lib/financeiro-servidor";
import { listarUsuariosSistema } from "@/lib/atividades-servidor";
import { lerFiltrosLancamentos } from "@/lib/filtros-financeiro";
import { formatarDataISO, formatarMoeda } from "@/lib/format";
import { listarLojasOpcoes } from "@/lib/lojas";
import { usuarioLogadoId } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TIPOS_DESPESA } from "@/lib/types";
import { nomeDoAutor, nomesDeUsuarios, type AutorExibicao } from "@/lib/usuarios-servidor";

import { AprovacaoClicavel, IdAprovacaoEditavel } from "./celulas-aprovacao";
import { FiltrosLancamentos } from "./filtros";
import { LancamentoFormDialog, type LancamentoEditavel } from "./lancamento-form-dialog";
import { SituacaoMenu } from "./situacao-menu";

export const metadata: Metadata = { title: "Lançamentos" };

type SearchParams = PageProps<"/financeiro/lancamentos">["searchParams"];

const COLUNAS = 13;

export default function LancamentosPage({ searchParams }: PageProps<"/financeiro/lancamentos">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Lançamentos</h1>
          <p className="text-muted-foreground">Despesas do mês, por tipo, com a situação do pagamento.</p>
        </div>
        <Suspense
          fallback={
            <Button disabled>
              <PlusIcon />
              Novo lançamento
            </Button>
          }
        >
          <NovoLancamento searchParams={searchParams} />
        </Suspense>
      </div>

      <Suspense fallback={<div className="h-20" />}>
        <BarraDeFiltros />
      </Suspense>

      <Suspense
        fallback={
          <div className="space-y-6">
            <ResumoMesCarregando />
            <TabelaCarregando colunas={8} />
          </div>
        }
      >
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** O formulário precisa das lojas, do catálogo e do mês aberto na tela. */
async function NovoLancamento({ searchParams }: { searchParams: SearchParams }) {
  await connection(); // sessão (o Supabase lê Date.now()) e horário: só na requisição
  const { mes } = lerFiltrosLancamentos(await searchParams);
  const [lojas, servicos, usuarios, usuarioAtualId] = await Promise.all([
    listarLojasOpcoes(),
    listarServicosFinanceirosOpcoes(),
    listarUsuariosSistema().catch(() => []),
    usuarioLogadoId(),
  ]);
  return (
    <LancamentoFormDialog
      lojas={lojas}
      servicos={servicos}
      usuarios={usuarios}
      usuarioAtualId={usuarioAtualId}
      competenciaPadrao={competenciaDoMes(mes)}
      trigger={
        <Button>
          <PlusIcon />
          Novo lançamento
        </Button>
      }
    />
  );
}

async function BarraDeFiltros() {
  await connection(); // sessão (o Supabase lê Date.now()) e horário: só na requisição
  const lojas = await listarLojasOpcoes();
  return <FiltrosLancamentos lojas={lojas} mesAtual={mesAtualEmPalmas()} />;
}

/** Linhas da view vêm com colunas anuláveis; só edita se os dados básicos existirem. */
function paraEdicao(
  l: LancamentoLinha,
  autores: Map<string, AutorExibicao>,
): LancamentoEditavel | null {
  if (
    !l.id ||
    !l.competencia ||
    !l.tipo ||
    !l.fornecedor ||
    // Vencimento nulo é válido à vista (migration 032).
    (!l.vencimento && l.modalidade_pagamento !== "a_vista") ||
    l.valor === null ||
    !l.situacao
  ) {
    return null;
  }
  return {
    id: l.id,
    competencia: l.competencia,
    servico_id: l.servico_id,
    tipo: l.tipo,
    fornecedor: l.fornecedor,
    descricao: l.descricao,
    loja_id: l.loja_id,
    modalidade_pagamento: l.modalidade_pagamento ?? "a_prazo",
    pago_onfly: l.pago_onfly ?? false,
    onfly_pago_por: l.onfly_pago_por,
    vencimento: l.vencimento,
    valor: l.valor,
    situacao: l.situacao,
    data_pagamento: l.data_pagamento,
    id_aprovacao: l.id_aprovacao,
    aprovacao_ok: l.aprovacao_ok,
    observacao: l.observacao,
    anexo_path: l.anexo_path,
    lancado_por: nomeDoAutor(autores, l.criado_por),
    lancado_em: l.created_at,
  };
}

async function Conteudo({ searchParams }: { searchParams: SearchParams }) {
  await connection(); // sessão (o Supabase lê Date.now()) e horário: só na requisição
  const filtros = lerFiltrosLancamentos(await searchParams);
  const [{ data, error }, lojas, servicos, usuarios, usuarioAtualId] = await Promise.all([
    buscarLancamentosDoMes(filtros),
    listarLojasOpcoes(),
    listarServicosFinanceirosOpcoes(),
    // Usuários do sistema junto (cache da requisição): nomesDeUsuarios, logo
    // abaixo, já os encontra prontos, sem outra ida ao banco. Também são as
    // opções de "Pago por" (Onfly) no formulário.
    listarUsuariosSistema().catch(() => []),
    usuarioLogadoId(),
  ]);

  if (error) {
    console.error("Erro ao listar lançamentos:", error);
    return <p className="text-destructive">Não foi possível carregar os lançamentos.</p>;
  }
  // "Lançado por" no diálogo de edição e "Pago por" (Onfly) na tabela.
  const autores = await nomesDeUsuarios(
    await createClient(),
    data.flatMap((l) => [l.criado_por, l.onfly_pago_por]),
  );

  const filtrando = Boolean(
    filtros.tipo ||
      filtros.situacao ||
      filtros.vencimento ||
      filtros.modalidade ||
      filtros.lojaId ||
      filtros.busca ||
      filtros.fornecedor ||
      filtros.servico,
  );
  // Vindo da Evolução por Fornecedor do Painel: diz o que está filtrado e como limpar.
  const servicoFiltrado =
    filtros.servico && filtros.servico !== "avulso"
      ? servicos.find((s) => s.id === filtros.servico)
      : undefined;
  const filtroPainel =
    filtros.servico === "avulso"
      ? `Avulsos — ${filtros.fornecedor ?? "todos os fornecedores"}`
      : servicoFiltrado
        ? nomeFinanceiro(servicoFiltrado)
        : filtros.servico
          ? "Serviço não encontrado"
          : filtros.fornecedor;
  const grupos = TIPOS_DESPESA.map((tipo) => ({
    tipo,
    linhas: data.filter((l) => l.tipo === tipo),
  })).filter((g) => g.linhas.length > 0);
  const competencia = competenciaDoMes(filtros.mes);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{formatarMes(filtros.mes)}</h2>
        <ResumoMes resumo={resumirLancamentos(data)} />
        <p className="text-xs text-muted-foreground">
          Cancelados ficam fora dos totais.
          {filtrando && " Totais calculados com os filtros aplicados."}
        </p>
        {filtroPainel && (
          <p className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-blue/30 bg-brand-blue/5 px-3 dark:border-primary/30 dark:bg-primary/10 py-2 text-sm">
            <span>
              Mostrando só <strong className="font-medium">{filtroPainel}</strong>.
            </span>
            <Link
              href={`/financeiro/lancamentos?${new URLSearchParams(
                Object.entries({
                  mes: filtros.mes,
                  tipo: filtros.tipo,
                  situacao: filtros.situacao,
                  venc: filtros.vencimento,
                  modalidade: filtros.modalidade,
                  loja: filtros.lojaId,
                  q: filtros.busca,
                }).filter((par): par is [string, string] => Boolean(par[1])),
              )}`}
              className="font-medium text-primary hover:underline"
            >
              Limpar este filtro
            </Link>
          </p>
        )}
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead>Fornecedor / Descrição</TableHead>
              <TableHead>Filial</TableHead>
              <TableHead>Modalidade</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Situação do Vencimento</TableHead>
              <TableHead>ID da Aprovação</TableHead>
              <TableHead>Aprovação</TableHead>
              <TableHead>Observação</TableHead>
              <TableHead>Anexo</TableHead>
              <TableHead className="w-0 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grupos.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUNAS} className="py-8 text-center text-muted-foreground">
                  {filtrando
                    ? "Nenhum lançamento encontrado com esses filtros."
                    : "Nenhum lançamento neste mês."}
                </TableCell>
              </TableRow>
            )}
            {grupos.map(({ tipo, linhas }) => (
              <Fragment key={tipo}>
                {linhas.map((l, i) => {
                  const editavel = paraEdicao(l, autores);
                  return (
                    <TableRow
                      key={l.id ?? i}
                      // Alvo dos links do Painel (/financeiro/lancamentos?mes=...#lanc-<id>).
                      id={l.id ? `lanc-${l.id}` : undefined}
                      className={cn(
                        "scroll-mt-24 target:bg-amber-500/15 target:outline-2 target:-outline-offset-2 target:outline-amber-500",
                        l.situacao === "cancelado" && "opacity-60",
                      )}
                    >
                      {/* Tipo só na primeira linha do grupo, como célula mesclada da planilha. */}
                      {i === 0 && (
                        <TableCell rowSpan={linhas.length} className="align-top font-medium">
                          {TIPO_DESPESA_LABEL[tipo]}
                        </TableCell>
                      )}
                      <TableCell>
                        <NomeFinanceiro
                          fornecedor={l.fornecedor}
                          descricao={l.descricao}
                          identificador={l.servico_identificador}
                        />
                      </TableCell>
                      <TableCell>{l.loja_nome ?? "—"}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {rotuloModalidade(l.modalidade_pagamento, l.pago_onfly)}
                        {l.pago_onfly && l.onfly_pago_por && (
                          <div
                            className="text-xs text-muted-foreground"
                            title={nomeDoAutor(autores, l.onfly_pago_por)?.email ?? undefined}
                          >
                            Por {nomeDoAutor(autores, l.onfly_pago_por)?.nome}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {l.vencimento ? formatarDataISO(l.vencimento) : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.valor === null ? "—" : formatarMoeda(l.valor)}
                      </TableCell>
                      <TableCell>
                        <div className="leading-tight">
                          <SituacaoPagamentoBadge situacao={l.situacao} />
                          {l.data_pagamento && (
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              Em {formatarDataISO(l.data_pagamento)}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <SituacaoVencimentoBadge
                          situacao={l.situacao_vencimento}
                          dias={l.dias_para_vencer}
                        />
                      </TableCell>
                      {editavel ? (
                        <>
                          <TableCell>
                            <IdAprovacaoEditavel
                              lancamentoId={editavel.id}
                              nome={editavel.fornecedor}
                              idAprovacao={editavel.id_aprovacao}
                            />
                          </TableCell>
                          <TableCell>
                            <AprovacaoClicavel
                              lancamentoId={editavel.id}
                              nome={editavel.fornecedor}
                              aprovacaoOk={editavel.aprovacao_ok}
                            />
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="font-mono text-xs">{l.id_aprovacao ?? "—"}</TableCell>
                          <TableCell>
                            <span
                              className={
                                l.aprovacao_ok === false
                                  ? "font-medium text-destructive"
                                  : l.aprovacao_ok === null
                                    ? "text-muted-foreground"
                                    : undefined
                              }
                            >
                              {rotuloAprovacao(l.aprovacao_ok)}
                            </span>
                          </TableCell>
                        </>
                      )}
                      <TableCell className="max-w-48">
                        {l.observacao ? (
                          <span className="block truncate" title={l.observacao}>
                            {l.observacao}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <LinkAnexoLancamento path={l.anexo_path} compacto />
                      </TableCell>
                      <TableCell>
                        {editavel && (
                          <div className="flex justify-end gap-1">
                            <SituacaoMenu
                              lancamento={{
                                id: editavel.id,
                                situacao: editavel.situacao,
                                nome: nomeFinanceiro({
                                  ...editavel,
                                  identificador: l.servico_identificador,
                                }),
                              }}
                            />
                            <LancamentoFormDialog
                              lojas={lojas}
                              servicos={servicos}
                              usuarios={usuarios}
                              usuarioAtualId={usuarioAtualId}
                              competenciaPadrao={competencia}
                              lancamento={editavel}
                              trigger={
                                <Button variant="ghost" size="sm">
                                  <PencilIcon />
                                  Editar<span className="sr-only"> {editavel.fornecedor}</span>
                                </Button>
                              }
                            />
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableCell colSpan={5} className="text-right text-sm font-medium">
                    Subtotal {TIPO_DESPESA_LABEL[tipo]}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatarMoeda(somarValores(linhas))}
                  </TableCell>
                  <TableCell colSpan={COLUNAS - 6} />
                </TableRow>
              </Fragment>
            ))}
          </TableBody>
          {grupos.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={5} className="text-right font-semibold">
                  Total
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatarMoeda(somarValores(data))}
                </TableCell>
                <TableCell colSpan={COLUNAS - 6} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      {data.length >= LIMITE_LANCAMENTOS_MES && (
        <p className="text-sm text-amber-800 dark:text-amber-400">
          Mostrando os primeiros {LIMITE_LANCAMENTOS_MES} lançamentos. Use os filtros para
          refinar.
        </p>
      )}
    </div>
  );
}
