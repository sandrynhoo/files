/* ==========================================================
   Painel administrativo (estilo WordPress)
   ========================================================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
let editandoId = null;
let capaAtual = '';
let modoHTML = false;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

function statusDe(m) {
  if (m.status !== 'publicado') return ['Rascunho', 'rascunho'];
  if (new Date(m.data) > new Date()) return ['Agendada', 'agendada'];
  return ['Publicada', 'publicado'];
}

/* ---------- Navegação ---------- */
function abrirTela() {
  const h = location.hash.replace('#', '') || 'painel';
  const [tela, id] = h.split('/');
  const mapa = { painel: 'painel', materias: 'materias', nova: 'editor', editar: 'editor', config: 'config' };
  const alvo = mapa[tela] || 'painel';
  $$('.tela').forEach(t => t.classList.toggle('ativa', t.id === 'tela-' + alvo));
  const menuAtivo = tela === 'editar' ? 'materias' : alvo;
  $$('.adm-menu nav a').forEach(a => a.classList.toggle('ativo', a.dataset.tela === menuAtivo));
  document.body.classList.remove('menu-aberto');
  const titulos = { painel: 'Painel', materias: 'Matérias', editor: tela === 'editar' ? 'Editar matéria' : 'Nova matéria', config: 'Configurações' };
  $('#admTitulo').textContent = titulos[alvo];

  if (alvo === 'painel') renderPainel();
  if (alvo === 'materias') renderTabela();
  if (alvo === 'editor') carregarEditor(tela === 'editar' ? id : null);
  if (alvo === 'config') carregarConfig();
}

/* ---------- Painel ---------- */
function renderPainel() {
  const todas = Store.all();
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
function renderTabela() {
  const st = $('#fStatus').value, cat = $('#fCat').value, q = $('#fBusca').value.toLowerCase();
  const lista = Store.all()
    .filter(m => !st || m.status === st)
    .filter(m => !cat || m.categoria === cat)
    .filter(m => !q || (m.titulo + ' ' + m.autor).toLowerCase().includes(q))
    .sort((a, b) => new Date(b.data) - new Date(a.data));

  $('#tabela').innerHTML = lista.length ? lista.map(m => {
    const [txt, cls] = statusDe(m);
    const c = Store.categoria(m.categoria);
    return `<tr>
      <td class="col-titulo">
        <a href="#editar/${m.id}" class="t">${Fmt.esc(m.titulo || '(sem título)')}</a>${m.destaque ? ' <span class="estrela" title="Destaque">★</span>' : ''}
        <div class="acoes-linha">
          <a href="#editar/${m.id}">Editar</a> |
          <a href="index.html${m.status === 'publicado' ? '' : '?previa=1'}#/materia/${m.slug}" target="_blank">Ver</a> |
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

$('#tabela').addEventListener('click', (e) => {
  const del = e.target.dataset.del, dup = e.target.dataset.dup;
  if (del) {
    e.preventDefault();
    if (confirm('Excluir esta matéria definitivamente?')) { Store.remove(del); renderTabela(); toast('Matéria excluída.'); }
  }
  if (dup) {
    e.preventDefault();
    const m = { ...Store.get(dup) };
    delete m.id; m.titulo += ' (cópia)'; m.slug = ''; m.status = 'rascunho'; m.views = 0; m.data = new Date().toISOString();
    Store.save(m); renderTabela(); toast('Matéria duplicada como rascunho.');
  }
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
  $('#capaPrevia').innerHTML = capaAtual ? `<img src="${capaAtual}" alt="">` : '<span>Nenhuma imagem</span>';
}

function carregarEditor(id) {
  const m = id ? Store.get(id) : null;
  if (id && !m) { location.hash = 'materias'; return; }
  editandoId = m ? m.id : null;
  if (modoHTML) alternarHTML();
  $('#eTitulo').value = m?.titulo || '';
  $('#eSubtitulo').value = m?.subtitulo || '';
  $('#eConteudo').innerHTML = m?.conteudo || '';
  $('#eStatus').value = m?.status || 'rascunho';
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
  const m = editandoId && Store.get(editandoId);
  $('#ePermalink').textContent = '#/materia/' + (m?.slug || Store.slugify($('#eTitulo').value || 'nova-materia'));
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
  const atual = editandoId ? Store.get(editandoId) : {};
  const cat = $('#eCategorias input:checked')?.value || Store.CATEGORIAS[0].slug;
  return {
    ...atual,
    id: editandoId || undefined,
    titulo: $('#eTitulo').value.trim(),
    subtitulo: $('#eSubtitulo').value.trim(),
    conteudo: $('#eConteudo').innerHTML,
    status: $('#eStatus').value,
    data: new Date($('#eData').value || Date.now()).toISOString(),
    destaque: $('#eDestaque').checked,
    autor: $('#eAutor').value.trim() || 'Redação',
    tags: $('#eTags').value.split(',').map(t => t.trim()).filter(Boolean),
    categoria: cat,
    imagem: capaAtual || Store.capaPadrao(Store.categoria(cat).nome, Store.categoria(cat).cor),
    legenda: $('#eLegenda').value.trim(),
  };
}

function salvar() {
  const m = coletar();
  if (!m.titulo) { toast('Informe o título.'); $('#eTitulo').focus(); return null; }
  try {
    const salvo = Store.save(m);
    editandoId = salvo.id;
    localStorage.setItem('portal_ultimo_autor', m.autor);
    if (!capaAtual) setCapa(salvo.imagem);
    $('#btnExcluir').hidden = false;
    $('#autosalvo').textContent = 'Salvo às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (!location.hash.startsWith('#editar/')) history.replaceState(null, '', '#editar/' + salvo.id);
    $('#admTitulo').textContent = 'Editar matéria';
    atualizarPermalink();
    return salvo;
  } catch (err) {
    toast('Sem espaço de armazenamento: use imagens menores ou por URL.');
    console.error(err); return null;
  }
}

$('#formMateria').addEventListener('submit', (e) => {
  e.preventDefault();
  const s = salvar();
  if (s) toast(s.status === 'publicado' ? (statusDe(s)[1] === 'agendada' ? 'Matéria agendada!' : 'Matéria publicada!') : 'Rascunho salvo.');
});
$('#btnPrevia').onclick = () => {
  const s = salvar();
  if (s) window.open(`index.html?previa=1#/materia/${s.slug}`, '_blank');
};
$('#btnExcluir').onclick = () => {
  if (editandoId && confirm('Excluir esta matéria definitivamente?')) {
    Store.remove(editandoId); toast('Matéria excluída.'); location.hash = 'materias';
  }
};
$('#eStatus').addEventListener('change', () => {
  $('#btnSalvar').textContent = $('#eStatus').value === 'publicado' ? 'Publicar' : 'Salvar rascunho';
});

/* Atalho Ctrl+S */
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's' && $('#tela-editor').classList.contains('ativa')) {
    e.preventDefault(); if (salvar()) toast('Salvo.');
  }
});

/* Barra de ferramentas do editor */
$('#toolbar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cmd) { $('#eConteudo').focus(); document.execCommand(b.dataset.cmd, false, null); }
  const acao = b.dataset.acao;
  if (acao === 'html') return alternarHTML();
  if (modoHTML) return;
  $('#eConteudo').focus();
  if (acao === 'link') {
    const url = prompt('Endereço do link (https://...)');
    if (url) document.execCommand('createLink', false, url);
  }
  if (acao === 'imagem') {
    const url = prompt('URL da imagem');
    if (url) document.execCommand('insertHTML', false, `<img src="${Fmt.esc(url)}" alt="">`);
  }
  if (acao === 'video') {
    const url = prompt('Link do vídeo do YouTube');
    const id = url && (url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
    if (id) document.execCommand('insertHTML', false, `<iframe src="https://www.youtube.com/embed/${id}" allowfullscreen></iframe><p><br></p>`);
    else if (url) toast('Link do YouTube inválido.');
  }
  contarPalavras();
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

/* Colar como texto limpo (evita lixo de formatação do Word/sites) */
$('#eConteudo').addEventListener('paste', (e) => {
  const html = e.clipboardData.getData('text/html');
  if (!html) return;
  e.preventDefault();
  const d = document.createElement('div'); d.innerHTML = html;
  d.querySelectorAll('script,style,meta,link').forEach(n => n.remove());
  d.querySelectorAll('*').forEach(n => { n.removeAttribute('style'); n.removeAttribute('class'); });
  document.execCommand('insertHTML', false, d.innerHTML);
});

/* Imagem destacada: upload é reduzido para caber no armazenamento */
$('#eArquivo').addEventListener('change', (e) => {
  const f = e.target.files[0]; if (!f) return;
  const img = new Image();
  img.onload = () => {
    const max = 1280, esc = Math.min(1, max / img.width);
    const cv = document.createElement('canvas');
    cv.width = img.width * esc; cv.height = img.height * esc;
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    setCapa(cv.toDataURL('image/jpeg', 0.8));
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(f);
});
$('#eImagemUrl').addEventListener('change', (e) => { if (e.target.value) setCapa(e.target.value.trim()); });
$('#btnRemoverCapa').onclick = () => { setCapa(''); $('#eArquivo').value = ''; $('#eImagemUrl').value = ''; };

/* ---------- Configurações ---------- */
const camposCfg = ['nome', 'slogan', 'instagram', 'facebook', 'youtube', 'whatsapp'];
const idCfg = k => '#c' + k[0].toUpperCase() + k.slice(1);
function carregarConfig() { const c = Store.config(); camposCfg.forEach(k => $(idCfg(k)).value = c[k] || ''); }
$('#formConfig').addEventListener('submit', (e) => {
  e.preventDefault();
  const c = {}; camposCfg.forEach(k => c[k] = $(idCfg(k)).value.trim());
  Store.saveConfig(c); aplicarMarca(); toast('Configurações salvas.');
});
$('#btnExportar').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([Store.exportar()], { type: 'application/json' }));
  a.download = `backup-materias-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
};
$('#importar').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { Store.importar(await f.text()); toast('Backup importado!'); aplicarMarca(); carregarConfig(); }
  catch { toast('Arquivo inválido.'); }
  e.target.value = '';
});
$('#btnResetar').onclick = () => {
  if (confirm('Isso APAGA todas as matérias e recoloca as de exemplo. Continuar?')) { Store.resetar(); Store.all(); toast('Matérias de exemplo restauradas.'); }
};

/* ---------- Inicialização ---------- */
function aplicarMarca() {
  const c = Store.config();
  $('#admNome').textContent = c.nome;
  $('.adm-marca .logo-mark').textContent = (c.nome[0] || 'R').toUpperCase();
  document.title = 'Painel — ' + c.nome;
}
$('#eCategorias').innerHTML = Store.CATEGORIAS.map(c =>
  `<label class="check"><input type="radio" name="cat" value="${c.slug}"> <span class="pill" style="--cor:${c.cor}">${c.nome}</span></label>`).join('');
$('#fCat').innerHTML += Store.CATEGORIAS.map(c => `<option value="${c.slug}">${c.nome}</option>`).join('');
$('#admToggle').onclick = () => document.body.classList.toggle('menu-aberto');
aplicarMarca();
window.addEventListener('hashchange', abrirTela);
abrirTela();
