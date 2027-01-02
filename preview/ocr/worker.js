/* Reads a photo of a report on this device. Finds each piece of text, then reads it with two separate
   networks (PaddleOCR PP-OCRv6 and PP-OCRv4 English, Apache 2.0). Where the two disagree on a number it is read again several ways. */
importScripts('../../vendor/ort.wasm.min.js');
ort.env.wasm.wasmPaths = new URL('../../vendor/', self.location.href).href; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
let det, A, B, CH;
const say = (t, d) => postMessage({ t, ...d });
const load = async () => {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error('load ' + u); return r; }, buf = async u => new Uint8Array(await (await get(u)).arrayBuffer());
  const o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  const [d, a, b, c] = await Promise.all([buf('../../vendor/ocr-det.onnx'), buf('../../vendor/ocr-a.onnx'), buf('../../vendor/ocr-b.onnx'), get('chars.json').then(r => r.json())]);
  det = await ort.InferenceSession.create(d, o); A = await ort.InferenceSession.create(a, o); B = await ort.InferenceSession.create(b, o); CH = c;
};
/* im: {w,h,d} RGBA */
const half = im => { const w = im.w >> 1, h = im.h >> 1, d = new Uint8ClampedArray(w * h * 4), s = im.d, W = im.w * 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * W + x * 8, o = (y * w + x) * 4; for (let c = 0; c < 3; c++) d[o + c] = (s[i + c] + s[i + 4 + c] + s[i + W + c] + s[i + W + 4 + c] + 2) >> 2; d[o + 3] = 255; } return { w, h, d }; };
const turn = (im, q) => { if (!q) return im; const { w, h, d } = im, W = q % 2 ? h : w, H = q % 2 ? w : h, s = new Uint32Array(d.buffer, d.byteOffset, w * h), o = new Uint32Array(W * H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = q === 1 ? h - 1 - y : q === 2 ? w - 1 - x : y, Y = q === 1 ? x : q === 2 ? h - 1 - y : w - 1 - x; o[Y * W + X] = s[y * w + x]; } return { w: W, h: H, d: new Uint8ClampedArray(o.buffer) }; };
const samp = (im, x, y, o, i, st, mul, sub) => { x = x < 0 ? 0 : x > im.w - 1.001 ? im.w - 1.001 : x; y = y < 0 ? 0 : y > im.h - 1.001 ? im.h - 1.001 : y; const X = x | 0, Y = y | 0, fx = x - X, fy = y - Y, p = (Y * im.w + X) * 4, q = p + im.w * 4, d = im.d, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, e = fx * fy; for (let k = 0; k < 3; k++) o[i + k * st] = (d[p + 2 - k] * a + d[p + 6 - k] * b + d[q + 2 - k] * c + d[q + 6 - k] * e) * mul[k] - sub[k]; };
const DM = [1 / 255 / .229, 1 / 255 / .224, 1 / 255 / .225], DS = [.485 / .229, .456 / .224, .406 / .225], RM = [1 / 127.5, 1 / 127.5, 1 / 127.5], RS = [1, 1, 1];
const find = async (pyr, L) => {
  const im = pyr[0], k = Math.min(3, L / Math.max(im.w, im.h)), W = Math.max(32, Math.round(im.w * k / 32) * 32), H = Math.max(32, Math.round(im.h * k / 32) * 32); let l = 0; while (l < pyr.length - 1 && pyr[l + 1].w >= W) l++;
  const s = pyr[l], N = W * H, x = new Float32Array(3 * N); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) samp(s, (i + .5) * s.w / W - .5, (j + .5) * s.h / H - .5, x, j * W + i, N, DM, DS);
  const r = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, H, W]) }), p = r[det.outputNames[0]].data, seen = new Uint8Array(N), st = new Int32Array(N), out = [], sx = im.w / W, sy = im.h / H;
  for (let i0 = 0; i0 < N; i0++) {
    if (seen[i0] || p[i0] < .2) continue; let n = 0, m = 0, sum = 0; st[n++] = i0; seen[i0] = 1; const lo = {}, hi = {};
    while (m < n) { const q = st[m++], X = q % W, Y = (q - X) / W; sum += p[q]; if (!(lo[Y] <= X)) lo[Y] = X; if (!(hi[Y] >= X)) hi[Y] = X; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const a = X + dx, b = Y + dy; if (a < 0 || b < 0 || a >= W || b >= H) continue; const z = b * W + a; if (!seen[z] && p[z] >= .2) { seen[z] = 1; st[n++] = z; } } }
    if (n < 12 || sum / n < .4) continue;
    const P = []; for (const Y in lo) { P.push([lo[Y] * sx, Y * sy], [(hi[Y] + 1) * sx, Y * sy], [lo[Y] * sx, (+Y + 1) * sy], [(hi[Y] + 1) * sx, (+Y + 1) * sy]); }
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), hull = [];
    for (const z of [P, P.slice().reverse()]) { const s0 = hull.length; for (const q of z) { while (hull.length >= s0 + 2 && cr(hull[hull.length - 2], hull[hull.length - 1], q) <= 0) hull.pop(); hull.push(q); } hull.pop(); }
    let best = null; for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s2 = Math.sin(t); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of hull) { const u = q[0] * c + q[1] * s2, v = -q[0] * s2 + q[1] * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; } const ar = (u1 - u0) * (v1 - v0); if (!best || ar < best.ar) best = { ar, t, u0, u1, v0, v1 }; }
    let { t, u0, u1, v0, v1 } = best, w = u1 - u0, h = v1 - v0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; const cx = cu * Math.cos(t) - cv * Math.sin(t), cy = cu * Math.sin(t) + cv * Math.cos(t); if (Math.min(w, h) < 3) continue;
    const g = w * h * 1.4 / (2 * (w + h)); w += 2 * g; h += 2 * g; while (t > Math.PI / 4) { t -= Math.PI / 2; [w, h] = [h, w]; } while (t < -Math.PI / 4) { t += Math.PI / 2; [w, h] = [h, w]; }
    out.push({ x: cx, y: cy, w, h, t });
  }
  return out;
};
/* Straightens one piece of text to 48 px high. o: small changes used for re-reading. */
const crop = (pyr, b, o = {}) => {
  const h = b.h * (o.pad || 1), w = b.w + (h - b.h), H = 48, W = Math.max(24, Math.min(2400, Math.round(H * w / h * (o.sx || 1)))), s = h / H; let l = 0; while (l < pyr.length - 1 && s / 2 ** l >= 2) l++; const im = pyr[l], k = 2 ** l, c = Math.cos(b.t), n = Math.sin(b.t), x = new Float32Array(3 * H * W), st = H * W;
  for (let j = 0; j < H; j++) { const v = ((j + .5) / H - .5 + (o.dy || 0)) * h; for (let i = 0; i < W; i++) { const u = ((i + .5) / W - .5) * w; samp(im, (b.x + u * c - v * n) / k - .5, (b.y + u * n + v * c) / k - .5, x, j * W + i, st, RM, RS); } }
  if (o.con) for (let q = 0; q < 3; q++) { const a = x.subarray(q * st, q * st + st), z = Float32Array.from(a).sort(), lo = z[(st * .03) | 0], hi = z[(st * .9) | 0], d = Math.max(.15, hi - lo); for (let i = 0; i < st; i++) a[i] = Math.max(-1, Math.min(1, (a[i] - lo) / d * 2 - 1)); }
  if (o.sharp) for (let q = 0; q < 3; q++) { const a = x.subarray(q * st, q * st + st), z = Float32Array.from(a); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const p = j * W + i; a[p] = Math.max(-1, Math.min(1, z[p] * 2.2 - (z[p - 1] + z[p + 1] + z[p - W] + z[p + W]) * .3)); } }
  return { x, W };
};
const read = async (m, ch, c) => {
  const r = await m.run({ [m.inputNames[0]]: new ort.Tensor('float32', c.x, [1, 3, 48, c.W]) }), o = r[m.outputNames[0]], [, T, K] = o.dims, d = o.data; let t = '', cf = [], last = 0;
  for (let i = 0; i < T; i++) { const b = i * K; let mx = d[b], id = 0, ch1 = ''; for (const e of ch) if (d[b + e[0]] > mx) { mx = d[b + e[0]]; id = e[0]; ch1 = e[1]; } if (id && id !== last) { t += ch1; cf.push(mx); } last = id; }
  return { t: t.trim(), c: cf.length ? cf.reduce((a, b) => a + b, 0) / cf.length : 0, lo: cf.length ? Math.min(...cf) : 0 };
};
/* 2.54.5 or 2.5.4.5 is a range whose dash was lost: 2.5 - 4.5 */
const dash = t => t.replace(/(?<![\d.])(\d+)\.(\d+)\.?(\d*)\.(\d+)(?![\d.])/g, m => { const p = m.split('.'); if (p.length === 4) return +(p[0] + '.' + p[1]) < +(p[2] + '.' + p[3]) ? p[0] + '.' + p[1] + ' - ' + p[2] + '.' + p[3] : m; const n = p[2].length, a = p[0] + '.' + p[1].slice(0, n), b = p[1].slice(n) + '.' + p[2]; return p.length === 3 && p[1].length > n && +a < +b ? a + ' - ' + b : m; });
const fix = t => dash(fix0(t)), fix0 = t => t.replace(/[–—]/g, '-').replace(/μ/g, 'µ').replace(/(\d)\s*([.,])\s+(?=\d)/g, '$1$2').replace(/(\d)\s+([.,])(?=\d)/g, '$1$2').replace(/(?<=\d[.,]?)[oO](?=[\d.,\s]|$)/g, '0').replace(/(?<![A-Za-z])[oO](?=[.,]\d)/g, '0').replace(/(?<=\d[.,]?)[lI|](?=[\d.,\s-]|$)/g, '1').replace(/(?<![A-Za-z])[lI|](?=[.,]?\d)/g, '1').replace(/(\d)\s*[-~]\s*(?=[\d.])/g, '$1 - ').replace(/\s+/g, ' ');
/* What must agree: every digit, separator and sign. */
const key = t => fix(t).replace(/[^\d.,<>≤≥-]/g, ' ').replace(/[<>≤≥]\s*(?=\d)/g, m => m.trim()).split(/\s+/).filter(x => /\d/.test(x)).map(x => x.replace(/^[.,-]+|[.,-]+$/g, '')).join(' ');
const same = (x, y) => { const n = t => key(t).replace(/(\d),(?=\d{1,2}(?![\d,]))/g, '$1.'); return n(x) === n(y); };
const TRY = [{ con: 1 }, { pad: 1.12 }, { sx: 1.18 }, { con: 1, sx: 1.12, pad: .94 }, { sharp: 1 }];
const page = async (im, say) => {
  const pyr = i => { const p = [i]; while (Math.max(p[p.length - 1].w, p[p.length - 1].h) > 900) p.push(half(p[p.length - 1])); return p; };
  const L = Math.max(960, Math.min(1728, Math.max(im.w, im.h))); let P = pyr(im), F = await find(P, L);
  /* Sideways or upside-down photos */
  const tall = F.filter(b => b.h > b.w * 1.6).length > F.length * .5; if (tall) { P = pyr(turn(im, 1)); F = await find(P, L); }
  const up = async (p, f) => { let s = 0, n = 0; for (const b of f.filter(b => b.w > b.h * 2).sort((a, c) => c.w - a.w).slice(0, 8)) { s += (await read(A, CH.a, crop(p, b))).c; n++; } return n ? s / n : 0; };
  const s0 = await up(P, F); if (s0 < .86) { const P2 = pyr(turn(P[0], 2)), F2 = await find(P2, L); if (await up(P2, F2) > s0 + .04) { P = P2; F = F2; } }
  const out = []; let i = 0;
  for (const b of F) {
    say(i++ / F.length); const a = await read(A, CH.a, crop(P, b)); if (!a.t) continue; let t = fix(a.t), ok = 1, alts = [];
    if (/\d/.test(a.t) || /^\W*[<>oOlI|.,]+\W*$/.test(a.t)) {
      const V = [a, await read(B, CH.b, crop(P, b))];
      if (key(V[0].t) !== key(V[1].t) || Math.min(V[0].lo, V[1].lo) < .45) for (const o of TRY) { const c = crop(P, b, o); V.push(await read(A, CH.a, c), await read(B, CH.b, c)); }
      const S = {}; for (const v of V) { const k = key(v.t).replace(/(\d),(?=\d{1,2}(?![\d,]))/g, '$1.'); if (!k) continue; (S[k] = S[k] || { w: 0, v: [] }).w += v.c * v.c * (.5 + v.lo / 2); S[k].v.push(v); }
      const R = Object.entries(S).sort((x, y) => y[1].w - x[1].w); if (R.length) { const tot = R.reduce((z, r) => z + r[1].w, 0), v = R[0][1].v; t = fix((v.filter(z => V.indexOf(z) % 2 === 0).sort((x, y) => y.c - x.c)[0] || v[0]).t); ok = R[0][1].w / tot; alts = R.slice(1, 4).filter(r => r[1].w / tot > .12).map(r => fix(r[1].v[0].t)); }
    }
    alts = alts.filter(x => !same(x, t)); if (!alts.length && ok < .7) ok = .8;
    /* One reader often misses a faint dash or < sign. If another saw it between the same digits, it is there. */
    if (alts.length) { const D = x => x.replace(/[^\d]/g, ''), all = [t, ...alts], good = all.filter(x => D(x) === D(t) && /^[^\d<>≤≥]*(?:[<>≤≥]\s*\d[\d,]*\.?\d*|\d[\d,]*[.]?\d*\s*-\s*\d[\d,]*[.]?\d*)\W*$/.test(x)); if (good.length && !/\d\s*-\s*\d|[<>≤≥]/.test(t)) { alts = all.filter(x => x !== good[0] && D(x) !== D(t)); t = good[0]; if (!alts.length) ok = 1; } else if (alts.every(x => D(x) === D(t) && key(x).replace(/[-<>≤≥ ]/g, '') === key(t).replace(/[-<>≤≥ ]/g, ''))) { alts = []; ok = 1; } }
    if (/^\W?[069]?\s?[%69]$/.test(t) && [t, a.t, ...alts].some(x => /%/.test(x)) && b.w < b.h * 1.5) { t = '%'; ok = 1; alts = []; }
    out.push({ ...b, s: t, c: a.c, ok, alts });
  }
  return { w: P[0].w, h: P[0].h, B: out, im: P[0] };
};
onmessage = async e => {
  try {
    if (e.data.t === 'load') { await load(); return say('ready'); }
    const r = await page({ w: e.data.w, h: e.data.h, d: new Uint8ClampedArray(e.data.b) }, k => say('step', { k })); const b = r.im.d.buffer; postMessage({ t: 'page', w: r.w, h: r.h, B: r.B, b }, [b]);
  } catch (x) { say('err', { m: String(x && x.message || x) }); }
};
