/* Medicines, missing tests, real-change limits, hospital-record files. Pure logic, no DOM. */
{
  const B = 'can cause slow bleeding from the gut, which lowers it';
  /* name, other names, effects: [test key, direction seen, reason] ; tests usually watched */
  const MED = [
    ['Metformin', 'glucophage|janumet|jentadueto', [['b12', 'low', 'long-term use can reduce B12 absorption']], ['b12', 'egfr']],
    ['Statin', 'atorvastatin|lipitor|rosuvastatin|crestor|simvastatin|zocor|pravastatin|lovastatin|pitavastatin', [['alt', 'high', 'can raise liver enzymes, usually mildly'], ['ast', 'high', 'can raise liver enzymes, usually mildly'], ['ck', 'high', 'can raise this muscle enzyme'], ['ldl', 'low', 'this is the intended effect']], ['ldl', 'alt']],
    ['ACE inhibitor', 'lisinopril|enalapril|ramipril|benazepril|captopril|perindopril|quinapril', [['k', 'high', 'reduces potassium loss'], ['crea', 'high', 'a small rise is common after starting']], ['k', 'crea']],
    ['ARB', 'losartan|valsartan|telmisartan|olmesartan|irbesartan|candesartan|entresto', [['k', 'high', 'reduces potassium loss'], ['crea', 'high', 'a small rise is common after starting']], ['k', 'crea']],
    ['Spironolactone', 'aldactone|eplerenone', [['k', 'high', 'holds on to potassium'], ['na', 'low', 'increases sodium loss']], ['k', 'crea']],
    ['Thiazide water pill', 'hydrochlorothiazide|hctz|chlorthalidone|indapamide|metolazone', [['k', 'low', 'increases potassium loss'], ['na', 'low', 'increases sodium loss'], ['uric', 'high', 'reduces uric acid clearance'], ['ca', 'high', 'reduces calcium loss'], ['gluf', 'high', 'can raise sugar slightly'], ['mg', 'low', 'increases magnesium loss']], ['k', 'na', 'crea']],
    ['Loop water pill', 'furosemide|lasix|torsemide|bumetanide', [['k', 'low', 'increases potassium loss'], ['mg', 'low', 'increases magnesium loss'], ['uric', 'high', 'reduces uric acid clearance'], ['na', 'low', 'increases sodium loss']], ['k', 'mg', 'crea']],
    ['Trimethoprim', 'bactrim|septra|cotrimoxazole|co-trimoxazole|sulfamethoxazole', [['k', 'high', 'reduces potassium loss'], ['crea', 'high', 'blocks creatinine secretion, so it can rise without loss of filtering'], ['egfr', 'low', 'blocks creatinine secretion, so the estimate can fall without loss of filtering']], ['k']],
    ['Acid reducer (PPI)', 'omeprazole|prilosec|esomeprazole|nexium|pantoprazole|protonix|lansoprazole|rabeprazole|dexlansoprazole', [['mg', 'low', 'long-term use can lower it'], ['b12', 'low', 'less stomach acid means less B12 absorbed'], ['ferr', 'low', 'less stomach acid means less iron absorbed'], ['iron', 'low', 'less stomach acid means less iron absorbed']], []],
    ['NSAID painkiller', 'ibuprofen|advil|motrin|naproxen|aleve|diclofenac|meloxicam|celecoxib|indomethacin', [['crea', 'high', 'can reduce kidney blood flow'], ['egfr', 'low', 'can reduce kidney blood flow'], ['k', 'high', 'can reduce potassium loss'], ['hgb', 'low', B], ['ferr', 'low', B]], []],
    ['Aspirin', 'ecotrin|asa', [['hgb', 'low', B], ['ferr', 'low', B]], []],
    ['Clopidogrel', 'plavix|ticagrelor|brilinta|prasugrel', [['hgb', 'low', B], ['ferr', 'low', B]], []],
    ['Blood thinner (DOAC)', 'apixaban|eliquis|rivaroxaban|xarelto|dabigatran|pradaxa|edoxaban', [['hgb', 'low', B], ['ferr', 'low', B]], ['hgb', 'crea']],
    ['Warfarin', 'coumadin|jantoven', [['inr', 'high', 'this is the intended effect, within your target'], ['hgb', 'low', B], ['ferr', 'low', B]], ['inr', 'hgb']],
    ['Steroid tablets', 'prednisone|prednisolone|dexamethasone|methylprednisolone|hydrocortisone', [['gluf', 'high', 'raises blood sugar'], ['glu', 'high', 'raises blood sugar'], ['a1c', 'high', 'raises blood sugar'], ['wbc', 'high', 'moves white cells into the blood'], ['neut', 'high', 'moves white cells into the blood'], ['k', 'low', 'increases potassium loss']], []],
    ['Levothyroxine', 'synthroid|levoxyl|euthyrox|eltroxin|thyroxine', [['tsh', 'low', 'can mean the dose is more than needed'], ['tsh', 'high', 'can mean the dose is too small, missed, or taken with food, iron or calcium'], ['ft4', 'high', 'can mean the dose is more than needed, or the tablet was taken just before the test']], ['tsh']],
    ['Biotin', 'vitamin b7|hair skin nails|hair vitamins', [['tsh', 'low', 'high doses can make the test read falsely low'], ['ft4', 'high', 'high doses can make the test read falsely high'], ['ft3', 'high', 'high doses can make the test read falsely high'], ['ferr', 'low', 'high doses can make some tests read falsely low'], ['trop', 'in', 'high doses can hide a raised result on some tests, so tell the care team']], []],
    ['Lithium', 'lithobid', [['tsh', 'high', 'can slow the thyroid'], ['ca', 'high', 'can raise calcium'], ['crea', 'high', 'can affect the kidneys over time']], ['tsh', 'crea', 'ca']],
    ['Amiodarone', 'pacerone', [['tsh', 'high', 'can slow the thyroid'], ['tsh', 'low', 'can overstimulate the thyroid'], ['alt', 'high', 'can irritate the liver']], ['tsh', 'alt']],
    ['SSRI or SNRI antidepressant', 'sertraline|zoloft|escitalopram|lexapro|citalopram|celexa|fluoxetine|prozac|paroxetine|venlafaxine|duloxetine|cymbalta', [['na', 'low', 'can make the body hold water, mostly in older adults']], []],
    ['Carbamazepine', 'tegretol|oxcarbazepine|trileptal', [['na', 'low', 'can make the body hold water'], ['wbc', 'low', 'can lower white cells'], ['alt', 'high', 'can raise liver enzymes']], ['na', 'wbc', 'alt']],
    ['Valproate', 'depakote|valproic acid|divalproex', [['plt', 'low', 'can lower platelets'], ['alt', 'high', 'can raise liver enzymes']], ['plt', 'alt']],
    ['Methotrexate', 'trexall', [['alt', 'high', 'can irritate the liver'], ['wbc', 'low', 'can slow the bone marrow'], ['plt', 'low', 'can slow the bone marrow'], ['hgb', 'low', 'can slow the bone marrow'], ['mcv', 'high', 'blocks folate']], ['alt', 'wbc', 'plt', 'crea']],
    ['SGLT2 inhibitor', 'empagliflozin|jardiance|dapagliflozin|farxiga|canagliflozin|invokana', [['crea', 'high', 'a small early rise is expected'], ['hct', 'high', 'can raise it slightly'], ['hgb', 'high', 'can raise it slightly']], ['crea']],
    ['GLP-1 medicine', 'semaglutide|ozempic|wegovy|rybelsus|liraglutide|victoza|dulaglutide|trulicity|tirzepatide|mounjaro|zepbound', [['lip', 'high', 'can raise lipase; belly pain with it needs a doctor']], []],
    ['Sulfonylurea', 'glipizide|glimepiride|glyburide|gliclazide|glibenclamide', [['glu', 'low', 'can push sugar too low'], ['gluf', 'low', 'can push sugar too low']], ['a1c']],
    ['Insulin', 'lantus|glargine|humalog|novolog|lispro|aspart|tresiba|degludec', [['glu', 'low', 'can push sugar too low'], ['gluf', 'low', 'can push sugar too low'], ['k', 'low', 'moves potassium into cells']], ['a1c']],
    ['Iron tablets', 'ferrous sulfate|ferrous gluconate|ferrous fumarate|iron supplement', [['iron', 'high', 'rises for hours after a tablet'], ['ferr', 'high', 'refills stores']], ['ferr', 'hgb']],
    ['Vitamin D', 'cholecalciferol|ergocalciferol|vitamin d3|vitamin d2', [['ca', 'high', 'too much can raise calcium'], ['vitd', 'high', 'reflects the supplement']], []],
    ['Calcium tablets', 'calcium carbonate|calcium citrate|tums', [['ca', 'high', 'can raise calcium']], []],
    ['Creatine', 'creatine monohydrate', [['crea', 'high', 'turns into creatinine, so it can rise without loss of filtering'], ['egfr', 'low', 'turns into creatinine, so the estimate can fall without loss of filtering']], []],
    ['Fenofibrate', 'tricor|fenofibric acid', [['crea', 'high', 'can raise it reversibly'], ['alt', 'high', 'can raise liver enzymes'], ['tg', 'low', 'this is the intended effect']], ['crea', 'alt']],
    ['Acetaminophen', 'tylenol|paracetamol|panadol|dolo|crocin', [['alt', 'high', 'high or repeated doses can harm the liver'], ['ast', 'high', 'high or repeated doses can harm the liver']], []],
    ['Estrogen or combined pill', 'birth control|oral contraceptive|estradiol|ethinyl', [['tg', 'high', 'can raise triglycerides'], ['tibc', 'high', 'raises the iron carrier protein']], []],
    ['Isotretinoin', 'accutane|absorica|claravis', [['tg', 'high', 'can raise triglycerides'], ['alt', 'high', 'can raise liver enzymes']], ['tg', 'alt']],
    ['Atypical antipsychotic', 'olanzapine|zyprexa|quetiapine|seroquel|risperidone|clozapine', [['gluf', 'high', 'can raise sugar'], ['a1c', 'high', 'can raise sugar'], ['tg', 'high', 'can raise triglycerides'], ['ldl', 'high', 'can raise cholesterol']], ['a1c', 'tg']],
    ['Calcineurin inhibitor', 'tacrolimus|cyclosporine|prograf', [['k', 'high', 'reduces potassium loss'], ['crea', 'high', 'can strain the kidneys'], ['mg', 'low', 'increases magnesium loss']], ['k', 'crea', 'mg']],
    ['Heparin', 'enoxaparin|lovenox', [['plt', 'low', 'can lower platelets; this needs prompt review'], ['k', 'high', 'can raise potassium']], ['plt']],
    ['Allopurinol', 'zyloprim|febuxostat', [['uric', 'low', 'this is the intended effect'], ['alt', 'high', 'can raise liver enzymes']], ['uric']]
  ];
  const nm = s => String(s || '').toLowerCase().replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim();
  const med = s => { const q = ' ' + nm(s) + ' '; return MED.find(m => [m[0], ...m[1].split('|')].some(a => q.includes(' ' + nm(a) + ' '))) || null; };
  const medCheck = (meds, R) => meds.map(m => {
    const d = med(m.n), g = RX.pick(R), any = k => R.find(o => o.k === k); if (!d) return { m, d: null, hits: [], miss: [] };
    return { m, d, hits: d[2].filter(e => any(e[0]) && any(e[0]).st === e[1]).map(e => ({ o: any(e[0]), why: e[2] })), miss: d[3].filter(k => !any(k) && !(k === 'egfr' && any('crea')) && !(k === 'gluf' && any('glu'))).map(k => RX.C[k][0]) };
  });
  /* Tests that would settle an open question */
  const gaps = (R, rep) => {
    if (rep.age !== '' && rep.age != null && +rep.age < 18) return [];
    const h = k => R.some(o => o.k === k), s = k => RX.pick(R)(k)?.st, c = k => RX.pick(R)(k)?.c, G = [], add = (t, w, p) => G.push({ t, w, p }), off = k => s(k) === 'high' || s(k) === 'low';
    if (off('tsh') && !h('ft4')) add('Free T4', 'Classifies an abnormal TSH as subclinical or overt.', 'shows how much the thyroid is really affected');
    if (s('hgb') === 'low' && !h('ferr')) add('Ferritin', 'First step in working up low hemoglobin.', 'checks your iron stores');
    if (s('hgb') === 'low' && !h('b12') && s('mcv') !== 'low') add('Vitamin B12 and folate', 'Low hemoglobin without small cells.', 'checks another common cause of anemia');
    if (s('hgb') === 'low' && h('ferr') && s('ferr') !== 'low' && !h('tsat') && !(h('iron') && h('tibc'))) add('Transferrin saturation and CRP', 'Ferritin can look adequate when inflammation is present.', 'shows whether inflammation is hiding low iron');
    if (s('hgb') === 'low' && s('mcv') === 'low' && h('ferr') && s('ferr') !== 'low') add('Hemoglobin electrophoresis', 'Small cells with adequate ferritin: consider thalassemia trait.', 'checks for an inherited blood trait');
    if (c('b12') >= 200 && c('b12') < 300) add('Methylmalonic acid', 'B12 between 200 and 300 pg/mL is borderline.', 'shows whether a borderline B12 is truly low');
    const a = c('a1c'), f = c('gluf'); if (a >= 5.7 && !h('gluf') && !h('glu')) add('Fasting glucose', 'Second test to support A1c.', 'double-checks the sugar result'); if (f >= 100 && !h('a1c')) add('A1c', 'Second test to support fasting glucose.', 'shows your average sugar');
    if ((a >= 6.5 || f >= 126) && !h('uacr')) add('Urine albumin/creatinine', 'Kidney screening once diabetes is confirmed.', 'checks the kidneys for early strain');
    const e = c('egfr') ?? (c('crea') && +rep.age >= 18 && rep.sex ? RX.egfr(c('crea'), +rep.age, rep.sex === 'F') : null); if (e != null && e < 60 && !h('uacr')) add('Urine albumin/creatinine', 'Needed with eGFR to stage kidney risk.', 'shows how the kidneys are coping');
    if ((s('ldl') === 'high' || s('tc') === 'high') && !h('lpa')) add('Lipoprotein(a), once', 'Advised once in adulthood by the 2026 ACC/AHA guideline.', 'an inherited heart risk, tested once in life');
    if (s('alt') === 'high' || s('ast') === 'high') { if (!h('plt')) add('Platelets', 'Needed for FIB-4.', 'helps judge liver scarring risk'); add('Hepatitis B and C, if not done before', 'Part of the usual first work-up of raised enzymes.', 'rules out a treatable liver infection'); }
    if (s('alp') === 'high' && !h('ggt')) add('GGT', 'Separates liver from bone as the source of ALP.', 'shows if the result comes from liver or bone');
    if (off('ca') && !h('alb')) add('Albumin or ionized calcium', 'Total calcium depends on albumin.', 'shows the true calcium level'); if (s('ca') === 'high') add('Parathyroid hormone', 'First step in raised calcium once confirmed.', 'checks the glands that control calcium');
    if (s('k') === 'low' && !h('mg')) add('Magnesium', 'Low magnesium keeps potassium low.', 'a common hidden reason for low potassium');
    if (s('na') === 'low') add('Serum and urine osmolality, urine sodium', 'Classifies low sodium.', 'shows why sodium is low');
    if (s('plt') === 'low') add('Repeat count with blood smear', 'Excludes clumping.', 'makes sure the count is real');
    if (s('vitd') === 'low' && !h('ca')) add('Calcium', 'Baseline before replacing vitamin D.', 'checks calcium before supplements');
    return G;
  };
  /* Smallest % change unlikely to be chance (95%): Carobene et al., Biochimica Clinica 2023, one hospital's analysers.
     Glucose uses 15.2, recomputed from its own CVs. Ferritin: CVI 12.9% (Westgard/Bio-Rad) with an assumed 5% lab CV. */
  const RCV = { hgb: 5.9, hct: 8.3, rbc: 5.6, wbc: 31.2, plt: 20.5, gluf: 15.2, tc: 15.4, ldl: 25.9, hdl: 19.2, tg: 55.1, alt: 28, ast: 28.6, alp: 20.2, ggt: 26.5, bili: 59.5, alb: 8.9, crea: 14, bun: 39.9, uric: 23.7, na: 2.7, k: 11.4, cl: 11.4, ca: 9.7, mg: 11.5, phos: 24, tsh: 53.2, ft4: 18.2, ferr: 38.3 };
  const change = (k, a, b, ca, cb) => { if (!k || !a) return null; const p = (b - a) / Math.abs(a) * 100; if (k === 'a1c' && ca != null && cb != null) { const d = Math.abs(cb - ca); return { p, real: d >= .5 - 1e-9, lim: '0.5 points' }; } return RCV[k] ? { p, real: Math.abs(p) > RCV[k], lim: RCV[k] + '%' } : { p, real: null, lim: '' }; };
  /* Hospital record export (FHIR R4 JSON) */
  const fhir = j => {
    const all = []; const walk = x => { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== 'object') return; if (x.resourceType === 'Bundle') return (x.entry || []).forEach(e => walk(e.resource)); if (x.resourceType) { all.push(x); (x.contained || []).forEach(walk); } }; walk(j);
    const pt = all.find(r => r.resourceType === 'Patient'), D = {}, txt = c => c?.text || c?.coding?.find(x => x.display)?.display || '', q = v => v == null ? '' : String(v);
    const one = (o, r) => { const v = o.valueQuantity, val = v ? (v.comparator || '') + q(v.value) : o.valueString ?? (txt(o.valueCodeableConcept) || q(o.valueInteger)); if (val === '' || val == null) return; const rr = (o.referenceRange || []).find(z => !z.type || /normal/i.test(JSON.stringify(z.type))) || {}, lo = rr.low?.value, hi = rr.high?.value; const rng = lo != null && hi != null ? lo + '-' + hi : hi != null ? '<=' + hi : lo != null ? '>=' + lo : rr.text || ''; const ic = o.interpretation?.[0]?.coding?.[0]?.code || o.interpretation?.[0]?.text || ''; const f = /^(HH|LL|H|L|A|AA)$/i.test(ic) ? ic : ''; const sp = txt(r.specimen && r.specimen.display ? { text: r.specimen.display } : null) || ''; const n = txt(o.code); const date = (r.effectiveDateTime || r.effectivePeriod?.start || r.issued || '').slice(0, 10); (D[date] = D[date] || []).push({ n, v: q(val), u: v?.unit || v?.code || '', r: rng, f, s: /urine/i.test(sp + ' ' + n) ? 'urine' : 'blood', q: '' }); };
    all.filter(r => r.resourceType === 'Observation' && !/cancel|error/.test(r.status || '') && (!(r.category || []).length || /laborat/i.test(JSON.stringify(r.category)))).forEach(o => { one(o, o); (o.component || []).forEach(c => one(c, o)); });
    const sex = { female: 'F', male: 'M' }[pt?.gender] || ''; return Object.keys(D).sort().reverse().map(d => { let age = ''; if (pt?.birthDate && d) { const b = pt.birthDate.split('-').map(Number), t = d.split('-').map(Number); if (b.length === 3) age = t[0] - b[0] - (t[1] < b[1] || (t[1] === b[1] && t[2] < b[2]) ? 1 : 0); } return { date: d, sex, age, rows: D[d] }; });
  };
  const ics = (t, d) => { const x = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n'), n = d.replace(/-/g, ''), e = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8) + 1), p = v => String(v).padStart(2, '0'); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medical report map//EN', 'BEGIN:VEVENT', 'UID:' + n + '-' + Math.random().toString(36).slice(2) + '@medical-report-map', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + n, 'DTEND;VALUE=DATE:' + e.getFullYear() + p(e.getMonth() + 1) + p(e.getDate()), 'SUMMARY:' + x(t), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + x(t), 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); };
  const FAM = { heart: 'Early heart disease', dm: 'Type 2 diabetes', colon: 'Bowel cancer', thy: 'Thyroid disease', thal: 'Thalassemia', kid: 'Kidney disease', chol: 'Very high cholesterol' };
  const famNotes = (H, R) => { const s = k => RX.pick(R)(k)?.st, c = k => RX.pick(R)(k)?.c, N = []; const has = k => H.includes(k); if (has('heart') && (s('ldl') === 'high' || s('lpa') === 'high')) N.push('Early heart disease in the family makes the cholesterol result matter more.'); if (has('chol') && c('ldl') >= 160) N.push('High LDL with a family history of very high cholesterol: ask about familial hypercholesterolemia.'); if (has('dm') && (c('a1c') >= 5.7 || c('gluf') >= 100)) N.push('Diabetes in the family raises the chance that this sugar result progresses.'); if (has('colon') && (s('ferr') === 'low' || s('hgb') === 'low')) N.push('Low iron or low hemoglobin with bowel cancer in the family should be mentioned to the doctor promptly.'); if (has('thal') && s('mcv') === 'low') N.push('Small red cells can come from thalassemia trait. Mention this before taking iron long term.'); if (has('thy') && (s('tsh') === 'high' || s('tsh') === 'low')) N.push('Thyroid disease in the family fits with checking thyroid antibodies.'); if (has('kid') && (s('crea') === 'high' || c('uacr') >= 30 || c('egfr') < 60)) N.push('Kidney disease in the family makes this kidney result worth repeating.'); return N; };
  /* Reads lab table lines without AI. Anything unclear is left out for the person to add. */
  const parse = t => {
    const out = [], skip = parse.skipped = [], RG = /(\d[\d,]*\.?\d*\s*(?:-|to)\s*\d[\d,]*\.?\d*)|((?:≤|≥|<|>)\s*\d[\d,]*\.?\d*)/i, FL = /(^|\s)(HH|LL|H|L|High|Low|Abnormal)(?=\s|$)/;
    for (const raw of String(t).split(/\r?\n/)) {
      const line = RX.clean(raw).replace(/\b(Hb\s?)?A(?:l|I|i|\|)[cC]\b/g, '$1A1c').replace(/[\t|]+/g, '  ').replace(/\s+/g, ' ').trim(); if (!line || line.length > 220) continue;
      const W = line.split(' '); let k = '', n = 0; for (let i = Math.min(7, W.length - 1); i > 0; i--) { const c = RX.keyOf(W.slice(0, i).join(' ')); if (c) { k = c; n = i; break; } }
      if (!n) { n = W.findIndex((w, i) => i > 0 && /^[<>≤≥]?\d[\d,]*\.?\d*$/.test(w)); if (n < 1 || !/[a-z]{2}/i.test(W[0])) continue; }
      const lose = () => { if ((k || RG.test(line)) && /\d/.test(line) && !/phone|fax|page|collect|report(ed)? |date|\bage\b|address|suite|zip|npi/i.test(line)) skip.push(raw.trim()); };
      let rest = W.slice(n).join(' ').replace(/^:\s*/, ''); const v = rest.match(/^([<>≤≥]?\s*\d[\d,]*\.?\d*)(?=\s|$|[a-z%])/i); if (!v) { lose(); continue; } rest = ' ' + rest.slice(v[0].length) + ' ';
      const f = rest.match(FL); if (f) rest = rest.replace(FL, ' '); let u = ''; const toks = rest.trim().split(' ').filter(Boolean);
      if (k) u = toks.find(x => RX.C[k][2][RX.unit(x)] != null) || ''; if (!u) u = toks.find(x => /^(%|[a-zµμ0-9*^().]*[a-zµμ][a-zµμ0-9*^().]*\/[a-zµμ0-9.*^()/]+|fL|pg)$/i.test(x)) || '';
      if (u) rest = rest.replace(u, ' '); const g = rest.match(RG); if ((!g && !(k && u)) || (!k && !(g && u))) { lose(); continue; }
      out.push({ n: W.slice(0, n).join(' ').replace(/:$/, ''), v: v[1].replace(/\s/g, ''), u, r: g ? g[0].trim() : '', f: f ? f[2] : '', s: /urine/i.test(line) ? 'urine' : 'blood', q: raw.trim() });
    }
    return out;
  };
  /* Date, age, sex and kind of report. Left blank whenever it is not certain. */
  const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  const about = t => {
    const L = String(t).replace(/(date of birth|birth ?date|\bdob\b)\D{0,12}(\d[\d/.-]*|[a-z]{3,9} \d{1,2},? \d{4})/gi, ' ').split(/\r?\n/), p = v => String(v).padStart(2, '0'); let date = '';
    const get = l => { let m = l.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/); if (m) return m[0]; m = l.match(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,\s*|\s+)(20\d\d)\b/i); if (m && MON.includes(m[1].toLowerCase())) return m[3] + '-' + p(MON.indexOf(m[1].toLowerCase()) + 1) + '-' + p(m[2]); m = l.match(/\b(\d{1,2})[\s-]([a-z]{3})[a-z]*[\s,-]+(20\d\d)\b/i); if (m && MON.includes(m[2].toLowerCase())) return m[3] + '-' + p(MON.indexOf(m[2].toLowerCase()) + 1) + '-' + p(m[1]); m = l.match(/\b(\d{1,2})[/.](\d{1,2})[/.](20\d\d)\b/); if (m) { const a = +m[1], b = +m[2]; if (a > 12 && b <= 12) return m[3] + '-' + p(b) + '-' + p(a); if (b > 12 && a <= 12) return m[3] + '-' + p(a) + '-' + p(b); } return ''; };
    for (const l of [...L.filter(l => /collect|drawn|exam date|date of (exam|service|test|study)/i.test(l)), ...L]) { date = get(l); if (date) break; }
    const T = L.join('\n'), a = T.match(/\bage\b\s*[:/-]?\s*(\d{1,3})\b/i) || T.match(/\b(\d{1,3})\s*(?:years?|yrs?|y\/?o)\b/i), s = T.match(/\b(?:sex|gender)\b\s*[:/-]?\s*(female|male|f|m)\b/i) || T.match(/\b\d{1,3}\s*(?:years?|yrs?|y)?\s*[/,]\s*(female|male|f|m)\b/i), im = T.match(/\b(ultrasound|sonogram|CT|MRI|X-?ray|radiograph|mammogra(?:m|phy)|echocardiogram|endoscopy|colonoscopy|biopsy|pathology)\b/i);
    const head = im && L.map(l => l.trim()).find(l => l.length < 70 && new RegExp(im[1], 'i').test(l) && !/[.;]$/.test(l));
    return { date, age: a && +a[1] > 0 && +a[1] < 120 ? +a[1] : '', sex: s ? (/^f/i.test(s[1]) ? 'F' : 'M') : '', imaging: !!im && /finding|impression|technique|conclusion/i.test(T), title: head ? head.replace(/^(exam(ination)?|study|procedure)\s*:?\s*/i, '') : '' };
  };
  /* Splits a written imaging report into findings. Anything not clearly normal is marked to discuss. */
  const ORG = [['gallbladder', /gall ?bladder|cholecyst/i], ['bladder', /\burinary bladder|\bbladder/i], ['liver', /\bliver|hepatic(?! flexure)|hepato/i], ['kidneys', /kidney|\brenal/i], ['pancreas', /pancrea/i], ['spleen', /spleen|splen/i], ['thyroid', /thyroid/i], ['lungs', /\blungs?\b|pulmonary(?! (artery|vein|valve))|pleural|lobe opacity/i], ['heart', /\bheart|cardiac|ventric|atri(um|al)|valve|coronary/i], ['uterus', /uter(us|ine)|ovar(y|ies|ian)|endometri|cervix|adnex/i], ['prostate', /prostat/i], ['breast', /breast/i], ['stomach', /stomach|gastric/i], ['bowel', /bowel|colon|appendi|rect(um|al)|duoden/i], ['brain', /brain|cerebr|intracranial|cerebell/i], ['vessels', /aort|\bvein|arter(y|ies|ial)/i], ['joints', /joint|menisc|cartilage|knee/i], ['bones', /\bbon(e|es|y)\b|fractur|osseous|vertebra|femur|femoral|\bhips?\b|\bribs?\b|clavic|scapul|humer|\bradius|\bradial|\bulnar?\b|carpal|scaphoid|phalan|tibia|fibula|patella|malleol|\bspin(e|al)\b|disc space|lumbar|thoracic|cervical|\bsacr|pelvi|skelet|alignment|osteo|dislocat|wrist|ankle|shoulder|elbow|\bfoot\b|\bhand\b|soft tissue/i]];
  const ABN = /cyst|stone|calcul|lithiasis|polyp|nodul|mass|lesion|tumou?r|neoplas|carcinom|metasta|steatosis|fatty|echogenic|dilat|hydroneph|stenos|narrow|plaque|calcif|thromb|embol|clot|consolidat|opacit|pneumon|atelecta|infiltrat|effusion|ascites|fluid|enlarg|megaly|itis\b|inflam|edema|thicken|fibros|scar|cirrho|fractur|tear|hernia|divertic|abnormal|suspicious|irregular|indeterminate|increased|decreased|reduced|mild|moderate|severe|possible|probable|cannot exclude|recommend|follow/i;
  const narr = t => {
    /* One sentence can hold two findings: "lungs are clear and there is a fracture". Split only when each half stands alone. */
    const cl = q => { const P = q.split(/;\s+|,?\s+(?:and|but|however,?|although)\s+(?=(?:there (?:is|are|was)|(?:the|a|an|no)\s+[\w-]+(?:\s+[\w-]+){0,4}\s+(?:is|are|was|were)\b))/i); return P.length > 1 && P.every(x => /\b(is|are|was|were|no|normal|clear|seen|shows?|noted|measures?|contains?|has)\b/i.test(x)) ? P : [q]; };
    const S = String(t).replace(/\r/g, '').split(/\n\s*\n|\n(?=[A-Z][A-Za-z ]{2,24}:)/).flatMap(b => b.replace(/\s*\n\s*/g, ' ').split(/(?<=[.;])\s+(?=[A-Z0-9])/)).flatMap(cl), out = []; let sec = '';
    for (let q of S) {
      q = q.trim(); const h = q.match(/^(indication|history|clinical\w*|technique|comparison|exam\w*|procedure|findings?|impression|conclusion|patient\w*|referring\w*)\b[^:]{0,20}:\s*/i); if (h) { sec = h[1].toLowerCase(); q = q.slice(h[0].length).trim(); } q = q.replace(/^\d+[.)]\s+/, '');
      if (!q || q.length < 12 || q.length > 500 || !/^(find|impr|conc)/.test(sec)) continue; const o = /fractur|dislocat|sublux/i.test(q) ? ORG.find(x => x[0] === 'bones') : ORG.find(x => x[1].test(q)); if (!o) continue;
      const rest = RX.clean(q).replace(/\b(no|without|negative for|free of)\b.*?(?=[.;]|\bbut\b|\bhowever\b|\balthough\b|\bexcept\b|$)/gi, ' '), neg = rest !== RX.clean(q);
      const ok = !ABN.test(rest) && (/\b(normal|unremarkable|clear|patent|intact)\b/i.test(rest) || (neg && !/\d\s*(mm|cm)\b/i.test(q))); const both = /\bboth\b|bilateral|\bkidneys\b|\blungs\b/i.test(q), l = /\bleft\b/i.test(q), r = /\bright\b/i.test(q);
      out.push({ o: o[0], side: l && r ? 'both' : l ? 'left' : r ? 'right' : both ? 'both' : '', ok, q, p: '' });
    }
    return out;
  };
  Object.assign(RX, { about, narr, parse, MED, med, medCheck, gaps, RCV, change, fhir, ics, FAM, famNotes });
  if (typeof module !== 'undefined') module.exports = RX;
}
