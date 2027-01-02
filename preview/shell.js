/* The app around everything: one bar (Report, Body, Learn), the live 3D body, the dua, and doctor visit mode.
   The body runs in a frame from this same site, so a report that is open stays exactly where it was. */
{
  const $ = i => document.getElementById(i), V = document.currentScript.src.split('v=')[1] || '';
  const KNOWN = /^(liver|gallbladder|pancreas|spleen|stomach|thyroid|bladder|prostate|kidneys|bowel|heart|brain|lungs|vessels|bones|joints|marrow|uterus)$/, PAGE = /^(home|read|check|report|xray)$/;
  const stage = $('body3d'), fr = document.createElement('iframe'); fr.title = '3D body'; fr.src = 'anatomy/index.html?v=' + V; stage.append(fr);
  let tab = '', ready = false, queue = [], st = { bar: true, home: true, dark: false }, visit = null;
  const tell = m => { m = { claro: 'do', ...m }; ready ? fr.contentWindow.postMessage(m, location.origin) : queue.push(m); };
  const paint = () => {
    window.__tab = tab;
    const on3d = tab !== 'report'; stage.classList.toggle('on', on3d); document.documentElement.classList.toggle('lockd', on3d); $('hi').classList.toggle('off', !(tab === 'body' && st.home && !visit));
    $('dock').classList.toggle('off', !!visit || (on3d && !st.bar)); $('dock').classList.toggle('dark', on3d && st.dark);
    document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.dock === tab));
  };
  const go = (t, push = 1) => { const same = t === tab; tab = t; paint(); if (t === 'learn') tell({ tab: 'learn' }); if (t === 'body') tell({ tab: 'body', again: same }); const h = t === 'report' ? window.ClaroApp.view0 : t; if (push && location.hash.slice(1) !== h) location.hash = h; };
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== fr.contentWindow) return; const d = e.data || {};
    if (d.claro === 'ready') { ready = true; queue.splice(0).forEach(tell); }
    if (d.claro === 'seen' || d.claro === 'fail') stage.classList.add('live');
    if (d.claro === 'state') { st = d; paint(); if (visit) { $('visitT').classList.toggle('lt', st.dark); C.hidden = $('visitT').hidden = !!d.drawing; } }
  });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (visit) end(1); if (PAGE.test(h)) { tab = 'report'; paint(); } else if ((h === 'body' || h === 'learn') && h !== tab) go(h, 0); });
  $('dock').onclick = e => { const t = e.target.dataset.dock; if (!t) return; if (t === 'report' && tab === 'report') return window.ClaroApp.view('home'); go(t); };
  window.Explore = { open: to => { go('body'); tell({ go: to }); }, has: k => KNOWN.test(k) };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-body]'); if (b) Explore.open(b.dataset.body); });
  $('duaL').onclick = () => $('duaD').showModal(); $('duaX').onclick = () => $('duaD').close(); $('duaD').onclick = e => { if (e.target === $('duaD')) $('duaD').close(); };

  /* quieter report page: the picker, big text and credits move under More */
  const box = document.createElement('div'); box.id = 'rMore'; box.append($('pickL'), $('easyB')); $('tMore').prepend(box); document.querySelector('#vReport>.by')?.remove();

  /* ---------- doctor visit: one finding at a time, on the patient's own body ---------- */
  const C = $('visitC'), size = () => tell({ visit: C.offsetHeight });
  const organ = x => [x.org, ...(x.orgs || [])].find(k => KNOWN.test(k));
  function step(i) {
    const L = visit.L, x = L[i], E = window.ClaroApp.E; visit.i = i; tell({ pen: false }); $('visitP').hidden = i >= L.length; C.scrollTop = 0;
    if (i >= L.length) {
      const q = window.ClaroApp.plan.flatMap(p => (p.ask || p.q || []).slice(0, 1)).slice(0, 4); $('visitN').textContent = 'Summary';
      C.innerHTML = '<h2>What we talked about</h2><ul>' + L.map(x => '<li><b>' + E(x.lead ? x.lead.name + ' ' + window.ClaroApp.ND(x.lead.v) + ' ' + x.lead.u : x.tab) + '</b><br>' + E(x.head) + '</li>').join('') + '</ul>' + (q.length ? '<h3>Questions to ask</h3><ul>' + q.map(t => '<li>' + E(t) + '</li>').join('') + '</ul>' : '') + '<p class="s">For learning, not a diagnosis.</p><div class="f"><button class="b" data-v="-1">Back</button>' + (window.ClaroApp.canPdf() ? '<button class="b" data-v="pdf">Save PDF</button>' : '') + '<button class="b p" data-v="end">Done</button></div>'; return size();
    }
    const o = x.lead, k = organ(x); $('visitN').textContent = (i + 1) + ' of ' + L.length;
    C.innerHTML = (o ? '<div class="n' + (window.ClaroApp.ND(o.v).length > 6 ? ' sm' : '') + '"><b>' + E(window.ClaroApp.ND(o.v)) + '</b><span>' + E(o.u) + '</span></div><p class="s">' + E(o.name) + (o.rg ? '. Usual is ' + E(window.ClaroApp.rt(o.rt)).replace(/^&#60;\s*/, 'under ').replace(/^&#62;\s*/, 'over ') : '') + '</p>' : '') + '<h2>' + E(x.head) + '</h2><p>' + E(say(x)) + '</p><div class="f">' + (i ? '<button class="b" data-v="-1">Back</button>' : '') + '<button class="b p" data-v="1">' + (i + 1 < L.length ? 'Next' : 'Summary') + '</button></div>';
    size(); if (k) tell({ go: 'organ-' + k });
  }
  // the story text talks about its own picture, so a visit uses the plain meaning of the test instead
  const say = x => { const o = x.lead, c = o && RX.C[o.k], t = c && (o.st === 'low' ? c[7] : c[6]); return !o || x.crit || !c || !t ? short(x.text) : (o.what ? o.what + ' ' : '') + 'A ' + (o.st === 'low' ? 'low' : 'high') + ' result ' + t; };
  const short = t => { const m = String(t || '').match(/[^.]+\.(?=\s|$)/g) || [t || '']; return m.slice(0, 2).join('').trim(); };
  const start = () => { const L = window.ClaroApp.cards; if (!L.length) return; visit = { L, i: 0 }; $('visitT').hidden = C.hidden = false; tab = 'body'; paint(); step(0); };
  const end = quiet => { visit = null; $('visitT').hidden = C.hidden = true; tell({ pen: false }); tell({ visit: 0 }); tell({ tab: 'body', again: true }); if (!quiet) { tab = 'report'; paint(); } };
  C.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; if (v === 'end') return end(); if (v === 'pdf') return window.ClaroApp.pdf(); step(visit.i + +v); };
  $('visitX').onclick = () => end(); $('sVisitB').onclick = start; $('visitP').onclick = () => tell({ pen: true });
  const ro = new ResizeObserver(() => { if (visit && !C.hidden) size(); }); ro.observe(C);

  tab = window.__tab; if (tab === 'learn') tell({ tab: 'learn' }); if (tab !== 'report') history.replaceState(null, '', '#' + tab); paint();
}
