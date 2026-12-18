-- Fase 0: perfis, papéis, configuração e RLS.

-- Papéis -------------------------------------------------------------------
create type public.papel as enum ('iya', 'admin', 'membro');

create table public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  nome       text,
  papel      public.papel not null default 'membro',
  filho_id   uuid,                                   -- liga ao cadastro de filhos (fase 1)
  criado_em  timestamptz not null default now()
);

-- Funções usadas pelas políticas. security definer evita recursão no RLS de perfis.
create or replace function public.meu_papel()
returns public.papel
language sql stable security definer set search_path = public
as $$ select papel from public.perfis where id = auth.uid() $$;

create or replace function public.eh_iya()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.meu_papel() = 'iya', false) $$;

create or replace function public.eh_equipe()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.meu_papel() in ('iya', 'admin'), false) $$;

-- Todo usuário novo vira membro. A Iyá é definida à mão uma vez (veja o README).
create or replace function public.novo_usuario()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.perfis (id, email) values (new.id, new.email);
  return new;
end
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.novo_usuario();

alter table public.perfis enable row level security;

create policy "cada um le o seu; equipe le todos"
  on public.perfis for select to authenticated
  using (id = auth.uid() or public.eh_equipe());

create policy "so a iya altera perfis"
  on public.perfis for update to authenticated
  using (public.eh_iya()) with check (public.eh_iya());

-- Configuração (painel de administração) ----------------------------------
create table public.config (
  id             boolean primary key default true check (id),   -- garante uma linha só
  parametros     jsonb not null,
  atualizado_em  timestamptz not null default now()
);

alter table public.config enable row level security;

create policy "logados leem a config"
  on public.config for select to authenticated
  using (true);

create policy "so a iya altera a config"
  on public.config for update to authenticated
  using (public.eh_iya()) with check (public.eh_iya());

create or replace function public.tocar_atualizado_em()
returns trigger language plpgsql as $$
begin new.atualizado_em = now(); return new; end $$;

create trigger config_atualizado_em
  before update on public.config
  for each row execute function public.tocar_atualizado_em();

-- Valores iniciais: os da seção "Painel de administração" do documento.
insert into public.config (parametros) values ($json$
{
  "casa": {
    "razao_social": "",
    "cnpj": "",
    "cidade": "Florianópolis",
    "responsavel": "",
    "cargo_responsavel": "Iyalorixá"
  },
  "financas": {
    "mensalidade_minima": 150,
    "excedente_vira_doacao": true,
    "saldo_inicial": 0,
    "meses_projecao": 12,
    "categorias_gasto": ["Material de função", "Animais", "Comida", "Bebidas", "Velas e ervas", "Luz, água e gás", "Aluguel", "Manutenção da casa", "Transporte", "Outros"]
  },
  "buzios": {
    "valor_consulta": 350,
    "entra_no_caixa": true,
    "desconto_indicacao": { "ativo": false, "tipo": "valor", "valor": 0, "vale_em": ["jogo"] }
  },
  "festas": {
    "tipos": ["Ajodún", "Xirê / Festejo", "Olubajé", "Águas de Oxalá", "Fogueira de Xangô", "Presente de Iemanjá", "Saída de iaô", "Obrigação", "Outro"],
    "tarefas_por_tipo": {
      "padrao": [
        { "tarefa": "Confirmar a data com o zelador(a)", "prazo_dias": null },
        { "tarefa": "Fazer a lista de material e comprar", "prazo_dias": null },
        { "tarefa": "Comidas de santo", "prazo_dias": null },
        { "tarefa": "Comida e bebida dos convidados", "prazo_dias": null },
        { "tarefa": "Roupas e fios de contas", "prazo_dias": null },
        { "tarefa": "Arrumar e enfeitar o barracão", "prazo_dias": null },
        { "tarefa": "Convidar as casas amigas", "prazo_dias": null },
        { "tarefa": "Organizar quem fica em cada função", "prazo_dias": null }
      ]
    }
  },
  "estoque": {
    "motivos_saida": ["Festa", "Função", "Ebó", "Obrigação", "Uso da casa", "Outro"],
    "categorias": ["Velas", "Bebidas", "Grãos e farinhas", "Ervas e folhas", "Frutas", "Louças e quartinhas", "Tecidos e roupas", "Fios e contas", "Defumação", "Limpeza", "Móveis e utensílios", "Outros"],
    "unidades": ["un", "kg", "g", "L", "ml", "pct", "cx", "dz", "m", "maço"]
  },
  "filhos": {
    "cargos": ["Abiã", "Iaô", "Ebomi", "Ogã", "Ekedi", "Iyalorixá", "Babalorixá", "Iyá Egbé", "Babá Egbé", "Iyakekerê", "Babakekerê"],
    "tipos_registro": ["Deká", "Cargo recebido", "Obrigação", "Bori", "Ebó", "Outro"],
    "campos_extras": []
  },
  "mural": {
    "comunicados": true,
    "agenda": true,
    "aniversarios": true,
    "manual": true,
    "membro_ve_mensalidades": false
  },
  "atelie": {
    "campos_opcionais": ["foto", "tecido_cor", "tamanhos", "orixa_uso", "custo"],
    "entra_no_caixa": false,
    "situacoes": ["Encomendada", "Em produção", "Pronta", "Entregue"]
  }
}
$json$::jsonb);
