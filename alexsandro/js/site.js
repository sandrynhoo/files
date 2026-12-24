(function () {
  const S = window.SITE || {};
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONES = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.4 2.2 1.9 3.8 4.1 4v3.1a7.4 7.4 0 0 1-4-1.3v6.4A6 6 0 1 1 10.6 9.3v3.2a2.9 2.9 0 1 0 2.9 2.9V3h3.1z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12c0 1.3.1 2.6.4 3.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.2.4-2.5.4-3.8s-.1-2.6-.4-3.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z"/></svg>',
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
  const arroba = (v) => {
    const t = String(v || '').trim();
    if (!t) return '';
    if (!/^https?:|\//i.test(t)) return '@' + t.replace(/^@/, '');
    const m = t.match(/@([\w.-]+)/) || t.match(/\.com\/([\w.-]+)/);
    return m ? '@' + m[1] : '';
  };

  // Topo
  const nome = S.nome || '';
  const partes = nome.trim().split(/\s+/);
  const iniciais = partes.filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'AF';
  document.title = nome || document.title;
  $('nome').innerHTML = partes.length > 1
    ? `<span>${esc(partes.slice(0, -1).join(' '))}</span><span class="nome-contorno">${esc(partes.at(-1))}</span>`
    : `<span>${esc(nome)}</span>`;
  $('titulo').textContent = S.titulo || '';
  $('marca').textContent = iniciais;
  $('rodapeNome').textContent = nome;
  if (S.rodape) $('rodapeExtra').innerHTML = ` <span class="rodape-ponto">•</span> ${esc(S.rodape)}`;
  $('ano').textContent = new Date().getFullYear();
  $('foto').innerHTML = S.foto
    ? `<img src="${esc(S.foto)}" alt="Foto de ${esc(nome)}">`
    : `<span>${esc(iniciais)}</span>`;

  const canais = S.canais || [];

  // Cartões
  $('listaCanais').innerHTML = canais.map((c, i) => {
    const botoes = REDES.map(([chave, rotulo, montar]) => {
      const url = linkRede(c[chave], montar);
      const ok = /^https?:\/\//i.test(url);
      const sub = ok ? (arroba(c[chave]) || 'Seguir') : 'em breve';
      const miolo = `<span class="rede-icone">${ICONES[chave]}</span><span class="rede-texto"><strong>${rotulo}</strong><small>${esc(sub)}</small></span><span class="rede-seta" aria-hidden="true">↗</span>`;
      return ok
        ? `<a class="rede" href="${esc(url)}" target="_blank" rel="noopener">${miolo}</a>`
        : `<span class="rede rede-off">${miolo}</span>`;
    }).join('');
    return `<article class="canal" style="--cor:${esc(c.cor || '#888')}; --atraso:${i * 120}ms">
      <span class="canal-fantasma" aria-hidden="true">${esc(c.nome)}</span>
      <div class="canal-cabeca">
        <span class="canal-num">${String(i + 1).padStart(2, '0')}</span>
        <h3>${esc(c.nome)}</h3>
      </div>
      ${c.descricao ? `<p>${esc(c.descricao)}</p>` : ''}
      <div class="redes">${botoes}</div>
    </article>`;
  }).join('');

  // Sobre
  const sobre = S.sobre || [];
  if (sobre.length) {
    $('sobreTexto').innerHTML = sobre.map((t) => `<p>${esc(t)}</p>`).join('');
    $('destaques').innerHTML = (S.destaques || []).map((d) =>
      `<div class="destaque"><strong>${esc(d.valor)}</strong><span>${esc(d.rotulo)}</span></div>`).join('');
  } else {
    $('sobre').remove();
    document.querySelector('.menu a[href="#sobre"]')?.remove();
  }

  // Cartões aparecem ao rolar
  const cards = document.querySelectorAll('.canal');
  const blocos = document.querySelectorAll('.canal, .sobre');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((itens) => itens.forEach((it) => {
      if (it.isIntersecting) { it.target.classList.add('visivel'); io.unobserve(it.target); }
    }), { threshold: 0.15 });
    blocos.forEach((c) => { c.classList.add('animar'); io.observe(c); });
  }

  // Brilho que segue o mouse nos cartões
  cards.forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // Menu hambúrguer
  const botao = $('menuBotao'), menu = $('menu');
  const abrir = (sim) => {
    botao.setAttribute('aria-expanded', String(sim));
    document.body.classList.toggle('menu-aberto', sim);
  };
  botao.addEventListener('click', (e) => { e.stopPropagation(); abrir(botao.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false); });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) abrir(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { abrir(false); botao.focus(); } });
})();
