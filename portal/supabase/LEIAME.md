# Como ligar o portal ao banco de dados (Supabase)

Leva uns 10 minutos e o plano gratuito do Supabase basta para começar.
Depois disso, as matérias ficam salvas na internet: qualquer pessoa vê o site e só os editores cadastrados publicam.

## 1. Criar o projeto

1. Entre em https://supabase.com e crie uma conta (dá para entrar com o GitHub).
2. Clique em **New project**, dê um nome (ex.: `portal-noticias`), crie uma senha para o banco (guarde-a) e escolha a região **South America (São Paulo)**.
3. Espere o projeto ficar pronto (1 a 2 minutos).

## 2. Criar as tabelas

1. No menu da esquerda, abra **SQL Editor**, depois **New query**.
2. Copie **todo** o conteúdo do arquivo `schema.sql` (está nesta pasta), cole e clique em **Run**.
3. Deve aparecer "Success". Se rodar de novo, não tem problema.

## 3. Criar o seu usuário de editor

1. Vá em **Authentication**, depois **Users**, depois **Add user** e **Create new user**.
2. Informe seu e-mail e uma senha, e marque **Auto Confirm User**.
3. Volte ao **SQL Editor** e rode o comando abaixo, trocando pelo seu e-mail:

   ```sql
   insert into public.editores (email) values ('seu-email@exemplo.com');
   ```

   Só os e-mails dessa tabela conseguem publicar, editar ou excluir. Para outro repórter, crie o usuário dele (passo 3.1) e rode o `insert` com o e-mail dele.

4. (Recomendado) Em **Authentication**, depois **Sign In / Providers**, desligue **Allow new users to sign up**. Assim ninguém cria conta sozinho.

## 4. Ligar o site ao banco

1. No Supabase, abra **Project Settings**, depois **API** (ou **Data API**).
2. Copie a **Project URL** e a chave **anon public**.
3. Abra o arquivo `js/config.js` do portal e cole os dois valores:

   ```js
   window.PORTAL_CONFIG = {
     supabaseUrl: 'https://abcdefgh.supabase.co',
     supabaseAnonKey: 'eyJhbGciOi...',
   };
   ```

   ⚠️ Use a chave **anon public**. **Nunca** use a `service_role` (ela dá acesso total ao banco).

4. Abra `admin.html`, entre com o e-mail e a senha do passo 3, e pronto: o canto inferior do menu mostra 🟢 **Banco de dados on-line**.

## 5. Levar as matérias que você já escreveu (opcional)

Se você escreveu matérias no modo local antes de ligar o banco:

1. **Antes** de preencher o `config.js`, abra o painel, vá em **Configurações** e clique em **Exportar backup**.
2. Depois de ligar o banco, vá em **Configurações**, clique em **Importar backup** e escolha o arquivo.

Para começar com conteúdo de demonstração, use **Configurações**, depois **Adicionar matérias de exemplo**.

## 6. Colocar o site no ar

O portal é feito só de arquivos estáticos (HTML, CSS e JS), então dá para hospedar de graça em:

- **Netlify:** arraste a pasta `portal` em https://app.netlify.com/drop
- **GitHub Pages:** no repositório, vá em Settings, depois Pages, e escolha a branch e a pasta
- **Vercel** ou **Cloudflare Pages:** importe o repositório e defina a pasta `portal` como raiz

## Como a segurança funciona

| Quem | Pode |
|---|---|
| Visitante | Ler matérias **publicadas** com data já chegada e somar +1 visualização |
| Usuário logado que **não** está em `editores` | O mesmo que o visitante |
| Editor (e-mail na tabela `editores`) | Criar, editar, excluir, ver rascunhos e agendadas, enviar fotos e mudar as configurações |

As regras ficam no próprio banco (Row Level Security), não só no site. Por isso, mesmo quem mexer no código do navegador não consegue alterar nada sem ser editor.

As fotos enviadas pelo painel são reduzidas para no máximo 1600 px e ficam no bucket público `imagens` do Supabase Storage. O plano gratuito oferece 1 GB.
