/* Local navigation only. No form data, storage, network calls or URL writes. */
(() => {
  'use strict';
  const headerMark = document.querySelector('img.dr-tseng-logo');
  const signature = document.querySelector('.doctor-signature');
  if (signature && headerMark) {
    const update = () => {
      signature.hidden = headerMark.getBoundingClientRect().bottom > 0;
    };
    update();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(update).observe(headerMark);
    } else {
      window.addEventListener('scroll', update, {passive: true});
    }
    window.addEventListener('pageshow', update);
  }

  const rail = document.querySelector('#analysisNav .workspace-tabs, .doctor-rail nav');
  if (!rail) return;
  // Expose the selected label on narrow screens without moving the document
  // away from the section chosen by the atlas or changing keyboard focus.
  function reveal() {
    const current = rail.querySelector('[aria-selected="true"]') ||
      [...rail.querySelectorAll('a[href^="#"]')].find(a => a.hash === location.hash);
    for (const link of rail.querySelectorAll('a[href^="#"]')) {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (!current || !rail.clientWidth || rail.scrollWidth <= rail.clientWidth) return;
    const item = current.getBoundingClientRect();
    const box = rail.getBoundingClientRect();
    if (item.left < box.left || item.right > box.right) {
      rail.scrollLeft += (item.left + item.right - box.left - box.right) / 2;
    }
  }
  const schedule = () => requestAnimationFrame(reveal);
  if (rail.matches('[role="tablist"]')) {
    new MutationObserver(schedule).observe(rail, {
      attributes: true, subtree: true, attributeFilter: ['aria-selected']
    });
  }
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(rail);
  else window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  document.fonts?.ready.then(schedule);
  schedule();
})();
