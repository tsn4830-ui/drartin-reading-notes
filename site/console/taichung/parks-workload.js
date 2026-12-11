(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = (v, dp = 2) => Number.isFinite(v) ? v.toLocaleString('zh-TW', {minimumFractionDigits:dp, maximumFractionDigits:dp}) : '待核對';
  const selected = () => ({a:$('districtA').value, b:$('districtB').value});
  const colors = ['#e8f1e9','#bfd8c5','#8eb69c','#548b6d','#246048'];
  let data, options, groups, byDistrict, parkState = {}, laborGroup = 'national', laborCompare = 'national', ready = false;
  let lastParkKey = '';
  function restore() {
    const q = new URLSearchParams(location.search);
    parkState = {
      category: options.some(o => o.id === q.get('parksCategory')) ? q.get('parksCategory') : 'parks_green',
      metric: ['perPerson','area','rows'].includes(q.get('parksMetric')) ? q.get('parksMetric') : 'perPerson',
      view: ['all','urban'].includes(q.get('parksView')) ? q.get('parksView') : 'all',
      target: q.get('parksTarget') === 'b' ? 'b' : 'a'
    };
    laborGroup = groups.some(g => g.id === q.get('workloadGroup')) ? q.get('workloadGroup') : 'national';
    laborCompare = groups.some(g => g.id === q.get('workloadCompare')) ? q.get('workloadCompare') : 'national';
  }
  function persist() {
    const u = new URL(location.href);
    for (const [key, value] of Object.entries({parksCategory:parkState.category, parksMetric:parkState.metric, parksView:parkState.view, parksTarget:parkState.target, workloadGroup:laborGroup, workloadCompare:laborCompare})) u.searchParams.set(key, value);
    history.replaceState(null, '', u);
  }
  function parkRow(name, categories = options.find(o => o.id === parkState.category).categories) {
    const source = name === '臺中市' ? data.parks.all : byDistrict[name];
    const parts = categories.map(k => source.categories[k]);
    const count = parts.reduce((sum,r) => sum + r.rows, 0);
    const areaOk = parts.every(r => r.areaStatus === 'ok' && r.missingArea === 0 && Number.isFinite(r.areaM2));
    const area = areaOk ? parts.reduce((sum,r) => sum + r.areaM2, 0) : null;
    const population = data.atlas.care.rows[name].population2025;
    return {name, rows:count, area, perPerson:area === null ? null : area / population, population,
      status:areaOk ? 'ok' : 'needs_review', review:parts.flatMap(r => r.reviewSerials || []),
      unopened:data.parks.records.filter(r => r.district === name && categories.includes(r.category) && r.remarkFlags.includes('explicit_unopened_text')).map(r=>r.serial)};
  }
  function missingReason(r) {return r.deathStatus === 'suppressed' ? '官方隱匿死亡率' : r.deathStatus === 'not_listed' ? '原表未列此死因' : '未公布';}
  function districtChange(slot, name) {
    if (!data.atlas.districts.includes(name)) return;
    const el = $('district' + slot.toUpperCase()); el.value = name; el.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function renderParks(force = false) {
    if (!ready) return;
    const s = selected(), key = JSON.stringify([s,parkState]);
    if (key === lastParkKey && !force) return;
    lastParkKey = key;
    const cat = options.find(o => o.id === parkState.category);
    $('parksDistrictA').value=s.a; $('parksDistrictB').value=s.b;
    $('parksCategory').value=parkState.category; $('parksMetric').value=parkState.metric;
    const rows = ['a','b'].map(slot => ({slot,...parkRow(s[slot])}));
    $('parksCards').innerHTML = rows.map(r => `<article class="pw-district-card ${r.slot}"><h3 class="${r.slot}">${r.slot.toUpperCase()} ${esc(r.name)}</h3><div class="pw-value ${r.perPerson === null ? 'pw-missing' : ''}" data-park-value="${r.slot}-perPerson">${r.perPerson === null ? '面積待核對' : `${fmt(r.perPerson)} <small>m²／人</small>`}</div><p class="fine">${esc(cat.label)} · 清冊列載面積／人</p><span class="pw-period-pill">清冊 2026／人口 2025 年底</span><p class="fine pw-district-note">${fmt(r.rows,0)} 筆清冊紀錄；${r.area === null ? '原列面積有疑義，不計算每人值。' : `列載面積 ${fmt(r.area,0)} m²。`}${r.rows === 0 ? '本清冊未列此類，不表示當地沒有綠地。' : ''}${r.unopened.length ? ' 含明文未開闢用地。' : ''}</p></article>`).join('');
    const care = data.atlas.care.rows;
    const specs = [
      {label:'清冊列載面積',period:'2026 清冊 · '+cat.label,values:rows.map(r=>r.area),digits:0,unit:'m²',key:'area'},
      {label:'清冊紀錄筆數',period:'2026 清冊 · 未去重為公園座數',values:rows.map(r=>r.rows),digits:0,unit:'筆',key:'rows'},
      {label:'每人列載面積',period:'2026 面積／2025 年底人口',values:rows.map(r=>r.perPerson),digits:2,unit:'m²／人',key:'perPerson'},
      {label:'年底人口',period:'2025 · 全體戶籍人口',values:rows.map(r=>r.population),digits:0,unit:'人',key:'population'},
      {label:'糖尿病照護院所密度',period:'名單 2026-11-29／人口 2025',values:rows.map(r=>care[r.name].carePer10k),digits:3,unit:'家／萬人',key:'carePer10k',divide:true},
      {label:'糖尿病就醫人數',period:'2024 · 本國籍、戶籍區、年度歸戶',values:rows.map(r=>care[r.name].visitPatients),digits:0,unit:'人',key:'visitPatients'},
      {label:'糖尿病標準化死亡率',period:'2025 · 全體 · WHO 2000',values:rows.map(r=>care[r.name].deathAsmr),digits:2,unit:'／十萬人口',key:'deathAsmr'}
    ];
    $('parksCompare').innerHTML = `<table><caption class="sr">${esc(s.a)}與${esc(s.b)}公園及糖尿病比較</caption><thead><tr><th scope="col">指標／資料年份</th><th scope="col" class="a">A ${esc(s.a)}</th><th scope="col" class="b">B ${esc(s.b)}</th></tr></thead><tbody>${specs.map(spec => `${spec.divide ? '<tr class="pw-table-divider"><th colspan="3">糖尿病照護與健康背景</th></tr>' : ''}<tr><th scope="row">${spec.label}<small>${esc(spec.period)}</small></th>${spec.values.map((v,i)=>`<td data-park-compare="${rows[i].slot}-${spec.key}">${Number.isFinite(v) ? `${fmt(v,spec.digits)}<small>${spec.unit}</small>` : spec.key === 'deathAsmr' ? missingReason(care[rows[i].name]) : '面積待核對'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const mapSpec = {perPerson:{label:'每人列載面積',unit:'m²／人',digits:2,cuts:[0,2,5,10,20]},area:{label:'清冊列載面積',unit:'m²',digits:0,cuts:[0,100000,250000,500000,1000000]},rows:{label:'清冊紀錄筆數',unit:'筆',digits:0,cuts:[0,10,30,60,100]}}[parkState.metric];
    let svg = `<svg class="map-svg" viewBox="0 0 760 500" role="group" aria-label="台中29區${esc(cat.label)}${mapSpec.label}地圖"><defs><pattern id="parksMissing" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#eef0ee"/><path d="M-2 2L2-2M0 8L8 0M6 10L10 6" stroke="#a9b2ad" stroke-width="1.4"/></pattern></defs>`;
    for (const p of data.atlas.paths) {
      const view=p.views[parkState.view]; if (!view) continue;
      const r=parkRow(p.name), v=r[parkState.metric], label=`${p.name}，2026清冊，${cat.label}，${mapSpec.label}${Number.isFinite(v)?fmt(v,mapSpec.digits)+' '+mapSpec.unit:'面積待核對'}；設定${parkState.target.toUpperCase()}區`;
      svg+=`<path class="pw-map-shape" d="${view.d}" data-park-district="${esc(p.name)}" fill="${Number.isFinite(v)?colors[Math.min(4,mapSpec.cuts.slice(1).filter(c=>v>=c).length)]:'url(#parksMissing)'}" fill-rule="evenodd" role="button" tabindex="0" aria-pressed="${[s.a,s.b].includes(p.name)}" aria-label="${esc(label)}"><title>${esc(label)}</title></path>`;
    }
    for (const slot of ['a','b']) {
      const p=data.atlas.paths.find(p=>p.name===s[slot]), view=p.views[parkState.view];if(!view)continue;
      svg+=`<path d="${view.d}" fill="none" stroke="${slot==='a'?'#ad5124':'#237b9a'}" stroke-width="3" ${slot==='b'?'stroke-dasharray="6 3"':''} pointer-events="none"/><text class="map-label" x="${view.label[0]}" y="${view.label[1]+(slot==='a'?-9:22)}" text-anchor="middle" fill="${slot==='a'?'#98451f':'#216b83'}" pointer-events="none">${slot.toUpperCase()} ${esc(s[slot])}</text>`;
    }
    $('parksMap').innerHTML = svg + '</svg><div class="pw-map-legend-swatches" aria-hidden="true">'+colors.map(c=>`<i style="background:${c}"></i>`).join('')+'</div>';
    $('parksLegend').textContent=mapSpec.cuts.map((v,i)=>i===4?fmt(v,0)+' 以上':fmt(v,0)+'–'+fmt(mapSpec.cuts[i+1],0)).join(' / ')+' '+mapSpec.unit+'；由淺到深，斜紋＝面積待核對。固定色階僅供辨識，非健康標準。';
    const outside=['a','b'].filter(slot=>!data.atlas.paths.find(p=>p.name===s[slot]).views[parkState.view]);
    $('parksMapHint').textContent=(outside.length?outside.map(k=>k.toUpperCase()+' '+s[k]).join('、')+'在目前視窗外，請切回完整台中。':'地圖與上方 A／B 選單同步；小面積行政區可使用西側放大或選單。')+' 每人值的人口固定 2025 年底。';
    document.querySelectorAll('[data-parks-target]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.parksTarget===parkState.target)));
    document.querySelectorAll('[data-parks-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.parksView===parkState.view)));
    const warnings=[];
    for(const r of rows){if(r.status!=='ok') warnings.push(`${r.slot.toUpperCase()} ${r.name}：所選類別含面積待核對紀錄（原項次 ${r.review.join('、')}），面積與每人值保留缺值。`);if(r.unopened.length) warnings.push(`${r.name}含明文未開闢用地（原項次 ${r.unopened.join('、')}），未從清冊自行刪除。`);if(byDistrict[r.name].codeConflictSerials.length)warnings.push(`${r.name}有 ${byDistrict[r.name].codeConflictSerials.length} 筆原區碼與區名衝突，依明列區名歸屬，原碼保留供稽核。`);}
    const missing=data.atlas.districts.filter(n=>parkRow(n).area===null);
    if(missing.length)warnings.push(`目前類別下，${missing.join('、')}的面積仍待核對；全市面積合計同樣不顯示部分加總。`);
    $('parksQuality').textContent=warnings.join(' ');
    renderRecords(s,cat);
    persist();
  }
  function renderRecords(s,cat){
    $('parksBreakdown').innerHTML=['a','b'].map(slot=>`<article><h3 class="${slot}">${slot.toUpperCase()} ${esc(s[slot])}</h3><table><caption>依原始清冊分類；不是開放狀態</caption><thead><tr><th>原類別</th><th>筆數</th><th>列載面積 m²</th></tr></thead><tbody>${data.parks.metadata.categories.map(c=>{const r=byDistrict[s[slot]].categories[c];return `<tr class="${cat.categories.includes(c)?'pw-selected':''}"><th scope="row">${esc(c)}</th><td>${fmt(r.rows,0)}</td><td>${Number.isFinite(r.areaM2)?fmt(r.areaM2,0):'待核對'}</td></tr>`;}).join('')}</tbody></table></article>`).join('');
    $('parksBreakdown').className='pw-category-summary';
    const records=data.parks.records.filter(r=>[s.a,s.b].includes(r.district)&&cat.categories.includes(r.category));
    $('parksRecordsCaption').textContent=`${s.a===s.b?s.a:s.a+'／'+s.b} · ${cat.label} · ${records.length} 筆原列；疑義值僅供稽核`;
    $('parksRecordsBody').innerHTML=records.map(r=>`<tr><th scope="row">${esc(r.district)}</th><td>${r.serial}</td><td>${esc(r.category)}</td><td>${esc(r.name)}</td><td>${fmt(r.rawAreaM2,0)}${r.areaStatus!=='ok'?'<small>（面積待核，不入比較）</small>':''}</td><td>${r.remarkFlags.map(f=>esc(data.parks.metadata.flagDefinitions[f]||f)).join('；')||'—'}</td></tr>`).join('') || '<tr><td colspan="6">本清冊未列出所選行政區與類別的紀錄。</td></tr>';
  }
  function laborDisplay(value,metric){return Number.isFinite(value.value)?fmt(value.value,metric.digits):value.status==='small_sample'?'樣本不足，未公布':value.status==='not_applicable'?'不適用':'未公布';}
  function renderLabor(){
    if(!ready)return;
    const g=groups.find(g=>g.id===laborGroup),b=groups.find(g=>g.id===laborCompare),national=groups.find(g=>g.id==='national');
    $('workloadGroup').value=g.id;$('workloadCompare').value=b.id;
    $('workloadGroupNote').textContent='A：'+g.scope+' B：'+b.scope;
    $('workloadCards').innerHTML=data.labor.metrics.map(m=>{
      const v=g.values[m.id],w=b.values[m.id],n=national.values[m.id],valid=Number.isFinite(v.value)&&Number.isFinite(w.value),delta=valid?v.value-w.value:null;
      const diff=!valid?'至少一組未公布，不計算差距。':delta===0?'A 與 B 的公布值相同。':`A 比 B ${delta>0?'高':'低'} ${fmt(Math.abs(delta),1)} ${m.unit==='%'?'個百分點':'小時／月'}。`;
      return `<article class="pw-work-card"><h3>${esc(m.label)}</h3><div class="labor-compare-pair">${[[g,v,'a'],[b,w,'b']].map(([group,value,slot])=>`<div><small class="${slot}">${slot.toUpperCase()} · ${esc(group.typeLabel)}</small><div data-labor-value="${slot==='a'?m.id:'b-'+m.id}"><strong class="${Number.isFinite(value.value)?'':'pw-missing'}">${laborDisplay(value,m)}</strong>${Number.isFinite(value.value)?` <small>${esc(m.unit)}</small>`:''}</div><span>${esc(group.label)}</span></div>`).join('')}</div><p class="labor-difference" data-labor-difference="${m.id}">${diff}</p><p class="pw-period">${esc(m.period)}</p><p class="pw-denominator">${esc(m.denominator)}</p><p class="pw-reference">全國參考：${laborDisplay(n,m)} ${esc(m.unit)}</p><p class="fine">公布值差距未作顯著性檢定；不是糖尿病風險差。</p><a class="fine" href="labor-2025-original.pdf#page=${v.source.pdfPage}" target="_blank" rel="noopener">A 原表 PDF 第 ${v.source.pdfPage} 頁</a> · <a class="fine" href="labor-2025-original.pdf#page=${w.source.pdfPage}" target="_blank" rel="noopener">B 原表 PDF 第 ${w.source.pdfPage} 頁</a></article>`;
    }).join('');
    $('workloadTableBody').innerHTML=groups.map(row=>`<tr${[laborGroup,laborCompare].includes(row.id)?' class="pw-selected"':''}><th scope="row">${esc(row.label)}<small> ${esc(row.typeLabel)}</small></th>${data.labor.metrics.map(m=>`<td>${laborDisplay(row.values[m.id],m)}</td>`).join('')}</tr>`).join('');
    persist();
  }
  function downloadCSV(rows,name,status){
    const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const content='\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
    const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$(status).textContent='已匯出，保留各指標年份、適用範圍與缺值狀態。';
  }
  function parkCSV(){
    const s=selected(),cat=options.find(o=>o.id===parkState.category),care=data.atlas.care;
    const head=['district','selected_slot','park_categories','park_inventory_year','park_metadata_updated','park_checked_date','inventory_record_count','listed_area_m2','area_status','review_serials','population_year','population_all','listed_area_m2_per_person','explicit_unopened_serials','care_facility_date','care_population_year','care_institutions','care_per10000','diabetes_visit_year','diabetes_visit_patients','diabetes_visit_scope','diabetes_mortality_year','diabetes_death_asmr_per100000','diabetes_death_status','mortality_standard','park_source','population_source','care_source_data','park_limitations'];
    const rows=data.atlas.districts.map(name=>{const r=parkRow(name),c=care.rows[name];return [name,[s.a===name?'A':'',s.b===name?'B':''].filter(Boolean).join('/'),cat.categories.join('＋'),data.parks.metadata.sourceYear,data.parks.metadata.sourceMetadataUpdated,data.parks.metadata.retrievedDate,r.rows,r.area,r.status,r.review.join('|'),2025,r.population,r.perPerson,r.unopened.join('|'),care.metadata.facilityDate,2025,c.careInstitutions,c.carePer10k,care.metadata.visitYear,c.visitPatients,'本國籍；戶籍行政區；年度歸戶人數；E08–E13',care.metadata.mortalityYear,c.deathAsmr,c.deathStatus,'WHO 2000；全體人口；糖尿病原死因 E10–E14',data.parks.metadata.sourceUrl,new URL('T1-original.xlsx',location.href).href,new URL('care-outcomes.json',location.href).href,'清冊列載面積/筆數；含未開闢；未去重/不保證無重疊；非開放面積或綠覆率；跨年度比較'];});
    downloadCSV([head,...rows],'taichung-parks-2026-population-2025-diabetes-comparison.csv','parksStatus');
  }
  function laborCSV(){
    const head=['group_id','group','group_type','selected','metric','value','unit','status','source_symbol','survey_year','observation_period','denominator','geographic_scope','survey_population','publication_date','checked_date','pdf_page','source'];
    const rows=groups.flatMap(g=>data.labor.metrics.map(m=>{const v=g.values[m.id];return [g.id,g.label,g.typeLabel,[g.id===laborGroup?'A':'',g.id===laborCompare?'B':''].filter(Boolean).join('/'),m.label,v.value,m.unit,v.status,v.symbol||'',2025,m.period,m.denominator,g.scope,data.labor.population,data.labor.publicationDate,data.checked,v.source.pdfPage,data.labor.sourceUrl];}));
    downloadCSV([head,...rows],'taiwan-workload-night-work-survey-2025.csv','workloadStatus');
  }
  function sourceDetails(){
    const pm=data.parks.metadata;
    $('parksSourceDetails').innerHTML=`<ul class="pw-source-list"><li>提供機關：${esc(pm.provider)}；${esc(pm.sourceFileName)}，${pm.rowCount} 筆、29 區、8 類。</li><li>清冊版本：${pm.sourceYear}；詮釋資料更新：${esc(pm.sourceMetadataUpdated)}；本次下載核對：${esc(pm.retrievedDate)}。逐筆觀察日期未提供，不能將下載日當成現況測量日。</li><li>依清冊明列行政區及原類別彙整；大里 16 筆區碼與區名衝突，未按錯誤區碼歸入和平區。大里、新社綠地的疑義面積保留缺值，其餘類別仍可選。</li><li>同名與同座標列保留；沒有將未開闢用地自行剔除。沒有紀錄的類別顯示 0 筆，僅代表清冊未列，不代表實際沒有。</li><li>授權：<a href="${esc(pm.licenseUrl)}" target="_blank" rel="noopener">${esc(pm.license)}</a>；保留原始 CSV 與原欄位供查核。</li></ul>`;
    $('laborScope').textContent=data.labor.population+'。地區按工作所在地分組，涵蓋北、中、南、東四區；未提供 22 縣市或台中行政區估計值。';
    $('workloadSourceDetails').innerHTML=`<ul class="pw-source-list"><li>調查年度：2025（民國114年）；官方發布：${esc(data.labor.publicationDate)}；本次資料核對：${esc(data.checked)}。</li><li>${esc(data.labor.population)}；有效樣本 ${fmt(data.labor.sampleSize,0)} 份。全國範圍不含金門、連江。</li>${data.labor.metrics.map(m=>`<li><strong>${esc(m.label)}：</strong>${esc(m.period)}；${esc(m.denominator)}。<a href="labor-2025-original.pdf#page=${m.pdfPage}" target="_blank" rel="noopener">原表 PDF 第 ${m.pdfPage} 頁起</a>。</li>`).join('')}<li>「---」表示樣本未滿30，不陳示；「-」表示無數值或無統計；「0.0」表示不及0.05。原符號與缺值狀態保留，不以0補空白。</li><li>中部工作地區含臺中、苗栗、彰化、南投、雲林，不等於臺中市調查值。行業彙總與行業大類可能重疊，不能相加。</li><li>工作條件與健康結果來自不同群體、不同期間，沒有個人連結。研究證據用於理解背景，不套算各區可避免病例或死亡數。</li></ul>`;
    if(data.labor.previews?.length)$('workloadSourceDetails').insertAdjacentHTML('beforeend','<div class="pw-originals">'+data.labor.previews.map(p=>`<figure><a href="${esc(p.file)}" target="_blank" rel="noopener"><img src="${esc(p.file)}" loading="lazy" alt="${esc(p.label)}，包含完整表頭與註腳，點選放大"></a><figcaption>${esc(p.label)} · 點選放大，完整表見 PDF。</figcaption></figure>`).join('')+'</div>');
  }
  async function boot(){
    try{
      document.querySelectorAll('#natureInventory select,#natureInventory button,#workload select,#workload button').forEach(el=>el.disabled=true);
      $('parksCards').textContent='正在載入已核對的公園清冊與人口資料…';$('workloadCards').textContent='正在載入官方勞工調查…';
      const response=await fetch('parks-workload-data.json?v=nature-occupations-20261212');if(!response.ok)throw new Error('資料讀取失敗');data=await response.json();
      if(data.schemaVersion!==1||data.atlas.districts.length!==29||data.parks.districts.length!==29)throw new Error('資料格式不符');
      byDistrict=Object.fromEntries(data.parks.districts.map(r=>[r.name,r]));
      options=[{id:'parks_green',label:'公園＋綠地（原類別）',categories:['公園','綠地']},{id:'all',label:'全部 8 類清冊用地',categories:data.parks.metadata.categories},...data.parks.metadata.categories.map((c,i)=>({id:'category_'+i,label:c,categories:[c]}))];
      groups=data.labor.groups;
      for(const id of ['parksDistrictA','parksDistrictB'])$(id).innerHTML=data.atlas.districts.map(d=>`<option>${esc(d)}</option>`).join('');
      $('parksCategory').innerHTML=options.map(o=>`<option value="${o.id}">${esc(o.label)}</option>`).join('');
      $('workloadGroup').innerHTML=['national','region','occupation','sector','industry'].map(type=>{const list=groups.filter(g=>g.type===type);return list.length?`<optgroup label="${{national:'全國',region:'工作地區',sector:'行業彙總',industry:'行業大類',occupation:'職業大類（工作內容）'}[type]}">${list.map(g=>`<option value="${esc(g.id)}">${esc(g.label)}</option>`).join('')}</optgroup>`:'';}).join('');
      $('workloadCompare').innerHTML=$('workloadGroup').innerHTML;
      restore();ready=true;sourceDetails();renderParks();renderLabor();
      document.querySelectorAll('#natureInventory select,#natureInventory button,#workload select,#workload button').forEach(el=>el.disabled=false);
      document.dispatchEvent(new CustomEvent('atlas-extension-ready'));
    }catch(err){for(const id of ['parksCards','workloadCards']){$(id).innerHTML='<p class="pw-load-error">公園與工時資料暫時無法載入。請重新整理頁面，或開啟下方官方原始檔；既有疾病及照護比較仍可使用。</p>';}}
  }
  $('parksDistrictA').addEventListener('change',e=>districtChange('a',e.target.value));
  $('parksDistrictB').addEventListener('change',e=>districtChange('b',e.target.value));
  $('parksSwap').addEventListener('click',()=>$('swap').click());
  $('parksCategory').addEventListener('change',e=>{parkState.category=e.target.value;renderParks();});
  $('parksMetric').addEventListener('change',e=>{parkState.metric=e.target.value;renderParks();});
  $('workloadGroup').addEventListener('change',e=>{laborGroup=e.target.value;renderLabor();});
  $('workloadCompare').addEventListener('change',e=>{laborCompare=e.target.value;renderLabor();});
  $('parksDownload').addEventListener('click',parkCSV);$('workloadDownload').addEventListener('click',laborCSV);
  $('parks').addEventListener('click',e=>{
    if(!ready)return;
    const target=e.target.closest('[data-parks-target]'),view=e.target.closest('[data-parks-view]'),shape=e.target.closest('[data-park-district]');
    if(target){parkState.target=target.dataset.parksTarget;renderParks();}
    if(view){parkState.view=view.dataset.parksView;renderParks();}
    if(shape){const name=shape.dataset.parkDistrict;districtChange(parkState.target,name);queueMicrotask(()=>{$('parksMap').querySelector(`[data-park-district="${name}"]`)?.focus({preventScroll:true});});}
  });
  $('parks').addEventListener('keydown',e=>{const shape=e.target.closest('[data-park-district]');if(shape&&['Enter',' '].includes(e.key)){e.preventDefault();shape.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
  new MutationObserver(()=>{if(ready)renderParks();}).observe($('careCards'),{childList:true});
  window.addEventListener('popstate',()=>{if(ready){restore();renderParks(true);renderLabor();}});
  boot();
})();
