/* =========================================================
   TUDO o que aparece no site é editado AQUI.
   - Nos perfis, pode colocar só o @ (ex.: '@alexsandrofilho')
     ou o link completo. Deixou vazio = aparece "em breve".
   - Para trocar a foto, coloque o arquivo em img/ e escreva
     o nome em "foto" (ex.: 'img/foto.jpg').
   ========================================================= */
window.SITE = {
  nome: 'Alexsandro Filho',
  titulo: 'Jornalista e criador de conteúdo',
  bio: 'Falo de esporte, tecnologia e vida fitness, com informação e bom humor. Aqui estão todos os meus canais e, em breve, meus cursos e produtos.',
  foto: '',            // ex.: 'img/foto.jpg'

  // Contato (aparece em "Trabalhe comigo")
  email: '',           // ex.: 'contato@alexsandrofilho.com'
  whatsapp: '',        // só números com DDI e DDD, ex.: '5581999999999'

  // Os três perfis. O primeiro é o principal.
  canais: [
    {
      nome: 'Esporte',
      principal: true,
      descricao: 'Futebol com informação, opinião e humor.',
      cor: '#1fa35b',
      instagram: '', tiktok: '', youtube: '',
    },
    {
      nome: 'Tecnologia',
      descricao: 'Inteligência artificial e ferramentas para trabalhar melhor.',
      cor: '#5b7cfa',
      instagram: '', tiktok: '', youtube: '',
    },
    {
      nome: 'Fitness',
      descricao: 'Treino, alimentação e rotina, sem enrolação.',
      cor: '#f07a3a',
      instagram: '', tiktok: '', youtube: '',
    },
  ],

  // Cursos e produtos. Sem link = aparece "Em breve".
  produtos: [
    { nome: 'Curso de IA', descricao: 'Aprenda a usar inteligência artificial no dia a dia e no trabalho, do zero.', link: '', cor: '#5b7cfa' },
    { nome: 'Fitness', descricao: 'Conteúdos e materiais para treinar e se cuidar melhor.', link: '', cor: '#f07a3a' },
  ],

  // Serviços oferecidos (aparecem em "Trabalhe comigo")
  servicos: [
    'Publicidade e parcerias com marcas',
    'Cobertura e conteúdo esportivo',
    'Criação de conteúdo para redes sociais',
    'Palestras e aulas sobre IA',
  ],
};
