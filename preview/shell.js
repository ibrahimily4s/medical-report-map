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
    const on3d = tab !== 'report'; stage.classList.toggle('on', on3d); document.documentElement.classList.toggle('lockd', on3d); ['hi', 'tip'].forEach(i => $(i).classList.toggle('off', !(tab === 'body' && st.home && !visit)));
    $('dock').classList.toggle('off', !!visit || (on3d && !st.bar)); $('dock').classList.toggle('dark', on3d && st.dark);
    document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.dock === tab));
  };
  const go = (t, push = 1) => { const same = t === tab; tab = t; paint(); if (t === 'learn') tell({ tab: 'learn' }); if (t === 'body') tell({ tab: 'body', again: same }); const h = t === 'report' ? window.ClaroApp.view0 : t; if (push && location.hash.slice(1) !== h) location.hash = h; };
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== fr.contentWindow) return; const d = e.data || {};
    if (d.claro === 'ready') { ready = true; queue.splice(0).forEach(tell); }
    if (d.claro === 'seen' || d.claro === 'fail') stage.classList.add('live');
    if (d.claro === 'part' && visit) { const p = $('pk'); if (p) { p.hidden = !d.part; if (d.part) { p.innerHTML = '<b></b><p></p>'; p.children[0].textContent = d.part[0]; p.children[1].textContent = d.part[1]; } } }
    if (d.claro === 'state') { st = d; paint(); if (visit) { $('visitT').classList.toggle('lt', st.dark); C.hidden = $('visitT').hidden = !!d.drawing; } }
  });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (visit) end(1); if (PAGE.test(h)) { tab = 'report'; paint(); } else if ((h === 'body' || h === 'learn') && h !== tab) go(h, 0); });
  $('dock').onclick = e => { const t = e.target.dataset.dock; if (!t) return; if (t === 'report' && tab === 'report') return window.ClaroApp.view('home'); go(t); };
  window.Explore = { see: (o, x) => see(o, x), open: to => { go('body'); tell({ go: to }); }, has: k => KNOWN.test(k) };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-body]'); if (b) Explore.open(b.dataset.body); });
  $('duaL').onclick = () => $('duaD').showModal(); $('duaX').onclick = () => $('duaD').close(); $('duaD').onclick = e => { if (e.target === $('duaD')) $('duaD').close(); };

  /* quieter report page: the picker, big text and credits move under More */
  const box = document.createElement('div'); box.id = 'rMore'; box.append($('pickL'), $('easyB')); $('tMore').prepend(box); document.querySelector('#vReport>.by')?.remove();

  /* ---------- doctor visit: one finding at a time, on the patient's own body ---------- */
  const C = $('visitC'), size = () => tell({ visit: C.offsetHeight });
  const UP = { liver: [['liver', 'Liver cells']], kidneys: [['nephron', 'Kidney filter']], lungs: [['alveoli', 'Air sacs'], ['gas', 'Oxygen exchange']], pancreas: [['pancreas', 'Insulin cells']], thyroid: [['thyroid', 'Hormone cells']], marrow: [['blood', 'Blood cells'], ['bone', 'Inside bone']], bones: [['bone', 'Inside bone']], vessels: [['vessel', 'Artery and vein'], ['blood', 'Blood cells']], heart: [['vessel', 'Inside an artery']], bowel: [['villus', 'Gut lining']], stomach: [['stomach', 'Stomach lining']], spleen: [['node', 'Immune tissue']], brain: [['neuron', 'Nerve cell'], ['synapse', 'Synapse']] };
  const FAT = /^(ldl|hdl|tg|tc|apob|lpa)$/, APART = /^(heart|brain|bowel)$/;
  const chips = (k, at) => '<div class="chs">' + [[k === 'heart' && at === 'coronary' ? 'organ-coronary' : 'organ-' + k, at === 'coronary' ? 'Coronary arteries' : 'On the body'], ...(k === 'heart' ? [at === 'coronary' ? ['organ-heart', 'Whole heart'] : ['organ-coronary', 'Coronary arteries']] : []), ...(UP[k] || []).map(u => ['micro-' + u[0], u[1]])].map((c, i) => '<button data-g="' + c[0] + '" aria-pressed="' + !i + '">' + c[1] + '</button>').join('') + '<button data-l aria-pressed="false">Labels</button>' + (APART.test(k) ? '<button data-x aria-pressed="false">Pull apart</button>' : '') + '</div><div id="pk" hidden></div>';
  const show = (k, at) => { tell({ labels: false }); tell({ go: 'organ-' + (at || k) }); };
  /* One organ from the report, on the real model */
  function see(k, x = {}) {
    const A = window.ClaroApp, E = A.E, m = A.byOrg()[k], rows = m ? [...m.rows].sort((a, b) => RX.out(b) - RX.out(a)) : [], F = m ? m.finds.filter(f => !f.ok).concat(m.finds.filter(f => f.ok)) : [], at = k === 'heart' && FAT.test(x.key || rows[0]?.k || '') ? 'coronary' : '';
    open3(1); visit = { look: 1 }; C.classList.add('look'); $('visitN').textContent = ''; $('visitP').hidden = false; C.scrollTop = 0;
    C.innerHTML = '<h2 style="margin-top:0">' + E(A.name(k)) + '</h2><p>' + E(A.does(k)) + '</p>' + chips(k, at) + F.slice(0, 4).map(f => '<div class="rw"><div><span>' + E(A.nmf(f)) + '</span><b>' + (f.ok ? 'Normal' : 'To discuss') + '</b></div><p class="s">Your report says: ' + E(A.ND(f.q)) + '</p></div>').join('') + rows.map(o => '<div class="rw' + (RX.out(o) ? ' o' : '') + '"><div><span>' + E(o.name) + '</span><b>' + E(A.ND(o.v)) + ' ' + E(o.u) + '</b></div><p class="s">' + E(A.word(o)) + (o.what ? '. ' + E(o.what) : '') + '</p>' + (o.x && o.rg ? A.gauge(o) : '') + '</div>').join('') + (rows.length || F.length ? '' : '<p class="s">Nothing on this report is about this part.</p>') + '<p class="s" style="margin-top:14px">General anatomy, not a picture of you. Tap any part for its name.</p>';
    size(); show(k, at);
  }
  const open3 = () => { $('visitT').hidden = C.hidden = false; tab = 'body'; paint(); if (!visit) history.pushState({ see: 1 }, ''); };
  addEventListener('popstate', () => { if (visit) end(); });
  const organ = x => [x.org, ...(x.orgs || [])].find(k => KNOWN.test(k));
  function step(i) {
    const L = visit.L, x = L[i], E = window.ClaroApp.E; visit.i = i; tell({ pen: false }); $('visitP').hidden = i >= L.length; C.scrollTop = 0;
    if (i >= L.length) {
      const q = window.ClaroApp.qs.slice(0, 5); $('visitN').textContent = 'Summary';
      C.innerHTML = '<h2>What we talked about</h2><ul>' + L.map(x => '<li><b>' + E(x.lead ? x.lead.name + ' ' + window.ClaroApp.ND(x.lead.v) + ' ' + x.lead.u : x.tab) + '</b><br>' + E(x.lead ? (x.lead.rg ? 'Report range: ' + window.ClaroApp.rt(x.lead.rt).replace(/^<\s*/, 'under ').replace(/^>\s*/, 'over ') : 'No range on the report') : x.head) + '</li>').join('') + '</ul>' + (q.length ? '<h3>Questions to ask</h3><ul>' + q.map(t => '<li>' + E(t) + '</li>').join('') + '</ul>' : '') + '<p class="s">For information only. Not medical advice or a diagnosis.</p><div class="f"><button class="b" data-v="-1">Back</button>' + (window.ClaroApp.canPdf() ? '<button class="b" data-v="pdf">Save PDF</button>' : '') + '<button class="b p" data-v="end">Done</button></div>'; return size();
    }
    const o = x.lead, k = organ(x), at = k === 'heart' && o && FAT.test(o.k || '') ? 'coronary' : ''; $('visitN').textContent = (i + 1) + ' of ' + L.length;
    C.innerHTML = (o ? '<div class="n' + (window.ClaroApp.ND(o.v).length > 6 ? ' sm' : '') + '"><b>' + E(window.ClaroApp.ND(o.v)) + '</b><span>' + E(o.u) + '</span></div><p class="s">' + E(o.name) + (o.rg ? '. Report range: ' + E(window.ClaroApp.rt(o.rt)).replace(/^&#60;\s*/, 'under ').replace(/^&#62;\s*/, 'over ') : '') + '</p>' : '') + '<h2>' + E(x.head) + '</h2><p>' + E(say(x)) + '</p>' + (k ? chips(k, at) : '') + '<div class="f">' + (i ? '<button class="b" data-v="-1">Back</button>' : '') + '<button class="b p" data-v="1">' + (i + 1 < L.length ? 'Next' : 'Summary') + '</button></div>';
    size(); if (k) show(k, at);
  }
  // the story text talks about its own picture, so a visit uses the plain meaning of the test instead
  const say = x => x.lead ? x.text : short(x.text);
  const short = t => { const m = String(t || '').match(/[^.]+\.(?=\s|$)/g) || [t || '']; return m.slice(0, 2).join('').trim(); };
  const start = () => { const L = window.ClaroApp.cards; if (!L.length) return; open3(); visit = { L, i: 0 }; paint(); step(0); };
  const end = quiet => { visit = null; C.classList.remove('look'); tell({ labels: false }); tell({ exp: 0 }); $('visitT').hidden = C.hidden = true; tell({ pen: false }); tell({ visit: 0 }); tell({ tab: 'body', again: true }); if (!quiet) { tab = 'report'; paint(); } };
  C.onclick = e => {
    const c = e.target.closest('.chs button'); if (c) { const on = c.getAttribute('aria-pressed') !== 'true'; if (c.dataset.g) { C.querySelectorAll('.chs button').forEach(b => b.setAttribute('aria-pressed', b === c)); $('pk').hidden = true; tell({ labels: false }); return tell({ go: c.dataset.g }); } if ('x' in c.dataset && on) { const g = [...C.querySelectorAll('[data-g]')]; if (/^micro/.test(g.find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.g)) { g.forEach((b, i) => b.setAttribute('aria-pressed', !i)); tell({ go: g[0].dataset.g }); } } c.setAttribute('aria-pressed', on); return tell('l' in c.dataset ? { labels: on } : { exp: on ? .55 : 0 }); }
    const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; if (v === 'end') return history.back(); if (v === 'pdf') return window.ClaroApp.pdf(); step(visit.i + +v); };
  $('visitX').onclick = () => history.back(); $('sVisitB').onclick = start; $('visitP').onclick = () => tell({ pen: true });
  const ro = new ResizeObserver(() => { if (visit && !C.hidden) size(); }); ro.observe(C);

  tab = window.__tab; if (tab === 'learn') tell({ tab: 'learn' }); if (tab !== 'report') history.replaceState(null, '', '#' + tab); paint();
}
