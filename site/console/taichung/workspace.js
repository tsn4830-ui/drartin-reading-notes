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
    workload: [$('workload')],
    context: [$('resources'), $('air2025'), document.querySelector('.income-section')],
    evidence: [...document.querySelectorAll('.context-sources'), $('share').closest('.actions'), $('fullData'), $('sources')]
  };
  const anchors = {health: 'healthComparison', care: 'diabetesCare', context: 'resources', parks: 'parks', workload: 'workload', evidence: 'sources'};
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
  // Reuse the atlas's existing delegated map controls; no second selection state.
  const mapControls = document.createElement('div');
  mapControls.className = 'map-tools context-map-controls';
  mapControls.setAttribute('aria-label', '背景地圖選取與範圍');
  document.querySelectorAll('.map-section .map-tools fieldset').forEach(fieldset => mapControls.append(fieldset.cloneNode(true)));
  $('resources').querySelector('.section-heading').insertAdjacentElement('afterend', mapControls);
  function sync() {
    const a = $('districtA').value, b = $('districtB').value;
    $('analysisSelection').replaceChildren();
    for (const [slot, value] of [['a', a], ['b', b]]) {
      const span = document.createElement('span'); span.className = slot; span.textContent = slot.toUpperCase() + ' ' + value;
      $('analysisSelection').append(span);
    }
    $('analysisScope').textContent = current === 'parks' ? '清冊2026／年底人口2025 · 就醫2024／死亡2025' : current === 'workload' ? '2025年勞工調查 · 工作地區、職業或行業，非行政區數據' : current === 'care' ? '全體人口 · 各指標年份分列' : current === 'context' ? `醫療資源${$('year').value}、空污2025、所得2023 · 全體人口` : `${$('year').value} 年 · ${$('sex').selectedOptions[0].textContent}`;
    $('workspaceDownload').textContent = current === 'parks' ? '匯出公園與照護 CSV（29區）' : current === 'workload' ? '匯出工時與夜班 CSV' : current === 'care' ? '匯出照護 CSV（29區）' : '匯出雙疾病 CSV（29區）';
    const url = new URL('../accessibility/', location.href);
    url.searchParams.set('district', a);
    $('analysisFacilities').href = url.href;
    $('analysisFacilities').textContent = '查看 ' + a + ' 院所（另開分頁）';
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
    $('workspaceHint').textContent = {parks:'分開比較公園清冊、森林土地與遊憩資源；保留各來源年份與範圍。',workload:'依全國、工作地區、職業或行業觀察加班與夜間工作，搭配慢性病研究證據。',health:'雙行政區、雙疾病同步比較。數值為死因統計，並非疾病盛行率。',care:'從供給、就醫與死亡三個角度觀察地區差異。固定採全體人口。',context:'對照醫療資源與高齡人口；空污採測站值，所得為2023區級資料。',evidence:'檢視官方原始表格、指標定義與完整數據；匯出保留各項年份及缺值。'}[key];
    if (updateUrl) {const url = new URL(location.href); url.hash = anchors[key]; history.pushState(null, '', url);}
    sync();
    if (focus) groups[key].focus({preventScroll: true});
    if (scroll) window.scrollTo({top:main.getBoundingClientRect().top + window.scrollY, behavior:'instant'});
    window.dispatchEvent(new Event('resize'));
  }
  function fromHash() {
    let id; try {id = decodeURIComponent(location.hash.slice(1));} catch {id = '';}
    if (!id || id === 'workspace') return 'care';
    if (id === 'healthComparison') return 'health';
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
  $('workspaceDownload').onclick = () => $(({parks:'parksDownload',workload:'workloadDownload',care:'careDownload'})[current] || 'download').click();
  // Status is mirrored as DOM, including the original manual-copy fallback.
  for (const id of ['status', 'careStatus', 'parksStatus', 'workloadStatus', 'natureStatus', 'recreationStatus']) new MutationObserver(() => {
    $('workspaceStatus').replaceChildren(...[...$(id).childNodes].map(n => n.cloneNode(true)));
  }).observe($(id), {childList:true, subtree:true, characterData:true});
  document.addEventListener('atlas-extension-ready', sync);
  window.addEventListener('hashchange', restore);
  window.addEventListener('popstate', () => queueMicrotask(restore));
  $('analysisNav').hidden = false;
  restore();
})();
