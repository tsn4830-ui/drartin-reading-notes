/* All statistics and shapes are compiled from the reviewed public atlas. No network APIs. */
(() => {
'use strict';
const {db,shapes}=window.atlasFacts, $=id=>document.getElementById(id);
const base='https://radar.drtsengshihting.com/console/';
const icon=name=>`<svg aria-hidden="true"><use href="#icon-${name}"/></svg>`;
const fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}):'未公布';
const all=['taiwan','taichung'], start={taiwan:['臺中市','臺北市'],taichung:['清水區','東區']};
const sex={all:'全體',male:'男',female:'女'}, metric={asmr:'年齡標準化死亡率',crude:'粗死亡率',count:'死亡人數'};
const questions={
 gap:['高齡占比高、院所密度低的地方在哪？','糖尿病照護缺口','care','優先查核 65歲 年長 高齡化 不足 稀少 資源 分布 糖尿病共同照護網 醫療院所 診所 長者','照護缺口與高齡人口'],
 density:['兩地的人口有多密集？','人口密度與醫療資源','people','每平方公里 人口分布 面積 人口密度 城鄉 都市 鄉村','人口密度與醫療資源'],
 care:['糖尿病就醫人數與照護資源相稱嗎？','方案院所、就醫與死亡率','pulse','糖尿病 衛生所 醫院 診所 就診人數 死因 醫療密度','糖尿病照護、就醫與死亡'],
 paired:['人口密度與糖尿病死亡率有何差異？','雙圖並排比較','scale','人口密度 相關 高低 環境 併排 兩張 疾病 疊圖','人口密度與糖尿病死亡率'],
 death:['兩地的慢性病死因有何差異？','雙疾病比較與歷年趨勢','pulse','糖尿病 腎臟病 腎病 CKD 心血管 心臟疾病 心臟病 腦血管疾病 中風 死亡人數 死亡率 性別 年齡標準化','兩種死因與地區差異']
};
const ids=Object.keys(questions),colors=['#cee4dd','#94cabc','#5aaa99','#248275','#0b504b'],densityCuts=[250,1000,3000,6000];
const allowed=(arr,v,f)=>arr.includes(v)?v:f;
const options=(id,o,v)=>{const el=$(id);el.replaceChildren(...Object.entries(o).map(([k,n])=>new Option(n,k)));el.value=v};
let s,model,terms='',target='a',timer;
const tc=()=>s.scope==='taichung', ai=()=>location.hash==='#ai';
const row=n=>model.rows[n], ref=()=>row(model.ref), areaLevel=()=>tc()?'區':'縣市';
const make=(page,params,hash='')=>'../'+page+'/?'+new URLSearchParams(params)+hash;
const refURL=relative=>new URL(relative,base+'guide/').href;
const year=()=>s.q==='density'||s.q==='death'?s.year:'2025';
const combined=()=>model.list.filter(n=>row(n).gap);
const series=(n,d=s.d1)=>model.deaths[s.year][n][d][s.sex];
const rate=(r,key)=>Number.isFinite(r[key])?fmt(r[key],key==='count'?0:2):(r.status==='suppressed'?'官方隱匿':'原表未列');
function reset(){
 const p=new URLSearchParams(location.search),scope=allowed(all,p.get('scope'),'taiwan');
 model=db[scope];
 const pick=(k,l,f)=>allowed(l,p.get(k),f),d=Object.keys(model.diseases);
 s={scope,q:pick('q',ids,'gap'),year:pick('year',model.years,'2025'),d1:pick('d1',d,'dm'),d2:pick('d2',d,'kidney'),
  sex:pick('sex',Object.keys(sex),'all'),metric:pick('metric',Object.keys(metric),'asmr'),
  a:pick('a',model.list,start[scope][0]),b:pick('b',model.list,start[scope][1]),careRate:pick('careRate',['asmr','crude'],'asmr')};
 terms='';$('search').value='';target='a';render();
}
function query(){return new URLSearchParams(s).toString()}
function pageLink(isAI){return '?'+query()+(isAI?'#ai':'#maps')}
function save(){history.replaceState(null,'',pageLink(ai()))}
function mapLink(){
 const pair={a:s.a,b:s.b}, common={scope:s.scope,...pair};
 if(s.q==='gap')return make('care-gap',{...common,mode:'visit',below:1,aged:1});
 if(s.q==='paired')return make('care-gap',{...common,lens:'env',primary:'populationDensity',secondary:'dm',split:1,year:2025});
 if(s.q==='care')return make(s.scope,{...pair,careRate:s.careRate},'#diabetesCare');
 if(s.q==='density')return make(s.scope,{...pair,year:s.year,factor:'populationDensity'},'#resources');
 return make(s.scope,{...pair,d1:s.d1,d2:s.d2,year:s.year,metric:s.metric,sex:s.sex},'#healthComparison');
}
function suggestions(){
 const pair={a:s.a,b:s.b};
 return [
 ['臺中多一家糖尿病院所，15 分鐘內能多服務多少人？',make('care-gap/siting',{focus:'diabetes',m:15,...(tc()?pair:{})}),'加一個據點 增設 醫療 覆蓋 一家 交通 15分鐘 設點試算 新設 車程 哪裡設點 臺中 就醫人數'],
 ['哪些地區距光田向上院區超過 30 分鐘車程？','../stroke/?tour=7','中風 光田 黃金時間 海線 急救 覆蓋 60分鐘'],
 ['全國中風取栓院區','../stroke/?tour=6','急救 腦血管 動脈取栓 EVT'],
 ['照護院所分布',tc()?make('accessibility',{district:s.a}):make('accessibility/taiwan',{county:s.a,compareA:s.a,compareB:s.b,compareRate:s.careRate}),'找附近 診所 糖尿病醫院 查地址 資格'],
 [tc()?'公園、森林與遊憩':'森林與遊憩',make(s.scope,pair,'#parks'),'綠地 森林 公園 自然'],
 ['營養與肥胖','../nutrition/','BMI 體重 環境 國民營養 維生素'],
 [tc()?'空污與醫療資源':'空污、所得與醫療資源',make(s.scope,{...pair,factor:tc()?'olderPct':'pm25'},tc()?'#air2025':'#resources'),'PM2.5 所得 空氣污染 環境'],
 ['臺中工時與夜班',make('taichung',tc()?pair:{},'#workload'),'勞工 過勞 職業 工時 加班']
 ];
}
function menu(){
 const normalize=t=>t.toLowerCase().replaceAll('台','臺').replace(/[？?、，。的與和]/g,'');
 const search=normalize(terms).trim().split(/\s+/).filter(Boolean);
 const termsOf=q=>q.match(/中醫|人口密度|人口|高齡|65歲|年長|長者|糖尿病|照護|就醫|院所|缺口|診所|衛生所|醫院|取栓|中風|車程|海線|設點|夜班|工時|腎臟病?|腎病|心臟|心血管|腦血管|死亡率|死亡|肥胖|體重|營養|公園|綠地|所得|空污|森林|pm2\.5|bmi|ckd|evt/g);
 const has=t=>search.every(q=>normalize(t).includes(q)||(termsOf(q)||[q]).every(v=>normalize(t).includes(v)));
 const matches=ids.filter(k=>has(questions[k].join(' '))),links=suggestions().filter(item=>has(item[0]+item[2]));
 const showTCM=has('中醫 全部中醫就診人數 中醫師 密度 院所 診所 醫院 糖尿病 高齡人口 65歲 就醫 照護 位置 分布');
 $('matches').textContent=search.length?(matches.length+links.length+Number(showTCM)?`找到 ${matches.length+links.length+Number(showTCM)} 個主題`:'沒有符合的主題。試試「高齡」「就醫」或「中風」。'):'';
 $('questions').innerHTML=matches.map(k=>{const [title,detail,img]=questions[k];return `<button class="query${s.q===k?' active':''}" data-q="${k}" aria-pressed="${s.q===k}"><i>${icon(img)}</i><span>${title}<small>${detail}</small></span><span class="arrow" aria-hidden="true">›</span></button>`}).join('');
 if(showTCM)$('questions').insertAdjacentHTML('beforeend',`<a id="tcmEntry" class="query" href="${make('tcm',{scope:s.scope,a:s.a,b:s.b})}"><i>${icon('people')}</i><span>有多少人看中醫？<small>縣市就診人數、糖尿病與中醫師密度</small></span><span class="arrow">↗</span></a>`);
 $('more').hidden=!links.length;
 $('topics').innerHTML=links.map(([label,url])=>`<a class="${label.endsWith('？')?'route':''}" href="${url}">${label} ↗</a>`).join('');
 if(search.length)$('more').open=true;
}
function records(){
 const item=(name,unit,fn)=>[name,unit,fn(s.a),fn(s.b)];
 const bg=n=>row(n).years[year()];
 const dem=[item('人口密度',year()+' 年底 · 人／平方公里',n=>fmt(bg(n).density)),item('65 歲以上占比',year()+' 年底 · %',n=>fmt(bg(n).pct)),item('戶籍人口',year()+' 年底 · 人',n=>fmt(bg(n).population,0)),item('土地面積',year()+' · 平方公里',n=>fmt(bg(n).area,4))];
 const facility=item('健保糖尿病方案院所','2026-11-29 · 家',n=>fmt(row(n).fac,0));
 const visits=item('糖尿病就醫人數','2024 · 人',n=>fmt(row(n).visits,0));
 const ratio=item('每千名就醫者院所數','2026 名冊／2024 就醫 · 家',n=>fmt(row(n).per1k,3));
 const perPop=item('每萬名居民院所數','2026 名冊／2025 人口 · 家',n=>fmt(row(n).per10k,3));
 const dmKey=s.q==='care'?s.careRate:'asmr';
 const deaths=item('糖尿病'+(dmKey==='asmr'?'標準化':'粗')+'死亡率','2025 全體 · 每十萬人口',n=>rate(model.deaths['2025'][n].dm.all,dmKey));
 if(s.q==='death')return [...new Set([s.d1,s.d2])].map(k=>item(model.diseases[k]+'（'+model.icd[k]+'）',s.year+' '+sex[s.sex]+' · '+metric[s.metric]+' · '+(s.metric==='count'?'人':'每十萬人口'),n=>rate(series(n,k),s.metric))).concat(dem);
 if(s.q==='density')return [...dem,facility,perPop,visits,ratio];
 if(s.q==='paired')return [dem[0],deaths,dem[1],dem[2],dem[3],ratio];
 if(s.q==='care')return [perPop,visits,deaths,dem[0],dem[1],facility,item('其中合資格衛生所','2026-11-29 · 家',n=>fmt(row(n).sites,0)),ratio,dem[2]];
 return [ratio,dem[1],dem[0],facility,visits,deaths,perPop,dem[2]];
}
function table(rows){
 return `<table aria-label="兩地數值"><thead><tr><th scope="col">指標與單位</th><th scope="col" class="sa">A ${s.a}</th><th scope="col" class="sb">B ${s.b}</th></tr></thead><tbody>`+rows.map(([title,unit,a,b],i)=>`<tr class="${!i?'featured':''}"><th scope="row">${title}<small>${unit}</small></th><td>${a}</td><td>${b}</td></tr>`).join('')+'</tbody></table>';
}
function explain(){
 const mode=s.q, r=ref(), gap=combined();
 const density=mode==='density'||mode==='paired', death=mode==='death';
 const pick=n=>mode==='gap'?row(n).gap:density?row(n).years[year()].density:death?series(n)[s.metric]:row(n).per10k;
 const maximum=Math.max(...model.list.map(pick).filter(Number.isFinite),0);
 const cuts=density?densityCuts:death?[.2,.4,.6,.8].map(q=>Math.ceil(maximum*q*10)/10):[.25,.5,.75,1];
 const unit=death?(s.metric==='count'?'人':'每十萬人口'):density?'人／平方公里':'家／萬人';
 const layer=mode==='gap'?'照護與高齡雙條件':density?year()+' 年底人口密度':death?s.year+' '+model.diseases[s.d1]+metric[s.metric]:'每萬人糖尿病方案院所';
 $('layer').textContent=layer;
 const color=n=>mode==='gap'?(pick(n)?'#167563':'#d2e2dc'):!Number.isFinite(pick(n))?'#bfc5c5':colors[cuts.filter(v=>pick(n)>=v).length];
 const info=n=>mode==='gap'?(pick(n)?'符合':'未符合'):death?rate(series(n),s.metric)+' '+unit:fmt(pick(n),density?2:3)+' '+unit;
 const inset=tc()?'':[['金門縣',25],['連江縣',185],['澎湖縣',345]].map(([nm,y])=>`<rect x="8" y="${y}" width="120" height="155" rx="12" fill="#f9fbfa" stroke="#b1c9be"/><text x="68" y="${y+135}">${nm}</text>`).join('');
 const mark=['a','b'].map(k=>`<path d="${shapes[s.scope][s[k]]}" class="outline" stroke="${k==='a'?'#ae4c1a':'#126485'}" ${k==='b'?'stroke-dasharray="5 4"':''}/>`).join('');
 $('drawing').innerHTML=`<svg class="atlas ${tc()?'tc':''}" viewBox="${tc()?'0 0 760 500':'0 0 530 650'}" role="group" aria-label="${layer}。點地區更換 ${target.toUpperCase()}">${inset}`+model.list.map(n=>`<path class="zone" tabindex="0" role="button" aria-pressed="${n===s[target]}" aria-label="${n} ${info(n)}" data-name="${n}" d="${shapes[s.scope][n]}" fill="${color(n)}"><title>${n} · ${info(n)}</title></path>`).join('')+mark+'</svg>';
 $('legend').innerHTML=mode==='gap'?'<div class="row"><span><i class="match"></i>符合</span><span><i class="rest"></i>未符合</span></div>':`<div class="row"><b>低</b><span class="ramp">${colors.map(c=>`<i class="r${colors.indexOf(c)}"></i>`).join('')}</span><b>高</b> ${unit}</div><div>分界 ${cuts.map(v=>fmt(v,density?0:death?1:2)).join(' / ')}${death?' · 灰色為缺值':''}</div>`;
 let title,number,suffix,why,action;
 if(mode==='gap'){
  title='高齡占比高於基準，院所密度低於基準';number=gap.length;suffix=`／ ${model.list.length} ${areaLevel()}`;
  why=`${model.ref} 65 歲以上占比 ${fmt(r.years['2025'].pct)}%，每千名糖尿病就醫者有 ${fmt(r.per1k,3)} 家方案院所。符合兩項條件的地區可優先查核。`;action='開啟缺口地圖';
 }else if(density){
  title=mode==='density'?'哪裡住得比較密集？':'並排看人口密度與死亡率';
  const a=pick(s.a),b=pick(s.b);number=fmt(Math.max(a,b)/Math.min(a,b));suffix='倍';
  why=(a===b?'兩地人口密度相同。':`${a>b?s.a:s.b}的人口密度約為${a>b?s.b:s.a}的 ${number} 倍。`)+(mode==='density'?'按年底戶籍人口除以土地面積，與醫療服務範圍分開解讀。':'請在雙圖中觀察各地分布，地區差異無法證明因果。');
  action=mode==='density'?'開啟人口密度地圖':'開啟雙圖比較';
 }else if(mode==='care'){
  title=model.ref+'每萬人有幾家方案院所？';number=fmt(r.per10k,3);suffix='家／萬人';
  why=`列入 ${fmt(r.fac,0)} 家健保方案院所，其中 ${fmt(r.sites,0)} 家為符合資格的衛生所。分母採 2025 年底戶籍人口。`;action='開啟糖尿病照護';
 }else{
  title=sex[s.sex]+' · '+metric[s.metric];number=model.list.filter(n=>Number.isFinite(pick(n))).length;suffix='／ '+model.list.length+' '+areaLevel();
  why=`地圖顯示${model.diseases[s.d1]}，共有 ${number} 個地區可讀取數值。開啟地圖比較兩種死因，或在 AI 分析入口調整選項。`;action='開啟雙疾病地圖';
 }
 $('reading').innerHTML=`<h2>${title}</h2><div class="fig"><b>${number}</b>${suffix}</div><p>${why}</p>`;
 $('openMap').innerHTML=action+icon('next');
 $('openMap').href=mapLink();$('compare').innerHTML=table(records().slice(0,4));
 $('chooser').innerHTML=`點地圖更換 <button class="sa" data-target="a" aria-pressed="${target==='a'}">A <span>${s.a}</span></button><button class="sb" data-target="b" aria-pressed="${target==='b'}">B <span>${s.b}</span></button>`;
 $('picks').innerHTML=(mode==='gap'?`<strong>符合兩項條件的地區</strong><div>${gap.map(n=>`<button class="place" data-name="${n}">${n}</button>`).join('')}</div><div class="mapnote">A、B 可選全部地區。名單使用 2025 年高齡占比、2026 年方案院所與 2024 年就醫人數。</div>`:'');
}
function params(){
 $('tcmPrompt').href=make('tcm',{scope:s.scope,a:s.a,b:s.b},'#ai');
 const death=s.q==='death',density=s.q==='density',care=s.q==='care';
 $('breakdown').hidden=!(death||density||care);
 for(const id of ['d1','d2','sex'])$(id).closest('label').hidden=!death;
 $('year').closest('label').hidden=!death&&!density;
 $('metric').closest('label').hidden=!death&&!care;
 $('metric').closest('label').firstChild.textContent=care?'糖尿病死亡率':'死亡指標';
 options('theme',Object.fromEntries(ids.map(k=>[k,questions[k][4]])),s.q);
 for(const k of ['d1','d2'])options(k,model.diseases,s[k]);
 options('year',Object.fromEntries(model.years.map(k=>[k,k+' 年'])),s.year);
 options('sex',sex,s.sex);
 options('metric',care?{asmr:'年齡標準化死亡率',crude:'粗死亡率'}:metric,care?s.careRate:s.metric);
 $('scopeNote').textContent=death?'死亡指標依所選性別計算。人口背景固定為全體。':density?'人口採所選年年底。每萬人院所數固定按 2025 年人口計算。':'本區使用全體人口，資料年度與分母逐列標明。';
}
function brief(){
 const gap=s.q==='gap',death=s.q==='death', vals=records();
 const topic=questions[s.q][4], names=s.a+'與'+s.b;
 const tasks={gap:'對照兩項基準，分別說明兩地是否符合優先查核條件。列出確認照護需求仍缺的資料。',care:'比較院所供給、就醫人數和死亡率，說明分母、跨年及跨區就醫的影響。',density:'說明人口密度和照護供給的差異，各列一項需要實地查核的問題。',paired:'比較人口密度與糖尿病標準化死亡率。說明為何僅憑兩地不能判定相關或因果。',death:'分開比較這兩類死因，交代年齡調整、性別與分母限制。'};
 const notes=[];
 if(death)notes.push('人口密度與高齡占比採全體戶籍人口，僅死亡指標按選定性別分組。');
 if(gap)notes.push(`基準取${model.ref}地區合計。每千名就醫者院所數低於 ${fmt(ref().per1k,3)} 家，且高齡占比高於 ${fmt(ref().years['2025'].pct)}% 的地區共 ${combined().length} 個。依未四捨五入值篩選。`);
 if(death&&s.d1===s.d2){tasks.death='比較兩地同一死因的差異，交代年齡調整、性別與分母限制。';notes.push('兩個死因選項相同，僅列一次。')}
 if(s.a===s.b)notes.push('A、B 為同一地區，僅能描述該地數值。');
 if(death&&s.metric==='count')notes.push('死亡人數受人口規模影響，無法作為風險比較。');
 if(death&&s.metric==='crude'||s.q==='care'&&s.careRate==='crude')notes.push('粗死亡率未調整年齡。');
 else if(death&&s.metric==='asmr'||gap||s.q==='care'||s.q==='paired')notes.push('年齡標準化死亡率採 WHO 2000 標準人口。');
 if(!death)notes.push('院所按所在地，就醫者按戶籍地。院所密度無法反映診次、收案量及跨區流動。');
 notes.push('地區統計限於描述比較，無法推論個人風險或因果。');
 const links=[['內政部戶政司・各鄉鎮市區人口密度',db.sources.density],['人口及高齡統計',year()==='2025'?db.sources.ages:model.tables.population]];
 if(!death)links.push(['健保署・糖尿病方案',db.sources.care],['衛福部・2024 醫療統計年報',db.sources.visits]);
 if(s.q!=='density')links.push(['衛福部・死因統計',db.sources.deaths],[year()+' 死因原表',model.originals[year()]]);
 const lines=['台灣健康圖譜 ｜ '+model.ref+' ｜ '+topic,'請以繁體中文，向醫師及醫院管理者說明'+names+'的差異。',tasks[s.q],
 '只引用下列公開統計。註明年份、單位及來源，區分原表與換算值。禁止補零、回推隱匿值或推斷個人疾病。','','指標 | 年度與單位 | A '+s.a+' | B '+s.b,...vals.map(v=>v.join(' | ')),'','口徑與限制',...notes,
 '人口密度為年底全體戶籍人口除以該年土地面積。縣市採有效鄉鎮人口合計除以面積合計，排除無人口值的東沙、南沙。'];
 if(!death)lines.push('2026-11-29 以有效健保方案院所代碼去重，含有方案紀錄的衛生所。每萬人以 2025 年底戶籍人口為分母。2024 年糖尿病就醫人數採本國籍、E08–E13、全年門住急診歸戶。'+(!tc()?'22 縣市合計排除戶籍不詳 840 人。':''));
 if(!death&&s.q!=='density')lines.push('2025 年糖尿病死亡採原死因 E10–E14，分母為全體人口。');
 if(gap)lines.push('同時符合兩項條件的地區有'+combined().join('、')+'。',...[s.a,s.b].map(n=>n+(row(n).gap?'符合':'未同時符合')+'兩項條件。'));
 lines.push('','公開來源與重現方式',...links.map(([n,url])=>n+' '+url),'兩地地圖 '+refURL(mapLink()),'本次設定 '+refURL(pageLink(true)),'公開資料說明 '+base+'guide/read.html');
 $('prompt').value=lines.join('\n');
 $('briefHead').textContent=s.a+' × '+s.b;
 $('aiTable').innerHTML=table(vals);$('analysisMap').href=mapLink();$('interpret').textContent=notes.join('');
}
function render(){
 const active=ai();
 save();$('find').hidden=active;$('params').hidden=!active;$('brief').hidden=!active;$('overview').hidden=active;
 $('title').textContent=active?'AI 分析入口':'從問題找地圖';
 $('lead').textContent=active?'選擇兩地與主題，產生附數據、年份和來源的提問。':'選擇臨床或管理問題，查看地區差異並開啟對應地圖。';
 $('finderLink').href=pageLink(false);$('aiLink').href=$('send').href=pageLink(true);
 for(const [k,on] of [['finderLink',!active],['aiLink',active]]){if(on)$(k).setAttribute('aria-current','page');else $(k).removeAttribute('aria-current')}
 $('tw').setAttribute('aria-pressed',String(!tc()));$('tc').setAttribute('aria-pressed',String(tc()));
 for(const k of ['a','b'])options(k,Object.fromEntries(model.list.map(n=>[n,n])),s[k]);
 if(active){params();brief()}else{menu();explain()}
}
function setScope(scope){
 if(s.scope===scope)return;
 model=db[scope];s.scope=scope;[s.a,s.b]=start[scope];s.year='2025';target='a';render();
}
function pickTopic(q){s.q=q;render()}
function choose(n){if(!model.list.includes(n))return;s[target]=n;render()}
$('tc').onclick=()=>setScope('taichung');$('tw').onclick=()=>setScope('taiwan');
$('search').oninput=e=>{terms=e.target.value;menu()};
$('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)($('questions').querySelector('button, a')||$('topics').querySelector('a'))?.click()};
$('exchange').onclick=()=>{[s.a,s.b]=[s.b,s.a];render()};
for(const id of ['a','b','theme','sex','d1','d2','year','metric'])$(id).onchange=e=>{
 const v=e.target.value;
 if(id==='theme')return pickTopic(v);
 if((id==='a'||id==='b')&&!model.list.includes(v))return;
 s[id==='metric'&&s.q==='care'?'careRate':id]=v;render();
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-q],[data-name],[data-target]');
 if(!b)return;
 if(b.dataset.q){pickTopic(b.dataset.q);if(innerWidth<=925)$('overview').closest('section').scrollIntoView({block:'start'});}
 else if(b.dataset.target){target=b.dataset.target;explain()}
 else choose(b.dataset.name);
 if(!e.detail)document.querySelector(b.dataset.q?'[data-q="'+b.dataset.q+'"]':b.dataset.target?'[data-target="'+target+'"]':'.zone[data-name="'+s[target]+'"]')?.focus({preventScroll:true});
});
$('drawing').addEventListener('keydown',e=>{const z=e.target.closest('.zone');if(z&&[' ','Enter'].includes(e.key)){e.preventDefault();z.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
async function copy(value,message){
 try{await navigator.clipboard.writeText(value);clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2600)}
 catch{const d=$('fallback'),t=d.querySelector('textarea');t.value=value;d.showModal();t.focus();t.select()}
}
$('share').onclick=()=>copy(refURL(pageLink(ai())),'已複製目前的比較連結');
$('copy').onclick=()=>copy($('prompt').value,'已複製提問與數據，可貼到慣用的 AI');
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',$('prompt').value],{type:'text/plain;charset=utf-8'}));a.download=`台灣健康圖譜-${s.a}-${s.b}-${questions[s.q][4]}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('methods').innerHTML=window.atlasFacts.methods;
$('more').open=innerWidth>925;
document.querySelector('.skip').onclick=ev=>{ev.preventDefault();$('main').focus()};
window.addEventListener('hashchange',()=>{if(location.hash==='#main')return;reset();window.scrollTo(0,0)});
window.addEventListener('popstate',()=>{if(location.hash!=='#main')reset()});
reset();
})();
