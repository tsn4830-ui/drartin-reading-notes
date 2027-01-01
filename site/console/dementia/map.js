(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {areas,items,url,borders,anchor}=window.DementiaMap;
const shapes=window.atlasFacts.shapes;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const link=(src,text)=>`<a href="${esc(src)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
const nfmt=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}):'未公布';
const opts=entries=>entries.map(([id,s])=>`<option value="${esc(id)}">${esc(s)}</option>`).join('');
const fg=['#daeee8','#a6d9c7','#63b9a6','#298e80','#095655'];
const kind={center:'共照中心',post:'社區據點',house:'團體家屋'};
const doc={door:'門牌比對',institution:'同址院所',cluster:'同門牌多樓層'};
const ageLabel=['50–64','65–69','70–74','75–79','80–84','85–89','90+'];
const ageRate=[0.10,2.40,5.16,9.10,16,20.04,29.45];
const origins={n:'全國',t:'臺中市'};
const defaultPair={n:['臺中市','臺北市'],t:['沙鹿區','清水區']};
const qry=new URLSearchParams(location.search);
let scope,rows,names,m,ref,period,metrics,pair,from,focus='a',page,tableOrder='desc';
let sectionMap,markers,geom,tiles,active='',visible=[],activeArea='',kindPick='',latest=0;
const tc=()=>scope==='t';
const region=r=>tc()?r.town:r.county;
const layer=()=>tc()?'taichung':'taiwan';
const nav=()=>['#sites','#methods','#reach','#diabetes'].includes(location.hash)?location.hash.slice(1):'compare';
const areaOptions=()=>names.map(s=>[s,s]);
function pickScope(v,initialize=false){
 scope=v;ref=origins[v];rxReset(initialize);rows=areas[v];names=Object.keys(rows).filter(n=>n!==ref);
 period=tc()?'2026.09':'2026.04';
 const roster='依機構地址統計名冊筆數。同址可有多項服務，服務範圍可能跨區。';
 const model='以 2025 年底戶籍人口套用年齡別盛行率，反映人口結構下的推估需求。';
 const density='2026 年名冊筆數除以 2025 年推估人數換算。跨期規劃指標，未計服務量能及跨區使用。';
 const fields={
 recognition:['診斷比率','%',1,'2024','三套系統掌握的確診人數 ÷ 同年衛福部推估人數。比率也受系統收錄範圍影響。'],
 expected:['官方推估人數','人',0,'2024','衛福部按 2024 年底人口與年齡別盛行率推估。'],
 confirmed:['系統掌握確診人數','人',0,'2024','失智、照管與身障系統合併去重，排除死亡者。全國完整登錄人數仍無法由此得知。'],
 delta:['推估與紀錄差額','人',0,'2024','同年推估減去系統掌握人數，含推估誤差與資料涵蓋差異，無法推定漏診人數。'],
 est:['年齡模型推估人數','人',0,'2025',model],
 estRate:['每千居民推估人數','人',2,'2025','以年齡模型推估人數除以全體人口，再乘 1,000。此數值未直接測量當地盛行率。'],
 older:['65 歲以上人口','人',0,'2025','年底戶籍人口，含年滿 65 歲者。'],
 senior:['65 歲以上人口比例','%',2,'2025','年底 65 歲以上戶籍人口占當地總戶籍人口的比例。'],
 centerVol:['共照中心服務人數','人',0,'2025','失智照護服務管理系統年度服務量，與確診存量、其他服務量可能重疊。'],
 postVol:['據點服務量（含照顧者）','人',0,'2025','2025 年含一般型及權責型據點的失智個案與照顧者，不可當作患者人數。'],
 center:['失智共同照護中心','筆',0,period,roster],
 post:['失智社區服務據點','筆',0,period,'含一般型及權責型。'+roster],
 house:['失智團體家屋','筆',0,period,roster],
 supply:['每千名推估者的據點數','筆',2,'2026 / 2025',density],
 centers:['每萬名推估者的共照中心數','筆',2,'2026 / 2025',density]
 };
 metrics=Object.fromEntries(Object.entries(fields).filter(([k])=>k in rows[ref]));
 m=initialize&&Object.hasOwn(metrics,qry.get('metric'))?qry.get('metric'):tc()?'est':'recognition';
 pair=defaultPair[v].slice();
 if(initialize){
  ['a','b'].forEach((k,i)=>{if(names.includes(qry.get(k)))pair[i]=qry.get(k)});
  if(pair[0]===pair[1])pair[1]=names.find(n=>n!==pair[0]);
 }
 from=tc()?'臺中市衛生局 2026 年 9 月 30 日':'衛福部 2026 年 4 月';
 focus='a';active='';activeArea=pair[0];kindPick='';
 if(initialize){
  if(qry.get('area')==='all')activeArea='';
  else if(names.includes(qry.get('area')))activeArea=qry.get('area');
  if(Object.hasOwn(kind,qry.get('kind'))&&!(tc()&&qry.get('kind')==='house'))kindPick=qry.get('kind');
 }
 $('national').setAttribute('aria-pressed',!tc());$('city').setAttribute('aria-pressed',tc());
 $('metric').innerHTML=opts(Object.entries(metrics).map(([k,[t,,,y]])=>[k,t+' · '+y]));
 $('areaA').innerHTML=$('areaB').innerHTML=opts(areaOptions());
 $('district').innerHTML=opts([['',ref+'全部'],...areaOptions()]);
 $('query').value='';
 $('kind').innerHTML=opts([['','所有服務'],...Object.entries(kind).filter(([k])=>!(tc()&&k==='house'))]);
 $('district').value=activeArea;$('kind').value=kindPick;
 if(initialize&&nav()==='sites'){
  const rec=items.find(r=>r.scope===v&&r.id===qry.get('site'));
  if(rec){active=rec.id;activeArea=region(rec);$('district').value=activeArea;if(kindPick&&kindPick!==rec.kind)kindPick=$('kind').value=''}
 }
 go();
}
function sync(){
 const u=new URL(location.href);u.search='';
 const p=u.searchParams;
 p.set('scope',layer());p.set('a',pair[0]);p.set('b',pair[1]);p.set('metric',m);
 if(page==='sites'){
  p.set('area',activeArea||'all');if(kindPick)p.set('kind',kindPick);if(active)p.set('site',active);
 }
 rxSync(p);if(u.href!==location.href)history.replaceState(null,'',u.href);
}
function go(){
 page=nav();
 if(page==='methods')$('evidence').hidden=false;
 $('comparison').hidden=page!=='compare';$('directory').hidden=page!=='sites';$('evidence').hidden=page!=='methods';
 $('export').hidden=page==='methods';
 $('lead').textContent=page==='sites'?from+'名冊，查詢服務地址與聯繫方式。':page==='methods'?'讀懂推估、確診紀錄與服務量的差別。':tc()?'比較行政區人口結構與照護資源。區級確診及服務人數尚無可比資料。':'對照兩地的失智症推估、確診紀錄與照護資源。';
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('extension').hidden=!['diabetes','reach'].includes(page);if(!$('extension').hidden){rxPage();return}if(page==='compare')render();
 else if(page==='sites'){setupMap();filterSites(active);sectionMap.invalidateSize();if(active)selectSite(active)}
 else {sources();sync()}
}
function change(which,n){
 const i=which==='a'?0:1;
 if(pair[1-i]===n)pair.reverse();else pair[i]=n;
 focus=which;activeArea=pair[0];active='';$('district').value=activeArea;$('query').value='';
 render();
}
const num=(n,k=m)=>nfmt(rows[n][k],metrics[k][2]);
const value=(n,k=m)=>num(n,k)+' '+metrics[k][1];
const desc=n=>n+' · '+value(n);
function render(){
 $('areaA').value=pair[0];$('areaB').value=pair[1];$('metric').value=m;
 $('aimA').setAttribute('aria-pressed',focus==='a');$('aimB').setAttribute('aria-pressed',focus==='b');
 plot();compare();detail();listing();sync();
 $('notes').innerHTML=`資料依指標分年顯示。${tc()?'未將縣市確診及服務人數拆分至各區。':'確診紀錄來自三套行政系統。'}${from}名冊依地址分區，筆數不代表可用名額。 <a href="#methods">查看定義與原始資料 ↗</a>`;
}
function plot(){
 const [label,unit,dp,year]=metrics[m],paths=shapes[layer()];
 const values=names.map(n=>Number(rows[n][m].toFixed(dp))).sort((a,b)=>a-b);
 const lo=values[0],hi=values.at(-1),spread=hi-lo;
 const cssColor=n=>fg[spread?Math.min(4,Math.floor(5*(Number(rows[n][m].toFixed(dp))-lo)/spread)):0];
 const insets=tc()?'':[['金門縣',25],['連江縣',185],['澎湖縣',345]].map(([n,y])=>`<g class="isle" data-name="${n}"><rect x="8" y="${y}" width="120" height="155" rx="11"/><text x="68" y="${y+135}">${n}</text></g>`).join('');
 $('canvas').innerHTML=`<svg viewBox="0 0 ${tc()?'760 500':'530 650'}" aria-label="${label}，點選更換 ${focus.toUpperCase()} 區" role="group">${insets}${names.map(n=>`<path class="zone" tabindex="0" role="button" data-name="${n}" aria-label="${desc(n)}" aria-pressed="${pair[focus==='a'?0:1]===n}" fill="${cssColor(n)}" d="${paths[n]}"/>`).join('')}${pair.map((n,i)=>`<path class="outline ${i?'b':'a'}" d="${paths[n]}"/>`).join('')}</svg>`;
 const svg=$('canvas').firstChild;
 const boxes=[];
 pair.forEach((n,i)=>{
  const w=tc()?760:530,h=tc()?500:650;
  const [x,y]=anchor[layer()][n];
  const left=x>w*.58;
  let tx=Math.min(w-64,Math.max(64,x+(left?-1:1)*(tc()?128:85))),ty=Math.max(27,Math.min(h-27,y+(i?-46:44)));
  if(i&&Math.abs(tx-boxes[0].tx)<130&&Math.abs(ty-boxes[0].ty)<47)ty=boxes[0].ty+(ty>h/2?-59:59);
  boxes.push({tx,ty});
  svg.insertAdjacentHTML('beforeend',`<g class="maplabel ${i?'b':'a'}" aria-hidden="true"><path d="M${x} ${y}L${tx} ${ty}"/><circle cx="${x}" cy="${y}" r="5"/><rect x="${tx-61}" y="${ty-19}" width="122" height="38" rx="9"/><text x="${tx}" y="${ty+7}">${i?'B':'A'} ${n}</text></g>`);
 });
 const read=n=>$('readout').textContent=desc(n);
 read(pair[focus==='a'?0:1]);
 for(const p of svg.querySelectorAll('[data-name]')){
  const n=p.dataset.name;p.onpointerenter=p.onfocus=()=>read(n);
  p.onclick=()=>change(focus,n);
  p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();change(focus,n);$('canvas').querySelector('.zone[data-name="'+n+'"]').focus({preventScroll:true})}};
 }
 $('period').textContent=year+' · '+label;
 $('range').textContent=tc()?'依區界分色':'離島另圖，比例不同';
 $('legend').innerHTML=`<span>${nfmt(lo,dp)}</span><div title="由淺至深，等距分五級">${fg.map(c=>`<i style="background:${c}"></i>`).join('')}</div><span>${nfmt(hi,dp)} ${unit}</span>`;
}
function compare(){
 const [a,b]=pair,[label,unit,d,,note]=metrics[m],absolute=d===0,all=absolute?[a,b]:[a,b,ref];
 const max=Math.max(...all.map(n=>rows[n][m]),['%'].includes(unit)?100:1);
 const diff=Number(num(a).replaceAll(',',''))-Number(num(b).replaceAll(',',''));
 const delta=diff===0?'兩地顯示值相同':`${a}比${b}${diff>0?'高':'低'} ${nfmt(Math.abs(diff),d)} ${unit==='%'?'個百分點':unit}`;
 $('focus').innerHTML=`<div class="titleLine"><h2>${label}</h2><span class="period">${metrics[m][3]}</span></div><div class="bars">${all.map((n,i)=>`<div class="barRow ${['a','b','avg'][i]}"><span>${n}</span><div class="track"><i style="width:${rows[n][m]/max*100}%"></i></div><strong>${num(n)} <small>${unit}</small></strong></div>`).join('')}</div><p class="difference">${delta}${absolute?`<small>${ref}合計 ${value(ref)}</small>`:''}</p><p class="note">${note}</p>`;
 const show=tc()?['est','estRate','older','senior','center','post','supply']:['expected','confirmed','recognition','est','senior','centerVol','center','post','supply'];
 $('stats').innerHTML=`<table aria-label="兩地主要指標"><thead><tr><th>點指標換地圖</th><th class="a">A ${a}</th><th class="b">B ${b}</th></tr></thead><tbody>${show.map(k=>`<tr class="${m===k?'selected':''}"><th><button data-m="${k}" aria-pressed="${m===k}"><small>${metrics[k][3]}</small> ${({supply:'每千名推估者的據點',center:'共照中心',post:'社區據點',centerVol:'共照服務人數',senior:'65 歲以上比例',confirmed:'系統確診人數',est:'年齡模型推估'})[k]||metrics[k][0]}</button></th><td>${value(a,k)}</td><td>${value(b,k)}</td></tr>`).join('')}</tbody></table>`;
 for(const btn of $('stats').querySelectorAll('button'))btn.onclick=()=>{m=btn.dataset.m;render();$('stats').querySelector('[data-m="'+m+'"]').focus({preventScroll:true});if(innerWidth<850)$('comparison').scrollIntoView()};
 pair.forEach((n,i)=>{const chip=$('show'+(i?'B':'A'));chip.textContent='查'+n+'照護據點 ↗';chip.onclick=()=>{$('posFilter').value='every';active='';activeArea=n;kindPick='';$('district').value=n;$('kind').value='';$('query').value=''}});
}
function detail(){
 const labels=tc()?ageLabel:['2021','2022','2023','2024','2025'];
 const data=pair.map(n=>tc()?rows[n].age.map((v,i)=>v*ageRate[i]/100):rows[n].series);
 const max=Math.max(...data.flat(),1);
 $('labels').innerHTML=pair.map((n,i)=>`<span class="${i?'b':'a'}">${i?'B':'A'} ${n}</span>`).join('');
 $('subhead').textContent=tc()?'2025 · AGE PROFILE':'2021 — 2025 · SERVICE USE';
 $('subname').textContent=tc()?'各年齡層推估人數':'共照中心歷年服務人數';
 $('detail').innerHTML=labels.map((str,j)=>`<div class="group"><span>${str}${tc()?' 歲':''}</span>${pair.map((n,i)=>`<div class="dataBar ${i?'b':'a'}" aria-label="${n} ${str} ${nfmt(data[i][j],tc()?1:0)} 人"><i style="width:${data[i][j]/max*100}%"></i><b>${nfmt(data[i][j],tc()?1:0)}</b></div>`).join('')}</div>`).join('');
 $('guide').innerHTML=tc()?'單位為人，分齡試算保留一位小數，各區合計以未四捨五入的值加總後取整。未推估 50 歲以下人口。 <a href="#methods">查看年齡別比率 ↗</a>':'單位為人。各年分開計算，跨年可能重複。服務量的增減無法直接反映發病趨勢。 '+link(url.stats,'衛福部服務量原表');
}
function listing(){
 const places=[...names];
 if(tableOrder!=='off')places.sort((a,b)=>(rows[a][m]-rows[b][m])*(tableOrder==='desc'?-1:1));
 const keys=Array.from(new Set([m,...(tc()?['est','senior','center','post','supply']:['recognition','est','senior','centerVol','center','post','supply'])]));
 $('rowsTitle').textContent=(tc()?'臺中 29 區':'全國 22 縣市')+' · '+metrics[m][0];
 $('all').innerHTML=`<thead><tr><th>地區</th><th>加入比較</th>${keys.map(k=>`<th><small>${metrics[k][3]}</small><br>${metrics[k][0]}</th>`).join('')}</tr></thead><tbody>${places.map(n=>`<tr class="${pair.includes(n)?'selected':''}"><th>${n}</th><td>${['a','b'].map((p,i)=>`<button data-region="${n}" class="${p}" aria-label="${n}設為${p.toUpperCase()}" aria-pressed="${n===pair[i]}">${p.toUpperCase()}</button>`).join('')}</td>${keys.map(k=>`<td>${value(n,k)}</td>`).join('')}</tr>`).join('')}</tbody>`;
 for(const b of $('all').querySelectorAll('button'))b.onclick=()=>{change(b.className,b.dataset.region);$('areaA').focus({preventScroll:true});$('comparison').scrollIntoView()};
}
function sources(){
 $('research').innerHTML=[link(url.nhri,'國衛院聯合登錄規劃'),link('https://doi.org/10.1016/j.archger.2026.106375','臺灣登錄研究與早發失智照顧負擔'),link(url.plan,'政策綱領暨行動方案 3.0')].join('　');
 const notes=[
 ['2024｜縣市診斷比率','衛福部《臺灣高齡健康與長照服務年報》表 21。兩地以同年資料比較。確診數除以推估人數為診斷比率。推估與紀錄的差額受模型及行政系統涵蓋影響，請勿解讀為漏診人數。',link(url.year+'#page=160','年報表 21')],
 ['2025｜全國政策資料','行動方案 3.0 列全國推估約 36.9 萬人，三系統掌握約 26 萬人，診斷比率 70.69%。以文件公布比率為準。此處保留為全國參照，不套用至縣市及行政區。',link(url['policy.pdf']+'#page=22','行動方案第 22 頁')],
 ['2025｜區域年齡模型','本站以內政部 2025 年 12 月戶籍人口，套用衛福部年報表 21 的年齡別比率。'+ageLabel.map((v,i)=>v+' 歲 '+nfmt(ageRate[i],2)+'%').join('、')+'。七組相乘後加總，按區取整，未估 50 歲以下人口。全國試算為 '+nfmt(areas.n['全國'].est)+' 人。每千居民推估人數以全體人口為分母。模型未量測各區實際盛行率。',link(url.pop,'內政部人口資料')+'　'+link(url.survey,'衛福部社區調查')],
 ['2021–2025｜服務量','採衛福部「失智照護服務量」各年度 1 至 12 月資料。共照中心服務人數可能跨年重複。2025 年社區據點含一般型與權責型，服務量含失智個案和照顧者。服務項目間可能重複，不能相加。',link(url.stats,'衛福部年度服務表')],
 ['2026｜兩版照護資源名冊','全國比較採 4 月衛福部名冊，含 135 筆共照中心、572 筆據點與 42 筆團體家屋。臺中分區改用市府 9 月 30 日名冊，含 12 筆共照中心、52 筆據點。兩版各自計算，臺中的 48 筆與 52 筆據點分屬不同時間。未以差值推定新設或停業。',link(url.ltc,'衛福部名冊')+'　'+link(url.tcunit,'臺中市衛生局')],
 ['跨年｜照護資源密度','2026 年據點或中心名冊筆數 ÷ 2025 年年齡模型推估人數，分別乘以 1,000 或 10,000。依地址歸區，同址的不同服務分列。名冊零筆代表該版未列，實際服務可能跨區。此指標未計容量、人力或交通，無法據此判定服務不足。',''],
 ['定位與資料保護','比對同鄉鎮市區門牌或同址醫療機構，檢查鄉鎮市區圖界，遇邊界差異保留原名冊歸屬並加註定位依據。樓層相近時取同門牌的代表座標，點位僅供辨識，未必位於入口。全國補入 164 筆，臺中補入 2 筆。座標含政府長照圖層、門牌及同址政府熱點。跨界、多門牌或來源差異的參考位置另附說明。查詢在瀏覽器內完成，分享只保留選區、指標及公開機構選項。街道底圖由國土測繪中心提供，點選外部地圖才會將名冊地址帶入 Google 地圖。',link('https://maps.nlsc.gov.tw/','國土測繪圖資服務雲')]
 ];
 $('sources').innerHTML=notes.map(([h,t,l])=>`<article><h3>${h}</h3><p>${t} ${l}</p></article>`).join('');
}
function setupMap(){
 if(sectionMap)return;
 sectionMap=L.map('markers',{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,minZoom:6,maxZoom:18,zoomSnap:.25,preferCanvas:true}).setView([23.75,120.85],7);
 sectionMap.attributionControl.setPrefix('');
 geom=L.layerGroup().addTo(sectionMap);
 markers=L.layerGroup().addTo(sectionMap);
 tiles=L.tileLayer('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',{maxZoom:18,attribution:'© <a href="https://maps.nlsc.gov.tw/" target="_blank" rel="noopener noreferrer">內政部國土測繪中心</a>',opacity:.85});
 const control=L.control.layers(null,{'臺灣通用電子地圖':tiles},{collapsed:false,position:'topright'});
 control.addTo(sectionMap);
 let ok=0;
 tiles.on('tileload',()=>ok++).on('tileerror',()=>{if(!ok)$('mapnote').textContent='街道底圖暫時無法載入，仍可使用區界與機構標記。'});
 tiles.addTo(sectionMap);
 sectionMap.on('zoomend',()=>pinSites());
}
function sourceURL(r){
 const key=tc()?(r.kind==='center'?'tc-center.pdf':'tc-sites.pdf'):(r.kind==='center'?'center.pdf':'resources.pdf');
 return url[key]+'#page='+r.page;
}
const typeName=r=>kind[r.kind]+(r.special?' · 權責型':'');
const pos=r=>[r.pos[1],r.pos[0]];
const coordLabel=r=>r.via?('補點 · '+r.via+(r.caution?' · 待複核':'')):doc[r.pos[2]];
const mapsLink=r=>r.caution?link('https://www.google.com/maps/search/?api=1&query='+r.pos[1]+','+r.pos[0],'查參考點'):r.address.length<=r.county.length+r.town.length?'':link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address),'查地址');
const phone=r=>r.tel?`<a href="tel:${esc(r.dial)}">${esc(r.tel)}</a>`:'';
function filterSites(keep=''){
 active=keep;activeArea=$('district').value;kindPick=$('kind').value;
 const norm=s=>s.normalize('NFKC').replaceAll('台','臺').toLowerCase().replace(/\s/g,'');
 const q=norm($('query').value);
 visible=items.filter(r=>r.scope===scope&&rxInclude(r)&&(!activeArea||region(r)===activeArea)&&(!kindPick||r.kind===kindPick)&&norm(r.address+r.name).includes(q));
 const count=visible.filter(r=>r.pos).length;
 $('counts').innerHTML=`<strong>${activeArea||ref} · ${visible.length} 筆</strong>　${count} 筆可定位　補點 ${visible.filter(r=>r.via).length} 筆 · 待複核 ${visible.filter(r=>r.caution).length} 筆`;
 const typeList=Object.keys(kind).filter(k=>!tc()||k!=='house');
 $('mapkey').innerHTML=typeList.map(k=>`<span class="${k}">${kind[k]} ${visible.filter(r=>r.kind===k).length}</span>`).join('');
 $('rosterNote').innerHTML=`${from} · ${link(tc()?url.tcunit:url.ltc,'原始清冊')}。同址可有多筆服務。${tc()?'此版列共照中心與社區據點。全國版另有團體家屋。':'全國版以同一月份比較。臺中另有 9 月分區版。'} <a href="#methods">資料說明 ↗</a>`;
 $('mapnote').textContent=!visible.length?'目前篩選條件無符合的服務。':!count?'這些服務的門牌尚待核對，請查看名冊與原表。地圖只顯示區界。':'數字為相近位置的服務筆數，放大可分辨。待複核點位只供規劃，請先核對實際服務入口。';
 $('list').innerHTML=visible.map(r=>`<article id="row-${r.id}" class="${r.kind}" data-id="${r.id}"><div class="meta"><span>${typeName(r)}</span><small class="${r.caution?'rx-warn':''}">${coordLabel(r)}</small></div><h3>${esc(r.name)}</h3><p>${esc(r.address)}${r.address===r.county+r.town?'（原表未列門牌）':''}</p>${rxProof(r)}<div class="actions">${r.pos?`<button data-show="${r.id}">地圖定位</button>`:''}${phone(r)}${mapsLink(r)}${link(sourceURL(r),'原表')}<a class="rx-to" href="#reach" data-ref="${r.id}">看服務圈</a></div></article>`).join('')||'<p class="empty">此條件下沒有名冊紀錄。請試試其他地區或清除篩選。</p>';
 $('list').scrollTop=0;
 $('list').querySelectorAll('button[data-show]').forEach(b=>{b.onclick=()=>selectSite(b.dataset.show)});
 sectionMap.closePopup();geom.clearLayers();
 const shown=borders[layer()].filter(g=>!activeArea||g.properties.name===activeArea);
 const layerBounds=L.geoJSON(shown,{interactive:false,style:{weight:1.6,color:'#287165',opacity:.7,fillColor:'#78bbae',fillOpacity:.11}}).addTo(geom).getBounds();
 latest=clipped(layerBounds);
 fit();sync();
}
function fit(){
 sectionMap.invalidateSize();sectionMap.closePopup();
 const pts=visible.filter(r=>r.pos).map(pos);
 if(pts.length&&!activeArea&&!kindPick&&!$('query').value)sectionMap.fitBounds(latest,{padding:[10,12],maxZoom:12,animate:false});
 else sectionMap.fitBounds(pts.length?L.latLngBounds(pts):latest,{padding:[35,45],maxZoom:15,animate:false});
 pinSites();
}
function markActive(id){
 active=id;
 $('list').querySelectorAll('.current').forEach(r=>r.classList.remove('current'));
 const el=$('row-'+id);
 if(el){el.classList.add('current');$('list').scrollTop+=el.getBoundingClientRect().top-$('list').getBoundingClientRect().top-2}
 sync();
}
function pop(rowsAt,point){
 const html=rowsAt.map(r=>`<div class="pop"><small>${typeName(r)}</small><strong>${esc(r.name)}</strong>${esc(r.address)}${r.caution?'<br><em>參考位置待複核</em>':''}<br>${phone(r)} ${link(sourceURL(r),'原表')} ${mapsLink(r)}</div>`).join('');
 L.popup({maxWidth:250,minWidth:170,maxHeight:190,autoPan:true,autoPanPadding:[14,27]}).setLatLng(point).setContent(html).openOn(sectionMap);
}
function selectSite(id){
 const r=visible.find(v=>v.id===id);
 if(!r||!r.pos)return;
 markActive(id);
 sectionMap.setView(pos(r),17,{animate:false});
 pop([r,...visible.filter(t=>t.id!==id&&t.pos&&t.pos[0]===r.pos[0]&&t.pos[1]===r.pos[1])],pos(r));
 if(innerWidth<850)$('markers').scrollIntoView({block:'center'});
}
function pinSites(){
 markers.clearLayers();
 const groups=[],z=sectionMap.getZoom();
 for(const r of visible){
  if(!r.pos)continue;
  const p=sectionMap.project(pos(r),z);
  let g=groups.find(x=>x.p.distanceTo(p)<(z>=18?1:29));
  if(!g){g={p,arr:[]};groups.push(g)}
  g.arr.push(r);
 }
 for(const {arr} of groups){
  const r=arr[0],multi=arr.length>1;
  const label=multi?arr.length+' 筆服務':typeName(r)+' '+r.name;
  const groupKind=arr.every(x=>x.kind===r.kind)?r.kind:'mixed';
  const icon=L.divIcon({className:'pin '+groupKind+(multi?' cluster':''),html:multi?String(arr.length):'<i></i>',iconSize:[30,30],iconAnchor:[15,15]});
  const mk=L.marker(pos(r),{icon,title:label,keyboard:true,riseOnHover:true}).addTo(markers);
  mk.getElement().setAttribute('aria-label',label);
  mk.on('click',()=>{
   if(multi&&z<18&&arr.some(t=>t.pos[0]!==r.pos[0]||t.pos[1]!==r.pos[1])){
    sectionMap.fitBounds(L.latLngBounds(arr.map(pos)),{padding:[48,48],maxZoom:18,animate:false});return;
   }
   markActive(r.id);pop(arr,pos(r));
  });
 }
}

function csv(){
 const sites=page==='sites';
 let lines;
 if(sites){
  lines=[['名冊','縣市','鄉鎮市區','類型','名稱','地址','公開電話','定位方式','經度','緯度','來源','定位依據','核對狀態','實際圖界','定位說明','定位資料連結','補充依據'],
  ...visible.map(r=>[from,r.county,r.town,typeName(r),r.name,r.address,r.tel||'',coordLabel(r),r.pos?.[0]??'',r.pos?.[1]??'',sourceURL(r),r.geoKey||'',r.caution?'待複核':r.via?'補定位':'原有',r.located||r.county+r.town,r.geoNote||'',r.geoLink||'',r.confirm||''])];
 }else{
  const keys=Object.keys(metrics);
  const sourceCols=tc()?[url.pop,url.year+'#page=160',url.tcunit]:[url.pop,url.year+'#page=160',url.ltc,url.stats];
  lines=[['地區','比較組','2025 年底總人口（人）',...keys.map(k=>{const [t,u,,y]=metrics[k];return y+' '+t+'（'+u+'）'}),...ageLabel.map(v=>'2025 '+v+' 歲人口（人）'),...(tc()?[]:[2021,2022,2023,2024].map(y=>y+' 共照中心服務人數（人）')),'推估與服務說明','人口來源','推估依據','名冊來源',...(tc()?[]:['服務量來源'])],
  ...[ref,...names].map(n=>[n,n===pair[0]?'A':n===pair[1]?'B':'',rows[n].pop,...keys.map(k=>rows[n][k].toFixed(metrics[k][2])),...rows[n].age,...(tc()?[]:rows[n].series.slice(0,4)),'2025 推估採年報表 21 年齡比率。資源密度為 2026 名冊筆數除以 2025 推估者再換算。同址服務分列。'+(tc()?'未估行政區確診數。':'2024 差額無法推定漏診。2025 據點服務量含照顧者。'),...sourceCols])];
 }
 const s=lines.map(r=>r.map(t=>'"'+String(t).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const blob=URL.createObjectURL(new Blob(['\ufeff'+s],{type:'text/csv;charset=utf-8;'}));
 const a=document.createElement('a');a.href=blob;a.download='失智症照護-'+ref+(sites?'服務名冊-'+period:'區域比較')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(blob),2000);
}
$('export').onclick=()=>['diabetes','reach'].includes(page)?rxCSV():csv();
$('share').onclick=async()=>{
 sync();
 try{await navigator.clipboard.writeText(location.href);$('toast').hidden=false;$('toast').textContent=page==='sites'?'已複製連結，未包含搜尋文字':'已複製目前頁面連結';setTimeout(()=>$('toast').hidden=true,2600)}
 catch{window.prompt('請複製連結',location.href)}
};
$('national').onclick=()=>{if(tc())pickScope('n')};
$('city').onclick=()=>{if(!tc())pickScope('t')};
$('areaA').onchange=e=>change('a',e.target.value);
$('areaB').onchange=e=>change('b',e.target.value);
$('aimA').onclick=()=>{focus='a';render()};
$('aimB').onclick=()=>{focus='b';render()};
$('swapAB').onclick=()=>change('a',pair[1]);
$('order').onchange=e=>{tableOrder=e.target.value;listing()};
$('metric').onchange=e=>{m=e.target.value;render()};
$('district').onchange=$('kind').onchange=()=>filterSites();
$('query').oninput=()=>filterSites();
$('clear').onclick=()=>{$('posFilter').value='every';$('district').value=$('query').value=$('kind').value='';filterSites()};
$('fit').onclick=()=>{markActive('');fit()};
window.addEventListener('hashchange',()=>{go();window.scrollTo({top:0,behavior:'instant'})});
// Shared data and selection for coverage and the claims view.
const rx=window.DementiaMap, radii=[1,3,5,10],layout=$('extension');
const scenarios={full:'含待複核點',checked:'排除待複核點',old:'補點前'};
const rxName={any:'所有失智資源',...kind};
const rxType={demRate:'失智症 F01–F03',adRate:'阿茲海默氏病 G30',estRate:'失智年齡模型'};
let radius=3,siteKind='any',scenario='full',dual=false,metricY='demRate',lens='',studyMap,drawLayer,streets,streetOn=false,focusOn='all',dotTarget=0;
const isChoice=(o,x)=>Object.hasOwn(o,x);
function rxReset(start){
 const get=k=>start?qry.get(k):'';
 radius=radii.includes(+get('km'))?+get('km'):3;
 siteKind=isChoice(rxName,get('class'))&&!(tc()&&get('class')==='house')?get('class'):'any';
 scenario=isChoice(scenarios,get('model'))?get('model'):'full';
 metricY=tc()?(get('outcome')==='estRate'?'estRate':get('outcome')==='senior65'?'senior65':'senior'):(get('outcome')==='adRate'?'adRate':'demRate');
 dual=get('overlay')==='dm';lens='';dotTarget=0;
 focusOn=['all','regionA','regionB'].includes(get('zoomTo'))?get('zoomTo'):'all';
 $('posFilter').value=['new','check'].includes(get('geo'))?get('geo'):'every';
 if(get('point')&&items.some(r=>r.scope===scope&&r.id===get('point')))lens=get('point');
}
function rxSync(p){
 if(page==='reach'){
  p.set('km',radius);p.set('model',scenario);p.set('class',siteKind);
  if(lens)p.set('point',lens);
  if(dual)p.set('overlay','dm');if(focusOn!=='all')p.set('zoomTo',focusOn);
 }
 if(page==='diabetes')p.set('outcome',metricY);
 if(page==='sites'&&$('posFilter').value!=='every')p.set('geo',$('posFilter').value);
}
function clipped(bounds){
 if(tc())return bounds;
 const s=Math.max(bounds.getSouth(),21.82),w=Math.max(bounds.getWest(),118.10),n=Math.min(bounds.getNorth(),26.43),e=Math.min(bounds.getEast(),122.1);
 return s<n&&w<e?L.latLngBounds([[s,w],[n,e]]):bounds;
}
const rxInclude=r=>$('posFilter').value==='every'||($('posFilter').value==='new'?!!r.via:!!r.caution);
function rxProof(r){
 if(!r.via)return '';
 return `<details class="rx-proof" ${r.caution?'open':''}><summary>${r.caution?'地址差異與定位依據':'查看定位依據'}</summary><div>${esc(r.geoNote||'依公開名冊、機構位置及行政區界比對。')}<br>${link(r.geoLink,r.via)} ${esc(r.geoKey)} ${r.confirm?link(r.confirm,'補充資料'):''}<br>圖界 ${r.located} · ${r.pos[1].toFixed(5)}, ${r.pos[0].toFixed(5)}</div></details>`;
}
$('posFilter').onchange=()=>filterSites();
$('list').addEventListener('click',e=>{if(e.target.dataset.ref){lens=e.target.dataset.ref;scenario='full';siteKind='any';focusOn='all'}});

const rxPct=(x,d)=>d?nfmt(x/d*100,1)+'%':'未公布';
const rxField=(id,label,list)=>`<label>${label}<select id="${id}">${opts(list)}</select></label>`;
function rxPair(){
 return `<div class="choose"><label class="a"><b>A</b><select id="rxA" aria-label="地區 A">${opts(areaOptions())}</select></label><button id="rxSwap" aria-label="交換兩地"><svg><use href="#swap"/></svg></button><label class="b"><b>B</b><select id="rxB" aria-label="地區 B">${opts(areaOptions())}</select></label></div>`;
}
function rxChoose(i,n,zoom=false){
 if(pair[1-i]===n)pair.reverse();else pair[i]=n;
 $('rxA').value=pair[0];$('rxB').value=pair[1];
 active='';activeArea=pair[0];$('district').value=activeArea;
 if(page==='reach'){
  if(zoom)focusOn=i?'regionB':'regionA';
  lens='';$('rxZoom').value=focusOn;rxCoverage(true);
 }else diabetes();
}
function rxPage(){
 if(studyMap){streetOn=studyMap.hasLayer(streets);studyMap.remove();studyMap=null}
 const reach=page==='reach';
 $('lead').textContent=reach?'計算居民到失智照護資源的直線距離，查看糖尿病照護是否也在圈內。':tc()?(tcClaims()?'臺中 29 區 · 比較糖尿病就醫與高齡人口，對照全市失智症就醫紀錄。':'臺中 29 區 · 糖尿病就醫與失智推估需求，分區解讀。'):'全國 22 縣市 · 兩種疾病的就醫率，和高齡人口結構有什麼關係？';
 layout.innerHTML=reach?reachLayout():(tc()?tcTabs():'')+(tcClaims()?tcLayout():dmLayout());if(!reach&&tc())tcTabEvents();
 $('rxA').value=pair[0];$('rxB').value=pair[1];
 $('rxA').onchange=e=>rxChoose(0,e.target.value,true);$('rxB').onchange=e=>rxChoose(1,e.target.value,true);
 $('rxSwap').onclick=()=>rxChoose(0,pair[1]);
 if(reach)initReach();else diabetes();
}
function reachLayout(){
 return `<section class="panel rxTools">
 ${rxField('rxKm','直線半徑',radii.map(k=>[k,k+' 公里']))}
 ${rxField('rxKind','失智服務',Object.entries(rxName).filter(([k])=>!(tc()&&k==='house')))}
 ${rxField('rxMode','納入位置',Object.entries(scenarios).map(([k,v])=>[k,tc()&&k==='full'?'全部已定位':v]).filter(([k])=>!tc()||k!=='checked'))}
 <label class="rxOverlay"><input type="checkbox" id="rxDual">疊加糖尿病方案院所</label>
 </section>
 <div id="rxKPI" aria-live="polite"></div>
 <div class="duo rxDuo">
 <section class="panel rxMapPanel"><div class="head"><h2>照護服務圈</h2><select id="rxZoom" aria-label="地圖視野"></select></div>
 <div id="rxCanvas" aria-label="失智照護資源直線服務圈地圖"></div>
 <div id="rxKeys"></div><div id="rxAt" class="note"></div>
 </section>
 <section class="panel rxSummary">${rxPair()}<div id="rxSummary"></div></section></div>
 <section class="panel listing"><div class="head"><h2 id="rxHeading"></h2><a id="rxNew" href="#sites">查看補點名冊 ↗</a></div><p class="note" id="rxSort"></p><div class="scroll" tabindex="0"><table id="rxTable"></table></div></section>
 <section class="panel story"><h2>怎麼讀服務圈？</h2>
 <p>每個約 100 公尺的人口格心，若在任一所選失智服務的半徑內，就把該格人口計入一次。雙資源涵蓋另要求同一格也在任一糖尿病方案院所的相同半徑內。兩項服務可以在不同機構。圈線重疊不重複計人。</p>
 <p>人口依居住地統計。${tc()?'臺中版只納入市內服務，可跨區，未納入鄰縣外溢。':'全國版可跨縣市。屏東瑪家鄉三和村有 2,415 人（含 412 位長者）未能對應該年村里界，保留在分母，不計入圈內或圈外。'}未考慮跨海、河川、地形、路網、容量與收案資格。直線鄰近無法代表車程、實際服務率或個人可近性。</p>
 <p>分母採 ${link(url.pop,'2025 年底戶籍人口')}，按 ${link('https://data.gov.tw/dataset/130549','村里界')} 及 ${link('https://human-settlement.emergency.copernicus.eu/ghs_pop2023.php','GHS-POP 2025')} 格網分配，同村里長者採相同空間權重。估計人數先加總再取整，個別差值可能差 1 人。</p>
 <p>${link(tc()?url.tcunit:url.ltc,from+'失智名冊')}。${tc()?'臺中版 64 筆中補入 2 筆，不含團體家屋。':'全國版 749 筆中補入 164 筆，含 21 筆跨界、多門牌或有位置疑義的參考點。'}補點前後使用相同名冊與人口，差別只來自新增座標。原有位置維持不變。各筆資料在照護據點頁列出定位依據。${link('https://data.gov.tw/dataset/39263','健保糖尿病照護方案')} 採圖譜 2026 年 11 月 29 日名冊，僅含方案內院所與衛生所。</p></section>`;
}
const inStudy=(r,mode=scenario)=>r.scope===scope&&(siteKind==='any'||r.kind===siteKind)&&(mode==='full'||(mode==='old'?!r.via:!r.caution));
function rxLine(n,mode=scenario){return rx.ranges[scope][n][mode+'-'+siteKind][radii.indexOf(radius)]}
const missing=n=>rx.ranges[scope][n].unplaced;
const circleTheme={center:'#a74313',post:'#087863',house:'#70449a',dm:'#215eae'};
function initReach(){
 if(tc()&&scenario==='checked')scenario='full';
 $('rxKm').value=radius;$('rxKind').value=siteKind;$('rxMode').value=scenario;$('rxDual').checked=dual;
 studyMap=L.map('rxCanvas',{preferCanvas:true,scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,minZoom:5,maxZoom:18,zoomSnap:.25}).setView([23.9,120.9],7);
 studyMap.attributionControl.setPrefix('');
 streets=L.tileLayer('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',{opacity:.68,attribution:'© 內政部國土測繪中心',maxZoom:18});
 L.control.layers(null,{'街道底圖':streets},{collapsed:false,position:'topright'}).addTo(studyMap);
 if(streetOn)streets.addTo(studyMap);
 drawLayer=L.layerGroup().addTo(studyMap);
 $('rxKm').onchange=e=>{radius=+e.target.value;rxCoverage(!!lens)};
 $('rxKind').onchange=e=>{siteKind=e.target.value;rxCoverage(false)};
 $('rxMode').onchange=e=>{scenario=e.target.value;rxCoverage(false)};
 $('rxDual').onchange=e=>{dual=e.target.checked;rxCoverage(false)};
 $('rxZoom').onchange=e=>{focusOn=e.target.value;lens='';rxCoverage(true)};
 $('rxNew').onclick=()=>{active='';$('district').value=$('query').value=$('kind').value='';$('posFilter').value='new'};
 rxCoverage(true);
}
function rxDraw(sites,zoom){
 const mm=studyMap;
 mm.invalidateSize();mm.closePopup();drawLayer.clearLayers();
 const outline=L.geoJSON(borders[layer()],{interactive:false,style:f=>({color:pair.includes(f.properties.name)?(f.properties.name===pair[0]?'#ad501e':'#235c9c'):'#91aca8',fillColor:'#f7faf6',fillOpacity:.56,weight:pair.includes(f.properties.name)?2:1})}).addTo(drawLayer);
 const chosen=sites.find(r=>r.id===lens);
 if(lens&&!chosen){lens='';zoom=true}
 if(zoom){
  const area=focusOn==='regionA'?pair[0]:focusOn==='regionB'?pair[1]:'';
  const b=chosen?L.latLng(pos(chosen)).toBounds(radius*2200):area?L.geoJSON(borders[layer()].find(f=>f.properties.name===area)).getBounds():outline.getBounds();
  mm.fitBounds(chosen?b:clipped(b),{padding:[8,12],animate:false,maxZoom:16});
 }
 const markerItems=new Map();
 function draw(p,t,v,isNew,warning){
  const color=circleTheme[t],other=t==='dm';
  L.circle(p,{radius:radius*1000,weight:other?.65:1.15,color,opacity:other?.24:.47,fillOpacity:other?.022:.055,dashArray:warning?'5 4':null,interactive:false}).addTo(drawLayer);
  const key=p.join(',');
  if(!markerItems.has(key))markerItems.set(key,{p,group:[],color,other,isNew,warning});
  markerItems.get(key).group.push(v);
 }
 for(const r of sites)draw(pos(r),r.kind,`<strong>${typeName(r)} · ${r.county}${r.town}</strong><br>${esc(r.name)}<br>${esc(r.address)}<br>${coordLabel(r)}${r.geoNote?'<br>'+esc(r.geoNote):''}<br>${link(sourceURL(r),'名冊')} ${r.geoLink?link(r.geoLink,'座標依據'):''}`,!!r.via,r.caution);
 if(dual)for(const [x,y,c,name,code] of rx.dm)if(!tc()||c==='臺中市')draw([y,x],'dm','<strong>健保糖尿病方案</strong><br>'+esc(name)+'<br>'+esc(code),false,false);
 let focal;const marks=[];
 for(const q of [...markerItems.values()].sort((x,y)=>Number(y.other)-Number(x.other))){
  const h=L.circleMarker(q.p,{weight:q.isNew?2:1,color:q.warning?'#8c3602':'white',fillColor:q.color,fillOpacity:.94,radius:q.other?3:q.isNew?6:4.5}).addTo(drawLayer);
  marks.push([h,q]);h.bindPopup(q.group.join('<hr>'),{maxWidth:255,maxHeight:190});if(chosen&&pos(chosen).join(',')===q.p.join(','))focal=h;
 }
 function sizeMarkers(){
  const z=mm.getZoom(),scale=Math.max(.45,Math.min(1,(z-5)/5));
  for(const [h,q] of marks){h.setRadius((q.other?3:q.isNew?6:4.5)*scale);h.setStyle({weight:(q.isNew?2:1)*scale})}
 }
 if(mm._updateRx)mm.off('zoomend',mm._updateRx);
 mm._updateRx=sizeMarkers;sizeMarkers();mm.on('zoomend',sizeMarkers);
 if(focal)focal.openPopup();
 $('rxAt').innerHTML=`${chosen?'目前定位於 '+esc(chosen.name)+'。<button id="rxHome">回到全區</button> ':''} 改變視野不影響統計。${dual?'藍圈表示糖尿病院所，兩圈重疊處可能同時鄰近兩種資源。':''} 重疊深淺不代表人口。`;
 if($('rxHome'))$('rxHome').onclick=()=>{lens='';focusOn='all';rxCoverage(true)};
}
function rxCard(t,v,n){return `<div><span>${t}</span><strong>${v}</strong><small>${n}</small></div>`}
function rxTable(header,report,ordered){
 $('rxTable').innerHTML=`<thead><tr><th>地區</th><th>比較</th>${header.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${ordered.map(n=>`<tr class="${pair.includes(n)?'selected':''}"><th>${n}</th><td>${['A','B'].map((p,i)=>`<button class="${p.toLowerCase()}" data-idx="${i}" data-label="${n}" aria-pressed="${n===pair[i]}" aria-label="${n}設為${p}">${p}</button>`).join('')}</td>${report(n).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody>`;
 $('rxTable').querySelectorAll('button').forEach(b=>b.onclick=()=>{rxChoose(+b.dataset.idx,b.dataset.label,true);layout.scrollIntoView()});
}
function rxComparisons(report){
 $('rxSummary').innerHTML=`<table class="rxPairTable"><thead><tr><th>指標</th>${pair.map((n,i)=>`<th class="${i?'b':'a'}">${i?'B':'A'} ${n}</th>`).join('')}</tr></thead><tbody>${report.map(([k,fn])=>`<tr><th>${k}</th><td>${fn(pair[0])}</td><td>${fn(pair[1])}</td></tr>`).join('')}</tbody></table>`;
}
function rxCoverage(zoom){
 const siteSet=items.filter(r=>inStudy(r)),g=rxLine(ref),base=rxLine(ref,'old'),strict=rxLine(ref,'checked'),r=rows[ref];
 const newCount=siteSet.filter(s=>s.via).length;
 $('rxKPI').innerHTML=rxCard(ref+' · 納入失智名冊',siteSet.length+' 筆',newCount+' 筆為本次補點，'+siteSet.filter(s=>s.caution).length+' 筆待複核')+rxCard(radius+' 公里內居民',rxPct(g[0],r.pop),nfmt(g[0])+' 人 · 較補點前多 '+nfmt(g[0]-base[0])+' 人')+rxCard('圈內 65 歲以上',rxPct(g[1],r.older),nfmt(g[1])+' 人 · 較補點前多 '+nfmt(g[1]-base[1])+' 人')+rxCard('兩種照護皆在圈內',rxPct(g[2],r.pop),nfmt(g[2])+' 人 · 含長者 '+nfmt(g[3])+' 人');
 $('rxZoom').innerHTML=opts([['all',tc()?'臺中全圖':'臺灣全圖'],['regionA','A '+pair[0]],['regionB','B '+pair[1]]]);$('rxZoom').value=focusOn;
 $('rxKeys').innerHTML=[...Object.keys(kind),...(dual?['dm']:[])].filter(k=>k==='dm'||siteSet.some(r=>r.kind===k)).map(k=>`<span style="--tone:${circleTheme[k]}">${k==='dm'?'糖尿病方案':kind[k]}</span>`).join('')+'<span>大點為補點</span>';
 rxComparisons([
  ['年底居民總數',n=>nfmt(rows[n].pop)],['失智服務圈內',n=>nfmt(rxLine(n)[0])+' 人'],['居民涵蓋率',n=>rxPct(rxLine(n)[0],rows[n].pop)],
  ['65 歲以上圈內',n=>nfmt(rxLine(n)[1])+' 人'],['長者涵蓋率',n=>rxPct(rxLine(n)[1],rows[n].older)],
  ['雙資源圈內¹',n=>nfmt(rxLine(n)[2])+' 人'],['其中 65 歲以上',n=>nfmt(rxLine(n)[3])+' 人'],
  ['補點增加涵蓋',n=>'+'+nfmt(rxLine(n)[0]-rxLine(n,'old')[0])+' 人'],['其中長者增加',n=>'+'+nfmt(rxLine(n)[1]-rxLine(n,'old')[1])+' 人'],['人口未定位',n=>nfmt(missing(n)[0])+' 人']
 ]);
 $('rxSummary').insertAdjacentHTML('beforeend',`<p class="note">¹ 同一人口格心距兩種機構各在 ${radius} 公里內。指標固定計算，疊加開關只控制地圖。${from}名冊，人口基準為 2025 年底。</p><div class="rxCall"><b>${ref} · 補點前後的圈內人口</b>${[['old','補點前'],...(!tc()?[['checked','排除待複核點']]:[]),['full','全部點位']].map(([v,t])=>`<div class="${scenario===v?'active':''}"><span>${t}</span><strong>${nfmt(rxLine(ref,v)[0])} 人</strong></div>`).join('')}</div>`);
 $('rxHeading').textContent=ref+' · '+radius+' 公里直線涵蓋';
 $('rxSort').textContent='按長者涵蓋率由低至高排列。選 A 或 B 直接比較。';
 rxTable(['圈內居民','涵蓋率','圈內長者','長者涵蓋率','雙資源居民','雙資源長者','補點增加','未估人口'],n=>{const a=rxLine(n);return [nfmt(a[0]),rxPct(a[0],rows[n].pop),nfmt(a[1]),rxPct(a[1],rows[n].older),nfmt(a[2]),nfmt(a[3]),nfmt(a[0]-rxLine(n,'old')[0]),nfmt(missing(n)[0])]},[...names].sort((a,b)=>rxLine(a)[1]/rows[a].older-rxLine(b)[1]/rows[b].older));
 rxDraw(siteSet,zoom);sync();
}

const xRate=n=>rx.conditions[scope][n].dmRate/100;
const yRate=n=>rx.conditions[scope][n][metricY]/(tc()?1:100);
const yCount=n=>rx.conditions[scope][n][metricY.slice(0,-4)];
function dmLayout(){
 return `<div class="panel rxTools rxMed">
 <div><span class="tag">2025 · ${tc()?'健保就醫與年齡模型':'健保醫療統計'}</span><h2>${tc()?'各區糖尿病就醫與失智推估需求':'糖尿病就醫率高的縣市，失智就醫率也高嗎？'}</h2></div>
 ${tc()?'<b>無分區失智就醫公開值</b>':rxField('rxOutcome','對照診斷',Object.entries(rxType).slice(0,2))}
 </div><div id="rxKPI" aria-live="polite"></div>
 <div class="duo rxDuo"><section class="panel rxMapPanel">
 <div class="head"><h2>${tc()?'29 區需求分布':'22 縣市就醫分布'}</h2><div class="rxAim">點選設為 <button id="rxDotA">A</button><button id="rxDotB">B</button></div></div>
 <div id="rxScatter"></div><div id="rxRead" role="status"></div><p class="note">每點代表一個${tc()?'行政區':'縣市'}，虛線為${ref}整體值。點選或用下方表格選擇兩地。</p>
 </section>
 <section class="panel rxSummary">${rxPair()}<div id="rxSummary"></div></section></div>
 <section class="panel story rxEvidence">
 <span class="tag">臺灣研究 · 個人層次</span><h2>第二型糖尿病與失智症有關嗎？</h2>
 <div class="rxStudies">
 <article><h3>追蹤七年，誰後來出現失智？</h3><p>臺灣研究比較 3,717 位新診斷第二型糖尿病者與 37,170 位年齡、性別配對的對照者。糖尿病組後續失智的<b>調整後危險比為 1.63</b>（95% 信賴區間 1.33–1.99）。這是兩組在追蹤期間的相對危險，無法直接換算個人罹病機率。</p>${link('https://pubmed.ncbi.nlm.nih.gov/22785052/','臺灣健保世代研究，2012')}</article>
 <article><h3>已有糖尿病的長者中，多少人也有失智？</h3><p>全臺健保研究顯示，65 歲以上第二型糖尿病者的失智症年齡標準化盛行率，從 2009 年的 <b>5.83%</b> 上升到 2022 年的 <b>7.11%</b>。研究對象及定義與上方全齡地圖不同，無法將這個比率直接套用到各地。</p>${link('https://doi.org/10.1111/jdi.70060','臺灣 2009–2022 年全國研究')}</article>
 </div><p>這兩項觀察研究支持兩病有關聯。個人病程還會受年齡及其他因素影響，不能單憑這些數字判定因果。</p></section>
 <section class="panel listing"><div class="head"><h2>2025 年 · ${ref}各地比較</h2><a href="#reach">看共同服務圈 ↗</a></div><p class="note" id="rxSort"></p><div class="scroll" tabindex="0"><table id="rxTable"></table></div></section>
 <section class="panel story"><h2>資料怎麼讀？</h2>
 <p>${link(rx.annual,'衛福部 114 年健保醫療統計年報（ZIP）')} • ${tc()?'第十三冊表 25，糖尿病就醫人數按戶籍地。分區年中人口已核對 '+link(tcPopURL,'市府人口統計表')+'。失智需求以 2025 年底戶籍人口套用年齡別盛行率，每千人分母也採年底人口。'+link(url.year+'#page=160','失智年齡模型來源'):'第一冊表 2、表 5。本國籍全齡人口按戶籍縣市，含門診、住院及急診，包含次診斷。同一人同病類全年計一次，按年中人口換算每千人。全國值含戶籍地不詳者。'}</p>
 <p>糖尿病採 E08–E13。${tc()?'臺中市各區僅比較糖尿病就醫與失智推估。':'失智症採 F01–F03，阿茲海默氏病 G30 另列。診斷群可能重疊，不能相加。'}就醫人數受就醫習慣、可近性與編碼影響，無法直接當作社區盛行人數，與區域比較頁的 2024 年系統確診口徑也不同。</p>
 <p>Spearman 等級相關以每個地區等權計算，排除${ref}合計。將兩變項排名分別對 ${link(url.pop,'年底 65 歲以上人口占比')} 排名做線性迴歸，再計算殘差間的相關。這種偏相關只考慮一項人口特徵，仍與逐年齡層標準化有別，且未校正空間聚集或其他混雜因素。</p></section>`;
}
function rxScatter(){
 const measured=tcClaims(),ageOnly=measured&&metricY==='senior65',title=ageOnly?'65 歲以上糖尿病就醫':'糖尿病就醫';
 const hx=ageOnly?tcOlderRate:xRate,vy=measured?tcSenior:yRate;
 const w=530,h=355,x0=55,x1=w-41,y0=43,y1=h-57,dots=[...names].sort((a,b)=>Number(pair.includes(a))-Number(pair.includes(b)));
 function scale(f,a,b){
  const v=[...names,ref].map(f),min=Math.min(...v),max=Math.max(...v),range=max-min||1;
  const step=[.1,.2,.5,1,2,3,4,5,8,10,15,20,25,30,40,50].find(n=>n>=range/5)||100;
  const l=Math.floor((min-.04*range)/step),u=Math.ceil((max+.04*range)/step);
  return {ticks:Array.from({length:u-l+1},(_,i)=>+(step*(l+i)).toFixed(1)),p:t=>a+(b-a)*(t/step-l)/(u-l)};
 }
 const x=scale(hx,x0,x1),y=scale(vy,y1,y0),xp=n=>x.p(hx(n)),yp=n=>y.p(vy(n)),label=measured?'65 歲以上占比':rxType[metricY].split(' ')[0];
 const status=n=>n+'　'+title+' '+nfmt(hx(n),2)+' ‰ · '+label+' '+nfmt(vy(n),2)+(measured?'%':' ‰');
 // Place the two county labels together, penalizing collision with any point.
 const trials=pair.map(n=>{
  const px=xp(n),py=yp(n),width=30+n.length*18;
  const choices=[];
  for(const dy of [-18,30,6,-40,53])for(const dx of [0,1,-1]){
   if(!dx&&dy===6)continue;
   const offset=dy===6?15:6;
   const left=px+(dx===0?-width/2:dx>0?offset:-offset-width),top=py+dy-17;
   if(left<x0-5||left+width>x1+26||top<y0-10||top+24>y1+2)continue;
   const clash=dots.filter(k=>xp(k)>left-7&&xp(k)<left+width+7&&yp(k)>top-7&&yp(k)<top+29);
   choices.push({left,width,top,x:left+width/2-px,dy,cost:clash.length*300+Math.hypot(dy-6,left+width/2-px)});
  }
  return choices
 });
 let best,low=Infinity;
 for(const a of trials[0])for(const b of trials[1]){
  const clash=a.left<b.left+b.width+4&&b.left<a.left+a.width+4&&Math.abs(a.top-b.top)<24;
  const cost=a.cost+b.cost+(clash?3000:0);
  if(cost<low){best=[a,b];low=cost}
 }
 const point=n=>{
  const i=pair.indexOf(n),c=i===0?'var(--a)':i===1?'var(--b)':'#21847a',px=xp(n),py=yp(n);
  const tag=best?.[i];
  return `<g tabindex="0" role="button" aria-label="${status(n)}" data-dot="${n}" transform="translate(${px},${py})"><circle fill="transparent" r="14"/><circle r="${i<0?6.7:9.3}" fill="${c}" fill-opacity="${i<0?.76:1}" stroke="white" stroke-width="2"/>${!tag?'':`<text text-anchor="middle" x="${tag.x}" y="${tag.dy}" class="pinText" fill="${c}">${i?'B':'A'} ${n}</text>`}</g>`;
 };
 $('rxScatter').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${title}與${label}分布"><text x="10" y="20" class="axis">↑ ${label}${measured?'（%）':(tc()?'推估':'就醫')+'（每千人）'}</text>
 ${x.ticks.map(t=>`<path d="M${x.p(t)},${y0}V${y1}"/><text x="${x.p(t)}" y="${y1+22}" text-anchor="middle">${t}</text>`).join('')}
 ${y.ticks.map(t=>`<path d="M${x0},${y.p(t)}H${x1}"/><text x="${x0-10}" y="${y.p(t)+5}" text-anchor="end">${t}</text>`).join('')}
 <text class="axis" text-anchor="end" x="${w-12}" y="${h-5}">${title}（每千人） →</text><path class="guide" d="M${xp(ref)},${y0}V${y1} M${x0},${yp(ref)}H${x1}"/>${dots.map(point).join('')}</svg>`;
 $('rxRead').textContent=status(ref);
 const aim=()=>['rxDotA','rxDotB'].forEach((id,i)=>{$(id).setAttribute('aria-pressed',dotTarget===i);$(id).onclick=()=>{dotTarget=i;aim()}});
 aim();
 $('rxScatter').querySelectorAll('g').forEach(g=>{
  const k=g.dataset.dot;
  g.onmouseenter=g.onfocus=()=>$('rxRead').textContent=status(k);
  g.onclick=()=>{rxChoose(dotTarget,k);$('rxRead').textContent=status(k)};
  g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.onclick();$('rxScatter').querySelector('[data-dot="'+k+'"]').focus()}};
 });
}
function diabetes(){
 if(tcClaims())return tcRender();
 if(!tc()){$('rxOutcome').value=metricY;$('rxOutcome').onchange=e=>{metricY=e.target.value;diabetes()}}
 const d=rx.conditions[scope],y=rxType[metricY].split(' ')[0],desc=tc()?'失智推估':y+'就醫',rho=rx.stats[metricY],f=v=>nfmt(v,2)+' ‰';
 $('rxKPI').innerHTML=rxCard(ref+' · 糖尿病就醫',f(xRate(ref)),nfmt(d[ref].dm)+' 人 · E08–E13')+rxCard(ref+' · '+desc,f(yRate(ref)),nfmt(yCount(ref))+' 人 · '+(tc()?'年齡模型':rxType[metricY].split(' ')[1]))+rxCard('地區排名相關 ρ',nfmt(rho[0],2),names.length+' 個地區 · 等權計算')+rxCard('考慮高齡占比後',nfmt(rho[1],2),'偏相關 · 未做年齡標準化');
 rxComparisons([['糖尿病就醫人數',n=>nfmt(d[n].dm)],['糖尿病每千人',n=>nfmt(xRate(n),2)],[desc+'人數',n=>nfmt(yCount(n))],[desc+'每千人',n=>nfmt(yRate(n),2)],['65 歲以上占比',n=>nfmt(d[n].senior,2)+'%'],['年中人口',n=>nfmt(d[n].mid,d[n].mid%1?1:0)]]);
 $('rxSummary').insertAdjacentHTML('beforeend',`<div class="rxCall"><b>${tc()?'失智推估高度受年齡結構影響':'兩地的就醫率，能推論個人風險嗎？'}</b><p>${tc()?'失智人數由人口年齡直接推估。這張圖可用來規劃服務，不能據以判定兩病在各區的臨床關聯。':'糖尿病就醫率較高的縣市，'+y+'就醫率也傾向較高。考慮高齡占比後，相關從 '+nfmt(rho[0],2)+' 降至 '+nfmt(rho[1],2)+'。'}</p><p>這些地區總數無法辨認同一人是否同時患病，也無法推論因果。</p></div>`);
 $('rxSort').textContent='依糖尿病就醫率排序。每千人以 ‰ 表示。'+(tc()?'失智為年齡模型推估。':'兩者分別計人，無法相加。');
 rxTable(['糖尿病就醫人數','糖尿病 ‰',desc+'人數',desc+' ‰','65 歲以上占比'],n=>[nfmt(d[n].dm),nfmt(xRate(n),2),nfmt(yCount(n)),nfmt(yRate(n),2),nfmt(d[n].senior,2)+'%'],[...names].sort((a,b)=>xRate(b)-xRate(a)));
 rxScatter();sync();
}
function rxCSV(){
 if(page==='diabetes'&&tcClaims())return tcExport();
 const maps=page==='reach',g=rx.conditions[scope];
 const header=maps?['名冊','服務類型','納入方式','直線半徑 km','2025 年底人口','2025 年底長者','失智圈內人口','失智圈內長者','雙資源人口','雙資源長者','未定位人口','未定位長者','補點前人口涵蓋','排除待複核人口涵蓋','全部人口涵蓋','補點前長者涵蓋','排除待複核長者涵蓋','全部長者涵蓋','失智名冊來源','人口來源','健保糖尿病方案來源 2026-11-29','方法']:['2025 年中人口','2025 年底人口','2025 高齡占比 %','2025 糖尿病 E08–E13 就醫人數','糖尿病就醫每千人','2025 '+rxType[metricY]+(tc()?'推估':'就醫')+'人數',tc()?'推估每千人':'就醫每千人','排名相關（整體）','考慮高齡占比偏相關（整體）','年度就醫原表','人口來源','限制'];
 const lines=[['地區','比較組',...header],...[ref,...names].map(n=>[n,n===pair[0]?'A':n===pair[1]?'B':'',...(maps?[from,rxName[siteKind],tc()&&scenario==='full'?'全部已定位':scenarios[scenario],radius,rows[n].pop,rows[n].older,...rxLine(n),...missing(n),...['old','checked','full'].map(k=>rxLine(n,k)[0]),...['old','checked','full'].map(k=>rxLine(n,k)[1]),tc()?url.tcunit:url.ltc,url.pop,'https://data.gov.tw/dataset/39263','直線距離人口格心去重推估，非實際服務人數。'+(tc()?'僅納入臺中市內機構。':'含待複核參考位置時請對照排除結果。')]:[g[n].mid,rows[n].pop,g[n].senior.toFixed(4),g[n].dm,xRate(n).toFixed(5),yCount(n),yRate(n).toFixed(5),...(n===ref?rx.stats[metricY]:['','']),rx.annual,url.pop,tc()?'失智採年底人口年齡模型，非觀察值。'+url.year+'#page=160':'兩項診斷各自去重，無法推論個人共病或因果。'])])];
 const bytes=lines.map(row=>row.map(t=>'"'+String(t).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const file=URL.createObjectURL(new Blob(['\ufeff'+bytes],{type:'text/csv;charset=utf-8;'})),a=document.createElement('a');
 a.href=file;a.download=ref+'-'+(maps?'失智服務圈-'+radius+'km-'+siteKind+'-'+scenario:'糖尿病與失智-2025-'+metricY)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(file),5000);
}


// 臺中市 114 年戶籍地人口與健保就醫。年齡推估與實際就醫分開。
const tcClaims=()=>tc()&&metricY!=='estRate';
const tcPeople=rx.tcClaims;
const tcDem=n=>tcPeople[n].dem;
const tcOlderRate=n=>tcPeople[n].dm65/tcPeople[n].mid65*1000;
const tcSenior=n=>rx.conditions.t[n].senior;
const tcPopURL='https://tcphs.health.taichung.gov.tw/download/int/T1.xlsx';
const tcSite='https://tcphs.health.taichung.gov.tw/content/download.html';
const tcApplication='https://dep.mohw.gov.tw/DOS/cp-5146-59303-113.html';
const tcSources='https://dep.mohw.gov.tw/DOS/lp-5103-113.html';
const tcAsk=`臺中市 2025 年失智症就醫人數分區彙總資料需求

希望瞭解臺中市不同地區的失智症就醫情形，與糖尿病就醫率及高齡人口比例並列，用於區域照護資源規劃。

敬請協助確認是否已有可公開引用之統計表，或可否依下列條件提供彙總資料及申請方式。

1. 比照衛福部 114 年度全民健康保險醫療統計年報第一冊表 5，2025 年本國籍、全齡、男女合計，按戶籍地分臺中市 29 行政區。請保留全市合計，行政區不詳者另列。
2. 診斷分類為失智症 F01–F03，納入門診、急診及住院，含次診斷，依年報定義跨院、跨次全年每人計一次。如另有 G30，請分表列出，勿相加。
3. 只需行政區代碼、區名、年度、疾病代碼與就醫人數彙總，若可提供，請加列 65 歲以上人數及年中人口分母。請註明統計定義、歸戶規則、隱匿與缺值符號、可引用來源及使用條件。若與年報全市失智症 30,593 人口徑有異，敬請註明原因。
4. 請遵循小數值隱匿與次級隱匿規則，不需要任何個人資料或個案明細。`;
let tcOrder='dmRate';
function tcTabs(){
 return `<div class="tcTabs" role="group" aria-label="臺中資料類別"><button id="tcObserved" aria-pressed="${tcClaims()}">健保就醫與高齡人口</button><button id="tcEstimate" aria-pressed="${!tcClaims()}">失智年齡推估</button></div>`;
}
function tcTabEvents(){
 const setTab=v=>{if(metricY===v)return;metricY=v;rxPage();$(tcClaims()?'tcObserved':'tcEstimate').focus({preventScroll:true})};
 $('tcObserved').onclick=()=>setTab(tcClaims()?metricY:'senior');
 $('tcEstimate').onclick=()=>setTab('estRate');
}
function tcLayout(){
 return `<section class="panel rxTools rxMed tcHeadline">
 <div><span class="tag">2025 年 · 按戶籍地統計</span><h2>臺中市失智症就醫人數</h2>
 <p>健保年報提供全市合計。29 區未查得同口徑的公開人數，表內以「—」標記。</p></div>
 <a href="#tcData" id="tcWhy">查看資料範圍與申請方式 ↓</a></section>
 <div id="rxKPI" aria-live="polite"></div>
 <div class="duo rxDuo tcDuo">
 <section class="panel rxMapPanel">
 <div class="head"><h2>糖尿病就醫率與高齡比例</h2>
 <div class="rxAim">點選設為 <button id="rxDotA">A</button><button id="rxDotB">B</button></div></div>
 <div class="tcGroup" role="group" aria-label="散點圖糖尿病就醫率分母"><span>糖尿病就醫率</span><button id="tcAll">全齡</button><button id="tcOld">65 歲以上</button></div>
 <div id="rxScatter"></div><div id="rxRead" role="status"></div>
 <p class="note" id="tcLegend"></p>
 </section>
 <section class="panel rxSummary">${rxPair()}<div id="rxSummary"></div></section></div>
 <section class="panel listing tcListing"><div class="head"><h2>29 區就醫與人口比較</h2>
 ${rxField('tcOrder','由高到低',[['dmRate','全齡糖尿病就醫率'],['oldRate','長者糖尿病就醫率'],['senior','65 歲以上占比'],['dm','糖尿病人數'],['older','65 歲以上人數']])}</div>
 <p class="note" id="rxSort">就醫率以每千人（‰）表示。選 A 或 B 可換區比較。失智症欄的「—」表示缺少公開分區資料。</p>
 <div class="scroll" tabindex="0" aria-label="29 區比較表"><table id="rxTable"></table></div></section>
 <section class="panel story tcNotes" id="tcData">
 <h2>為什麼失智症只能看到全市？</h2>
 <p>${link(tcSources,'衛福部 114 年健保醫療統計年報')} 第一冊表 2、5 將失智症（F01–F03）列到縣市。第十三冊表 25 有各區糖尿病（E08–E13）就醫人數，該冊的鄉鎮表未列失智症。${link(tcSite,'臺中市公共衛生監測系統')} 的分區健保表也未列失智症。查核日期為 2027 年 1 月 1 日。</p>
 <p>以本國籍人口的戶籍地統計，合併門診、急診、住院及次診斷，同一疾病類別全年每人只計一次。阿茲海默氏病（G30）另列，兩類人數可能重疊。這些彙總資料無法計算同時罹患糖尿病與失智症的人數。</p>
 <p>就醫率採當年就醫人數除以同齡層年中人口，再乘 1,000。高齡占比採年底 65 歲以上戶籍人口除以年底總人口。分母均已逐區核對 ${link(tcPopURL,'臺中市 114 年人口表（XLSX）')}。全齡就醫率受年齡結構影響，限定 65 歲以上也未做年齡標準化。</p>
 <p>各區失智年齡推估只供需求規劃，不能代替失智就醫紀錄。缺少分區觀察值，因此此頁沒有計算兩病的區級相關。</p>
 <details id="tcRequest"><summary>需要實際分區人數？查看統計需求範本</summary>
 <p>可先向衛福部統計處詢問能否提供彙總表。若需透過醫療或研究機構提出資料申請，請依 ${link(tcApplication,'衛生福利資料科學中心申請說明')} 準備文件。範本可下載自行使用，不會自動送件。</p>
 <div id="tcLetter">${esc(tcAsk)}</div><button id="tcDownload">下載需求範本（TXT）</button></details>
 <div class="more"><a href="#reach">查看兩種照護服務圈 ↗</a>${link(rx.annual,'下載健保年報（ZIP）')}</div>
 </section>`;
}
function tcFile(name,body,type){
 const u=URL.createObjectURL(new Blob(['\ufeff'+body],{type:type+';charset=utf-8'})),a=document.createElement('a');
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);
}
function tcExport(){
 const f=(v,places=5)=>v.toFixed(places);
 const table=[['地區','比較組','年度','年中人口','年底人口','年底65歲以上人口','年底65歲以上占比 %','糖尿病 E08–E13 就醫人數','糖尿病每千人就醫率','65歲以上年中人口','65歲以上糖尿病就醫人數','65歲以上糖尿病每千人就醫率','失智症 F01–F03 就醫人數','失智症每千人就醫率','失智就醫資料狀態','統計範圍','就醫來源','人口來源']];
 for(const n of [ref,...tcSorted()]){
  const r=rx.conditions.t[n],t=tcPeople[n],d=tcDem(n);
  table.push([n,n===pair[0]?'A':n===pair[1]?'B':'',2025,r.mid,rows[n].pop,rows[n].older,f(r.senior),r.dm,f(xRate(n)),t.mid65,t.dm65,f(tcOlderRate(n)),d??'',d==null?'':f(d/r.mid*1000),d==null?'未查得公開分區人數':'官方全市合計','本國籍按戶籍地，門急住診含次診斷，病類內全年去重。兩病人數不可相加。',rx.annual,tcPopURL]);
 }
 tcFile('臺中市-2025年健保就醫與高齡人口-29區.csv',table.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
}
function tcSorted(){
 const value={dmRate:xRate,oldRate:tcOlderRate,senior:tcSenior,dm:n=>rx.conditions.t[n].dm,older:n=>rows[n].older}[tcOrder];
 return [...names].sort((a,b)=>value(b)-value(a))
}
function tcReport(){
 rxTable(['糖尿病人數','全齡 ‰','高齡占比','65+ 糖尿病人數','65+ 就醫率 ‰','失智就醫人數','65+ 人口'],n=>[nfmt(rx.conditions.t[n].dm),nfmt(xRate(n),2),nfmt(tcSenior(n),2)+'%',nfmt(tcPeople[n].dm65),nfmt(tcOlderRate(n),2),tcMissing(n),nfmt(rows[n].older)],tcSorted());
}
function tcMissing(n){return tcDem(n)==null?'<span class="tcMissing" aria-label="未查得分區公開值" title="未查得公開分區人數">—</span>':nfmt(tcDem(n))}
function tcRender(){
 const d=rx.conditions.t,old=metricY==='senior65',rate=v=>nfmt(v,2)+' ‰';
 $('rxKPI').innerHTML=rxCard('全市失智症就醫',nfmt(tcDem(ref))+' 人',rate(tcDem(ref)/d[ref].mid*1000)+' · F01–F03')+rxCard('全市糖尿病就醫',nfmt(d[ref].dm)+' 人',rate(xRate(ref))+' · E08–E13')+rxCard('長者糖尿病就醫',nfmt(tcPeople[ref].dm65)+' 人',rate(tcOlderRate(ref))+' · 65 歲以上')+rxCard('全市高齡人口占比',nfmt(tcSenior(ref),2)+'%',nfmt(rows[ref].older)+' 人 · 年底 65 歲以上');
 const report=[['失智症就醫人數',tcMissing],['全齡糖尿病就醫',n=>nfmt(d[n].dm)],['全齡就醫率 ‰',n=>nfmt(xRate(n),2),'all'],['65+ 糖尿病就醫',n=>nfmt(tcPeople[n].dm65)],['65+ 就醫率 ‰',n=>nfmt(tcOlderRate(n),2),'old'],['65+ 人口占比',n=>nfmt(tcSenior(n),2)+'%','age'],['65+ 年底人口',n=>nfmt(rows[n].older)]];
 $('rxSummary').innerHTML=`<table class="rxPairTable tcPair"><thead><tr><th>2025 年</th><th class="a">A ${pair[0]}</th><th class="b">B ${pair[1]}</th><th>全市</th></tr></thead><tbody>${report.map(([label,fn,k])=>`<tr class="${k===(old?'old':'all')||k==='age'?'tcFocus':''}"><th>${label}</th>${[...pair,ref].map(n=>`<td>${fn(n)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const [a,b]=pair;
 const gap=f=>Math.round(f(a)*100)/100-Math.round(f(b)*100)/100;
 const phrase=(f,u)=>Math.abs(gap(f))<.005?'兩區相同':a+'比'+b+(gap(f)>0?'高 ':'低 ')+nfmt(Math.abs(gap(f)),2)+u;
 $('rxSummary').insertAdjacentHTML('beforeend',`<p class="note">65+ 指 65 歲以上。兩列就醫率均為糖尿病，每千人以 ‰ 表示。「—」表示未查得公開值，不能當作 0 人。</p><div class="rxCall"><b>兩區比較 · ${a}與${b}</b><p>全齡糖尿病就醫率，${phrase(xRate,'‰')}。只看 65 歲以上，${phrase(tcOlderRate,'‰')}。</p><p>高齡人口占比，${phrase(tcSenior,' 個百分點')}。</p></div>`);
 $('tcOrder').value=tcOrder;
 $('tcOrder').onchange=e=>{tcOrder=e.target.value;tcReport()};
 for(const [id,key]of [['tcAll','senior'],['tcOld','senior65']]){
  $(id).setAttribute('aria-pressed',metricY===key);$(id).onclick=()=>{metricY=key;tcRender()};
 }
 $('tcLegend').textContent='每點代表一區，虛線是臺中市整體值。橫軸為'+(old?'65 歲以上':'全齡')+'糖尿病就醫率，縱軸為年底高齡人口占比。';
 $('tcWhy').onclick=e=>{e.preventDefault();$('tcRequest').open=true;$('tcData').scrollIntoView({block:'start'});$('tcRequest').querySelector('summary').focus({preventScroll:true})};
 $('tcDownload').onclick=()=>tcFile('臺中市-2025年失智症分區就醫人數-統計需求.txt',tcAsk,'text/plain');
 tcReport();rxScatter();sync();
}

pickScope(qry.get('scope')==='taichung'?'t':'n',true);
})();
