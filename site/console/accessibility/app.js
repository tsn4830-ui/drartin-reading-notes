'use strict';
(() => {
const $=id=>document.getElementById(id), fmt=(x,d=0)=>x==null?'未公布／隱匿':Number(x).toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d});
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const types={hospital:'醫院／院區',clinic:'診所／基層門診',health_center:'方案衛生所'}, colors={hospital:'#ad5630',clinic:'#24738b',health_center:'#a17b2a'};
const factors={
 olderPct:{title:'2025 年底 65 歲以上人口比例',unit:'%',digits:1,breaks:[12,16,20,24],colors:['#eef2e6','#d0dfc2','#a5c397','#6d9d7c','#376b56']},
 carePer10k:{title:'照護院所／每萬人口（2026 名單、2025 人口）',unit:'家／萬人',digits:2,breaks:[0.5,0.8,1.2,2],colors:['#f5eada','#ebc99e','#d9a169','#bd7841','#895130']},
 visitPatients:{title:'2024 糖尿病就醫人數（戶籍區）',unit:'人',digits:0,breaks:[5000,10000,20000,30000],colors:['#eef3f5','#d0e0e8','#9fc4d3','#659eb7','#326b89']},
 deathAsmr:{title:'2025 糖尿病標準化死亡率（WHO 2000）',unit:'／十萬人口',digits:1,breaks:[20,30,40,50],colors:['#f0eaf2','#d9c6df','#bc9fc5','#9775a2','#6e507d']}
};
const rad=x=>x*Math.PI/180;
function distance(a,b){const s=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 6371008.8*2*Math.atan2(Math.sqrt(Math.min(1,s)),Math.sqrt(Math.max(0,1-s)));}
function inRing(p,ring){let v=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(((a[1]>p.lat)!=(b[1]>p.lat))&&(p.lon<(b[0]-a[0])*(p.lat-a[1])/(b[1]-a[1])+a[0]))v=!v;}return v;}
function inGeometry(p,g){const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;return polygons.some(r=>inRing(p,r[0])&&!r.slice(1).some(h=>inRing(p,h)));}
const km=m=>m<100?'不到 0.1 公里':`約 ${(m/1000).toFixed(1)} 公里`;
const reasonLabels={point_district_differs_from_current_nhi_address:'來源點位行政區不符',coordinate_reused_by_multiple_source_rows:'不同院址共用來源座標',full_address_differs_from_current_nhi_address:'來源地址與現行名單不同',full_name_differs_from_current_nhi_name:'來源名稱不同',no_unique_full_identity_match_in_downloaded_nlsc_records:'無唯一身分對應',no_matching_official_coordinate_in_bounded_downloads:'本次未取得可核對官方座標'};
let data,geo,map,districtLayer,points=L.layerGroup(),markerByCode=new Map(),tileLayer,originMarker,ring,origin=null,rows=[],limit=30;
let state={district:'all',type:'all',factor:'olderPct',search:'',radius:3};
let addressRequest=0,addressCandidates=[];const addressCache=new Map();
const eligible=()=>data.facilities.filter(f=>f.located&&(state.type==='all'||f.type===state.type));
const selected=()=>data.facilities.filter(f=>(state.district==='all'||f.district===state.district)&&(state.type==='all'||f.type===state.type)&&(!state.search||[f.name,f.address,f.code].join(' ').toLocaleLowerCase().includes(state.search.toLocaleLowerCase())));
const coordLabel=f=>f.located?(f.sourceId==='nhi_public_map'?'健保署公開院所地圖':'臺中市官方門牌（2026 年 10 月）'):[...new Set(f.pendingReasons.map(r=>reasonLabels[r]||'來源尚待核對'))].join('；');
const directory=f=>`../endocrinology/?scope=taichung&care=nhi&place=all&q=${encodeURIComponent(f.code)}`;
function popup(f,peers=[]){return `<h3>${esc(f.name)}</h3><span class="tag">${types[f.type]}</span><p>${esc(f.address)}<br>${esc(f.phone)}</p><p>健保糖尿病方案：${esc(f.nhiDate)} 名單${f.localNetworks.length?'<br>另有地方共照網來源':''}</p><p class="fine">座標：${esc(coordLabel(f))}${f.referenceKind==='official_registered_doorplate'?`<br>採用門牌：${esc(f.referenceAddress)}`:''}${f.registeredSiteCount>1?`<br>登記含 ${f.registeredSiteCount} 個門牌；本圖每機構只取一個參考點。`:''}<br>測量日期未列；未驗證門診入口。</p>${peers.length?`<div class="coincident"><strong>同位置另有 ${peers.length} 家合格院所</strong>${peers.map(p=>`<a href="#map" data-focus="${p.code}">${esc(p.name)}</a>`).join('')}</div>`:''}<a href="${esc(f.coordinateSource)}" target="_blank" rel="noopener">座標資料來源</a> · <a href="${directory(f)}">照護資格與院所資料</a>`;}
function colorFor(v,key){const f=factors[key];if(v==null)return '#d5d9d7';let i=0;while(i<f.breaks.length&&v>=f.breaks[i])i++;return f.colors[i];}
function styleFeature(f){return {color:state.district===f.properties.district?'#7b467b':'#60796c',weight:state.district===f.properties.district?2.5:1,fillColor:state.factor==='none'?'#f5f8f5':colorFor(f.properties[state.factor],state.factor),fillOpacity:state.factor==='none'?0.05:0.42};}
function drawLegend(){if(state.factor==='none'){$('factorLegend').textContent='院所顏色代表類型；同位置的不同機構仍分別計數，可點選查看。';return;}const f=factors[state.factor];$('factorLegend').innerHTML=`${f.title} · ${f.unit}<div class="legend-swatches">${f.colors.map((c,i)=>`<span><i style="background:${c}"></i>${i===0?'小於 '+fmt(f.breaks[0]):i===4?fmt(f.breaks[3])+' 以上':fmt(f.breaks[i-1])+'–未滿 '+fmt(f.breaks[i])}</span>`).join('')}<span><i style="background:#d5d9d7"></i>未公布／隱匿</span></div>`;}
function renderMap(){districtLayer.setStyle(styleFeature);districtLayer.eachLayer(l=>{const p=l.feature.properties,f=factors[state.factor];l.unbindTooltip();l.bindTooltip(`<b>${esc(p.district)}</b>${f?`<br>${esc(f.title)}：${fmt(p[state.factor],f.digits)}${p[state.factor]==null?'':' '+f.unit}`:''}<br>已定位 ${p.locatedCount}／${p.careInstitutions} 家`,{className:'district-tip',sticky:true});});points.clearLayers();markerByCode.clear();const groups=new Map();for(const f of rows.filter(x=>x.located)){const key=`${f.lat},${f.lon}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);}for(const f of rows.filter(x=>x.located)){const peers=groups.get(`${f.lat},${f.lon}`).filter(p=>p.code!==f.code);const marker=L.circleMarker([f.lat,f.lon],{radius:f.type==='hospital'?7:5.5,color:'#fff',weight:1.5,fillColor:colors[f.type],fillOpacity:.95,className:'facility-point',bubblingMouseEvents:false}).bindPopup(popup(f,peers));marker.addTo(points);markerByCode.set(f.code,marker);const el=marker.getElement();if(el){el.setAttribute('tabindex','0');el.setAttribute('role','button');el.setAttribute('aria-label',`${f.name}，${types[f.type]}${peers.length?`，同位置共 ${peers.length+1} 家`:""}，查看點位`);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();marker.openPopup();}});}}
 const located=rows.filter(f=>f.located).length;$('mapTitle').textContent=`${state.district==='all'?'台中':state.district}照護院所`;$('mapCount').textContent=`此篩選共 ${rows.length} 家 · 地圖 ${located} 家 · 待核 ${rows.length-located} 家`;drawLegend();}
function focusFacility(code){const f=data.facilities.find(x=>x.code===code);if(!f||!f.located)return;if(!markerByCode.has(code)){state.district=f.district;state.search='';$('district').value=state.district;$('search').value='';limit=30;render();syncUrl();}const m=markerByCode.get(code);map.stop();map.setView([f.lat,f.lon],15,{animate:false});m.openPopup();$('map').scrollIntoView({behavior:'smooth',block:'center'});}
function renderList(){const shown=rows.slice(0,limit);$('listSummary').textContent=`符合條件 ${rows.length} 家，已定位 ${rows.filter(f=>f.located).length} 家。CSV 包含全部符合條件的院所、參考地址與來源。`;$('facilityRows').innerHTML=shown.map(f=>`<tr><td><strong>${esc(f.name)}</strong><small>${types[f.type]} · ${f.code}</small><a class="tag nhi" href="${f.nhiSource}" target="_blank" rel="noopener">健保糖尿病方案</a>${f.localNetworks.length?'<span class="tag">另有地方共照網來源</span>':''}</td><td>${esc(f.district)} · ${esc(f.address)}<small>${esc(f.phone)}</small></td><td><span class="tag${f.located?'':' pending'}">${f.located?'官方點位已對上':'座標待核'}</span><small>${esc(coordLabel(f))}</small>${f.located?`<small>${f.referenceKind==='official_registered_doorplate'?'參考門牌：'+esc(f.referenceAddress):'官方機構參考點'}${f.registeredSiteCount>1?' · 多門牌，採單一點':''}</small>`:''}</td><td>${f.located?`<button data-focus="${f.code}">查看點位</button>`:''}<small><a href="${directory(f)}">完整院所資料</a></small></td></tr>`).join('')||'<tr><td colspan="4">沒有符合條件的院所。可清除搜尋或切換行政區。</td></tr>';$('pagination').textContent=`顯示 ${shown.length}／${rows.length} 家`;$('more').hidden=limit>=rows.length;}
function renderContext(){const name=state.district==='all'?'臺中市':state.district,r=data.districts[name];$('contextTitle').textContent=`${name}的人口與健康背景`;$('compareLink').href=`../taichung/?a=${encodeURIComponent(name==='臺中市'?'西屯區':name)}&b=${encodeURIComponent(name==='北屯區'?'西屯區':'北屯區')}#diabetesCare`;const cards=[['2025 高齡人口比例',fmt(r.olderPct,2)+' %',`65 歲以上 ${fmt(r.older)} 人；人口 ${fmt(r.population)} 人`],['糖尿病照護院所密度',fmt(r.carePer10k,2)+' 家／萬人',`全部符合資格 ${r.careInstitutions} 家，其中 ${r.locatedCount} 家已定位；跨年度參考`],['2024 糖尿病就醫',fmt(r.visitPatients)+' 人','本國籍戶籍區年度歸戶，包含門、住、急診；不是方案收案數'],['2025 糖尿病死亡率',r.deathAsmr==null?'未公布／隱匿':fmt(r.deathAsmr,1)+'／十萬人','WHO 2000 年齡標準化；全體人口分母']];$('contextCards').innerHTML=cards.map(([a,b,c])=>`<div class="context-card"><span>${a}</span><strong>${b}</strong><small>${c}</small></div>`).join('');}
function renderDistance(){$('distanceTitle').textContent=origin?'附近已定位院所':'從一個地點開始';if(originMarker)map.removeLayer(originMarker);if(ring)map.removeLayer(ring);originMarker=ring=null;$('clearOrigin').hidden=!origin;if(!origin){$('originStatus').textContent='尚未選定查詢點。';$('distanceSummary').textContent='選定查詢點後，顯示參考圈內已定位院所及最近 5 家。';$('nearest').innerHTML='';return;}
 originMarker=L.marker([origin.lat,origin.lon],{icon:L.divIcon({className:'origin-shell',html:'<span class="origin-marker"></span>',iconSize:[18,18],iconAnchor:[9,9]}),title:'查詢地點',keyboard:true}).addTo(map);ring=L.circle([origin.lat,origin.lon],{radius:state.radius*1000,color:'#7b467b',weight:1.5,dashArray:'5 5',fillColor:'#7b467b',fillOpacity:.045,interactive:false}).addTo(map);$('originStatus').textContent=`${origin.address?'地址參考點：'+origin.address:'查詢點：'+origin.district} · 緯度 ${origin.lat.toFixed(5)}、經度 ${origin.lon.toFixed(5)}`;
 const nearest=eligible().map(f=>({...f,meters:distance(origin,f)})).sort((a,b)=>a.meters-b.meters||a.code.localeCompare(b.code));const count=nearest.filter(f=>f.meters<=state.radius*1000).length;$('distanceSummary').innerHTML=`${state.radius} 公里參考圈內有 <strong>${count}</strong> 家已定位院所。<p class="fine">本次可排序 ${nearest.length} 家。下列為其中最近 5 家；每機構採一個參考位置，未涵蓋其他院區入口及外縣市院所。</p>`;$('nearest').innerHTML=nearest.slice(0,5).map(f=>`<li><a href="#map" data-focus="${f.code}">${esc(f.name)}</a><div class="nearest-row"><span class="fine">${esc(f.district)} · ${types[f.type]}</span><span class="distance">${km(f.meters)}</span></div></li>`).join('');}
function resetAddressSearch(clearInput=true){
 addressRequest++;addressCandidates=[];$('addressResults').replaceChildren();$('addressResults').hidden=true;
 if(clearInput)$('originAddress').value='';$('originAddress').removeAttribute('aria-invalid');
 $('addressStatus').textContent='';$('viewAddressOnMap').hidden=true;$('findAddress').disabled=false;$('findAddress').textContent='用這個地址定位';$('addressForm').removeAttribute('aria-busy');
}
function chooseOrigin(lat,lon,detail={}){
 const p={lat,lon};const f=geo.features.find(f=>inGeometry(p,f.geometry));
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||!f){$('originStatus').textContent='請在台中市行政區範圍內選點。原查詢點未變更。';return false;}
 if(!detail.address)resetAddressSearch();
 origin={...p,district:f.properties.district,address:detail.address||null};renderDistance();return true;
}
async function loadAddressDistrict(code){
 if(addressCache.has(code))return addressCache.get(code);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch(`addresses-202610/${code}.json`,{signal:controller.signal,cache:'force-cache',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('Address index unavailable');
  const index=await response.json();
  if(index.schemaVersion!==1||index.code!==code||index.version!=='2026-10')throw new Error('Address index mismatch');
  addressCache.set(code,index);if(addressCache.size>3)addressCache.delete(addressCache.keys().next().value);
  return index;
 }finally{clearTimeout(timer);}
}
function applyAddress(point,floorRemoved){
 if(!chooseOrigin(point.lat,point.lon,{address:point.label})){
  $('addressStatus').textContent='官方門牌點位落在目前的台中區界外，請改用地圖選點確認。原查詢點未變更。';return;
 }
 $('addressResults').hidden=true;$('addressResults').replaceChildren();addressCandidates=[];$('viewAddressOnMap').hidden=false;
 const boundary=origin.district!==point.district?`官方門牌列為${point.district}，地圖區界判定為${origin.district}，請確認圖上位置。`:'';
 $('addressStatus').textContent=`已定位：${point.label}。${floorRemoved?'已省略樓層，採門牌參考位置。':''}${point.floorReference?'原表僅列帶樓層資料，本次採其建物參考點。':''}${boundary}`;
 map.stop();map.setView([point.lat,point.lon],15,{animate:false});syncUrl();
}
async function findAddress(event){
 event.preventDefault();resetAddressSearch(false);
 const query=TaichungAddressLookup.parse($('originAddress').value),request=addressRequest;
 if(!query.ok){$('originAddress').setAttribute('aria-invalid','true');$('addressStatus').textContent=query.message;return;}
 $('findAddress').disabled=true;$('findAddress').textContent='正在查詢…';$('addressForm').setAttribute('aria-busy','true');$('addressStatus').textContent=`正在載入${query.district}官方門牌資料…`;
 try{
  const index=await loadAddressDistrict(query.code);if(request!==addressRequest)return;
  addressCandidates=TaichungAddressLookup.lookup(index,query);
  if(!addressCandidates.length){$('addressStatus').textContent='官方2026年10月門牌中沒有精確相符的地址。請確認行政區、巷弄與門牌，或改用地圖選點；原查詢點未變更。';return;}
  if(addressCandidates.length===1){applyAddress(addressCandidates[0],query.floorRemoved);return;}
  $('addressStatus').textContent=`找到 ${addressCandidates.length} 個官方參考位置，請選擇符合的門牌；尚未變更查詢點。`;
  $('addressResults').replaceChildren(...addressCandidates.map(point=>{
   const li=document.createElement('li'),button=document.createElement('button'),small=document.createElement('small');
   button.type='button';button.textContent=point.label;small.textContent=`緯度 ${point.lat.toFixed(5)}、經度 ${point.lon.toFixed(5)}`;
   button.append(small);button.onclick=()=>applyAddress(point,query.floorRemoved);li.append(button);return li;
  }));$('addressResults').hidden=false;
 }catch{
  if(request===addressRequest)$('addressStatus').textContent='地址資料暫時無法載入，請重試，或使用地圖選點。原查詢點未變更。';
 }finally{
  if(request===addressRequest){$('findAddress').disabled=false;$('findAddress').textContent='用這個地址定位';$('addressForm').removeAttribute('aria-busy');}
 }
}
function syncUrl(){const url=new URL(location.href);url.search='';if(state.district!=='all')url.searchParams.set('district',state.district);if(state.type!=='all')url.searchParams.set('type',state.type);if(state.factor!=='olderPct')url.searchParams.set('factor',state.factor);if(state.search)url.searchParams.set('q',state.search);if(state.radius!==3)url.searchParams.set('radius',state.radius);history.replaceState(null,'',url);}
function render(){rows=selected();renderMap();renderList();renderContext();renderDistance();}
function csv(){const cols=['院所代碼','院所名稱','類型','行政區','地址','電話','健保方案名單日期','健保方案來源','地方共照來源','點位狀態','座標待核原因','緯度','經度','座標來源','座標來源版本','資料版本月份非測量日','座標測量日期','座標查核日','來源測地基準','點位顯示基準','採用參考地址','登記門牌數','參考點類型','核對註記'];const values=rows.map(f=>[f.code,f.name,types[f.type],f.district,f.address,f.phone,f.nhiDate,f.nhiSource,f.localNetworks.map(x=>x.url).join(' | '),f.located?'官方點位已對上':'待核',f.located?'':coordLabel(f),f.lat,f.lon,f.coordinateSource,f.coordinateVersion,f.coordinateFileDate,f.coordinateSourceDate,f.coordinateChecked,f.sourceCrs,'EPSG:4326',f.referenceAddress,f.registeredSiteCount,f.referenceKind,f.reviewNotes.join('；')]);const escape=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const blob=new Blob(['\uFEFF'+[cols,...values].map(r=>r.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`台中糖尿病照護點位_${state.district}_名單20261129_座標核對20261206.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
async function init(){[data,geo]=await Promise.all(['data.json','districts.geojson'].map(async u=>{const r=await fetch(u);if(!r.ok)throw new Error('資料下載失敗');return r.json();}));if(data.facilities.length!==237||geo.features.length!==29)throw new Error('資料版本不完整');const params=new URLSearchParams(location.search);const names=Object.keys(data.districts).filter(n=>n!=='臺中市');for(const n of names)$('district').add(new Option(n,n));if(names.includes(params.get('district')))state.district=params.get('district');if(Object.hasOwn(types,params.get('type')))state.type=params.get('type');if(Object.hasOwn(factors,params.get('factor'))||params.get('factor')==='none')state.factor=params.get('factor');state.search=(params.get('q')||'').slice(0,120);if([1,3,5,10].includes(Number(params.get('radius'))))state.radius=Number(params.get('radius'));for(const k of ['district','type','factor','radius'])$(k).value=state[k];$('search').value=state.search;
 const m=data.metadata;$('overview').innerHTML=`<div><strong>${m.cohortCount}<small>家 · 全數定位</small></strong><span>已核對資格與官方參考點</span></div><div><strong>${m.byType.hospital}<small>家醫院</small></strong><span>醫院與院區</span></div><div><strong>${m.byType.clinic}<small>家診所</small></strong><span>診所與基層門診</span></div><div><strong>${m.byType.health_center}<small>家衛生所</small></strong><span>僅納入有糖尿病方案紀錄者</span></div>`;
 $('coordinateMethod').textContent=data.metadata.coordinateLimit+' '+data.metadata.crsLimit;$('qgisDownloads').innerHTML='<a class="button" href="taichung-care-qgis.zip" download>下載 QGIS 專案與公開資料 ZIP</a><a href="qgis-readme.txt">專案使用說明</a>';
 map=L.map('map',{scrollWheelZoom:false,minZoom:8,maxZoom:19,zoomControl:true,zoomAnimation:false,fadeAnimation:false}).setView([24.18,120.685],11);tileLayer=L.tileLayer('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',{maxZoom:19,attribution:'<a href="https://maps.nlsc.gov.tw/S09SOA/homePage.action" target="_blank" rel="noopener">內政部國土測繪中心</a>'}).addTo(map);districtLayer=L.geoJSON(geo,{style:styleFeature,onEachFeature:(f,l)=>l.on('click',e=>chooseOrigin(e.latlng.lat,e.latlng.lng))}).addTo(map);points.addTo(map);map.on('click',e=>chooseOrigin(e.latlng.lat,e.latlng.lng));
 for(const key of ['district','type','factor','radius'])$(key).addEventListener('change',()=>{state[key]=key==='radius'?Number($(key).value):$(key).value;limit=30;render();if(key==='district'&&state.district!=='all'){const f=geo.features.find(x=>x.properties.district===state.district);map.fitBounds(L.geoJSON(f).getBounds(),{padding:[20,20],maxZoom:14});}syncUrl();});$('search').addEventListener('input',()=>{state.search=$('search').value.slice(0,120).trim();limit=30;rows=selected();renderMap();renderList();syncUrl();});$('more').onclick=()=>{limit+=30;renderList();};document.addEventListener('click',e=>{const el=e.target.closest('[data-focus]');if(el){e.preventDefault();focusFacility(el.dataset.focus);}});$('downloadCsv').onclick=csv;
 $('cityView').onclick=()=>map.setView([24.18,120.685],11);$('allView').onclick=()=>map.fitBounds(districtLayer.getBounds(),{padding:[20,20]});$('streets').onchange=()=>{$('streets').checked?tileLayer.addTo(map):map.removeLayer(tileLayer);};$('useCenter').onclick=()=>{const p=map.getCenter();chooseOrigin(p.lat,p.lng);};$('clearOrigin').onclick=()=>{origin=null;resetAddressSearch();renderDistance();syncUrl();};$('share').onclick=async()=>{const url=new URL(location.href);url.hash='explore';if(origin){url.searchParams.set('lat',origin.lat.toFixed(6));url.searchParams.set('lon',origin.lon.toFixed(6));}try{await navigator.clipboard.writeText(url.href);$('shareStatus').textContent=origin?'已複製，連結包含所選座標。':'已複製目前篩選連結。';}catch{const a=document.createElement('a');a.href=url.href;a.textContent='開啟目前分享連結，再複製網址';$('shareStatus').replaceChildren(a);}};
 $('addressForm').addEventListener('submit',findAddress);$('viewAddressOnMap').onclick=()=>{if(origin){map.stop();map.setView([origin.lat,origin.lon],15,{animate:false});$('map').scrollIntoView({behavior:'smooth',block:'center'});}};$('originAddress').addEventListener('input',()=>resetAddressSearch(false));$('findAddress').disabled=false;
 render();if(state.district!=='all')map.fitBounds(L.geoJSON(geo.features.find(x=>x.properties.district===state.district)).getBounds(),{padding:[20,20],maxZoom:14});if(params.has('lat')&&params.has('lon')){if(chooseOrigin(Number(params.get('lat')),Number(params.get('lon'))))map.setView([origin.lat,origin.lon],13);}syncUrl();
 // Small, pure numerical functions exposed for reproducible regression checks.
 window.atlasDistanceMath=Object.freeze({distance,inGeometry});
}
init().catch(err=>{$('loadError').hidden=false;$('loadError').textContent='地圖資料暫時無法載入，請重新整理，或前往原照護院所名單。';$('overview').textContent='資料載入未完成';console.error(err);});
})();
