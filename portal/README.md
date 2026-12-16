# Portal de notícias (estilo WordPress)

Um site de matérias com **painel de redação** parecido com o WordPress. É feito só em HTML, CSS e JavaScript, sem servidor e sem instalação.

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
- Páginas de editoria (Cidade, Política, Esportes, Polícia, Economia, Cultura, Saúde), com paginação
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
- **Configurações:** nome do site, slogan, redes sociais, e backup para exportar e importar as matérias em `.json`

## Importante: onde ficam as matérias

As matérias ficam salvas no **navegador** (localStorage). Isso quer dizer que:

- Só aparecem no computador e no navegador onde foram escritas
- Limpar os dados do navegador apaga as matérias, então use **Exportar backup** com frequência

Para um site no ar, em que várias pessoas escrevem e todo mundo lê, é preciso ligar o painel a um banco de dados ou backend, como Firebase, Supabase ou uma API própria. As funções de dados estão todas em `js/store.js`, para facilitar essa troca.

## Personalizar

- **Cores:** variáveis no topo de `css/style.css` (`--primaria`, `--destaque`...)
- **Editorias:** lista `CATEGORIAS` em `js/store.js`
- **Nome e slogan:** pelo painel, em Configurações
