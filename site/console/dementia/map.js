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
const nav=()=>['#sites','#methods'].includes(location.hash)?location.hash.slice(1):'compare';
const areaOptions=()=>names.map(s=>[s,s]);
function pickScope(v,initialize=false){
 scope=v;ref=origins[v];rows=areas[v];names=Object.keys(rows).filter(n=>n!==ref);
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
 if(u.href!==location.href)history.replaceState(null,'',u.href);
}
function go(){
 page=nav();
 if(page==='methods')$('evidence').hidden=false;
 $('comparison').hidden=page!=='compare';$('directory').hidden=page!=='sites';$('evidence').hidden=page!=='methods';
 $('export').hidden=page==='methods';
 $('lead').textContent=page==='sites'?from+'名冊，查詢服務地址與聯繫方式。':page==='methods'?'讀懂推估、確診紀錄與服務量的差別。':tc()?'比較行政區人口結構與照護資源。區級確診及服務人數尚無可比資料。':'對照兩地的失智症推估、確診紀錄與照護資源。';
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(page==='compare')render();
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
 pair.forEach((n,i)=>{const chip=$('show'+(i?'B':'A'));chip.textContent='查'+n+'照護據點 ↗';chip.onclick=()=>{active='';activeArea=n;kindPick='';$('district').value=n;$('kind').value='';$('query').value=''}});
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
 ['定位與資料保護','比對同鄉鎮市區門牌或同址醫療機構，經行政區界檢核才標點。樓層相近時取同門牌的代表座標，點位僅供辨識，未必位於入口。未核對的地址仍計入名冊。查詢在瀏覽器內完成，分享只保留選區、指標及公開機構選項。街道底圖由國土測繪中心提供，點選外部地圖才會將名冊地址帶入 Google 地圖。',link('https://maps.nlsc.gov.tw/','國土測繪圖資服務雲')]
 ];
 $('sources').innerHTML=notes.map(([h,t,l])=>`<article><h3>${h}</h3><p>${t} ${l}</p></article>`).join('');
}
function setupMap(){
 if(sectionMap)return;
 sectionMap=L.map('markers',{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,minZoom:6,maxZoom:18,preferCanvas:true}).setView([23.75,120.85],7);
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
const coordLabel=r=>r.pos?doc[r.pos[2]]:'僅列名冊';
const mapsLink=r=>r.address.length<=r.county.length+r.town.length?'':link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address),'查地址');
const phone=r=>r.tel?`<a href="tel:${esc(r.dial)}">${esc(r.tel)}</a>`:'';
function filterSites(keep=''){
 active=keep;activeArea=$('district').value;kindPick=$('kind').value;
 const norm=s=>s.normalize('NFKC').replaceAll('台','臺').toLowerCase().replace(/\s/g,'');
 const q=norm($('query').value);
 visible=items.filter(r=>r.scope===scope&&(!activeArea||region(r)===activeArea)&&(!kindPick||r.kind===kindPick)&&norm(r.address+r.name).includes(q));
 const count=visible.filter(r=>r.pos).length;
 $('counts').innerHTML=`<strong>${activeArea||ref} · ${visible.length} 筆</strong>　${count} 筆可定位　${visible.length-count} 筆僅列名冊`;
 const typeList=Object.keys(kind).filter(k=>!tc()||k!=='house');
 $('mapkey').innerHTML=typeList.map(k=>`<span class="${k}">${kind[k]} ${visible.filter(r=>r.kind===k).length}</span>`).join('');
 $('rosterNote').innerHTML=`${from} · ${link(tc()?url.tcunit:url.ltc,'原始清冊')}。同址可有多筆服務。${tc()?'此版列共照中心與社區據點。全國版另有團體家屋。':'全國版以同一月份比較。臺中另有 9 月分區版。'} <a href="#methods">資料說明 ↗</a>`;
 $('mapnote').textContent=!visible.length?'目前篩選條件無符合的服務。':!count?'這些服務的門牌尚待核對，請查看名冊與原表。地圖只顯示區界。':'數字為相近位置的服務筆數，放大可分辨。未完成門牌比對的服務只列在名冊。';
 $('list').innerHTML=visible.map(r=>`<article id="row-${r.id}" class="${r.kind}" data-id="${r.id}"><div class="meta"><span>${typeName(r)}</span><small>${coordLabel(r)}</small></div><h3>${esc(r.name)}</h3><p>${esc(r.address)}${r.address===r.county+r.town?'（原表未列門牌）':''}</p><div class="actions">${r.pos?`<button data-show="${r.id}">地圖定位</button>`:''}${phone(r)}${mapsLink(r)}${link(sourceURL(r),'原表')}</div></article>`).join('')||'<p class="empty">此條件下沒有名冊紀錄。請試試其他地區或清除篩選。</p>';
 $('list').scrollTop=0;
 $('list').querySelectorAll('button[data-show]').forEach(b=>{b.onclick=()=>selectSite(b.dataset.show)});
 sectionMap.closePopup();geom.clearLayers();
 const shown=borders[layer()].filter(g=>!activeArea||g.properties.name===activeArea);
 const layerBounds=L.geoJSON(shown,{interactive:false,style:{weight:1.6,color:'#287165',opacity:.7,fillColor:'#78bbae',fillOpacity:.11}}).addTo(geom).getBounds();
 latest=layerBounds;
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
 const html=rowsAt.map(r=>`<div class="pop"><small>${typeName(r)}</small><strong>${esc(r.name)}</strong>${esc(r.address)}<br>${phone(r)} ${link(sourceURL(r),'原表')} ${mapsLink(r)}</div>`).join('');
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
  lines=[['名冊','縣市','鄉鎮市區','類型','名稱','地址','公開電話','定位方式','經度','緯度','來源'],
  ...visible.map(r=>[from,r.county,r.town,typeName(r),r.name,r.address,r.tel||'',coordLabel(r),r.pos?.[0]??'',r.pos?.[1]??'',sourceURL(r)])];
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
$('export').onclick=csv;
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
$('clear').onclick=()=>{$('district').value=$('query').value=$('kind').value='';filterSites()};
$('fit').onclick=()=>{markActive('');fit()};
window.addEventListener('hashchange',()=>{go();window.scrollTo({top:0,behavior:'instant'})});
pickScope(qry.get('scope')==='taichung'?'t':'n',true);
})();
