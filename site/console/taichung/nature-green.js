(() => {
  'use strict';
  const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=(v,n=2)=>Number.isFinite(v)?v.toLocaleString('zh-TW',{minimumFractionDigits:n,maximumFractionDigits:n}):'未提供';
  const palette=['#e9f0e7','#c0d7bb','#8fb58c','#53865a','#24563e'];
  const types={national_forest_recreation_area:'國家森林遊樂區',forestry_culture_park:'林業文化園區',forest_trail:'自然步道'};
  let D, rows, ready=false, state={}, last='';
  const selection=()=>({a:$('districtA').value,b:$('districtB').value});
  function restore(){
    const q=new URLSearchParams(location.search),allowed=$('natureInventory')?['inventory','forest','recreation']:['forest','recreation'];
    state={layer:allowed.includes(q.get('greenLayer'))?q.get('greenLayer'):allowed[0],metric:q.get('forestMetric')==='area'?'area':'share',view:D?.scope==='taichung'&&q.get('forestView')==='urban'?'urban':'all',target:q.get('forestTarget')==='b'?'b':'a',type:Object.hasOwn(types,q.get('recreationType'))?q.get('recreationType'):'all'};
    if(['#forest','#forestSources'].includes(location.hash))state.layer='forest';
    if(['#forestRecreation','#recreationSources'].includes(location.hash))state.layer='recreation';
  }
  function persist(){const u=new URL(location.href);Object.entries({greenLayer:state.layer,forestMetric:state.metric,forestView:state.view,forestTarget:state.target,recreationType:state.type}).forEach(([k,v])=>u.searchParams.set(k,v));history.replaceState(null,'',u);}
  function syncToolbar(){
    if(document.body.dataset.workspace!=='parks')return;
    $('analysisScope').textContent=state.layer==='inventory'?'公園清冊2026／人口2025 · 就醫2024／死亡2025':state.layer==='forest'?'國土利用2024–2025版次 · 就醫2024／死亡2025':'森林遊憩名錄 · 2026-12-12查核，觀察年度未提供';
    $('workspaceDownload').textContent=state.layer==='inventory'?'匯出公園與照護 CSV（29區）':state.layer==='forest'?`匯出森林與照護 CSV（${D.regionCount}${D.regionLabel}）`:'匯出遊憩名錄 CSV';
  }
  function showLayer(){
    if($('natureInventory'))$('natureInventory').hidden=state.layer!=='inventory';
    $('natureExtra').hidden=state.layer==='inventory';$('forest').hidden=state.layer!=='forest';$('forestRecreation').hidden=state.layer!=='recreation';
    document.querySelectorAll('[data-green-layer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.greenLayer===state.layer)));
    $('greenPeriodBadge').textContent=state.layer==='inventory'?'清冊 2026 · 人口 2025':state.layer==='forest'?'國土利用 2024–2025 版次':'名錄快照 2026-12-12';
    document.body.dataset.greenLayer=state.layer;persist();syncToolbar();
  }
  function choose(slot,name){if(!D.atlas.districts.includes(name))return;const el=$('district'+slot.toUpperCase());el.value=name;el.dispatchEvent(new Event('change',{bubbles:true}));render();}
  function selectLayer(layer,hash=true){state.layer=layer;showLayer();if(hash){const u=new URL(location.href);u.hash={inventory:'parks',forest:'forest',recreation:'forestRecreation'}[layer];history.pushState(null,'',u);window.dispatchEvent(new Event('hashchange'));}render();}
  function missing(c){return c.deathStatus==='suppressed'?'官方隱匿死亡率':c.deathStatus==='not_listed'?'原表未列此死因':'未公布';}
  function render(){
    if(!ready)return;
    const s=selection(),key=JSON.stringify([s,state]);if(last===key){syncToolbar();return;}last=key;
    $('natureDistrictA').value=s.a;$('natureDistrictB').value=s.b;$('forestMetric').value=state.metric;$('recreationType').value=state.type;
    const pair=['a','b'].map(slot=>({slot,...rows[s[slot]]}));
    $('forestCards').innerHTML=pair.map(r=>`<article class="pw-district-card ${r.slot}"><h3 class="${r.slot}">${r.slot.toUpperCase()} ${esc(r.name)}</h3><div class="pw-value" data-forest-value="${r.slot}-share">${fmt(r.forestSharePct)} <small>%</small></div><p class="fine">森林利用土地／同表全部統計面積</p><div class="nature-green-share" aria-hidden="true"><i style="width:${r.forestSharePct}%"></i></div><p class="nature-pct-label">${fmt(r.forestAreaHa)} 公頃森林利用土地<br>同表總面積 ${fmt(r.totalClassifiedAreaHa)} 公頃</p><span class="pw-period-pill">2024–2025 調查成果版次</span>${r.forestAreaHa===0?'<p class="fine">原表按 0.01 公頃精度列為 0，不表示沒有樹木或公園。</p>':''}</article>`).join('');
    const care=D.atlas.care.rows, specs=[
      ['森林利用土地面積','2024–2025 版次',pair.map(r=>r.forestAreaHa),2,'公頃','area'],
      ['森林土地占同表面積','森林 10 類／全部 93 類（含水域）',pair.map(r=>r.forestSharePct),2,'%','share'],
      ['糖尿病照護院所密度','名單 2026-11-29／人口 2025',pair.map(r=>care[r.name].carePer10k),3,'家／萬人','carePer10k'],
      ['糖尿病就醫人數',`2024 · 本國籍、戶籍${D.regionLabel}、年度歸戶`,pair.map(r=>care[r.name].visitPatients),0,'人','visitPatients'],
      ['糖尿病標準化死亡率','2025 · 全體人口 · WHO 2000',pair.map(r=>care[r.name].deathAsmr),2,'／十萬人口','deathAsmr']
    ];
    $('forestCompare').innerHTML=`<table><caption class="sr">${esc(s.a)}與${esc(s.b)}森林土地及糖尿病背景比較</caption><thead><tr><th>指標／資料年份</th><th class="a">A ${esc(s.a)}</th><th class="b">B ${esc(s.b)}</th></tr></thead><tbody>${specs.map(([label,period,vals,dp,unit,k])=>`<tr><th scope="row">${label}<small>${esc(period)}</small></th>${vals.map((v,i)=>`<td data-forest-compare="${pair[i].slot}-${k}">${Number.isFinite(v)?`<span class="nature-table-number">${fmt(v,dp)}</span><small>${unit}</small>`:missing(care[pair[i].name])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const sp=state.metric==='share'?{label:'森林土地占同表面積',unit:'%',key:'forestSharePct',cuts:[0,10,30,50,75]}:{label:'森林利用土地面積',unit:'公頃',key:'forestAreaHa',cuts:D.scope==='taichung'?[0,100,1000,10000,50000]:[0,1000,10000,50000,150000]};
    let svg=`<svg viewBox="${D.mapViewBox}" role="group" aria-label="${D.regionCount}${D.regionLabel}${sp.label}地圖" class="map-svg">`;
    for(const p of D.atlas.paths){const v=p.views[state.view];if(!v)continue;const r=rows[p.name],val=r[sp.key],label=`${p.name}，${sp.label} ${fmt(val)} ${sp.unit}，設定${state.target.toUpperCase()}${D.regionLabel}`;svg+=`<path d="${v.d}" fill="${palette[sp.cuts.slice(1).filter(c=>val>=c).length]}" fill-rule="evenodd" class="forest-map-shape" data-forest-district="${esc(p.name)}" role="button" tabindex="0" aria-pressed="${[s.a,s.b].includes(p.name)}" aria-label="${esc(label)}"><title>${esc(label)}</title></path>`;}
    for(const slot of ['a','b']){const p=D.atlas.paths.find(p=>p.name===s[slot]),v=p.views[state.view];if(!v)continue;const c=slot==='a'?'#ad5124':'#237b9a';svg+=`<path d="${v.d}" fill="none" stroke="${c}" stroke-width="3" ${slot==='b'?'stroke-dasharray="6 3"':''} pointer-events="none"/><text class="map-label" x="${v.label[0]}" y="${v.label[1]+(slot==='a'?-9:22)}" text-anchor="middle" fill="${c}" pointer-events="none">${slot.toUpperCase()} ${esc(s[slot])}</text>`;}
    $('forestMap').innerHTML=svg+'</svg><div class="pw-map-legend-swatches" aria-hidden="true">'+palette.map(c=>`<i style="background:${c}"></i>`).join('')+'</div>';
    $('forestLegend').textContent=sp.cuts.map((c,i)=>i===4?fmt(c,0)+'以上':fmt(c,0)+'–'+fmt(sp.cuts[i+1],0)).join(' / ')+' '+sp.unit+'；固定色階僅供辨識，不是健康標準。';
    const outside=pair.filter(r=>!D.atlas.paths.find(p=>p.name===r.name).views[state.view]);
    $('forestMapHint').textContent=(outside.length?outside.map(r=>r.name).join('、')+'在目前視窗外，請切回完整台中。 ':'')+'按行政區統計值著色，非森林實際分布邊界；地圖形狀未用來計算面積。';
    document.querySelectorAll('[data-forest-target]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.forestTarget===state.target)));
    document.querySelectorAll('[data-forest-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.forestView===state.view)));
    $('forestBreakdown').innerHTML=`<table><caption>2024–2025 調查成果版次；官方第三級分類面積，單位公頃</caption><thead><tr><th>森林利用土地類型</th><th>A ${esc(s.a)}</th><th>B ${esc(s.b)}</th></tr></thead><tbody>${Object.keys(pair[0].forestCategories).map(k=>`<tr><th scope="row">${esc(pair[0].forestCategories[k].name)}<small>${k} · ${esc(pair[0].forestCategories[k].definition||D.forest.metadata.forestCategoryDefinitions[k])}</small></th>${pair.map(r=>`<td>${fmt(r.forestCategories[k].areaHa)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    renderRecreation(s);persist();syncToolbar();
  }
  const inRegion=(r,name)=>(D.scope==='taichung'?r.taichungDistricts:r.counties)?.includes(name);
  function renderRecreation(s){
    $('recreationPair').innerHTML=['a','b'].map(slot=>{
      const list=D.recreation.records.filter(r=>inRegion(r,s[slot])&&(state.type==='all'||r.type===state.type)), selectedTypes=state.type==='all'?Object.keys(types):[state.type];
      const sections=selectedTypes.map(t=>{
        const rs=list.filter(r=>r.type===t), label=types[t]+' · '+rs.length+' 筆';
        const cards=rs.length?rs.map(r=>{
          const jurisdictions=(r.jurisdictions||[]).map(j=>typeof j==='string'?j:((j.county||'')+(j.district||''))).join('、')||r.districts.join('、');
          const note=r.crossBoundary||(!Number.isFinite(r.wholeAreaHa)&&t!=='forest_trail')||t==='forestry_culture_park';
          return `<div class="nature-rec-record" data-record-id="${esc(r.id)}"><h5>${esc(r.name)}</h5>${r.crossBoundary?'<span class="nature-cross">跨行政區，整體面積未切分</span>':''}<p>${esc(jurisdictions)}</p>${Number.isFinite(r.wholeAreaHa)?`<p>園區整體面積 <strong>${fmt(r.wholeAreaHa)} 公頃</strong>；不作本${D.regionLabel}綠地面積加總。</p>`:t!=='forest_trail'?(r.areaStatus==='conflicting_official_sources'?'<p>官方來源面積不一致，暫不顯示面積。</p>':'<p>園區面積尚未完成單位與定義核對，本頁不顯示估算值。</p>'):''}${t==='forest_trail'?`<p>步道長度：${Number.isFinite(r.lengthKm)?fmt(r.lengthKm,2)+' 公里':'未提供可採用值'}</p>`:''}${note?`<p>${esc(r.scopeNote)}</p>`:''}<a href="${esc(r.officialUrl)}" target="_blank" rel="noopener">官方介紹與開放公告 ↗</a></div>`;
        }).join(''):'<p class="nature-empty">本名錄未列入；不能視為實際沒有。</p>';
        return t==='forest_trail'&&rs.length&&state.type==='all'?`<details class="nature-trails"><summary>${label} · 展開名錄</summary><p class="fine">可為步道群，可能與園區重疊；不是獨立園區數。</p>${cards}</details>`:`<h4>${label}</h4>${cards}`;
      }).join('');
      return `<article class="nature-rec-list" data-region-slot="${slot}"><h3 class="${slot}">${slot.toUpperCase()} ${esc(s[slot])}</h3><p class="fine">${list.length?list.length+' 筆涉及本'+D.regionLabel+'的名錄紀錄；跨區條目會同時出現。':'本次指定官方來源未列入此類條目，不表示沒有森林或遊憩資源。'}</p>${sections}</article>`;
    }).join('');
  }
  function csv(content,file,status){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',u=URL.createObjectURL(new Blob(['\uFEFF'+content.map(r=>r.map(q).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);$(status).textContent='已匯出，包含來源版本、面積定義及缺值狀態。';}
  function exportForest(){const s=selection(),m=D.atlas.care.metadata;csv([['region','selected_slot','landuse_edition','forest_area_ha','total_same_table_area_ha','forest_share_percent','boundary_version_status','care_facility_date','population_year','care_per10000','diabetes_visit_year','diabetes_visit_patients','mortality_year','diabetes_death_asmr_per100000','death_status','source','limits'],...D.atlas.districts.map(n=>{const r=rows[n],c=D.atlas.care.rows[n];return[n,[s.a===n?'A':'',s.b===n?'B':''].filter(Boolean).join('/'),'2024–2025',r.forestAreaHa,r.totalClassifiedAreaHa,r.forestSharePct,D.forest.metadata.boundaryVersionStatus,m.facilityDate,2025,c.carePer10k,m.visitYear,c.visitPatients,m.mortalityYear,c.deathAsmr,c.deathStatus,D.forest.metadata.sourceUrl,'森林利用土地02全部10類；同CSV93類含水域作分母；非天然林/森林覆蓋率/可使用面積；不與公園或遊憩面積相加；觀察性背景比較；死亡率WHO2000全體人口，隱匿不補零'];})],`${D.scope}-forest-land-use-2024-2025-diabetes.csv`,'natureStatus');}
  function exportRecreation(){const s=selection();csv([['id','name','type','counties','districts','selected_slots','whole_site_area_ha','area_status','area_scope','source_year','checked_date','length_km','official_url','scope_note'],...D.recreation.records.filter(r=>state.type==='all'||r.type===state.type).map(r=>[r.id,r.name,types[r.type],(r.counties||[]).join('|'),r.districts.join('|'),['a','b'].filter(k=>inRegion(r,s[k])).map(k=>k.toUpperCase()).join('/'),r.wholeAreaHa,r.areaStatus||(Number.isFinite(r.wholeAreaHa)?'verified_official_page':'not_applicable'),'whole_site_not_apportioned',r.sourceYear,'2026-12-12',r.lengthKm,r.officialUrl,r.scopeNote])],`${D.scope}-forest-recreation-snapshot-20261212.csv`,'recreationStatus');}
  function sources(){const m=D.forest.metadata;
    $('forestSourceDetails').innerHTML=`<ul class="nature-sources"><li>資料來源：<a href="${esc(m.sourceUrl)}" target="_blank" rel="noopener">${esc(m.sourceTitle)}</a>；提供機關：${esc(m.publisher)}。發布 ${esc(m.sourcePublished)}；查核 2026-12-12。</li><li>版次：${esc(m.surveyEdition)}。森林分工範圍與其他範圍更新頻率不同，不表示所有森林都在 2025 年重新測量。</li><li>原 CSV 的詮釋資料載區界 ${esc(m.boundaryVersionDatasetMetadata)}；<a href="https://www.nlsc.gov.tw/cp.aspx?n=16126" target="_blank" rel="noopener">官方總覽</a>載 ${esc(m.boundaryVersionNlscOverview)}，縣市摘要亦不同。CSV 本身未記區界年月，差異保留；本頁只採原 CSV，不聲稱兩者互相驗證一致。</li><li>${esc(m.numerator)}；${esc(m.denominator)}</li><li>森林分類：<a href="${esc(m.classificationDefinitionUrl)}" target="_blank" rel="noopener">108 年版國土利用分級分類</a>。包括待成林地、苗圃、防火線等，不能改稱天然林或純森林覆蓋。</li><li>官方原表中的零保留為零；缺漏不補值。顯示面積按 0.01 公頃列載，不表示小於此精度的樹木不存在。${D.scope==='national'?'縣市值由原表所屬鄉鎮相加，未套用另一份縣市摘要。':''}</li><li>授權：<a href="${esc(m.licenseUrl)}" target="_blank" rel="noopener">${esc(m.license)}</a>。<a href="nature-green-data.json" download>下載整理後資料與完整限制</a>。</li></ul>`;
    $('recreationSourceDetails').innerHTML=`<ul class="nature-sources"><li>來源：農業部林業及自然保育署／台灣山林悠遊網的園區、文化園區與步道開放名錄。${D.recreation.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join('、')}。</li><li>觀察年度未提供；2026-12-12 為核對日期。名錄與開放公告可能變動，應使用各場所官方頁確認當日資訊。</li><li>跨行政區場所保留涉及地區，面積為整體園區，不按人口或行政區數分攤；沒有可靠單位、定義或官方數值互相衝突的面積不顯示。太平山、滿月圓、阿里山、雙流、知本的原名錄與官方頁不同，保留缺值。武陵跨和平區與宜蘭縣大同鄉，3,714.43 公頃不全算給和平或臺中。</li><li>步道、園區可能重疊，筆數不能當作獨立場所總數，面積也不與森林土地、公園清冊相加。波津加步道原欄位長度不同，保留缺值。</li><li>未收錄全部市府步道、民營遊樂區、國家公園資源；未列不表示沒有。未核定原點位坐標系統，不繪製推測位置或估算距離。</li><li><a href="https://www.forest.gov.tw/opendata" target="_blank" rel="noopener">官方開放資料授權與來源宣告</a>。</li></ul>`;
  }
  async function boot(){try{
    document.querySelectorAll('#natureExtra select,#natureExtra button').forEach(e=>e.disabled=true);
    const response=await fetch('nature-green-data.json?v=nature-20261212');if(!response.ok)throw Error('資料讀取失敗');D=await response.json();
    if(D.schemaVersion!==1||D.forest.districts.length!==D.regionCount||D.atlas.districts.length!==D.regionCount)throw Error('資料格式不符');
    rows=Object.fromEntries(D.forest.districts.map(r=>[r.name,r]));
    for(const id of ['natureDistrictA','natureDistrictB'])$(id).innerHTML=D.atlas.districts.map(n=>`<option>${esc(n)}</option>`).join('');
    restore();ready=true;sources();showLayer();render();document.querySelectorAll('#natureExtra select,#natureExtra button').forEach(e=>e.disabled=false);
    document.dispatchEvent(new CustomEvent('atlas-nature-ready'));if(['#forest','#forestRecreation'].includes(location.hash))requestAnimationFrame(()=>$('parks').scrollIntoView({block:'start'}));
  }catch(e){$('natureExtra').hidden=false;$('forest').hidden=false;$('forestRecreation').hidden=false;$('forestCards').innerHTML='<p class="pw-load-error">森林資料暫時無法載入，請重新整理或查看下方官方來源。既有疾病與公園資料仍可使用。</p>';$('recreationPair').innerHTML='<p class="pw-load-error">遊憩名錄暫時無法載入，請稍後重試。</p>';}}
  document.querySelectorAll('[data-green-layer]').forEach(b=>b.addEventListener('click',()=>{if(ready)selectLayer(b.dataset.greenLayer);}));
  $('natureHeping')?.addEventListener('click',()=>{if(ready){choose('a','和平區');selectLayer('forest');}});
  $('natureDistrictA').addEventListener('change',e=>choose('a',e.target.value));$('natureDistrictB').addEventListener('change',e=>choose('b',e.target.value));$('natureSwap').addEventListener('click',()=>$('swap').click());
  $('forestMetric').addEventListener('change',e=>{state.metric=e.target.value;render();});$('recreationType').addEventListener('change',e=>{state.type=e.target.value;render();});
  $('forestDownload').addEventListener('click',()=>{if(ready)exportForest();});$('recreationDownload').addEventListener('click',()=>{if(ready)exportRecreation();});
  $('parks').addEventListener('click',e=>{if(!ready)return;const t=e.target.closest('[data-forest-target]'),v=e.target.closest('[data-forest-view]'),p=e.target.closest('[data-forest-district]');if(t){state.target=t.dataset.forestTarget;render();}if(v){state.view=v.dataset.forestView;render();}if(p){const name=p.dataset.forestDistrict;choose(state.target,name);queueMicrotask(()=>$('forestMap').querySelector(`[data-forest-district="${name}"]`)?.focus({preventScroll:true}));}});
  $('forestMap').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('[data-forest-district]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
  document.addEventListener('change',()=>queueMicrotask(()=>{if(ready){render();syncToolbar();}}));
  new MutationObserver(()=>{if(ready)render();}).observe($('careCards'),{childList:true});
  new MutationObserver(()=>{if(ready)syncToolbar();}).observe(document.body,{attributes:true,attributeFilter:['data-workspace']});
  const toolbar=$('workspaceDownload').onclick;$('workspaceDownload').onclick=()=>{if(document.body.dataset.workspace==='parks'&&state.layer!=='inventory'){if(!ready)return;(state.layer==='recreation'?exportRecreation:exportForest)();}else toolbar?.();};
  window.addEventListener('hashchange',()=>{if(ready){restore();showLayer();render();}});window.addEventListener('popstate',()=>{if(ready){restore();showLayer();render();}});
  document.addEventListener('atlas-extension-ready',()=>{if(ready){showLayer();render();}});
  boot();
})();
