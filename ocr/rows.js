/* Turns the pieces of text found in a photo into report lines, even when the page is tilted or curved. */
{
  const med = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0;
  const HEAD = [['prev', /previous|prior|\blast\b|earlier|histor/i], ['ref', /ref|range|interval|normal|limits/i], ['unit', /\bunits?\b|uom/i], ['flag', /flag|status|abnormal/i], ['val', /result|value|observed|current|in range/i], ['name', /test|investigation|analyte|component|parameter|description|\bname\b/i]];
  const UNITS = ['g/dL', 'g/L', 'mg/dL', 'mg/L', 'mg/g', 'mmol/L', 'umol/L', 'nmol/L', 'pmol/L', 'mEq/L', 'ug/dL', 'ug/L', 'ng/mL', 'ng/dL', 'ng/L', 'pg/mL', 'uIU/mL', 'mIU/L', 'mIU/mL', 'IU/L', 'IU/mL', 'U/L', 'U/mL', 'K/uL', 'M/uL', '/uL', '/cumm', 'mill/cumm', 'million/cumm', 'lakh/cumm', 'lakhs/cumm', 'thou/cumm', 'cells/uL', 'cells/cumm', '10^3/uL', '10^6/uL', '10^9/L', '10^12/L', 'x10^3/uL', 'x10^6/uL', 'x10^9/L', 'x10^12/L', 'x10E3/uL', 'x10E6/uL', 'thousand/uL', 'million/uL', 'mL/min/1.73', 'mL/min/1.73m2', 'mm/hr', 'mm/h', 'mm/1hr', 'mmol/mol', 'gm/dL', 'gm%', 'mL/min', 'fL', 'pg', '%'];
  const dist = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return d[b.length]; };
  const nu = s => s.toLowerCase().replace(/[µμ]/g, 'u').replace(/\s/g, '');
  /* A slightly misread unit becomes the printed unit only if exactly one known unit is one letter away. */
  const unit = s0 => { const s = s0.replace(/(?<=[a-z%])\.$/i, ''); if (/^I?UL$/.test(s)) return s.length > 2 ? 'IU/L' : 'U/L'; if (/^[KM]\W?UL$/i.test(s)) return s[0].toUpperCase() + '/uL'; const z = nu(s); if (z.length < 2 || UNITS.some(u => nu(u) === z)) return z === 'ul' ? s : s; if (!/\//.test(z) || z.length < 4) return s; const sw = z.replace(/[il|1]/g, 'i').replace(/0/g, 'o'), c = UNITS.filter(u => u.includes('/') && nu(u).replace(/[il|1]/g, 'i').replace(/0/g, 'o') === sw); if (c.length === 1) return c[0]; const n = UNITS.filter(u => u.includes('/') && dist(nu(u), z) === 1); return n.length === 1 ? n[0] : s; };
  RX.lines = P => {
    const B = P.B.filter(b => b.s && (b.c > .55 || /\d|^[<>]$/.test(b.s))), H = med(B.map(b => b.h)); if (!B.length) return [];
    /* How the text lines slope at each place on the page */
    const X0 = P.w / 2, Y0 = P.h / 2, wide = B.filter(b => b.w > b.h * 3); let q = [0, 0, 0];
    if (wide.length > 3) { let W = wide.map(b => b.w); for (let it = 0; it < 4; it++) { const A = [[1e-6, 0, 0, 0], [0, 1e-1, 0, 0], [0, 0, 1e-1, 0]]; wide.forEach((b, i) => { const f = [1, (b.y - Y0) / P.h, (b.x - X0) / P.w], t = Math.tan(b.t); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) A[r][c] += W[i] / 100 * f[r] * f[c]; A[r][3] += W[i] / 100 * f[r] * t; } }); for (let i = 0; i < 3; i++) for (let r = 0; r < 3; r++) if (r !== i) { const m = A[r][i] / A[i][i]; for (let c = 0; c < 4; c++) A[r][c] -= m * A[i][c]; } q = [0, 1, 2].map(i => A[i][3] / A[i][i]); W = wide.map(b => { const e = Math.abs(Math.tan(b.t) - q[0] - q[1] * (b.y - Y0) / P.h - q[2] * (b.x - X0) / P.w); return b.w / (1 + (e / .012) ** 2); }); } }
    const xs = B.map(b => b.x - b.w / 2), XL = med(xs.sort((a, b) => a - b).slice(0, Math.max(3, xs.length / 6 | 0)));
    const lev = b => { const s = q[0] + q[1] * (b.y - Y0) / P.h; return b.y - s * (b.x - XL) - q[2] / P.w * ((b.x - X0) ** 2 - (XL - X0) ** 2) / 2; };
    B.forEach(b => { b.v = lev(b); b.l = b.x - b.w / 2; b.r = b.x + b.w / 2; b.lab = /^\W*((normal|standard|reference|healthy|expected|biological|bio\.?|optimal|desired|ref\.?)\s*)*(range|interval|limits?|reference|ref|normal)\b.*\d/i.test(b.s); b.num = b.lab || (/^\W{0,2}\d/.test(b.s) && !/[a-z]{4}/i.test(b.s)); });
    /* Rows: start from the numbers, then bring in the words beside them */
    const R = []; const near = (b, tol) => { let best = null; for (const r of R) { const nb = r.b.filter(z => z.num), near = (nb.length ? nb : r.b).reduce((m, z) => Math.abs(z.x - b.x) < Math.abs(m.x - b.x) ? z : m), d = Math.abs(r.v - b.v) * .5 + Math.abs(near.v - b.v) * .5; if (d < tol && (!best || d < best.d)) best = { r, d }; } return best; };
    const add = (r, b) => { r.b.push(b); const n = r.b.filter(z => z.num); r.v = med((n.length ? n : r.b).map(z => z.v)); };
    B.filter(b => b.num).sort((a, b) => a.v - b.v).forEach(b => { const n = near(b, Math.min(b.h, H * 1.3) * .5); if (n && !n.r.b.some(z => Math.min(z.r, b.r) - Math.max(z.l, b.l) > Math.min(z.w, b.w) * .4)) add(n.r, b); else R.push({ v: b.v, b: [b] }); });
    const gap = (() => { const v = R.map(r => r.v).sort((a, b) => a - b), g = v.slice(1).map((x, i) => x - v[i]).filter(x => x > H * .5); return med(g) || H * 1.5; })();
    B.filter(b => !b.num).sort((a, b) => b.h - a.h).forEach(b => { const n = near(b, Math.max(H * .5, Math.min(gap * .46, H * .95))); /* Words directly under other words are a new line, not the same one */ const under = n && n.d > Math.min(b.h, H) * .45 && n.r.b.some(z => (z.lab || !n.r.b.some(q => q.num)) && Math.min(z.r, b.r) - Math.max(z.l, b.l) > Math.min(z.w, b.w) * .4); if (n && !under) add(n.r, b); else R.push({ v: b.v, b: [b] }); });
    R.sort((a, b) => a.v - b.v);
    /* Columns that hold older results are left out */
    let cols = null; const out = [];
    for (const r of R) {
      const hits = r.b.map(b => [b, HEAD.find(h => h[1].test(b.s))?.[0]]).filter(h => h[1]); if (hits.length >= 3 && !r.b.some(b => b.num && /^\d+([.,]\d+)?$/.test(b.s)) && hits.some(h => h[1] === 'val' || h[1] === 'ref')) { cols = hits.map(h => ({ x: h[0].x, l: h[0].l, r: h[0].r, k: h[1] })); }
      let L = [...r.b].sort((a, b) => a.l - b.l);
      if (cols && cols.some(c => c.k === 'prev')) L = L.filter(b => { const c = cols.reduce((m, z) => Math.abs(z.x - b.x) < Math.abs(m.x - b.x) ? z : m); return c.k !== 'prev' || !/^\d+([.,]\d+)?\s*[HL*]?$/.test(b.s) || b === L.find(z => z.num); });
      /* Two pieces stacked in one cell: a wrapped name is joined, a method note is dropped */
      const f = L.findIndex(b => b.num), Z = f > 0 ? L.slice(0, f) : []; if (Z.length > 1) {
        const U = [...Z].sort((a, b) => a.v - b.v), whole = [U, Z].map(x => x.filter(b => !/^me\w{2,4}d\b/i.test(b.s)).map(b => b.s).join(' ')).find(x => RX.keyOf(x)), top = Z.find(b => RX.keyOf(b.s)) || [...Z].filter(b => /[a-z]{2}/i.test(b.s) && !/^me\w{2,4}d\b/i.test(b.s)).sort((a, b) => b.h - a.h || a.v - b.v)[0];
        const J = U.filter(b => !/^me\w{2,4}d\b/i.test(b.s) && b.h > (top ? top.h : 0) * .78), join = J.map(b => b.s).join(' ');
        if (!whole && top && !RX.keyOf(top.s) && J.length > 1) L = [{ ...top, s: join, l: Math.min(...J.map(b => b.l)) }, ...L.slice(f)]; else if (whole && !(top && RX.keyOf(top.s))) L = [{ ...Z[0], s: whole }, ...L.slice(f)]; else if (top) L = [...Z.filter(b => b === top || (Math.abs(b.v - top.v) < H * .3 && b.h > top.h * .72)), ...L.slice(f)];
      }
      /* A range whose dash was too faint to see: two numbers almost touching, the second larger */
      const M = []; for (const b of L) { const o = M[M.length - 1], pl = x => /^\d+([.,]\d+)?$/.test(x), n = x => parseFloat(x.replace(',', '.')); if (o && M.some(m => m !== o && m.num) && pl(o.s) && pl(b.s) && b.l - o.r < H * 1.6 && n(o.s) < n(b.s)) { M[M.length - 1] = { ...o, s: o.s + ' - ' + b.s, r: b.r, w: b.r - o.l }; continue; } M.push(b); }
      /* One wrong letter in a long test name, or a percent sign read as 96 */
      if (M[0] && !RX.keyOf(M[0].s) && M[0].s.length > 7) { const z = M[0].s.toLowerCase(), c = [...new Set(Object.keys(RX.AL).filter(a => Math.abs(a.length - z.length) < 2 && a.length > 7 && dist(a, z) === 1).map(a => RX.AL[a]))]; if (c.length === 1) M[0].s = RX.C[c[0]][0]; }
      const key = M[0] && RX.keyOf(M[0].s); if (key && RX.C[key][2]['%'] != null) M.forEach((b, i) => { if (i > 1 && /^\W?(9?6|9%|0\/0)$/.test(b.s) && b.w < b.h * 1.4) b.s = '%'; }); if (key === 'mcv') M.forEach(b => b.s = b.s.replace(/(\.\d|\d{2})L$/, '$1 fL'));
      /* 11.010^3/uL is the number 11.0 followed by the unit 10^3/uL */
      const cut = x => x.replace(/(\d)\s*([x×*]\s?)?10\s?[\^*°]?\s?(3|6|9|12)\s?\/\s?([uµ]?L)\b/gi, '$1 10^$3/$4').replace(/(\d)(?=(?:[a-zµ]{1,5}\/|fL\b|pg\b|%))/gi, '$1 ').replace(/([a-z])(?=\()/gi, '$1 ');
      const T = M.map(b => cut(b.s).split(' ').map(w => /[a-z%]/i.test(w) ? unit(w) : w).join(' ')); if (!T.length) continue;
      const nb = M.filter(b => /\d/.test(b.s)); out.push({ t: T.join('  '), ok: nb.length ? Math.min(...nb.map(b => b.ok)) : 1, alts: nb.filter(b => b.ok < .7).flatMap(b => b.alts.map(a => [b.s, a])), l: Math.min(...r.b.map(b => b.l)), r: Math.max(...r.b.map(b => b.r)), h: med(M.map(b => b.h)), a: M[0], z: M[M.length - 1] });
    }
    return out;
  };
}
