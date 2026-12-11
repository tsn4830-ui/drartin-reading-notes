/* Presentation only: the verified atlas owns every value, selection and export. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const main = $('workspace');
  const tabs = [...document.querySelectorAll('[data-workspace-tab]')];
  if (!main || !tabs.length || !$('careCards').children.length) return;
  const controls = document.querySelector('.controls');
  const sections = {
    health: [document.querySelector('[aria-labelledby="compareTitle"]'), document.querySelector('.map-section'), document.querySelector('[aria-labelledby="trendHeading"]')],
    care: [$('diabetesCare')],
    parks: [$('parks')],
    context: [$('resources'), document.querySelector('.income-section'), document.querySelector('[aria-labelledby="scatterHeading"]')],
    evidence: [...document.querySelectorAll('.context-sources'), $('share').closest('.actions'), $('fullData'), $('sources')]
  };
  const anchors = {health: 'healthComparison', care: 'diabetesCare', context: 'resources', parks: 'parks', evidence: 'sources'};
  const groups = {};
  for (const [key, nodes] of Object.entries(sections)) {
    const panel = document.createElement('div');
    panel.id = 'panel-' + key;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'tab-' + key);
    panel.tabIndex = -1;
    panel.className = 'analysis-panel';
    controls.insertAdjacentElement('beforebegin', panel);
    nodes.filter(Boolean).forEach(node => panel.append(node));
    groups[key] = panel;
  }
  let current = 'health';
  groups.health.prepend(controls);
  const names = {health:'疾病比較', care:'糖尿病照護', context:'環境與資源', evidence:'資料與定義'};
  function sync() {
    const a = $('districtA').value, b = $('districtB').value;
    $('analysisSelection').replaceChildren();
    for (const [slot, value] of [['a', a], ['b', b]]) {
      const span = document.createElement('span'); span.className = slot; span.textContent = slot.toUpperCase() + ' ' + value;
      $('analysisSelection').append(span);
    }
    $('analysisScope').textContent = current === 'care' ? '全體人口 · 各指標年份分列' : current === 'context' ? '資源為全體人口；關聯圖沿用疾病與性別' : `${$('year').value} 年 · ${$('sex').selectedOptions[0].textContent}`;
    $('workspaceDownload').textContent = current === 'care' ? '匯出照護 CSV（22縣市）' : '匯出雙疾病 CSV（22縣市）';
    const url = new URL('../accessibility/taiwan/', location.href);
    url.searchParams.set('county', a); url.searchParams.set('compareA', a); url.searchParams.set('compareB', b); url.searchParams.set('compareRate', $('careRate').value);
    $('analysisFacilities').href = url.href;
    $('analysisFacilities').textContent = '查看 ' + a + ' 院所分布';
  }
  function show(key, {updateUrl = false, focus = false, scroll = false} = {}) {
    if (!groups[key]) return;
    if(current !== key) $('workspaceStatus').replaceChildren();
    current = key;
    document.body.dataset.workspace = key;
    for (const [name, panel] of Object.entries(groups)) panel.hidden = name !== key;
    // The existing common controls govern disease and context analyses alike.
    if (key === 'health' || key === 'context') groups[key].prepend(controls);
    for (const tab of tabs) {
      const active = tab.dataset.workspaceTab === key;
      tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1;
    }
    $('analysisTools').hidden = key === 'evidence';
    $('workspaceHint').textContent = {parks:'同一官方來源比較22縣市森林利用土地，另列森林遊憩名錄。',health:'雙縣市、雙疾病同步比較。數值為死因統計，並非疾病盛行率。',care:'從供給、就醫與死亡三個角度觀察地區差異。固定採全體人口。',context:'醫療資源、高齡人口、空污與所得，放回同一組縣市觀察。',evidence:'檢視官方原始表格、指標定義與完整數據；匯出保留各項年份及缺值。'}[key];
    if (updateUrl) {const url = new URL(location.href); url.hash = anchors[key]; history.pushState(null, '', url);}
    sync();
    if (focus) groups[key].focus({preventScroll: true});
    if (scroll) window.scrollTo({top:main.getBoundingClientRect().top + window.scrollY, behavior:'instant'});
    window.dispatchEvent(new Event('resize'));
  }
  function fromHash() {
    let id; try {id = decodeURIComponent(location.hash.slice(1));} catch {id = '';}
    if (id === 'healthComparison' || id === 'workspace' || !id) return 'health';
    const el = $(id);
    return Object.keys(groups).find(k => el && (groups[k] === el || groups[k].contains(el))) || 'health';
  }
  function restore() {
    const key = fromHash(); show(key);
    let id; try {id = decodeURIComponent(location.hash.slice(1));} catch {return;}
    const target = $(id);
    if (target?.tagName === 'DETAILS') target.open = true;
    if (target && id !== 'workspace') requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(tab.dataset.workspaceTab, {updateUrl:true, scroll:true}));
    tab.addEventListener('keydown', e => {
      let next;
      if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      e.preventDefault(); tabs[next].focus(); show(tabs[next].dataset.workspaceTab, {updateUrl:true, scroll:true});
    });
  });
  document.addEventListener('change', () => queueMicrotask(sync));
  document.addEventListener('click', e => {
    if (e.target.closest('[data-care-map]')) {show('context', {updateUrl:true}); $('resources').scrollIntoView({block:'start'});}
    if (e.target.closest('[data-district],#swap,#careSwap')) queueMicrotask(sync);
    const jump = e.target.closest('[data-workspace-jump]');
    if (jump) {e.preventDefault(); show(jump.dataset.workspaceJump, {updateUrl:true,focus:true,scroll:true});}
  });
  $('workspaceShare').onclick = () => {
    const url = new URL(location.href); url.hash = anchors[current]; history.replaceState(null, '', url);
    $(current === 'care' ? 'careShare' : 'share').click();
  };
  $('workspaceDownload').onclick = () => $(current === 'care' ? 'careDownload' : 'download').click();
  // Status is mirrored as DOM, including the original manual-copy fallback.
  for (const id of ['status', 'careStatus', 'natureStatus', 'recreationStatus']) new MutationObserver(() => {
    $('workspaceStatus').replaceChildren(...[...$(id).childNodes].map(n => n.cloneNode(true)));
  }).observe($(id), {childList:true, subtree:true, characterData:true});
  window.addEventListener('hashchange', restore);
  window.addEventListener('popstate', () => queueMicrotask(restore));
  $('analysisNav').hidden = false;
  restore();
})();
