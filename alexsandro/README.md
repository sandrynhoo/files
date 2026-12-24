# Site pessoal: Alexsandro Filho

Página com o seu nome e as suas mídias sociais: **Esportes**, **IRL** e **Tech**, cada um com Instagram, TikTok e YouTube. É feito só em HTML, CSS e JavaScript: não precisa de banco de dados.

## Como editar

Tudo o que aparece no site fica em **`js/config.js`**:

- **Nome e título** (o título aparece em minúsculas embaixo do nome)
- **Foto:** coloque o arquivo na pasta `img/` (por exemplo `img/foto.jpg`) e escreva `foto: 'img/foto.jpg'`. Sem foto, aparecem as iniciais.
- **Perfis:** em cada canal, preencha `instagram`, `tiktok` e `youtube`. Pode ser só o `@perfil` ou o link completo. O que ficar vazio aparece como "em breve".
- **Canais:** a ordem da lista é a ordem do site. Dá para trocar o nome e a cor de cada um.
- **Sobre:** em `sobre`, cada item da lista é um parágrafo. Em `destaques` ficam os quadradinhos ao lado do texto.

## Colocar no ar com o domínio alexsandrofilho.com

1. Compre o domínio (`.com` em sites como Registro.br, GoDaddy ou Hostinger; `.com.br` no Registro.br).
2. Entre em https://app.netlify.com/drop e arraste a pasta `alexsandro`. O site já fica no ar com um endereço `.netlify.app`.
3. No Netlify, abra **Domain management → Add a domain** e digite o seu domínio. O Netlify mostra o que configurar no DNS do lugar onde você comprou. O cadeado (HTTPS) é ativado sozinho.
