/* ==========================================================
   Site público — roteamento por hash
   #/                 → página inicial
   #/categoria/slug   → editoria
   #/materia/slug     → matéria
   #/busca/termo      → resultados de busca
   ========================================================== */
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const POR_PAGINA = 9;
let cfg = {};
let recentes = [];   // matérias publicadas (cache da sessão de navegação)

function limparHTML(html) {
  // Remove scripts e atributos perigosos do conteúdo da matéria
  const d = document.createElement('div');
  d.innerHTML = html || '';
  d.querySelectorAll('script,style,object,embed,iframe').forEach(n => {
    if (n.tagName === 'IFRAME' && /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(n.getAttribute('src') || '')) return;
    n.remove();
  });
  d.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => {
    if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
  }));
  return d.innerHTML;
}
const urlImg = (src) => /^(https?:|data:image\/)/i.test(src || '') ? Fmt.esc(src) : '';

/* ---------- Componentes ---------- */
const tag = (cat) => {
  const c = Store.categoria(cat);
  return `<a class="tag" style="--cor:${c.cor}" href="#/categoria/${c.slug}">${Fmt.esc(c.nome)}</a>`;
};

const capa = (m) => urlImg(m.imagem) || Store.capaPadrao(Store.categoria(m.categoria).nome, Store.categoria(m.categoria).cor);

// Card padrão: foto, editoria, título e hora. Linha fina só nos tipos "grande" e "horizontal".
const card = (m, tipo = '') => `
  <article class="card ${tipo}">
    <a href="#/materia/${m.slug}" class="card-img" tabindex="-1" aria-hidden="true"><img src="${capa(m)}" alt="" loading="lazy"></a>
    <div class="card-body">
      ${tipo === 'compacto' ? '' : tag(m.categoria)}
      <h3><a href="#/materia/${m.slug}">${Fmt.esc(m.titulo)}</a></h3>
      ${(tipo === 'grande' || tipo === 'horizontal') && m.subtitulo ? `<p class="card-sub">${Fmt.esc(m.subtitulo)}</p>` : ''}
      <div class="meta">${tipo === 'compacto' ? '' : Fmt.esc(m.autor || 'Redação') + ' · '}${Fmt.relativo(m.data)}</div>
    </div>
  </article>`;

// Bloco com a foto ocupando tudo e o título por cima
const tile = (m, extra = '') => `
  <a class="tile sobre-imagem ${extra}" href="#/materia/${m.slug}">
    <img src="${capa(m)}" alt="" loading="lazy">
    <div class="tile-texto">
      <span class="tag" style="--cor:${Store.categoria(m.categoria).cor}">${Fmt.esc(Store.categoria(m.categoria).nome)}</span>
      <h3>${Fmt.esc(m.titulo)}</h3>
      <span class="meta">${Fmt.relativo(m.data)}</span>
    </div>
  </a>`;

function sidebar(excluirId) {
  const lidas = recentes.filter(m => m.id !== excluirId)
    .sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
  return `
    <aside class="sidebar">
      <section class="widget">
        <h3 class="widget-title">Mais lidas</h3>
        <ol class="mais-lidas">
          ${lidas.map(m => `<li><a href="#/materia/${m.slug}">${Fmt.esc(m.titulo)}</a></li>`).join('')}
        </ol>
      </section>
      <section class="widget">
        <h3 class="widget-title">Editorias</h3>
        <div class="tags-cloud">${Store.CATEGORIAS.map(c => tag(c.slug)).join('')}</div>
      </section>
      <section class="widget widget-pub">
        <span>PUBLICIDADE</span>
        <p>Anuncie aqui</p>
      </section>
    </aside>`;
}

function paginacao(total, pagina, base) {
  const n = Math.ceil(total / POR_PAGINA);
  if (n <= 1) return '';
  let h = '<nav class="paginacao">';
  for (let i = 1; i <= n; i++) h += `<a class="${i === pagina ? 'ativa' : ''}" href="${base}/pagina/${i}">${i}</a>`;
  return h + '</nav>';
}

/* ---------- Páginas ---------- */
function home() {
  const lista = recentes;
  if (!lista.length) {
    app.innerHTML = `<div class="vazio"><h2>Nenhuma matéria publicada ainda</h2><p><a href="admin.html">Acesse o painel</a> para publicar a primeira.</p></div>`;
    return;
  }
  // Manchetes do carrossel: as marcadas como destaque (até 5); se faltar, completa com as mais recentes
  const marcadas = lista.filter(m => m.destaque).slice(0, 5);
  const manchetes = marcadas.length >= 3 ? marcadas : [...marcadas, ...lista.filter(m => !m.destaque)].slice(0, 3);
  const usados = new Set(manchetes.map(m => m.id));
  const mosaico = lista.filter(m => !usados.has(m.id)).slice(0, 4);
  mosaico.forEach(m => usados.add(m.id));
  const resto = lista.filter(m => !usados.has(m.id));

  const blocosCat = Store.CATEGORIAS.map(c => {
    const ms = lista.filter(m => m.categoria === c.slug).slice(0, 4);
    if (ms.length < 2) return '';   // bloco só aparece com pelo menos 2 matérias
    const [prim, ...outras] = ms;
    return `<section class="bloco-cat">
      <div class="secao-titulo" style="--cor:${c.cor}"><h2>${c.nome}</h2><a href="#/categoria/${c.slug}">Ver tudo →</a></div>
      <div class="bloco-cat-grid">
        ${tile(prim, 'largo')}
        <div class="bloco-cat-lista">${outras.map(m => card(m, 'compacto')).join('') || ''}</div>
      </div>
    </section>`;
  }).join('');

  const [u1, u2, ...uResto] = resto;
  app.innerHTML = `
    ${carrossel(manchetes)}
    ${mosaico.length ? `<section class="mosaico">${mosaico.map(m => tile(m)).join('')}</section>` : ''}

    <div class="layout">
      <div>
        ${resto.length ? `
          <div class="secao-titulo"><h2>Últimas notícias</h2></div>
          <div class="grid grid-2 ultimas-topo">${[u1, u2].filter(Boolean).map(m => card(m, 'grande')).join('')}</div>
          ${uResto.length ? `<div class="grid grid-3">${uResto.slice(0, 6).map(m => card(m)).join('')}</div>` : ''}` : ''}
        ${blocosCat}
      </div>
      ${sidebar()}
    </div>`;
  iniciarCarrossel();
}

/* ---------- Carrossel ---------- */
function carrossel(ms) {
  const seta = (dir, d) => `<button class="carrossel-seta ${dir}" aria-label="${dir === 'ant' ? 'Anterior' : 'Próxima'}">
    <svg viewBox="0 0 24 24" width="20" height="20"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  return `
    <section class="carrossel" aria-roledescription="carrossel" aria-label="Manchetes">
      ${ms.map((m, i) => `
        <article class="slide sobre-imagem ${i === 0 ? 'ativo' : ''}" aria-roledescription="slide" aria-label="${i + 1} de ${ms.length}" ${i ? 'aria-hidden="true"' : ''}>
          <img src="${capa(m)}" alt="" ${i ? 'loading="lazy"' : ''}>
          <div class="slide-texto">
            ${tag(m.categoria)}
            <h1><a href="#/materia/${m.slug}" ${i ? 'tabindex="-1"' : ''}>${Fmt.esc(m.titulo)}</a></h1>
            ${m.subtitulo ? `<p>${Fmt.esc(m.subtitulo)}</p>` : ''}
            <div class="meta">${Fmt.esc(m.autor || 'Redação')} · ${Fmt.relativo(m.data)}</div>
          </div>
        </article>`).join('')}
      ${ms.length > 1 ? `
        ${seta('ant', 'M15 5l-7 7 7 7')}${seta('prox', 'M9 5l7 7-7 7')}
        <div class="carrossel-pontos">${ms.map((_, i) => `<button class="${i === 0 ? 'ativo' : ''}" aria-label="Manchete ${i + 1}"></button>`).join('')}</div>` : ''}
    </section>`;
}

let timerCarrossel = null;
function iniciarCarrossel() {
  clearInterval(timerCarrossel);
  const el = $('.carrossel'); if (!el) return;
  const slides = [...el.querySelectorAll('.slide')], pontos = [...el.querySelectorAll('.carrossel-pontos button')];
  if (slides.length < 2) return;
  const TEMPO = 7000;
  const estatico = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.style.setProperty('--tempo', TEMPO + 'ms');
  el.classList.toggle('estatico', estatico);
  let atual = 0, pausado = false;

  const ir = (n) => {
    atual = (n + slides.length) % slides.length;
    slides.forEach((s, i) => {
      s.classList.toggle('ativo', i === atual);
      s.setAttribute('aria-hidden', i !== atual);
      s.querySelector('h1 a').tabIndex = i === atual ? 0 : -1;
    });
    pontos.forEach((p, i) => {
      p.classList.remove('ativo');
      if (i === atual) { void p.offsetWidth; p.classList.add('ativo'); } // reinicia a barrinha de progresso
    });
    reiniciar();
  };
  const reiniciar = () => {
    clearInterval(timerCarrossel);
    if (!estatico && !pausado) timerCarrossel = setInterval(() => { if (!$('.carrossel')) return clearInterval(timerCarrossel); ir(atual + 1); }, TEMPO);
  };
  const pausar = (v) => { pausado = v; el.classList.toggle('pausado', v); reiniciar(); };

  el.querySelector('.ant').onclick = () => ir(atual - 1);
  el.querySelector('.prox').onclick = () => ir(atual + 1);
  pontos.forEach((p, i) => p.onclick = () => ir(i));
  el.addEventListener('mouseenter', () => pausar(true));
  el.addEventListener('mouseleave', () => pausar(false));
  el.addEventListener('focusin', () => pausar(true));
  el.addEventListener('focusout', () => pausar(false));

  // Arrastar com o dedo no celular
  let x0 = null;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 45) ir(atual + (dx < 0 ? 1 : -1));
  });
  reiniciar();
}

function listagem(titulo, lista, pagina, base, cor) {
  const pag = lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);
  app.innerHTML = `
    <div class="layout">
      <div>
        <div class="secao-titulo grande" style="--cor:${cor || 'var(--primaria)'}"><h1>${titulo}</h1></div>
        ${pag.length ? `<div class="lista">${pag.map(m => card(m, 'horizontal')).join('')}</div>` : '<p class="vazio">Nenhuma matéria encontrada.</p>'}
        ${paginacao(lista.length, pagina, base)}
      </div>
      ${sidebar()}
    </div>`;
}

async function categoria(slug, pagina) {
  const c = Store.categoria(slug);
  document.title = `${c.nome} — ${cfg.nome}`;
  const lista = await Store.publicadas({ categoria: slug });
  listagem(Fmt.esc(c.nome), lista, pagina, `#/categoria/${slug}`, c.cor);
}

async function busca(termo, pagina) {
  document.title = `Busca: ${termo} — ${cfg.nome}`;
  const r = await Store.buscar(termo);
  listagem(`Resultados para “${Fmt.esc(termo)}” <small>(${r.length})</small>`, r, pagina, `#/busca/${encodeURIComponent(termo)}`);
}

async function materia(slug) {
  const m = await Store.bySlug(slug);
  const previa = new URLSearchParams(location.search).has('previa');
  if (!m || (!Store.visivel(m) && !previa)) {
    app.innerHTML = `<div class="vazio"><h2>Matéria não encontrada</h2><p><a href="#/">Voltar ao início</a></p></div>`;
    return;
  }
  if (!previa) Store.view(m.id).catch(() => {});
  document.title = `${m.titulo} — ${cfg.nome}`;
  const url = location.href.replace(/\?previa=1/, '');
  const relacionadas = recentes.filter(x => x.categoria === m.categoria && x.id !== m.id).slice(0, 3);
  const enc = encodeURIComponent;
  const img = urlImg(m.imagem);

  app.innerHTML = `
    <div class="layout">
      <article class="materia">
        <nav class="breadcrumb"><a href="#/">Início</a> › ${tag(m.categoria)}</nav>
        ${!Store.visivel(m) ? '<div class="aviso-previa">Pré-visualização: esta matéria ainda não está publicada.</div>' : ''}
        <h1 class="materia-titulo">${Fmt.esc(m.titulo)}</h1>
        ${m.subtitulo ? `<p class="materia-sub">${Fmt.esc(m.subtitulo)}</p>` : ''}
        <div class="materia-meta">
          <div><strong>Por ${Fmt.esc(m.autor || 'Redação')}</strong><br>
            <span>${Fmt.data(m.data)}${m.atualizado ? ' · Atualizado em ' + Fmt.data(m.atualizado) : ''} · ${Fmt.leitura(m.conteudo)} min de leitura</span>
          </div>
          <div class="share">
            <a target="_blank" rel="noopener" class="s-wa" href="https://wa.me/?text=${enc(m.titulo + ' ' + url)}">WhatsApp</a>
            <a target="_blank" rel="noopener" class="s-fb" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}">Facebook</a>
            <a target="_blank" rel="noopener" class="s-x" href="https://twitter.com/intent/tweet?text=${enc(m.titulo)}&url=${enc(url)}">X</a>
            <button class="s-link" id="copiarLink">Copiar link</button>
          </div>
        </div>
        ${img ? `<figure class="materia-capa"><img src="${img}" alt="">${m.legenda ? `<figcaption>${Fmt.esc(m.legenda)}</figcaption>` : ''}</figure>` : ''}
        <div class="conteudo">${limparHTML(m.conteudo)}</div>
        ${(m.tags || []).length ? `<div class="materia-tags"><strong>Tags:</strong> ${m.tags.map(t => `<a href="#/busca/${enc(t)}">${Fmt.esc(t)}</a>`).join('')}</div>` : ''}
        ${relacionadas.length ? `<section class="relacionadas"><div class="secao-titulo"><h2>Leia também</h2></div>
          <div class="grid grid-3">${relacionadas.map(r => card(r, 'mini')).join('')}</div></section>` : ''}
      </article>
      ${sidebar(m.id)}
    </div>`;

  $('#copiarLink').onclick = (e) => {
    navigator.clipboard?.writeText(url);
    e.target.textContent = 'Copiado!';
  };
}

/* ---------- Roteador ---------- */
async function rota() {
  const partes = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const pIdx = partes.indexOf('pagina');
  const pagina = pIdx > -1 ? Math.max(1, parseInt(partes[pIdx + 1]) || 1) : 1;
  document.title = cfg.nome;
  document.body.classList.remove('menu-aberto');
  marcarMenu(partes);
  clearInterval(timerCarrossel);
  app.classList.add('carregando');
  try {
    if (partes[0] === 'materia' && partes[1]) await materia(partes[1]);
    else if (partes[0] === 'categoria' && partes[1]) await categoria(partes[1], pagina);
    else if (partes[0] === 'busca' && partes[1]) await busca(partes[1], pagina);
    else home();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="vazio"><h2>Não foi possível carregar</h2><p>${Fmt.esc(e.message)}</p><p><a href="#/">Tentar novamente</a></p></div>`;
  }
  app.classList.remove('carregando');
  window.scrollTo(0, 0);
}

function marcarMenu(partes) {
  document.querySelectorAll('#menu a').forEach(a => {
    const alvo = a.getAttribute('href');
    a.classList.toggle('ativo', (alvo === '#/' && !partes[0]) || (partes[0] === 'categoria' && alvo === `#/categoria/${partes[1]}`));
  });
}

/* ---------- Estrutura fixa ---------- */
function montarLayout() {
  $('#siteNome').textContent = cfg.nome;
  $('#siteSlogan').textContent = cfg.slogan;
  $('#footerNome').textContent = cfg.nome;
  $('#footerSlogan').textContent = cfg.slogan;
  $('#copy').textContent = `© ${new Date().getFullYear()} ${cfg.nome}. Todos os direitos reservados.`;
  $('#hoje').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const redes = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['whatsapp', 'WhatsApp']]
    .filter(([k]) => /^https?:\/\//.test(cfg[k] || '')).map(([k, n]) => `<a href="${Fmt.esc(cfg[k])}" target="_blank" rel="noopener">${n}</a>`).join('');
  $('#redes').innerHTML = redes;

  $('#menu').innerHTML = `<li><a href="#/">Início</a></li>` +
    Store.CATEGORIAS.map(c => `<li><a href="#/categoria/${c.slug}" style="--cor:${c.cor}">${c.nome}</a></li>`).join('');
  $('#footerCats').innerHTML = Store.CATEGORIAS.map(c => `<li><a href="#/categoria/${c.slug}">${c.nome}</a></li>`).join('');

  $('#ticker').innerHTML = recentes.slice(0, 6).map(m => `<a href="#/materia/${m.slug}"><b>${Fmt.relativo(m.data)}</b> ${Fmt.esc(m.titulo)}</a>`).join('');

  $('#formBusca').onsubmit = (e) => {
    e.preventDefault();
    const t = $('#campoBusca').value.trim();
    if (t) location.hash = `#/busca/${encodeURIComponent(t)}`;
  };
  $('#menuToggle').onclick = () => document.body.classList.toggle('menu-aberto');

  // Modo claro / escuro (a escolha fica salva no navegador)
  $('#btnTema').onclick = () => {
    const novo = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = novo;
    localStorage.setItem('portal_tema', novo);
  };
}

async function iniciar() {
  try {
    [cfg, recentes] = await Promise.all([Store.config(), Store.publicadas()]);
  } catch (e) {
    console.error(e);
    cfg = await Store.config().catch(() => ({ nome: 'Portal', slogan: '' }));
  }
  montarLayout();
  window.addEventListener('hashchange', rota);
  rota();
}
iniciar();
