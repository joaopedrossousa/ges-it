-- =========================================================
-- GesIT — 032 Modalidade de pagamento (à vista / a prazo) e "Pago via Onfly"
-- =========================================================
-- - lancamentos.modalidade_pagamento (enum modalidade_pagamento):
--     'a_prazo' = vencimento obrigatório (todos os lançamentos existentes,
--                 que já têm vencimento, ficam assim)
--     'a_vista' = vencimento opcional
-- - lancamentos.pago_onfly: o pagamento foi feito pela Onfly. Só pode ser
--   marcado em lançamento à vista (check).
-- - vencimento passa a aceitar nulo (só à vista; check).
-- - vw_lancamentos: situacao_vencimento ganha 'sem_vencimento' (em aberto e
--   sem data de vencimento: antes cairia em 'a_vencer' por engano);
--   dias_para_vencer fica nulo nesses casos. Colunas novas no fim
--   (modalidade_pagamento, pago_onfly); "create or replace view" mantém
--   grants e o security_invoker.
-- - O resumo do Telegram (029) lê só 'vencido', 'hoje' e 'proximo': à vista
--   sem vencimento não entra nele (não há data para avisar).
--
-- Tudo em uma transação: se algo falhar, nada é aplicado.
-- (Enums NOVOS podem ser usados na mesma transação.)
begin;

-- ---------------------------------------------------------
-- 1. Enum e colunas novas
-- ---------------------------------------------------------
create type public.modalidade_pagamento as enum (
  'a_vista',  -- À vista
  'a_prazo'   -- A prazo
);

alter table public.lancamentos
  add column modalidade_pagamento public.modalidade_pagamento not null default 'a_prazo',
  add column pago_onfly boolean not null default false,
  alter column vencimento drop not null,
  -- A prazo exige vencimento.
  add constraint lancamentos_vencimento_a_prazo
    check (modalidade_pagamento = 'a_vista' or vencimento is not null),
  -- Onfly só em lançamento à vista.
  add constraint lancamentos_onfly_a_vista
    check (not pago_onfly or modalidade_pagamento = 'a_vista');

comment on column public.lancamentos.modalidade_pagamento is
  'À vista (vencimento opcional) ou a prazo (vencimento obrigatório).';
comment on column public.lancamentos.pago_onfly is
  'Pagamento feito pela Onfly. Só em lançamento à vista.';

-- O update de lancamentos é concedido por coluna (015/016): inclui as novas.
grant update (modalidade_pagamento, pago_onfly) on public.lancamentos to authenticated;

-- ---------------------------------------------------------
-- 2. View: mesmas colunas da 016 + modalidade_pagamento e pago_onfly no fim
--      'pago'           situação pago
--      'cancelado'      situação cancelado
--      'sem_vencimento' em aberto e sem vencimento (só à vista)
--      'vencido'        vencimento antes de hoje
--      'hoje'           vence hoje
--      'proximo'        vence em 1 a 5 dias
--      'a_vencer'       vence depois disso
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
       la.pago_onfly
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
-- 1) Existentes ficaram a prazo e sem Onfly (esperado: uma linha a_prazo / false)
-- select modalidade_pagamento, pago_onfly, count(*) from public.lancamentos group by 1, 2;
--
-- 2) Colunas novas liberadas para update (esperado: 2 linhas)
-- select column_name from information_schema.column_privileges
--  where table_schema = 'public' and table_name = 'lancamentos'
--    and grantee = 'authenticated' and privilege_type = 'UPDATE'
--    and column_name in ('modalidade_pagamento', 'pago_onfly');
--
-- 3) Situação do vencimento dos à vista
-- select vencimento, modalidade_pagamento, pago_onfly, situacao, situacao_vencimento
--   from public.vw_lancamentos where modalidade_pagamento = 'a_vista' limit 20;
