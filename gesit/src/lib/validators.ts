import { z } from "zod";

import { capitalizarNome } from "./atividades";
import { hojeEmPalmas } from "./format";
import { PERIFERICOS } from "./perifericos";
import {
  CORES_KANBAN,
  MODALIDADES_PAGAMENTO,
  MOMENTOS_IMAGEM,
  MOTIVOS_BAIXA,
  OPERADORAS,
  PRIORIDADES_ATIVIDADE,
  SITUACOES_PAGAMENTO,
  STATUS_EDITAVEIS,
  STATUS_SEM_BAIXA,
  TIPOS_DESPESA,
  TIPOS_SERVICO,
} from "./types";

// ===========================================================================
// Utilitários
// ===========================================================================

/** Remove tudo que não for dígito. */
export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

// ===========================================================================
// CPF
// ===========================================================================

/**
 * Valida CPF pelos dois dígitos verificadores. Aceita com ou sem máscara.
 * Rejeita sequências de dígitos repetidos (ex.: 111.111.111-11).
 */
export function validarCPF(valor: string): boolean {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digitos = cpf.split("").map(Number);

  const calcularDV = (quantidade: number) => {
    let soma = 0;
    for (let i = 0; i < quantidade; i++) {
      soma += digitos[i] * (quantidade + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  return calcularDV(9) === digitos[9] && calcularDV(10) === digitos[10];
}

/**
 * Formata como 000.000.000-00. Vazio/null vira "—"; se não houver
 * exatamente 11 dígitos, devolve o valor original sem alteração.
 */
export function formatarCPF(valor: string | null | undefined): string {
  if (!valor) return "—";
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11) return valor;
  return cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

/**
 * Máscara de privacidade para listagens: ***.456.789-**.
 * Vazio/null (CPF não cadastrado) vira "—"; se não houver exatamente
 * 11 dígitos, devolve "***.***.***-**".
 */
export function mascararCPF(valor: string | null | undefined): string {
  if (!valor) return "—";
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11) return "***.***.***-**";
  return `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`;
}

/**
 * Formata enquanto o usuário digita (aceita CPF incompleto).
 * Ex.: "5299822" → "529.982.2"; limita a 11 dígitos.
 */
export function formatarCPFDigitando(valor: string): string {
  const cpf = somenteDigitos(valor).slice(0, 11);
  return cpf
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

// ===========================================================================
// IMEI
// ===========================================================================

/**
 * Valida IMEI: exatamente 15 dígitos e dígito verificador pelo algoritmo
 * de Luhn. Aceita com ou sem máscara.
 */
export function validarIMEI(valor: string): boolean {
  const imei = somenteDigitos(valor);
  if (imei.length !== 15) return false;

  let soma = 0;
  for (let i = 0; i < 15; i++) {
    let digito = Number(imei[i]);
    // Da direita para a esquerda, dobra um dígito sim, outro não,
    // começando pelo penúltimo (posições ímpares a partir da esquerda).
    if (i % 2 === 1) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    soma += digito;
  }
  return soma % 10 === 0;
}

/**
 * Formata como AA-BBBBBB-CCCCCC-D (TAC, número de série, dígito verificador).
 * Se não houver exatamente 15 dígitos, devolve o valor original sem alteração.
 */
export function formatarIMEI(valor: string): string {
  const imei = somenteDigitos(valor);
  if (imei.length !== 15) return valor;
  return imei.replace(/^(\d{2})(\d{6})(\d{6})(\d)$/, "$1-$2-$3-$4");
}

/**
 * Formata enquanto o usuário digita (aceita IMEI incompleto).
 * Ex.: "35209900" → "35-209900"; limita a 15 dígitos.
 */
export function formatarIMEIDigitando(valor: string): string {
  const imei = somenteDigitos(valor).slice(0, 15);
  const partes = [imei.slice(0, 2), imei.slice(2, 8), imei.slice(8, 14), imei.slice(14)];
  return partes.filter(Boolean).join("-");
}

// ===========================================================================
// Número da linha (telefone)
// ===========================================================================

/** Formata como (63) 99999-9999 ou (63) 3333-4444; senão, devolve o valor original. */
export function formatarLinha(valor: string): string {
  const d = somenteDigitos(valor);
  if (d.length === 11) return d.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  if (d.length === 10) return d.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  return valor;
}

/**
 * Formata enquanto o usuário digita (aceita número incompleto).
 * Ex.: "6399" → "(63) 99"; "63999991234" → "(63) 99999-1234"; limita a 11 dígitos.
 */
export function formatarLinhaDigitando(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  // Com 10 dígitos ainda pode ser fixo: (63) 3333-4444.
  const corte = d.length === 11 ? 5 : 4;
  if (resto.length <= corte) return `(${ddd}) ${resto}`;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

// ===========================================================================
// Valor em reais
// ===========================================================================

/**
 * Lê um valor digitado em reais: "1.250,50", "1250,5", "1250.50", "R$ 80".
 * Vazio vira null; formato inválido, NaN.
 */
export function lerValorEmReais(valor: string): number | null {
  const t = valor.replace(/R\$|\s/g, "");
  if (!t) return null;
  let normalizado: string;
  if (t.includes(",")) {
    // Vírgula decimal; pontos são separadores de milhar.
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(t)) return NaN;
    normalizado = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    normalizado = t.replace(/\./g, ""); // "1.250" = mil duzentos e cinquenta
  } else if (/^\d+(\.\d{1,2})?$/.test(t)) {
    normalizado = t;
  } else {
    return NaN;
  }
  return Number(normalizado);
}

/** Para preencher o campo na edição: 1250.5 → "1250,50". */
export function valorParaCampo(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "" : valor.toFixed(2).replace(".", ",");
}

/**
 * Campo de moeda opcional: entra como texto em reais ("1.250,00"), sai como
 * número ou null. Cabe em numeric(10,2) e numeric(12,2).
 */
const valorEmReais = (negativo: string) =>
  z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => (typeof v === "number" ? v : lerValorEmReais(v ?? "")))
    .refine((v) => v === null || Number.isFinite(v), "Valor inválido. Ex.: 1.250,00")
    .refine((v) => v === null || v >= 0, negativo)
    .refine((v) => v === null || v < 100_000_000, "Valor muito alto.");

// ===========================================================================
// Campos reutilizáveis
// ===========================================================================

/** Texto obrigatório, sem espaços nas pontas. */
const textoObrigatorio = (campo: string, max: number) =>
  z
    .string({ error: `Informe ${campo}.` })
    .trim()
    .min(1, `Informe ${campo}.`)
    .max(max, `Use no máximo ${max} caracteres.`);

/** Texto opcional: string vazia, undefined ou null viram null. */
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .nullish()
    .transform((v) => v || null);

const idObrigatorio = (mensagem: string) =>
  z.string({ error: mensagem }).min(1, mensagem).pipe(z.uuid(mensagem));

/** Id opcional (ex.: filial de estoque); vazio vira null. */
const idOpcional = (mensagem: string) =>
  z
    .string()
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || z.uuid().safeParse(v).success, mensagem);

const imeiObrigatorio = z
  .string({ error: "Informe o IMEI." })
  .trim()
  .min(1, "Informe o IMEI.")
  .transform(somenteDigitos)
  .refine((v) => v.length === 15, "O IMEI deve ter 15 dígitos.")
  .refine(validarIMEI, "IMEI inválido.");

const imeiOpcional = z
  .string()
  .nullish()
  .transform((v) => (v ? somenteDigitos(v) : "") || null)
  .refine((v) => v === null || v.length === 15, "O IMEI deve ter 15 dígitos.")
  .refine((v) => v === null || validarIMEI(v), "IMEI inválido.");

/** Número da linha opcional: entra com máscara, sai só com dígitos (10 ou 11). */
const linhaOpcional = z
  .string()
  .nullish()
  .transform((v) => (v ? somenteDigitos(v) : "") || null)
  .refine(
    (v) => v === null || /^[1-9]{2}\d{8,9}$/.test(v),
    "Informe o número com DDD: (63) 99999-9999.",
  );

const operadoraOpcional = z
  .enum(OPERADORAS, { error: "Operadora inválida." })
  .nullish()
  .transform((v) => v ?? null);

/** Data opcional no formato do <input type="date"> (AAAA-MM-DD); vazio vira null. */
const dataOpcional = z
  .string()
  .trim()
  .nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || z.iso.date().safeParse(v).success, "Data inválida.");

/** Campos de aquisição comuns a todos os tipos. */
const camposAquisicao = {
  numero_patrimonio: textoOpcional(50),
  data_compra: dataOpcional.refine(
    (v) => v === null || v <= hojeEmPalmas(),
    "A data de compra não pode ser futura.",
  ),
  fim_vida_util: dataOpcional,
  /** Filial onde o aparelho fica quando não está vinculado (migration 014). */
  loja_estoque_id: idOpcional("Filial de estoque inválida."),
};

type ComDatas = { data_compra: string | null; fim_vida_util: string | null };

const fimDepoisDaCompra = {
  check: (d: ComDatas) =>
    d.fim_vida_util === null || d.data_compra === null || d.fim_vida_util >= d.data_compra,
  erro: {
    message: "O fim da vida útil deve ser igual ou posterior à data de compra.",
    path: ["fim_vida_util"],
  },
};

/**
 * Status escolhível em formulário. "em_uso" fica de fora: só é definido
 * pela função SQL vincular_dispositivo.
 */
const statusEditavel = z
  .enum(STATUS_EDITAVEIS, { error: "Status inválido." })
  .default("disponivel");

// ===========================================================================
// Schemas
// ===========================================================================

export const lojaSchema = z.object({
  nome: textoObrigatorio("o nome da loja", 100),
  cidade: textoOpcional(100),
  ativo: z.boolean().default(true),
});

export const colaboradorSchema = z.object({
  nome: textoObrigatorio("o nome", 150),
  cargo: textoOpcional(100),
  loja_id: idObrigatorio("Selecione a loja."),
  /** Opcional. Entra com ou sem máscara; sai só com dígitos (vazio vira null). */
  cpf: z
    .string()
    .nullish()
    .transform((v) => somenteDigitos(v ?? "") || null)
    .refine((v) => v === null || v.length === 11, "O CPF deve ter 11 dígitos.")
    .refine((v) => v === null || validarCPF(v), "CPF inválido."),
  /** Opcional; vazio vira null. */
  email: z
    .string()
    .trim()
    .toLowerCase()
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || z.email().safeParse(v).success, "Informe um e-mail válido."),
  ativo: z.boolean().default(true),
});

export const notebookSchema = z
  .object({
    tipo: z.literal("notebook"),
    marca: textoObrigatorio("a marca", 60),
    modelo: textoObrigatorio("o modelo", 100),
    serial_number: textoObrigatorio("o número de série", 100),
    ...camposAquisicao,
    status: statusEditavel,
    observacao: textoOpcional(1000),
  })
  .refine(fimDepoisDaCompra.check, fimDepoisDaCompra.erro);

export const telefoneSchema = z
  .object({
    tipo: z.literal("telefone"),
    marca: textoObrigatorio("a marca", 60),
    modelo: textoObrigatorio("o modelo", 100),
    serial_number: textoOpcional(100),
    /** Entra com ou sem máscara; sai só com dígitos. */
    imei1: imeiObrigatorio,
    imei2: imeiOpcional,
    /** Entra com ou sem máscara; sai só com dígitos. */
    numero_linha: linhaOpcional,
    operadora: operadoraOpcional,
    ...camposAquisicao,
    status: statusEditavel,
    observacao: textoOpcional(1000),
  })
  .refine((d) => d.imei2 === null || d.imei2 !== d.imei1, {
    message: "O IMEI 2 deve ser diferente do IMEI 1.",
    path: ["imei2"],
  })
  .refine(fimDepoisDaCompra.check, fimDepoisDaCompra.erro);

/** Monitor: identificado pelo patrimônio; sem serial nem IMEI. */
export const monitorSchema = z
  .object({
    tipo: z.literal("monitor"),
    marca: textoObrigatorio("a marca", 60),
    modelo: textoObrigatorio("o modelo", 100),
    ...camposAquisicao,
    numero_patrimonio: textoObrigatorio("o número de patrimônio", 50),
    status: statusEditavel,
    observacao: textoOpcional(1000),
  })
  .refine(fimDepoisDaCompra.check, fimDepoisDaCompra.erro);

/**
 * Infraestrutura (access point, switch, firewall, rack...): sem marca; o que
 * é o item vai em `equipamento`. Pertence à filial (obrigatória) e nunca é
 * vinculada a colaborador. Serial e patrimônio opcionais (migration 018).
 */
export const infraestruturaSchema = z
  .object({
    tipo: z.literal("infraestrutura"),
    equipamento: textoObrigatorio("o dispositivo", 60),
    modelo: textoObrigatorio("o modelo", 100),
    serial_number: textoOpcional(100),
    ...camposAquisicao,
    loja_estoque_id: idObrigatorio("Selecione a filial."),
    status: statusEditavel,
    observacao: textoOpcional(1000),
  })
  .refine(fimDepoisDaCompra.check, fimDepoisDaCompra.erro);

/** Notebook, telefone, monitor ou infraestrutura, escolhido pelo campo `tipo`. */
export const dispositivoSchema = z.discriminatedUnion("tipo", [
  notebookSchema,
  telefoneSchema,
  monitorSchema,
  infraestruturaSchema,
]);

export const MENSAGEM_DATA_COMPRA = "Informe a data de compra.";

/**
 * No cadastro novo a data de compra é obrigatória (dispositivos antigos,
 * sem data, continuam editáveis sem ela).
 */
export function exigirDataCompra<T extends z.ZodType<{ data_compra: string | null }>>(
  schema: T,
) {
  return schema.refine((d) => d.data_compra !== null, {
    message: MENSAGEM_DATA_COMPRA,
    path: ["data_compra"],
  });
}

/**
 * Periféricos marcados. Qual item vale para qual tipo é conferido no banco
 * (normalizar_perifericos); aqui só os valores conhecidos.
 */
const perifericos = z
  .array(z.enum(PERIFERICOS, { error: "Periférico inválido." }))
  .max(PERIFERICOS.length)
  .default([]);

/** "Formatado": null para monitor e infraestrutura (o banco recusa outro valor). */
const formatado = z.boolean().nullish().transform((v) => v ?? null);

/** Serviço (manutenção) de um dispositivo. O anexo é gravado à parte. */
export const servicoSchema = z
  .object({
    tipo: z.enum(TIPOS_SERVICO, { error: "Selecione o tipo de serviço." }),
    data_servico: z
      .string({ error: "Informe a data do serviço." })
      .trim()
      .min(1, "Informe a data do serviço.")
      .pipe(z.iso.date("Data inválida."))
      .refine((v) => v <= hojeEmPalmas(), "A data do serviço não pode ser futura."),
    fornecedor: textoOpcional(150),
    /** Entra como texto em reais; sai como número (ou null). */
    custo: valorEmReais("O custo não pode ser negativo."),
    na_garantia: z.boolean().default(false),
    descricao: textoOpcional(1000),
  })
  .refine((d) => d.tipo !== "outro" || d.descricao !== null, {
    message: "Descreva o serviço quando o tipo for Outro.",
    path: ["descricao"],
  });

/** Argumentos de vincular_dispositivo. O PDF já deve estar no bucket "termos". */
export const vinculoSchema = z.object({
  dispositivo_id: idObrigatorio("Selecione o dispositivo."),
  colaborador_id: idObrigatorio("Selecione o colaborador."),
  termo_path: textoOpcional(500),
  observacao: textoOpcional(1000),
  perifericos,
  formatado,
});

/** Argumentos de devolver_dispositivo. */
export const devolucaoSchema = z.object({
  dispositivo_id: idObrigatorio("Dispositivo inválido."),
  observacao: textoOpcional(1000),
  /** "Baixado" só pelo formulário de baixa (migration 019). */
  novo_status: z
    .enum(STATUS_SEM_BAIXA, { error: "Status inválido." })
    .default("disponivel"),
  perifericos_devolvidos: perifericos,
  formatado,
  /** Filial de estoque após a devolução; vazio = a loja do vínculo (no banco). */
  loja_estoque_id: idOpcional("Filial de estoque inválida."),
});

/**
 * Baixa do dispositivo (baixar_dispositivo, migration 019). Os anexos já
 * foram enviados pelo navegador ao bucket "baixas".
 */
export const REGEX_CAMINHO_ANEXO_BAIXA = /^[0-9a-f-]{36}\/\d+-[a-z0-9]{8}\.(pdf|jpg|png|webp)$/;

export const baixaSchema = z.object({
  dispositivo_id: idObrigatorio("Dispositivo inválido."),
  motivo: z.enum(MOTIVOS_BAIXA, { error: "Selecione o motivo." }),
  informacoes: textoObrigatorio("as informações da baixa", 2000),
  data_baixa: z
    .string({ error: "Informe a data da baixa." })
    .trim()
    .min(1, "Informe a data da baixa.")
    .pipe(z.iso.date("Data inválida."))
    .refine((v) => v <= hojeEmPalmas(), "A data da baixa não pode ser futura."),
  anexos: z
    .array(
      z.object({
        path: z.string().regex(REGEX_CAMINHO_ANEXO_BAIXA, "Anexo inválido."),
        nome: z.string().trim().min(1).max(255),
      }),
    )
    .max(20, "Envie no máximo 20 anexos.")
    .default([]),
});

/**
 * Imagens do item (adicionar_imagens_dispositivo, migration 020), já
 * enviadas pelo navegador ao bucket "imagens-dispositivos".
 */
export const REGEX_CAMINHO_IMAGEM = /^[0-9a-f-]{36}\/\d+-[a-z0-9]{8}\.(jpg|png|webp)$/;

export const imagensDispositivoSchema = z.object({
  dispositivo_id: idObrigatorio("Dispositivo inválido."),
  momento: z.enum(MOMENTOS_IMAGEM, { error: "Momento inválido." }),
  vinculo_id: idOpcional("Vínculo inválido."),
  imagens: z
    .array(
      z.object({
        path: z.string().regex(REGEX_CAMINHO_IMAGEM, "Imagem inválida."),
        legenda: textoOpcional(200),
      }),
    )
    .min(1, "Envie ao menos uma imagem.")
    .max(20, "Envie no máximo 20 imagens por vez."),
});

/**
 * Nome de exibição do usuário do sistema (Administração > Usuários,
 * migration 027): obrigatório, até 100 caracteres, iniciais maiúsculas.
 */
export const nomeExibicaoSchema = z.object({
  nome: textoObrigatorio("o nome de exibição", 100).transform(capitalizarNome),
});
export type NomeExibicaoInput = z.input<typeof nomeExibicaoSchema>;

// ===========================================================================
// Gestão Financeira (migration 015)
// ===========================================================================

const tipoDespesa = z.enum(TIPOS_DESPESA, { error: "Selecione o tipo." });

/** Serviço do catálogo financeiro (preenche os lançamentos). */
export const servicoFinanceiroSchema = z.object({
  tipo: tipoDespesa,
  /** Nome principal (ex.: IBL NET). */
  fornecedor: textoObrigatorio("o fornecedor", 150),
  /** Complemento opcional (ex.: Link principal). */
  descricao: textoOpcional(150),
  /** Nº do contrato, da linha ou da conta. */
  identificador: textoOpcional(100),
  loja_id: idOpcional("Filial inválida."),
  /** Texto do campo; vazio vira null. */
  dia_vencimento: z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => {
      const t = String(v ?? "").trim();
      return t ? Number(t) : null;
    })
    .refine(
      (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 31),
      "Informe um dia entre 1 e 31.",
    ),
  valor_referencia: valorEmReais("O valor não pode ser negativo."),
  ativo: z.boolean().default(true),
  observacao: textoOpcional(1000),
});

/** Valores do select de aprovação; "" = não informado (null no banco). */
export const APROVACAO_OPCOES = ["", "ok", "nao_ok"] as const;

/** Data do pagamento: só (e sempre) quando pago; não pode ser futura. */
const MENSAGEM_DATA_PAGAMENTO = "Informe a data do pagamento.";

const dataPagamento = dataOpcional.refine(
  (v) => v === null || v <= hojeEmPalmas(),
  "A data do pagamento não pode ser futura.",
);

/**
 * Lançamento de uma competência. `servico_id` vazio = avulso. O anexo é
 * gravado à parte (anexarArquivoLancamento).
 */
export const lancamentoSchema = z
  .object({
    competencia: z
      .string({ error: "Selecione a competência." })
      .regex(/^\d{4}-(0[1-9]|1[0-2])-01$/, "Competência inválida."),
    servico_id: idOpcional("Serviço inválido."),
    tipo: tipoDespesa,
    /** Nome principal; vem do serviço ou, no avulso, é digitado. */
    fornecedor: textoObrigatorio("o fornecedor", 150),
    descricao: textoOpcional(150),
    loja_id: idOpcional("Filial inválida."),
    /** À vista: vencimento opcional e pode ser "Pago via Onfly". A prazo: vencimento obrigatório. */
    modalidade_pagamento: z
      .enum(MODALIDADES_PAGAMENTO, { error: "Selecione a modalidade de pagamento." })
      .default("a_prazo"),
    vencimento: dataOpcional,
    pago_onfly: z.boolean().default(false),
    /** Usuário do sistema que pagou pela Onfly (obrigatório com pago_onfly). */
    onfly_pago_por: idOpcional("Usuário inválido."),
    valor: valorEmReais("O valor não pode ser negativo.").pipe(
      z.number({ error: "Informe o valor." }),
    ),
    situacao: z.enum(SITUACOES_PAGAMENTO, { error: "Situação inválida." }).default("solicitado_compras"),
    data_pagamento: dataPagamento,
    id_aprovacao: textoOpcional(100),
    /** Select do formulário ("ok", "nao_ok", "") ou já convertido (boolean). */
    aprovacao_ok: z
      .union([z.enum(APROVACAO_OPCOES), z.boolean()], { error: "Aprovação inválida." })
      .nullish()
      .transform((v) =>
        v === true || v === "ok" ? true : v === false || v === "nao_ok" ? false : null,
      ),
    observacao: textoOpcional(1000),
  })
  .refine((d) => d.situacao !== "pago" || d.data_pagamento !== null, {
    message: MENSAGEM_DATA_PAGAMENTO,
    path: ["data_pagamento"],
  })
  .refine((d) => d.modalidade_pagamento !== "a_prazo" || d.vencimento !== null, {
    message: "Informe o vencimento (obrigatório a prazo).",
    path: ["vencimento"],
  })
  .refine((d) => !d.pago_onfly || d.modalidade_pagamento === "a_vista", {
    message: "Só lançamentos à vista podem ser pagos via Onfly.",
    path: ["pago_onfly"],
  })
  // Onfly: o lançamento é feito depois do pagamento (cancelado continua possível).
  .refine((d) => !d.pago_onfly || d.situacao === "pago" || d.situacao === "cancelado", {
    message: "Lançamento pago via Onfly fica com a situação Pago.",
    path: ["situacao"],
  })
  .refine((d) => !d.pago_onfly || d.onfly_pago_por !== null, {
    message: "Informe quem pagou pela Onfly.",
    path: ["onfly_pago_por"],
  })
  // Fora de "pago" a data some e, sem Onfly, quem pagou também (checks do banco).
  .transform((d) => ({
    ...d,
    data_pagamento: d.situacao === "pago" ? d.data_pagamento : null,
    onfly_pago_por: d.pago_onfly ? d.onfly_pago_por : null,
  }));

/** Mudança rápida de situação na linha do lançamento. */
/** Edição na linha da tabela: só o ID da aprovação (vazio = apagar). */
export const idAprovacaoLancamentoSchema = z.object({
  id_aprovacao: textoOpcional(100),
});

/** Clique na coluna Aprovação: alterna OK / Não OK. */
export const aprovacaoLancamentoSchema = z.object({
  aprovacao_ok: z.boolean({ error: "Aprovação inválida." }),
});

export const situacaoLancamentoSchema = z
  .object({
    situacao: z.enum(SITUACOES_PAGAMENTO, { error: "Situação inválida." }),
    data_pagamento: dataPagamento,
  })
  .refine((d) => d.situacao !== "pago" || d.data_pagamento !== null, {
    message: MENSAGEM_DATA_PAGAMENTO,
    path: ["data_pagamento"],
  })
  .transform((d) => (d.situacao === "pago" ? d : { ...d, data_pagamento: null }));

// ===========================================================================
// Atividades / Kanban (migration 017)
// ===========================================================================

const corKanban = z.enum(CORES_KANBAN, { error: "Escolha uma cor." });

/** Coluna do quadro (criar, renomear, trocar a cor). */
export const colunaKanbanSchema = z.object({
  nome: textoObrigatorio("o nome da coluna", 60),
  cor: corKanban,
});

/** Categoria (etiqueta) das atividades. */
export const categoriaKanbanSchema = z.object({
  nome: textoObrigatorio("o nome da categoria", 40),
  cor: corKanban,
  ativa: z.boolean().default(true),
});

/** Atividade (cartão). A posição é definida pelas funções do banco. */
/** A descrição virou comentários (migration 022). */
export const atividadeSchema = z.object({
  titulo: textoObrigatorio("o título", 200),
  prioridade: z
    .enum(PRIORIDADES_ATIVIDADE, { error: "Prioridade inválida." })
    .default("media"),
  coluna_id: idObrigatorio("Selecione a coluna."),
  categorias: z
    .array(z.uuid("Categoria inválida."))
    .max(20, "Use no máximo 20 categorias.")
    .default([]),
  responsavel_id: idOpcional("Responsável inválido."),
  prazo: dataOpcional,
});

/** Imagens do comentário, já no bucket "atividades" ({atividade_id}/...). */
const anexosComentario = z
  .array(
    z.object({
      path: z.string().regex(REGEX_CAMINHO_IMAGEM, "Imagem inválida."),
      nome: z.string().trim().min(1).max(255),
    }),
  )
  .max(20, "Envie no máximo 20 imagens por comentário.")
  .default([]);

export const comentarioSchema = z.object({
  atividade_id: idObrigatorio("Atividade inválida."),
  texto: textoOpcional(5000),
  anexos: anexosComentario,
});

export const edicaoComentarioSchema = z.object({
  comentario_id: idObrigatorio("Comentário inválido."),
  texto: textoOpcional(5000),
  anexos_novos: anexosComentario,
  anexos_removidos: z.array(z.uuid("Imagem inválida.")).max(20).default([]),
});

// Tipos de entrada (formulário) e saída (já normalizada para o banco).
export type ComentarioInput = z.input<typeof comentarioSchema>;
export type EdicaoComentarioInput = z.input<typeof edicaoComentarioSchema>;
export type ColunaKanbanFormInput = z.input<typeof colunaKanbanSchema>;
export type CategoriaKanbanFormInput = z.input<typeof categoriaKanbanSchema>;
export type CategoriaKanbanFormData = z.output<typeof categoriaKanbanSchema>;
export type AtividadeFormInput = z.input<typeof atividadeSchema>;
export type AtividadeFormData = z.output<typeof atividadeSchema>;
export type ServicoFinanceiroFormInput = z.input<typeof servicoFinanceiroSchema>;
export type ServicoFinanceiroFormData = z.output<typeof servicoFinanceiroSchema>;
export type LancamentoFormInput = z.input<typeof lancamentoSchema>;
export type LancamentoFormData = z.output<typeof lancamentoSchema>;
export type SituacaoLancamentoInput = z.input<typeof situacaoLancamentoSchema>;
export type LojaFormInput = z.input<typeof lojaSchema>;
export type LojaFormData = z.output<typeof lojaSchema>;
export type ColaboradorFormInput = z.input<typeof colaboradorSchema>;
export type ColaboradorFormData = z.output<typeof colaboradorSchema>;
export type NotebookFormInput = z.input<typeof notebookSchema>;
export type NotebookFormData = z.output<typeof notebookSchema>;
export type TelefoneFormInput = z.input<typeof telefoneSchema>;
export type TelefoneFormData = z.output<typeof telefoneSchema>;
export type MonitorFormInput = z.input<typeof monitorSchema>;
export type MonitorFormData = z.output<typeof monitorSchema>;
export type InfraestruturaFormInput = z.input<typeof infraestruturaSchema>;
export type InfraestruturaFormData = z.output<typeof infraestruturaSchema>;
export type DispositivoFormInput = z.input<typeof dispositivoSchema>;
export type DispositivoFormData = z.output<typeof dispositivoSchema>;
export type VinculoFormInput = z.input<typeof vinculoSchema>;
export type VinculoFormData = z.output<typeof vinculoSchema>;
export type ServicoFormInput = z.input<typeof servicoSchema>;
export type ServicoFormData = z.output<typeof servicoSchema>;
export type DevolucaoFormInput = z.input<typeof devolucaoSchema>;
export type DevolucaoFormData = z.output<typeof devolucaoSchema>;
export type BaixaInput = z.input<typeof baixaSchema>;
export type ImagensDispositivoInput = z.input<typeof imagensDispositivoSchema>;

/* ===========================================================================
 * Testes simples (exemplos conferidos manualmente)
 * ===========================================================================
 *
 * somenteDigitos("529.982.247-25")        // "52998224725"
 * somenteDigitos("35-209900-176148-1")    // "352099001761481"
 *
 * --- CPF ---
 * validarCPF("529.982.247-25")            // true  (com máscara)
 * validarCPF("52998224725")               // true  (só dígitos)
 * validarCPF("111.444.777-35")            // true
 * validarCPF("529.982.247-24")            // false (dígito verificador errado)
 * validarCPF("111.111.111-11")            // false (dígitos repetidos)
 * validarCPF("1234567890")                // false (10 dígitos)
 * validarCPF("")                          // false
 *
 * formatarCPF("52998224725")              // "529.982.247-25"
 * formatarCPF("529.982.247-25")           // "529.982.247-25"
 * formatarCPF("123")                      // "123" (inalterado)
 *
 * mascararCPF("12345678909")              // "***.456.789-**"
 * mascararCPF("123")                      // "***.***.***-**"
 *
 * formatarCPFDigitando("529")             // "529"
 * formatarCPFDigitando("5299822")         // "529.982.2"
 * formatarCPFDigitando("529982247251234") // "529.982.247-25" (corta em 11)
 *
 * --- IMEI ---
 * validarIMEI("490154203237518")          // true
 * validarIMEI("35-209900-176148-1")       // true  (com máscara)
 * validarIMEI("490154203237519")          // false (Luhn falha)
 * validarIMEI("49015420323751")           // false (14 dígitos)
 * validarIMEI("4901542032375180")         // false (16 dígitos)
 *
 * formatarIMEI("352099001761481")         // "35-209900-176148-1"
 * formatarIMEI("12345")                   // "12345" (inalterado)
 *
 * formatarIMEIDigitando("35")             // "35"
 * formatarIMEIDigitando("35209900")       // "35-209900"
 * formatarIMEIDigitando("3520990017614819") // "35-209900-176148-1" (corta em 15)
 *
 * --- Linha ---
 * formatarLinha("63999991234")            // "(63) 99999-1234"
 * formatarLinha("6332151234")             // "(63) 3215-1234"
 * formatarLinhaDigitando("6399")          // "(63) 99"
 * formatarLinhaDigitando("639999912345")  // "(63) 99999-1234" (corta em 11)
 *
 * --- Schemas ---
 * lojaSchema.parse({ nome: " Filial Gurupi ", cidade: "" })
 *   // { nome: "Filial Gurupi", cidade: null, ativo: true }
 * lojaSchema.safeParse({ nome: "" }).success                    // false
 *
 * colaboradorSchema.parse({
 *   nome: "Maria Souza", loja_id: "0b6e7c1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b",
 *   cpf: "529.982.247-25", email: " Maria@Empresa.com ",
 * })
 *   // { ..., cargo: null, cpf: "52998224725", email: "maria@empresa.com", ativo: true }
 * colaboradorSchema.parse({ ...mesmo, cargo: "  Analista de T.I.  " }).cargo  // "Analista de T.I."
 * colaboradorSchema.parse({ ...mesmo, cargo: "   " }).cargo                   // null
 * colaboradorSchema.safeParse({ ...mesmo, cpf: "111.111.111-11" }).success  // false
 * colaboradorSchema.safeParse({ ...mesmo, email: "maria@" }).success        // false
 * colaboradorSchema.parse({ ...mesmo, cpf: "", email: "  " })              // { ..., cpf: null, email: null }
 *
 * notebookSchema.parse({ tipo: "notebook", marca: "Dell", modelo: "Latitude 5440", serial_number: "ABC123" })
 *   // { ..., status: "disponivel", observacao: null }
 * notebookSchema.safeParse({ tipo: "notebook", marca: "Dell", modelo: "X", serial_number: "" }).success  // false
 * notebookSchema.safeParse({ ...valido, status: "em_uso" }).success        // false
 *
 * telefoneSchema.parse({ tipo: "telefone", marca: "Samsung", modelo: "A15", imei1: "35-209900-176148-1", imei2: "" })
 *   // { ..., imei1: "352099001761481", imei2: null, serial_number: null }
 * telefoneSchema.safeParse({ ...valido, imei1: "490154203237519" }).success           // false (Luhn)
 * telefoneSchema.safeParse({ ...valido, imei2: "352099001761481" }).success           // false (igual ao IMEI 1)
 *
 * vinculoSchema.parse({ dispositivo_id: "<uuid>", colaborador_id: "<uuid>" })
 *   // { ..., termo_path: null, observacao: null }
 * vinculoSchema.safeParse({ dispositivo_id: "", colaborador_id: "<uuid>" }).success   // false
 */
