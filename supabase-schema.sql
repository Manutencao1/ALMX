-- Rode este script UMA vez em: Supabase > SQL Editor > New query > Run
-- Cria uma tabela para cada assunto do sistema. Pode abrir cada uma em Table Editor.
drop table if exists public.registros;
create table if not exists public.usuarios(
  chave text primary key, ordem int not null default 0,
  nome text, perfil text, online int,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.equipamentos(
  chave text primary key, ordem int not null default 0,
  codigo text, nome text, situacao text, setor text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.ordens_servico(
  chave text primary key, ordem int not null default 0,
  numero text, equipamento text, tipo text, prioridade text, tecnico text, status text, descricao text, aberta_em text, concluida_em text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.preventivas(
  chave text primary key, ordem int not null default 0,
  equipamento text, tarefa text, frequencia text, proxima text, progresso int,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.compras(
  chave text primary key, ordem int not null default 0,
  sc text, peca text, motivo text, etapa text, fornecedor text, prazo text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.pedidos_peca(
  chave text primary key, ordem int not null default 0,
  numero text, peca text, equipamento text, motivo text, quantidade int, tecnico text, situacao text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.fornecedores(
  chave text primary key, ordem int not null default 0,
  nome text, cidade text, telefone text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.pecas(
  chave text primary key, ordem int not null default 0,
  nome text, codigo text, estoque int, minimo int,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.enderecos(
  chave text primary key, ordem int not null default 0,
  rua text, nivel text, caixa text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.chat(
  chave text primary key, ordem int not null default 0,
  de text, para text, texto text, em text,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.estoque(
  chave text primary key, ordem int not null default 0,
  codigo text, nome text, equipamentos text, quantidade int, minimo int,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.locais_pecas(
  chave text primary key, ordem int not null default 0,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.fotos_pecas(
  chave text primary key, ordem int not null default 0,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.perfis_app(
  chave text primary key, ordem int not null default 0,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());
create table if not exists public.configuracoes(
  chave text primary key, ordem int not null default 0,
  dados jsonb not null, atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid());

-- Segurança: só usuários logados (a conta da empresa) leem e gravam; e tempo real ligado.
do $$ declare t text; begin
  foreach t in array array['usuarios','equipamentos','ordens_servico','preventivas','compras','pedidos_peca','fornecedores','pecas','enderecos','chat','estoque','locais_pecas','fotos_pecas','perfis_app','configuracoes'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists "equipe total" on public.%I',t);
    execute format('create policy "equipe total" on public.%I for all to authenticated using (true) with check (true)',t);
  end loop;
  foreach t in array array['usuarios','equipamentos','ordens_servico','preventivas','compras','pedidos_peca','fornecedores','pecas','enderecos','chat','locais_pecas','fotos_pecas','perfis_app','configuracoes'] loop
    begin execute format('alter publication supabase_realtime add table public.%I',t); exception when duplicate_object then null; end;
  end loop;
end $$;
-- Observações: usuarios, equipamentos, ordens_servico, preventivas, compras, pedidos_peca, fornecedores, pecas (sem equipamento),
-- enderecos e chat guardam um registro por linha. A tabela estoque é preenchida pelo app (consolidado de todas as peças).
