(() => {
'use strict';
const $=id=>document.getElementById(id),F=window.planData,S=window.tcmFacts,registry=window.westRegistry;
const base='https://radar.drtsengshihting.com/console/care-gap/west/compare.html';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}):'無資料';
const norm=t=>t.normalize('NFKC').replaceAll('台','臺').replace(/\s+/g,'').toLowerCase();
const choice=(t,v,f)=>t.includes(v)?v:f;
const coastal=['大安區','大甲區','外埔區','清水區','沙鹿區','梧棲區','龍井區','大肚區'];
const points=F.points.traffic,prior=F.points.past,stations=new Map(points.map(s=>[s.code,s]));
const roads=F.roads.map(([id,x,y,town,village,name,st,dist,near,...m])=>({code:'C'+id,x:x/1e7,y:y/1e7,town,village,name,st,dist,near,m,county:'臺中市'}));
const ctx=window.siteContext;
for(const [collection,source] of [[points,ctx.traffic],[prior,ctx.past],[roads,ctx.roads]]){
 if(collection.length!==source.length)throw Error('請重新整理，地圖版本不一致');
 collection.forEach((s,i)=>{s.area=source[i];if(s.route)s.village=s.area[9]||''})
}
let range=500,parkOnly=false;
const hasOfficial=s=>s.county==='臺中市';
const lots=s=>s.area[8];
const nearby=s=>lots(s).filter(([,d])=>d<=range);
const closest=s=>lots(s)[0]?.[1];
const distanceText=d=>Number.isFinite(d)?'約 '+fmt(d)+' m':'2 km 內未收錄';
const insideAge=(s,i=ix)=>s.area[2*i];
const extraAge=(s,i=ix)=>s.area[2*i+1];
const income=s=>s.area[6]?fmt(s.area[6]/10,1)+' 萬元':'未配對';
const taxUrl=s=>'https://www.fia.gov.tw/WEB/fia/ias/isa113s/isa113/113_165-'+ctx.taxLink[s.county]+'.pdf';
const lotName=lot=>lot[4]==='OSM'?lot[3]:lot[3].replace(/P$/,'').split('-').slice(lot[4]==='OSM'?0:2).join(' · ')||lot[3];
const lotLink=lot=>lot[4]==='OSM'?'https://www.openstreetmap.org/'+lot[0]:'https://www.google.com/maps/search/?api=1&query='+lot[2]+'%2C'+lot[1];
const sourceName=s=>hasOfficial(s)?'臺中市交通局':'OpenStreetMap';
const totalStalls=s=>nearby(s).reduce((n,[j])=>n+ctx.parks[j][5],0);
function parkCell(s){
 const n=nearby(s).length;
 if(!n)return '未查到';
 return hasOfficial(s)?fmt(n)+' 場<small>共 '+fmt(totalStalls(s))+' 汽車格</small>':fmt(n)+' 處<small>OSM 標記</small>';
}
function parkingDetail(s,i){
 const matches=nearby(s);
 const items=matches.length?matches:lots(s).slice(0,1);
 const hint=matches.length?'':items.length?'範圍外最近一處':'2 km 內無可用資料';
 return `<div class="lotBlock"><strong class="${i?'b':'a'}">${i?'B':'A'}　${esc(areaName(s))}</strong><small>${sourceName(s)}　${matches.length?matches.length+' 處':hint}</small>${items.slice(0,3).map(([j,d])=>{
 const l=ctx.parks[j];return `<a target="_blank" rel="noopener noreferrer" href="${esc(lotLink(l))}">${esc(lotName(l))} ↗<small>${distanceText(d)} · ${l[5]?esc(l[4])+' · '+fmt(l[5])+' 格':'OSM 圖資'}</small></a>`
 }).join('')}</div>`;
}
function renderContext(ss){
 $('lots').innerHTML=ss.map(parkingDetail).join('');
 const sources=new Set(ss.map(sourceName));
 $('lotNote').textContent=(sources.size>1?'兩地的停車資料來源不同，請分別核對。':'')+'列出最靠近的 3 處。直線距離以場址代表點計算，車格為登記總數。請現勘入口、收費、共享時段及步行路線。';
 $('incomeNote').textContent='2024 年所得取候選點所在村里，每納稅單位全年綜合所得總額的中位數。涵蓋各年齡層，無法代表服務圈、40 至 64 歲族群或診所收入。';
}
function drawLots(z,within){
 if(!$('showPark').checked||z<11)return;
 const chosen=new Set([A,B].filter(Boolean).flatMap(s=>nearby(s).map(t=>t[0])));
 for(const [j,l] of ctx.parks.entries()){
  const [id,x,y,name,kind,cap,address]=l;
  if(!within(y,x)||city()&&kind==='OSM')continue;
  const q=chosen.has(j),label=esc(lotName(l));
  const dist=[A,B].filter(s=>s&&hasOfficial(s)===(l[4]!=='OSM')).map(s=>{
   const v=lots(s).find(([k])=>k===j);return v?(s===A?'A ':'B ')+distanceText(v[1]):'';
  }).filter(Boolean).join(' · ');
  const marker=L.marker([y,x],{icon:L.divIcon({className:'parkIcon'+(q?' inside':''),html:'P',iconSize:q?[24,24]:[19,19],iconAnchor:q?[12,12]:[9,9]}),keyboard:z>=14,title:'停車場 '+lotName(l),zIndexOffset:-400}).addTo(dots);
  marker.bindTooltip(label).bindPopup(`<b>${label}</b><p>${esc(kind)} · ${cap?fmt(cap)+' 個汽車格（登記量）':'請確認開放條件'}<br>${esc(address)} ${dist}</p><a href="${esc(lotLink(l))}" target="_blank" rel="noopener noreferrer">查看位置 ↗</a>`,{autoPan:false});
 }
}
function extraCSV(s){
 const n=nearby(s).length,d=closest(s),l=lots(s).length?ctx.parks[lots(s)[0][0]]:null;
 return [insideAge(s),extraAge(s),s.area[6]??'',s.area[7]??'',range,sourceName(s),n||'',hasOfficial(s)&&n?totalStalls(s):'',l?lotName(l):'',d!=null?d.toFixed(1):'',l?.[5],taxUrl(s),hasOfficial(s)?'https://data.gov.tw/dataset/83931':'https://www.openstreetmap.org/copyright','村里所得涵蓋全年齡。空白表示未配對或未查到符合資料。車格為登記量，非即時。']
}

const westMode=new URLSearchParams(location.search).get('network')==='all'?'all':'dm';
const networkTitle=westMode==='dm'?'健保糖尿病方案':'西醫名冊';
const allModels=window.westCompare[westMode];
let indexWest=0;
for(const set of [roads,points,prior])for(const s of set){
 const meta=allModels[indexWest++];s.near=meta[0];s.centers=[];
 for(let i=0;i<3;i++){
  const [g,e,c,h,risk,a,hc]=meta.slice(1+i*7,8+i*7);
  s.m[i].splice(2,5,g,e,c,h,risk);s.area[2*i+1]=a;s.centers.push(hc);
 }
}
if(indexWest!==allModels.length)throw Error('版本不一致，請重新載入');
$('network').value=westMode;
$('network').onchange=()=>{const u=new URL(location.href);u.searchParams.set('network',$('network').value);location.assign(u)};
$('definition').textContent=westMode==='dm'?'使用 1,982 家健保糖尿病方案院所。新增涵蓋指原本不在任何方案院所半徑內的居民，包含未罹病者。':'使用 11,204 家已定位西醫院所，包含各專科及方案衛生所。新增涵蓋反映到任一院所的距離，不能推論糖尿病服務量。';
const counts=Object.fromEntries(['taiwan','taichung'].map(k=>[k,Object.fromEntries(Object.entries(S[k]).map(([n,v])=>[n,{density:v.density,pop:v.pop,n:0}]))]));
for(const r of registry.records)if(westMode==='all'||r.dm){
 counts.taiwan[r.county].n++;
 if(r.county==='臺中市')counts.taichung[r.town].n++;
}
const supply=s=>zone(s).n/zone(s).pop*10000;

const catalog=registry.records.filter(t=>t.source&&(westMode==='all'||t.dm));
const radii=[500,800,1000],pageSize=10;
const lab={gain:'新增涵蓋居民',age:'圈內 40 至 64 歲',servedAge:'新增涵蓋 40 至 64 歲',senior:'新增涵蓋長者',density:'圈內人口密度',cars:'測站日車流'};
let mode,area,min,yr,sort,radius,ix,one,all=[],ranking=[],A,B,focus,pg=0,txt='',routeURL='';
const city=()=>mode==='taichung';
const group=s=>city()?s.town:s.county;
const names=()=>Object.keys(S[mode]).slice(1);
const getStation=s=>s.route?s:stations.get(s.st);
const flow=s=>getStation(s)?.flow;
const roadName=s=>s.route?s.route+' '+s.name:s.name;
const full=s=>s.county+s.town+(s.village||'')+' '+roadName(s);
const areaName=s=>city()?s.town+s.village:s.county+s.town;
const density=(s,i=ix)=>s.m[i][0]/(Math.PI*(radii[i]/1000)**2);
const measure=(s,i=ix)=>sort==='age'?insideAge(s,i):sort==='servedAge'?extraAge(s,i):sort==='density'?density(s,i):sort==='cars'?flow(s):s.m[i][sort==='senior'?3:2];
const score=s=>measure(s)??-1;
const compare=(a,b)=>score(b)-score(a)||b.m[ix][2]-a.m[ix][2]||b.m[ix][3]-a.m[ix][3]||(flow(b)??-1)-(flow(a)??-1)||a.code.localeCompare(b.code,'en',{numeric:true});
const label=(s,i=ix)=>fmt(measure(s,i))+(sort==='density'?' 人/km²':sort==='cars'?' 輛／日':' 人');
const zone=s=>counts[mode][group(s)];
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
function init(p){
 range=choice([300,500,800],Number(p.get('park')),500);parkOnly=p.get('near')==='1';
 $('parkRange').value=String(range);$('parkOnly').checked=parkOnly;
 mode=p.get('scope')==='taiwan'?'taiwan':'taichung';
 area=choice(['all',...(city()?['west']:[]),...names()],p.get('area'),'all');
 min=choice([0,1,20000,40000],Number(p.get('flow')??1),1);
 yr=city()?2025:choice([2024,2025],Number(p.get('year')),2025);
 sort=choice(Object.keys(lab),p.get('sort'),'gain');
 radius=choice(radii,Number(p.get('r')),800);ix=radii.indexOf(radius);
 one=p.has('one')?p.get('one')==='1':['all','west'].includes(area);
 txt='';$('find').value='';focus=choice(['a','b','both'],p.get('focus'),'a');
 $('area').replaceChildren(new Option(city()?'全臺中市':'全部縣市','all'),...(city()?[new Option('海線周邊 8 區','west')]:[]),...names().map(v=>new Option(v,v)));
 $('area').value=area;$('areaLabel').textContent=city()?'行政區':'縣市';
 $('flowLabel').hidden=!city();$('yrLabel').hidden=city();$('sort').value=sort;
 $('one').checked=one;$('oneLabel').textContent=city()?'每區取首位':'每縣市取首位';
 $('traffic').value=String(min);$('year').value=String(yr);
 press('city',city());press('national',!city());
 update(false,p);
}
function shortlist(){
 const terms=txt.trim().split(/\s+/).map(norm).filter(Boolean);
 const seen=new Set();
 ranking=all.filter(s=>{
  if(terms.length&& !terms.every(t=>norm(full(s)+' '+s.code+' '+(getStation(s)?.name||'')+(getStation(s)?.route||'')).includes(t)))return false;
  if(one&&seen.has(group(s)))return false;
  seen.add(group(s));return true;
 });
 pg=0;
}
function update(keep=false,p=null){
 const source=city()?roads:(yr===2025?points:prior);
 all=source.filter(s=>(!parkOnly||nearby(s).length>0)&&(area==='all'||(area==='west'?coastal.includes(s.town):group(s)===area))
   &&(!city()||min===0||flow(s)>=min)&&(sort!=='cars'||Number.isFinite(flow(s)))).sort(compare);
 shortlist();
 const valid=s=>s&&all.includes(s);
 const pick=id=>p&&all.find(s=>s.code===p.get(id));
 A=pick('a')||(keep&&valid(A)?A:null)||ranking[0]||all[0];
 B=pick('b')||(keep&&valid(B)?B:null);
 if(!B||B===A)B=ranking.find(s=>s!==A&&group(s)!==group(A))||ranking.find(s=>s!==A)||all.find(s=>s!==A);
 if(!B&&focus!=='a')focus='a';
 if(!keep&&!p)focus='a';
 document.querySelectorAll('[data-r]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.r)===radius)));
 const n=new Set(all.map(group)).size;
 $('coverage').textContent=city()?`${fmt(all.length)} 個候選路口 · ${n} 區 · 2025 年公路局${min?'測站周邊':'車流僅供參考'}${area==='west'?' · '+coastal.join('、'):''}`:`${fmt(all.length)} 個測站 · ${n} 縣市 · ${yr} 年雙向日均量`;
 $('localityExamples').hidden=!city();
 $('parkSource').textContent=city()?'臺中市交通局 · 2026 年 12 月 · 不含路邊停車格':'臺中採市府資料，其他縣市只列 OSM 明示可進入的場址。無標記的地區可能仍有停車場。';
 $('scene').hidden=!all.length;$('noData').hidden=!!all.length;$('refresh').disabled=!all.length;
 $('broaden').textContent=parkOnly?'取消停車篩選':city()?'改看所有路口':yr===2025&&prior.some(s=>s.county===area)?'查看 2024 年':'看全部測站';
 $('reason').textContent=parkOnly?'目前的地點、測站和停車條件沒有交集。可以取消停車篩選，再看其他候選點。':city()?'目前車流條件找不到候選點。沒有合適的測站資料，仍能比較周邊人口。':'這個縣市在所選年度沒有通過查核的測站。北區 2025 年調查日期待核。缺資料的地方無法判讀為低車流。';
 const notices=[];
 if(!city())notices.push('測站是路段參考中心，請在周邊可安全進出的街廓另找店面。'+(yr===2025?'北區表頭日期待核，可切換至 2024 年。':'2024 年車流搭配 2025 年人口及 2026 年院所，僅供歷史參照。'));
 if(city()&&min===0&&sort!=='cars')notices.push('已納入沒有鄰近測站的路口，車流缺值標示為無測值。');
 if(city()&&sort==='cars')notices.push('只列有測站的候選點。同站路口會有相同流量，請比對新增涵蓋人口。');
 if(city()&&area==='all'&&min===1)notices.push('部分行政區未設鄰近測站。選「不限測站」可看全市 29 區。');
 $('status').hidden=!notices.length||!all.length;$('status').textContent=notices.join(' ');
 if(!A){$('lots').replaceChildren();$('visitTimes').replaceChildren();$('checkSites').href='./';sync();return}
 render();
}
function sync(){
 const p=new URLSearchParams({scope:mode,area,r:radius,sort,one:+one,focus});
 p.set('network',westMode);p.set('park',range);if(parkOnly)p.set('near','1');
 if(city())p.set('flow',min);else p.set('year',yr);
 if(A)p.set('a',A.code);if(B)p.set('b',B.code);
 $('otherService').href='../../tcm/siting/?'+p;
 routeURL=base+'?'+p;
 if(location.protocol!=='file:')history.replaceState(null,'','?'+p);
}
function use(n,side){
 const s=all.find(s=>s.code===n);if(!s)return;
 if(side==='a'){if(s===B)B=A;A=s}
 else if(s!==A){B=s}else if(B){[A,B]=[B,A]}else return;
 focus=side;render();
}
const pill=(s,id)=>`<button class="name ${id}" data-go="${id}" aria-label="看${id.toUpperCase()}點 ${esc(full(s))}"><b>${id.toUpperCase()}</b><span>${esc(areaName(s))}<strong>${esc(roadName(s))}</strong></span></button>`;
function pair(){
 const ss=[A,B].filter(Boolean);
 $('names').innerHTML=ss.map((s,i)=>pill(s,i?'b':'a')).join('');
 $('focusB').disabled=$('both').disabled=!B;
 const info=(s)=>{
  const t=getStation(s);
  if(!t)return '300 m 內無可用站';
  return esc(t.route+' '+t.name)+(s.route?'':'<small>距 '+fmt(s.dist)+' m</small>');
 };
 let markup='<table aria-label="兩個候選地點的比較"><thead><tr><th>指標</th><th class="a">A 點</th>'+(B?'<th class="b">B 點</th>':'')+'</tr></thead><tbody>';
 function line(title,fn,key=''){markup+='<tr class="'+key+'"><th scope="row">'+title+'</th>'+ss.map(s=>'<td>'+fn(s)+'</td>').join('')+'</tr>'}
 const count=n=>s=>fmt(s.m[ix][n]);
 line('新增涵蓋居民 · 人',count(2),'major');line('其中 65 歲以上 · 人',count(3),'major');
 line('圈內 40 至 64 歲 · 人',s=>fmt(insideAge(s)),'ageLine');
 line('其中新增涵蓋 · 人',s=>fmt(extraAge(s)),'ageLine');
 line('村里年所得中位數',s=>`<a href="${taxUrl(s)}" target="_blank" rel="noopener noreferrer">${income(s)}</a><small>${esc(s.village||'村里待核')} · 每納稅單位</small>`,'taxLine');
 line(range+' m 內停車場',parkCell,'parkLine');
 line('最近收錄停車場',s=>distanceText(closest(s)),'parkLine');
 line('圈內人口 · 人',count(0));line('圈內 65 歲以上 · 人',count(1));
 line('圈內密度 · 人/km²',s=>fmt(density(s)));
 line('區域密度 · 人/km²',s=>fmt(zone(s).density,1));
 line('圈內西醫診所／醫院',s=>s.m[ix][4]+' ／ '+s.m[ix][5]);
 line('圈內方案衛生所',s=>fmt(s.centers[ix]));
 line('最近西醫院所 · m',s=>fmt(s.near));
 line('區域每萬人院所',s=>fmt(supply(s),2));
 line(yr+' 日均車流 · 輛',s=>getStation(s)?fmt(flow(s)):'無測值','road');
 line('參考測站',info);
 if(yr===2025)line('2024 同站 · 輛／日',s=>fmt(getStation(s)?.prev));
 line('小型車／機車 · 輛',s=>{const t=getStation(s);return t?fmt(t.auto)+' / '+fmt(t.moto):'無測值'});
 line('各方向尖峰 · 時',s=>{const t=getStation(s);return t?t.dirs.map(d=>esc(d.d)+' '+(d.start!==null?d.start+'–'+d.end:'未列')).join('<br>'):'無測值'});
 line('座標 · 緯度／經度',s=>s.y.toFixed(5)+'<br>'+s.x.toFixed(5));
 line('地點外部連結',s=>`<a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query=${s.y}%2C${s.x}">開啟地圖 ↗</a>`);
 $('visitTimes').innerHTML=ss.map((s,i)=>{
  const t=getStation(s),periods=t?[...new Set(t.dirs.filter(d=>d.start!==null).map(d=>d.start+'–'+d.end+' 時'))]:[];
  const hint=periods.length?'可在 '+periods.join('、')+' 觀察人車動線，另選離峰比對。':'缺可用尖峰資料，建議早、晚及離峰分別計數。';
  return '<div><b>'+(i?'B':'A')+'　'+esc(areaName(s)+' '+roadName(s))+'</b><br>'+hint+'</div>'
 }).join('');
 $('pair').innerHTML=markup+'</tbody></table>';
 renderContext(ss);
 const byAge=['age','servedAge'].includes(sort),sen=sort==='senior'?3:2;
 const trend=(s,i)=>byAge?measure(s,i):s.m[i][sen];
 const max=Math.max(1,...ss.flatMap(s=>s.m.map((_,i)=>trend(s,i))));
 $('senUnit').textContent=byAge?lab[sort]+' · 人':sen===3?'新增長者 · 人':'新增居民 · 人';
 $('change').innerHTML=radii.map((r,i)=>`<div class="sens ${ix===i?'chosen':''}"><b>${fmt(r)} m</b><div>${ss.map((s,j)=>`<div class="series ${j?'b':'a'}"><i style="width:${100*trend(s,i)/max}%"></i><span>${j?'B':'A'}　${fmt(trend(s,i))}</span></div>`).join('')}</div></div>`).join('');
 const flags=ss.map((s,i)=>s.m[ix][6]?(i?'B':'A')+' 點兩倍半徑內觸及仍有未定位院所的行政區，新增涵蓋可能偏高。':'').join('');
 $('uncertain').textContent=flags+'人口為格網估算，半徑改變時會同步調整現有院所的服務圈。行政區數值依所選縣市或臺中分區顯示。';
 const check=focus==='b'&&B?B:A;$('checkSites').href='./?'+new URLSearchParams({county:check.county,town:check.town,network:westMode});
}
function explain(){
 const focusName=s=>areaName(s)+' '+roadName(s);
 if(!B){$('decision').textContent=focusName(A);$('why').textContent='目前僅有一個符合條件的地點。'+lab[sort]+'約 '+label(A)+'。請核對周邊通行與空間條件。';return}
 const [x,y]=score(A)>=score(B)?[A,B]:[B,A],diff=score(x)-score(y);
 const same=diff<=score(x)*.05;
 const lead=x===A?'A':'B';
 const recommendation=score(x)===0?'兩地均無新增量，建議更換條件':same?'兩地接近，建議同列現勘':`以${lab[sort]}為先，可先看 ${lead} 點`;
 $('decision').textContent=recommendation;
 const text=['age','servedAge','gain','senior'].includes(sort)?`${fmt(radius)} 公尺內，${lab[sort]} A 約 ${label(A)}、B 約 ${label(B)}，相差 ${fmt(diff)} 人。`:`${lab[sort]} A 約 ${label(A)}、B 約 ${label(B)}。`;
 const older=A.m[ix][3]-B.m[ix][3],car=flow(A)-flow(B);
 const note=[];
 if(hasOfficial(A)&&hasOfficial(B)){
  const da=closest(A),db=closest(B);
  if(da!=null&&db!=null&&Math.abs(da-db)>=100)note.push((da<db?'A':'B')+' 點離收錄停車場較近');
 }
 if(older!==0&&sort!=='senior')note.push((older>0?'A':'B')+' 點可多涵蓋約 '+fmt(Math.abs(older))+' 位長者');
 if(Number.isFinite(car)&&car!==0&&sort!=='cars')note.push((car>0?'A':'B')+' 點附近測站的車流較大');
 if(getStation(A)&&getStation(A)===getStation(B))note.push('兩點參照同一測站，無法區分店面車流');
 if(!Number.isFinite(car))note.push('資料不足以比較兩地車流');
 $('why').textContent=text+(note.length?note.join('，')+'。':'')+(same&&score(x)>0?'依 5% 篩選門檻並列。':'');
}
function render(){
 sync();pair();explain();list();drawMap();
}
function list(){
 const start=pg*pageSize,rs=ranking.slice(start,start+pageSize);
 $('count').textContent=fmt(ranking.length)+' 個候選地點';$('pages').textContent=ranking.length?`${pg+1} / ${Math.ceil(ranking.length/pageSize)} 頁`:'0 筆';
 $('hint').textContent=`按「${lab[sort]}」由高至低排列。按 A 或 B 可換入比較，切換半徑會保留已選地點。`;
 $('prev').disabled=!pg;$('next').disabled=start+pageSize>=ranking.length;$('download').disabled=!ranking.length;$('refresh').disabled=!ranking.length;
 $('rank').innerHTML='<thead><tr><th>候選位置</th><th>新增居民</th><th>新增長者</th><th>圈內 40 至 64 歲</th><th>新增 40 至 64 歲</th><th>村里年所得中位數</th><th>'+range+' m 停車場</th><th>圈內人/km²</th><th>西醫院所</th><th>日均車流</th><th>設為</th></tr></thead><tbody>'+
 rs.map((s,i)=>`<tr><th><small>${start+i+1}　${esc(areaName(s))}</small>${esc(roadName(s))}</th><td>${fmt(s.m[ix][2])}</td><td>${fmt(s.m[ix][3])}</td><td>${fmt(insideAge(s))}</td><td>${fmt(extraAge(s))}</td><td>${income(s)}</td><td>${parkCell(s)}</td><td>${fmt(density(s))}</td><td>${s.m[ix][4]+s.m[ix][5]+s.centers[ix]}</td><td>${flow(s)?fmt(flow(s)):'無測值'}<small>${getStation(s)?esc(getStation(s).name):''}</small></td><td>${buttons(s)}</td></tr>`).join('')+(rs.length?'':'<tr><td colspan="11">無符合結果，請調整搜尋字詞。</td></tr>')+'</tbody>';
}
function buttons(s){
 return ['a','b'].map(k=>`<button class="${k}" data-code="${s.code}" data-side="${k}" aria-label="${esc(full(s))} 設為 ${k.toUpperCase()}" aria-pressed="${(k==='a'?A:B)===s}">${k.toUpperCase()}</button>`).join('');
}

const map=L.map('map',{preferCanvas:true,zoomControl:true,zoomSnap:.25,minZoom:6,maxZoom:18,scrollWheelZoom:false,attributionControl:true});
map.setView([24.23,120.58],13,{animate:false});
map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
map.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · JRC · 內政部');
L.control.scale({imperial:false}).addTo(map);
const fixed=L.layerGroup().addTo(map),surface=L.layerGroup().addTo(map),dots=L.layerGroup().addTo(map);
const street=L.tileLayer('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',{maxZoom:18,noWrap:true,attribution:'國土測繪中心',referrerPolicy:'no-referrer'});
street.on('tileerror',()=>{$('layers').textContent='部分街道圖磚暫無回應。可取消街道底圖，繼續檢視院所與人口。'});
const ramp=['#dcecdf','#b4dccb','#79c6a6','#3d9c84','#12755e'];
const grids=F.cells;
const lines=F.lines.map(([n,t,coords])=>{const pts=coords.map(([x,y])=>[y,x]);return {n,t,pts,b:L.latLngBounds(pts)}});
const point=s=>[s.y,s.x];
const marker=(p,col,rad,info,hint)=>L.circleMarker(p,{radius:rad,weight:1.5,color:'#fff',fillColor:col,fillOpacity:.97}).addTo(dots).bindTooltip(hint).bindPopup(info,{maxWidth:242,autoPan:false});
let rendering=false;
function neighbors(){
 if(!A||rendering||!map.getZoom())return;
 const z=map.getZoom(),b=map.getBounds().pad(.03);
 const north=b.getNorth(),west=b.getWest(),east=b.getEast(),south=b.getSouth();
 const within=(y,x)=>x>=west&&x<=east&&y>=south&&y<=north;
 dots.clearLayers();surface.clearLayers();
 if(z>=12&&$('showDensity').checked){
  for(const c of grids){
   const x=c[0]/100000,y=c[1]/100000;if(!within(y,x))continue;
   const dy=.001128, dx=dy/Math.cos(y*Math.PI/180);
   L.rectangle([[y-dy,x-dx],[y+dy,x+dx]],{color:'#fff',weight:.4,opacity:.7,fillColor:ramp[c[2]],fillOpacity:$('base').checked?.36:.75,interactive:false}).addTo(surface)
  }
 }
 if(!$('base').checked&&z>=10)for(const l of lines){
  if(!l.b.intersects(b))continue;
  const water=l.t==='water';
  const wide=['primary','motorway','trunk'].includes(l.t);
  const path=L.polyline(l.pts,{color:water?'#89c0d7':wide?'#d8b57d':'#fcfefb',opacity:water?.84:.9,weight:water?2:wide?3:1.8,interactive:false}).addTo(surface);
  if(l.n&&z>=14&&wide&&within(...l.pts[Math.floor(l.pts.length/2)]))path.bindTooltip(esc(l.n),{permanent:true,direction:'center',className:'streetName'}).openTooltip();
 }
 const shown=new Set();
 for(const s of ranking){
  if(s===A||s===B||!within(s.y,s.x))continue;
  const px=map.latLngToContainerPoint(point(s)),q=Math.floor(px.x/17)+','+Math.floor(px.y/17);
  if(shown.has(q))continue;shown.add(q);
  marker(point(s),'#738292',4.5,`<strong>${esc(full(s))}</strong><p>${lab[sort]}　${label(s)}</p>${buttons(s)}`,esc(roadName(s)));
  if(shown.size>=190)break
 }
 if($('showNhi').checked&&z>=11)for(const f of catalog){
  if(!within(f.lat,f.lon))continue;
  const h=f.type==='hospital';
  marker([f.lat,f.lon],h?'#67428a':f.type==='health_center'?'#a84410':'#075b51',h?7:5,`<b>${esc(f.name)}</b><p>${esc(f.address)}<br>${f.dm?"健保糖尿病方案":"名單未配對"}${f.local?" · 地方共照網":""}<br><a href="./?report=${f.code}">查財報及周邊資料 ↗</a></p>`,esc(f.name));
 }
 if($('showFlow').checked){
  for(const t of yr===2025?points:prior){
   if(!within(t.y,t.x))continue;
   const title=`${esc(roadName(t))} · ${fmt(t.flow)} 輛／日`;
   marker(point(t),'#cc6414',6.5,`<b>${title}</b><p>${t.yr} 年 · ${esc(t.code)}<br>${t.dirs.map(d=>d.d+'向 '+fmt(d.v)+' 輛').join('<br>')}</p>${!city()&&all.includes(t)?buttons(t):''}`,title);
  }
 }
 drawLots(z,within);
 fixed.eachLayer(l=>{if(l.bringToFront)l.bringToFront()});
 const target=focus==='b'&&B?B:A;
 const t=getStation(target);
 const s=(z<12?'放大地圖可查看人口格網與西醫院所。':$('showDensity').checked?'深綠色代表人口較密集。無色處可能在資料範圍外。':'')+(t&&city()&&$('showFlow').checked?'橘色虛線連至附近測站，路口與測站可能位在不同道路。':'');
 $('mapNote').textContent=s+' 開啟街道才會讀取國土測繪中心圖磚。';
}
map.on('moveend',neighbors);
function drawMap(){
 rendering=true;
 map.closePopup();map.invalidateSize({pan:false});fixed.clearLayers();
 press('focusA',focus==='a');press('focusB',focus==='b');press('both',focus==='both');
 const targets=focus==='both'&&B?[A,B]:[focus==='b'&&B?B:A],limit=L.latLngBounds([]);
 const tgt=targets[0];
 for(const q of [A,B].filter(Boolean)){
  const id=q===A?'A':'B',clr=q===A?'#a73d11':'#075e93',p=point(q);
  const circle=L.circle(p,{radius,color:clr,weight:2.6,opacity:1,dashArray:q===B?'8 4':'',fillColor:clr,fillOpacity:.035,interactive:false}).addTo(fixed);
  if(targets.includes(q))limit.extend(circle.getBounds());
  if($('showPark').checked){
   const ring=L.circle(p,{radius:range,color:'#3157a1',fill:false,weight:1.7,dashArray:'3 5',interactive:false}).addTo(fixed);
   if(targets.includes(q))limit.extend(ring.getBounds());
  }
  const t=getStation(q);
  if(city()&&t&&$('showFlow').checked)L.polyline([p,point(t)],{color:'#994704',weight:2.2,dashArray:'4 5',interactive:false}).addTo(fixed);
  const icon=L.divIcon({className:'locator '+id,html:'<b><span>'+id+'</span></b>',iconSize:[31,31],iconAnchor:[15,31]});
  L.marker(p,{icon,title:id+' '+full(q),alt:id+' '+full(q)}).addTo(fixed).bindPopup(`<b>${esc(full(q))}</b><p>${lab[sort]}　${label(q)}<br>${q.y.toFixed(5)}, ${q.x.toFixed(5)}</p>`,{autoPan:false});
 }
 map.fitBounds(limit,{padding:[25,26],maxZoom:16,animate:false});
 $('mapCaption').textContent=focus==='both'?'A、B 直線距離約 '+fmt(map.distance(point(A),point(B))/1000,2)+' km':(tgt===A?'A　':'B　')+areaName(tgt)+' · '+roadName(tgt);
 rendering=false;neighbors()
}
function focusOn(k){
 if(!A||(!B&&k!=='a'))return;
 focus=k;sync();drawMap();pair()
}
$('focusA').onclick=()=>focusOn('a');$('focusB').onclick=()=>focusOn('b');$('both').onclick=()=>focusOn('both');
$('base').onchange=()=>{$('layers').textContent='';if($('base').checked)street.addTo(map);else street.remove();neighbors()};
$('showDensity').onchange=$('showNhi').onchange=neighbors;
$('showFlow').onchange=$('showPark').onchange=drawMap;
$('parkRange').onchange=()=>{range=Number($('parkRange').value);update(true)};
$('parkOnly').onchange=()=>{parkOnly=$('parkOnly').checked;update(true)};
$('qsPair').onclick=()=>init(new URLSearchParams({area:'all',flow:0,focus:'both',a:'C3658',b:'C3599',park:range,r:radius,one:0}));
$('coastPair').onclick=()=>init(new URLSearchParams({area:'west',flow:1,focus:'both',a:'C16685',b:'C3658',park:range,r:radius}));
$('area').onchange=()=>{area=$('area').value;one=area==='all'||area==='west';$('one').checked=one;txt=$('find').value='';update()};
$('traffic').onchange=()=>{min=Number($('traffic').value);update()};
$('sort').onchange=()=>{sort=$('sort').value;update()};
$('year').onchange=()=>{yr=Number($('year').value);update()};
$('one').onchange=()=>{one=$('one').checked;shortlist();list();neighbors();sync()};
$('find').oninput=()=>{txt=$('find').value;shortlist();list();neighbors()};
$('prev').onclick=()=>{pg--;list()};$('next').onclick=()=>{pg++;list()};
$('city').onclick=()=>init(new URLSearchParams('scope=taichung'));
$('national').onclick=()=>init(new URLSearchParams('scope=taiwan'));
$('reset').onclick=()=>init(new URLSearchParams({scope:mode}));
$('broaden').onclick=()=>{if(parkOnly){parkOnly=$('parkOnly').checked=false}else if(city()){min=0;$('traffic').value='0';sort='gain';$('sort').value=sort}
 else if(yr===2025&&prior.some(s=>s.county===area)){yr=2024;$('year').value='2024'}
 else{area='all';$('area').value='all';one=$('one').checked=true}update()};
$('refresh').onclick=()=>{if(!ranking.length)return;A=ranking[0];B=ranking[1];focus='a';render()};
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.r){radius=Number(btn.dataset.r);ix=radii.indexOf(radius);update(true)}
 else if(btn.dataset.go){focusOn(btn.dataset.go);$('workspace').scrollIntoView({block:'nearest'})}
 else if(btn.dataset.code){use(btn.dataset.code,btn.dataset.side);$('workspace').scrollIntoView({block:'start'})}
});
$('download').onclick=()=>{
 const rows=[['地點代碼','縣市','行政區','里','路口或測站','經度','緯度','直線半徑_m','估計居民','估計長者','新增居民','新增長者','圈內診所','圈內醫院','鄰近行政區僅地址筆數','圈內人每平方公里','區域人每平方公里','區域機構每萬人','最近西醫院所_m','參考站號','路線','測站','距站_m','調查年','雙向輛每日','同站2024輛每日','尖峰時段_時','小型車每日','機車每日','比較點','說明','來源','2025圈內40至64歲估計人數','2025新增40至64歲估計人數','2024村里綜合所得中位數_千元每納稅單位','所在地村里納稅單位數','停車查詢半徑_m','停車資料來源','範圍內收錄停車場','臺中收錄汽車格總數','2km內最近收錄停車場','最近停車直線距離_m','最近場登記汽車格','所得來源','停車來源','解讀限制','現有據點類別','圈內方案衛生所']];
 for(const s of ranking){
  const t=getStation(s),r=zone(s);
  rows.push([s.code,s.county,s.town,s.village||'',roadName(s),s.x,s.y,radius,...s.m[ix],density(s).toFixed(2),r.density.toFixed(2),supply(s).toFixed(2),s.near,t?.code,t?.route,t?.name,city()?s.dist:0,t?.yr,t?.flow,t?.prev,t?.dirs.filter(d=>d.start!==null).map(d=>d.d+' '+d.start+'–'+d.end).join(' / '),t?.auto,t?.moto,s===A?'A':s===B?'B':'','人口2025年底，特約名冊2026-12-29。車流缺值留空，地點為替代方案，人口不可相加，非來診或營收預測。',base+'#methods',...extraCSV(s),networkTitle,s.centers[ix]])
 }
 const cell=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const file=new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const link=document.createElement('a');link.href=URL.createObjectURL(file);
 link.download='西醫選址-'+(city()?'臺中路口':'公路測站')+'-'+yr+'-'+radius+'m.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)
};
let timer;
$('share').onclick=async()=>{
 try{await navigator.clipboard.writeText(routeURL);$('toast').textContent='已複製條件與選取地點，未包含搜尋文字';$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2700)}
 catch{$('backup').value=routeURL;$('fallback').showModal();$('backup').select()}
};
const hash=location.hash;
init(new URLSearchParams(location.search));
if(hash==='#methods'){$('methods').open=true;$('methods').scrollIntoView()}
})();
