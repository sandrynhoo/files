/* ==========================================================
   Painel administrativo (estilo WordPress)
   ========================================================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
let editandoId = null;
let editando = null;     // matéria carregada no editor
let capaAtual = '';
let modoHTML = false;
let cacheLista = [];

function toast(msg, erro = false) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show'); t.style.background = erro ? '#b32d2e' : '';
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), erro ? 5000 : 2600);
}
const falha = (e) => { console.error(e); toast(e.message || 'Erro inesperado.', true); };

function statusDe(m) {
  if (m.status !== 'publicado') return ['Rascunho', 'rascunho'];
  if (new Date(m.data) > new Date()) return ['Agendada', 'agendada'];
  return ['Publicada', 'publicado'];
}
function linkPublico(m) {
  return `index.html${statusDe(m)[1] === 'publicado' ? '' : '?previa=1'}#/materia/${m.slug}`;
}

/* ---------- Navegação ---------- */
async function abrirTela() {
  const h = location.hash.replace('#', '') || 'painel';
  const [tela, id] = h.split('/');
  const mapa = { painel: 'painel', materias: 'materias', nova: 'editor', editar: 'editor', pautas: 'pautas', config: 'config' };
  const alvo = mapa[tela] || 'painel';
  $$('.tela').forEach(t => t.classList.toggle('ativa', t.id === 'tela-' + alvo));
  const menuAtivo = tela === 'editar' ? 'materias' : alvo;
  $$('.adm-menu nav a').forEach(a => a.classList.toggle('ativo', a.dataset.tela === menuAtivo));
  document.body.classList.remove('menu-aberto');
  const titulos = { painel: 'Painel', materias: 'Matérias', editor: tela === 'editar' ? 'Editar matéria' : 'Nova matéria', pautas: 'Pautas IA', config: 'Configurações' };
  $('#admTitulo').textContent = titulos[alvo];

  try {
    if (alvo === 'painel') await renderPainel();
    if (alvo === 'materias') await carregarTabela();
    if (alvo === 'editor') await carregarEditor(tela === 'editar' ? id : null);
    if (alvo === 'config') await carregarConfig();
    if (alvo === 'pautas') renderPautas();
  } catch (e) { falha(e); }
}

/* ---------- Painel ---------- */
async function renderPainel() {
  const todas = await Store.todas();
  const pub = todas.filter(m => statusDe(m)[1] === 'publicado');
  const views = todas.reduce((s, m) => s + (m.views || 0), 0);
  $('#stats').innerHTML = [
    ['Publicadas', pub.length], ['Rascunhos', todas.filter(m => m.status !== 'publicado').length],
    ['Agendadas', todas.filter(m => statusDe(m)[1] === 'agendada').length], ['Visualizações', views.toLocaleString('pt-BR')],
  ].map(([l, v]) => `<div class="stat"><strong>${v}</strong><span>${l}</span></div>`).join('');

  const pend = todas.filter(m => statusDe(m)[1] !== 'publicado');
  $('#pendentes').innerHTML = pend.length ? pend.map(m =>
    `<li><a href="#editar/${m.id}">${Fmt.esc(m.titulo || '(sem título)')}</a><span class="badge ${statusDe(m)[1]}">${statusDe(m)[0]}</span></li>`).join('')
    : '<li class="muted">Nada pendente. 🎉</li>';
  $('#topViews').innerHTML = [...pub].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 6).map(m =>
    `<li><a href="#editar/${m.id}">${Fmt.esc(m.titulo)}</a><span class="muted">${m.views || 0}</span></li>`).join('') || '<li class="muted">—</li>';
}

/* ---------- Tabela ---------- */
async function carregarTabela() {
  $('#tabela').innerHTML = '<tr><td colspan="6" class="muted centro">Carregando...</td></tr>';
  cacheLista = await Store.todas();
  renderTabela();
}
function renderTabela() {
  const st = $('#fStatus').value, cat = $('#fCat').value, q = $('#fBusca').value.toLowerCase();
  const lista = cacheLista
    .filter(m => !st || m.status === st)
    .filter(m => !cat || m.categoria === cat)
    .filter(m => !q || (m.titulo + ' ' + m.autor).toLowerCase().includes(q));

  $('#tabela').innerHTML = lista.length ? lista.map(m => {
    const [txt, cls] = statusDe(m);
    const c = Store.categoria(m.categoria);
    return `<tr>
      <td class="col-titulo">
        <a href="#editar/${m.id}" class="t">${Fmt.esc(m.titulo || '(sem título)')}</a>${m.destaque ? ' <span class="estrela" title="Destaque">★</span>' : ''}
        <div class="acoes-linha">
          <a href="#editar/${m.id}">Editar</a> |
          <a href="${linkPublico(m)}" target="_blank">Ver</a> |
          <a href="#" data-dup="${m.id}">Duplicar</a> |
          <a href="#" class="perigo" data-del="${m.id}">Lixeira</a>
        </div>
      </td>
      <td>${Fmt.esc(m.autor || '—')}</td>
      <td><span class="pill" style="--cor:${c.cor}">${c.nome}</span></td>
      <td><span class="badge ${cls}">${txt}</span></td>
      <td class="muted">${new Date(m.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
      <td class="muted">${m.views || 0}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="6" class="muted centro">Nenhuma matéria encontrada.</td></tr>';
}

$('#tabela').addEventListener('click', async (e) => {
  const del = e.target.dataset.del, dup = e.target.dataset.dup;
  if (!del && !dup) return;
  e.preventDefault();
  try {
    if (del) {
      if (!confirm('Excluir esta matéria definitivamente?')) return;
      await Store.remove(del); toast('Matéria excluída.');
    }
    if (dup) {
      const m = { ...(await Store.get(dup)) };
      delete m.id; m.titulo += ' (cópia)'; m.slug = ''; m.status = 'rascunho'; m.data = new Date().toISOString(); m.atualizado = null; m.views = 0;
      await Store.save(m); toast('Matéria duplicada como rascunho.');
    }
    await carregarTabela();
  } catch (err) { falha(err); }
});
['#fStatus', '#fCat'].forEach(s => $(s).addEventListener('change', renderTabela));
$('#fBusca').addEventListener('input', renderTabela);

/* ---------- Editor ---------- */
function dataLocal(iso) {
  const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function setCapa(src) {
  capaAtual = src || '';
  $('#capaPrevia').innerHTML = capaAtual ? `<img src="${Fmt.esc(capaAtual)}" alt="">` : '<span>Nenhuma imagem</span>';
}

async function carregarEditor(id) {
  const m = id ? await Store.get(id) : null;
  if (id && !m) { toast('Matéria não encontrada.', true); location.hash = 'materias'; return; }
  editandoId = m ? m.id : null;
  editando = m;
  if (modoHTML) alternarHTML();
  $('#eTitulo').value = m?.titulo || '';
  $('#eSubtitulo').value = m?.subtitulo || '';
  $('#eConteudo').innerHTML = m?.conteudo || '';
  $('#eStatus').value = m?.status || 'rascunho';
  $('#eStatus').dispatchEvent(new Event('change'));
  $('#eData').value = dataLocal(m?.data || new Date().toISOString());
  $('#eDestaque').checked = !!m?.destaque;
  $('#eAutor').value = m?.autor || localStorage.getItem('portal_ultimo_autor') || '';
  $('#eTags').value = (m?.tags || []).join(', ');
  $('#eLegenda').value = m?.legenda || '';
  $('#eImagemUrl').value = '';
  $('#eArquivo').value = '';
  setCapa(m?.imagem);
  const cat = m?.categoria || Store.CATEGORIAS[0].slug;
  $$('#eCategorias input').forEach(r => r.checked = r.value === cat);
  $('#btnExcluir').hidden = !m;
  $('#autosalvo').textContent = m?.atualizado ? 'Última edição: ' + Fmt.data(m.atualizado) : '';
  atualizarPermalink(); contarPalavras();
  if (!m) $('#eTitulo').focus();
}

function atualizarPermalink() {
  $('#ePermalink').textContent = '#/materia/' + (editando?.slug || Store.slugify($('#eTitulo').value || 'nova-materia'));
}
function contarPalavras() {
  const html = modoHTML ? $('#eHTML').value : $('#eConteudo').innerHTML;
  const n = Fmt.textoPuro(html).trim().split(/\s+/).filter(Boolean).length;
  $('#contador').textContent = `${n} palavras · ~${Math.max(1, Math.round(n / 200))} min de leitura`;
}
$('#eTitulo').addEventListener('input', atualizarPermalink);
$('#eConteudo').addEventListener('input', contarPalavras);

function coletar() {
  if (modoHTML) $('#eConteudo').innerHTML = $('#eHTML').value;
  const cat = $('#eCategorias input:checked')?.value || Store.CATEGORIAS[0].slug;
  const c = Store.categoria(cat);
  return {
    id: editandoId || undefined,
    slug: editando?.slug,
    titulo: $('#eTitulo').value.trim(),
    subtitulo: $('#eSubtitulo').value.trim(),
    conteudo: $('#eConteudo').innerHTML,
    status: $('#eStatus').value,
    data: new Date($('#eData').value || Date.now()).toISOString(),
    destaque: $('#eDestaque').checked,
    autor: $('#eAutor').value.trim() || 'Redação',
    tags: $('#eTags').value.split(',').map(t => t.trim()).filter(Boolean),
    categoria: cat,
    imagem: capaAtual || Store.capaPadrao(c.nome, c.cor),
    legenda: $('#eLegenda').value.trim(),
  };
}

let salvando = false;
async function salvar() {
  if (salvando) return null;
  const m = coletar();
  if (!m.titulo) { toast('Informe o título.', true); $('#eTitulo').focus(); return null; }
  salvando = true;
  $('#formMateria').classList.add('enviando');
  try {
    const salvo = await Store.save(m);
    editandoId = salvo.id; editando = salvo;
    localStorage.setItem('portal_ultimo_autor', m.autor);
    if (!capaAtual) setCapa(salvo.imagem);
    $('#btnExcluir').hidden = false;
    $('#autosalvo').textContent = 'Salvo às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (location.hash !== '#editar/' + salvo.id) history.replaceState(null, '', '#editar/' + salvo.id);
    $('#admTitulo').textContent = 'Editar matéria';
    atualizarPermalink();
    return salvo;
  } catch (err) {
    if (/quota/i.test(err.name + err.message)) toast('Sem espaço no navegador: use imagens menores ou por URL.', true);
    else falha(err);
    return null;
  } finally {
    salvando = false;
    $('#formMateria').classList.remove('enviando');
  }
}

$('#formMateria').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = await salvar();
  if (s) toast(s.status === 'publicado' ? (statusDe(s)[1] === 'agendada' ? 'Matéria agendada!' : 'Matéria publicada!') : 'Rascunho salvo.');
});
$('#btnPrevia').onclick = async () => {
  const janela = window.open('', '_blank');   // abre já, para não ser bloqueada como pop-up
  const s = await salvar();
  if (s && janela) janela.location = `index.html?previa=1#/materia/${s.slug}`;
  else janela?.close();
};
$('#btnExcluir').onclick = async () => {
  if (!editandoId || !confirm('Excluir esta matéria definitivamente?')) return;
  try { await Store.remove(editandoId); toast('Matéria excluída.'); location.hash = 'materias'; }
  catch (e) { falha(e); }
};
$('#eStatus').addEventListener('change', () => {
  $('#btnSalvar').textContent = $('#eStatus').value === 'publicado' ? 'Publicar' : 'Salvar rascunho';
});

/* Atalho Ctrl+S */
document.addEventListener('keydown', async (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's' && $('#tela-editor').classList.contains('ativa')) {
    e.preventDefault(); if (await salvar()) toast('Salvo.');
  }
});

/* ---------- Imagens ---------- */
// Reduz a imagem (máx. 1600px) e converte para JPEG antes de enviar
function reduzirImagem(arquivo, max = 1600) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const esc = Math.min(1, max / img.width);
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * esc); cv.height = Math.round(img.height * esc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      cv.toBlob(b => b ? ok(b) : erro(new Error('Falha ao processar imagem.')), 'image/jpeg', 0.82);
    };
    img.onerror = () => erro(new Error('Arquivo de imagem inválido.'));
    img.src = URL.createObjectURL(arquivo);
  });
}
async function enviarImagem(arquivo) {
  toast('Enviando imagem...');
  const blob = await reduzirImagem(arquivo, Store.modo === 'local' ? 1280 : 1600);
  const url = await Store.uploadImagem(blob);
  toast('Imagem enviada.');
  return url;
}

$('#eArquivo').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { setCapa(await enviarImagem(f)); } catch (err) { falha(err); }
});
$('#eImagemUrl').addEventListener('change', (e) => {
  const v = e.target.value.trim();
  if (/^https?:\/\//i.test(v)) setCapa(v); else if (v) toast('Use um endereço que comece com http(s)://', true);
});
$('#btnRemoverCapa').onclick = () => { setCapa(''); $('#eArquivo').value = ''; $('#eImagemUrl').value = ''; };

/* ---------- Barra de ferramentas do editor ---------- */
let selecaoSalva = null;
const guardarSelecao = () => { const s = getSelection(); if (s.rangeCount) selecaoSalva = s.getRangeAt(0).cloneRange(); };
const restaurarSelecao = () => {
  $('#eConteudo').focus();
  if (selecaoSalva) { const s = getSelection(); s.removeAllRanges(); s.addRange(selecaoSalva); }
};
const inserirHTML = (html) => { restaurarSelecao(); document.execCommand('insertHTML', false, html); contarPalavras(); };

// Imagem no corpo do texto: envia do computador
const inputImgCorpo = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
inputImgCorpo.addEventListener('change', async () => {
  const f = inputImgCorpo.files[0]; inputImgCorpo.value = ''; if (!f) return;
  try { const url = await enviarImagem(f); inserirHTML(`<img src="${Fmt.esc(url)}" alt=""><p><br></p>`); }
  catch (err) { falha(err); }
});

$('#toolbar').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
$('#toolbar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cmd) { $('#eConteudo').focus(); document.execCommand(b.dataset.cmd, false, null); contarPalavras(); return; }
  const acao = b.dataset.acao;
  if (acao === 'html') return alternarHTML();
  if (modoHTML) return;
  guardarSelecao();
  if (acao === 'link') {
    const url = prompt('Endereço do link (https://...)');
    if (url && /^(https?:|mailto:)/i.test(url.trim())) { restaurarSelecao(); document.execCommand('createLink', false, url.trim()); }
    else if (url) toast('O link precisa começar com https://', true);
  }
  if (acao === 'imagem') {
    const url = prompt('Cole a URL da imagem.\nOu deixe em branco e clique OK para enviar do computador.');
    if (url === null) return;
    if (!url.trim()) inputImgCorpo.click();
    else if (/^https?:\/\//i.test(url.trim())) inserirHTML(`<img src="${Fmt.esc(url.trim())}" alt="">`);
    else toast('A URL precisa começar com https://', true);
  }
  if (acao === 'video') {
    const url = prompt('Link do vídeo do YouTube');
    const id = url && (url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
    if (id) inserirHTML(`<iframe src="https://www.youtube.com/embed/${id}" allowfullscreen></iframe><p><br></p>`);
    else if (url) toast('Link do YouTube inválido.', true);
  }
});
$('#toolbar select').addEventListener('change', (e) => {
  $('#eConteudo').focus();
  document.execCommand('formatBlock', false, e.target.value);
  e.target.value = 'p';
});

function alternarHTML() {
  modoHTML = !modoHTML;
  if (modoHTML) $('#eHTML').value = $('#eConteudo').innerHTML.replace(/></g, '>\n<');
  else $('#eConteudo').innerHTML = $('#eHTML').value;
  $('#eHTML').hidden = !modoHTML;
  $('#eConteudo').hidden = modoHTML;
  $('#toolbar').classList.toggle('modo-html', modoHTML);
}
$('#eHTML').addEventListener('input', contarPalavras);

/* Colar sem a formatação suja do Word/sites */
$('#eConteudo').addEventListener('paste', (e) => {
  const html = e.clipboardData.getData('text/html');
  if (!html) return;
  e.preventDefault();
  const d = document.createElement('div'); d.innerHTML = html;
  d.querySelectorAll('script,style,meta,link,title').forEach(n => n.remove());
  d.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => {
    if (!['href', 'src', 'alt'].includes(a.name)) n.removeAttribute(a.name);
  }));
  document.execCommand('insertHTML', false, d.innerHTML);
});

/* ---------- Pautas IA (Redator IA) ---------- */
const CHAVE_PAUTAS = 'portal_pautas_ia';
const diaHoje = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD
const urlSegura = (u) => /^https?:\/\//i.test(u || '') ? Fmt.esc(u) : '#';
let iaGerada = null;      // matéria gerada aguardando decisão no modal
let iaPautaAtual = null;  // índice da pauta de origem

function lerPautas() {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE_PAUTAS) || 'null');
    return d && d.dia === diaHoje() ? d : { dia: diaHoje(), pautas: [] };
  } catch { return { dia: diaHoje(), pautas: [] }; }
}
const gravarPautas = (d) => localStorage.setItem(CHAVE_PAUTAS, JSON.stringify(d));

function iaOcupado(msg) {
  $('#iaStatus').textContent = msg || '';
  $('#iaStatus').classList.toggle('carregando', !!msg);
  $$('#tela-pautas button').forEach(b => b.disabled = !!msg);
}

function renderPautas() {
  if (Store.modo !== 'nuvem') {
    $('#iaPautas').innerHTML = `<div class="box muted">O Redator IA precisa do banco de dados ligado (modo nuvem). Siga o guia em <code>supabase/LEIAME.md</code>.</div>`;
    $$('#tela-pautas form button').forEach(b => b.disabled = true);
    return;
  }
  const { pautas } = lerPautas();
  if (!pautas.length) {
    $('#iaPautas').innerHTML = `<div class="box muted ia-vazio">Nenhuma pauta hoje ainda. Clique em <strong>Buscar pautas do dia</strong>.</div>`;
    return;
  }
  const rel = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
  $('#iaPautas').innerHTML = pautas.map((p, i) => {
    const c = Store.categoria(p.categoria);
    const feita = p.materiaId ? `<a class="ia-feita" href="#editar/${Fmt.esc(p.materiaId)}">${p.publicada ? '✅ Publicada' : '📝 Rascunho criado'}: abrir</a>` : '';
    return `<article class="box ia-card">
      <div class="ia-card-topo"><span class="pill" style="--cor:${c.cor}">${Fmt.esc(c.nome)}</span>
        <span class="badge ia-rel-${Fmt.esc(p.relevancia)}">Relevância ${rel[p.relevancia] || '—'}</span></div>
      <h4>${Fmt.esc(p.titulo)}</h4>
      <p>${Fmt.esc(p.resumo)}</p>
      ${p.angulo ? `<p class="ia-angulo"><strong>Ângulo:</strong> ${Fmt.esc(p.angulo)}</p>` : ''}
      ${(p.fontes || []).length ? `<p class="ia-fontes">Fontes: ${p.fontes.slice(0, 5).map(f => `<a href="${urlSegura(f.url)}" target="_blank" rel="noopener">${Fmt.esc(f.titulo || f.url)}</a>`).join(' · ')}</p>` : ''}
      ${feita}
      <div class="ia-card-acoes">
        <button class="btn btn-sec" data-escrever="${i}">✍️ Escrever e revisar</button>
        <button class="btn" data-publicar="${i}">⚡ Escrever e publicar</button>
      </div>
      <p class="muted ia-card-status" id="iaCard${i}"></p>
    </article>`;
  }).join('');
}

$('#formPautas').addEventListener('submit', async (e) => {
  e.preventDefault();
  iaOcupado('🔎 Pesquisando as notícias do dia... isso leva de 1 a 2 minutos.');
  try {
    const { pautas } = await Store.ia('pautas', { foco: $('#iaFoco').value.trim() });
    gravarPautas({ dia: diaHoje(), pautas });
    toast(pautas.length === 1 ? "1 pauta encontrada." : `${pautas.length} pautas encontradas.`);
  } catch (err) { falha(err); }
  iaOcupado('');
  renderPautas();
});

$('#formTema').addEventListener('submit', async (e) => {
  e.preventDefault();
  const tema = $('#iaTema').value.trim();
  if (!tema) { toast('Escreva o tema da matéria.', true); return; }
  iaOcupado('✍️ Apurando e escrevendo a matéria... isso leva de 1 a 2 minutos.');
  try {
    const { materia } = await Store.ia('materia', { tema });
    iaPautaAtual = null; abrirPrevia(materia);
  } catch (err) { falha(err); }
  iaOcupado('');
});

$('#iaPautas').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-escrever],button[data-publicar]'); if (!b) return;
  const i = Number(b.dataset.escrever ?? b.dataset.publicar);
  const direto = 'publicar' in b.dataset;
  const pauta = lerPautas().pautas[i]; if (!pauta) return;
  iaOcupado(' ');
  $('#iaCard' + i).textContent = '✍️ Apurando e escrevendo... (1 a 2 minutos)';
  try {
    const { materia } = await Store.ia('materia', { pauta });
    iaPautaAtual = i;
    if (direto) {
      const salvo = await Store.save(montarMateria(materia, 'publicado'));
      marcarPauta(i, salvo, true);
      toast('⚡ Matéria publicada!');
    } else {
      abrirPrevia(materia);
    }
  } catch (err) { falha(err); }
  iaOcupado('');
  renderPautas();
});

// Deixa só tags simples no HTML que veio da IA
function limparHTMLIA(html) {
  const ok = new Set(['P', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL', 'LI', 'STRONG', 'EM', 'B', 'I', 'A', 'BR']);
  const d = document.createElement('div'); d.innerHTML = html || '';
  [...d.querySelectorAll('*')].reverse().forEach(n => {
    if (!ok.has(n.tagName)) { n.replaceWith(...n.childNodes); return; }
    const href = n.tagName === 'A' ? n.getAttribute('href') : null;
    [...n.attributes].forEach(a => n.removeAttribute(a.name));
    if (href && /^https?:\/\//i.test(href)) { n.setAttribute('href', href); n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); }
  });
  return d.innerHTML;
}

function montarMateria(m, status) {
  const cat = Store.CATEGORIAS.some(c => c.slug === m.categoria) ? m.categoria : Store.CATEGORIAS[0].slug;
  const c = Store.categoria(cat);
  const fontes = (m.fontes || []).filter(f => /^https?:\/\//i.test(f.url || ''));
  const blocoFontes = fontes.length
    ? `<p><strong>Fontes:</strong> ${fontes.map(f => `<a href="${Fmt.esc(f.url)}" target="_blank" rel="noopener">${Fmt.esc(f.titulo || f.url)}</a>`).join(', ')}</p>` : '';
  return {
    titulo: String(m.titulo || '').trim(),
    subtitulo: String(m.subtitulo || '').trim(),
    conteudo: limparHTMLIA(m.conteudo_html) + blocoFontes,
    categoria: cat,
    tags: (m.tags || []).map(String).slice(0, 8),
    autor: 'Redação Hat Trick',
    status,
    destaque: false,
    data: new Date().toISOString(),
    imagem: Store.capaPadrao(c.nome, c.cor),
    legenda: '',
  };
}

function marcarPauta(i, salvo, publicada) {
  if (i === null || i === undefined) return;
  const d = lerPautas(); if (!d.pautas[i]) return;
  d.pautas[i].materiaId = salvo.id; d.pautas[i].publicada = publicada;
  gravarPautas(d);
}

function abrirPrevia(m) {
  iaGerada = m;
  const fontes = (m.fontes || []).map(f => `<a href="${urlSegura(f.url)}" target="_blank" rel="noopener">${Fmt.esc(f.titulo || f.url)}</a>`).join(' · ');
  const c = Store.categoria(m.categoria);
  $('#iaPrevia').innerHTML = `
    <span class="pill" style="--cor:${c.cor}">${Fmt.esc(c.nome)}</span>
    <h2 class="ia-previa-titulo">${Fmt.esc(m.titulo)}</h2>
    <p class="ia-previa-sub">${Fmt.esc(m.subtitulo)}</p>
    <div class="area-texto ia-previa-corpo">${limparHTMLIA(m.conteudo_html)}</div>
    ${fontes ? `<p class="ia-fontes"><strong>Fontes:</strong> ${fontes}</p>` : ''}
    ${(m.tags || []).length ? `<p class="muted">Tags: ${m.tags.map(Fmt.esc).join(', ')}</p>` : ''}`;
  $('#iaModal').hidden = false;
}
const fecharPrevia = () => { $('#iaModal').hidden = true; iaGerada = null; };
$('#iaFechar').onclick = fecharPrevia;
$('#iaModal').addEventListener('click', (e) => { if (e.target.id === 'iaModal') fecharPrevia(); });

async function decidirPrevia(status) {
  if (!iaGerada) return;
  const botoes = $$('.ia-modal-acoes button'); botoes.forEach(b => b.disabled = true);
  try {
    const salvo = await Store.save(montarMateria(iaGerada, status));
    marcarPauta(iaPautaAtual, salvo, status === 'publicado');
    fecharPrevia();
    if (status === 'publicado') { toast('⚡ Matéria publicada!'); renderPautas(); }
    else location.hash = 'editar/' + salvo.id;
  } catch (err) { falha(err); }
  botoes.forEach(b => b.disabled = false);
}
$('#iaPublicar').onclick = () => decidirPrevia('publicado');
$('#iaRascunho').onclick = () => decidirPrevia('rascunho');

/* ---------- Configurações ---------- */
const camposCfg = ['nome', 'slogan', 'instagram', 'facebook', 'youtube', 'whatsapp'];
const idCfg = k => '#c' + k[0].toUpperCase() + k.slice(1);
async function carregarConfig() { const c = await Store.config(); camposCfg.forEach(k => $(idCfg(k)).value = c[k] || ''); }
$('#formConfig').addEventListener('submit', async (e) => {
  e.preventDefault();
  const c = {}; camposCfg.forEach(k => c[k] = $(idCfg(k)).value.trim());
  try { await Store.saveConfig(c); await aplicarMarca(); toast('Configurações salvas.'); } catch (err) { falha(err); }
});
$('#btnExportar').onclick = async () => {
  try {
    toast('Preparando backup...');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([await Store.exportar()], { type: 'application/json' }));
    a.download = `backup-materias-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  } catch (err) { falha(err); }
};
$('#importar').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  e.target.value = '';
  const aviso = Store.modo === 'local'
    ? 'Importar vai SUBSTITUIR todas as matérias deste navegador. Continuar?'
    : 'As matérias do arquivo serão adicionadas ao banco (as de mesmo endereço serão atualizadas). Continuar?';
  if (!confirm(aviso)) return;
  try { toast('Importando...'); await Store.importar(await f.text()); toast('Backup importado!'); await aplicarMarca(); await carregarConfig(); }
  catch (err) { falha(/JSON/.test(err.message) ? new Error('Arquivo inválido.') : err); }
});
$('#btnResetar').onclick = async () => {
  if (!confirm('Isso APAGA todas as matérias deste navegador e recoloca as de exemplo. Continuar?')) return;
  await Store.resetar(); toast('Matérias de exemplo restauradas.');
};
$('#btnExemplos').onclick = async () => {
  if (!confirm('Adicionar 8 matérias de exemplo ao banco de dados? (dá para excluir depois)')) return;
  try { await Store.resetar(); toast('Matérias de exemplo adicionadas.'); } catch (err) { falha(err); }
};

/* ---------- Login ---------- */
$('#formLogin').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#lErro').textContent = '';
  $('#lBotao').disabled = true; $('#lBotao').textContent = 'Entrando...';
  try {
    await Store.entrar($('#lEmail').value.trim(), $('#lSenha').value);
    $('#lSenha').value = '';
    await abrirPainel();
  } catch (err) {
    $('#lErro').textContent = err.message;
  } finally {
    $('#lBotao').disabled = false; $('#lBotao').textContent = 'Entrar';
  }
});
$('#btnSair').onclick = async () => { await Store.sair(); location.reload(); };

/* ---------- Inicialização ---------- */
async function aplicarMarca() {
  const c = await Store.config();
  $('#admNome').textContent = c.nome;
  $$('.logo-mark').forEach(el => el.textContent = (c.nome[0] || 'R').toUpperCase());
  document.title = 'Painel — ' + c.nome;
}

let painelAberto = false;
async function abrirPainel() {
  const sessao = await Store.sessao();
  if (!sessao) { $('#login').hidden = false; $('#lEmail').focus(); return; }
  $('#login').hidden = true;
  $('#usuarioEmail').textContent = Store.modo === 'nuvem' ? sessao.user.email : '';
  if (painelAberto) return abrirTela();
  painelAberto = true;
  await aplicarMarca().catch(falha);
  window.addEventListener('hashchange', abrirTela);
  abrirTela();
}

$('#eCategorias').innerHTML = Store.CATEGORIAS.map(c =>
  `<label class="check"><input type="radio" name="cat" value="${c.slug}"> <span class="pill" style="--cor:${c.cor}">${c.nome}</span></label>`).join('');
$('#fCat').innerHTML += Store.CATEGORIAS.map(c => `<option value="${c.slug}">${c.nome}</option>`).join('');
$('#admToggle').onclick = () => document.body.classList.toggle('menu-aberto');

const nuvem = Store.modo === 'nuvem';
$('#modoBanco').textContent = nuvem ? '🟢 Banco de dados on-line' : '🟡 Modo local';
$('#avisoLocal').hidden = nuvem;
$('#btnSair').hidden = !nuvem;
$('#btnResetar').hidden = nuvem;
$('#btnExemplos').hidden = !nuvem;
abrirPainel();
