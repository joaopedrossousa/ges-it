-- =========================================================
-- GesIT — 033 Onfly: lançamento já pago e "Pago por"
-- =========================================================
-- Rode depois da 032.
-- - O lançamento Onfly é feito depois do pagamento: com pago_onfly, a
--   situação só pode ser 'pago' (ou 'cancelado', para poder cancelar).
--   Os já marcados antes desta migration passam a 'pago' (data do
--   pagamento = a do lançamento, se faltar).
-- - lancamentos.onfly_pago_por: usuário do sistema (auth.users) que pagou
--   pela Onfly. Obrigatório se e só se pago_onfly. Os já marcados recebem
--   quem criou o lançamento (criado_por).
-- - vw_lancamentos: onfly_pago_por no fim ("create or replace view" mantém
--   grants e o security_invoker).
--
-- As atualizações de dados entram na auditoria como "Sistema (fora do app)".
-- Tudo em uma transação: se algo falhar, nada é aplicado.
begin;

-- ---------------------------------------------------------
-- 1. Coluna nova e ajuste dos que já são Onfly
-- ---------------------------------------------------------
alter table public.lancamentos
  add column onfly_pago_por uuid references auth.users (id);

update public.lancamentos
   set situacao       = 'pago',
       data_pagamento = coalesce(data_pagamento, (created_at at time zone 'America/Araguaina')::date)
 where pago_onfly and situacao not in ('pago', 'cancelado');

update public.lancamentos
   set onfly_pago_por = criado_por
 where pago_onfly and onfly_pago_por is null;

-- Onfly sem autor conhecido (não deveria existir): desmarca para a check passar.
update public.lancamentos
   set pago_onfly = false
 where pago_onfly and onfly_pago_por is null;

alter table public.lancamentos
  -- Onfly: o lançamento é feito depois do pagamento.
  add constraint lancamentos_onfly_pago
    check (not pago_onfly or situacao in ('pago', 'cancelado')),
  -- Quem pagou pela Onfly: só (e sempre) com Onfly.
  add constraint lancamentos_onfly_pago_por
    check (pago_onfly = (onfly_pago_por is not null));

comment on column public.lancamentos.onfly_pago_por is
  'Usuário do sistema que pagou pela Onfly (obrigatório com pago_onfly).';

create index idx_lancamentos_onfly_pago_por on public.lancamentos (onfly_pago_por)
  where onfly_pago_por is not null;

-- O update de lancamentos é concedido por coluna (015/016/032): inclui a nova.
grant update (onfly_pago_por) on public.lancamentos to authenticated;

-- ---------------------------------------------------------
-- 2. View: mesmas colunas da 032 + onfly_pago_por no fim
-- ---------------------------------------------------------
create or replace view public.vw_lancamentos with (security_invoker = true) as
select la.id,
       la.competencia,
       la.servico_id,
       la.tipo,
       la.descricao,
       la.loja_id,
       la.vencimento,
       la.valor,
       la.situacao,
       la.id_aprovacao,
       la.aprovacao_ok,
       la.data_pagamento,
       la.observacao,
       la.anexo_path,
       la.criado_por,
       la.created_at,
       la.updated_at,
       lo.nome          as loja_nome,
       lo.cidade        as loja_cidade,
       s.descricao      as servico_descricao,
       s.fornecedor     as servico_fornecedor,
       s.identificador  as servico_identificador,
       case
         when la.situacao = 'pago'        then 'pago'
         when la.situacao = 'cancelado'   then 'cancelado'
         when la.vencimento is null       then 'sem_vencimento'
         when la.vencimento < h.hoje      then 'vencido'
         when la.vencimento = h.hoje      then 'hoje'
         when la.vencimento <= h.hoje + 5 then 'proximo'
         else 'a_vencer'
       end as situacao_vencimento,
       la.fornecedor,
       (la.vencimento - h.hoje) as dias_para_vencer,
       la.modalidade_pagamento,
       la.pago_onfly,
       la.onfly_pago_por
from public.lancamentos la
cross join lateral (
  select (now() at time zone 'America/Araguaina')::date as hoje
) h
left join public.lojas lo               on lo.id = la.loja_id
left join public.servicos_financeiros s on s.id = la.servico_id;

commit;

-- ---------------------------------------------------------
-- Conferências (opcional, rode depois)
-- ---------------------------------------------------------
-- 1) Onfly sempre pago/cancelado e com quem pagou (esperado: 0)
-- select count(*) from public.lancamentos
--  where pago_onfly and (situacao not in ('pago', 'cancelado') or onfly_pago_por is null);
--
-- 2) Coluna nova liberada para update (esperado: 1 linha)
-- select column_name from information_schema.column_privileges
--  where table_schema = 'public' and table_name = 'lancamentos'
--    and grantee = 'authenticated' and privilege_type = 'UPDATE'
--    and column_name = 'onfly_pago_por';
