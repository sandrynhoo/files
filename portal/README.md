# Portal de notícias (estilo WordPress)

Um site de matérias com **painel de redação** parecido com o WordPress. É feito só em HTML, CSS e JavaScript, e pode usar o **Supabase** como banco de dados.

## Como abrir

- **Site público:** abra `index.html`
- **Painel do redator:** abra `admin.html` ou clique em "Painel" no topo do site

Para testar localmente com URLs certinhas:

```bash
cd portal && python3 -m http.server 8000
```

Depois acesse http://localhost:8000.

## O que o site tem

- Página inicial com matéria principal em destaque, dois destaques secundários, "Últimas notícias" e blocos por editoria
- Faixa "Últimas" rolando no topo
- Editorias de esporte (Brasileirão, Seleção, Mercado da bola, Copas, Futebol mundial, Mais esportes, Resenha), com paginação
- Busca
- Página da matéria com título, linha fina, autor, data, tempo de leitura, foto com legenda, compartilhamento (WhatsApp, Facebook, X, copiar link), tags e "Leia também"
- Barra lateral com "Mais lidas", editorias e espaço de publicidade
- Layout responsivo para celular

## Painel (estilo WordPress)

- **Painel:** números gerais, rascunhos, matérias agendadas e mais lidas
- **Matérias:** lista com filtro por status, editoria e busca, e as ações editar, ver, duplicar e excluir
- **Editor:** título, linha fina, texto com negrito, itálico, intertítulos, citação, listas, links, imagens e vídeo do YouTube, além de modo HTML
  - Status (rascunho ou publicado) e data de publicação (uma data futura agenda a matéria)
  - "Destaque na página inicial"
  - Editoria, imagem destacada (upload ou URL) com legenda, autor e tags
  - Pré-visualização, Ctrl+S para salvar, e colagem do Word ou de outros sites sem a formatação suja
- **🤖 Pautas IA:** a IA pesquisa as notícias de esporte do dia, sugere pautas e escreve a matéria com as fontes. Um clique publica, ou você abre no editor para revisar. Precisa do banco ligado e da chave do Claude (passo 7 de `supabase/LEIAME.md`)
- **Configurações:** nome do site, slogan, redes sociais, e backup para exportar e importar as matérias em `.json`

## Onde ficam as matérias: dois modos

| Modo | Quando | Onde salva |
|---|---|---|
| 🟡 **Local** | `js/config.js` em branco (padrão) | No navegador. Bom para testar, mas ninguém mais vê |
| 🟢 **Banco de dados** | `js/config.js` preenchido | No **Supabase**, com login de editores e fotos na nuvem. É o modo para o site no ar |

Para ligar o banco de dados, siga o passo a passo em **[`supabase/LEIAME.md`](supabase/LEIAME.md)**. Leva uns 10 minutos e o plano gratuito basta.

No modo banco de dados:
- O painel pede **login** (e-mail e senha), e só e-mails cadastrados na tabela `editores` conseguem publicar
- Rascunhos e matérias agendadas ficam invisíveis para os leitores, inclusive pelo link direto
- As fotos enviadas são reduzidas e guardadas no Supabase Storage
- A busca é feita direto no banco (título, linha fina e texto)

### Estrutura dos arquivos

```
portal/
├── index.html          site público
├── admin.html          painel do redator
├── css/                estilos
├── js/config.js        ← dados de conexão com o Supabase
├── js/store.js         camada de dados (modo local e modo banco)
├── js/site.js          páginas do site
├── js/admin.js         painel
├── js/vendor/          biblioteca do Supabase (supabase-js 2.120.1)
└── supabase/
    ├── schema.sql      tabelas, permissões e armazenamento de fotos
    └── LEIAME.md       passo a passo de configuração
```

## Personalizar

- **Cores:** variáveis no topo de `css/style.css` (`--primaria`, `--destaque`...)
- **Editorias:** lista `CATEGORIAS` em `js/store.js`
- **Nome e slogan:** pelo painel, em Configurações
