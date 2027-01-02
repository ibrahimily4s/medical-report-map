/* The body atlas opens over the page, so an open report stays exactly where it was. It lives in anatomy/ and uses only this site's own files. */
{
  const V = document.currentScript.src.split('v=')[1] || '', KNOWN = /^(liver|gallbladder|pancreas|spleen|stomach|thyroid|bladder|prostate|kidneys|bowel|heart|brain|lungs|vessels|bones|joints|marrow|uterus)$/;
  let box = null, from = null;
  const shut = () => { if (!box) return; box.remove(); box = null; document.documentElement.classList.remove('lockd'); document.querySelectorAll('body > [inert]').forEach(e => e.inert = false); from?.focus?.({ preventScroll: true }); };
  const open = to => {
    if (box) return; from = document.activeElement; box = document.createElement('div'); box.id = 'bodyX'; const f = document.createElement('iframe'); f.title = 'Explore the body'; f.src = 'anatomy/index.html?v=' + V + (to ? '#' + to : '');
    box.append(f); document.body.append(box); document.documentElement.classList.add('lockd'); [...document.body.children].forEach(e => { if (e !== box) e.inert = true; }); f.onload = () => f.focus(); if (location.hash !== '#body') location.hash = 'body';
  };
  window.Explore = { open, has: k => KNOWN.test(k) };
  addEventListener('message', e => { if (e.origin === location.origin && box && e.source === box.firstChild.contentWindow && e.data === 'claro:close-body') history.back(); });
  addEventListener('hashchange', e => { if (location.hash !== '#body') shut(); else if (!box) open(); });
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-body]'); if (b) open(b.dataset.body); });
  if (location.hash === '#body') { history.replaceState(null, '', '#home'); open(); }
}
