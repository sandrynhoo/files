/* =========================================================
   TUDO o que aparece no site é editado AQUI.
   - Nos perfis, pode colocar só o @ (ex.: '@alexsandrofilho')
     ou o link completo. Deixou vazio = aparece "em breve".
   - Para trocar a foto, coloque o arquivo em img/ e escreva
     o nome em "foto" (ex.: 'img/foto.jpg').
   ========================================================= */
window.SITE = {
  nome: 'Alexsandro Filho',
  titulo: 'digital creator',
  rodape: 'ASTROTURFING',   // texto depois do nome no rodapé (vazio = não aparece)
  foto: 'img/foto.jpg',

  // Os perfis, na ordem em que aparecem
  canais: [
    {
      nome: 'Esportes',
      cor: '#2f6bff',
      instagram: '@oalexsandrofilho', tiktok: '@alexsandro_filho', youtube: '@alexsandrofilho',
    },
    {
      nome: 'IRL',
      cor: '#4d8dff',
      instagram: '@alexsandrofilho.irl', tiktok: '@alexsandrofilho.irl', youtube: '@alexsandro-filho',
    },
    {
      nome: 'Tech',
      cor: '#6fb1ff',
      instagram: '@alexwemby', tiktok: '', youtube: '@oalexsandrofilho',
    },
  ],

  // Seção "Sobre" no fim da página. Cada item da lista é um parágrafo.
  sobre: [
    'Natural de Manaus (AM), Alexsandro Malheiros Coutinho Filho nasceu em 2003. É técnico em Informática pelo Instituto Federal do Amazonas (IFAM), formação concluída em 2020, e graduado em Jornalismo pela Faculdade Metropolitana de Manaus (Fametro), em 2024.',
    'Sua trajetória na produção de conteúdo digital começou em 2022, com foco no universo esportivo. Desde então, passou a desenvolver projetos voltados ao jornalismo, à comunicação e à criação de conteúdo para plataformas digitais.',
    'Além do esporte, seus interesses abrangem áreas como tecnologia, inteligência artificial e lifestyle, ampliando suas possibilidades de atuação e produção de conteúdo.',
    'Seu trabalho é orientado pela busca por novas formas de comunicar, produzir informação e desenvolver projetos que conectem diferentes áreas de interesse.',
  ],

  // Destaques que aparecem ao lado do texto "Sobre"
  destaques: [
    { valor: 'Manaus', rotulo: 'Amazonas' },
    { valor: 'Jornalismo', rotulo: 'Fametro, 2024' },
    { valor: 'Informática', rotulo: 'IFAM, 2020' },
    { valor: 'Desde 2022', rotulo: 'Criando conteúdo' },
  ],
};
