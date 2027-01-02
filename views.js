/* The five screens: body first, story cards, tap your report, organ cards, then and now */
const Views = A => {
  const { $, E, ND, S, ORG, ART } = A, K = 'kidneys';
  const SHORT = { heart: 'Heart', marrow: 'Blood', vessels: 'Blood flow', uterus: 'Uterus', gallbladder: 'Gallbladder', joints: 'Joints' };
  const nm = k => SHORT[k] || ORG[k][0];
  const say = t => ND(t).split(/(?<=\.)\s+(?=[A-Z])/).filter(s => !/usual (is|are)\b|\b(is|are) [<>]?\d[\d.,]* ?\S*\.$/i.test(s)).join(' ');
  const PIC = /on the right|\b(gold|teal|orange|pale balls|white pieces|sparks|rings|beads|drawn|picture|shown here)\b/i, noPic = t => t.split(/(?<=\.)\s+(?=[A-Z])/).filter(x => !PIC.test(x)).join(' ');
  const mean = o => { const c = o.k && RX.C[o.k], d = o.st === 'high' || o.crit === 'high' ? 6 : o.st === 'low' || o.crit === 'low' ? 7 : 0; return (c ? c[5] : o.what || '') + (c && d ? ' A ' + (d === 6 ? 'high' : 'low') + ' result ' + c[d] : ''); };
  const usual = o => o.rg ? 'Usual is ' + A.rt(o.rt).replace(/^<\s*/, 'under ').replace(/^>\s*/, 'over ').replace(/^≤\s*/, 'up to ').replace(/^≥\s*/, 'at least ') : 'No range to compare';
  const lvl = o => o.crit ? 'Very ' + o.crit : o.st === 'high' ? (o.near ? 'A little high' : 'High') : o.st === 'low' ? (o.near ? 'A little low' : 'Low') : A.word(o);
  /* One card per topic, the most telling number first */
  let C = [], si = 0, liveK = '';
  const build = () => {
    const ch = RX.story(A.R, A.rep).filter(c => c.rows.some(RX.out)); C = ch.map(c => { const out = c.rows.filter(RX.out), cr = out.find(o => o.crit), lead = cr || out.find(o => o.k === c.key) || out[0], s = c.steps.find(s => s.sc) || c.steps[0]; return { c, lead, rest: out.filter(o => o !== lead), sc: s?.sc || '', head: cr ? lead.name + ' is very ' + lead.crit : s?.h || c.t, text: cr ? 'Labs normally phone a doctor about a result like this. Contact your doctor or the lab today.' : say(s?.t || '') || mean(lead), crit: !!cr, tab: c.tab, org: lead.org, orgs: [...new Set(out.map(o => o.org))] }; }).sort((a, b) => b.crit - a.crit);
    (A.rep.finds || []).filter(f => !f.ok).forEach(f => C.push({ f, head: ND(f.p), text: 'Your report says: ' + ND(f.q), org: f.o, orgs: [f.o], tab: A.nmf(f) }));
  };
  const M = () => A.byOrg(), hotFirst = m => Object.keys(m).sort((a, b) => m[b].crit - m[a].crit || m[b].out - m[a].out);
  const cardOf = k => C.find(x => x.org === k) || C.find(x => x.orgs.includes(k));

  /* 1. Body first */
  const pick = (k, user) => {
    const m = M(), ks = hotFirst(m), B = $('bfC'); if (!ks.length) { B.hidden = true; return; } B.hidden = false; if (!k || !ORG[k]) k = S.org && m[S.org] ? S.org : ks[0]; S.org = k;
    const x = m[k], c = x?.out ? cardOf(k) : null, go = A.Inside.has(k), o = c?.lead, rows = x?.rows.filter(RX.out) || [], pi = o ? A.planOf(o.i) : -1;
    const lead = o && o.org === k ? o : rows[0], more = rows.filter(r => r !== lead).length, img = c?.sc ? 'art/m-' + c.sc + '.webp' : ART[k] ? 'art/' + k + '.webp' : '';
    const H = c ? c.head : x?.out && rows[0] ? rows[0].name + ': ' + lvl(rows[0]).toLowerCase() : !x ? 'Not tested on this report' : x.rows.length ? (x.rows.some(r => r.st === 'in') ? 'Nothing outside its range' : 'No range to compare') : 'Described as normal';
    const T = c ? (c.f || c.crit ? c.text : noPic(c.text).length > 40 ? noPic(c.text) : mean(lead || c.lead)) : x?.out && rows[0] ? mean(rows[0]) : !x ? 'None of the results here are about this part. You can still look inside.' : x.rows.length ? x.rows.slice(0, 4).map(r => r.name + ' ' + ND(r.v)).join(', ') + (x.rows.length > 4 ? ' and ' + (x.rows.length - 4) + ' more.' : '.') : ND(x.finds[0]?.p || '');
    B.innerHTML = '<div class="tp">' + (img ? '<img src="' + img + '" alt=""' + (c?.sc ? '' : ' class="o"') + '>' : '') + '<div><p class="ar0">' + E(ORG[k][0]) + '</p><h3>' + E(H) + '</h3></div></div><p>' + E(T) + '</p>' + (lead ? '<p class="nb"><b' + (lead.crit ? ' class="c"' : '') + '>' + E(ND(lead.v)) + '</b><span>' + E(lead.u) + '<br>' + E(lead.name) + '. ' + E(usual(lead)) + '</span></p>' : '') + (more > 0 ? '<button class="b x" data-vorg="' + k + '">' + more + ' more here</button>' : '') + '<div class="bt">' + (go ? '<button class="b p" data-in="' + k + '">Look inside</button>' : '') + (pi >= 0 ? '<button class="b" data-plan="' + pi + '">What to do</button>' : '') + (window.Explore?.has(k) ? '<button class="b x" data-body="organ-' + k + '">See it in the body</button>' : '') + '</div>';
    $('body').querySelectorAll('.lab').forEach(l => l.classList.toggle('sel', l.dataset.o === k));
    if (user) { B.classList.remove('up'); void B.offsetWidth; B.classList.add('up'); const r = B.getBoundingClientRect(); if (r.bottom > innerHeight - 8) scrollBy({ top: Math.min(r.bottom - innerHeight + 16, r.top - 90), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  };

  /* 2. Story cards */
  const D = $('sc');
  const show = i => {
    si = i; const n = C.length, x = C[i], end = i >= n, art = $('scP'); $('scB').innerHTML = C.map((_, j) => '<i class="' + (j <= i ? 'on' : '') + '"></i>').join(''); $('scB').setAttribute('aria-label', end ? 'Done' : (i + 1) + ' of ' + n); $('scK').disabled = !i;
    $('scT').scrollTop = 0; const cv = art.children[1], im = art.children[0]; art.classList.toggle('two', !!(x && x.sc)); art.hidden = end;
    if (end) { A.Inside.stopLive(); liveK = ''; $('scT').innerHTML = '<h2 tabindex="-1">That is everything that stood out</h2><p class="tx">' + (A.R.filter(o => o.st === 'in').length ? A.R.filter(o => o.st === 'in').length + ' other results are in their usual range. ' : '') + 'Your plan has clear steps for each one, and questions for your doctor.</p>'; $('scN').textContent = 'See my plan'; }
    else {
      if (x.sc) { im.src = 'art/m-' + x.sc + '.webp'; im.className = ''; cv.hidden = false; const k = i + x.sc + A.rep.id; if (k !== liveK) { liveK = k; A.live(cv, x.sc); } art.children[3].textContent = A.rep.sample ? 'This report' : 'Yours'; }
      else { A.Inside.stopLive(); liveK = ''; cv.hidden = true; im.className = 'o'; im.src = ART[x.org] ? 'art/' + x.org + '.webp' : 'art/bones.webp'; }
      const o = x.lead; $('scT').innerHTML = (o ? '<p class="tn">' + E(o.name) + '</p><p class="bn' + (o.crit ? ' c' : '') + (ND(o.v).length > 6 ? ' sm' : '') + '"><b>' + E(ND(o.v)) + '</b> <span>' + E(o.u) + '</span></p><p class="us">' + E(usual(o)) + '. <strong>' + E(lvl(o)) + '</strong></p>' : '<p class="tn">' + E(x.tab) + '</p>') + '<h2 tabindex="-1">' + E(x.head) + '</h2><p class="tx">' + E(x.text) + '</p>' + (x.rest?.length ? '<p class="us" style="margin-top:16px">Goes with it</p><div class="chips" style="margin-top:6px">' + x.rest.map(r => '<span class="chip">' + E(r.name) + ' <b>' + E(ND(r.v)) + '</b></span>').join('') + '</div>' : '') + (A.Inside.has(x.org) ? '<button class="b x" data-sin="' + i + '">Look inside in 3D</button>' : '');
      $('scN').textContent = C[i + 1] ? 'Next: ' + C[i + 1].tab : 'Finish';
    }
    if (D.open) $('scT').querySelector('h2').focus({ preventScroll: true });
  };
  const shut = () => { if (D.open) D.close(); };
  D.addEventListener('close', () => { A.Inside.stopLive(); liveK = ''; document.documentElement.classList.remove('lockd'); A.refreshStory(); });
  const openStory = i => { if (!C.length) return; D.showModal(); document.documentElement.classList.add('lockd'); show(i || 0); };
  $('scX').onclick = shut; $('scK').onclick = () => si && show(si - 1);
  $('scN').onclick = () => { if (si < C.length) return show(si + 1); shut(); A.tab('next'); $('tabs').scrollIntoView({ block: 'start' }); };
  D.onkeydown = e => { if (e.key === 'ArrowRight' && si < C.length) show(si + 1); if (e.key === 'ArrowLeft' && si) show(si - 1); };
  { let x0 = null, y0; $('scIn').addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true }); $('scIn').addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * .7) return; if (dx < 0 && si < C.length) show(si + 1); else if (dx > 0 && si) show(si - 1); }, { passive: true }); }
  D.addEventListener('click', e => { const b = e.target.closest('[data-sin]'); if (!b) return; const x = C[+b.dataset.sin]; shut(); x.f ? A.inside(x.org, { find: x.f }) : A.inside(x.org, { key: x.lead.k }); });
  $('goStory').onclick = () => openStory(0);

  /* 4. Organ cards */
  const organs = () => {
    const m = M(), ks = hotFirst(m), hot = ks.filter(k => m[k].out), fine = ks.filter(k => !m[k].out); $('sCards').hidden = !ks.length;
    const sub = k => { const c = cardOf(k); return c && c.org === k ? c.head : m[k].rows.filter(RX.out).slice(0, 2).map(o => o.name + ' ' + lvl(o).toLowerCase()).join(', ') || ND(m[k].finds.find(f => !f.ok)?.p || ''); }, n = k => m[k].crit ? 'Call today' : m[k].out + ' to look at', ok = k => m[k].rows.some(o => o.st === 'ask') ? 'Number to check' : m[k].rows.length && !m[k].rows.some(o => o.st === 'in') ? 'No range' : '';
    const pic = k => ART[k] ? '<img src="art/' + k + '.webp" alt="">' : '', big = k => { const c = cardOf(k), sc = c?.org === k && c.sc; return '<button class="oc big" data-org="' + k + '">' + (sc ? '<img class="mc" src="art/m-' + sc + '.webp" alt="">' : pic(k)) + '<span><b>' + E(nm(k)) + '</b><small>' + E(sub(k)) + '</small><em' + (m[k].crit ? ' class="c"' : '') + '>' + n(k) + '</em></span></button>'; };
    $('cards').innerHTML = (hot.length ? big(hot[0]) : '') + hot.slice(1).map(k => '<button class="oc" data-org="' + k + '">' + pic(k) + '<span><b>' + E(nm(k)) + '</b><em' + (m[k].crit ? ' class="c"' : '') + '>' + n(k) + '</em></span></button>').join('') + (fine.length ? '<h3>' + (fine.some(ok) ? 'Nothing outside range' : 'All fine') + '</h3><div class="okc">' + fine.map(k => '<button data-org="' + k + '">' + pic(k) + '<span>' + E(nm(k)) + (ok(k) ? '<small>' + ok(k) + '</small>' : '') + '</span></button>').join('') + '</div>' : '');
  };
  $('cards').onclick = e => { const k = e.target.closest('[data-org]')?.dataset.org; if (!k) return; if (A.Inside.has(k)) A.inside(k, { key: cardOf(k)?.lead?.k }); else { pick(k, 1); $('fig').scrollIntoView({ block: 'start' }); } };
  document.addEventListener('click', e => { const k = e.target.closest?.('[data-vorg]')?.dataset.vorg; if (!k) return; const o = A.R.find(o => o.org === k && RX.out(o)); if (o) A.goRow(o.i); });

  /* 3. Tap your report */
  const paper = rs => {
    const r = A.rep, mk = rs.some(RX.out); $('papN').textContent = mk ? 'Marked lines are outside the usual range. Tap any line to see what it means.' : 'Tap any line to see what it means.';
    return '<div class="pap"><div class="ph"><span>' + E(r.sample ? 'Sample patient' : r.title) + '<br>' + E([r.age !== '' && r.age != null && 'Age ' + (+r.age < 1 ? 'under 1' : r.age), { F: 'Female', M: 'Male' }[r.sex]].filter(Boolean).join(', ')) + '</span><span>Collected<br>' + E(A.day(r.date)) + '</span></div><div class="pr pq" aria-hidden="true"><span>Test</span><span>Result</span><span>Usual</span></div>'
      + rs.map(o => { const q = o.chk && !r.sample, op = !!S.open[o.i], H = op ? A.hist(o) : []; return '<div class="pl ' + o.st + (o.crit ? ' crit' : '') + (RX.out(o) ? ' out' : '') + '"><button class="pr" ' + (q ? 'data-fix' : 'data-i') + '="' + o.i + '"' + (q ? '' : ' aria-expanded="' + op + '"') + '><span>' + (q ? '<i class="ex" aria-label="Not sure">!</i>' : '') + E(o.name) + '</span><span><b>' + E(ND(o.v)) + '</b> <small>' + E(o.u) + '</small></span><span>' + (o.rg ? E(A.rt(o.rt)) : '') + '</span></button>' + (op ? '<div class="pd"><h4>' + E(lvl(o)) + '</h4>' + (o.rg && o.x ? A.gauge(o, H[H.length - 1]?.v) : '') + A.detail(o, H) + '</div>' : '') + '</div>'; }).join('') + '</div>';
  };

  /* 5. Then and now */
  const time = () => {
    const P = A.R.map(o => ({ o, z: A.delta(o), H: A.hist(o) })).filter(x => x.z && x.H.length), W = $('tnW'); if (!P.length) { W.innerHTML = ''; return false; }
    const sc = x => (x.o.crit ? 100 : 0) + (x.z.dir === 'worse' && x.z.real !== false ? 50 : x.z.dir === 'better' && x.z.real !== false ? 30 : 0) + (RX.out(x.o) ? 10 : 0) + Math.min(9, Math.abs(x.z.p || 0) / 12); P.sort((a, b) => sc(b) - sc(a));
    const w = P.filter(x => x.z.dir === 'worse' && x.z.real !== false).length, b = P.filter(x => x.z.dir === 'better' && x.z.real !== false).length, since = P.map(x => x.H[0].d).sort()[0], L = P.filter((x, i) => i < 6 && sc(x) >= 10), top = L.length ? L : P.slice(0, 3);
    const num = x => { const h = x.H[x.H.length - 1].v, d = x.o.x.v - h; return !d ? 'No change' : (d > 0 ? 'Up ' : 'Down ') + A.fx(Math.abs(d), x.o.v); };
    W.innerHTML = '<h2>' + (w ? (w === 1 ? 'One result has' : w + ' results have') + ' moved further out' : b ? (b === 1 ? 'One result has' : b + ' results have') + ' moved closer to usual' : 'Nothing has moved much') + ' since ' + A.day(since).replace(/ \d+,/, '') + '</h2><p class="s" style="margin-top:6px">The green band is the usual range. The big dot is this report.</p>' + top.map(x => '<div class="tn1"><div><h3>' + E(x.o.name) + '</h3><span class="' + (x.z.dir === 'worse' && x.z.real !== false ? 'w' : x.z.dir === 'better' && x.z.real !== false ? 'g' : '') + '">' + num(x) + '</span></div>' + A.trend(x.o, x.H) + (x.z.real === false ? '<p class="s">A change this small can be normal day to day variation.</p>' : '') + '</div>').join('');
    return true;
  };
  return { cards: () => { if (!C.length) build(); return C; }, build, pick, organs, paper, time, nm, get n() { return C.length; }, draw() { build(); organs(); pick(); $('goStory').hidden = !C.length; $('goStory').lastChild.textContent = C.length > 1 ? 'Show me one by one' : 'Explain it to me'; } };
};
