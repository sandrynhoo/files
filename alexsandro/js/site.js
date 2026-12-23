(function () {
  const S = window.SITE || {};
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONES = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.4 2.2 1.9 3.8 4.1 4v3.1a7.4 7.4 0 0 1-4-1.3v6.4A6 6 0 1 1 10.6 9.3v3.2a2.9 2.9 0 1 0 2.9 2.9V3h3.1z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12c0 1.3.1 2.6.4 3.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.2.4-2.5.4-3.8s-.1-2.6-.4-3.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };
  const REDES = [
    ['instagram', 'Instagram', (h) => `https://instagram.com/${h}`],
    ['tiktok', 'TikTok', (h) => `https://www.tiktok.com/@${h}`],
    ['youtube', 'YouTube', (h) => `https://www.youtube.com/@${h}`],
  ];

  // Aceita link completo, "www...", "@perfil" ou "perfil"
  function linkRede(valor, montar) {
    const v = String(valor || '').trim();
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    if (/^(www\.)?[a-z0-9-]+\.[a-z]{2,}\//i.test(v)) return 'https://' + v;
    return montar(encodeURIComponent(v.replace(/^@/, '')));
  }
  const linkSeguro = (u) => (/^https?:\/\//i.test(u) ? u : '');

  // Topo
  document.title = S.nome || document.title;
  $('nome').textContent = S.nome || '';
  $('titulo').textContent = S.titulo || '';
  $('bio').textContent = S.bio || '';
  $('rodapeNome').textContent = S.nome || '';
  $('ano').textContent = new Date().getFullYear();
  const iniciais = (S.nome || '').split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  document.querySelector('.marca').textContent = iniciais || 'AF';
  $('foto').innerHTML = S.foto
    ? `<img src="${esc(S.foto)}" alt="Foto de ${esc(S.nome)}">`
    : `<span>${esc(iniciais)}</span>`;

  // Canais
  $('listaCanais').innerHTML = (S.canais || []).map((c) => {
    const botoes = REDES.map(([chave, rotulo, montar]) => {
      const url = linkSeguro(linkRede(c[chave], montar));
      return url
        ? `<a class="rede" href="${esc(url)}" target="_blank" rel="noopener">${ICONES[chave]}<span>${rotulo}</span><i>↗</i></a>`
        : `<span class="rede rede-off" title="Em breve">${ICONES[chave]}<span>${rotulo}</span><i>em breve</i></span>`;
    }).join('');
    return `<article class="canal${c.principal ? ' canal-principal' : ''}" style="--cor:${esc(c.cor || '#888')}">
      <div class="canal-topo">
        <h3>${esc(c.nome)}</h3>
        ${c.principal ? '<span class="selo">Principal</span>' : ''}
      </div>
      <p>${esc(c.descricao)}</p>
      <div class="redes">${botoes}</div>
    </article>`;
  }).join('');

  // Produtos
  $('listaProdutos').innerHTML = (S.produtos || []).map((p) => {
    const url = linkSeguro(String(p.link || '').trim());
    return `<article class="produto" style="--cor:${esc(p.cor || '#888')}">
      <span class="produto-status">${url ? 'Disponível' : 'Em breve'}</span>
      <h3>${esc(p.nome)}</h3>
      <p>${esc(p.descricao)}</p>
      ${url ? `<a class="botao botao-cheio" href="${esc(url)}" target="_blank" rel="noopener">Quero conhecer</a>` : ''}
    </article>`;
  }).join('');

  // Contato
  $('listaServicos').innerHTML = (S.servicos || []).map((s) => `<li>${esc(s)}</li>`).join('');
  const zap = String(S.whatsapp || '').replace(/\D/g, '');
  const contatos = [];
  if (zap) contatos.push(`<a class="botao botao-cheio" href="https://wa.me/${zap}?text=${encodeURIComponent('Olá, ' + (S.nome || '') + '! Vim pelo seu site.')}" target="_blank" rel="noopener">${ICONES.whatsapp}WhatsApp</a>`);
  if (S.email) contatos.push(`<a class="botao" href="mailto:${esc(S.email)}">${ICONES.email}${esc(S.email)}</a>`);
  $('contatoBotoes').innerHTML = contatos.join('') || '<p class="aviso">Contato em breve.</p>';
})();
