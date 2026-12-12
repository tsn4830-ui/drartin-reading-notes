(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sexNames={all:'全體',male:'男性',female:'女性'};
const ageNames={'19-44':'19–44歲','45-64':'45–64歲','65-74':'65–74歲','75+':'75歲以上','19+':'19歲以上合併'};
const factors=['forest','pm25','income','older','care','exercise'];
const colors=['#e3ecdb','#c5d8b9','#9fbd92','#6f9869','#39683f'];
const missingNames={source_conflict:'來源待釐清',outside_survey:'未納調查',suppressed:'官方隱匿',not_listed:'官方未列',missing:'未提供',not_available:'未提供'};
let N,C,state,records,countyRows,ready=false,loading=false,toastTimer;
const valid=v=>typeof v==='number'&&Number.isFinite(v);
const fmt=(v,d=1)=>valid(v)?v.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}):'未提供';
const rec=(metric=state.metric,sex=state.sex,age=state.age)=>records.get([metric,sex,age].join('|'));
const statusText=s=>missingNames[s]||'未提供';
function note(text){clearTimeout(toastTimer);$('actionStatus').textContent=text;toastTimer=setTimeout(()=>$('actionStatus').replaceChildren(),9000);}
function readState(){
 const q=new URLSearchParams(location.search),metric=Object.hasOwn(N.metrics,q.get('metric'))?q.get('metric'):'obesity';
 return {metric,age:N.metrics[metric].ages.includes(q.get('age'))?q.get('age'):(N.metrics[metric].ages.includes('19+')?'19+':'19-44'),sex:Object.hasOwn(sexNames,q.get('sex'))?q.get('sex'):'all',a:C.counties.includes(q.get('a'))?q.get('a'):'臺中市',b:C.counties.includes(q.get('b'))?q.get('b'):'臺北市',factor:factors.includes(q.get('factor'))?q.get('factor'):'forest',target:q.get('target')==='b'?'b':'a'};
}
function cleanURL(hash){
 const u=new URL(location.href);u.search='';
 for(const k of ['metric','age','sex','a','b','factor','target'])u.searchParams.set(k,state[k]);
 u.hash=hash||(['#nationalReference','#countyComparison','#dataNotes'].includes(location.hash)?location.hash:'');return u;
}
function save(){history.replaceState(null,'',cleanURL());}
function validate(){
 if(N.schemaVersion!==1||C.schemaVersion!==1||Object.keys(N.metrics).length!==15||N.records.length!==207||C.counties.length!==22||C.rows.length!==22||C.paths.length!==22)throw Error('資料結構不符');
 records=new Map();countyRows=new Map();
 for(const r of N.records){const key=[r.metric,r.sex,r.age].join('|');if(!N.metrics[r.metric]||!Object.hasOwn(sexNames,r.sex)||!N.metrics[r.metric].ages.includes(r.age)||records.has(key)||!valid(r.value)||!Number.isInteger(r.sampleN)||r.sampleN<=0||r.status!=='reported'||(r.standardError!==null&&!valid(r.standardError)))throw Error('參照資料未通過檢查');records.set(key,r);}
 for(const m of Object.values(N.metrics))for(const s of Object.keys(sexNames))for(const a of m.ages)if(!records.has([m.id,s,a].join('|')))throw Error('參照分組不完整');
 for(const r of C.rows){if(!C.counties.includes(r.name)||countyRows.has(r.name))throw Error('縣市不符');for(const id of Object.keys(C.fields)){if(!(r.values[id]===null||valid(r.values[id]))||typeof r.statuses[id]!=='string'||(r.values[id]===null)===(r.statuses[id]==='reported'))throw Error('縣市數值與缺值標記不符');}countyRows.set(r.name,r);}
 if(new Set(C.paths.map(p=>p.name)).size!==22||C.paths.some(p=>!countyRows.has(p.name)||!/^M[-0-9.,LZM ]+$/.test(p.d)))throw Error('地圖路徑不符');
}
function options(){
 let last='',html='';for(const m of Object.values(N.metrics)){if(m.group!==last){if(last)html+='</optgroup>';html+=`<optgroup label="${esc(m.group)}">`;last=m.group;}html+=`<option value="${esc(m.id)}">${esc(m.label)}</option>`;}html+='</optgroup>';$('nutritionMetric').innerHTML=html;
 for(const id of ['countyA','countyB'])$(id).innerHTML=C.counties.map(n=>`<option>${esc(n)}</option>`).join('');
 $('countyFactor').innerHTML=factors.map(id=>`<option value="${id}">${esc(C.fields[id].label)} · ${esc(C.fields[id].year)}</option>`).join('');
 $('fieldDefinitions').innerHTML='<h3>全國成人參照 · 2021–2025</h3>'+Object.values(N.metrics).map(m=>`<article class="field-definition"><h4>${esc(m.label)} · ${esc(m.unit)}</h4><p>${esc(m.definition)} ${esc(m.limit)}</p><p class="fine">${m.ages.map(a=>ageNames[a]).join('、')}；全體／男性／女性。<a href="${esc(N.metadata.sourceUrl)}" target="_blank" rel="noopener noreferrer">國健署原報告</a></p></article>`).join('')+'<h3>縣市比較 · 每項資料期另列</h3>'+Object.values(C.fields).map(f=>`<article class="field-definition"><h4>${esc(f.label)} · ${esc(f.year)}</h4><p>${esc(f.definition)}</p><p class="fine">單位：${esc(f.unit)}；適用範圍：${esc(f.scope)}。<a href="${esc(f.sourceUrl)}" target="_blank" rel="noopener noreferrer">官方來源${f.sourceTable?' · 表'+esc(f.sourceTable):''}</a></p></article>`).join('');
}
function renderNational(message=''){
 const m=N.metrics[state.metric],r=rec();
 $('nutritionMetric').value=state.metric;$('nutritionSex').value=state.sex;
 $('nutritionAge').innerHTML=m.ages.map(a=>`<option value="${a}">${ageNames[a]}</option>`).join('');$('nutritionAge').value=state.age;
 $('nationalAnnouncement').textContent=message||`${ageNames[state.age]} · ${sexNames[state.sex]} · ${m.label}，2021–2025 全國參照。`;
 $('nationalMetricTitle').textContent=m.label;$('nationalDefinition').textContent=m.definition;
 $('nationalEstimateType').textContent=m.estimateType==='weighted_proportion'?'加權比例':'加權平均';
 $('sexCards').innerHTML=['all','male','female'].map(sex=>{const v=rec(state.metric,sex);return `<button type="button" class="sex-card" data-sex="${sex}" aria-pressed="${state.sex===sex}"><span class="card-label">${sexNames[sex]} · ${ageNames[state.age]}</span><span class="selected">${state.sex===sex?'目前選取':'點選查看年齡分組'}</span><span class="value">${fmt(v.value,m.decimals)}</span><span class="unit">${esc(m.unit)}</span><span class="card-meta">有效樣本 n = ${fmt(v.sampleN,0)}<br>標準誤 SE：${v.standardError===null?'原表未提供':fmt(v.standardError,2)}${valid(v.weightedPopulationThousands)?`<br>加權人口 ${fmt(v.weightedPopulationThousands,1)} 千人`:''}</span></button>`;}).join('');
 const ages=['19-44','45-64','65-74','75+'],rs=ages.map(a=>rec(state.metric,state.sex,a));
 const top=m.unit==='%'?100:Math.ceil(Math.max(...rs.map(x=>x.value))/Math.pow(10,Math.floor(Math.log10(Math.max(...rs.map(x=>x.value))))))*Math.pow(10,Math.floor(Math.log10(Math.max(...rs.map(x=>x.value)))));
 $('ageChartTitle').textContent=`${sexNames[state.sex]}的年齡分布 · ${m.unit}`;
 $('ageChart').innerHTML=rs.map(v=>`<div class="bar-row ${state.age===v.age?'active':''}"><button type="button" data-age="${v.age}" aria-pressed="${state.age===v.age}">${ageNames[v.age]}</button><div class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${100*v.value/top}%"></span></div><span class="bar-value">${fmt(v.value,m.decimals)}</span></div>`).join('')+`<div class="bar-axis" aria-hidden="true"><span>0</span><span>${fmt(top,m.decimals)} ${esc(m.unit)}</span></div>${m.ages.includes('19+')?'<p class="fine">19歲以上合併值另列於上方卡片，與各年齡組重疊。</p>':''}`;
 $('nationalLimit').textContent=m.limit;
 $('nationalPrecision').textContent=`目前分組的有效樣本為 ${fmt(r.sampleN,0)} 人。${r.standardError===null?'此比例原表未列標準誤與信賴區間。':`原表標準誤 SE 為 ${fmt(r.standardError,2)} ${m.unit}；未另提供此估計的95%信賴區間。`}${valid(r.median)?`同表中位數為 ${fmt(r.median,m.decimals)} ${m.unit}，卡片仍顯示平均。`:''}`;
 $('nationalSourceMeta').innerHTML=`<p><strong>表 ${esc(r.table)}</strong> · 印刷 ${r.printedPage} 頁／PDF ${r.pdfPage} 頁 · ${sexNames[state.sex]}、${ageNames[state.age]}</p><p class="fine">來源：衛生福利部國民健康署，2021–2025國民營養健康狀況變遷調查，2026-12-02公布。完整原頁含表頭、各列與註腳；點圖可放大。</p>`;
 $('nationalImageLink').href=r.originalImage;$('nationalSourceImage').src=r.originalImage;$('nationalSourceImage').alt=`表${r.table}完整官方原表與註腳，包含${m.label}；點選放大。`;$('nationalImageCaption').textContent=`原始報告表${r.table}，印刷${r.printedPage}／PDF${r.pdfPage}頁。未裁切或重新繪製原表。`;
 $('nationalTableCaption').textContent=`${sexNames[state.sex]} · ${ageNames[state.age]} · 2021–2025加權估計`;
 $('nationalTable').innerHTML=Object.values(N.metrics).map(f=>{const v=rec(f.id);return `<tr><th scope="row"><button type="button" data-metric="${f.id}">${esc(f.label)}</button></th>${v?`<td>${fmt(v.value,f.decimals)} ${esc(f.unit)}</td><td>${fmt(v.sampleN,0)}</td><td>${v.standardError===null?'未提供':fmt(v.standardError,2)}</td><td><a href="${esc(N.metadata.originalPdf)}#page=${v.pdfPage}" target="_blank" rel="noopener">${esc(v.table)} ↗</a></td>`:'<td colspan="4" class="value-missing">原表未提供19歲以上合併估計；可選成人分齡組。</td>'}</tr>`;}).join('');
}
function countyValue(row,id){const f=C.fields[id];return valid(row.values[id])?`${fmt(row.values[id],f.decimals)} ${f.unit}`:statusText(row.statuses[id]);}
function renderMap(){
 const fill=v=>valid(v)?colors[v<35?0:v<38?1:v<41?2:v<44?3:4]:'url(#missingCounty)';
 const insets=['金門縣','連江縣','澎湖縣'].map((name,i)=>`<rect x="8" y="${25+i*160}" width="120" height="155" rx="12" fill="none" stroke="#c9d9d2"/><text x="68" y="${161+i*160}" text-anchor="middle" class="map-label">${name}</text>`).join('');
 $('countyMap').innerHTML=`<svg viewBox="0 0 530 650" role="group" aria-label="2025過重或肥胖縣市地圖；可用鍵盤選取縣市"><defs><pattern id="missingCounty" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#f3f2e9"/><path d="M0 7L7 0" stroke="#9a9c8f" stroke-width="1"/></pattern></defs>${insets}${C.paths.map(p=>{const row=countyRows.get(p.name),selected=[state.a===p.name?'selected-a':'',state.b===p.name?'selected-b':''].join(' ');return `<path class="county-path ${selected}" d="${p.d}" fill="${fill(row.values.overweight)}" fill-rule="evenodd" role="button" tabindex="0" data-county="${esc(p.name)}" data-surface="map" aria-label="${esc(p.name)}，過重或肥胖${esc(countyValue(row,'overweight'))}；選為${state.target.toUpperCase()}" aria-pressed="${p.name===state[state.target]}"><title>${esc(p.name)}：${esc(countyValue(row,'overweight'))}</title></path>`;}).join('')}<g id="mapLabels" aria-hidden="true"></g></svg>`;
 const labels=[];
 for(const name of new Set([state.a,state.b])){const path=[...$('countyMap').querySelectorAll('path[data-county]')].find(p=>p.dataset.county===name),box=path.getBBox(),a=state.a===name,b=state.b===name;labels.push(`<text class="map-label" x="${Math.min(455,Math.max(65,box.x+box.width/2))}" y="${box.y+box.height/2}" text-anchor="middle" fill="${a?'#a55024':'#206b86'}">${a&&b?'A/B':a?'A':'B'} ${esc(name)}</text>`);}
 $('mapLabels').innerHTML=labels.join('');
 $('mapLegend').innerHTML=['<35','35–<38','38–<41','41–<44','≥44'].map((l,i)=>`<span><i style="background:${colors[i]}"></i>${l.replace('<','&lt;')}%</span>`).join('')+'<span><i style="background:repeating-linear-gradient(135deg,#f3f2e9,#f3f2e9 3px,#9a9c8f 3px,#9a9c8f 4px)"></i>待釐清</span>';
}
function renderScatter(){
 const id=state.factor,f=C.fields[id],rows=C.rows.filter(r=>valid(r.values.overweight)&&valid(r.values[id]));
 const xmax=id==='forest'||id==='exercise'||id==='older'?100:Math.ceil(Math.max(...rows.map(r=>r.values[id]))/Math.pow(10,Math.floor(Math.log10(Math.max(...rows.map(r=>r.values[id]))))))*Math.pow(10,Math.floor(Math.log10(Math.max(...rows.map(r=>r.values[id])))));
 const x=v=>70+v/xmax*455,y=v=>430-v/50*360;
 let svg='<svg viewBox="0 0 620 535" role="group" aria-label="縣市散點圖，橫軸為所選環境因素，縱軸為過重或肥胖比例"><title>'+esc(f.label)+'與2025過重或肥胖比例</title>';
 for(let i=0;i<=5;i++){const v=i*10;svg+=`<path d="M70 ${y(v)}H525" stroke="#e0e8dc"/><text x="60" y="${y(v)+4}" text-anchor="end" font-size="12" fill="#5b6e65">${v}%</text>`;const xv=xmax*i/5;svg+=`<text x="${x(xv)}" y="453" text-anchor="middle" font-size="12" fill="#5b6e65">${id==='income'?fmt(xv/10000,0)+'萬':fmt(xv,id==='care'?1:0)}</text>`;}
 svg+='<path d="M70 70V430H525" fill="none" stroke="#879b87"/><text x="70" y="33" font-size="13" fill="#203f38">2025 過重或肥胖（%）</text>';
 const sorted=rows.slice().sort((a,b)=>Number(a.name===state.a||a.name===state.b)-Number(b.name===state.a||b.name===state.b));
 for(const r of sorted){const a=r.name===state.a,b=r.name===state.b;let px=x(r.values[id]),py=y(r.values.overweight);svg+=`<g class="scatter-point ${a?'slot-a':''} ${b?'slot-b':''}" data-county="${esc(r.name)}" data-surface="scatter" tabindex="0" role="button" aria-pressed="${r.name===state[state.target]}" aria-label="${esc(r.name)}，${esc(f.label)}${esc(countyValue(r,id))}；過重或肥胖${esc(countyValue(r,'overweight'))}；選為${state.target.toUpperCase()}"><title>${esc(r.name)}：${esc(f.label)} ${esc(countyValue(r,id))}；過重或肥胖 ${esc(countyValue(r,'overweight'))}</title><circle cx="${px}" cy="${py}" r="${a||b?7:5}"/>${a||b?`<text x="${px+(px>390?-10:10)}" y="${py+(b&&!a?24:-13)}" text-anchor="${px>390?'end':'start'}" fill="${a?'#a55024':'#206b86'}">${a&&b?'A/B':a?'A':'B'} ${esc(r.name)}</text>`:''}</g>`;}
 svg+=`<text x="298" y="489" text-anchor="middle" font-size="13" fill="#203f38">${esc(f.label)}（${esc(f.unit)}）</text><text x="298" y="512" text-anchor="middle" font-size="11" fill="#5b6e65">${esc(f.year)}</text></svg>`;
 $('countyScatter').innerHTML=svg;$('countyScatterTitle').textContent=`${f.label} × 過重或肥胖`;
 const omitted=C.rows.filter(r=>!valid(r.values.overweight)||!valid(r.values[id])).map(r=>`${r.name}（${!valid(r.values.overweight)?'體位'+statusText(r.statuses.overweight):f.label+statusText(r.statuses[id])}）`);
 $('scatterCoverage').textContent=`本圖 ${rows.length} / 22 縣市有兩項數值。未繪入：${omitted.join('、')||'無'}。`;
 $('factorDefinition').textContent=`${f.year} · ${f.scope}。${f.definition}`;
}
function renderCounty(message=''){
 $('countyA').value=state.a;$('countyB').value=state.b;$('countyFactor').value=state.factor;
 document.querySelectorAll('[data-target]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.target===state.target)));
 const a=countyRows.get(state.a),b=countyRows.get(state.b);
 $('countyAnnouncement').textContent=message||`A ${state.a}／B ${state.b}；點圖更換 ${state.target.toUpperCase()}。全國營養參照不隨縣市變動。`;
 $('countyCards').innerHTML=[['a',a],['b',b]].map(([slot,r])=>`<article class="slot-${slot}"><h3>${slot.toUpperCase()} ${esc(r.name)}</h3><span class="metric">2025 過重或肥胖（合併）</span><div class="number ${valid(r.values.overweight)?'':'missing'}">${valid(r.values.overweight)?fmt(r.values.overweight,1)+' <small>%</small>':statusText(r.statuses.overweight)}</div><p>規律運動：${fmt(r.values.exercise,1)}%</p><p>未加權訪問樣本 ${fmt(r.sampleN,0)} 人</p><p class="fine">非另列BMI有效分母，不能據此推算信賴區間。</p></article>`).join('');
 renderMap();renderScatter();
 $('countyTableCaption').textContent=`A ${state.a}與B ${state.b}；不同資料期的描述性比較`;
 $('countyTableHead').innerHTML=`<tr><th scope="col">指標／資料期與適用範圍</th><th scope="col" class="a">A ${esc(state.a)}</th><th scope="col" class="b">B ${esc(state.b)}</th><th scope="col">差距 B − A</th></tr>`;
 $('countyTableBody').innerHTML=Object.entries(C.fields).map(([id,f])=>{const av=a.values[id],bv=b.values[id],d=valid(av)&&valid(bv)?bv-av:null;const delta=valid(d)?`${d>0?'+':''}${fmt(d,f.decimals)} ${f.unit==='%'?'百分點':f.unit}`:'不比較';return `<tr data-field="${id}"><th scope="row">${esc(f.label)}<small>${esc(f.year)} · ${esc(f.scope)}</small><small><a href="${esc(f.sourceUrl)}" target="_blank" rel="noopener noreferrer">官方來源${f.sourceTable?' · 表'+esc(f.sourceTable):''}</a></small></th><td data-slot="a" ${valid(av)?'':'class="value-missing"'}>${esc(countyValue(a,id))}</td><td data-slot="b" ${valid(bv)?'':'class="value-missing"'}>${esc(countyValue(b,id))}</td><td>${esc(delta)}</td></tr>`;}).join('');
 $('sameCountyNote').textContent=state.a===state.b?'A、B目前是相同縣市；有值項目差距為0，缺值仍不比較。':'死亡率為原死因年齡標準化率；不是就醫者的死亡比例，也不表示院所品質。';
 const u=new URL('../taiwan/',location.href);u.search=new URLSearchParams({a:state.a,b:state.b,d1:'dm',d2:'kidney',year:'2025',sex:'all',metric:'asmr',careRate:'asmr'});u.hash='diabetesCare';$('toCare').href=u;u.hash='forest';$('toForest').href=u;
}
function changeNational(changes){
 Object.assign(state,changes);let message='';if(!N.metrics[state.metric].ages.includes(state.age)){state.age='19-44';message='此飲食原表沒有19歲以上合併值，已切換為19–44歲；未補估合併數值。';}
 renderNational(message);save();
}
function changeCounty(changes,message=''){Object.assign(state,changes);renderCounty(message);save();}
function download(name,rows){
 const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);note('已下載 CSV；缺值保留空白，資料期、適用範圍及來源隨列保留。');
}
function downloadNational(){const header=['指標代碼','指標','性別','年齡','加權估計','單位','有效樣本n','加權人口_千人','標準誤SE','95%信賴區間','原表中位數','狀態','調查期間','公布日期','適用範圍','原表','印刷頁','PDF頁','定義','解讀限制','來源','來源SHA256','本頁選取'];download('全國成人營養參照_2021-2025.csv',[header,...N.records.map(r=>{const m=N.metrics[r.metric];return [r.metric,m.label,sexNames[r.sex],ageNames[r.age],r.value,m.unit,r.sampleN,r.weightedPopulationThousands,r.standardError,r.confidenceInterval,r.median,r.status,r.surveyPeriod,r.publicationDate,N.metadata.scope,r.table,r.printedPage,r.pdfPage,m.definition,m.limit,r.sourceUrl,r.sourceSha256,r.metric===state.metric&&r.sex===state.sex&&r.age===state.age?'是':''];})]);}
function downloadCounty(){const rows=[['縣市','指標代碼','指標','數值','單位','狀態','資料期','適用範圍','定義','未加權縣市訪問數_非BMI有效分母','來源','比較選取']];for(const r of C.rows)for(const [id,f]of Object.entries(C.fields))rows.push([r.name,id,f.label,r.values[id],f.unit,r.statuses[id],f.year,f.scope,f.definition,['overweight','exercise'].includes(id)?r.sampleN:'',f.sourceUrl,[r.name===state.a?'A':'',r.name===state.b?'B':''].filter(Boolean).join('/')]);download('22縣市環境與體位_各資料期另列.csv',rows);}
async function share(hash){const u=cleanURL(hash).href;try{if(!navigator.clipboard)throw Error('無剪貼簿');await navigator.clipboard.writeText(u);note('已複製目前選項連結。');}catch{clearTimeout(toastTimer);$('actionStatus').replaceChildren(document.createTextNode('請複製連結：'));const a=document.createElement('a');a.href=u;a.textContent=u;$('actionStatus').append(a);}}
function bind(){
 $('nutritionMetric').addEventListener('change',e=>changeNational({metric:e.target.value}));$('nutritionAge').addEventListener('change',e=>changeNational({age:e.target.value}));$('nutritionSex').addEventListener('change',e=>changeNational({sex:e.target.value}));
 $('countyA').addEventListener('change',e=>changeCounty({a:e.target.value}));$('countyB').addEventListener('change',e=>changeCounty({b:e.target.value}));$('countyFactor').addEventListener('change',e=>changeCounty({factor:e.target.value}));$('swapCounties').addEventListener('click',()=>changeCounty({a:state.b,b:state.a},'已交換 A 與 B；指標及全國參照保持原選項。'));
 $('downloadNational').addEventListener('click',downloadNational);$('downloadCounty').addEventListener('click',downloadCounty);
 document.addEventListener('click',e=>{if(!ready)return;const t=e.target.closest('[data-sex],[data-age],[data-metric],[data-target],[data-county],[data-share]');if(!t)return;if(t.dataset.sex){changeNational({sex:t.dataset.sex});document.querySelector(`[data-sex="${state.sex}"]`)?.focus({preventScroll:true});}else if(t.dataset.age){changeNational({age:t.dataset.age});document.querySelector(`[data-age="${state.age}"]`)?.focus({preventScroll:true});}else if(t.dataset.metric){changeNational({metric:t.dataset.metric});document.querySelector(`[data-metric="${state.metric}"]`)?.focus({preventScroll:true});}else if(t.dataset.target)changeCounty({target:t.dataset.target});else if(t.dataset.county){const name=t.dataset.county,surface=t.dataset.surface;changeCounty({[state.target]:name});[...document.querySelectorAll(`[data-surface="${surface}"]`)].find(el=>el.dataset.county===name)?.focus({preventScroll:true});}else if(t.dataset.share)share(t.dataset.share);});
 document.addEventListener('keydown',e=>{const t=e.target.closest('[data-county]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
 window.addEventListener('popstate',()=>{if(!ready)return;state=readState();renderNational();renderCounty();});
}
async function load(){
 if(loading)return;loading=true;$('loadRecovery').hidden=true;$('loadStatus').hidden=false;$('loadStatus').classList.remove('error');$('loadStatus').textContent='正在載入已核對的公開統計…';
 try{const fetchData=async path=>{const r=await fetch(path);if(!r.ok)throw Error('資料讀取失敗');return r.json();};[N,C]=await Promise.all([fetchData('nutrition-data.json?v=6042ab08fbdf'),fetchData('county-data.json?v=cb0e53c7cd84')]);validate();state=readState();options();$('nationalContent').hidden=false;$('countyContent').hidden=false;renderNational();renderCounty();$('nationalControls').disabled=false;$('countyControls').disabled=false;$('loadStatus').hidden=true;if(!ready)bind();ready=true;save();requestAnimationFrame(()=>{if(['#nationalReference','#countyComparison','#dataNotes'].includes(location.hash))document.querySelector(location.hash)?.scrollIntoView();});}
 catch{ready=false;$('nationalControls').disabled=true;$('countyControls').disabled=true;$('nationalContent').hidden=true;$('countyContent').hidden=true;$('loadStatus').classList.add('error');$('loadStatus').textContent='資料尚未載入，或未通過完整性檢查。暫不呈現數值；請重試，或使用下方官方原始報告。';$('loadRecovery').hidden=false;}
 finally{loading=false;}
}
$('retry').addEventListener('click',load);load();
})();
