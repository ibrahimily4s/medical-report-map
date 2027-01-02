import { LAYERS, SYSTEMS, PEEL, SYN, PLAIN, MUS, COND } from './data.js?b1798895699';
import { createViewer, FLAG } from './viewer.js?b1798895699';
import { MICRO, partsOf } from './micro.js?b1798895699';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('anat.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('anat.' + k, JSON.stringify(v)); } catch {} } };
const low = s => s.toLowerCase();
// British and American spellings find the same thing
const norm = s => low(s).replace(/oesoph/g, 'esoph').replace(/coeliac/g, 'celiac').replace(/caec/g, 'cec').replace(/haem/g, 'hem').replace(/peroneal|peroneus/g, 'fibular').replace(/[^a-z0-9]+/g, ' ').trim();

// ---------- atlas ----------
const Q = new URL(import.meta.url).search; // same stamp on every file, so an update never mixes old and new
// says plainly what went wrong instead of waiting forever
const fail = t => { $('loadT').textContent = t; $('loadB').parentElement.hidden = true; $('load').style.cssText = 'inset:0;display:grid;place-content:center;font-size:17px;max-width:340px;margin:auto'; ['bFind', 'bView'].forEach(i => { $(i).style.display = 'none'; }); if (parent !== window) parent.postMessage({ claro: 'fail' }, location.origin); throw Error(t); };
$('loadT').textContent = 'Opening the atlas';
const atlas = await fetch('atlas.json' + Q).then(r => r.ok ? r.json() : Promise.reject()).catch(() => fail('The body could not be loaded. Check your connection, then open it again.'));
const P = atlas.parts, G = atlas.groups, LM = atlas.landmarks;
const byName = new Map(); P.forEach((p, i) => { if (p.L === 'attach') return; if (!byName.has(p.n)) byName.set(p.n, []); byName.get(p.n).push(i); });
const DRAPE = P.findIndex(p => p.n === 'Privacy drape') * 2; byName.delete('Privacy drape');
const COVER = new Set(P.flatMap((p, i) => /^(Urogenital region|Pubic hairs)$/.test(p.n) ? [i] : []));
const LN = Object.fromEntries(LAYERS.map(l => [l[0], l[1]])), LC = Object.fromEntries(LAYERS.map(l => [l[0], l[2]]));
const sideOf = k => { const p = P[k >> 1]; return p.m ? (k & 1 ? 'r' : 'l') : p.sd || ''; };
const word = { l: 'Left', r: 'Right', '': '' };
const keep = /^(Atlas|Axis|Vertebra [CTL])/;
const keyName = k => { const p = P[k >> 1], s = word[sideOf(k)]; return s ? s + ' ' + (keep.test(p.n) ? p.n : p.n[0].toLowerCase() + p.n.slice(1)) : p.n; };
const keysOf = (n, side) => { // every key for a name; side 'l', 'r' or falsy for both
  const o = []; for (const i of byName.get(n) || []) { if (P[i].m) { o.push(i * 2, i * 2 + 1); } else o.push(i * 2); }
  return side ? o.filter(k => !sideOf(k) || sideOf(k) === side) : o;
};
const boxOf = ks => { const a = [9, 9, 9], b = [-9, -9, -9]; for (const k of ks) { const p = P[k >> 1], f = p.m && k & 1; for (let j = 0; j < 3; j++) { const lo = f && !j ? -p.b[0] : p.a[j], hi = f && !j ? -p.a[0] : p.b[j]; a[j] = Math.min(a[j], lo); b[j] = Math.max(b[j], hi); } } return [a, b]; };
const musInfo = n => MUS.find(r => new RegExp(r[0]).test(n));

// muscle -> attachment patches (own name, or the name of its parent muscle)
const attach = new Map(); P.forEach((p, i) => { if (p.L === 'attach') { if (!attach.has(p.n)) attach.set(p.n, []); attach.get(p.n).push(i); } });
const attachKeys = k => { const p = P[k >> 1]; if (p.L !== 'muscle') return []; const o = []; for (const n of [p.n, ...(p.g[0] != null ? [G[p.g[0]]] : [])]) for (const i of attach.get(n) || []) o.push(i * 2 + (k & 1)); return o; };

const REG = [['', 'Whole body'], ['head', 'Head and neck'], ['thorax', 'Chest'], ['abdomen', 'Abdomen'], ['arm', 'Arm'], ['hand', 'Hand'], ['leg', 'Leg'], ['foot', 'Foot']];
const RBIT = { head: 1, thorax: 2, abdomen: 4, arm: 8, leg: 16, hand: 32, foot: 64 };
const RBOX = { '': [[-.36, 0, -.16], [.36, 1.75, .15]], head: [[-.13, 1.42, -.13], [.13, 1.75, .12]], thorax: [[-.2, 1.1, -.14], [.2, 1.48, .13]], abdomen: [[-.19, .8, -.13], [.19, 1.18, .13]], arm: [[.13, .72, -.1], [.35, 1.5, .1]], hand: [[.2, .68, -.05], [.35, .93, .1]], leg: [[0, 0, -.12], [.2, 1, .12]], foot: [[.03, 0, -.1], [.17, .13, .17]] };
const ONESIDE = { arm: 1, hand: 1, leg: 1, foot: 1 };

// ---------- state ----------
const CUT = { skin: 0, fascia: 1, bursa: 5, artery: 6, vein: 6, nerve: 6, heart: 7, resp: 7, digest: 7, urinary: 7, repro: 7, endo: 7, brain: 7, sense: 7, joint: 8, bone: 9 };
const OFFBY = new Set(['lymph', 'serous', 'liverseg', 'attach']);
const fresh = () => ({ peel: [2, 2], split: false, lay: {}, hid: [], iso: null, reg: '', cond: '', csd: 'l', sys: '' });
const START = () => ({ ...fresh(), peel: [2, 8], split: true });
let S = START();
let sel = [], flags = new Map(), undo = [], detail = store.get('detail', false), drape = store.get('drape', true), tab = '', labels = false, lmFor = -1, quiz = null, marks = [];
let V; try { V = createViewer($('gl'), P, m => { try { fail('The 3D view stopped: ' + m + '. Close it and open it again.'); } catch {} }); } catch (e) { fail('This browser cannot show 3D right now. Turn on hardware acceleration, or open this page in an up to date Chrome, Safari or Edge.'); }
const push = () => { undo.push(JSON.stringify(S)); if (undo.length > 60) undo.shift(); };
const change = f => { push(); f(S); apply(); };

function auto(p, side) { // what the peel slider shows for a layer
  const d = p.m ? S.peel[S.split ? side : 0] : S.split ? Math.max(...S.peel) : S.peel[0];
  if (OFFBY.has(p.L) || (drape && p.L === 'repro')) return 0;
  if (p.L === 'muscle') return d <= 1 + Math.min(p.d || 4, 4) ? 2 : 0;
  return d <= CUT[p.L] ? 2 : 0;
}
function compute() {
  const n = P.length * 2, vis = new Uint8Array(n), fl = new Uint8Array(n), hid = new Set(S.hid), iso = S.iso && { k: new Set(S.iso.k), g: new Set(S.iso.g || []), rest: S.iso.rest }, force = new Set(sel);
  for (const k of sel) for (const a of attachKeys(k)) force.add(a);
  // with closed skin nothing underneath can be seen, so it is not drawn
  const skinOnly = !S.split && S.peel[0] === 0 && !Object.keys(S.lay).length && !T.clip && !T.exp && !iso && !S.reg;
  const ex = S.sys && SYSTEMS.find(y => y[0] === S.sys)[3], also = ex && new Set(ex.also);
  P.forEach((p, i) => {
    for (const s of p.m ? [0, 1] : [0]) {
      const k = i * 2 + s; let v;
      if (iso) v = iso.k.has(k) ? 2 : iso.g.has(k) ? 1 : iso.rest === 'bones' ? (p.L === 'bone' ? 1 : 0) : iso.rest ? (S.lay[p.L] ?? auto(p, s) ? 1 : 0) : 0;
      else {
        v = S.lay[p.L] ?? auto(p, s);
        if (p.L === 'muscle' && v && S.lay.muscle != null && !auto(p, s) && S.peel[S.split ? s : 0] <= 5) v = 0;
        if (skinOnly && !['skin', 'sense', 'bone'].includes(p.L)) v = 0;
        if (ex) { if (ex.ghost.test(p.n)) v = Math.min(v, 1); if (also.has(p.n)) v = 2; }
        if (S.reg && (!(p.z & RBIT[S.reg]) || (ONESIDE[S.reg] && (p.m ? s : p.sd === 'r')))) v = 0;
      }
      if (k === DRAPE) v = drape && !iso && !S.reg && !T.exp && (S.lay.skin ?? auto(p, 0)) === 2 && (!S.split || S.peel[1] === 0) ? 2 : 0;
      if (COVER.has(i) && drape && !iso) v = 0;
      if (hid.has(k)) v = 0;
      if (force.has(k)) v = iso?.g.has(k) ? 1 : 2;
      vis[k] = v;
    }
  });
  const alone = iso && !iso.rest && sel.length && [...iso.k].every(k => sel.includes(k) || P[k >> 1].L === 'attach'); // shown alone: keep natural color
  if (!alone) for (const k of sel) fl[k] = FLAG.sel;
  for (const [k, f] of flags) fl[k] = f;
  return [vis, fl];
}
let vis = new Uint8Array(P.length * 2);
function apply() {
  const r = compute(); vis = r[0]; V.setState(...r); V.setMarks(marks);
  $('peelR').value = S.split ? S.peel[1] : S.peel[0];
  $('peelT').textContent = S.iso || S.sys ? 'Peel, back to full body' : S.split ? 'Right side: ' + low(PEEL[S.peel[1]]) : PEEL[S.peel[0]];
  $('bSplit').setAttribute('aria-pressed', S.split); $('bSplit').textContent = S.split ? 'Whole body' : 'Split body';
  $('bUndo').disabled = !undo.length; $('bUndo').style.opacity = undo.length ? 1 : .45;
  const c = $('chip'), h = S.hid.length; c.hidden = !(S.iso || h || S.reg || S.sys) || !!quiz;
  const cd = COND.find(x => x.id === S.cond);
  c.textContent = S.iso ? (cd ? cd.t : S.iso.n ? S.iso.n : `${sel.length && sel.every(k => S.iso.k.includes(k)) ? title(sel) : `Showing ${S.iso.k.length} chosen`}`) + ' \u00d7' : S.sys ? SYSTEMS.find(y => y[0] === S.sys)[1] + ' \u00d7' : h ? `${h} hidden \u00d7 Show all` : REG.find(r => r[0] === S.reg)[1] + ' \u00d7';
  document.querySelectorAll('#sysC button').forEach(b => b.setAttribute('aria-pressed', b.dataset.y === (S.sys || '') && !S.iso && !mi));
  card(); deepBar(); tell(); part(); if (tab === 'layers') layerStates(); later();
}
const showAll = () => { if (!S.sys && !S.reg && S.split === false && S.peel[0] === 2) { S = START(); home(); }
  push(); lmFor = -1; S.iso = null; S.hid = []; S.reg = ''; S.cond = ''; marks = []; flags.clear(); apply(); };
$('chip').onclick = () => { if (mi) return leaveMicro(); if (!S.iso && S.sys) { S.sys = ''; S.lay = {}; } showAll(); if (!S.reg && !S.sys) { S = START(); apply(); home(); } if (tab === 'explain' || tab === 'layers') panel(tab); };

// ---------- microscopic level ----------
let mi = null; // { d: scene, i: chosen part or -1 }
const scenesFor = p => MICRO.filter(d => d.on !== undefined && ((d.L && d.L === p.L && !d.not?.test(p.n)) || (d.on && d.on.test(p.n) && !(d.id === 'vessel' && p.L === 'heart') && !(d.id === 'blood' && !['heart', 'lymph'].includes(p.L)) && (p.L !== 'bone' || ['bone', 'tooth'].includes(d.id)) && !(d.L && d.L !== p.L) && (p.L !== 'muscle' || ['muscle', 'sarcomere'].includes(d.id)) && (!['artery', 'vein'].includes(p.L) || ['vessel', 'blood'].includes(d.id)) && !(d.id === 'neuron' && !['nerve', 'brain'].includes(p.L)) && !(d.id === 'synapse' && p.L !== 'brain'))));
function enterMicro(id, i = -1) {
  if (quiz) endQuiz(0, 1); if (pen.on) pen.set(false); const d = MICRO.find(x => x.id === id); hideLabels(); sel = []; lmFor = -1; mi = { d, i };
  $('app').classList.add('mic'); if (!wide.matches) { tab = ''; $('panel').hidden = true; } else { tab = 'info'; $('panel').hidden = false; } tabsUI(); document.activeElement?.blur?.(); V.size();
  $('loadT') && 0; V.enterMicro(d); V.glow(i); paintMicro(); V.fitMicro(); if (tab === 'info') microPanel();
}
function leaveMicro(quiet) { if (!mi) return; mi = null; $('app').classList.remove('mic'); V.leaveMicro(); V.size(); if (tab === 'info') { tab = ''; if (!wide.matches) $('panel').hidden = true; tabsUI(); } if (!quiet) apply(); }
function pickMicro(i) { mi.i = i === mi.i ? -1 : i; part(); V.glow(mi.i); paintMicro(); if (tab === 'info' && !$('panel').hidden) microPanel(); }
function paintMicro() {
  const c = $('chip'); c.hidden = false; c.textContent = mi.d.t + ' \u00d7'; $('deep').hidden = true; card(); later();
}
function microPanel() {
  const d = mi.d, ps = partsOf(d), q = ps[mi.i];
  $('panel').innerHTML = (q ? `<h2>${esc(q[0])}</h2><p style="font-size:18px">${esc(q[2])}</p><button class="link" data-mp="-1">About this view</button>` : `<h2>${esc(d.t)}</h2><p class="note">${esc(d.size)}</p><p style="font-size:18px">${esc(d.w)}</p>${detail ? `<h3>In more depth</h3><p>${esc(d.d)}</p>` : ''}${canTalk ? '<button class="btn" id="say">Read aloud</button>' : ''}`)
    + `<h3>${ps.length} parts</h3>` + ps.map((p, i) => `<div class="lay" style="grid-template-columns:12px minmax(0,1fr)"><i style="background:${p[1]}"></i><button data-mp="${i}" style="${i === mi.i ? 'font-weight:700' : ''}">${esc(p[0])}</button></div>`).join('')
    + '<p class="note" style="margin-top:12px">A teaching model drawn to show how the parts are arranged. Colors and sizes are simplified, and it is not a scan.</p>';
  $('say') && ($('say').onclick = () => say(d.w));
}
const microList = a => '<div class="grid">' + a.map(d => `<button data-sc="${d.id}">${esc(d.t)}</button>`).join('') + '</div>';
function deepBar() { // shown with a system: what can be magnified
  const el = $('deep'), y = S.sys, a = y && !mi ? MICRO.filter(d => d.y.includes(y)) : []; el.hidden = !(a.length || y === 'cardio') || !!sel.length || !!S.iso || !!quiz || pen.on || !!mi || (!$('panel').hidden && !wide.matches); if (el.hidden) return;
  el.innerHTML = '<button>Zoom deeper</button>';
}
$('deep').onclick = e => { if (!e.target.closest('button')) return; const y = S.sys; tab = 'deep'; $('panel').hidden = false; $('panel').innerHTML = '<h2>Zoom deeper</h2><div class="grid">' + (y === 'cardio' ? '<button data-wire="1">Electrical wiring of the heart</button>' : '') + MICRO.filter(d => d.y.includes(y)).map(d => `<button data-sc="${d.id}">${esc(d.t)}</button>`).join('') + '</div>'; tabsUI(); card(); };
const WIRE = /^(Sinoatrial|Atrioventricular (node|bundle)|Internodal|Bachmann|(Right|Left) bundle branch|Purkinje)/;

// ---------- one body system at a time ----------
$('sysC').innerHTML = SYSTEMS.map(y => `<button data-y="${y[0]}">${y[1]}</button>`).join('');
$('sysC').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if (quiz) endQuiz(0, 1); if (pen.on) pen.set(false); leaveMicro(1);
  if (b.dataset.y === 'micro') { if (tab === 'micro' && !$('panel').hidden) return; tab = 'micro'; return panel('micro'); }
  const [id, , on] = SYSTEMS.find(y => y[0] === b.dataset.y); push(); sel = []; lmFor = -1; marks = []; flags.clear(); const reg = S.reg;
  S = { ...fresh(), sys: id, reg }; if (id) { S.peel = [0, 0]; S.lay = Object.fromEntries(LAYERS.map(l => [l[0], on.includes(l[0]) ? 2 : l[0] === 'bone' && id !== 'skin' ? 1 : 0])); }
  apply(); 
  const bx = reg ? RBOX[reg] : on.length && !on.some(l => ['skin', 'muscle', 'bone', 'nerve', 'artery', 'lymph'].includes(l)) ? boxOf(P.flatMap((p, i) => on.includes(p.L) ? (p.m ? [i * 2, i * 2 + 1] : [i * 2]) : [])) : RBOX[''];
  closeMore(); V.flyTo(bx, [.12, .04, 1], 1.05);
};
$('bFind').onclick = () => { leaveMicro(); if (quiz) endQuiz(0, 1); if (pen.on) pen.set(false); fq = ''; tab = 'find'; panel('find'); $('q').focus(); };
// a searched part is shown solid and close up, with the rest faded so nothing hides it
function goTo(ks) {
  leaveMicro(1); push(); const q = P[ks[0] >> 1], y = SYSTEMS.find(y => y[0] === S.sys); if (S.sys && !y[2].includes(q.L)) { S.sys = ''; S.lay = {}; S.peel = [2, 2]; }
  const onHeart = (WIRE.test(q.n) || q.L !== 'heart') && /sinoatrial|atrioventricular (node|bundle)|internodal|bachmann|bundle branch|purkinje|coronary|interventricular|cardiac vein|artery of heart|left ventricle/i.test(q.n); // give heart vessels their heart
  S.iso = { k: [...ks, ...ks.flatMap(attachKeys)], g: /^(Bronchioles|Air sacs) of/.test(q.n) ? keysOf(q.n.replace(/^(Bronchioles|Air sacs) of (.)/, (_, a, b) => b.toUpperCase())) : onHeart ? P.flatMap((p, i) => p.L === 'heart' && !WIRE.test(p.n) ? [i * 2] : []) : [], rest: 'bones', n: new Set(ks.map(k => P[k >> 1].n)).size > 1 ? selName : '' }; S.cond = ''; S.reg = ''; marks = []; flags.clear(); S.hid = S.hid.filter(h => !ks.includes(h));
  document.activeElement?.blur?.(); if (!wide.matches) { tab = ''; $('panel').hidden = true; tabsUI(); }
  sel = ks; lmFor = -1; apply(); V.pulse(1800); V.size(); V.flyTo(boxOf(ks), faceDir(ks), 1.9);
}

// ---------- selecting ----------
function select(ks, o = {}) {
  sel = ks; lmFor = -1; if (o.show) { for (const k of ks) S.hid = S.hid.filter(h => h !== k); }
  apply(); if (o.fly && ks.length) V.flyTo(boxOf(ks), o.dir ?? faceDir(ks), o.grow ?? 1.7); if (ks.length) V.pulse(1500);
}
function faceDir(ks) { // look from the side the structure sits on
  const b = boxOf(ks), c = b[0].map((x, i) => (x + b[1][i]) / 2), back = c[2] < -.045 && P[ks[0] >> 1].L !== 'brain';
  return [Math.max(-.9, Math.min(.9, c[0] * 4)) || .15, .12, back ? -1 : 1];
}
const title = ks => { const a = [...new Set(ks.map(k => P[k >> 1].n))]; if (a.length > 1) return selName; if (ks.length === 1) return keyName(ks[0]); return a[0]; };
let selName = '';
function card() {
  const c = $('card');
  if (mi) {
    const d = mi.d, q = partsOf(d)[mi.i]; c.hidden = !!quiz || pen.on || !$('panel').hidden || !$('more').hidden; if (c.hidden) return;
    c.innerHTML = `<h2>${esc(q ? q[0] : d.t)}</h2><p class="tx" style="margin-bottom:0">${esc(q ? q[2] : d.w)}</p>${q ? '<button class="x" aria-label="Close">\u00d7</button>' : ''}<div class="acts"><button class="main" data-a="all">All ${partsOf(d).length} parts</button>${q ? '' : `<button data-a="lab">${labels ? 'Hide labels' : 'Show labels'}</button>`}<button data-a="back">Back to body</button></div>`;
    c.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('x')) return pickMicro(-1); ({ all: () => { tab = 'info'; $('panel').hidden = false; tabsUI(); card(); microPanel(); }, back: () => leaveMicro(), lab: () => { $('bLabels').click(); card(); } })[b.dataset.a](); }; return;
  }
  c.hidden = !sel.length || !!quiz || pen.on || !$('panel').hidden || !$('more').hidden; if (c.hidden) return;
  const p = P[sel[0] >> 1], one = new Set(sel.map(k => P[k >> 1].n)).size === 1, pair = one && keysOf(p.n).length > 1 && p.L !== 'attach', t = sel.length > 1 ? 'b' : sideOf(sel[0]);
  c.innerHTML = `<h2>${esc(p.L === 'attach' ? p.n + (p.k === 'o' ? ': origin' : ': insertion') : title(sel))}</h2><div class="la">${esc(one ? (p.L === 'attach' ? 'on ' + low(p.bone) : p.la || LN[p.L]) : sel.length + ' structures')}</div><button class="x" aria-label="Close">\u00d7</button>
  <div class="acts"><button class="main" data-a="more">Read</button>${scenesFor(p)[0] && one ? '<button data-a="deep">Zoom deeper</button>' : ''}<button class="dots" data-a="dots" aria-label="More actions">\u2022\u2022\u2022</button><button class="ex" data-a="only">Only this</button><button class="ex" data-a="fade">Fade the rest</button><button class="ex" data-a="hide">Hide</button>${pair ? ['l', 'r', 'b'].map(s => `<button class="ex" data-s="${s}" ${t === s ? 'style="outline:2px solid currentColor;outline-offset:-2px"' : ''}>${{ l: 'Left', r: 'Right', b: 'Both' }[s]}</button>`).join('') : ''}<button class="ex" data-a="zoom">Zoom</button></div>`;
  c.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('x')) return select([]);
    if (b.dataset.s) return select(keysOf(p.n, b.dataset.s === 'b' ? '' : b.dataset.s), { show: 1 });
    const ks = [...sel];
    ({ dots: () => { b.parentNode.classList.add('all'); later(); }, deep: () => { const a = scenesFor(p); if (a.length === 1) return enterMicro(a[0].id); tab = 'info'; $('panel').hidden = false; tabsUI(); card(); $('panel').innerHTML = `<h2>Zoom deeper</h2><p>Microscopic views related to ${esc(low(p.n))}.</p>` + microList(a); },
      more: () => { tab = 'info'; panel('info'); },
      only: () => { change(s => { s.iso = { k: [...ks, ...ks.flatMap(attachKeys)], rest: 0 }; s.cond = ''; marks = []; }); V.flyTo(boxOf(ks), null, 1.3); },
      fade: () => change(s => { s.iso = { k: [...ks, ...ks.flatMap(attachKeys)], rest: 1 }; s.cond = ''; marks = []; }),
      hide: () => { sel = []; change(s => { s.hid = [...new Set([...s.hid, ...ks])]; if (s.iso) s.iso.k = s.iso.k.filter(k => !ks.includes(k)); }); },
      zoom: () => V.flyTo(boxOf(ks), null, 1.25) })[b.dataset.a]();
  };
}

// ---------- taps ----------
let down = null; const gl = $('gl');
gl.addEventListener('pointerdown', e => { down = down ? { bad: 1 } : { x: e.clientX, y: e.clientY, t: e.timeStamp }; V.stopFly(); });
gl.addEventListener('pointercancel', () => { down = null; });
gl.addEventListener('pointerup', e => {
  const d = down; down = null; if (!d || d.bad || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9 || e.timeStamp - d.t > 500) return;
  const r = gl.getBoundingClientRect(), k = V.pick(e.clientX - r.left, e.clientY - r.top);
  if (quiz) return quizTap(k);
  if (mi) return pickMicro(k < 0 ? -1 : k);
  if (k < 0 || k === DRAPE) return select([]);
  select([k]); if (tab === 'info') panel('info');
});

// ---------- labels: an atlas plate with leader lines ----------
let lt = 0, shown = [];
const later = () => { clearTimeout(lt); hideLabels(); lt = setTimeout(drawLabels, 160); };
function hideLabels() { if (shown.length) { shown = []; $('labels').textContent = ''; $('leads').textContent = ''; } }
V.onMove.push(later);
V.ctl.addEventListener('start', () => pen.wipe());
let visitPad = 0, barOn = true; const big = matchMedia('(min-width:760px)');
const low1 = () => { const sh = big.matches ? 0 : !$('panel').hidden && !page() ? $('panel').offsetHeight : !$('more').hidden ? $('more').offsetHeight : 0; return visitPad || sh || (barOn ? 96 : 20) + Math.max(...['card', 'deep'].map(i => $(i).hidden ? 0 : $(i).offsetHeight + 8)); };
V.pad = low1;
function drawLabels() {
  hideLabels(); if (quiz || pen.on || V.flying || !(labels || lmFor >= 0)) return; const nm = k => mi ? partsOf(mi.d)[k]?.[0] : P[k >> 1].n;
  const w = Math.round(V.w / 3), h = Math.round(V.h / 3), a = V.ids(0, 0, V.w, V.h, w, h), at = (x, y) => a[(h - 1 - Math.round(y / 3)) * w + Math.round(x / 3)];
  let L = [];
  if (lmFor >= 0) { // named landmarks on one bone
    const i = lmFor >> 1, s = lmFor & 1;
    for (const q of LM) if (q[1] === i) { const [x, y] = V.project([s ? -q[2] : q[2], q[3], q[4]]); if (x < 4 || y < 4 || x > V.w - 4 || y > V.h - 4) continue; let ok = 0; for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) ok |= at(x + dx, y + dy) === lmFor; if (ok) L.push({ x, y, t: q[0], lm: q[0], n: 1 }); }
  } else {
    const m = new Map(); for (let j = 0; j < a.length; j++) { const k = a[j]; if (k < 0) continue; let q = m.get(k); if (!q) m.set(k, q = { k, n: 0, x: 0, y: 0 }); q.n++; q.x += j % w; q.y += j / w | 0; }
    const names = new Map(); for (const q of m.values()) { if (q.n < 14 || (!mi && q.k === DRAPE)) continue; const n = nm(q.k); if (!n) continue; const o = names.get(n); if (!o || q.n > o.n) names.set(n, q); }
    for (const q of names.values()) { const cx = q.x / q.n, cy = q.y / q.n; let bd = 1e9, bj = 0; for (let j = 0; j < a.length; j++) if (a[j] === q.k) { const d = (j % w - cx) ** 2 + ((j / w | 0) - cy) ** 2; if (d < bd) { bd = d; bj = j; } } L.push({ x: (bj % w + .5) * 3, y: V.h - ((bj / w | 0) + .5) * 3, t: nm(q.k), k: q.k, n: q.n }); }
  }
  L.sort((p, q) => q.n - p.n);
  const top = 76, cardH = low1(), bot = V.h - 30 - cardH - (barOn && $('card').hidden && $('panel').hidden && $('more').hidden ? 50 : 0), gap = V.w < 600 ? 34 : 30, max = Math.max(1, Math.floor((bot - top) / gap)), cols = [[], []];
  for (const q of L) { const c = q.x < V.w / 2 ? 0 : 1, lim = c ? Math.max(1, Math.floor((bot - 76) / gap)) : max; if (cols[c].length < lim) cols[c].push(q); else if (!c && cols[1].length < 1) cols[1].push(q); }
  let svg = '';
  cols.forEach((c, r) => {
    const t0 = top; c.sort((p, q) => p.y - q.y); let y = t0; for (const q of c) { q.ly = Math.max(y, Math.min(q.y - 10, bot)); y = q.ly + gap; }
    for (let j = c.length - 1, lim = bot; j >= 0; j--) { c[j].ly = Math.min(c[j].ly, lim); lim = c[j].ly - gap; }
    for (const q of c) { const b = document.createElement('button'); b.textContent = q.t; b.style.top = q.ly + 'px'; b.style[r ? 'right' : 'left'] = '6px'; if (r) b.className = 'r'; b.onclick = () => q.lm ? landmark(q.lm) : mi ? pickMicro(q.k) : select([q.k]); $('labels').append(b); q.r = r; }
  });
  for (const q of [...cols[0], ...cols[1]]) { const b = $('labels').children[shown.length], x = q.r ? b.offsetLeft : b.offsetLeft + b.offsetWidth, y = q.ly + b.offsetHeight / 2; svg += `<path class="h" d="M${x} ${y}L${q.x} ${q.y}"/><path class="l" d="M${x} ${y}L${q.x} ${q.y}"/><circle cx="${q.x}" cy="${q.y}" r="2.6"/>`; shown.push({ ...q, bx: b.offsetLeft, by: q.ly, bw: b.offsetWidth, x2: x, y2: y }); }
  $('leads').innerHTML = svg;
}
$('bLabels').onclick = () => { labels = !labels; lmFor = -1; $('bLabels').setAttribute('aria-pressed', labels); if (labels) drawLabels(); else hideLabels(); };

// ---------- rail, peel ----------
const TURN = [[0, .06, 1], [1, .06, 0], [0, .06, -1], [-1, .06, 0]];
$('bTurn').onclick = () => { const d = V.dir; let b = 0, m = -9; TURN.forEach((t, i) => { const q = t[0] * d[0] + t[2] * d[2]; if (q > m) { m = q; b = i; } }); V.turn(TURN[(b + 1) % 4]); };
$('bUndo').onclick = () => { if (mi) return leaveMicro(); if (!undo.length) return; S = JSON.parse(undo.pop()); if (!S.cond) marks = []; else marks = condMarks(COND.find(c => c.id === S.cond), S.csd); apply(); };
$('bReset').onclick = () => { if (mi) { mi.i = -1; V.enterMicro(mi.d); paintMicro(); return V.fitMicro(); } push(); S = START(); sel = []; lmFor = -1; marks = []; flags.clear(); T.clip = ''; T.exp = 0; tools(); apply(); home(); if (tab === 'tools' || tab === 'layers' || tab === 'explain') panel(tab); };
const HOME = [[-.3, .36, -.1], [.3, 1.93, .1]]; const homeBox = () => { HOME[1][1] = 1.75 + Math.min(.42, Math.max(.18, .2 * 748 / Math.max(300, innerHeight - 96))); return HOME; }; // leaves room for the name above
const home = () => (near = false, far = 0, setTimeout(tell), 0) || S.reg ? V.flyTo(RBOX[S.reg], [.12, .04, 1], 1.02) : V.flyTo(homeBox(), [.2, .03, 1], .92);
$('peelR').onpointerdown = push;
$('peelR').oninput = e => { const v = +e.target.value; if (S.split) S.peel[1] = v; else S.peel = [v, v]; S.iso = null; S.cond = ''; S.lay = {}; S.sys = ''; marks = []; apply(); };
$('bSplit').onclick = () => change(s => { s.split = !s.split; if (s.sys) { s.sys = ''; s.lay = {}; } s.iso = null; s.cond = ''; marks = []; if (s.split) s.peel = [Math.min(s.peel[0], 2), Math.max(s.peel[1], 7)]; else s.peel[1] = s.peel[0]; });

// ---------- tools ----------
const T = { clip: '', at: .5, flip: false, exp: 0 };
const AX = { level: ['Level (axial)', [0, 1, 0], 0, 1.75], front: ['Front to back (coronal)', [0, 0, 1], -.15, .17], side: ['Side to side (sagittal)', [1, 0, 0], -.34, .34] };
function tools() { V.explode(T.exp); if (!T.clip) return V.clip(null); const [, n, a, b] = AX[T.clip], f = T.flip ? -1 : 1; V.clip(n.map(x => x * f), (a + (b - a) * T.at) * f); }
const pen = (() => {
  const c = $('pen'), x = c.getContext('2d'); let st = [], cur = null, col = '#ffe14d'; const o = { on: false };
  const fit = () => { c.width = V.w * 2; c.height = V.h * 2; paint(); };
  const paint = () => { x.clearRect(0, 0, c.width, c.height); o.draw(x, c.width, c.height); };
  o.draw = (x, w, h) => { x.lineCap = x.lineJoin = 'round'; for (const s of st) { x.strokeStyle = s.c; x.lineWidth = w / V.w * 4; x.beginPath(); s.p.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * w, p[1] * h)); if (s.p.length === 1) x.lineTo(s.p[0][0] * w + .1, s.p[0][1] * h); x.stroke(); } };
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  c.style.touchAction = 'none';
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); st.push(cur = { c: col, p: [at(e)] }); paint(); };
  c.onpointermove = e => { if (cur) { cur.p.push(at(e)); paint(); } };
  c.onpointerup = c.onpointercancel = () => { cur = null; };
  o.wipe = () => { if (st.length && !o.on) { st = []; paint(); } };
  o.set = on => { o.on = on; c.classList.toggle('on', on); $('app').classList.toggle('pen', on); if (on) closeMore(); setTimeout(tell); $('penbar').hidden = !on;  hideLabels(); if (on) { V.stopFly(); fit(); bar(); } card(); later(); };
  const bar = () => { $('penbar').innerHTML = ['#ffe14d', '#ff5148', '#12b886', mi ? '#ffffff' : '#0b0b0d'].map(q => `<button class="c" data-c="${q}" style="background:${q}" aria-pressed="${q === col}" aria-label="Pen color"></button>`).join('') + '<button data-p="u">Undo</button><button data-p="c">Clear</button>' + (dl ? '<button class="btn" data-p="s">Save</button>' : '') + '<button class="btn main" data-p="d">Done</button>'; };
  $('penbar').onclick = e => { const d = e.target.dataset; if (d.c) { col = d.c; bar(); } if (d.p === 'u') st.pop(); if (d.p === 'c') st = []; paint(); if (d.p === 's') savePic(); if (d.p === 'd') o.set(false); };
  const ro2 = new ResizeObserver(() => { if (V.w) fit(); }); ro2.observe($('stage'));
  return o;
})();

V.onMove.push(() => pen.wipe()); // a drawing belongs to the view it was made on
let dl = null; (async () => { if (window.claude?.use) { try { dl = await window.claude.use('downloads'); } catch {} }
  else dl = { save: ({ filename, data }) => { const l = document.createElement('a'); l.href = URL.createObjectURL(data); l.download = filename; l.click(); } }; // hosted outside Claude
  if (tab === 'tools') panel('tools'); })();
const about = () => { if (mi) { const q = partsOf(mi.d)[mi.i]; return q ? [q[0], q[2]] : [mi.d.t, mi.d.w]; } const c = COND.find(x => x.id === S.cond); if (c) return [c.t, c.w]; if (sel.length) { const n = P[sel[0] >> 1].n; return [title(sel), PLAIN[n] || '']; } return ['The human body', '']; };
const savePic = () => picture().toBlob(async b => { try { await dl.save({ filename: low(about()[0]).replace(/[^a-z0-9]+/g, '-') + '.png', data: b }); } catch {} }, 'image/png');
function picture() { // current view with labels, drawing and explanation
  const k = 2, w = V.w * k, [t, d] = about(), c = document.createElement('canvas'), x = c.getContext('2d'), lines = [];
  c.width = w; x.font = `${16 * k}px -apple-system,Inter,sans-serif`; let l = ''; for (const q of d.split(' ')) { if (x.measureText(l + q).width > w - 40 * k) { lines.push(l); l = ''; } l += q + ' '; } if (l.trim()) lines.push(l);
  const foot = (64 + lines.length * 22 + 22) * k; c.height = V.h * k + foot;
  const dark = !!mi, INK = dark ? '#fff' : '#0b0b0d'; x.fillStyle = dark ? '#000' : '#fff'; x.fillRect(0, 0, w, c.height); V.render(); x.drawImage($('gl'), 0, 0, w, V.h * k); pen.draw(x, w, V.h * k);
  for (const q of shown) { x.strokeStyle = INK; x.lineWidth = k; x.beginPath(); x.moveTo(q.x2 * k, q.y2 * k); x.lineTo(q.x * k, q.y * k); x.stroke(); x.fillStyle = INK; x.font = `${13 * k}px -apple-system,Inter,sans-serif`; x.textAlign = q.r ? 'right' : 'left'; x.fillText(q.t, (q.r ? q.bx + q.bw - 4 : q.bx + 4) * k, (q.y2 + 4) * k, V.w * .46 * k); }
  x.textAlign = 'left'; x.fillStyle = dark ? '#161618' : '#f4f4f6'; x.fillRect(0, V.h * k, w, foot); x.fillStyle = INK; x.font = `600 ${22 * k}px -apple-system,Inter,sans-serif`; x.fillText(t, 20 * k, V.h * k + 36 * k);
  x.font = `${16 * k}px -apple-system,Inter,sans-serif`; lines.forEach((q, i) => x.fillText(q, 20 * k, V.h * k + (64 + i * 22) * k));
  x.fillStyle = dark ? '#b9b9c2' : '#5c5c66'; x.font = `${10 * k}px -apple-system,Inter,sans-serif`; x.fillText('For education. Model: BodyParts3D and Z-Anatomy, CC BY-SA.', 20 * k, c.height - 10 * k); return c;
}

// ---------- written information ----------
const cache = {}; const info = async L => cache[L] ??= fetch(`info/${L === 'attach' ? 'muscle' : L}.json${Q}`).then(r => r.json()).catch(() => ({}));
const clean = s => esc(s.trim());
const acc = (a, open) => a.map(([h, t], i) => `<details ${open && !i ? 'open' : ''}><summary>${esc(h)}</summary><p>${clean(t)}</p></details>`).join('');
const first = (t, n) => { const m = t.replace(/\n/g, ' ').match(/[^.]+\.(?=\s|$)/g) || [t]; let o = ''; for (const s of m) { if (o && (o + s).length > n) break; o += s; } return o.trim(); };
const canTalk = 'speechSynthesis' in window;
const say = t => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = .95; speechSynthesis.speak(u); };
const WIKI = '<p class="note">Reference text adapted from Wikipedia (CC BY-SA) through Z-Anatomy. Check key facts against your textbook or clinical source.</p>';

async function infoPanel() {
  if (mi) return microPanel();
  const el = $('panel'); if (!sel.length) { el.innerHTML = '<h2>Tap any structure</h2><p>Tap the body, or use Find, and its description appears here.</p>'; return; }
  const k = sel[0], p = P[k >> 1], my = JSON.stringify(sel), names = [...new Set(sel.map(q => P[q >> 1].n))];
  if (names.length > 1) { el.innerHTML = `<h2>${esc(selName)}</h2><p>${names.length} structures in this group.</p>` + list(names.slice(0, 120)); return; }
  const d = (await info(p.L))[p.n]; if (JSON.stringify(sel) !== my || tab !== 'info') return;
  const mus = p.L === 'muscle' || p.L === 'attach' ? musInfo(p.n) : null, lms = LM.filter(q => q[1] === k >> 1), at = attachKeys(k);
  const bones = t => [...new Set(at.filter(a => P[a >> 1].k === t).map(a => P[a >> 1].bone))].join(', ');
  let h = `<h2>${esc(p.L === 'attach' ? p.n : title(sel))}</h2>`;
  if (!detail) {
    const t = PLAIN[p.n] || (d?.[0] ? first(d[0], 330) : '') || `Part of: ${low(p.g.slice(0, 2).map(g => G[g]).join(', ') || LN[p.L])}.`;
    h += `<p style="font-size:18px">${esc(t)}</p>` + (mus ? `<p><b>What it does:</b> ${esc(mus[2])}.</p>` : '') + (canTalk ? '<button class="btn" id="say">Read aloud</button> ' : '');
    const dp = scenesFor(p); if (dp.length) h += '<h3>Zoom deeper</h3>' + microList(dp);
    const rel = COND.filter(c => c.f.includes(p.n)); if (rel.length) h += '<h3>Explain a condition here</h3><div class="grid">' + rel.map(c => `<button data-c="${c.id}">${esc(c.t)}</button>`).join('') + '</div>';
    h += '<p class="note" style="margin-top:12px">Switch to Detailed at the top for nerve supply, attachments, landmarks and clinical notes.</p>';
  } else {
    h += `<p class="la">${esc(p.la || '')}</p>`;
    const rows = []; if (p.es) rows.push(['Spanish', p.es]); if (mus) rows.push(['Nerve', mus[1]], ['Action', mus[2]]);
    if (at.length) { const o = bones('o'), e = bones('e'); if (o) rows.push(['Origin on', o]); if (e) rows.push(['Inserts on', e]); }
    if (p.L === 'muscle' && p.d) rows.push(['Depth', ['', 'Surface', 'Second layer', 'Third layer', 'Deepest'][p.d]]);
    h += '<dl>' + rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('') + '</dl>';
    if (at.length) h += '<p class="note">On the model, origins are red and insertions are blue. Attachments listed are those mapped in the model.</p>';
    const dp = scenesFor(p); if (dp.length) h += '<h3>Zoom deeper</h3>' + microList(dp);
    if (PLAIN[p.n] && !d) h += `<h3>Overview</h3><p>${esc(PLAIN[p.n])}</p>`;
    if (p.g.length) h += '<h3>Belongs to</h3><div class="chips">' + p.g.map(g => `<button data-g="${g}">${esc(G[g])}</button>`).join('') + '</div>';
    if (lms.length) h += `<h3>${lms.length} landmarks</h3><button class="btn main" id="lmB">Point them out on the model</button><div class="chips" style="flex-wrap:wrap">${lms.map(q => `<button data-l="${esc(q[0])}">${esc(q[0])}</button>`).join('')}</div>`;
    if (d) h += (d[0] ? `<h3>Overview</h3><p style="white-space:pre-line">${clean(d[0])}</p>` : '') + (d[2].length ? '<h3>Clinical</h3>' + acc(d[2], 1) : '') + (d[1].length ? '<h3>Anatomy</h3>' + acc(d[1]) : '') + WIKI;
    else if (!PLAIN[p.n]) h += '<p>No written description for this structure yet.</p>';
  }
  el.innerHTML = h; el.scrollTop = 0; $('say') && ($('say').onclick = () => say(el.querySelector('p').textContent)); $('lmB') && ($('lmB').onclick = () => { S.iso ? 0 : change(s => { s.iso = { k: [k], rest: 0 }; }); lmFor = k; V.flyTo(boxOf([k]), null, 1.5); later(); });
}
async function landmark(n) {
  leaveMicro(1);
  const q = LM.find(l => l[0] === n), d = (await info('landmark'))[n], el = $('panel'); tab = 'info'; el.hidden = false; tabsUI();
  const k = sel.find(k => k >> 1 === q[1]) ?? (lmFor >= 0 ? lmFor : q[1] * 2), x = k & 1 ? -q[2] : q[2]; if (!sel.includes(k)) sel = [k];
  if (lmFor < 0) { change(s => { s.iso = { k: [k], rest: 0 }; }); } lmFor = k; marks = [{ k: 'dot', r: Math.max(.0011, Math.min(.0035, (boxOf([k])[1][1] - boxOf([k])[0][1]) * .012)), c: '#ff5148', p: [x, q[3], q[4]] }]; V.setMarks(marks);
  const b = boxOf([k]), c = b[0].map((v, i) => (v + b[1][i]) / 2), dir = [x - c[0], (q[3] - c[1]) * .3, q[4] - c[2]], l = Math.hypot(...dir) || 1; V.flyTo(b, dir.map((v, i) => v / l + (i === 2 ? .15 : .05)), 1.4);
  el.innerHTML = `<button class="link" id="bk">Back to ${esc(keyName(k))}</button><h2>${esc(q[0])}</h2><p class="la">${esc(q[5] || '')}</p>` + (d ? `<p style="white-space:pre-line">${clean(detail ? d[0] : first(d[0], 330))}</p>` + (detail ? acc([...d[2], ...d[1]], 1) + WIKI : '') : `<p>A landmark on the ${esc(low(P[q[1]].n))}, marked in red.</p>`); el.scrollTop = 0;
  $('bk').onclick = () => { marks = []; V.setMarks(marks); panel('info'); };
}

// ---------- find ----------
const IDX = []; for (const [n, is] of byName) IDX.push({ n, t: norm(n) + ' ' + norm(is.map(i => (P[i].la || '') + ' ' + (P[i].es || '')).join(' ')), nn: norm(n), L: P[is[0]].L, la: P[is[0]].la, w: 0 });
const GI = new Map(); P.forEach((p, i) => { if (p.L !== 'attach') p.g.forEach(g => { if (!GI.has(g)) GI.set(g, []); GI.get(g).push(i); }); });
for (const [g, is] of GI) if (!byName.has(G[g]) && is.length > 1) IDX.push({ n: G[g], nn: norm(G[g]), t: norm(G[g]), g, L: P[is[0]].L, c: new Set(is.map(i => P[i].n)).size, w: 1 });
LM.forEach(q => { if (!byName.has(q[0])) IDX.push({ n: q[0], nn: norm(q[0]), t: norm(q[0] + ' ' + (q[5] || '')), lm: 1, L: P[q[1]].L, on: P[q[1]].n, w: 2 }); });
for (const d of MICRO) { IDX.push({ n: d.t, nn: norm(d.t), t: norm(d.t), sc: d.id, pi: -1, L: 'micro', w: 1 }); partsOf(d).forEach((q, i) => IDX.push({ n: q[0], nn: norm(q[0]), t: norm(q[0] + ' ' + d.t), sc: d.id, pi: i, L: 'micro', on: d.t, w: 1.5 })); }
const SY = Object.entries(SYN).map(([k, v]) => [norm(k), v]);
function search(s) {
  const q = norm(s); if (!q) return []; const ws = q.split(' '), o = [];
  for (const e of IDX) { if (!ws.every(w => e.t.includes(w))) continue; o.push([(e.nn === q ? 0 : e.nn.startsWith(q) ? 1 : ws.every(w => e.nn.includes(w)) ? 2 : 4) + e.w * .6 + (['skin', 'bursa', 'lymph'].includes(e.L) ? 1 : 0), e.nn.length, e]); }
  o.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const hit = o.map(x => x[2]); const syn = SY.filter(([k]) => k === q || (q.length > 2 && k.startsWith(q))).map(x => IDX.find(e => e.n === x[1])).filter(Boolean);
  return [...new Set([...syn, ...hit])];
}
const item = e => `<div class="it"><button data-n="${esc(e.n)}" ${e.g != null ? `data-g="${e.g}"` : ''} ${e.lm ? 'data-lm="1"' : ''} ${e.sc ? `data-sc="${e.sc}" data-pi="${e.pi}"` : ''}>${esc(e.n)}<small>${esc(e.sc ? (e.on ? 'Microscopic, in ' + low(e.on) : 'Microscopic view') : e.lm ? 'Landmark on ' + low(e.on) : e.g != null ? 'Group of ' + e.c : LN[e.L] + (detail && e.la ? ', ' + e.la : ''))}</small></button>${e.lm || e.sc ? '' : `<button class="add" ${e.g != null ? `data-g="${e.g}"` : ''} data-add="${esc(e.n)}" aria-label="Add ${esc(e.n)} to chosen parts">+</button>`}</div>`;
const list = ns => ns.map(n => item(IDX.find(e => e.n === n) || { n, L: 'bone' })).join('');
let fq = '', fl2 = 'bone', fmax = 60;
function findPanel() {
  $('panel').innerHTML = `<input id="q" type="search" placeholder="Search: collarbone, ACL, sciatic nerve" autocomplete="off" aria-label="Search the body" value="${esc(fq)}"><div class="chips">${LAYERS.filter(l => l[0] !== 'attach').map(l => `<button data-fl="${l[0]}" aria-pressed="${!fq && fl2 === l[0]}">${esc(l[1])}</button>`).join('')}</div><p class="note">Tap a name to zoom to it. Tap + to build your own set of parts.</p><div id="res"></div>`;
  const res = () => { const a = fq ? search(fq) : IDX.filter(e => e.L === fl2 && !e.lm).sort((a, b) => b.w - a.w || a.n.localeCompare(b.n, 'en', { numeric: true })); $('res').innerHTML = a.length ? a.slice(0, fmax).map(item).join('') + (a.length > fmax ? `<button class="btn" id="mo" style="margin-top:10px">Show more (${a.length - fmax} left)</button>` : '') : '<p>Nothing matches. Try a shorter word, or the Latin or Spanish name.</p>'; $('mo') && ($('mo').onclick = () => { fmax += 200; res(); }); };
  $('q').oninput = e => { fq = e.target.value; fmax = 60; res(); document.querySelectorAll('[data-fl]').forEach(b => b.setAttribute('aria-pressed', !fq && b.dataset.fl === fl2)); }; $('q').onkeydown = e => { if (e.key === 'Enter') $('res').querySelector('button')?.click(); }; res();
  $('panel').querySelectorAll('[data-fl]').forEach(b => { b.onclick = () => { fl2 = b.dataset.fl; fq = ''; fmax = 60; findPanel(); }; });
}
const groupKeys = g => GI.get(+g).flatMap(i => P[i].m ? [i * 2, i * 2 + 1] : [i * 2]);
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.wire) { selName = 'Electrical wiring of the heart'; return goTo(P.flatMap((p, i) => WIRE.test(p.n) ? [i * 2] : [])); }
  if (d.learn) { return openPanel(d.learn); }
  if (d.mp) return pickMicro(+d.mp);
  if (d.sc) return enterMicro(d.sc, +(d.pi ?? -1));
  if (d.add) { const ks = d.g != null ? groupKeys(d.g) : keysOf(d.add); change(s => { if (!s.iso || s.cond) s.iso = { k: [], rest: 0 }; s.cond = ''; marks = []; s.iso.k = [...new Set([...s.iso.k, ...ks])]; s.iso.n = ''; s.hid = s.hid.filter(h => !ks.includes(h)); }); V.flyTo(boxOf(S.iso.k), null, 1.2); b.textContent = '\u2713'; return; }
  if (d.l) return landmark(d.l);
  if (d.lm) { const q = LM.find(l => l[0] === d.n); sel = [q[1] * 2]; lmFor = -1; return landmark(d.n); }
  if (d.g != null) { selName = G[d.g]; return goTo(groupKeys(d.g)); }
  if (d.n) { const a = keysOf(d.n), v = V.dir; const g = a.length === 2 ? [a.find(k => sideOf(k) === 'l') ?? a[0]] : a; return S.cond ? select(g, { show: 1, fly: 1 }) : goTo(g); }
  if (d.c) { tab = 'explain'; tabsUI(); return condition(d.c); }
});

// ---------- layers ----------
function layersPanel() {
  $('panel').innerHTML = `<h2>Layers</h2><div class="chips">${REG.map(r => `<button data-r="${r[0]}" aria-pressed="${S.reg === r[0]}">${r[1]}</button>`).join('')}</div><div id="ls">${LAYERS.map(l => `<div class="lay"><i style="background:${l[2]}"></i><button data-open="${l[0]}">${esc(l[1])}</button><div class="seg" role="group" aria-label="${esc(l[1])}">${[['0', 'Off'], ['1', 'Ghost'], ['2', 'On']].map(x => `<button data-k="${l[0]}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn" id="dr" aria-pressed="${drape}">Privacy drape: ${drape ? 'on' : 'off'}</button></div><p class="note" style="margin-top:6px">On keeps the body covered and the reproductive organs hidden until you turn that layer on.</p>`;
  $('dr').onclick = () => { drape = !drape; store.set('drape', drape); apply(); const y = $('panel').scrollTop; layersPanel(); $('panel').scrollTop = y; };
  $('panel').querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { change(s => { s.reg = b.dataset.r; s.iso = null; s.cond = ''; marks = []; }); home(); layersPanel(); }; });
  $('panel').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => change(s => { s.iso = null; s.cond = ''; marks = []; s.lay[b.dataset.k] = +b.dataset.v; }); });
  $('panel').querySelectorAll('[data-open]').forEach(b => { b.onclick = () => { fl2 = b.dataset.open === 'attach' ? 'muscle' : b.dataset.open; fq = ''; tab = 'find'; panel('find'); }; });
  layerStates();
}
function layerStates() {
  const m = {}; P.forEach((p, i) => { for (const s of p.m ? [0, 1] : [0]) m[p.L] = Math.max(m[p.L] || 0, vis[i * 2 + s]); });
  $('panel').querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', (m[b.dataset.k] || 0) === +b.dataset.v));
}

// ---------- conditions ----------
const sideKeys = (ns, c, sd) => (ns || []).flatMap(n => { const a = keysOf(n); return c.mid || !sd ? a : a.filter(k => !sideOf(k) || sideOf(k) === sd); });
function condMarks(c, sd) {
  if (!c?.les) return []; const q = c.les, f = sd === 'r' && !c.mid ? -1 : 1, r = { k: q.k, r: q.r, c: q.c };
  if (q.p) return [{ ...r, p: f < 0 && q.pr ? q.pr : [q.p[0] * f, q.p[1], q.p[2]], q: q.q && [q.q[0] * f, q.q[1], q.q[2]] }];
  const [a, b] = boxOf(sideKeys([q.at], c, sd)), at = o => a.map((x, i) => x + (b[i] - x) * (i || f > 0 ? o[i] : 1 - o[i]));
  if (q.k !== 'stones') return [{ ...r, p: at(q.o) }];
  return Array.from({ length: q.n }, (_, i) => { const p = at(q.o), t = i * 2.4, s = q.r * (.6 + .45 * Math.sqrt(i)); return { k: 'blob', r: q.r * (.62 + .38 * ((i * 7) % 5) / 4), c: q.c, p: [p[0] + Math.cos(t) * s, p[1] + (i % 3 - 1) * q.r * .9, p[2] + Math.sin(t) * s] }; });
}
function condition(id, sd = S.csd || 'l') {
  leaveMicro(1);
  const c = COND.find(x => x.id === id), f = sideKeys(c.f, c, sd), g = [...sideKeys(c.g, c, sd), ...sideKeys(c.seeThrough, c, sd)];
  push(); S.iso = { k: [...f, ...sideKeys(c.c, c, sd)].filter(k => !g.includes(k)), g, rest: 'bones' }; S.hid = []; S.cond = id; S.csd = sd; S.reg = ''; sel = []; lmFor = -1; marks = condMarks(c, sd);
  flags.clear(); f.forEach(k => flags.set(k, FLAG.sel)); apply(); V.pulse(4500);
  const m = sd === 'r' && !c.mid ? -1 : 1; V.flyTo(boxOf(sideKeys(c.z, c, sd)), [c.v[0] * m, c.v[1], c.v[2]], c.grow || 1.15, 900);
  const paired = !c.mid && c.id !== 'disc' ? 1 : c.id === 'disc';
  tab = 'explain'; $('panel').hidden = false; $('panel').innerHTML = `<button class="link" id="bk">All conditions</button><h2>${esc(c.t)}</h2>${paired ? `<div class="seg" role="group" aria-label="Side"><button data-sd="l" aria-pressed="${sd === 'l'}">Left side</button><button data-sd="r" aria-pressed="${sd === 'r'}">Right side</button></div>` : ''}
  <h3>What is happening</h3><p style="font-size:18px">${esc(c.w)}</p><h3>What it can feel like</h3><p>${esc(c.s)}</p><p class="note" style="margin-top:16px">General information. Your doctor can tell you what applies to you.</p>${c.u ? `<div class="urgent"><b>Get help fast</b>${esc(c.u)}</div>` : ''}
  ${detail ? `<h3>Clinical note</h3><p>${esc(c.d)}</p>` : ''}<h3>Structures in this view</h3><div class="chips" style="flex-wrap:wrap">${[...c.f, ...c.c].map(n => `<button data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>${canTalk ? '<button class="btn" id="say">Read aloud</button>' : ''}<p class="note" style="margin-top:12px">General education, not a diagnosis. Not yet reviewed by a clinician. The glow and colored markers are illustrations, not a scan of this patient.</p>`;
  $('panel').scrollTop = 0; tabsUI(); $('bk').onclick = () => { S.cond = ''; speechSynthesis?.cancel?.(); showAll(); panel('explain'); };
  $('panel').querySelectorAll('[data-sd]').forEach(b => { b.onclick = () => condition(id, b.dataset.sd); }); $('say') && ($('say').onclick = () => say([c.w, c.s, c.r].join(' ')));
}
function explainPanel() {
  if (S.cond) return condition(S.cond, S.csd);
  const a = [...new Set(COND.map(c => c.a))]; $('panel').innerHTML = '<h2>Explain a condition</h2><p class="note">Pick one to light up the anatomy with words a patient can follow.</p>' + a.map(r => `<h3>${r}</h3><div class="grid">${COND.filter(c => c.a === r).map(c => `<button data-c="${c.id}">${esc(c.t)}</button>`).join('')}</div>`).join('');
}

// ---------- quiz ----------
const QS = [['bone', 'Bones'], ['muscle', 'Muscles'], ['artery', 'Arteries'], ['vein', 'Veins'], ['nerve', 'Nerves'], ['organ', 'Organs'], ['brain', 'Brain'], ['joint', 'Ligaments']];
const ORG = ['heart', 'resp', 'digest', 'urinary', 'repro', 'endo'];
const HARD = /branch|division|digital|segment|lingular|basal|cells|sinus of|sulc|\blobar|vein of (left|right) (lung|vent)|taenia|leaflet|papillary|incus|malleus|stapes|sesamoid|interossei|interspin|intertrans|rotator|levatores|unnamed|tributary|cuneonav|intercun|tarsomet|carpometa|scapho|lunot|triquet|capit|trapez.*lig|hamate lig|nucleus pulposus|frenula|communicating|recurrent|collateral artery|perforating|intrarenal|ciliary|ethmoidal|striate|posterior root|anterior root|process of nasal|corniculate|common tendinous|tarsus$|trochlea|tendon of|minimus$|part of .*(aryt|crico)/i;
let qo = { cat: 'bone', kind: 'name', lev: 'core' }; qo = { ...qo, ...store.get('quiz', {}) };
function quizPanel() {
  const miss = store.get('miss', []);
  $('panel').innerHTML = `<h2>Test yourself</h2><div class="chips" style="flex-wrap:wrap">${QS.map(q => `<button data-o="cat" data-v="${q[0]}" aria-pressed="${qo.cat === q[0]}">${q[1]}</button>`).join('')}</div>
  <div class="row" style="margin:6px 0 12px"><div class="seg">${[['name', 'Name it'], ['find', 'Find it']].map(x => `<button data-o="kind" data-v="${x[0]}" aria-pressed="${qo.kind === x[0]}">${x[1]}</button>`).join('')}</div><div class="seg">${[['core', 'Core'], ['all', 'Everything']].map(x => `<button data-o="lev" data-v="${x[0]}" aria-pressed="${qo.lev === x[0]}">${x[1]}</button>`).join('')}</div></div>
  <div class="row"><button class="btn main" id="go">Start 10 questions</button>${miss.length ? `<button class="btn" id="goM">Review ${miss.length} missed</button>` : ''}</div>`;
  $('panel').querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { qo[b.dataset.o] = b.dataset.v; store.set('quiz', qo); quizPanel(); }; });
  $('go').onclick = () => startQuiz(); $('goM') && ($('goM').onclick = () => startQuiz(miss));
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pool = () => IDX.filter(e => !e.sc && e.g == null && !e.lm && (qo.cat === 'organ' ? ORG.includes(e.L) : e.L === qo.cat) && (qo.lev === 'all' || !HARD.test(e.n))).map(e => e.n);
function startQuiz(names) {
  const all = pool(), q = shuffle([...(names || all)].filter(n => byName.has(n))).slice(0, 10); if (!q.length) return;
  leaveMicro(1); push(); quiz = { q, i: 0, ok: 0, miss: [], all, kind: qo.kind, before: JSON.stringify(S), tries: 0 }; sel = []; marks = []; $('panel').hidden = true; tabsUI(); ask();
}
const layKeys = L => P.flatMap((p, i) => p.L === L ? (p.m ? [i * 2, i * 2 + 1] : [i * 2]) : []);
function ask() {
  const z = quiz, n = z.q[z.i], ks = keysOf(n), k = ks.find(x => sideOf(x) === 'l') ?? ks[0], p = P[k >> 1]; z.k = k; z.n = n; z.done = false; z.tries = 0; flags.clear(); S = fresh();
  const same = ORG.includes(p.L) ? ORG.flatMap(layKeys) : layKeys(p.L);
  if (z.kind === 'name') { S.iso = { k: [k], g: same.filter(x => x !== k), rest: 'bones' }; flags.set(k, FLAG.sel); }
  else S.iso = { k: p.L === 'muscle' ? same.filter(x => (P[x >> 1].d || 4) >= (p.d || 1)).concat(layKeys('bone')) : p.L === 'bone' ? same : same.concat([]), g: [], rest: 'bones' };
  apply(); const b = boxOf([k]);
  if (z.kind === 'name') V.flyTo(b, faceDir([k]), 2.2); else { const r = ['head', 'hand', 'foot', 'arm', 'leg', 'thorax', 'abdomen'].find(r => p.z & RBIT[r]) || ''; V.flyTo(RBOX[r], faceDir([k]), 1.05); }
  V.pulse(2500); let o = '';
  if (z.kind === 'name') { const c = b[0].map((x, i) => (x + b[1][i]) / 2), near = z.all.filter(x => x !== n && P[byName.get(x)[0]].L === p.L).map(x => { const q = boxOf([keysOf(x)[0]]); return [Math.hypot(...c.map((v, i) => v - (q[0][i] + q[1][i]) / 2)), x]; }).sort((a, b) => a[0] - b[0]).slice(0, 9).map(x => x[1]); z.opts = shuffle([n, ...shuffle(near).slice(0, 3)]); o = '<div class="opts">' + z.opts.map((x, i) => `<button data-i="${i}">${esc(x)}</button>`).join('') + '</div>'; }
  drawAsk(z.kind === 'name' ? 'What is the glowing structure?' : 'Find: ' + n, z.kind === 'find' ? 'Turn and zoom, then tap it. Either side counts.' : '', o);
}
function drawAsk(t, s, o, next) {
  $('app').classList.add('quiz'); tell();
  const z = quiz, a = $('ask'); a.hidden = false; a.innerHTML = `<div class="row" style="justify-content:space-between"><span class="note" style="color:var(--soft);font-size:14px">${z.i + 1} of ${z.q.length}, ${z.ok} right</span><button data-x="1" style="min-height:36px;font-size:14px">End quiz</button></div><b>${esc(t)}</b>${s ? `<p>${esc(s)}</p>` : ''}${o || ''}${next ? '<div class="row" style="margin-top:8px"><button class="btn main" data-nx="1">Next</button><button class="btn" data-rd="1">Read about it</button></div>' : z.kind === 'find' ? '<button class="btn" data-sh="1" style="margin-top:6px">Show me</button>' : ''}`;
  a.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.x) return endQuiz(1); if (d.nx) return step(); if (d.sh) return mark(false, 'Here it is: ' + z.n); if (d.rd) { const k = z.k; endQuiz(0, 1); select([k], { fly: 1 }); tab = 'info'; return panel('info'); } if (d.i != null && !z.done) { const ok = z.opts[d.i] === z.n; mark(ok, ok ? 'Correct' : 'Not quite', ''); } };
}
function mark(ok, t) {
  const z = quiz; z.done = true; if (ok) z.ok++; else z.miss.push(z.n); flags.set(z.k, FLAG.right); if (!S.iso.k.includes(z.k)) S.iso.k.push(z.k); apply(); if (z.kind === 'find' && !ok) V.flyTo(boxOf([z.k]), faceDir([z.k]), 2.2);
  const m = new Set(store.get('miss', [])); ok ? m.delete(z.n) : m.add(z.n); store.set('miss', [...m].slice(-60)); const mu = musInfo(z.n), p = P[z.k >> 1];
  drawAsk(t, `${ok || t.includes(z.n) ? z.n : 'It is the ' + low(z.n)}.` + (p.L === 'muscle' && mu ? ` ${mu[2]}. Nerve: ${mu[1]}.` : PLAIN[z.n] ? ' ' + first(PLAIN[z.n], 120) : ''), '', 1);
}
function quizTap(k) {
  const z = quiz; if (z.kind !== 'find' || z.done || k < 0) return; if (P[k >> 1].n === z.n) { z.k = k; return mark(true, 'Correct'); }
  z.tries++; flags.clear(); flags.set(k, FLAG.wrong); apply(); if (z.tries >= 3) return mark(false, 'Here it is: ' + z.n); drawAsk('Find: ' + z.n, `That is the ${low(P[k >> 1].n)}. ${3 - z.tries} ${z.tries === 2 ? 'try' : 'tries'} left.`);
}
const step = () => { quiz.i++; quiz.i < quiz.q.length ? ask() : endQuiz(1); };
function endQuiz(showScore, quiet) {
  const z = quiz; quiz = null; $('app').classList.remove('quiz'); $('ask').hidden = true; flags.clear(); S = JSON.parse(z.before); if (S.cond) { S.cond = ''; S.iso = null; } apply(); if (quiet) return; home(); tab = 'quiz'; panel('quiz');
  const n = z.i + (z.done ? 1 : 0); if (showScore && n) $('panel').insertAdjacentHTML('afterbegin', `<div style="padding-top:10px"><span class="score">${z.ok} of ${n}</span><p>${z.miss.length ? 'To review: ' + esc(z.miss.join(', ')) + '.' : 'Nothing missed.'}</p></div>`);
}

// ---------- tools panel ----------
function toolsPanel() {
  const sv = store.get('views', []);
  $('panel').innerHTML = `<h2>Tools</h2><h3>Cut through the body</h3><div class="seg wide" role="group" aria-label="Cut direction"><button data-ax="" aria-pressed="${!T.clip}">None</button>${[['level', 'Level'], ['front', 'Front'], ['side', 'Side']].map(a => `<button data-ax="${a[0]}" aria-pressed="${T.clip === a[0]}">${a[1]}</button>`).join('')}</div>${T.clip ? `<p class="note" style="margin:6px 0 0">${AX[T.clip][0]}</p><input id="cutR" type="range" min="0" max="1" step=".002" value="${T.at}" aria-label="Cut position"><button class="btn" id="cutF">Show the other half</button>` : ''}
  <h3><label for="expR">Pull the parts apart</label></h3><input id="expR" type="range" min="0" max="1" step=".01" value="${T.exp}">
  <h3>Draw and save</h3><div class="row"><button class="btn main" id="tPen">Draw on the picture</button>${dl ? '<button class="btn" id="tPic">Save picture</button>' : ''}</div><p class="note" style="margin-top:8px">${dl ? 'Saved pictures include the labels and the explanation. To include a drawing, tap Save while drawing.' : 'To keep a drawing, take a screenshot.'}</p>
  <h3>Saved views</h3><div class="row"><input id="vn" placeholder="Name this view" aria-label="View name" style="flex:1;height:44px;border-radius:10px;border:0;background:var(--fill);padding:0 12px"><button class="btn" id="vs">Save view</button></div>${sv.map((v, i) => `<div class="it"><button data-v="${i}">${esc(v.n)}</button><button class="add" data-d="${i}" aria-label="Delete ${esc(v.n)}">\u00d7</button></div>`).join('')}<p class="note" style="margin-top:8px">Views stay in this browser only.</p>
  <h3>About this atlas</h3><p>${byName.size.toLocaleString()} named structures and ${LM.length} bone and organ landmarks on an adult male body. The female reproductive organs are shown as a separate illustrated model. Bronchioles, air sacs, the heart wiring and all microscopic views are illustrations drawn to teach, not scans. Some small structures, such as wisdom teeth and the ileum as a separate part, are not modeled.</p><p class="note">Model: BodyParts3D, \u00a9 The Database Center for Life Science, CC BY-SA 2.1 Japan, mixed and modified by <a href="https://www.z-anatomy.com" target="_blank" rel="noopener">Z-Anatomy</a>, then simplified and recolored here. Shared under the same license. Education only, and not yet reviewed by a clinician. It does not replace clinical judgment or imaging.</p>`;
  const el = $('panel');
  el.querySelectorAll('[data-ax]').forEach(b => { b.onclick = () => { T.clip = b.dataset.ax; if (T.clip) { const [, n, a, z] = AX[T.clip], i = n.indexOf(1), c = sel.length ? boxOf(sel) : null, v = c ? (c[0][i] + c[1][i]) / 2 : V.view().t[i]; T.at = Math.max(.02, Math.min(.98, (v - a) / (z - a))); } tools(); apply(); toolsPanel(); if (T.clip) V.flyTo(sel.length ? boxOf(sel) : RBOX[S.reg], { level: [.2, 1.1, 1], front: [.35, .15, 1], side: [1, .15, .35] }[T.clip].map((x, i) => T.flip ? -x : x), sel.length ? 2.5 : 1.02); }; });
  $('cutR') && ($('cutR').oninput = e => { T.at = +e.target.value; tools(); later(); }); $('cutF') && ($('cutF').onclick = () => { T.flip = !T.flip; tools(); });
  $('expR').oninput = e => { const was = T.exp; T.exp = +e.target.value; tools(); if (!was !== !T.exp) apply(); later(); };
  $('tPen').onclick = () => { el.hidden = true; tab = ''; tabsUI(); pen.set(true); };
  $('tPic') && ($('tPic').onclick = savePic);
  $('vs').onclick = () => { const n = $('vn').value.trim() || `View ${sv.length + 1}`; store.set('views', [...sv, { n, s: S, v: V.view(), sel: sel.map(k => [P[k >> 1].n, sideOf(k)]), t: { ...T } }].slice(-30)); toolsPanel(); };
  el.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { sv.splice(+b.dataset.d, 1); store.set('views', sv); toolsPanel(); }; });
  el.querySelectorAll('.it [data-v]').forEach(b => { b.onclick = () => { const v = sv[+b.dataset.v]; push(); S = { ...fresh(), ...v.s }; Object.assign(T, v.t); sel = v.sel.flatMap(([n, s]) => keysOf(n, s)); flags.clear(); const c = COND.find(x => x.id === S.cond); marks = condMarks(c, S.csd); if (c) sideKeys(c.f, c, S.csd).forEach(k => flags.set(k, FLAG.sel)); tools(); apply(); V.setView(v.v); toolsPanel(); }; });
}

function microTab() {
  const g = [['Lungs and blood', ['alveoli', 'gas', 'blood', 'vessel']], ['Brain and senses', ['neuron', 'synapse', 'retina']], ['Muscle, bone, skin, teeth', ['muscle', 'sarcomere', 'bone', 'skin', 'tooth']], ['Digestion and glands', ['stomach', 'villus', 'liver', 'pancreas', 'thyroid']], ['Kidney, immune, reproductive', ['nephron', 'node', 'female']], ['The basics of life', ['cell', 'dna']]];
  $('panel').innerHTML = '<h2>Zoom in past the eye</h2><p class="note">Teaching models you can turn, label and tap.</p>' + g.map(([t, a]) => `<h3>${t}</h3>` + microList(a.map(i => MICRO.find(d => d.id === i)))).join('');
}

// ---------- shell ----------
function tabsUI() { $('app').classList.toggle('open', !$('panel').hidden); $('app').dataset.tab = tab; $('app').classList.toggle('page', page()); deepBar(); card(); placeX(); tell(); }
const wide = { matches: false }; // the sheet floats over the stage at every size
const page = () => !$('panel').hidden && !mi && (tab === 'learn' || (!S.cond && ['micro', 'quiz', 'explain'].includes(tab))); // full pages keep the bar
const placeX = () => { const h = $('panel').hidden ? 0 : $('panel').offsetHeight, m = $('more').hidden ? 0 : $('more').offsetHeight, b = big.matches ? 110 : 0; $('panelX').style.bottom = page() ? '' : h + b - 58 + 'px'; $('moreX').style.bottom = m + b - 58 + 'px'; };
const ro3 = new ResizeObserver(() => { placeX(); later(); }); ro3.observe($('panel')); ro3.observe($('more'));
function panel(t) { closeMore(); $('panel').hidden = !t; $('panel').scrollTop = 0; ({ layers: layersPanel, find: findPanel, explain: explainPanel, quiz: quizPanel, tools: toolsPanel, info: infoPanel, micro: microTab, learn: learnPanel })[t]?.(); tabsUI(); }
const openPanel = t => { tab = t; panel(t); };
const closePanel = () => { const back = ['quiz', 'explain', 'micro'].includes(tab) && !S.cond && !mi; if (back) return openPanel('learn'); tab = ''; $('panel').hidden = true; tabsUI(); later(); };
$('panelX').onclick = closePanel;
function closeMore() { if ($('more').hidden) return; $('more').hidden = $('moreX').hidden = true; $('app').classList.remove('more'); card(); tell(); later(); }
$('bView').onclick = () => { $('more').hidden = $('moreX').hidden = false; $('more').scrollTop = 0; $('app').classList.add('more'); card(); deepBar(); placeX(); tell(); later(); };
$('moreX').onclick = () => { closeMore(); deepBar(); };
$('more').onclick = e => { const g = e.target.closest('[data-go]'); if (g) openPanel(g.dataset.go); };
function learnPanel() {
  $('panel').innerHTML = `<h1>Learn</h1><button class="big" data-learn="explain" style="background:#ffdcd6"><img src="../art/x-chest.webp" alt="" style="right:-14px;top:6px;width:215px;height:240px"><b>Conditions</b><span>${COND.length} explained on the body</span></button>
  <button class="big" data-learn="micro" style="background:#0b0b0d;color:#fff"><img src="../art/x-neuron.webp" alt="" style="right:-130px;bottom:-4px;width:360px;height:147px"><b>Microscopic</b><span style="width:96px">From air sac to DNA</span></button>
  <button class="big" data-learn="quiz" style="background:#dfe6ff"><img src="../art/x-bust.webp" alt="" style="right:-4px;top:12px;width:190px;height:226px"><b>Quiz</b><span>Name it or find it</span></button>`;
}
// talks to the page around it: which bar to show, and whether the home view is untouched
let lastPart = '';
async function part() {
  if (!visitPad || parent === window) return; let q = null;
  if (mi) { const x = partsOf(mi.d)[mi.i]; q = x && [x[0], x[2]]; }
  else if (sel.length) { const my = sel, p = P[sel[0] >> 1], one = new Set(sel.map(k => P[k >> 1].n)).size === 1; if (one) { const d = PLAIN[p.n] ? null : (await info(p.L))[p.n]; if (my !== sel) return; q = [title(sel), PLAIN[p.n] || (d?.[0] ? first(d[0], 220) : '') || LN[p.L]]; } }
  const k = JSON.stringify(q); if (k === lastPart) return; lastPart = k; parent.postMessage({ claro: 'part', part: q }, location.origin);
}
let lastTell = '', near = false, far = 0; // zoomed in by hand: the name steps aside
const gap0 = () => V.ctl.object.position.distanceTo(V.ctl.target);
V.ctl.addEventListener('start', () => { far = Math.max(far, gap0()); }); V.ctl.addEventListener('change', () => { if (!far) return; const n = gap0() < far * .85; if (n !== near) { near = n; tell(); } });
function tell() {
  barOn = page() || ($('panel').hidden && $('more').hidden && !quiz && !pen.on); $('app').style.setProperty('--bar', barOn ? '104px' : '24px'); $('app').classList.toggle('low', !$('card').hidden || !$('deep').hidden);
  const m = { claro: 'state', bar: barOn, home: !near && $('panel').hidden && $('more').hidden && !quiz && !pen.on && !mi && !sel.length && $('chip').hidden, dark: !!mi, learn: tab === 'learn', drawing: pen.on }, k = JSON.stringify(m); if (k === lastTell) return; lastTell = k; if (parent !== window) parent.postMessage(m, location.origin);
}
const mode = d => { detail = d; store.set('detail', d); $('mSimple').setAttribute('aria-pressed', !d); $('mDetail').setAttribute('aria-pressed', d); if (!$('panel').hidden && ['info', 'explain', 'find'].includes(tab) && (!mi || tab === 'info')) panel(tab); };
$('mSimple').onclick = () => mode(false); $('mDetail').onclick = () => mode(true); mode(detail);
addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape') select([]); if (e.key === 'h' && sel.length) $('card').querySelector('[data-a=hide]')?.click(); if (e.key === 'z') $('bUndo').click(); if (e.key === 'l') $('bLabels').click(); });

// ---------- load the body, outside in, showing each layer as it lands ----------
apply(); V.size(); V.setView({ p: [.55, 1.0, 4.1], t: [0, .88, 0] }); V.flyTo(homeBox(), [.2, .03, 1], .92, 1400);
const ORDER = ['bone', 'muscle', 'artery', 'vein', 'nerve', 'heart', 'resp', 'digest', 'urinary', 'brain', 'joint', 'endo', 'repro', 'sense', 'bursa', 'skin', 'fascia', 'attach', 'lymph', 'serous', 'liverseg'];
const early = new Set(['bone', 'muscle', 'joint', 'sense']); let got = 0; const TOTAL = atlas.bytes; const bad = [];
async function load(L) {
  const r = await fetch(`models/${L}.glb${Q}`); if (!r.ok) throw Error(r.status); const rd = r.body.getReader(), cs = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; cs.push(value); n += value.length; got += value.length; $('loadB').style.width = Math.min(100, got / TOTAL * 100) + '%'; $('loadT').textContent = `Loading ${low(LN[L])}, ${Math.min(100, Math.round(got / TOTAL * 100))}%`; }
  const b = new Uint8Array(n); let o = 0; for (const c of cs) { b.set(c, o); o += c.length; } await V.addLayer(L, b.buffer); early.delete(L); if (!early.size && parent !== window) parent.postMessage({ claro: 'seen' }, location.origin);
}
const queue = [...ORDER]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const L = queue.shift(); try { await load(L); } catch { try { await load(L); } catch (e) { bad.push(LN[L]); console.error(L, e); } } } }));
if (bad.length) $('loadT').textContent = `Could not load: ${bad.join(', ')}. Reload the page to try again.`; else $('load').remove();

// ---------- links from the rest of Claro: #organ-liver, #system-nervous, #micro-alveoli, #condition-acl ----------
const ORGANS = { liver: ['Liver'], gallbladder: ['Gallbladder', 'Bile duct'], pancreas: ['Pancreas'], spleen: ['Spleen'], stomach: ['Stomach'], thyroid: ['Thyroid gland'], bladder: ['Urinary bladder'], prostate: ['Prostate'], kidneys: ['Kidney', 'Ureter', 'Renal pelvis'], bowel: ['Jejunum', 'Duodenum', 'Ascending colon', 'Transverse colon', 'Descending colon', 'Sigmoid colon', 'Vermiform appendix'] };
const TO = { lungs: 'system-respiratory', vessels: 'system-cardio', bones: 'system-skeletal', uterus: 'micro-female' };
Object.assign(ORGANS, { coronary: ['Left coronary artery', 'Right coronary artery'], marrow: ['Hip bone', 'Sacrum', 'Body of sternum', 'Manubrium of sternum', 'Vertebra L1', 'Vertebra L2', 'Vertebra L3', 'Vertebra L4', 'Vertebra L5'], joints: ['Articular capsule of glenohumeral joint', 'Articular capsule of elbow joint', 'Articular capsule of hip joint', 'Articular capsule of knee joint'] });
const NAMED = { kidneys: 'Kidneys and ureters', bowel: 'Bowel', coronary: 'Coronary arteries', marrow: 'Where blood is made', joints: 'Main joints' };
const HEARTV = ['Left coronary artery', 'Right coronary artery', 'Ascending aorta', 'Arch of aorta', 'Pulmonary trunk', 'Superior vena cava'];
const MAIN = { kidneys: ['Kidney'], gallbladder: ['Gallbladder'] }, NEAR = { kidneys: 1.5, marrow: 1.25, joints: 1.1, thyroid: 2.4, prostate: 3, bladder: 1.9, gallbladder: 2, bowel: 1.25 };
const frame = (v, ks) => { const q = MAIN[v] ? MAIN[v].flatMap(n => keysOf(n)) : ks; V.flyTo(boxOf(q), v === 'kidneys' || v === 'marrow' ? [.1, .05, 1] : faceDir(q), NEAR[v] || 1.45); };
function follow(h) {
  const m = /^#?(organ|system|micro|condition)-([a-z-]+)$/.exec(h || ''); if (!m) return; let [, k, v] = m;
  if (k === 'organ') {
    if (TO[v]) return follow(TO[v]);
    if (v === 'heart' || v === 'brain') { selName = v === 'heart' ? 'Heart' : 'Brain and spinal cord'; goTo(P.flatMap((p, i) => p.L === v && !WIRE.test(p.n) ? (p.m ? [i * 2, i * 2 + 1] : [i * 2]) : []).concat(v === 'heart' ? HEARTV.flatMap(n => keysOf(n)) : [])); sel = []; apply(); return frame(v, S.iso.k.filter(k => v === 'heart' || P[k >> 1].a[1] > 1.48)); }
    const ns = ORGANS[v]; if (!ns) return; selName = NAMED[v] || ns[0]; const ks = ns.flatMap(n => keysOf(n)); goTo(ks); S.iso.n = selName; sel = []; apply(); return frame(v, ks);
  }
  if (k === 'system') return $('sysC').querySelector(`[data-y="${v}"]`)?.click();
  if (k === 'micro' && MICRO.some(d => d.id === v)) return enterMicro(v);
  if (k === 'condition' && COND.some(c => c.id === v)) { tab = 'explain'; condition(v); tabsUI(); }
}
follow(location.hash); addEventListener('hashchange', () => follow(location.hash));
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent) return; const d = e.data || {}; if (d.claro !== 'do') return;
  if (d.tab === 'learn') { if (quiz) endQuiz(0, 1); if (pen.on) pen.set(false); if (mi) leaveMicro(1); if (S.cond) showAll(); openPanel('learn'); }
  if (d.tab === 'body') { if (quiz) { endQuiz(0, 1); home(); } if (pen.on) pen.set(false); if (tab === 'learn' || !$('panel').hidden) { tab = ''; $('panel').hidden = true; tabsUI(); } if (d.again) { leaveMicro(1); $('bReset').click(); } V.size(); }
  if (d.go) { if (quiz) endQuiz(0, 1); tab = ''; $('panel').hidden = true; tabsUI(); V.size(); follow(d.go); }
  if (d.go && (T.exp || T.clip)) { V.around(null); T.exp = 0; T.clip = ''; tools(); apply(); }
  if (d.labels != null && d.labels !== labels) $('bLabels').click();
  if (d.exp != null) {
    const ks = S.iso?.k; if (d.exp && ks) { const b = boxOf(ks), m = b[0].map((x, j) => (x + b[1][j]) / 2); V.around(ks, m); V.flyTo(b.map(c => c.map((x, j) => m[j] + (x - m[j]) * 1.75)), faceDir(ks), 1.25); } else V.around(null);
    T.exp = d.exp; tools(); apply(); later(); if (!d.exp && ks && visitPad) V.flyTo(boxOf(ks), faceDir(ks), 1.45);
  }
  if (d.pen != null) pen.set(d.pen); if (d.visit != null) { visitPad = d.visit; $('app').classList.toggle('visit', !!visitPad); later(); }
});
if (parent !== window) parent.postMessage({ claro: 'ready' }, location.origin);
window.__ready = true; window.__app = { enterMicro, MICRO, get mi() { return mi; }, pickMicro, V, condition, select, keysOf, get S() { return S; }, get vis() { return vis; }, COND, P, tap: k => quizTap(k) };
