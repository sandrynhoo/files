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
      instagram: '', tiktok: '', youtube: '',
    },
    {
      nome: 'Tech',
      cor: '#6fb1ff',
      instagram: '', tiktok: '', youtube: '',
    },
  ],

  // Seção "Sobre" no fim da página. Cada item da lista é um parágrafo.
  sobre: [
    'Natural de Manaus, capital do Amazonas, Alexsandro Malheiros Coutinho Filho nasceu em 2003. Sua formação acadêmica inclui o curso técnico em Informática pelo Instituto Federal do Amazonas (IFAM), concluído em 2020, e a graduação em Jornalismo pela Faculdade Metropolitana de Manaus (Fametro), finalizada em 2024.',
    'Sua trajetória na produção de conteúdo digital começou em 2022, com foco no universo esportivo. Desde então, vem desenvolvendo sua presença na internet por meio de vídeos e conteúdos voltados ao esporte. Em 2027, expandiu sua atuação para novos segmentos, incluindo tecnologia, inteligência artificial e lifestyle.',
    'Alexsandro busca explorar novas formas de produzir conteúdo e compartilhar informações, além de desenvolver projetos nas diferentes áreas em que atua.',
  ],

  // Destaques que aparecem ao lado do texto "Sobre"
  destaques: [
    { valor: 'Manaus', rotulo: 'Amazonas' },
    { valor: 'Jornalismo', rotulo: 'Fametro, 2024' },
    { valor: 'Informática', rotulo: 'IFAM, 2020' },
    { valor: 'Desde 2022', rotulo: 'Criando conteúdo' },
  ],
};
