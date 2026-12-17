(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const root = document.documentElement.dataset.root, B = window.BOOK.chapters, art = $('#chapter'), me = art ? +art.dataset.chapter : 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get: (k, f) => { try { return JSON.parse(localStorage.getItem('ce:' + k)) ?? f; } catch { return f; } }, set: (k, v) => { try { localStorage.setItem('ce:' + k, JSON.stringify(v)); } catch { /* אחסון חסום */ } } };
  const read = new Set(store.get('read', []));

  const toast = $('.toast'); let tt;
  const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 3200); };

  /* תפריט פרקים */
  const menu = $('#menu'), search = $('#search');
  function drawMenu() {
    let part = 0, h = `<form method="dialog"><h2>כל הפרקים</h2><button>סגירה</button></form><p class="count">${read.size ? `קראתם ${read.size} מתוך 64` : 'פרקים שתסמנו כנקראו יופיעו כאן'}</p>`;
    B.forEach((c) => { if (c.part !== part) { h += `${part ? '</ol></section>' : ''}<section><h3>${esc(c.pt)}</h3><ol start="${c.n}">`; part = c.part; } h += `<li class="${read.has(c.n) ? 'read' : ''}"><a href="${root}chapters/${c.slug}.html"${c.n === me ? ' aria-current="page"' : ''}>${esc(c.title)}</a></li>`; });
    menu.innerHTML = h + '</ol></section>';
  }
  const open = { menu: () => { drawMenu(); menu.showModal(); const c = $('[aria-current]', menu); if (c) c.scrollIntoView({ block: 'center' }); }, search: () => { search.showModal(); $('#q').focus(); load(); find(); } };
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); if (!search.open) open.search(); } });
  [menu, search].forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('a')) d.close(); }));

  /* חיפוש: האינדקס נטען פעם אחת, רק כשפותחים */
  const hits = $('.hits'), q = $('#q'); let idx = null, asked = false, timer;
  const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, '').replace(/[־–—-]/g, ' ').replace(/\s+/g, ' ').trim();
  function load() {
    if (asked) return; asked = true; const s = document.createElement('script'); s.src = root + 'assets/search.js';
    s.onload = () => { idx = window.SEARCH.map((r) => ({ ...r, nt: norm(r.t + ' ' + (r.a || '')), nx: norm(r.x) })); find(); };
    s.onerror = () => { asked = false; hits.innerHTML = '<p>החיפוש לא נטען. סגרו ופתחו שוב את החלון.</p>'; }; document.head.append(s);
  }
  const mark = (s, w) => { const e = esc(s); return w.length ? e.replace(new RegExp('(' + w.map((x) => esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'), '<mark>$1</mark>') : e; };
  function find() {
    const v = norm(q.value), w = v.split(' ').filter(Boolean);
    if (!idx) { hits.innerHTML = '<p>טוען את האינדקס…</p>'; return; }
    if (!v) { hits.innerHTML = '<p>אפשר לחפש בכל הפרקים ובמילון, בעברית ובאנגלית.</p>'; return; }
    const r = []; for (const it of idx) { if (!w.every((x) => it.nt.includes(x) || it.nx.includes(x))) continue; r.push([w.reduce((n, x) => n + (it.nt.includes(x) ? 6 : 1), 0) + (it.nt.includes(v) ? 10 : 0) + (it.nt.startsWith(v) ? 8 : 0) + (it.nx.includes(v) ? 3 : 0), it]); }
    r.sort((a, b) => b[0] - a[0]);
    hits.innerHTML = r.length ? `<p>${r.length > 30 ? `30 התוצאות הקרובות מתוך ${r.length}` : `${r.length} תוצאות`}</p>` + r.slice(0, 30).map(([, it]) => {
      let p = it.x.toLowerCase().indexOf(w[0]); p = Math.max(0, p - 50); const cut = (p ? '…' : '') + it.x.slice(p, p + 170) + '…';
      return `<a href="${root}${it.c ? 'chapters/' : ''}${it.u}"><small>${it.c ? `פרק ${it.c}` : 'מילון'}</small><b>${mark(it.t, w)}</b><span>${mark(cut, w)}</span></a>`;
    }).join('') : '<p>אין תוצאות. נסו מילה אחת, או את המונח באנגלית.</p>';
  }
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(find, 90); });
  q.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); search.close(); } });
  $('form', search).addEventListener('submit', (e) => { if (document.activeElement === q) { e.preventDefault(); const a = $('a', hits); if (a) a.click(); } });

  /* מונחים ומקורות במקום */
  const pop = $('.pop'), T = $('#terms') ? JSON.parse($('#terms').textContent) : {};
  function show(t, h) { pop.innerHTML = h; pop.hidden = false; const r = t.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.x + r.width / 2 - w / 2)) + 'px'; pop.style.top = (r.bottom + pop.offsetHeight + 12 > innerHeight ? Math.max(8, r.top - pop.offsetHeight - 8) : r.bottom + 8) + 'px'; }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('.term'), f = e.target.closest('.ref'), o = e.target.closest('[data-open]'), cp = e.target.closest('[data-copy]');
    if (o) open[o.dataset.open]();
    if (t && T[t.dataset.term]) { e.preventDefault(); const g = T[t.dataset.term]; show(t, `<b>${esc(g.h)}</b> <bdi>${esc(g.e)}</bdi><p>${esc(g.d)}</p><a href="${root}glossary.html#glossary-${t.dataset.term}">למילון</a>`); }
    else if (f && document.getElementById(f.hash.slice(1))) { e.preventDefault(); const li = document.getElementById(f.hash.slice(1)), a = $('a', li), n = $('.source-note', li); show(f, `<b>${a ? a.outerHTML : ''}</b>${n ? n.outerHTML : ''}<a href="${f.getAttribute('href')}">לרשימת המקורות</a>`); }
    else if (!e.target.closest('.pop')) pop.hidden = true; else if (e.target.closest('.pop a')) setTimeout(() => { pop.hidden = true; });
    if (cp) { const tx = cp.closest('figure').querySelector('code').textContent; (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(() => { cp.textContent = 'הועתק'; setTimeout(() => { cp.textContent = 'להעתיק'; }, 1500); }, () => say('הדפדפן חסם את ההעתקה. סמנו את הקוד והעתיקו ידנית.')); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.hidden = true; });

  /* פרק: התקדמות, סעיף נוכחי והגדרות */
  if (art) {
    const secs = $$('#chapter section[id]'), bar = $('.progress'), now = $('.now'), live = $('.live'), rail = $$('.rail li a'), top = B[me - 1].title; let last = -2;
    const tl = (s) => $('h2', s).textContent;
    bar.innerHTML = secs.map((s) => `<a href="#${s.id}" title="${esc(tl(s))}" aria-label="${esc(tl(s))}"></a>`).join('');
    const tick = () => {
      let k = -1; for (let i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top < innerHeight * .4) k = i; else break; }
      if (k === last) return; last = k;
      [...bar.children].forEach((a, i) => { a.className = i < k ? 'done' : i === k ? 'cur' : ''; });
      rail.forEach((a, i) => { if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      now.textContent = k < 0 ? `${me}. ${top}` : tl(secs[k]);
      if (live) live.innerHTML = (k < 0 ? [] : secs[k].dataset.terms.split(' ').filter(Boolean)).map((x) => `<p><b>${esc(T[x].h)}</b> ${esc(T[x].d)}</p>`).join('');
      if (k >= 0) store.set('last', { n: me, id: secs[k].id });
    };
    let q2 = false; addEventListener('scroll', () => { pop.hidden = true; if (!q2) { q2 = true; requestAnimationFrame(() => { q2 = false; tick(); }); } }, { passive: true }); tick();
    if (innerWidth <= 1000 && $('.rail details')) $('.rail details').open = false;
    const done = $('.done'), upd = () => { const r = read.has(me); done.setAttribute('aria-pressed', r); done.textContent = r ? 'סומן כנקרא' : 'לסמן שקראתי'; };
    done.onclick = () => { if (!read.delete(me)) read.add(me); store.set('read', [...read]); upd(); }; upd();
    const sh = document.createElement('button'), de = document.documentElement; const lbl = () => { sh.textContent = de.dataset.sheet === 'dark' ? 'דף בהיר' : 'דף כהה'; };
    sh.onclick = () => { if (de.dataset.sheet === 'dark') delete de.dataset.sheet; else de.dataset.sheet = 'dark'; try { localStorage.setItem('ce:sheet', de.dataset.sheet || 'light'); } catch { /* אחסון חסום */ } lbl(); }; lbl(); $('.top nav').prepend(sh);
  }
  /* המעבדות והפונטים משנים גבהים, לכן חוזרים ליעד הקישור אחרי שהעמוד מוכן */
  if (location.hash) document.fonts.ready.then(() => { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); });
  /* עמוד הבית: להמשיך מהמקום האחרון */
  const res = $('[data-resume]'), l = store.get('last', null);
  if (res && l && B[l.n - 1]) { res.href = `chapters/${B[l.n - 1].slug}.html#${l.id}`; res.textContent = `להמשיך בפרק ${l.n}`; }
  $$('.board [data-ch]').forEach((b) => { if (read.has(+b.dataset.ch)) b.classList.add('read'); });

  /* מילון */
  const gf = $('#gf');
  if (gf) { const rows = $$('.g').map((g) => [g, norm(g.textContent)]); gf.oninput = () => { const v = norm(gf.value); let n = 0; rows.forEach(([g, x]) => { const s = x.includes(v); g.hidden = !s; n += s; }); $('#gc').textContent = v ? (n ? `${n} מושגים מתאימים` : 'אין מושג מתאים. נסו חלק מהמילה.') : ''; }; }

  /* מעבדת מחירים, פרק 1 */
  $$('[data-price-lab]').forEach((lab) => { const g = (n) => +$(`[name=${n}]`, lab).value, set = (s, v) => { $(s, lab).textContent = v; }; const up = () => { const m = g('amount'), p = g('old-price'), n = g('new-price'); $$('input', lab).forEach((i) => set(`[data-value="${i.name}"]`, i.value)); set('[data-before]', (m / p).toFixed(2)); set('[data-after]', (m / n).toFixed(2)); set('[data-price-change]', ((n / p - 1) * 100).toFixed(1) + '%'); set('[data-power-change]', ((p / n - 1) * 100).toFixed(1) + '%'); }; $$('input', lab).forEach((i) => i.addEventListener('input', up)); up(); });
})();
