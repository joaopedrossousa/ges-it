/**
 * Aliases dos tipos gerados do banco + textos em português para a interface.
 *
 * Os tipos vêm de `database.types.ts`, gerado com `npm run gen:types`.
 * Não edite aquele arquivo à mão: altere o SQL e gere de novo.
 *
 * Lembretes:
 * - CPF e IMEI são guardados só com dígitos.
 * - Na view vw_dispositivos todas as colunas vêm como anuláveis
 *   (o Postgres não propaga NOT NULL em views).
 */

import {
  Constants,
  type Database,
  type Enums,
  type Tables,
  type TablesInsert,
  type TablesUpdate,
} from "./database.types";

export type { Database };

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export type TipoDispositivo = Enums<"tipo_dispositivo">;
export type StatusDispositivo = Enums<"status_dispositivo">;
export type TipoServico = Enums<"tipo_servico">;
export type MotivoBaixa = Enums<"motivo_baixa">;
export type MomentoImagem = Enums<"momento_imagem">;

export const TIPOS_DISPOSITIVO = Constants.public.Enums.tipo_dispositivo;
export const STATUS_DISPOSITIVO = Constants.public.Enums.status_dispositivo;
export const TIPOS_SERVICO = Constants.public.Enums.tipo_servico;
export const MOTIVOS_BAIXA = Constants.public.Enums.motivo_baixa;
export const MOMENTOS_IMAGEM = Constants.public.Enums.momento_imagem;

/** Momento da imagem do item (migration 020), na ordem da galeria. */
export const MOMENTO_IMAGEM_LABEL: Record<MomentoImagem, string> = {
  cadastro: "Cadastro",
  entrega: "Entrega",
  transferencia: "Transferência",
  devolucao: "Devolução",
  outro: "Outro",
};

export function ehMomentoImagem(valor: unknown): valor is MomentoImagem {
  return (MOMENTOS_IMAGEM as readonly unknown[]).includes(valor);
}

/** Momentos sem vínculo: os únicos do cadastro e do "Adicionar imagens" do detalhe. */
export const MOMENTOS_SEM_VINCULO = ["cadastro", "outro"] as const satisfies readonly MomentoImagem[];

/** Motivo da baixa (migration 019). */
export const MOTIVO_BAIXA_LABEL: Record<MotivoBaixa, string> = {
  roubo: "Roubo",
  furto: "Furto",
  perda_extravio: "Perda/Extravio",
  defeito_irreparavel: "Defeito Irreparável",
  obsolescencia: "Obsolescência",
  doacao: "Doação",
  venda: "Venda",
  outro: "Outro",
};

export function ehMotivoBaixa(valor: unknown): valor is MotivoBaixa {
  return (MOTIVOS_BAIXA as readonly unknown[]).includes(valor);
}

/** Gestão Financeira (migration 015). Rótulos em src/lib/financeiro.ts. */
export type TipoDespesa = Enums<"tipo_despesa">;
export type SituacaoPagamento = Enums<"situacao_pagamento">;
export const TIPOS_DESPESA = Constants.public.Enums.tipo_despesa;
export const SITUACOES_PAGAMENTO = Constants.public.Enums.situacao_pagamento;
/** Migration 032: à vista (vencimento opcional, pode ser Onfly) ou a prazo. */
export type ModalidadePagamento = Enums<"modalidade_pagamento">;
export const MODALIDADES_PAGAMENTO = Constants.public.Enums.modalidade_pagamento;

/** Atividades / Kanban (migration 017). Rótulos em src/lib/atividades.ts. */
export type PrioridadeAtividade = Enums<"prioridade_atividade">;
export type CorKanban = Enums<"cor_kanban">;
export const PRIORIDADES_ATIVIDADE = Constants.public.Enums.prioridade_atividade;
export const CORES_KANBAN = Constants.public.Enums.cor_kanban;

export const TIPO_SERVICO_LABEL: Record<TipoServico, string> = {
  formatacao: "Formatação",
  troca_tela: "Troca de Tela",
  troca_bateria: "Troca de Bateria",
  troca_teclado: "Troca de Teclado",
  limpeza: "Limpeza",
  reparo_placa: "Reparo de Placa",
  atualizacao_sistema: "Atualização de Sistema",
  outro: "Outro",
};

/**
 * Status que o usuário pode escolher (formulários, diálogo de status e
 * devolução). "em_uso" fica de fora: só vincular_dispositivo o define.
 */
export const STATUS_EDITAVEIS = [
  "disponivel",
  "manutencao",
  "baixado",
] as const satisfies readonly StatusDispositivo[];
export type StatusEditavel = (typeof STATUS_EDITAVEIS)[number];

export function ehStatusDispositivo(valor: unknown): valor is StatusDispositivo {
  return (STATUS_DISPOSITIVO as readonly unknown[]).includes(valor);
}

export function ehStatusEditavel(valor: unknown): valor is StatusEditavel {
  return (STATUS_EDITAVEIS as readonly unknown[]).includes(valor);
}

/**
 * Status escolhíveis sem formulário (Status direto e devolução). "Baixado"
 * só sai pelo formulário de baixa (baixar_dispositivo, migration 019).
 */
export const STATUS_SEM_BAIXA = [
  "disponivel",
  "manutencao",
] as const satisfies readonly StatusEditavel[];
export type StatusSemBaixa = (typeof STATUS_SEM_BAIXA)[number];

export function ehStatusSemBaixa(valor: unknown): valor is StatusSemBaixa {
  return (STATUS_SEM_BAIXA as readonly unknown[]).includes(valor);
}

export const TIPO_DISPOSITIVO_LABEL: Record<TipoDispositivo, string> = {
  notebook: "Notebook",
  telefone: "Telefone",
  monitor: "Monitor",
  infraestrutura: "Infraestrutura",
};

/** Singular em minúsculas, para textos como "1 monitor". */
export const TIPO_DISPOSITIVO_SINGULAR: Record<TipoDispositivo, string> = {
  notebook: "notebook",
  telefone: "telefone",
  monitor: "monitor",
  infraestrutura: "item de infraestrutura",
};

/** Plural em minúsculas, para textos como "3 monitores". */
export const TIPO_DISPOSITIVO_PLURAL: Record<TipoDispositivo, string> = {
  notebook: "notebooks",
  telefone: "telefones",
  monitor: "monitores",
  infraestrutura: "itens de infraestrutura",
};

/** Plural para títulos de cards e gráficos (iniciais maiúsculas). */
export const TIPO_DISPOSITIVO_TITULO: Record<TipoDispositivo, string> = {
  notebook: "Notebooks",
  telefone: "Telefones",
  monitor: "Monitores",
  infraestrutura: "Infraestrutura",
};

/**
 * Infraestrutura (access point, switch, firewall, rack...) pertence à filial
 * e nunca é vinculada a colaborador (migration 018: vincular_dispositivo recusa).
 */
export function ehInfraestrutura(tipo: TipoDispositivo | null | undefined): boolean {
  return tipo === "infraestrutura";
}

/** Operadoras aceitas pela check operadora_valida (migration 009). */
export const OPERADORAS = ["Vivo", "Claro", "TIM", "Oi", "Algar", "Outra"] as const;
export type Operadora = (typeof OPERADORAS)[number];

/** A coluna é text no banco; converte para o tipo (null se vazia ou desconhecida). */
export function paraOperadora(valor: string | null | undefined): Operadora | null {
  return (OPERADORAS as readonly unknown[]).includes(valor) ? (valor as Operadora) : null;
}

/**
 * Situação da vida útil calculada na vw_dispositivos (migration 009).
 * "baixado" fica fora dos alertas e dos filtros.
 */
export const SITUACOES_VIDA_UTIL = ["ok", "proximo", "vencido", "sem_data", "baixado"] as const;
export type SituacaoVidaUtil = (typeof SITUACOES_VIDA_UTIL)[number];

/** Situações que aparecem no filtro da listagem. */
export const SITUACOES_VIDA_UTIL_FILTRO = [
  "ok",
  "proximo",
  "vencido",
  "sem_data",
] as const satisfies readonly SituacaoVidaUtil[];

export const SITUACAO_VIDA_UTIL_LABEL: Record<SituacaoVidaUtil, string> = {
  ok: "OK",
  proximo: "Próximo da Troca",
  vencido: "Vencido",
  sem_data: "Sem Data",
  baixado: "Baixado",
};

/** A view devolve text; converte para o tipo (null se desconhecido). */
export function paraSituacaoVidaUtil(valor: unknown): SituacaoVidaUtil | null {
  return (SITUACOES_VIDA_UTIL as readonly unknown[]).includes(valor)
    ? (valor as SituacaoVidaUtil)
    : null;
}

export const STATUS_DISPOSITIVO_LABEL: Record<StatusDispositivo, string> = {
  disponivel: "Disponível",
  em_uso: "Em Uso",
  manutencao: "Manutenção",
  baixado: "Baixado",
};

// ---------------------------------------------------------------------------
// Tabelas
// ---------------------------------------------------------------------------

export type LojaRow = Tables<"lojas">;
export type LojaInsert = TablesInsert<"lojas">;
export type LojaUpdate = TablesUpdate<"lojas">;

/** "Colaboradores" na interface (quem recebe dispositivos). */
export type ColaboradorRow = Tables<"colaboradores">;
export type ColaboradorInsert = TablesInsert<"colaboradores">;
export type ColaboradorUpdate = TablesUpdate<"colaboradores">;

export type DispositivoRow = Tables<"dispositivos">;
export type DispositivoInsert = TablesInsert<"dispositivos">;
export type DispositivoUpdate = TablesUpdate<"dispositivos">;

/** Para criar vínculos use a RPC vincular_dispositivo, não insert direto. */
export type VinculoRow = Tables<"vinculos">;
export type VinculoInsert = TablesInsert<"vinculos">;
export type VinculoUpdate = TablesUpdate<"vinculos">;

export type ServicoRow = Tables<"servicos">;

/** Gestão Financeira: sem delete (desativar o serviço; cancelar o lançamento). */
export type ServicoFinanceiroRow = Tables<"servicos_financeiros">;
export type LancamentoRow = Tables<"lancamentos">;
export type VwLancamentoRow = Tables<"vw_lancamentos">;

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

export type VwDispositivoRow = Tables<"vw_dispositivos">;

// ---------------------------------------------------------------------------
// Funções SQL (supabase.rpc)
// ---------------------------------------------------------------------------

type Functions = Database["public"]["Functions"];

/** Retorna o id (uuid) do novo vínculo. */
export type VincularDispositivoArgs = Functions["vincular_dispositivo"]["Args"];

/** `p_novo_status` não pode ser "em_uso" (o SQL rejeita); use StatusEditavel. */
export type DevolverDispositivoArgs = Functions["devolver_dispositivo"]["Args"];
