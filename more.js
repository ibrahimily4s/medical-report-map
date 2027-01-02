/* Compare two reports, the one-page PDF, and the simple view. The logic has no DOM, so it can be tested on its own. */
{
  const nz = s => String(s || '').toLowerCase().replace(/[^a-z0-9%]/g, '');
  /* How far outside its own range, as a share of that range. 0 means inside. */
  const gap = o => { if (!o.rg || !o.x) return 0; const { lo, hi } = o.rg, w = (lo != null && hi != null ? hi - lo : hi ?? lo) || 1, v = o.x.v; return hi != null && v > hi ? (v - hi) / w : lo != null && v < lo ? (lo - v) / w : 0; };
  /* A is the older report and B the newer one. Each result is judged by the range printed on its own report. */
  const compare = (A, B) => {
    const read = r => r.rows.map((x, i) => ({ ...RX.read(x, r), i })), a = read(A), b = read(B), used = new Set(), G = { fresh: [], worse: [], better: [], back: [], same: [], fine: [], other: [], text: [], ask: [], newOnly: [], oldOnly: [] };
    const urine = o => /urine/i.test(o.s || '');
    for (const n of b) {
      const pool = a.filter(o => !used.has(o) && urine(o) === urine(n)), o = pool.find(o => n.k && o.k === n.k && RX.unit(o.u) === RX.unit(n.u)) || pool.find(o => n.k && o.k === n.k && o.c != null && n.c != null) || pool.find(o => n.k && o.k === n.k && (o.st === 'ask' || n.st === 'ask')) || pool.find(o => !n.k && !o.k && nz(o.n) === nz(n.n) && (RX.unit(o.u) === RX.unit(n.u) || !o.x || !n.x));
      if (!o) { G.newOnly.push({ n }); continue; } used.add(o); const e = { o, n };
      if (o.st === 'ask' || n.st === 'ask') { G.ask.push(e); continue; }
      if (!o.x || !n.x) { (nz(o.v) === nz(n.v) ? G.fine : G.text).push({ ...e, txt: 1 }); continue; }
      const same = RX.unit(o.u) === RX.unit(n.u); e.was = same ? o.x.v : n.c ? o.c * n.x.v / n.c : null;
      if (o.x.op || n.x.op || e.was == null) { G.other.push(e); continue; }
      e.ch = RX.change(n.k, e.was, n.x.v, o.c, n.c) || { p: null, real: null }; const oo = /high|low/.test(o.st), no = /high|low/.test(n.st), small = e.ch.real === false || o.x.v === n.x.v && same;
      if (!o.rg && !o.crit || !n.rg && !n.crit) { G.other.push(e); continue; }
      if (no && !oo) G.fresh.push(e); else if (!no && oo) G.back.push(e); else if (!no) G.fine.push(e);
      else if (o.st !== n.st) { e.flip = 1; G.fresh.push(e); }
      else { const d = gap(n) - gap(o); small || Math.abs(d) < .005 ? G.same.push(e) : d > 0 ? G.worse.push(e) : G.better.push(e); }
    }
    a.filter(o => !used.has(o)).forEach(o => G.oldOnly.push({ o })); G.shared = used.size; return G;
  };
  /* Reasons the two reports may not belong together */
  const pairCheck = (A, B) => {
    const W = []; if (A.sex && B.sex && A.sex !== B.sex) W.push('One report says male and the other says female. Check that both belong to the same person.');
    const y = A.date && B.date ? (new Date(B.date) - new Date(A.date)) / 31557600000 : null; if (A.age !== '' && B.age !== '' && A.age != null && B.age != null && (y == null ? Math.abs(B.age - A.age) > 15 : Math.abs(B.age - A.age - y) > 1.6)) W.push('The ages on these reports do not fit together. Check that both belong to the same person.');
    return W;
  };

  /* A small PDF writer: one page, built-in Helvetica, nothing loaded from anywhere */
  const HW = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const safe = s => String(s ?? '').replace(/≤\s?/g, '<= ').replace(/≥\s?/g, '>= ').replace(/[µμ]/g, 'u').replace(/²/g, '2').replace(/³/g, '3').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*[\u2013\u2014]\s*/g, ', ').replace(/[\u00a0\s]+/g, ' ').normalize('NFKD').replace(/[^\x20-\x7e]/g, '');
  const wid = (s, z, b) => { let w = 0; for (const c of s) w += HW[c.charCodeAt(0) - 32] || 556; return w * z / 1000 * (b ? 1.065 : 1); };
  const wrap = (s, z, w, b) => { const L = []; let c = ''; for (let t of safe(s).split(' ')) { while (wid(t, z, b) > w) { let n = t.length; while (n > 1 && wid(t.slice(0, n), z, b) > w) n--; if (c) { L.push(c); c = ''; } L.push(t.slice(0, n)); t = t.slice(n); } const x = c ? c + ' ' + t : t; if (wid(x, z, b) > w) { L.push(c); c = t; } else c = x; } if (c) L.push(c); return L; };
  const pdfFile = (ops, title) => {
    const esc = s => s.replace(/[\\()]/g, '\\$&'), body = ops.map(o => o.t != null ? 'BT /' + (o.b ? 'F2' : 'F1') + ' ' + o.z + ' Tf ' + o.c.join(' ') + ' rg 1 0 0 1 ' + o.x.toFixed(1) + ' ' + o.y.toFixed(1) + ' Tm (' + esc(safe(o.t)) + ') Tj ET' : o.c.join(' ') + ' rg ' + [o.x, o.y, o.w, o.h].map(v => v.toFixed(1)).join(' ') + ' re f').join('\n');
    const O = ['<< /Type /Catalog /Pages 2 0 R /Lang (en-US) >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>', '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', '<< /Title (' + esc(safe(title)) + ') >>'];
    let s = '%PDF-1.4\n'; const at = O.map((o, i) => { const p = s.length; s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return p; }), x = s.length; return s + 'xref\n0 ' + (O.length + 1) + '\n0000000000 65535 f \n' + at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (O.length + 1) + ' /Root 1 0 R /Info 7 0 R >>\nstartxref\n' + x + '\n%%EOF';
  };
  /* d: { rep, R, date, prev(o), word(o), meds, qs, finds, skipped } . Every result outside its range is listed, or the page says how many were left off. */
  const doctorPdf = d => {
    const L = 44, W = 524, ink = [.05, .14, .16], soft = [.3, .38, .4], red = [.72, .2, .05], teal = [.04, .45, .42], line = [.82, .88, .87], F0 = 60;
    const out = d.R.filter(RX.out).sort((a, b) => !!b.crit - !!a.crit), ask = d.R.filter(o => o.st === 'ask'), fine = d.R.filter(o => o.st === 'in'), rest = d.R.filter(o => !out.includes(o) && !ask.includes(o) && !fine.includes(o)), ab = d.finds.filter(f => !f.ok), okf = d.finds.filter(f => f.ok);
    const draw = (z, cap) => {
      const P = []; let y = 792 - 44, cut = []; const T = (t, x, z2, b, c = ink) => P.push({ t, x, y, z: z2, b, c }), para = (t, z2, b, c, x = L, w = W) => wrap(t, z2, w, b).forEach(l => { T(l, x, z2, b, c); y -= z2 * 1.32; }), head = t => { y -= z * .9; T(t, L, z + 2, 1, teal); y -= 5; P.push({ x: L, y, w: W, h: .8, c: line }); y -= z * 1.35; };
      y -= 8; T('Lab report summary', L, 18, 1); const dt = 'Date of test: ' + (d.date || 'not on the report'); T(dt, L + W - wid(dt, 10.5), 10.5, 0); y -= 19;
      T('Patient name: ______________________________', L, 10.5, 0); const ag = [d.rep.age !== '' && d.rep.age != null && 'Age ' + d.rep.age, { F: 'Female', M: 'Male' }[d.rep.sex]].filter(Boolean).join(', ') || 'Age and sex: not on the report'; T(ag, L + W - wid(ag, 10.5), 10.5, 0); y -= 15;
      if (d.R.length) para(d.R.length + ' results: ' + [out.length + ' outside range', fine.length + ' in range', ask.length && ask.length + ' not confirmed', rest.length && rest.length + ' without a range to compare'].filter(Boolean).join(', ') + '.', z, 1);
      if (out.some(o => o.crit)) para('At or past published adult critical limits: ' + out.filter(o => o.crit).map(o => o.name + ' ' + o.v + ' ' + o.u).join('; ') + '.', z + .5, 1, red);
      if (d.R.length) {
        head('Outside range'); if (!out.length) para('None.', z);
        else { const X = [L, L + 172, L + 268, L + 362, L + 432], w = [166, 92, 90, 66, 92]; ['Test', 'Result', 'Range', 'Status', 'Earlier result'].forEach((t, i) => P.push({ t, x: X[i], y, z: z - 1, b: 1, c: soft })); y -= z * 1.4;
          const show = out.slice(0, cap); if (show.length < out.length) cut.push(out.length - show.length + ' more results outside range');
          show.forEach(o => { const c = [wrap(o.name, z, w[0], 1), wrap(o.v + ' ' + (o.u || ''), z, w[1], 1), wrap(o.rg ? o.rt + (o.src === 'gen' ? ' (general)' : '') : 'none', z, w[2]), wrap(o.crit ? 'Critical ' + o.crit : o.st === 'high' ? 'High' : o.st === 'low' ? 'Low' : 'Flagged', z, w[3], 1), wrap(d.prev(o) || '', z - .5, w[4])], n = Math.max(...c.map(x => x.length)); c.forEach((x, i) => x.forEach((l, j) => P.push({ t: l, x: X[i], y: y - j * z * 1.2, z: i === 4 ? z - .5 : z, b: i < 2 || i === 3, c: i === 3 ? red : ink }))); y -= n * z * 1.2 + 2; P.push({ x: L, y: y + z * .62, w: W, h: .5, c: line }); y -= 2.5; }); }
      }
      if (d.finds.length) { head('Findings in the written report'); ab.slice(0, 10).forEach(f => para('- ' + f.q, z)); if (ab.length > 10) cut.push(ab.length - 10 + ' more findings'); if (!ab.length) para('Nothing marked to discuss.', z); if (okf.length) para('Described as normal: ' + okf.length + ' statement' + (okf.length > 1 ? 's' : '') + '.', z, 0, soft); }
      if (ask.length) { head('Not confirmed'); para('The app was not sure of these numbers. Check them on the original: ' + ask.map(o => o.name + ' ' + o.v + ' ' + o.u).join('; ') + '.', z); }
      if (fine.length) { head('In range'); para(fine.map(o => o.name + ' ' + o.v + (o.u ? ' ' + o.u : '')).join('; ') + '.', z); }
      if (rest.length) { head('No range to compare'); para(rest.map(o => o.name + ' ' + o.v + (o.u ? ' ' + o.u : '')).join('; ') + '.', z); }
      if (d.meds.length) { head('Medicines the patient listed'); para(d.meds.join('; ') + '.', z); }
      if (d.qs.length) { head('Questions from the patient'); d.qs.slice(0, 5).forEach(q => para('- ' + q, z)); }
      if (d.skipped) { y -= 3; para(d.skipped + ' line' + (d.skipped > 1 ? 's' : '') + ' on the report could not be read.', z, 1, red); }
      return { P, y, cut };
    };
    let r, z = 10, cap = 99; for (; z >= 7.5; z -= .5) { r = draw(z, cap); if (r.y > F0 + 12) break; } while (r.y <= F0 + 12 && cap > 3) { cap = Math.min(cap, out.length) - 1; z = 7.5; r = draw(z, cap); }
    /* Still too long: the small-print lists go past the page, so say so rather than hide it */
    const over = r.y <= F0 + 12; if (over) { r.P = r.P.filter(o => o.y > F0 + 14); r.cut.push('some lines'); }
    if (r.cut.length) r.P.push({ t: 'Did not fit on this page: ' + r.cut.join(', ') + '. See the original report.', x: L, y: F0 + 3, z: 8.5, b: 1, c: red });
    r.P.push({ x: L, y: F0 - 6, w: W, h: .8, c: line }); ['Read from the patient\'s own copy by Report map. Check every number against the original report before using it.', 'High and low use the range printed by the lab. "General" means an adult range from the ABIM list. No clinician has reviewed this app.'].forEach((t, i) => r.P.push({ t, x: L, y: F0 - 18 - i * 11, z: 8, b: 0, c: soft }));
    return { text: pdfFile(r.P, 'Lab report summary'), cut: r.cut, size: z };
  };
  Object.assign(RX, { compare, pairCheck, doctorPdf });
  if (typeof module !== 'undefined') module.exports = RX;
}
