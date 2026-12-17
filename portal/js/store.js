/* ==========================================================
   Camada de dados das matérias
   - Modo NUVEM: Supabase (quando js/config.js está preenchido)
   - Modo LOCAL: localStorage do navegador
   Todas as funções de dados são assíncronas (retornam Promise).
   ========================================================== */
const Store = (() => {
  // Editorias de esporte (cores sóbrias que combinam com a base branca)
  const CATEGORIAS = [
    { slug: 'brasileirao', nome: 'Brasileirão', cor: '#0d7a45' },
    { slug: 'selecao', nome: 'Seleção', cor: '#8f6c00' },
    { slug: 'mercado', nome: 'Mercado da bola', cor: '#1c3d72' },
    { slug: 'copas', nome: 'Copas', cor: '#7a2e3b' },
    { slug: 'mundo', nome: 'Futebol mundial', cor: '#14707a' },
    { slug: 'mais-esportes', nome: 'Mais esportes', cor: '#6a4a8c' },
    { slug: 'resenha', nome: 'Resenha', cor: '#4a4f55' },
  ]; const configPadrao = {
    nome: 'Hat Trick', slogan: 'Futebol e esporte, sem firula',
    instagram: '', facebook: '', youtube: '', whatsapp: '',
  };
  // Colunas usadas em listagens (sem o texto completo, para carregar rápido)
  const COLS_LISTA = 'id,slug,titulo,subtitulo,categoria,autor,imagem,status,destaque,data,views,tags';
  const LIMITE = 500;

  /* ---------- Utilitários ---------- */
  function slugify(txt) {
    return String(txt).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'materia';
  }
  function categoria(slug) {
    return CATEGORIAS.find(c => c.slug === slug) ||
      { slug, nome: String(slug || 'Geral').replace(/-/g, ' ').replace(/^./, l => l.toUpperCase()), cor: '#5b6168' };
  }

  // Imagem de capa padrão gerada em SVG (não depende de internet)
  function capaPadrao(titulo, cor = '#0a66c2') {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='675'>
      <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='${cor}'/><stop offset='1' stop-color='#111'/></linearGradient></defs>
      <rect width='100%' height='100%' fill='url(#g)'/>
      <circle cx='1000' cy='120' r='260' fill='#fff' opacity='.06'/>
      <circle cx='150' cy='600' r='200' fill='#fff' opacity='.05'/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const visivel = m => m.status === 'publicado' && new Date(m.data) <= new Date();
  const porData = (a, b) => new Date(b.data) - new Date(a.data);
  const textoBusca = m => (m.titulo + ' ' + (m.subtitulo || '') + ' ' + (m.conteudo || '') + ' ' + (m.tags || []).join(' '))
    .replace(/<[^>]+>/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function exemplos() {
    const agora = Date.now(), h = 3600e3;
    // Clubes e atletas fictícios, só para demonstração
    const base = [
      ['brasileirao', 'Líder vence fora de casa e abre cinco pontos de vantagem na tabela',
        'Gol de cabeça no segundo tempo garantiu a vitória e manteve a invencibilidade de 12 jogos', 'Carlos Melo', 2, true],
      ['selecao', 'Técnico da Seleção divulga lista com quatro novidades para as Eliminatórias',
        'Convocação tem dois laterais estreantes e o retorno de um meia que não era chamado desde 2024', 'Ana Paula', 4, true],
      ['mercado', 'Meia de 23 anos vira prioridade do clube para a próxima temporada',
        'Diretoria já fez a primeira proposta e espera resposta até o fim da semana', 'João Lima', 6, true],
      ['copas', 'Sorteio define os adversários brasileiros na fase de grupos da Libertadores',
        'Dois grupos terão confrontos entre times do mesmo país já na primeira fase', 'Fernanda Rocha', 9, false],
      ['brasileirao', 'Rodada do fim de semana tem três clássicos estaduais',
        'Confira horários, prováveis escalações e onde assistir aos jogos', 'Redação', 11, false],
      ['mundo', 'Atacante brasileiro marca duas vezes e é eleito o melhor em campo na Europa',
        'Jogador chega a 14 gols na temporada e entra na briga pela artilharia da liga', 'Carlos Melo', 14, false],
      ['resenha', 'Resenha: os cinco gols mais bonitos da rodada',
        'Teve bicicleta, chute de fora da área e até gol olímpico; vote no seu favorito', 'Redação', 16, false],
      ['mais-esportes', 'Seleção feminina de vôlei vence e garante vaga na fase final',
        'Equipe virou o jogo depois de perder os dois primeiros sets', 'Ana Paula', 19, false],
      ['brasileirao', 'Artilheiro do campeonato chega a 18 gols e iguala marca histórica do clube',
        'Centroavante de 29 anos marcou em seis jogos seguidos', 'Carlos Melo', 23, false],
      ['mercado', 'Diretoria confirma renovação do capitão até 2028',
        'Zagueiro de 31 anos é o jogador com mais partidas pelo elenco atual', 'João Lima', 26, false],
      ['copas', 'Copa do Brasil: mandante leva vantagem mínima para o jogo de volta',
        'Gol solitário saiu de pênalti, marcado com auxílio do VAR aos 40 do segundo tempo', 'Fernanda Rocha', 30, false],
      ['selecao', 'Seleção sub-20 convoca três jogadores revelados na região',
        'Atletas se apresentam na próxima semana e disputam vaga no torneio continental', 'Ana Paula', 34, false],
      ['mais-esportes', 'Piloto brasileiro larga em terceiro no GP deste domingo',
        'Melhor posição de largada da temporada veio com volta perfeita no último minuto do treino', 'Redação', 38, false],
      ['mundo', 'Liga europeia anuncia mudança no formato a partir da próxima temporada',
        'Competição passa a ter fase de mata-mata entre os oito primeiros colocados', 'Fernanda Rocha', 42, false],
      ['resenha', 'Coluna: o VAR precisa explicar mais e demorar menos',
        'Áudio das revisões deveria ser público ao fim de cada rodada', 'João Lima', 47, false],
      ['brasileirao', 'Lanterna troca de técnico pela terceira vez na temporada',
        'Novo treinador chega com a missão de tirar o time da zona de rebaixamento', 'Carlos Melo', 52, false],
    ];
    const corpo = (sub) => `<p>${sub}. A informação foi confirmada à reportagem nesta manhã.</p>
<p>Nos bastidores, o clima é de confiança. Comissão técnica e jogadores tratam o momento com cautela, mas reconhecem que o desempenho recente aumentou a expectativa da torcida.</p>
<h2>O que vem pela frente</h2>
<p>A sequência da temporada reserva compromissos decisivos, e o planejamento leva em conta o desgaste físico do elenco e a recuperação dos atletas que estão no departamento médico.</p>
<blockquote>“Ainda não ganhamos nada. O grupo sabe que precisa manter os pés no chão”, afirmou um dos líderes do elenco.</blockquote>
<ul><li>Próximo compromisso já na quarta-feira;</li><li>Dois jogadores seguem em transição física;</li><li>Ingressos à venda a partir de amanhã.</li></ul>
<p>A reportagem segue acompanhando e traz novas informações assim que forem divulgadas.</p>`;
    return base.map(([cat, titulo, sub, autor, horas, destaque], i) => {
      const c = categoria(cat);
      return {
        id: 'm' + (i + 1), slug: slugify(titulo), titulo, subtitulo: sub, categoria: cat, autor,
        conteudo: corpo(sub), imagem: capaPadrao(c.nome, c.cor), legenda: 'Foto: Divulgação',
        tags: [c.nome], status: 'publicado', destaque, data: new Date(agora - horas * h).toISOString(),
        atualizado: null, views: Math.floor(Math.random() * 900) + 50,
      };
    });
  }

  // Campos que existem na tabela (evita enviar lixo ao banco)
  const CAMPOS = ['id', 'slug', 'titulo', 'subtitulo', 'conteudo', 'categoria', 'autor', 'imagem', 'legenda',
    'tags', 'status', 'destaque', 'data', 'atualizado', 'views'];
  const limpar = m => Object.fromEntries(CAMPOS.filter(k => m[k] !== undefined).map(k => [k, m[k]]));

  /* ==========================================================
     MODO LOCAL (localStorage)
     ========================================================== */
  function criarLocal() {
    const KEY = 'portal_materias_v1', CFG = 'portal_config_v1';
    const ler = () => {
      const raw = localStorage.getItem(KEY);
      if (!raw) { const s = exemplos(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
      let lista;
      try { lista = JSON.parse(raw); } catch { return []; }
      // Se só existem as matérias de exemplo antigas (editorias gerais), troca pelas de esporte
      const soExemplos = lista.length && lista.every(m => /^m\d{1,2}$/.test(m.id));
      if (soExemplos && lista.some(m => !CATEGORIAS.some(c => c.slug === m.categoria))) {
        lista = exemplos(); localStorage.setItem(KEY, JSON.stringify(lista));
      }
      return lista;
    };
    const gravar = list => localStorage.setItem(KEY, JSON.stringify(list));

    return {
      async publicadas({ categoria: cat } = {}) {
        return ler().filter(visivel).filter(m => !cat || m.categoria === cat).sort(porData);
      },
      async buscar(termo) {
        const t = semAcento(termo);
        return ler().filter(visivel).filter(m => textoBusca(m).includes(t)).sort(porData);
      },
      async todas() { return ler().sort(porData); },
      async get(id) { return ler().find(m => m.id === id) || null; },
      async bySlug(slug) { return ler().find(m => m.slug === slug) || null; },
      async save(m) {
        const list = ler();
        m = limpar(m);
        if (!m.id) m.id = 'm' + Date.now().toString(36);
        const base = slugify(m.slug || m.titulo); let slug = base, n = 2;
        while (list.some(x => x.slug === slug && x.id !== m.id)) slug = base + '-' + n++;
        m.slug = slug;
        const i = list.findIndex(x => x.id === m.id);
        if (i >= 0) { m.atualizado = new Date().toISOString(); list[i] = { ...list[i], ...m }; }
        else list.push({ views: 0, ...m });
        gravar(list);
        return list.find(x => x.id === m.id);
      },
      async remove(id) { gravar(ler().filter(m => m.id !== id)); },
      async view(id) {
        const list = ler(), m = list.find(x => x.id === id);
        if (m) { m.views = (m.views || 0) + 1; gravar(list); }
      },
      async config() { return { ...configPadrao, ...JSON.parse(localStorage.getItem(CFG) || '{}') }; },
      async saveConfig(c) { localStorage.setItem(CFG, JSON.stringify(c)); },
      async importarMaterias(lista) { gravar(lista); },
      async resetar() { localStorage.removeItem(KEY); ler(); },
      // Sem servidor, a imagem fica embutida (data URL)
      async uploadImagem(blob) {
        return new Promise((ok, erro) => {
          const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(blob);
        });
      },
      async sessao() { return { user: { email: 'modo local' } }; },
      async entrar() { return true; },
      async sair() {},
      async ia() { throw new Error('O Redator IA só funciona com o banco de dados (Supabase) ligado.'); },
    };
  }

  /* ==========================================================
     MODO NUVEM (Supabase)
     ========================================================== */
  function criarNuvem(sb) {
    const ok = ({ data, error }) => { if (error) throw traduzirErro(error); return data; };
    const agora = () => new Date().toISOString();
    const pub = (q) => q.eq('status', 'publicado').lte('data', agora());

    async function slugLivre(base, id) {
      const { data } = await sb.from('materias').select('id,slug').like('slug', base + '%');
      const usados = new Set((data || []).filter(x => x.id !== id).map(x => x.slug));
      let slug = base, n = 2;
      while (usados.has(slug)) slug = base + '-' + n++;
      return slug;
    }

    return {
      async publicadas({ categoria: cat } = {}) {
        let q = pub(sb.from('materias').select(COLS_LISTA));
        if (cat) q = q.eq('categoria', cat);
        return ok(await q.order('data', { ascending: false }).limit(LIMITE));
      },
      async buscar(termo) {
        // remove caracteres que quebram o filtro do PostgREST
        const t = termo.replace(/[,()%*"\\]/g, ' ').trim();
        if (!t) return [];
        const p = `%${t}%`;
        return ok(await pub(sb.from('materias').select(COLS_LISTA))
          .or(`titulo.ilike.${p},subtitulo.ilike.${p},conteudo.ilike.${p}`)
          .order('data', { ascending: false }).limit(LIMITE));
      },
      async todas() {
        return ok(await sb.from('materias').select(COLS_LISTA).order('data', { ascending: false }).limit(2000));
      },
      async get(id) { return ok(await sb.from('materias').select('*').eq('id', id).maybeSingle()); },
      async bySlug(slug) { return ok(await sb.from('materias').select('*').eq('slug', slug).maybeSingle()); },
      async save(m) {
        m = limpar(m);
        if (m.id && !/^[0-9a-f-]{36}$/i.test(m.id)) delete m.id; // ids do modo local
        m.slug = await slugLivre(slugify(m.slug || m.titulo), m.id);
        delete m.views;
        let res;
        if (m.id) {
          m.atualizado = agora();
          res = await sb.from('materias').update(m).eq('id', m.id).select().maybeSingle();
        } else {
          res = await sb.from('materias').insert(m).select().maybeSingle();
        }
        const salvo = ok(res);
        if (!salvo) throw new Error('Sem permissão para salvar. Seu e-mail está na tabela "editores"?');
        return salvo;
      },
      async remove(id) {
        const r = ok(await sb.from('materias').delete().eq('id', id).select('id'));
        if (!r.length) throw new Error('Sem permissão para excluir.');
      },
      async view(id) { await sb.rpc('incrementar_views', { materia_id: id }); },
      async config() {
        const r = ok(await sb.from('config').select('dados').eq('id', 1).maybeSingle());
        return { ...configPadrao, ...(r?.dados || {}) };
      },
      async saveConfig(c) { ok(await sb.from('config').upsert({ id: 1, dados: c })); },
      async importarMaterias(lista) {
        for (const m of lista) {
          const dados = limpar(m);
          if (!/^[0-9a-f-]{36}$/i.test(dados.id || '')) delete dados.id;
          ok(await sb.from('materias').upsert(dados, { onConflict: dados.id ? 'id' : 'slug' }));
        }
      },
      async resetar() { await this.importarMaterias(exemplos()); },
      async uploadImagem(blob) {
        const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
        const caminho = `${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        ok(await sb.storage.from('imagens').upload(caminho, blob, { contentType: blob.type, cacheControl: '31536000' }));
        return sb.storage.from('imagens').getPublicUrl(caminho).data.publicUrl;
      },
      async sessao() { return (await sb.auth.getSession()).data.session; },
      async entrar(email, senha) { ok(await sb.auth.signInWithPassword({ email, password: senha })); return true; },
      async sair() { await sb.auth.signOut(); },
      // Redator IA: chama a Edge Function "redator-ia" (a chave do Claude fica no servidor)
      async ia(acao, dados = {}) {
        const { data, error } = await sb.functions.invoke('redator-ia', { body: { acao, ...dados } });
        if (error) {
          let msg = error.message;
          try { const j = await error.context.json(); if (j?.erro) msg = j.erro; } catch {}
          if (/Failed to send|Failed to fetch|not found|404/i.test(msg))
            msg = 'A função "redator-ia" não está publicada no Supabase. Veja o passo a passo em supabase/LEIAME.md.';
          throw new Error(msg);
        }
        if (data?.erro) throw new Error(data.erro);
        return data;
      },
    };
  }

  function traduzirErro(e) {
    const msg = e.message || String(e);
    if (/Invalid login/i.test(msg)) return new Error('E-mail ou senha incorretos.');
    if (/row-level security|permission denied|not authorized|Unauthorized/i.test(msg))
      return new Error('Sem permissão. Seu e-mail precisa estar cadastrado na tabela "editores".');
    if (/Failed to fetch|NetworkError/i.test(msg)) return new Error('Sem conexão com o banco de dados. Confira a Project URL em js/config.js.');
    if (/Invalid path specified/i.test(msg)) return new Error('Endereço do Supabase inválido. Em js/config.js, a Project URL deve ser só https://xxxxx.supabase.co');
    if (/Invalid API key|No API key/i.test(msg)) return new Error('Chave do Supabase inválida. Em js/config.js, use a chave anon public (ou publishable).');
    if (/Email not confirmed/i.test(msg)) return new Error('E-mail não confirmado. No Supabase, crie o usuário marcando "Auto Confirm User".');
    return new Error(msg);
  }

  /* ---------- Escolha do modo ---------- */
  // Aceita a URL do projeto colada em vários formatos e deixa só "https://<projeto>.supabase.co"
  function normalizarUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    const painel = u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);   // link do painel
    if (painel) return `https://${painel[1]}.supabase.co`;
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { return new URL(u).origin; } catch { return u; }          // remove /rest/v1/ e afins
  }
  const conf = { ...(window.PORTAL_CONFIG || {}) };
  conf.supabaseUrl = normalizarUrl(conf.supabaseUrl);
  conf.supabaseAnonKey = String(conf.supabaseAnonKey || '').trim();
  let modo = 'local', api;
  if (conf.supabaseUrl && conf.supabaseAnonKey) {
    if (window.supabase?.createClient) {
      modo = 'nuvem';
      api = criarNuvem(window.supabase.createClient(conf.supabaseUrl, conf.supabaseAnonKey));
    } else {
      console.error('Biblioteca do Supabase não carregou; usando modo local.');
    }
  }
  api = api || criarLocal();

  async function exportar() {
    const todas = await api.todas();
    const completas = await Promise.all(todas.map(m => api.get(m.id)));
    return JSON.stringify({ config: await api.config(), materias: completas.filter(Boolean) }, null, 2);
  }
  async function importar(json) {
    const d = JSON.parse(json);
    if (!Array.isArray(d.materias)) throw new Error('Arquivo sem matérias.');
    await api.importarMaterias(d.materias);
    if (d.config) await api.saveConfig(d.config);
  }

  return { modo, CATEGORIAS, categoria, slugify, capaPadrao, visivel, exportar, importar, ...api };
})();

/* Utilitários de data/texto */
const Fmt = {
  data(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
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
  textoPuro(html) { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent || ''; },
  leitura(html) { return Math.max(1, Math.round(Fmt.textoPuro(html).split(/\s+/).length / 200)); },
};
