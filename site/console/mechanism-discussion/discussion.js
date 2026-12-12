/* Independent reading layer; no patient inputs or clinical calculations. */
(() => {
  'use strict';
  const root = document.getElementById('mechDiscussion');
  if (!root) return;
  const allowed = new Set(['mechDiscussion', ...Array.from(root.querySelectorAll('[id]'), n => n.id)]);
  function route() {
    const id = location.hash.slice(1);
    if (!allowed.has(id)) return;
    const target = document.getElementById(id);
    if (document.getElementById('mode-mech').hidden && typeof setMode === 'function') setMode('mech');
    const detail = target.closest('details');
    if (detail) detail.open = true;
    requestAnimationFrame(() => {
      target.scrollIntoView({block:'start'});
      const focus = target.matches('details') ? target.querySelector('summary') : target;
      focus.focus({preventScroll:true});
    });
  }
  window.addEventListener('hashchange', route);
  const files = new Set(['brie-2025-original.pdf','rabiee-2025-original.pdf','yang-2025-original.pdf']);
  root.querySelectorAll('[data-md-pdf]').forEach(button => {
    const host = document.getElementById(button.getAttribute('aria-controls'));
    const reset = () => {
      host.replaceChildren();
      button.setAttribute('aria-expanded','false');
      button.textContent = '在本頁閱讀 PDF';
    };
    button.addEventListener('click', () => {
      if (host.childElementCount) { reset(); return; }
      if (!files.has(button.dataset.mdPdf)) return;
      const frame = document.createElement('iframe');
      frame.title = button.dataset.mdTitle;
      frame.src = new URL('mechanism-discussion/' + button.dataset.mdPdf, document.baseURI).href + '#view=FitH';
      frame.referrerPolicy = 'no-referrer';
      host.append(frame);
      button.setAttribute('aria-expanded','true');
      button.textContent = '收起 PDF 閱讀器';
    });
    button.closest('details').addEventListener('toggle', event => {
      if (!event.currentTarget.open) reset();
    });
  });
  document.getElementById('mdShare').addEventListener('click', async () => {
    const clean = new URL(location.href);
    clean.search = '';
    clean.hash = 'mechDiscussion';
    const status = document.getElementById('mdShareStatus');
    try {
      await navigator.clipboard.writeText(clean.href);
      status.textContent = '討論連結已複製';
    } catch {
      status.replaceChildren(document.createTextNode('可複製此連結：'));
      const link = document.createElement('a');
      link.href = clean.href;
      link.textContent = clean.href;
      status.append(link);
    }
  });
  route();
})();
