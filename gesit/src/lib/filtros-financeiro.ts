import { z } from "zod";

import { limparBusca, primeiro } from "@/lib/busca";
import {
  SITUACOES_VENCIMENTO,
  ehFiltroModalidade,
  lerMes,
  type FiltroModalidade,
  type SituacaoVencimento,
} from "@/lib/financeiro";
import {
  SITUACOES_PAGAMENTO,
  TIPOS_DESPESA,
  type SituacaoPagamento,
  type TipoDespesa,
} from "@/lib/types";

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function leitor(params: Params) {
  return (chave: string) =>
    params instanceof URLSearchParams ? (params.get(chave) ?? undefined) : primeiro(params[chave]);
}

const tipoSchema = z.enum(TIPOS_DESPESA);
const situacaoSchema = z.enum(SITUACOES_PAGAMENTO);
const vencimentoSchema = z.enum(SITUACOES_VENCIMENTO);

/** Filtros de /financeiro/lancamentos. */
export type FiltrosLancamentos = {
  /** "AAAA-MM"; padrão: mês atual em Palmas. */
  mes: string;
  tipo?: TipoDespesa;
  situacao?: SituacaoPagamento;
  vencimento?: SituacaoVencimento;
  /** À vista, a prazo ou à vista via Onfly (migration 032). */
  modalidade?: FiltroModalidade;
  lojaId?: string;
  /** Fornecedor, descrição, identificador do serviço ou ID de aprovação. */
  busca: string;
  /** Fornecedor exato (link da Evolução por Fornecedor do Painel). */
  fornecedor?: string;
  /** Serviço do catálogo (uuid) ou "avulso" (link da Evolução por Fornecedor). */
  servico?: string;
};

/** Lê ?mes, ?tipo, ?situacao, ?venc, ?modalidade, ?loja, ?q, ?fornecedor e ?servico; valores inválidos são ignorados. */
export function lerFiltrosLancamentos(params: Params, agora = new Date()): FiltrosLancamentos {
  const ler = leitor(params);
  const loja = ler("loja");
  return {
    mes: lerMes(ler("mes"), agora),
    tipo: tipoSchema.safeParse(ler("tipo")).data,
    situacao: situacaoSchema.safeParse(ler("situacao")).data,
    vencimento: vencimentoSchema.safeParse(ler("venc")).data,
    modalidade: (() => {
      const m = ler("modalidade");
      return ehFiltroModalidade(m) ? m : undefined;
    })(),
    lojaId: z.uuid().safeParse(loja).success ? loja : undefined,
    busca: limparBusca(ler("q") ?? "").slice(0, 100),
    fornecedor: limparBusca(ler("fornecedor") ?? "").slice(0, 150) || undefined,
    servico: (() => {
      const s = ler("servico");
      return s === "avulso" || z.uuid().safeParse(s).success ? s : undefined;
    })(),
  };
}

/** Filtros de /financeiro/servicos. */
export type FiltrosServicosFinanceiros = {
  tipo?: TipoDespesa;
  /** undefined = todos. */
  ativo?: boolean;
};

/** Lê ?tipo e ?ativo ("sim" | "nao"). */
export function lerFiltrosServicosFinanceiros(params: Params): FiltrosServicosFinanceiros {
  const ler = leitor(params);
  const ativo = ler("ativo");
  return {
    tipo: tipoSchema.safeParse(ler("tipo")).data,
    ativo: ativo === "sim" ? true : ativo === "nao" ? false : undefined,
  };
}
