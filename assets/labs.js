(function () {
  'use strict';
  const C = window.CE, D = window.BOOK || { chapters: [] };
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => Math.round(n).toLocaleString('en-US');
  const short = (h, n) => `<bdi class="hx">${h.slice(0, n || 8)}…</bdi>`;
  const tick = () => new Promise((r) => setTimeout(r, 0));

  /* שדה ביטים: hot מסמן מה השתנה */
  function bits(el, cur, prev) {
    const n = cur.length * 8;
    if (el.childElementCount !== n) el.innerHTML = '<i></i>'.repeat(n);
    const k = el.children;
    for (let i = 0; i < n; i++) {
      const b = (cur[i >> 3] >> (7 - (i & 7))) & 1, o = prev ? (prev[i >> 3] >> (7 - (i & 7))) & 1 : b;
      k[i].className = (b ? 'on' : '') + (b !== o ? ' hot' : '');
    }
  }
  const L = {};

  L.hero = (el) => {
    const inp = $('input', el), f = $('.bits', el), hx = $('.digest', el), st = $('.status', el), rp = $('.replay', el);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let prev = null, job = 0;
    const word = new DataView(new ArrayBuffer(32)), bytes = new Uint8Array(word.buffer);
    const done = () => { const h = C.sha256(C.utf8(inp.value)); bits(f, h); hx.textContent = C.hex(h); prev = h; };
    /* מציג את מצב הפונקציה בכל סבב, ובסוף את התקציר עצמו */
    const play = (ms) => {
      const tr = [], me = ++job; C.sha256(C.utf8(inp.value), tr); const last = tr.slice(-65), t0 = performance.now(); let shown = -1;
      const step = (now) => {
        if (me !== job) return; const r = Math.max(0, Math.min(64, Math.floor((now - t0) / ms)));
        if (r !== shown) { shown = r; last[r].forEach((w, i) => word.setInt32(i * 4, w)); bits(f, bytes); hx.textContent = C.hex(bytes); st.textContent = `סבב ${r} מתוך 64`; }
        if (r < 64) requestAnimationFrame(step); else { done(); st.textContent = 'זה התקציר הסופי: 256 ביטים.'; }
      };
      requestAnimationFrame(step);
    };
    inp.addEventListener('input', () => {
      job++; const h = C.sha256(C.utf8(inp.value)), d = C.diffBits(h, prev);
      bits(f, h, prev); hx.textContent = C.hex(h); st.innerHTML = `השינוי הזה הפך <b>${d}</b> מתוך 256 ביטים.`; prev = h;
    });
    done(); st.textContent = 'זה התקציר הסופי: 256 ביטים.';
    if (rp) rp.onclick = () => { if (calm) { done(); } play(calm ? 400 : 70); };
    if (!calm && el.dataset.play !== undefined) play(22);
  };

  /* מירוץ כרייה: התוקף כורה ענף סודי בזמן שהסוחר ממתין */
  const raceP = (q, z) => { const p = 1 - q; let pm = p ** z, sum = 0, cdf = 0; for (let m = 0; m < z; m++) { sum += pm * (q / p) ** (z - m); cdf += pm; pm *= q * (z + m) / (m + 1); } return sum + 1 - cdf; };
  const raceOnce = (q, z) => { let a = 0, h = 0; while (h < z) Math.random() < q ? a++ : h++; let d = z - a; while (d > 0 && d < 70) d += Math.random() < q ? -1 : 1; return d <= 0; };
  if (window.CE_TEST) window.CE_TEST.race = { raceP, raceOnce };
  L.race = (el) => {
    el.innerHTML = `<div><label>חלקו של התוקף בכוח הכרייה <output></output><input type="range" min="5" max="45" step="5" value="20"></label>
      <label>אישורים שהסוחר ממתין להם <output></output><input type="range" min="1" max="10" value="2"></label>
      <button class="go">להריץ שוב 1,000 מתקפות</button></div><div class="viz"><div class="field" role="img"></div><p class="res" aria-live="polite"></p></div>`;
    const [q, z] = $$('input', el), [oq, oz] = $$('output', el), f = $('.field', el); f.innerHTML = '<i></i>'.repeat(1000);
    const up = () => {
      const a = q.value / 100, n = +z.value; let k = 0; oq.textContent = q.value + '%'; oz.textContent = n;
      for (const c of f.children) { const w = raceOnce(a, n); k += w; c.className = w ? 'w' : ''; }
      const x = raceP(a, n) * 100, sh = x >= 1 ? x.toFixed(1) : x >= .01 ? x.toFixed(2) : 'פחות מ־0.01';
      f.setAttribute('aria-label', `${k} מתוך 1,000 מתקפות הצליחו`);
      $('.res', el).innerHTML = `<b>${num(k)}</b> מתוך 1,000 מתקפות הצליחו. החישוב המדויק: ${sh}%.`;
    };
    q.oninput = z.oninput = up; $('.go', el).onclick = up; up();
  };

  L.avalanche = (el) => {
    el.innerHTML = `<h3>שינוי של אות אחת</h3><p>שתי הודעות כמעט זהות. הביטים שנבדלים ביניהן מסומנים.</p>
      <div class="two"><label>הודעה ראשונה<input dir="auto" value="שלחו לדנה 10"></label><label>הודעה שנייה<input dir="auto" value="שלחו לדנה 11"></label></div>
      <div class="bits"></div><p class="status" aria-live="polite"></p>`;
    const [a, b] = $$('input', el), f = $('.bits', el), s = $('.status', el);
    const up = () => {
      const x = C.sha256(C.utf8(a.value)), y = C.sha256(C.utf8(b.value)), d = C.diffBits(x, y);
      bits(f, y, x);
      s.innerHTML = d ? `<b>${d}</b> מתוך 256 ביטים שונים (${Math.round(d / 2.56)}%). בערך חצי, כפי שמצפים מערבוב טוב.` : 'אותם בתים נותנים תמיד אותו תקציר.';
    };
    a.oninput = b.oninput = up; up();
  };

  L.birthday = (el) => {
    el.innerHTML = `<h3>זוג כלשהו מול יעד מסוים</h3><p>מקצצים את SHA-256 למעט ביטים ומחפשים באמת, בדפדפן שלכם.</p>
      <div class="seg" role="group" aria-label="אורך התקציר">${[8, 12, 16].map((n) => `<button data-n="${n}" aria-pressed="${n === 12}">${n} ביטים</button>`).join('')}</div>
      <button class="go">להריץ 20 ניסויים</button>
      <div class="strip"><div class="lane"><span>זוג מתנגש</span><div class="track a"></div></div><div class="lane"><span>יעד נתון</span><div class="track b"></div></div><div class="lane"><span></span><div class="axis"></div></div></div>
      <p class="status" aria-live="polite">כל נקודה תהיה ניסוי אחד. המיקום שלה הוא מספר הניסיונות עד הצלחה.</p>`;
    let n = 12, run = 0;
    const A = $('.track.a', el), B = $('.track.b', el), ax = $('.axis', el), s = $('.status', el);
    const pos = (v) => Math.min(100, Math.log2(Math.max(1, v)) / (n + 3) * 100);
    const reset = () => {
      run++; A.innerHTML = B.innerHTML = '';
      ax.innerHTML = [0, n / 2, n].map((p) => `<bdi style="left:${pos(2 ** p)}%">${num(2 ** p)}</bdi>`).join('');
    };
    $$('.seg button', el).forEach((b) => b.onclick = () => { n = +b.dataset.n; $$('.seg button', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); reset(); s.textContent = 'אפשר להריץ שוב עם האורך החדש.'; });
    const cut = (salt, i) => { const h = C.sha256(C.utf8(salt + i)); return ((h[0] << 8) | h[1]) >> (16 - n); };
    const med = (a) => { a = a.slice().sort((x, y) => x - y); return (a[9] + a[10]) / 2; };
    $('.go', el).onclick = async () => {
      reset(); const me = run, ra = [], rb = [];
      for (let t = 0; t < 20; t++) {
        const salt = Math.random().toString(36) + '|', seen = new Set(); let i = 0;
        for (;;) { const c = cut(salt, i++); if (seen.has(c)) break; seen.add(c); }
        ra.push(i);
        const goal = cut(salt + 'goal', 0); let j = 0;
        for (;;) { if (cut(salt, j++) === goal) break; if (j % 8000 === 0) { await tick(); if (me !== run) return; } }
        rb.push(j);
        A.insertAdjacentHTML('beforeend', `<i style="left:${pos(i)}%"></i>`); B.insertAdjacentHTML('beforeend', `<i style="left:${pos(j)}%"></i>`);
        s.textContent = `ניסוי ${t + 1} מתוך 20`;
        await tick(); if (me !== run) return;
      }
      s.innerHTML = `חציון לזוג: <b>${num(med(ra))}</b> ניסיונות. חציון ליעד: <b>${num(med(rb))}</b>. זוג קל יותר פי ${num(med(rb) / med(ra))} בערך.`;
    };
    reset();
  };

  L.padding = (el) => {
    el.innerHTML = `<h3>הבתים שנכנסים לפונקציה</h3><p>כתבו הודעה וראו איך היא מתמלאת לבלוקים של 64 בתים.</p>
      <label>הודעה<input dir="auto" value="abc" maxlength="150"></label>
      <div class="seg"><button data-l="55">55 בתים</button><button data-l="56">56 בתים</button></div>
      <div class="blocks"></div>
      <ul class="legend"><li class="m">הודעה</li><li class="o">בית 0x80</li><li class="z">אפסים</li><li class="l">אורך בביטים</li></ul><p class="status" aria-live="polite"></p>`;
    const i = $('input', el);
    const up = () => {
      const m = C.utf8(i.value), p = C.pad(m); let h = '';
      for (let o = 0; o < p.length; o += 64) {
        h += '<div class="block">';
        for (let j = o; j < o + 64; j++) h += `<i class="${j < m.length ? 'm' : j === m.length ? 'o' : j >= p.length - 8 ? 'l' : 'z'}">${p[j].toString(16).padStart(2, '0')}</i>`;
        h += '</div>';
      }
      $('.blocks', el).innerHTML = h;
      const k = p.length / 64;
      $('.status', el).innerHTML = `${m.length} בתי הודעה ועוד <b>${p.length - m.length}</b> בתי ריפוד: ${k === 1 ? 'בלוק אחד' : k + ' בלוקים'}.`;
    };
    i.oninput = up; $$('.seg button', el).forEach((b) => b.onclick = () => { i.value = 'a'.repeat(+b.dataset.l); up(); }); up();
  };

  L.rounds = (el) => {
    el.innerHTML = `<h3>ביט אחד מתפשט במצב</h3><p>שתי הודעות, <bdi class="hx">abc</bdi> ו־<bdi class="hx">abb</bdi>, נבדלות בביט יחיד. הזיזו את הסבב וראו כמה מהמצב כבר שונה.</p>
      <label>סבב <output></output><input type="range" min="0" max="64" value="3" dir="ltr"></label>
      <div class="state"></div><p class="status" aria-live="polite"></p>`;
    const ta = [], tb = []; C.sha256(C.utf8('abc'), ta); C.sha256(C.utf8('abb'), tb);
    const by = (w) => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, w); return b; };
    $('.state', el).innerHTML = [...'abcdefgh'].map((x) => `<div><b>${x}</b><div class="bits w"></div></div>`).join('');
    const rows = $$('.bits', el), r = $('input', el);
    const up = () => {
      const t = +r.value; let d = 0; $('output', el).textContent = t;
      rows.forEach((x, j) => { const p = by(ta[t][j]), q = by(tb[t][j]); d += C.diffBits(p, q); bits(x, q, p); });
      $('.status', el).innerHTML = d === 0 ? 'לפני הסבב הראשון שני המצבים זהים: אלה ערכי הפתיחה של האלגוריתם.' : `אחרי סבב ${t}: <b>${d}</b> מתוך 256 ביטי מצב שונים.`;
    };
    r.oninput = up; up();
  };

  /* עץ Merkle. mode: edit (שינוי עלים) או proof (הוכחת הכללה) */
  function tree(el, items, mode, dir) {
    const n = items.length, depth = Math.log2(n), orig = C.merkle(items.map(C.utf8)); let vals = items.slice(), sel = 2;
    const lv = [];
    for (let d = depth; d >= 0; d--) lv.push(`<div class="lvl" data-d="${d}">${Array.from({ length: n >> d }, (_, i) => `<span class="node" data-d="${d}" data-i="${i}"></span>`).join('')}</div>`);
    for (let d = depth; d > 0; d--) {
      const c = n >> (d - 1); let p = '';
      for (let i = 0; i < c; i++) p += `<path data-d="${d - 1}" data-i="${i}" d="M${(i + .5) / c * 100} 100L${((i >> 1) + .5) / (c / 2) * 100} 0"/>`;
      lv.splice(lv.length - d, 0, `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"${dir === 'rtl' ? ' style="transform:scaleX(-1)"' : ''}>${p}</svg>`);
    }
    el.innerHTML = `<div class="tree" dir="${dir}" style="--n:${n}"><div class="lvl"><span class="node rootn"></span></div>${lv.join('')}
      <div class="lvl leaves">${items.map((x, i) => mode === 'edit' ? `<input aria-label="עלה ${i + 1}" dir="auto" value="${esc(x)}">` : `<button aria-pressed="${i === sel}">${esc(x)}</button>`).join('')}</div></div>
      <div class="treefoot"><p class="status" aria-live="polite"></p>${mode === 'edit' ? '<button class="reset" hidden>להחזיר למקור</button>' : ''}</div>`;
    const node = (d, i) => $(`.node[data-d="${d}"][data-i="${i}"]`, el);
    const up = () => {
      const t = C.merkle(vals.map(C.utf8)); let ch = 0;
      $$('.node,path', el).forEach((x) => x.classList.remove('hot', 'need', 'calc'));
      t.levels.forEach((l, d) => l.forEach((h, i) => {
        const x = node(d, i), hh = C.hex(h); x.textContent = hh.slice(0, 4);
        if (mode === 'edit' && hh !== C.hex(orig.levels[d][i])) { ch++; x.classList.add('hot'); const p = $(`path[data-d="${d}"][data-i="${i}"]`, el); if (p) p.classList.add('hot'); }
      }));
      const r = $('.rootn', el); r.textContent = C.hex(t.root).slice(0, 12); const s = $('.status', el);
      if (mode === 'edit') {
        const bad = C.hex(t.root) !== C.hex(orig.root); r.classList.toggle('hot', bad); $('.reset', el).hidden = !bad;
        const total = 2 * n - 1;
        s.innerHTML = bad ? `השתנו <b>${ch}</b> מתוך ${total} התקצירים בעץ, והשורש כבר לא תואם. מי ששמר רק את השורש יגלה את השינוי.` : 'השורש תואם. שנו עלה אחד ועקבו אחרי הנתיב למעלה.';
      } else {
        let i = sel; const out = [];
        for (let d = 0; d < depth; d++) { node(d, i).classList.add('calc'); $(`path[data-d="${d}"][data-i="${i}"]`, el).classList.add('hot'); node(d, i ^ 1).classList.add('need'); out.push(`${short(C.hex(t.levels[d][i ^ 1]), 4)} ${i & 1 ? 'משמאל' : 'מימין'}`); i >>= 1; }
        node(depth, 0).classList.add('calc'); r.classList.add('calc');
        s.innerHTML = `כדי להוכיח את ${esc(items[sel])} במיקום ${sel} שולחים: ${out.join(', ואז ')}. ביחד ${depth * 32} בתים. את שאר הצמתים בנתיב המאמת מחשב בעצמו.`;
      }
    };
    if (mode === 'edit') { $$('.leaves input', el).forEach((x, i) => x.oninput = () => { vals[i] = x.value; up(); }); $('.reset', el).onclick = () => { vals = items.slice(); $$('.leaves input', el).forEach((x, i) => x.value = vals[i]); up(); $('.leaves input', el).focus(); }; }
    else $$('.leaves button', el).forEach((x, i) => x.onclick = () => { sel = i; $$('.leaves button', el).forEach((y, j) => y.setAttribute('aria-pressed', i === j)); up(); });
    up();
  }
  L.herotree = (el) => tree(el, ['שינוי', 'קטן', 'בעלה', 'אחד', 'משנה', 'את', 'השורש', 'כולו'], 'edit', 'rtl');
  const head = (el, t, p) => { el.innerHTML = `<h3>${t}</h3><p>${p}</p><div></div>`; return el.lastElementChild; };
  L.merkle = (el) => tree(head(el, 'שנו עלה, עקבו אחרי השורש', 'העץ מחושב לפי הכללים של הפרק: תג 0x00 לעלה, 0x01 לצומת ו־0x02 לשורש.'), ['A', 'B', 'C', 'D'], 'edit', 'ltr');
  L.proof = (el) => tree(head(el, 'מה צריך לשלוח כדי להוכיח?', 'בחרו עלה. הצמתים המסומנים במסגרת מלאה הם ההוכחה.'), ['A', 'B', 'C', 'D'], 'proof', 'ltr');

  L.commit = (el) => {
    el.innerHTML = `<h3>מעטפה סגורה, עם סוד ובלעדיו</h3><p>בחרו תשובה. היריב רואה רק את ההתחייבות C.</p>
      <div class="seg" role="group" aria-label="תשובה"><button aria-pressed="true">כן</button><button aria-pressed="false">לא</button></div>
      <label class="chk"><input type="checkbox"> להוסיף r אקראי של 32 בתים</label>
      <p>C = <bdi class="hx c"></bdi></p><button class="go">היריב מנסה לנחש</button><p class="status" aria-live="polite"></p>`;
    const opt = ['yes', 'no'], he = ['כן', 'לא']; let v = 0, r = new Uint8Array(0);
    const com = (i, x) => C.hex(C.sha256(C.cat(C.utf8('vote|'), x, C.utf8(opt[i])))), s = $('.status', el);
    const up = () => { r = $('input', el).checked ? crypto.getRandomValues(new Uint8Array(32)) : new Uint8Array(0); $('.c', el).textContent = com(v, r).slice(0, 32) + '…'; s.textContent = ''; };
    $$('.seg button', el).forEach((b, i) => b.onclick = () => { v = i; $$('.seg button', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); up(); });
    $('input', el).onchange = up;
    $('.go', el).onclick = () => {
      const goal = com(v, r), hit = [0, 1].find((i) => com(i, new Uint8Array(0)) === goal);
      s.innerHTML = hit !== undefined ? `נחשף אחרי שני חישובים לכל היותר: התשובה היא <b>${he[hit]}</b>.` : 'שני הניסיונות נכשלו. בלי r היריב צריך לעבור על 2²⁵⁶ ערכים אפשריים לכל תשובה.';
    };
    up();
  };

  L.quiz = (el) => {
    const Q = [
      ['היריב מכין מראש שני חוזים עם אותו תקציר. איזו תכונה נשברה?', ['עמידות למציאת מקור', 'עמידות למציאת מקור שני', 'עמידות להתנגשויות'], 2, 'היריב בחר את שני המסמכים, ולכן זו התנגשות. במקור שני מסמך אחד כבר קבוע מראש.'],
      ['כמה בתי ריפוד מקבלת הודעה בת 56 בתים?', ['8', '9', '72'], 2, 'בית 0x80, אחריו 63 אפסים ושמונה בתי אורך. ההודעה גולשת לבלוק שני.'],
      ['כמה תקצירי אחים דרושים להוכחה בעץ מלא של 1,024 עלים?', ['10', '32', '512'], 0, 'רמה אחת לכל חצייה: log₂(1024) = 10. ביחד 320 בתים.'],
      ['הוכחת Merkle תקינה מול שורש שהגיע באותה הודעה. מה היא מוכיחה?', ['שהעסקה חוקית', 'רק שהפריט מתאים לשורש הזה', 'שהרשת הסכימה על הפריט'], 1, 'השולח יכול לבנות עץ ושורש משלו. את השורש צריך לקבל ממקור מהימן.'],
      ['מה עושה r סודי בהתחייבות לתשובת כן או לא?', ['מונע חישוב מראש של שתי האפשרויות', 'מכריח את המשתתף לפתוח', 'מוכיח מתי נבחרה התשובה'], 0, 'בלי r מספיקים שני חישובים. פתיחה ומועד דורשים מנגנונים נוספים.']];
    let i = 0, ok = 0;
    const show = () => {
      if (i === Q.length) { el.innerHTML = `<h3>${ok} מתוך ${Q.length} נכונות</h3><p>${ok === Q.length ? 'שליטה מלאה בפרק. אפשר להמשיך לפרק 11.' : 'ההסברים מפנים לסעיפים שכדאי לקרוא שוב.'}</p><button class="go">להתחיל מחדש</button>`; $('.go', el).onclick = () => { i = ok = 0; show(); }; return; }
      const [q, a, c, e] = Q[i];
      el.innerHTML = `<h3>בוחן קצר, שאלה ${i + 1} מתוך ${Q.length}</h3><p class="q">${q}</p><div class="ans">${a.map((x) => `<button>${x}</button>`).join('')}</div><p class="status" aria-live="polite"></p><button class="go" hidden>${i + 1 < Q.length ? 'לשאלה הבאה' : 'לתוצאה'}</button>`;
      $$('.ans button', el).forEach((b, j) => b.onclick = () => {
        $$('.ans button', el).forEach((x, k) => { x.disabled = true; if (k === c) x.classList.add('ok'); }); if (j === c) ok++; else b.classList.add('bad');
        $('.status', el).textContent = (j === c ? 'נכון. ' : 'לא מדויק. ') + e; $('.go', el).hidden = false; $('.go', el).focus({ preventScroll: true });
      });
      $('.go', el).onclick = () => { i++; show(); };
    };
    show();
  };

  /* מסע של עסקה אחת */
  L.journey = (el) => {
    const steps = ['כתיבה', 'חתימה', 'המתנה ב־Mempool', 'כרייה', 'ניסיון זיוף'];
    const d = (C.toInt(crypto.getRandomValues(new Uint8Array(32))) % (C.N - 1n)) + 1n, Q = C.pub(d);
    const S = { step: 0, amt: 40, fee: 12, tam: 0, nonce: null, tries: 0, forge: false, busy: false };
    const rivals = [31, 22, 15, 9, 4], PRE = '000', prevH = C.hex(C.sha256(C.utf8('בלוק קודם')));
    const tx = (a) => `נועה>דנה|${a}|${S.fee}`, dig = (a) => C.sha256(C.utf8(tx(a))), sig = () => C.sign(dig(S.amt), d);
    const queue = () => [...rivals.map((f) => ({ f })), { f: S.fee, me: true }].sort((a, b) => b.f - a.f || (a.me ? -1 : 1));
    const inBlock = () => queue().findIndex((x) => x.me) < 3;
    const bh = (a, n) => C.hex(C.sha256(C.utf8(`${prevH}|${C.hex(dig(a))}|${n}`)));
    const dirty = () => { S.nonce = null; S.tries = 0; S.forge = false; S.tam = 0; };
    const rng = (id, t, mn, mx, v, u) => `<label>${t} <output>${v}</output> ${u}<input type="range" data-k="${id}" min="${mn}" max="${mx}" value="${v}"></label>`;
    el.innerHTML = `<div class="steps" role="tablist">${steps.map((s, i) => `<button role="tab" data-i="${i}">${s}</button>`).join('')}</div><div class="stage"></div>`;
    const G = $('.stage', el);
    const body = [
      () => `<div><h3>נועה שולחת לדנה</h3><p>עסקה היא הודעה: מי משלם, למי, כמה ואיזו עמלה. כל שינוי בהודעה משנה את התקציר שלה.</p>${rng('amt', 'סכום', 1, 100, S.amt, 'אלף סאטושי')}${rng('fee', 'עמלה', 1, 40, S.fee, 'סאטושי לבית')}</div>
        <div class="viz"><div class="bits"></div><p>תקציר העסקה ${short(C.hex(dig(S.amt)), 16)}</p></div>`,
      () => { const g = sig(), ok = C.verify(dig(S.amt + S.tam), g, Q); return `<div><h3>רק נועה יכולה לחתום</h3><p>החתימה מחושבת כאן ב־ECDSA על העקום secp256k1, עם מפתח חד־פעמי שנוצר בדפדפן. נסו לשנות את הסכום אחרי החתימה.</p><button class="go" data-a="tam">${S.tam ? 'להחזיר את הסכום' : 'לשנות את הסכום ל־' + (S.amt + 1)}</button></div>
        <div class="viz"><dl><dt>סכום בהודעה</dt><dd>${S.amt + S.tam} אלף</dd><dt>מפתח ציבורי</dt><dd>${short(C.h32(Q[0]), 16)}</dd><dt>r</dt><dd>${short(C.h32(g.r), 16)}</dd><dt>s</dt><dd>${short(C.h32(g.s), 16)}</dd></dl><p class="verdict ${ok ? 'ok' : 'bad'}">${ok ? 'החתימה תקפה' : 'החתימה נדחתה: היא לא שייכת להודעה הזו'}</p></div>`; },
      () => `<div><h3>העמלה קובעת את המקום בתור</h3><p>במודל הזה נכנסות לבלוק שלוש עסקאות, והכורה בוחר את המשתלמות ביותר.</p>${rng('fee', 'עמלה', 1, 40, S.fee, 'סאטושי לבית')}</div>
        <div class="viz"><ol class="queue">${queue().map((x, i) => `<li class="${x.me ? 'me' : ''} ${i < 3 ? 'in' : ''}"><span>${x.me ? 'העסקה של נועה' : 'עסקה אחרת'}</span><i style="width:${x.f / 40 * 100}%"></i><bdi>${x.f}</bdi></li>`).join('')}</ol><p class="verdict ${inBlock() ? 'ok' : 'bad'}">${inBlock() ? 'נכנסת לבלוק הבא' : 'ממתינה. העלו את העמלה כדי להיכנס'}</p></div>`,
      () => `<div><h3>מחפשים מספר שמתאים</h3><p>הכורה משנה את ה־nonce עד שתקציר הבלוק מתחיל בשלושה אפסים. בממוצע נדרשים 4,096 ניסיונות. ברשת האמיתית היעד קשה בהרבה.</p>${inBlock() ? `<button class="go" data-a="mine">${S.nonce === null ? 'לכרות את הבלוק' : 'לכרות שוב'}</button>` : '<p class="verdict bad">העסקה עוד לא נכנסה לבלוק. חזרו לשלב הקודם והעלו את העמלה.</p>'}</div>
        <div class="viz"><p class="big"><bdi class="hx mh">${S.nonce === null ? '????????' : bh(S.amt, S.nonce).slice(0, 8)}</bdi></p><p class="status" aria-live="polite">${S.nonce === null ? 'עוד לא נמצא' : `נמצא אחרי ${num(S.tries)} ניסיונות, עם nonce ${num(S.nonce)}`}</p></div>`,
      () => { if (S.nonce === null) return '<div><h3>קודם צריך בלוק</h3><p>חזרו לשלב הכרייה וכרו את הבלוק, ואז נסו לזייף אותו.</p></div><div class="viz"></div>';
        const good = bh(S.amt, S.nonce), now = bh(S.amt + (S.forge ? 50 : 0), S.nonce), b = S.forge;
        return `<div><h3>לשנות את העבר</h3><p>הבלוק הבא מצביע על התקציר של הבלוק שלנו. נסו להגדיל את הסכום בדיעבד.</p><button class="go" data-a="forge">${b ? 'להחזיר את הסכום' : 'לזייף סכום של ' + (S.amt + 50)}</button></div>
        <div class="viz"><div class="chain"><div class="blk ${b ? 'bad' : ''}"><b>הבלוק שלנו</b><span>סכום ${S.amt + (b ? 50 : 0)} אלף</span><span>תקציר ${short(now)}</span></div><div class="blk ${b ? 'bad' : ''}"><b>הבלוק הבא</b><span>מצביע על ${short(good)}</span></div></div><p class="verdict ${b ? 'bad' : 'ok'}">${b ? 'השרשרת נשברה: התקציר השתנה, אין בו שלושה אפסים והמצביע לא תואם' : 'השרשרת עקבית'}</p></div>`; }];
    function field() { const f = $('.bits', G); if (f) bits(f, dig(S.amt), S.last); S.last = dig(S.amt); }
    function draw() {
      $$('.steps button', el).forEach((b, i) => { b.setAttribute('aria-selected', i === S.step); b.tabIndex = i === S.step ? 0 : -1; });
      G.innerHTML = body[S.step](); field();
      $$('input[type=range]', G).forEach((r) => r.oninput = () => {
        S[r.dataset.k] = +r.value; dirty(); r.parentElement.querySelector('output').textContent = r.value;
        const t = document.createElement('div'); t.innerHTML = body[S.step](); $('.viz', G).replaceWith($('.viz', t)); field();
      });
      $$('[data-a]', G).forEach((b) => b.onclick = async () => {
        const a = b.dataset.a;
        if (a === 'tam') S.tam = S.tam ? 0 : 1; if (a === 'forge') S.forge = !S.forge;
        if (a === 'mine') {
          if (S.busy) return; S.busy = true; b.disabled = true; S.forge = false;
          const amt = S.amt, fee = S.fee, st = Math.floor(Math.random() * 1e6); let i = 0, h;
          for (;; i++) { h = bh(amt, st + i); if (h.startsWith(PRE)) break; if (i % 60 === 0) { const m = $('.mh', G); if (m && S.step === 3) { m.textContent = h.slice(0, 8); $('.status', G).textContent = `ניסיון ${num(i + 1)}`; } await tick(); } }
          S.busy = false; if (amt !== S.amt || fee !== S.fee) return; S.nonce = st + i; S.tries = i + 1;
        }
        draw(); const x = $(`[data-a=${a}]`, G); x && x.focus({ preventScroll: true });
      });
    }
    const tabs = $$('.steps button', el);
    tabs.forEach((b, i) => { b.onclick = () => { S.step = i; draw(); }; b.onkeydown = (e) => { const m = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (m) { S.step = (S.step + m + 5) % 5; draw(); tabs[S.step].focus(); } }; });
    draw();
  };

  /* קשרים בין פרקים */
  const users = {}; D.chapters.forEach((c) => c.deps.forEach((x) => (users[x] = users[x] || []).push(c.n)));
  const ch = (n) => D.chapters[n - 1];
  const list = (a) => a.length > 8 ? a.slice(0, 8).map(link).join('') + `<span class="more">ועוד ${a.length - 8}</span>` : a.map(link).join('') || '<span class="more">אין</span>';
  const link = (n) => `<button data-n="${n}">${n}. ${esc(ch(n).title)}</button>`;
  function bindMap(el, after) {
    const nodes = $$('[data-ch]', el), info = $('.info', el);
    const pick = (n) => {
      const c = ch(n), u = users[n] || [];
      nodes.forEach((x) => { const k = +x.dataset.ch; x.classList.toggle('sel', k === n); x.classList.toggle('dep', c.deps.includes(k)); x.classList.toggle('use', u.includes(k)); x.setAttribute('aria-pressed', k === n); });
      info.innerHTML = `<h3>פרק ${n}: ${esc(c.title)}</h3><p>${esc(c.lead)}</p><div class="rel"><div class="r-dep"><h4>נשען על</h4>${list(c.deps)}</div><div class="r-use"><h4>משמש את</h4>${list(u)}</div></div><a class="cta" href="chapters/${c.slug}.html">לקרוא את פרק ${n}</a><p class="more">בערך ${Math.max(1, Math.round(c.words / 200))} דקות קריאה</p>`;
      $$('.rel button', info).forEach((b) => b.onclick = () => { pick(+b.dataset.n); const t = $(`[data-ch="${b.dataset.n}"]`, el); t.focus({ preventScroll: true }); });
      after && after(n, c.deps, u);
    };
    nodes.forEach((x) => x.onclick = () => pick(+x.dataset.ch)); pick(+(el.dataset.start || 10));
  }
  const parts = () => D.chapters.reduce((a, c) => { (a[c.part - 1] = a[c.part - 1] || { t: c.pt, c: [] }).c.push(c); return a; }, []);
  const need = (n, a = new Set()) => { ch(n).deps.forEach((x) => { if (!a.has(x)) { a.add(x); need(x, a); } }); return a; };
  const span = (a) => { const o = []; a.forEach((x) => { const l = o[o.length - 1]; if (l && x === l[1] + 1) l[1] = x; else o.push([x, x]); }); return o.map(([x, y]) => x === y ? `${x}` : `<bdi dir="ltr">${x}–${y}</bdi>`).join(', '); };
  L.map = (el) => {
    const goals = el.dataset.goals !== undefined ? [[21, 'איך כורים בלוק'], [46, 'הוכחות באפס ידע'], [49, 'Lightning'], [43, 'בורסה מבוזרת'], [61, 'לבנות Blockchain']] : [];
    el.innerHTML = `${goals.length ? `<div class="goals"><span>אני רוצה להבין:</span>${goals.map(([n, t]) => `<button data-goal="${n}" aria-pressed="false">${t}</button>`).join('')}</div>` : ''}<div class="board"><svg class="wires" aria-hidden="true"></svg>${parts().map((p) => `<div class="part"><span>${esc(p.t)}</span><div>${p.c.map((c) => `<button data-ch="${c.n}" title="${esc(c.title)}" aria-label="פרק ${c.n}: ${esc(c.title)}">${c.n}</button>`).join('')}</div></div>`).join('')}</div><div class="info" aria-live="polite"></div>`;
    const bd = $('.board', el), sv = $('.wires', el); let last;
    const wires = (n, d, u) => {
      last = [n, d, u]; const o = bd.getBoundingClientRect(); if (!o.width) return;
      const at = (k) => { const r = $(`[data-ch="${k}"]`, el).getBoundingClientRect(); return [r.x + r.width / 2 - o.x, r.y + r.height / 2 - o.y]; };
      const [x, y] = at(n), p = (k, c) => { const [a, b] = at(k), m = (y + b) / 2; return `<path class="${c}" d="M${x} ${y}C${x} ${m} ${a} ${m} ${a} ${b}"/>`; };
      sv.setAttribute('width', o.width); sv.setAttribute('height', o.height); sv.innerHTML = d.map((k) => p(k, 'dep')).join('') + u.map((k) => p(k, 'use')).join('');
    };
    const clear = () => { bd.classList.remove('routing'); $$('.route', bd).forEach((x) => x.classList.remove('route')); $$('[data-goal]', el).forEach((x) => x.setAttribute('aria-pressed', false)); };
    $$('[data-goal]', el).forEach((b) => b.onclick = () => {
      const n = +b.dataset.goal, all = [...need(n), n].sort((x, y) => x - y), w = all.reduce((t, k) => t + ch(k).words, 0);
      clear(); last = null; sv.innerHTML = ''; b.setAttribute('aria-pressed', true); bd.classList.add('routing');
      $$('[data-ch]', bd).forEach((x) => { const k = +x.dataset.ch; x.classList.remove('sel', 'dep', 'use'); x.classList.toggle('route', all.includes(k)); if (k === n) x.classList.add('sel'); });
      $('.info', el).innerHTML = `<h3>הדרך אל פרק ${n}</h3><p>${esc(ch(n).title)}. ${all.length} פרקים מתוך 64, בערך ${num(w / 200 / 60)} שעות קריאה. אפשר לדלג על השאר.</p><a class="cta" href="chapters/${ch(all[0]).slug}.html">להתחיל מפרק ${all[0]}</a><dl class="legs">${parts().map((p) => [p.t, p.c.map((c) => c.n).filter((k) => all.includes(k))]).filter((x) => x[1].length).map(([t, a]) => `<div><dt>${esc(t)}</dt><dd>${span(a)}</dd></div>`).join('')}</dl>`;
    });
    bindMap(el, (...a) => { clear(); wires(...a); }); new ResizeObserver(() => last && wires(...last)).observe(bd);
  };
  L.contents = (el) => {
    const mx = Math.max(...D.chapters.map((c) => c.words));
    el.innerHTML = `<div class="toc">${parts().map((p) => `<section><h3>${esc(p.t)}</h3>${p.c.map((c) => `<button data-ch="${c.n}"><b>${c.n}</b><span>${esc(c.title)}</span><i style="width:${c.words / mx * 100}%"></i></button>`).join('')}</section>`).join('')}</div><div class="info" aria-live="polite"></div>`;
    bindMap(el);
  };

  /* מעבדות פרקים 43, 44, 46 ו־49 */
  const fx = (n, d) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const seg = (o, on) => `<div class="seg" role="group">${o.map((t, i) => `<button data-s="${i}" aria-pressed="${i === on}">${t}</button>`).join('')}</div>`;
  const press = (el, i) => $$('.seg [data-s]', el).forEach((b, j) => b.setAttribute('aria-pressed', i === j));

  L.amm = (el) => {
    const FEE = .003; let x, y, dir = 0, log = [];
    el.innerHTML = `<h3>לסחור מול הנוסחה</h3><p>במאגר יש 100 WETH ו־10,000 דולר. בחרו כיוון וגודל, וראו כמה זה עולה לפני שמבצעים.</p>
      ${seg(['לקנות WETH', 'למכור WETH'], 0)}<label>סכום <output></output><input type="range" min="1" max="100" value="20"></label>
      <div class="plot"></div><dl class="kv"></dl><div class="row"><button class="go">לבצע את העסקה</button><button class="lite arb">סוחר ארביטראז׳ מחזיר ל־100$</button><button class="lite rs">להתחיל מחדש</button></div><p class="status" aria-live="polite"></p>`;
    const r = $('input', el), kv = $('.kv', el), st = $('.status', el);
    const amt = () => dir ? r.value / 2 : r.value * 50;
    const quote = (a) => { const e = a * (1 - FEE); return dir ? { out: y * e / (x + e), nx: x + a, ny: y - y * e / (x + e) } : { out: x * e / (y + e), ny: y + a, nx: x - x * e / (y + e) }; };
    const W = 560, H = 300, X0 = 40, sx = (v) => X0 + v / 220 * (W - X0 - 10), sy = (v) => H - 34 - v / 26000 * (H - 50);
    const draw = () => {
      const a = amt(), q = quote(a), p0 = y / x, avg = dir ? q.out / a : a / q.out, p1 = q.ny / q.nx, k = x * y; let d = '';
      for (let i = 42; i <= 220; i += 2) if (k / i <= 25500) d += (d ? 'L' : 'M') + sx(i).toFixed(1) + ' ' + sy(k / i).toFixed(1);
      const cl = (v, m) => Math.max(0, Math.min(m, v));
      $('.plot', el).innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="עקומת המאגר. מחיר לפני ${fx(p0, 2)}, אחרי ${fx(p1, 2)}"><path class="ax" d="M${X0} 12V${H - 34}H${W - 6}"/><path class="cv" d="${d}"/>
        <path class="mv" d="M${sx(cl(x, 220))} ${sy(cl(y, 25500))}L${sx(cl(q.nx, 220))} ${sy(cl(q.ny, 25500))}"/><circle class="p0" cx="${sx(cl(x, 220))}" cy="${sy(cl(y, 25500))}" r="7"/><circle class="p1" cx="${sx(cl(q.nx, 220))}" cy="${sy(cl(q.ny, 25500))}" r="7"/>
        <text x="${W - 8}" y="${H - 10}" text-anchor="end">WETH במאגר</text><text x="${X0 + 8}" y="22" text-anchor="start" direction="ltr">USD</text></svg>`;
      $('output', el).innerHTML = `<bdi>${dir ? fx(a, 1) + ' WETH' : '$' + fx(a, 0)}</bdi>`;
      kv.innerHTML = [['תקבלו', dir ? '$' + fx(q.out, 2) : fx(q.out, 6) + ' WETH'], ['מחיר שולי לפני', '$' + fx(p0, 2)], ['מחיר ממוצע שלכם', '$' + fx(avg, 2)], ['מחיר שולי אחרי', '$' + fx(p1, 2)], ['פער מהמחיר ההתחלתי', fx(Math.abs(avg / p0 - 1) * 100, 2) + '%']].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
      const hold = 100 * p0 + 10000, pool = x * p0 + y;
      st.innerHTML = log.length ? `אחרי ${log.length === 1 ? 'עסקה אחת' : log.length + ' עסקאות'}: ספקי הנזילות מחזיקים <b>$${fx(pool, 0)}</b>, לעומת $${fx(hold, 0)} אילו רק החזיקו את הנכסים. <bdi>${pool - hold >= 0 ? '+' : '−'}${fx(Math.abs(pool / hold - 1) * 100, 2)}%</bdi>` : 'עוד לא בוצעה עסקה. הנקודה הצהובה מראה לאן המאגר יזוז.';
      $('.arb', el).disabled = Math.abs(p0 - 100) < 1;
    };
    const reset = () => { x = 100; y = 10000; log = []; draw(); };
    $$('.seg button', el).forEach((b, i) => b.onclick = () => { dir = i; press(el, i); draw(); }); r.oninput = draw;
    $('.go', el).onclick = () => { const q = quote(amt()); if (q.nx < 45 || q.nx > 215) { st.textContent = 'העסקה תוציא את המאגר מתחום הגרף. הקטינו את הסכום או סחרו בכיוון השני.'; return; } x = q.nx; y = q.ny; log.push(1); draw(); };
    $('.arb', el).onclick = () => { const s = dir; dir = y / x > 100 ? 1 : 0; let lo = 0, hi = dir ? 200 : 2e4; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, q = quote(m), p = q.ny / q.nx; (dir ? p > 100 : p < 100) ? lo = m : hi = m; } const q = quote(lo); x = q.nx; y = q.ny; log.push(1); dir = s; draw(); };
    $('.rs', el).onclick = reset; reset();
  };

  L.loan = (el) => {
    const LTV = .7, LT = .8, BONUS = .05; let C = 5, D = 6000, liq = '';
    el.innerHTML = `<h3>כמה המחיר יכול לרדת?</h3><p>הפקדתם 5 ETH כשהמחיר היה 2,000$. לוו דולרים, ואז הורידו את המחיר.</p>
      <label>חוב <output></output><input type="range" class="d" min="1000" max="7000" step="100" value="6000"></label><label>מחיר ETH עכשיו <output></output><input type="range" class="p" min="800" max="2600" step="10" value="2000"></label>
      <div class="bars"></div><p class="verdict"></p><div class="row"><button class="go">להפעיל מחסל</button><button class="lite rs">להתחיל מחדש</button></div><p class="status" aria-live="polite"></p>`;
    const d = $('.d', el), p = $('.p', el), [od, op] = $$('output', el), v = $('.verdict', el), st = $('.status', el);
    const draw = () => {
      const P = +p.value, val = C * P, hf = D ? val * LT / D : Infinity, M = 13000, lp = C ? D / (C * LT) : 0;
      od.innerHTML = `<bdi>$${fx(D, 0)}</bdi>`; op.innerHTML = `<bdi>$${fx(P, 0)}</bdi>`;
      const bar = (t, n, c) => `<div class="b"><span>${t}</span><i class="${c}" style="width:${Math.min(100, n / M * 100)}%"></i><bdi>$${fx(n, 0)}</bdi></div>`;
      $('.bars', el).innerHTML = bar('שווי הבטוחה', val, 'c1') + bar('נחשב לפי סף 80%', val * LT, 'c2') + bar('חוב', D, 'c3');
      v.className = 'verdict ' + (hf >= 1 ? 'ok' : 'bad'); v.innerHTML = C < 1e-9 ? 'לא נשארה בטוחה, ונשאר חוב לא מכוסה' : hf >= 1 ? `Health Factor <bdi>${fx(hf, 4)}</bdi>. החיסול מתאפשר מתחת ל־<bdi>$${fx(lp, 0)}</bdi>` : `Health Factor <bdi>${fx(hf, 4)}</bdi>. אפשר לחסל${val < D ? ', והבטוחה כבר שווה פחות מהחוב' : ''}`;
      $('.go', el).disabled = hf >= 1 || C < 1e-9; st.innerHTML = liq || 'בפתיחה מותר ללוות עד 70% משווי הבטוחה, כלומר 7,000$. החיסול מתחיל רק בסף 80%, והפער הוא מרווח הביטחון.';
    };
    const reset = () => { C = 5; D = 6000; d.value = 6000; p.value = 2000; d.disabled = false; liq = ''; draw(); };
    d.oninput = () => { const lim = C * +p.value * LTV, want = +d.value; const cap = want > D && want > lim; D = cap ? Math.max(D, Math.floor(lim / 100) * 100) : want; d.value = D; draw(); if (cap) st.innerHTML = `במחיר הזה אפשר ללוות עד <bdi>$${fx(lim, 0)}</bdi>, שהם 70% משווי הבטוחה.`; }; p.oninput = draw; $('.rs', el).onclick = reset;
    $('.go', el).onclick = () => {
      const P = +p.value, pay = Math.min(D / 2, C * P / (1 + BONUS)), take = pay * (1 + BONUS) / P; D -= pay; C -= take; d.disabled = true;
      const hf = C * P * LT / D; liq = `המחסל החזיר <bdi>$${fx(pay, 0)}</bdi> מהחוב וקיבל <bdi>${fx(take, 3)} ETH</bdi> בשווי <bdi>$${fx(pay * (1 + BONUS), 0)}</bdi>. הבונוס, <bdi>$${fx(pay * BONUS, 0)}</bdi>, יצא מהבטוחה שלכם. ${C < 1e-9 ? `הבטוחה נגמרה ונשאר חוב לא מכוסה של <bdi>$${fx(D, 0)}</bdi>.` : hf >= 1 ? 'הפוזיציה שוב מעל הסף.' : 'גם אחרי החיסול הפוזיציה מתחת לסף, ואפשר לחסל שוב.'}`; draw();
    };
    reset();
  };

  L.sigma = (el) => {
    const P = 23, Qo = 11, g = 2, s = 3, pw = (b, e) => { let r = 1; for (let i = 0; i < ((e % Qo) + Qo) % Qo; i++) r = r * b % P; return r; }, y = pw(g, s), rnd = () => Math.floor(Math.random() * Qo);
    el.innerHTML = `<h3>לשכנע בלי לגלות</h3><p>המספרים של הפרק: <bdi>p=23, q=11, g=2</bdi>, והערך הציבורי <bdi>y=8</bdi>. רק מי שיודע את <bdi>s</bdi> אמור להצליח תמיד.</p>${seg(['יודעת את הסוד', 'מנסה לרמות', 'אותו r פעמיים'], 0)}<div class="in"></div>`;
    const I = $('.in', el); let mode = 0, T;
    const step = (n, t, v, on) => `<li class="${on ? 'on' : ''}"><b>${t}</b><span>${on ? v : ''}</span></li>`;
    const chk = (a, c, z) => { const l = pw(g, z), r = a * pw(y, c) % P; return [l === r, `<bdi>g^z = ${l}</bdi>, <bdi>a·y^c = ${r}</bdi>`]; };
    const deal = () => { T = { k: 0 }; if (mode === 0) { T.r = rnd(); T.a = pw(g, T.r); } if (mode === 1) { T.gs = rnd(); T.z = rnd(); T.a = pw(g, T.z) * pw(y, -T.gs) % P; } if (mode === 2) { T.r = rnd(); T.a = pw(g, T.r); T.c1 = rnd(); do T.c2 = rnd(); while (T.c2 === T.c1); } };
    const draw = () => {
      if (mode === 2) {
        const z1 = (T.r + T.c1 * s) % Qo, z2 = (T.r + T.c2 * s) % Qo, md = (v) => ((v % Qo) + Qo) % Qo; let iv = 1; while (md(iv * (T.c1 - T.c2)) !== 1) iv++;
        I.innerHTML = `<ol class="talk">${step(1, 'שתי שיחות עם אותו r', `התחייבות זהה, <bdi>a=${T.a}</bdi>. זה הסימן שהמאזין מחפש.`, 1)}${step(2, 'התשובות', `<bdi>c₁=${T.c1}, z₁=${z1}</bdi> וגם <bdi>c₂=${T.c2}, z₂=${z2}</bdi>`, 1)}${step(3, 'המאזין מחשב', `<bdi>s = (z₁−z₂)·(c₁−c₂)⁻¹ mod 11 = ${md(z1 - z2)}·${iv} mod 11 = ${md((z1 - z2) * iv)}</bdi>`, 1)}</ol><p class="verdict bad">הסוד נחשף: s=${md((z1 - z2) * iv)}</p><button class="go">לנסות עם מספרים אחרים</button>`;
        $('.go', I).onclick = () => { deal(); draw(); }; return;
      }
      const cheat = mode === 1, k = T.k; if (k >= 2 && !cheat) T.z = (T.r + T.c * s) % Qo; const [ok, why] = k >= 2 ? chk(T.a, T.c, T.z) : [];
      I.innerHTML = `<ol class="talk">${step(1, cheat ? 'הרמאי מנחש את האתגר מראש' : 'המוכיחה מתחייבת', cheat ? `מנחש <bdi>c=${T.gs}</bdi>, בוחר <bdi>z=${T.z}</bdi> ובונה לאחור <bdi>a=${T.a}</bdi>` : `בוחרת <bdi>r</bdi> סודי ושולחת <bdi>a=g^r=${T.a}</bdi>`, 1)}${step(2, 'המאמת שולח אתגר אקראי', `<bdi>c=${T.c}</bdi>`, k >= 1)}${step(3, cheat ? 'הרמאי עונה את מה שהכין' : 'המוכיחה עונה', cheat ? `<bdi>z=${T.z}</bdi>` : `<bdi>z=r+c·s mod 11=${T.z}</bdi>. בלי <bdi>r</bdi> אי אפשר לחלץ מזה את <bdi>s</bdi>`, k >= 2)}${step(4, 'המאמת בודק', why, k >= 2)}</ol>
        ${k >= 2 ? `<p class="verdict ${ok ? 'ok' : 'bad'}">${ok ? (cheat ? 'הרמאי עבר: הניחוש היה נכון' : 'התקבל. המאמת השתכנע ולא למד את s') : 'נדחה: הרמאי הכין תשובה לאתגר אחר'}</p>` : ''}<div class="row"><button class="go">${['לשלוח אתגר', 'לענות', 'סיבוב נוסף'][k]}</button>${cheat ? '<button class="lite many">1,000 ניסיונות רמאות</button>' : ''}</div><div class="field sm" hidden></div><p class="status" aria-live="polite"></p>`;
      $('.go', I).onclick = () => { if (k === 2) deal(); else { if (k === 0) T.c = rnd(); T.k++; } draw(); $('.go', I).focus({ preventScroll: true }); };
      const mb = $('.many', I); if (mb) mb.onclick = () => { const f = $('.field', I); let n = 0, h = ''; for (let i = 0; i < 1000; i++) { const z = rnd(), gs = rnd(), a = pw(g, z) * pw(y, -gs) % P, w = chk(a, rnd(), z)[0]; n += w; h += w ? '<i class="w"></i>' : '<i></i>'; } f.hidden = false; f.innerHTML = h; $('.status', I).innerHTML = `<b>${n}</b> הצליחו. הצפוי הוא 1 מתוך 11, בערך 91. עשרה סיבובים ברצף מורידים את הסיכוי לפחות מ־1 ל־25 מיליארד.`; };
    };
    $$('.seg button', el).forEach((b, i) => b.onclick = () => { mode = i; press(el, i); deal(); draw(); }); deal(); draw();
  };

  L.channel = (el) => {
    const CAP = 100000; let S, end, on = true;
    el.innerHTML = `<h3>ערוץ, תשלומים ומצב ישן</h3><p>Alice מימנה ערוץ של 100,000 sat. שלחו כמה תשלומים, ואז סגרו את הערוץ מהצד של Alice עם כל מצב שתרצו.</p><div class="chan"></div>
      <div class="pay"><label>סכום <output></output><input type="range" min="1000" max="50000" step="1000" value="30000"></label><div class="row"><button class="go ab">Alice משלמת ל־Bob</button><button class="lite ba">Bob משלם ל־Alice</button></div></div>
      <h4>איזה מצב Alice מפרסמת בשרשרת?</h4><div class="states"></div><label class="chk"><input type="checkbox" checked> Bob, או Watchtower מטעמו, צופה בשרשרת בחלון התגובה</label><p class="verdict" hidden></p><p class="status" aria-live="polite"></p><button class="lite rs">לפתוח ערוץ חדש</button>`;
    const r = $('input[type=range]', el), o = $('output', el), st = $('.status', el), v = $('.verdict', el), cb = $('input[type=checkbox]', el);
    const split = (a, b) => `<div class="split"><i style="flex-grow:${a}">${a >= 12000 ? `Alice <bdi>${num(a)}</bdi>` : ''}</i><i class="bob" style="flex-grow:${b}">${b >= 12000 ? `Bob <bdi>${num(b)}</bdi>` : ''}</i></div>`;
    const draw = () => {
      const a = S[S.length - 1], m = +r.value; o.innerHTML = `<bdi>${num(m)} sat</bdi>`; const sh = end === null ? [a, CAP - a] : end;
      $('.chan', el).innerHTML = split(...sh) + `<p>${end === null ? `מצב ${S.length - 1}. ${S.length > 1 ? `${S.length - 1} תשלומים, ואף אחד מהם לא נרשם בשרשרת.` : 'רק עסקת המימון רשומה בשרשרת.'}` : 'הערוץ נסגר. זו החלוקה בשרשרת.'}</p>`;
      $('.ab', el).disabled = end !== null || a < m; $('.ba', el).disabled = end !== null || CAP - a < m;
      $('.states', el).innerHTML = S.map((x, i) => `<button data-i="${i}" ${end !== null ? 'disabled' : ''}><b>מצב ${i}</b><span>Alice <bdi>${num(x)}</bdi></span><small>${i === S.length - 1 ? 'נוכחי' : 'בוטל'}</small></button>`).join('');
      $$('.states button', el).forEach((b) => b.onclick = () => close(+b.dataset.i));
      if (end === null) { v.hidden = true; st.textContent = a < m ? 'ל־Alice אין מספיק יתרה בצד שלה. קיבולת הערוץ אינה הנזילות בכל כיוון.' : CAP - a < m ? 'ל־Bob אין כרגע מספיק יתרה כדי לשלם את הסכום הזה בחזרה.' : ''; }
    };
    const close = (i) => {
      const cur = S[S.length - 1], x = S[i], old = i < S.length - 1; v.hidden = false;
      if (!old) { end = [x, CAP - x]; v.className = 'verdict ok'; v.textContent = 'סגירה תקינה'; st.textContent = 'זה המצב האחרון ששניהם חתמו עליו. החלק של Alice משתחרר אחרי השהיה.'; }
      else if (on) { end = [0, CAP]; v.className = 'verdict bad'; v.textContent = 'Bob הפעיל את נתיב הענישה וקיבל הכול'; st.innerHTML = `Alice מסרה את סוד הביטול של מצב ${i} כשעברו למצב הבא. ${x > cur ? `היא ניסתה להרוויח <bdi>${num(x - cur)}</bdi> sat והפסידה <bdi>${num(cur)}</bdi>.` : 'המצב הישן אפילו לא היה טוב יותר עבורה.'}`; }
      else { end = [x, CAP - x]; v.className = 'verdict bad'; v.textContent = 'המצב הישן התקבל, כי איש לא הגיב בזמן'; st.innerHTML = x > cur ? `Bob הפסיד <bdi>${num(x - cur)}</bdi> sat. המפתחות שלו תקינים, אבל בלי צופה הם לא מספיקים.` : 'ל־Bob לא נגרם כאן הפסד, אבל ההגנה שלו לא פעלה.'; }
      draw();
    };
    const pay = (d) => { S.push(S[S.length - 1] + d * +r.value); draw(); };
    $('.ab', el).onclick = () => pay(-1); $('.ba', el).onclick = () => pay(1); r.oninput = draw; cb.onchange = () => { on = cb.checked; };
    const reset = () => { S = [CAP]; end = null; draw(); }; $('.rs', el).onclick = reset; reset();
  };

  $$('[data-lab]').forEach((el) => L[el.dataset.lab](el));
})();
