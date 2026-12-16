/* ==========================================================
   Armazenamento das matérias (localStorage) — "banco de dados"
   ========================================================== */
const Store = (() => {
  const KEY = 'portal_materias_v1';
  const CFG = 'portal_config_v1';

  const CATEGORIAS = [
    { slug: 'cidade', nome: 'Cidade', cor: '#0a66c2' },
    { slug: 'politica', nome: 'Política', cor: '#b3261e' },
    { slug: 'esportes', nome: 'Esportes', cor: '#1b8a3a' },
    { slug: 'policia', nome: 'Polícia', cor: '#3c3c3c' },
    { slug: 'economia', nome: 'Economia', cor: '#c77700' },
    { slug: 'cultura', nome: 'Cultura', cor: '#7b3fa0' },
    { slug: 'saude', nome: 'Saúde', cor: '#0f8b8d' },
  ];

  const configPadrao = {
    nome: 'Redação Digital',
    slogan: 'Informação com credibilidade',
    instagram: '', facebook: '', youtube: '', whatsapp: '',
  };

  function slugify(txt) {
    return String(txt).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'materia';
  }

  // Imagem de capa padrão gerada em SVG (não depende de internet)
  function capaPadrao(titulo, cor = '#0a66c2') {
    const t = String(titulo || '').slice(0, 40).replace(/[<&>"]/g, '');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='675'>
      <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='${cor}'/><stop offset='1' stop-color='#111'/></linearGradient></defs>
      <rect width='100%' height='100%' fill='url(#g)'/>
      <circle cx='1000' cy='120' r='260' fill='#fff' opacity='.06'/>
      <circle cx='150' cy='600' r='200' fill='#fff' opacity='.05'/>
      <text x='60' y='100' font-family='Georgia,serif' font-size='44' fill='#fff' opacity='.85'>${t}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function seed() {
    const agora = Date.now(), h = 3600e3;
    const base = [
      ['cidade', 'Prefeitura anuncia reforma completa da praça central a partir de janeiro',
        'Obra deve durar seis meses e inclui nova iluminação, playground e acessibilidade', 'Maria Souza', 2, true],
      ['politica', 'Câmara aprova orçamento de 2027 em votação apertada',
        'Texto foi aprovado por 8 votos a 7 e segue para sanção do prefeito', 'João Lima', 5, true],
      ['esportes', 'Time local vence clássico e assume a liderança do campeonato',
        'Gol da vitória saiu nos acréscimos do segundo tempo', 'Carlos Melo', 8, true],
      ['saude', 'Campanha de vacinação é prorrogada até o fim do mês',
        'Postos de saúde terão horário estendido aos sábados', 'Ana Paula', 12, false],
      ['economia', 'Comércio projeta aumento de 12% nas vendas de fim de ano',
        'Associação comercial aponta otimismo entre os lojistas', 'Redação', 20, false],
      ['cultura', 'Festival de música reúne 20 mil pessoas no fim de semana',
        'Evento contou com artistas regionais e nacionais', 'Fernanda Rocha', 26, false],
      ['policia', 'Operação apreende carga de produtos falsificados na rodovia',
        'Ação conjunta das polícias durou mais de 10 horas', 'Redação', 30, false],
      ['cidade', 'Novo horário dos ônibus começa a valer na segunda-feira',
        'Mudança atende pedido de moradores dos bairros mais afastados', 'Maria Souza', 40, false],
    ];
    const corpo = (sub) => `
      <p>${sub}. A informação foi confirmada à reportagem nesta manhã e deve impactar diretamente o dia a dia da população.</p>
      <p>Segundo os responsáveis, o planejamento começou há vários meses e passou por consultas públicas com moradores e representantes de entidades locais.</p>
      <h2>O que muda</h2>
      <p>Entre as principais mudanças estão a ampliação do atendimento e a melhoria da estrutura existente. A expectativa é que os resultados apareçam já nas primeiras semanas.</p>
      <blockquote>“É um passo importante para toda a comunidade”, afirmou um dos envolvidos.</blockquote>
      <ul><li>Início previsto para as próximas semanas;</li><li>Acompanhamento por comissão especial;</li><li>Prestação de contas mensal.</li></ul>
      <p>A reportagem seguirá acompanhando o caso e trará novas informações assim que forem divulgadas.</p>`;
    return base.map(([cat, titulo, sub, autor, horas, destaque], i) => {
      const c = CATEGORIAS.find(x => x.slug === cat);
      return {
        id: 'm' + (i + 1), slug: slugify(titulo), titulo, subtitulo: sub, categoria: cat,
        autor, conteudo: corpo(sub), imagem: capaPadrao(c.nome, c.cor), legenda: 'Foto: Divulgação',
        tags: [c.nome], status: 'publicado', destaque,
        data: new Date(agora - horas * h).toISOString(), atualizado: null, views: Math.floor(Math.random() * 900) + 50,
      };
    });
  }

  function all() {
    const raw = localStorage.getItem(KEY);
    if (!raw) { const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
    try { return JSON.parse(raw); } catch { return []; }
  }
  function saveAll(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

  function publicadas() {
    return all().filter(m => m.status === 'publicado' && new Date(m.data) <= new Date())
      .sort((a, b) => new Date(b.data) - new Date(a.data));
  }
  function get(id) { return all().find(m => m.id === id); }
  function bySlug(slug) { return all().find(m => m.slug === slug); }

  function save(m) {
    const list = all();
    if (!m.id) m.id = 'm' + Date.now().toString(36);
    let slug = slugify(m.slug || m.titulo), n = 2;
    while (list.some(x => x.slug === slug && x.id !== m.id)) slug = slugify(m.slug || m.titulo) + '-' + n++;
    m.slug = slug;
    const i = list.findIndex(x => x.id === m.id);
    if (i >= 0) { m.atualizado = new Date().toISOString(); list[i] = { ...list[i], ...m }; }
    else list.push({ views: 0, ...m });
    saveAll(list);
    return m;
  }
  function remove(id) { saveAll(all().filter(m => m.id !== id)); }
  function view(id) {
    const list = all(); const m = list.find(x => x.id === id);
    if (m) { m.views = (m.views || 0) + 1; saveAll(list); }
  }

  function config() { return { ...configPadrao, ...JSON.parse(localStorage.getItem(CFG) || '{}') }; }
  function saveConfig(c) { localStorage.setItem(CFG, JSON.stringify(c)); }

  function categoria(slug) { return CATEGORIAS.find(c => c.slug === slug) || { slug, nome: slug, cor: '#555' }; }

  function exportar() { return JSON.stringify({ config: config(), materias: all() }, null, 2); }
  function importar(json) {
    const d = JSON.parse(json);
    if (Array.isArray(d.materias)) saveAll(d.materias);
    if (d.config) saveConfig(d.config);
  }
  function resetar() { localStorage.removeItem(KEY); }

  return { CATEGORIAS, all, publicadas, get, bySlug, save, remove, view, config, saveConfig,
    categoria, slugify, capaPadrao, exportar, importar, resetar };
})();

/* Utilitários de data/texto */
const Fmt = {
  data(iso) {
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' às ' + new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  },
  relativo(iso) {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'agora';
    if (s < 3600) return `há ${Math.floor(s / 60)} min`;
    if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
    if (s < 172800) return 'ontem';
    return new Date(iso).toLocaleDateString('pt-BR');
  },
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  textoPuro(html) { const d = document.createElement('div'); d.innerHTML = html; return d.textContent || ''; },
  leitura(html) { return Math.max(1, Math.round(Fmt.textoPuro(html).split(/\s+/).length / 200)); },
};
