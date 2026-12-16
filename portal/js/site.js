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

const card = (m, tipo = '') => `
  <article class="card ${tipo}">
    <a href="#/materia/${m.slug}" class="card-img"><img src="${urlImg(m.imagem) || Store.capaPadrao(Store.categoria(m.categoria).nome, Store.categoria(m.categoria).cor)}" alt="" loading="lazy"></a>
    <div class="card-body">
      ${tag(m.categoria)}
      <h3><a href="#/materia/${m.slug}">${Fmt.esc(m.titulo)}</a></h3>
      ${tipo !== 'mini' && m.subtitulo ? `<p class="card-sub">${Fmt.esc(m.subtitulo)}</p>` : ''}
      <div class="meta">${Fmt.esc(m.autor || 'Redação')} · ${Fmt.relativo(m.data)}</div>
    </div>
  </article>`;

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
  const destaques = [...lista.filter(m => m.destaque), ...lista.filter(m => !m.destaque)].slice(0, 3);
  const ids = new Set(destaques.map(m => m.id));
  const resto = lista.filter(m => !ids.has(m.id));
  const [principal, ...secund] = destaques;

  const blocosCat = Store.CATEGORIAS.map(c => {
    const ms = lista.filter(m => m.categoria === c.slug).slice(0, 3);
    if (!ms.length) return '';
    return `<section class="bloco-cat">
      <div class="secao-titulo" style="--cor:${c.cor}"><h2>${c.nome}</h2><a href="#/categoria/${c.slug}">Ver mais →</a></div>
      <div class="grid grid-3">${ms.map(m => card(m)).join('')}</div>
    </section>`;
  }).join('');

  app.innerHTML = `
    <section class="destaques">
      <article class="destaque-principal">
        <a href="#/materia/${principal.slug}"><img src="${urlImg(principal.imagem) || Store.capaPadrao('')}" alt=""></a>
        <div class="destaque-texto">
          ${tag(principal.categoria)}
          <h1><a href="#/materia/${principal.slug}">${Fmt.esc(principal.titulo)}</a></h1>
          <p>${Fmt.esc(principal.subtitulo || '')}</p>
        </div>
      </article>
      <div class="destaques-sec">${secund.map(m => card(m, 'horizontal')).join('')}</div>
    </section>

    <div class="layout">
      <div>
        <div class="secao-titulo"><h2>Últimas notícias</h2></div>
        <div class="grid grid-3">${resto.slice(0, 6).map(m => card(m)).join('') || '<p>Sem outras matérias.</p>'}</div>
        ${blocosCat}
      </div>
      ${sidebar()}
    </div>`;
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
  document.querySelectorAll('.logo-mark').forEach(el => el.textContent = (cfg.nome[0] || 'R').toUpperCase());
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
