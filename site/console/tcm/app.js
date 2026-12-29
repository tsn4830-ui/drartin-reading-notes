(() => {
'use strict';
const $=id=>document.getElementById(id), data=window.tcmFacts, {shapes}=window.atlasFacts;
const home='https://radar.drtsengshihting.com/console/tcm/';
const fmt=(n,d=0)=>Number.isFinite(n)?n.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cfg={
 people:['全部中醫就診人數','人',0,'全年健保中醫門診，依戶籍地去重。'],
 rate:['中醫就診率','%',2,'中醫就診人數 ÷ 年中人口。'],
 visits:['中醫門診人次','人次',0,'包含同一人的多次中醫回診。'],
 perPerson:['每人平均就診','次',2,'中醫人次 ÷ 看過中醫的人數。'],
 prevPeople:['2024 中醫就診人數','人'],change:['中醫就診人數年增率','%',2,'2025 年相較 2024 年的人數變動。'],
 senior:['65 歲以上中醫就診','人'],seniorShare:['中醫就診者中 65 歲以上','%',2,'65 歲以上中醫就診者 ÷ 全部中醫就診者。'],
 u20:['0–19 歲中醫就診','人'],young:['20–39 歲中醫就診','人'],middle:['40–64 歲中醫就診','人'],
 male:['男性中醫就診','人'],female:['女性中醫就診','人'],
 td:['中醫申報含糖尿病','人',0,'中醫門診任一診斷列 E08–E13 的全年人數。'],
 tcmShare:['中醫就診者中列糖尿病','%',2,'分母為全年全部中醫就診者。'],
 dm:['糖尿病就醫・全醫療別','人',0,'含門急診與住院，依戶籍地歸戶。'],
 dmShare:['糖尿病就醫者中有中醫糖尿病申報','%',2,'分母為全醫療別糖尿病就醫者。'],
 asmr:['糖尿病標準化死亡率','人／十萬人',2,'全體人口，WHO 2000 世界標準人口。'],
 olderPct:['65 歲以上人口比例','%',2],older:['65 歲以上人口','人'],pop:['年底人口','人'],density:['人口密度','人／km²',1],
 docRate:['每萬人口中醫師','人',2,'2025 年底執業中醫師 ÷ 年底人口 × 10,000。'],
 doctors:['執業中醫師','人'],hospitalDoctors:['醫院中醫師','人'],clinicDoctors:['診所中醫師','人'],
 sites:['中醫特約院所','筆'],hospitals:['醫院含中醫科','筆'],clinics:['中醫診所等','筆'],siteRate:['每萬人口特約院所','筆',2,'以 2026 年名冊與 2025 年底人口估算。']
};
const groups=[
 ['健保中醫門診',['people','rate','visits','perPerson','prevPeople','change']],
 ['中醫就診者分布',['senior','seniorShare','u20','young','middle','male','female']],
 ['糖尿病對照',['td','tcmShare','dm','dmShare','asmr']],
 ['年底人口結構',['olderPct','older','pop','density']],
 ['年底中醫人力',['docRate','doctors','hospitalDoctors','clinicDoctors']],
 ['健保特約名冊',['sites','hospitals','clinics','siteRate']]
];
const preset={taiwan:['臺中市','臺北市','people','全國'],taichung:['清水區','東區','docRate','臺中市']};
const index=k=>groups.findIndex(([,arr])=>arr.includes(k)), year=k=>index(k)===5?'2026.12.29':k==='prevPeople'?'2024 年':k==='change'?'2024 → 2025':'2025 年';
const descr=k=>cfg[k][3]||(index(k)===5?'按特約代碼計數，含僅有地址的院所。':index(k)===4?'2025 年底執業人力，按執業地統計。':index(k)===3?'以年底戶籍人口計算。':'全年中醫門診依戶籍地歸戶。');
let scope,rows,names,keys,ref,a,b,m,target='a',tab,area,kind='all',before='';
const tc=()=>scope==='taichung', head=()=>rows[ref], val=(x,k)=>Number.isFinite(x[k])?fmt(x[k],cfg[k][2]):k==='asmr'?(x.deathStatus==='suppressed'?'隱匿':'未列'):'未分區';
const withUnit=(r,k)=>val(r,k)+(Number.isFinite(r[k])?' '+cfg[k][1]:'');
const allowed=(o,n,f)=>o.includes(n)?n:f;
const opt=(el,list,v)=>{el.replaceChildren(...list.map(n=>new Option(n,n)));el.value=v};
const pressed=(id,yes)=>$(id).setAttribute('aria-pressed',String(yes));
const hash=()=>allowed(['compare','all','sites','ai'],location.hash.slice(1),'compare');
function setup(p) {
 scope=p.get('scope')==='taichung'?'taichung':'taiwan';
 rows=data[scope];const [x,y,z,total]=preset[scope];ref=total;
 names=Object.keys(rows).filter(n=>n!==ref);
 keys=Object.keys(cfg).filter(k=>!tc()||index(k)>=3||['dm','asmr'].includes(k));
 a=allowed(names,p.get('a'),x);b=allowed(names,p.get('b'),y);
 if(a===b)b=a===y?x:y;
 m=allowed(keys,p.get('metric'),z);target='a';
 area=allowed([ref,...names],p.get('area'),ref);kind=allowed(['all','hospital','clinic'],p.get('kind'),'all');
 $('kind').value=kind;$('unmapped').checked=p.get('missing')==='1';$('search').value='';
 $('metrics').parentElement.scrollTop=0;opt($('a'),names,a);opt($('b'),names,b);opt($('area'),[ref,...names],area);
 for(const id of ['metric','rankMetric']){
  $(id).replaceChildren();
  for(const [title,arr] of groups){
   const g=document.createElement('optgroup');g.label=title;
   for(const k of arr.filter(n=>keys.includes(n)))g.append(new Option(cfg[k][0],k));
   if(g.children.length)$(id).append(g)
  }
 }
 pressed('tw',!tc());pressed('tc',tc());$('listTab').textContent=tc()?'全部 29 區':'全部 22 縣市';
 $('warning').hidden=!tc();$('mapTitle').textContent=tc()?'臺中市分區':'縣市分布';before='';
 summary();show();
}
function summary(){
 const r=head(),delta=(v,p)=>{const pct=(v/p-1)*100;return `較 2024 年 ${pct>0?'增加':pct<0?'減少':'持平'}${pct?' '+fmt(Math.abs(pct),2)+'%':''}`};
 const stat=(label,k,sub)=>`<div><span>${label}</span><strong>${val(r,k)} <small>${cfg[k][1]}</small></strong><small>${sub}</small></div>`;
 $('totals').innerHTML=stat(ref+' 2025 中醫就診人數','people','全病別 · '+delta(r.people,r.prevPeople))+stat('全年中醫門診人次','visits',delta(r.visits,r.prevVisits))+stat('中醫就診率','rate','每人平均 '+fmt(r.perPerson,2)+' 次')+stat('中醫申報含糖尿病','td','占中醫就診者 '+fmt(r.tcmShare,2)+'%');
 $('profile').innerHTML='<div class="row"><h2>'+ref+'中醫就診者年齡分布</h2><span>2025 年 · 男性 '+fmt(r.male)+' 人　女性 '+fmt(r.female)+' 人</span></div>'+
 '<div class="ageChart">'+['u20','young','middle','senior'].map((k,i)=>{const pct=100*r[k]/r.people;return `<div><span>${['0–19 歲','20–39 歲','40–64 歲','65 歲以上'][i]}</span><strong>${fmt(r[k])} 人</strong><div><i style="width:${pct}%"></i></div><small>${fmt(pct,2)}%</small></div>`}).join('')+'</div>';
 $('explain').innerHTML=`<p>${ref} 2025 年有 <strong>${fmt(r.td)} 人</strong>的中醫門診至少一次列有糖尿病診斷。以全部看過中醫的 ${fmt(r.people)} 人為分母，占 <strong>${fmt(r.tcmShare,2)}%</strong>。以全醫療別糖尿病就醫的 ${fmt(r.dm)} 人為分母，占 <strong>${fmt(r.dmShare,2)}%</strong>。</p>
 <p>同一位糖尿病患者若只因腰痛看中醫，且中醫申報未列糖尿病，就只會列入全部中醫就診人數。申報也可能只在次診斷列糖尿病，無法據此確認治療目的。</p>`;
}
function sync(){
 const p=new URLSearchParams({scope,a,b,metric:m});
 if(tab==='sites'){p.set('area',area);p.set('kind',kind);if($('unmapped').checked)p.set('missing','1')}
 const relative='?'+p+'#'+tab;
 if(location.protocol!=='file:')history.replaceState(null,'',relative);
 $('guide').href='../guide/?'+new URLSearchParams({scope,a,b})+'#maps';
 $('region').href='../'+scope+'/?'+new URLSearchParams({a,b,year:2025,factor:'tcmRate'})+'#resources';
 const primary=({people:'tcmPeople',td:'tcmDm',rate:'tcmUse',docRate:'tcmRate',sites:'tcmSites',doctors:'tcmDocs',dm:'allDm25',olderPct:'older',asmr:'dm'})[m]||'tcmRate';
 $('gap').href='../care-gap/?'+new URLSearchParams({scope,a,b,primary,secondary:primary==='older'?'tcmRate':'older',split:1,year:2025});
 $('toSites').href='?'+new URLSearchParams({scope,a,b,metric:m,area:a})+'#sites';
 $('toSites').textContent='看'+a+'院所 ↗';return home+relative;
}
function show(){
 tab=hash();
 for(const [name,id] of Object.entries({compare:'mapTab',all:'listTab',sites:'siteTab',ai:'aiTab'})){
  $(name==='compare'?'panels':name).hidden=name!==tab;$(id).setAttribute('aria-current',name===tab?'page':'false');
 }
 $('profile').hidden=tab!=='compare';
 $('pair').hidden=!['ai','compare'].includes(tab);
 $('a').value=a;$('b').value=b;$('metric').value=$('rankMetric').value=m;
 pressed('setA',target==='a');pressed('setB',target==='b');sync();
 if(tab==='compare'){draw();compare()}else if(tab==='all')rank();else if(tab==='sites')directory();else ai();
}
const ranked=()=>[...names].sort((x,y)=>(rows[y][m]??-Infinity)-(rows[x][m]??-Infinity));
function draw(){
 const colors=['#d7ede5','#9bd4bc','#55b196','#168470','#074b48'];
 const ds=ranked().map(n=>rows[n][m]).filter(Number.isFinite).reverse();
 const cuts=[1,2,3,4].map(i=>ds[Math.floor(i*ds.length/5)]).filter((x,i,all)=>x!==ds[0]&&all.indexOf(x)===i);
 const color=v=>!Number.isFinite(v)?'url(#void)':colors[Math.round((cuts.length?4/cuts.length:1)*cuts.filter(q=>q<=v).length)];
 $('year').textContent=year(m);$('measure').textContent=descr(m)+' 依所選範圍約五等分，同值同色。';
 const label=n=>n+' · '+withUnit(rows[n],m);
 const inset=tc()?'':[['金門縣',25],['連江縣',185],['澎湖縣',345]].map(([n,y])=>`<g data-name="${n}"><rect x="8" y="${y}" width="120" height="155" rx="12" fill="#f6fcfa" stroke="#a3c4bc"/><text x="68" y="${y+135}">${n}</text></g>`).join('');
 const outline=[a,b].map((n,i)=>`<path class="outline" d="${shapes[scope][n]}" stroke="${i?'#0a689c':'#b7430a'}" stroke-dasharray="${i?'6 4':'none'}"/>`).join('');
 $('canvas').innerHTML=`<svg viewBox="0 0 ${tc()?'760 500':'530 650'}" role="group" aria-label="${cfg[m][0]}，點擊更換 ${target.toUpperCase()}"><defs><pattern id="void" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#eff1f2"/><path d="M0 0L8 8" stroke="#9ba8a8" stroke-width="2"/></pattern></defs>${inset}`+
 names.map(n=>`<path class="zone" tabindex="0" role="button" data-name="${n}" aria-label="${label(n)}" aria-pressed="${n===(target==='a'?a:b)}" fill="${color(rows[n][m])}" d="${shapes[scope][n]}"><title>${label(n)}</title></path>`).join('')+outline+'</svg>';
 $('hover').textContent=label(target==='a'?a:b);
 for(const p of $('canvas').querySelectorAll('[data-name]')){
  const n=p.dataset.name;
  p.onfocus=p.onpointerenter=()=>$('hover').textContent=label(n);
  p.onclick=()=>change(target,n);
  p.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();change(target,n);$('canvas').querySelector('.zone[data-name="'+n+'"]').focus()}};
 }
 $('legend').innerHTML=[ds[0],...cuts].map((v,i)=>`<span><i style="background:${color(v)}"></i>${'≥ '}${fmt(v,cfg[m][2])}</span>`).join('')+'<span>'+cfg[m][1]+'</span>'+(ds.length<names.length?'<span>斜線　隱匿或未列</span>':'');
}
function compare(){
 const x=rows[a],y=rows[b],u=cfg[m][1],v=x[m]-y[m];
 const diff=Number.isFinite(x[m])&&Number.isFinite(y[m])?(v===0?'兩地相同':a+'比'+b+(v>0?'多':'少')+' '+fmt(Math.abs(v),cfg[m][2])+' '+(u==='%'?'個百分點':u)):'有缺值，無法計算差異';
 $('readout').innerHTML=`<b>${cfg[m][0]}</b><span>${diff}</span>`;
 let table=`<thead><tr><th>指標</th><th class="a">A ${a}</th><th class="b">B ${b}</th></tr></thead>`;
 const order=tc()?[4,5,2,3]:[0,2,4,3,1,5];
 for(const i of order){
  const [title,list]=groups[i],show=list.filter(k=>keys.includes(k));
  table+='<tbody><tr><th colspan="3">'+title+' · '+(i===5?'2026.12.29':i===0?'2025 年與前一年':'2025 年')+'</th></tr>';
  for(const k of show)table+=`<tr class="${k===m?'selected':''}"><th scope="row"><button data-k="${k}" title="在地圖查看這個指標">${cfg[k][0]}<small>${cfg[k][1]}</small></button></th><td>${val(x,k)}</td><td>${val(y,k)}</td></tr>`;
  table+='</tbody>';
 }
 $('metrics').innerHTML=table;
}
function setMetric(k){
 if(!keys.includes(k))return;m=k;show();
 if(tab==='compare'){
  const frame=$('metrics').parentElement,sel=$('metrics').querySelector('tr.selected');
  if(sel)frame.scrollTop=Math.max(0,sel.getBoundingClientRect().top-frame.getBoundingClientRect().top+frame.scrollTop-92);
 }
}
function change(side,n){if(!names.includes(n))return;if(side==='a'){if(n===b)b=a;a=n}else{if(n===a)a=b;b=n}show()}
function rank(){
 const extra=tc()?['docRate','sites','dm','olderPct']:['people','visits','rate','td','docRate','olderPct'];
 const cols=[m,...extra.filter(k=>k!==m)],ls=ranked();
 $('rankTitle').textContent=names.length+(tc()?' 區':' 縣市')+' · '+cfg[m][0];
 $('totalNote').textContent=year(m)+' · '+(Number.isFinite(head()[m])?ref+' '+withUnit(head(),m)+'。':'')+descr(m)+(tc()?'':' 全國人數含戶籍不詳者。')+' 選 A 或 B 即可帶入兩地比較。';
 const max=Math.max(...ls.map(n=>Math.abs(rows[n][m]??0)),1);
 $('ranking').innerHTML='<thead><tr><th>地區</th>'+cols.map(k=>`<th><button data-k="${k}">${cfg[k][0]}<small>${year(k)} · ${cfg[k][1]}</small></button></th>`).join('')+'<th>設為</th></tr></thead><tbody>'+
 ls.map((n,i)=>{const r=rows[n];return `<tr><th><small>${Number.isFinite(r[m])?ls.findIndex(o=>rows[o][m]===r[m])+1:'—'}</small>${n}</th>`+
 cols.map((k,j)=>j?`<td>${val(r,k)}</td>`:`<td class="bar" style="--fill:${100*Math.abs(r[k]??0)/max}%">${val(r,k)}</td>`).join('')+`<td><button class="a" aria-label="A 選擇${n}" data-a="${n}" aria-pressed="${a===n}">A</button><button class="b" aria-label="B 選擇${n}" data-b="${n}" aria-pressed="${b===n}">B</button></td></tr>`}).join('')+'</tbody>';
 $('rankNote').textContent='目前 A '+a+' 與 B '+b+'。橫向捲動可看其他指標，點欄名重新排序。';
}
function ai(){
 const ks=tc()?['docRate','doctors','sites','dm','asmr','olderPct']:['people','visits','rate','senior','td','dm','dmShare','docRate','sites','olderPct','asmr'];
 $('prompt').value=['請以醫療管理者的角度，比較下列兩地的中醫利用、供給與糖尿病照護需求。先說明可觀察到的差異，再提出三個值得核實的問題。請勿把區域資料推論為個人療效或因果關係。',
 ...[a,b].map(n=>n+'\n'+[...new Set([m,...ks])].map(k=>year(k)+' '+cfg[k][0]+' '+withUnit(rows[n],k)).join('，')),
 tc()?'臺中全市中醫就診 '+fmt(head().people)+' 人，未提供區別中醫就診或糖尿病中醫人數。請勿推估。':'年度中醫就診人數按戶籍地歸戶。中醫糖尿病申報含次診斷，不代表治療目的。',
 '糖尿病就醫 E08–E13 含門急診及住院。死亡率按 WHO 2000 標準化。中醫師按執業地，院所以特約代碼計，人口基準為 2025 年底，就診率採年中人口。跨年、跨區及自費未申報均須留意。',
 '來源　衛福部 114 年全民健康保險醫療統計、醫事機構服務量與死因年報、健保署、內政部、臺中市衛生局。',home+'?'+new URLSearchParams({scope,a,b,metric:m})+'#compare',data.links.visits].join('\n\n');
}

let map,marks,limits,street,shapesLayer,loading,hits=[],offset=0;
const normalize=s=>s.normalize('NFKC').replaceAll('台','臺').toLowerCase().replace(/\s+/g,'');
const kindName=r=>r.type==='hospital'?'醫院':'診所';
const perPage=12;
const mapSearch=r=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address+' '+r.name);
function load(src){return new Promise((ok,err)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=err;document.head.append(sc)})}
async function directory(){
 if(!loading)loading=Promise.all([load('../accessibility/vendor/leaflet.js'),load('providers.js?v='+data.version)]);
 try{await loading}catch{loading=null;$('summary').textContent='名冊載入失敗，請重新整理。';return}
 if(tab!=='sites')return;
 if(!map){
  map=L.map('location',{scrollWheelZoom:false,preferCanvas:true,maxZoom:19,minZoom:6,zoomControl:true,attributionControl:true});
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  marks=L.layerGroup().addTo(map);
  $('fit').disabled=$('street').disabled=false;
  $('fit').onclick=fit;
  $('street').onchange=()=>{
   if($('street').checked){
    if(!street){
     street=L.tileLayer('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',{maxZoom:19,noWrap:true,attribution:'內政部國土測繪中心',referrerPolicy:'no-referrer'});
     street.on('tileerror',()=>{$('layerInfo').textContent='部分街道圖磚暫時無法顯示。院所名冊和點位可繼續查詢。'})
    }
    street.addTo(map);
   }else if(street)street.remove();
  };
 }
 map.invalidateSize();
 if(before!==scope){
  if(shapesLayer)shapesLayer.remove();
  shapesLayer=L.geoJSON(window.tcmPlaces.bounds[scope],{style:{color:'#678d82',weight:1,fillColor:'#cbe6d8',fillOpacity:.29},interactive:false}).addTo(map);
  before=scope;
 }
 filter();
}
function fit(){
 map.closePopup();
 if(limits?.isValid())map.fitBounds(limits,{padding:[20,20],maxZoom:15,animate:false});
 else map.fitBounds(shapesLayer.getBounds(),{padding:[15,15],animate:false});
}
function info(r){
 return `<div class="meta"><span class="${r.type}">${kindName(r)}</span> ${esc(r.county+r.town)} ‧ ${esc(r.code)}</div><strong>${esc(r.name)}</strong><p>${esc(r.address)}</p><a href="tel:${r.phone.split(/(?:#|轉|,|、|;)/)[0].replace(/[^0-9+]/g,'')}">${esc(r.phone)}</a> · <a target="_blank" rel="noopener noreferrer" href="${esc(mapSearch(r))}">外部地圖 ↗</a>`;
}
function filter(){
 if(!map||tab!=='sites')return;
 area=$('area').value;kind=$('kind').value;
 const words=$('search').value.trim().split(/\s+/).filter(Boolean).map(normalize);
 hits=window.tcmPlaces.records.filter(r=>(tc()?r.county==='臺中市'&&(area===ref||r.town===area):area===ref||r.county===area)
   &&(kind==='all'||kind===r.type)&&(!$('unmapped').checked||!r.source)
   &&words.every(w=>normalize(r.name+r.address+r.code+r.county+r.town).includes(w)));
 offset=0;
 const points=hits.filter(r=>r.source),h=hits.filter(r=>r.type==='hospital').length;
 $('summary').textContent=`${area} ‧ 共 ${fmt(hits.length)} 筆（醫院 ${fmt(h)}、診所 ${fmt(hits.length-h)}）　已定位 ${fmt(points.length)} 筆，僅地址 ${fmt(hits.length-points.length)} 筆`;
 marks.clearLayers();limits=L.latLngBounds([]);
 const grouped=new Map();
 for(const r of points){const k=r.lat+','+r.lon;if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(r)}
 for(const group of grouped.values()){
  const r=group[0],pt=[r.lat,r.lon],hospital=group.some(x=>x.type==='hospital');
  limits.extend(pt);
  L.circleMarker(pt,{radius:hospital?7:4.5,color:'#fff',weight:1,fillColor:hospital?'#bf5116':'#087462',fillOpacity:.92})
   .bindTooltip(()=>esc(r.name)+(group.length>1?' 等 '+group.length+' 筆':''))
   .bindPopup(()=>group.map(info).join('<hr>'),{maxHeight:230,minWidth:175}).addTo(marks);
 }
 if(!points.length&&area!==ref){
  const layer=shapesLayer.getLayers().find(l=>l.feature.properties.name===area);if(layer)limits=layer.getBounds();
 }
 fit();page();sync();
}
function page(){
 $('results').innerHTML=hits.slice(offset,offset+perPage).map((r,i)=>`<article>${info(r)}${r.source?`<button data-pos="${i+offset}" aria-label="定位${esc(r.name)}">定位</button>`:'<span class="unlocated">僅地址</span>'}</article>`).join('')||'<p class="notice">沒有符合的名冊資料。請切換地區或清除篩選。</p>';
 $('results').scrollTop=0;$('prev').disabled=!offset;$('next').disabled=offset+perPage>=hits.length;
 $('page').textContent=hits.length?`${offset/perPage+1} / ${Math.ceil(hits.length/perPage)} 頁`:'0 筆';
}
$('results').onclick=e=>{
 const btn=e.target.closest('[data-pos]');if(!btn)return;
 const r=hits[+btn.dataset.pos],pt=[r.lat,r.lon];
 map.setView(pt,16,{animate:false});
 L.popup({maxHeight:210,minWidth:186}).setLatLng(pt).setContent(info(r)+'<p>定位依據 ‧ '+({door:'政府門牌',nhi:'健保署地圖',atlas:'同碼同址公開座標'})[r.source]+'</p>').openOn(map);
 $('location').scrollIntoView({block:'nearest'});
};
$('prev').onclick=()=>{offset-=perPage;page()};$('next').onclick=()=>{offset+=perPage;page()};
for(const k of ['area','kind','unmapped'])$(k).onchange=filter;
let delay;
$('search').oninput=()=>{clearTimeout(delay);delay=setTimeout(filter,170)};
$('clear').onclick=()=>{$('area').value=ref;$('kind').value='all';$('search').value='';$('unmapped').checked=false;filter()};
function csv(){
 const columns=['範圍','地區','選取',...keys.map(k=>year(k)+' '+cfg[k][0].replace(/^2024 /,'')+'（'+cfg[k][1]+'）'),'糖尿病死亡率原表狀態','中醫就診統計','中醫人力','特約名冊','說明'];
 const lines=[columns];
 for(const n of [ref,...names]){
  const row=rows[n];
  lines.push([ref,n,n===ref?'合計':n===a?'A':n===b?'B':'',...keys.map(k=>row[k]??''),row.deathStatus??'合計列不列示死亡率',tc()?'中醫就診人數未分區':data.links.visits,tc()?data.links.t4:data.links.staff,'https://data.gov.tw/dataset/168341',home+'#sources']);
 }
 const file=new Blob(['\uFEFF'+lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const tag=document.createElement('a');tag.href=URL.createObjectURL(file);tag.download='中醫就診與資源-'+ref+'-'+names.length+'地區.csv';tag.click();setTimeout(()=>URL.revokeObjectURL(tag.href),1500);
}
let clock;
async function copy(text,notice){
 try{await navigator.clipboard.writeText(text);clearTimeout(clock);$('toast').textContent=notice;$('toast').hidden=false;clock=setTimeout(()=>$('toast').hidden=true,3200)}
 catch{$('text').value=text;$('fallback').showModal();$('text').select()}
}
$('copy').onclick=()=>copy($('prompt').value,'已複製公開統計與提問');
$('share').onclick=()=>copy(sync(),tab==='sites'?'已複製地區與機構篩選，未包含搜尋文字':'已複製比較連結');
$('tw').onclick=()=>{if(tc())setup(new URLSearchParams())};$('tc').onclick=()=>{if(!tc())setup(new URLSearchParams('scope=taichung'))};
$('swap').onclick=()=>{[a,b]=[b,a];show()};
for(const k of ['a','b']){
 $(k).onchange=()=>change(k,$(k).value);
 $('set'+k.toUpperCase()).onclick=()=>{target=k;show()};
}
for(const id of ['metric','rankMetric'])$(id).onchange=()=>setMetric($(id).value);
for(const el of document.querySelectorAll('.export'))el.onclick=csv;
for(const id of ['metrics','ranking'])$(id).onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;const d=btn.dataset;
 if(d.k){setMetric(d.k);if(id==='metrics'&&innerWidth<900)$('panels').scrollIntoView({block:'start'})}
 if(d.a||d.b){change(d.a?'a':'b',d.a||d.b);location.hash='compare'}
};
for(const [id,k] of Object.entries({y25:'visits',y24:'previous',t4:'t4',staff:'staff'}))$(id).href=data.links[k];
const total=data.taiwan['全國'];
$('geoNote').textContent=`全國共 ${fmt(total.sites)} 筆（醫院 ${total.hospitals}、診所 ${fmt(total.clinics)}），已定位 ${fmt(total.mapped)} 筆，僅地址 ${total.sites-total.mapped} 筆。`;
function route(){
 if(location.hash==='#sources'){$('sources').open=true;$('sources').scrollIntoView();return}
 show();
 if(['#ai','#sites','#all','#compare'].includes(location.hash))document.querySelector('.tabs').scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',route);
const anchor=location.hash;
setup(new URLSearchParams(location.search));
if(anchor==='#sources'){$('sources').open=true;requestAnimationFrame(()=>$('sources').scrollIntoView())}
else if(anchor&&anchor!=='#compare')requestAnimationFrame(()=>document.querySelector('.tabs').scrollIntoView());
})();
