/* Groups the results that sit outside the range printed on the report.
   It repeats what the report says and what each test measures. No causes, no conditions, no advice. */
{
  const SC = { blood: /^(hgb|mcv|mch|rbc|rdw|wbc|plt|hct)$/, iron: /^ferr$/, sugar: /^(a1c|gluf|glu)$/, artery: /^(ldl|hdl|tg|tc)$/, liver: /^(alt|ast)$/, filter: /^(crea|egfr|uacr)$/, thyroid: /^tsh$/, bone: /^vitd$/, salt: /^(na|k)$/, immune: /^(crp|hscrp|esr)$/ };
  const many = o => /(ides|cells|cytes|phils|lets)$/i.test(o.name);
  RX.head = o => o.name + (many(o) ? ' are ' : ' is ') + (o.st === 'high' ? 'above' : o.st === 'low' ? 'below' : 'marked on') + (o.st === 'flag' ? ' your report' : o.rg ? ' the range on your report' : ' the usual limits');
  RX.ask = o => 'What does my ' + o.name + ' result mean for me?';
  RX.story = R => {
    const by = {}; R.filter(RX.out).forEach(o => (by[o.g] = by[o.g] || []).push(o));
    return Object.entries(by).map(([g, rows]) => { const o = rows.find(r => r.crit) || rows[0]; return { t: RX.G[g]?.[0] || 'Other results', tab: RX.G[g]?.[0] || 'Other', org: o.org, key: o.k, rows, tie: '', steps: rows.map(r => ({ h: RX.head(r), t: r.what || '', sc: Object.keys(SC).find(s => SC[s].test(r.k || '')) || '' })) }; }).sort((x, y) => +y.rows.some(r => r.crit) - +x.rows.some(r => r.crit));
  };
}
