# Site pessoal: Alexsandro Filho

Página de apresentação com os três canais (Esporte, Tecnologia e Fitness), cada um com Instagram, TikTok e YouTube. Também tem espaço para cursos e produtos e uma área "Trabalhe comigo". É feito só em HTML, CSS e JavaScript: não precisa de banco de dados.

## Como editar

Tudo o que aparece no site fica em **`js/config.js`**:

- **Nome, título e bio**
- **Foto:** coloque o arquivo na pasta `img/` (por exemplo `img/foto.jpg`) e escreva `foto: 'img/foto.jpg'`. Sem foto, aparecem as iniciais.
- **Perfis:** em cada canal, preencha `instagram`, `tiktok` e `youtube`. Pode ser só o `@perfil` ou o link completo. O que ficar vazio aparece como "em breve".
- **Contato:** `email` e `whatsapp` (com DDI e DDD, ex.: `5581999999999`).
- **Cursos e produtos:** quando um produto tiver página de venda, coloque o link em `link` e aparece o botão "Quero conhecer".
- **Serviços:** a lista de "Trabalhe comigo".

## Colocar no ar com o domínio alexsandrofilho.com

1. Compre o domínio (`.com` em sites como Registro.br, GoDaddy ou Hostinger; `.com.br` no Registro.br).
2. Entre em https://app.netlify.com/drop e arraste a pasta `alexsandro`. O site já fica no ar com um endereço `.netlify.app`.
3. No Netlify, abra **Domain management → Add a domain** e digite o seu domínio. O Netlify mostra o que configurar no DNS do lugar onde você comprou. O cadeado (HTTPS) é ativado sozinho.
