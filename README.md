# Ilé Odò Àlasán — Livro da casa

App instalável (PWA) para a gestão da casa: filhos, mensalidades, caixa, agenda, búzios, estoque e festas.
React + Vite + Tailwind no front, Supabase (Postgres, Auth) no back, hospedagem no Cloudflare Pages. Custo: R$ 0.

Esta é a **fase 0**: login, papéis, configurações, navegação e as rotinas de backup e ping. As abas aparecem, mas mostram "chega na fase N".

---

## 1. Rodar na sua máquina

Precisa de Node 20 ou mais novo.

```bash
cp .env.example .env        # preencha com a URL e a chave do Supabase (passo 2.1)
npm install
npm run dev                 # abre em http://localhost:5173
```

## 2. Configurar o Supabase (uma vez)

### 2.1 Pegar a URL e a chave
Painel do projeto → **Project Settings → API**. Copie:
- **Project URL** → `VITE_SUPABASE_URL`
- chave **publishable** (`sb_publishable_…`) ou **anon** → `VITE_SUPABASE_KEY`

Nunca use a chave `secret` / `service_role` no app.

### 2.2 Criar as tabelas

```bash
npx supabase login
npx supabase init           # só na primeira vez; responda "N" às perguntas
npx supabase link --project-ref SEU_PROJECT_REF   # o trecho da URL antes de .supabase.co
npx supabase db push        # aplica supabase/migrations
```

Isso cria `perfis`, `config` (com os valores iniciais do painel) e as regras de acesso (RLS).

### 2.3 Login por código (não por link)
No iPhone, o link mágico abre no Safari e não no app instalado. Por isso o login usa um **código de 6 dígitos**.

**Authentication → Emails → Templates → Magic Link**. Troque o assunto e o corpo por:

- Assunto: `Seu código de acesso — Ilé Odò Àlasán`
- Corpo:
  ```html
  <h2>Axé!</h2>
  <p>Seu código para entrar no livro da casa é:</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
  <p>Ele vale por alguns minutos. Se não foi você, ignore este e-mail.</p>
  ```

### 2.4 Só entra quem for convidado
- **Authentication → Sign In / Providers → Email**: desligue **Allow new users to sign up**.
- Para liberar alguém: **Authentication → Users → Add user → Send invitation**, com o e-mail da pessoa. Ela não precisa clicar no link do convite: basta abrir o app e pedir o código.

O servidor de e-mail grátis do Supabase envia poucos e-mails por hora. Para menos de 50 pessoas costuma bastar. Se começar a falhar, configure um SMTP próprio (por exemplo, o plano grátis do Resend) em **Authentication → Emails → SMTP Settings**.

### 2.5 Definir a Iyá e você
Todo usuário novo entra como **membro**. Depois de convidar, rode no **SQL Editor**:

```sql
update public.perfis set papel = 'iya'   where email = 'email-da-iya@exemplo.com';
update public.perfis set papel = 'admin' where email = 'seu-email@exemplo.com';
```

Daqui para a frente, só a Iyá muda papéis (pela tela que chega na fase 1, ou por este SQL).

## 3. Publicar no Cloudflare Pages

1. Suba este código para o repositório `ile-odo-alasan` no GitHub.
2. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → escolha o repositório.
3. Build:
   - Framework preset: **React (Vite)**
   - Build command: `npm run build`
   - Output directory: `dist`
4. **Environment variables**: `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY` (os mesmos do `.env`).
5. Depois do primeiro deploy, copie o endereço (`….pages.dev`) e cole em Supabase → **Authentication → URL Configuration → Site URL**.

Cada `git push` na branch principal publica sozinho.

## 4. Backup semanal e ping

### 4.1 Chave de criptografia (na sua máquina)
Instale o [age](https://github.com/FiloSottile/age) (`brew install age`, `sudo apt install age` ou `scoop install age`) e gere a chave:

```bash
age-keygen -o chave-backup-ile.txt
```

- A linha `# public key: age1…` é a **chave pública** → vai para o GitHub.
- O arquivo `chave-backup-ile.txt` é a **chave privada**. Sem ele, nenhum backup abre. Guarde duas cópias fora do GitHub: uma com você, outra com a Iyá (pendrive ou gerenciador de senhas).

### 4.2 Repositório de backups
Crie o repositório privado `ile-odo-alasan-backups` **com um README**, para que ele não fique vazio.

Crie um token: GitHub → **Settings → Developer settings → Fine-grained tokens** → acesso só a `ile-odo-alasan-backups`, permissão **Contents: Read and write**.

### 4.3 Segredos e variáveis do repositório do código
`ile-odo-alasan` → **Settings → Secrets and variables → Actions**.

| Tipo | Nome | Valor |
| --- | --- | --- |
| Secret | `SUPABASE_DB_URL` | Supabase → **Connect → Session pooler** (troque `[YOUR-PASSWORD]` pela senha do banco) |
| Secret | `SUPABASE_KEY` | A mesma chave publishable/anon do app |
| Secret | `AGE_RECIPIENT` | A chave pública `age1…` |
| Secret | `BACKUP_REPO_TOKEN` | O token do passo 4.2 |
| Variable | `SUPABASE_URL` | A Project URL |
| Variable | `BACKUP_REPO` | `seu-usuario/ile-odo-alasan-backups` |

Use o **Session pooler**: a conexão direta do Supabase é só IPv6, e os runners do GitHub não alcançam IPv6.

### 4.4 Testar
Aba **Actions** → rode **Backup semanal** e **Ping no Supabase** com **Run workflow**. O backup deve aparecer em `ile-odo-alasan-backups/<ano>/`.

### 4.5 Abrir um backup

```bash
age -d -i chave-backup-ile.txt backup-AAAA-MM-DD.sql.gz.age | gunzip > backup.sql
```

Para restaurar num projeto Supabase novo: aplique as migrações (`supabase db push`) e importe os dados com `psql`. Faça um teste de restauração por trimestre num projeto descartável.

## 5. Ícones
`public/icons/icon-192.png` e `icon-512.png` são provisórios. Troque pelo selo da casa nesses dois tamanhos, com os mesmos nomes.

## 6. Fase 0 pronta quando…
- [ ] A Iyá instala o app no celular (Safari → Compartilhar → Adicionar à Tela de Início; no Android, o Chrome oferece "Instalar").
- [ ] Ela entra com o código do e-mail e vê "Iyá (dona da casa)" na tela Início.
- [ ] A engrenagem do topo abre as Configurações, e ela salva um valor novo.
- [ ] Um administrador vê as abas, mas não vê a engrenagem. Um membro vê só o aviso do mural.
- [ ] O backup e o ping rodaram com sucesso pela aba Actions.

## Estrutura

```
src/
  App.tsx              navegação e controle por papel
  lib/                 supabase.ts, auth.tsx (sessão + perfil), config.ts (parâmetros do painel)
  componentes/         ui.tsx (Card, Botao, Campo…), Cabecalho, NavInferior
  telas/               Login, Inicio, Configuracoes, EmBreve
supabase/migrations/   SQL versionado (tabelas + RLS)
.github/workflows/     backup.yml, ping.yml
```
