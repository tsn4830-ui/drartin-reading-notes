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
// MOHW annual NHI statistics, VIII, table 15, column F. Excel scales display to thousands.
const fees={"全國": [36545785735, 35024730347], "新北市": [5235170249, 5030457634], "臺北市": [3349770401, 3259956708], "桃園市": [2920626037, 2770248490], "臺中市": [6318354020, 6035897035], "臺南市": [3143701698, 3029799397], "高雄市": [4785233190, 4531688370], "基隆市": [480335916, 452068643], "新竹市": [570442590, 548117220], "嘉義市": [467669595, 441602716], "新竹縣": [684423140, 636257758], "苗栗縣": [700385580, 671412376], "彰化縣": [2379255816, 2313745941], "南投縣": [848916340, 831797117], "雲林縣": [1081851533, 1048861116], "嘉義縣": [731661416, 700165505], "屏東縣": [1184442569, 1135488769], "宜蘭縣": [527909166, 516356335], "花蓮縣": [521890510, 490537216], "臺東縣": [297046144, 271295735], "澎湖縣": [115515982, 110554881], "金門縣": [177797427, 179428487], "連江縣": [11416171, 11195780]};
const feeNote='依戶籍地統計，含部分負擔，無法拆出純健保申請額。';
const scenario='以健保人次為基準的假設情境，非實際自費調查或院所收入。';
Object.assign(cfg,{
 cash:['自費推估合計','萬元',1,scenario],
 addon:['健保看診加購自費推估','萬元',1,scenario],
 privateOnly:['純自費推估','萬元',1,scenario],
 points:['中醫申報總點數（含部分負擔）','點',0,feeNote],
 converted:['醫療費用試算（含部分負擔）','萬元',1,'按設定的部分負擔與點值換算，非實際核付額。'],
 visitPts:['每人次平均點數','點',1,feeNote],
 patientPts:['每位患者年平均點數','點',1,feeNote],
 sitePts:['每家院所對應點數','萬點',1,'戶籍地點數 ÷ 2026/12/29 當地特約家數，僅供供需比較，非院所平均申報。'],
 growth:['總點數年增率','%',2,'與 2024 年含部分負擔的點數比較。']
});
const finance=['cash','addon','privateOnly','points','converted','visitPts','patientPts','sitePts','growth'];
groups.push(['自費推估與申報點數',finance]);
const countsByScope={"taiwan":{"全國":{"traffic":13502,"stations":461,"prevTraffic":14673,"prevStations":575},"新北市":{"traffic":null,"stations":0,"prevTraffic":24043.5,"prevStations":50},"臺北市":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"桃園市":{"traffic":null,"stations":0,"prevTraffic":23447,"prevStations":51},"臺中市":{"traffic":33715,"stations":49,"prevTraffic":32087,"prevStations":49},"臺南市":{"traffic":22128,"stations":55,"prevTraffic":21815.5,"prevStations":54},"高雄市":{"traffic":16174,"stations":43,"prevTraffic":16239,"prevStations":43},"基隆市":{"traffic":null,"stations":0,"prevTraffic":30644.5,"prevStations":6},"新竹市":{"traffic":null,"stations":0,"prevTraffic":39169.5,"prevStations":2},"嘉義市":{"traffic":28255,"stations":3,"prevTraffic":24630,"prevStations":3},"新竹縣":{"traffic":null,"stations":0,"prevTraffic":16361,"prevStations":13},"苗栗縣":{"traffic":11040,"stations":45,"prevTraffic":9765,"prevStations":45},"彰化縣":{"traffic":19050.5,"stations":28,"prevTraffic":18068.5,"prevStations":28},"南投縣":{"traffic":12169,"stations":45,"prevTraffic":10979,"prevStations":43},"雲林縣":{"traffic":8925,"stations":21,"prevTraffic":11942,"prevStations":21},"嘉義縣":{"traffic":8444,"stations":31,"prevTraffic":7512,"prevStations":29},"屏東縣":{"traffic":15944,"stations":41,"prevTraffic":16292,"prevStations":41},"宜蘭縣":{"traffic":9255,"stations":31,"prevTraffic":8905.5,"prevStations":30},"花蓮縣":{"traffic":6894,"stations":33,"prevTraffic":7975,"prevStations":33},"臺東縣":{"traffic":7465.0,"stations":24,"prevTraffic":7254.5,"prevStations":24},"澎湖縣":{"traffic":11806.0,"stations":12,"prevTraffic":13000.0,"prevStations":10},"金門縣":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"連江縣":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0}},"taichung":{"臺中市":{"traffic":33715,"stations":49,"prevTraffic":32087,"prevStations":49},"豐原區":{"traffic":44430.5,"stations":2,"prevTraffic":38929.0,"prevStations":2},"東勢區":{"traffic":9479,"stations":3,"prevTraffic":9080.5,"prevStations":2},"大甲區":{"traffic":23773,"stations":3,"prevTraffic":24402,"prevStations":3},"清水區":{"traffic":21542,"stations":3,"prevTraffic":17642,"prevStations":3},"沙鹿區":{"traffic":43771.5,"stations":4,"prevTraffic":39465.0,"prevStations":4},"梧棲區":{"traffic":20376.5,"stations":4,"prevTraffic":16753.5,"prevStations":4},"后里區":{"traffic":26201.5,"stations":2,"prevTraffic":22611.0,"prevStations":2},"神岡區":{"traffic":54742,"stations":1,"prevTraffic":50990,"prevStations":1},"潭子區":{"traffic":47235,"stations":1,"prevTraffic":35770,"prevStations":1},"大雅區":{"traffic":35725,"stations":3,"prevTraffic":33208,"prevStations":3},"新社區":{"traffic":724,"stations":1,"prevTraffic":967.0,"prevStations":2},"石岡區":{"traffic":37372.5,"stations":2,"prevTraffic":37072.0,"prevStations":2},"外埔區":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"大安區":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"烏日區":{"traffic":47227.5,"stations":2,"prevTraffic":47082.5,"prevStations":2},"大肚區":{"traffic":28123.0,"stations":2,"prevTraffic":27762.0,"prevStations":2},"龍井區":{"traffic":36042.0,"stations":2,"prevTraffic":31769.5,"prevStations":2},"霧峰區":{"traffic":22297,"stations":1,"prevTraffic":20002,"prevStations":1},"太平區":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"大里區":{"traffic":60463,"stations":1,"prevTraffic":54345,"prevStations":1},"和平區":{"traffic":2945,"stations":5,"prevTraffic":598,"prevStations":5},"中區":{"traffic":36433,"stations":1,"prevTraffic":34703,"prevStations":1},"東區":{"traffic":39949,"stations":1,"prevTraffic":40324,"prevStations":1},"西區":{"traffic":46261,"stations":1,"prevTraffic":43771,"prevStations":1},"南區":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"北區":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"西屯區":{"traffic":94408.0,"stations":2,"prevTraffic":84401.5,"prevStations":2},"南屯區":{"traffic":null,"stations":0,"prevTraffic":null,"prevStations":0},"北屯區":{"traffic":62047.0,"stations":2,"prevTraffic":64116.0,"prevStations":2}}};
for(const [level,series] of Object.entries(countsByScope))for(const [area,item] of Object.entries(series))Object.assign(data[level][area],item);
const trafficKeys=['traffic','stations','prevTraffic','prevStations'];
const flowInfo='公路局各納入測站雙向日均車流的中位數，含機車。僅反映抽樣路段，無法代表全區車流、步行人潮或就診需求。';
Object.assign(cfg,{
 traffic:['2025 測站車流中位數','輛／日',1,flowInfo+'北區表頭年份待核。'],
 stations:['2025 納入測站','站',0,'通過查核的公路測站數。0 站表示未取得適用資料。'],
 prevTraffic:['2024 測站車流中位數','輛／日',1,flowInfo+'兩年測站範圍不同，請至選址頁對照同站。'],
 prevStations:['2024 納入測站','站',0,'通過查核的公路測站數。0 站表示未取得適用資料。']
});
groups.push(['公路交通量',trafficKeys]);
const population4064={"taiwan":{"全國":9149897,"新北市":1641539,"臺北市":934021,"桃園市":913909,"臺中市":1110981,"臺南市":740265,"高雄市":1085512,"基隆市":144049,"新竹市":177032,"嘉義市":99935,"新竹縣":231350,"苗栗縣":205188,"彰化縣":459540,"南投縣":179778,"雲林縣":253032,"嘉義縣":186341,"屏東縣":308022,"宜蘭縣":174042,"花蓮縣":121417,"臺東縣":81610,"澎湖縣":40792,"金門縣":56309,"連江縣":5233},"taichung":{"臺中市":1110981,"豐原區":61203,"東勢區":17519,"大甲區":26577,"清水區":34869,"沙鹿區":39184,"梧棲區":25091,"后里區":20006,"神岡區":24325,"潭子區":43171,"大雅區":36540,"新社區":8745,"石岡區":5155,"外埔區":11983,"大安區":6843,"烏日區":31519,"大肚區":21448,"龍井區":30742,"霧峰區":23827,"太平區":77384,"大里區":81228,"和平區":4141,"中區":6467,"東區":30591,"西區":43143,"南區":52830,"北區":55571,"西屯區":94311,"南屯區":73746,"北屯區":122822}};
for(const [level,series] of Object.entries(population4064))for(const [n,v] of Object.entries(series)){
 const row=data[level][n];row.age4064=v;row.share4064=v/row.pop*100;
}
cfg.age4064=['40 至 64 歲人口','人',0,'內政部 2025 年 12 月底戶籍人口，合計滿 40 歲至 64 歲。'];
cfg.share4064=['40 至 64 歲比例','%',2,'40 至 64 歲戶籍人口 ÷ 2025 年底戶籍人口。'];
groups[3][1].push('age4064','share4064');

for(const btn of document.querySelectorAll('[data-layer]'))btn.onclick=()=>setMetric(btn.dataset.layer);

const fields=[
 ['加購比例（%）',10,100],['每次加購（元）',300,1000000],
 ['純自費人次／健保人次（%）',2,10000],['純自費客單價（元）',1000,1000000],
 ['平均部分負擔（元／人次）',50,10000],['加權點值（元／點）',0.9,10]
];
const defaults=fields.map(f=>f[1]);
const params=new URLSearchParams(location.search);
const settings=new Map();
for(const n of Object.keys(fees)){
 const raw=params.get('sim'+n);
 if(!raw)continue;
 const v=raw.split(',').map(Number);
 if(v.length===fields.length&&valid(v,n))settings.set(n,v);
}
function valid(v,n){
 return v.every((x,i)=>Number.isFinite(x)&&x>=0&&x<=fields[i][2])&&v[5]>0&&
 (n==='全國'?Object.keys(fees):[n]).every(k=>v[4]*data.taiwan[k].visits<=fees[k][0]);
}
const valuesFor=n=>settings.get(n)||settings.get('全國')||defaults;
function calculate(){
 const sums={addon:0,privateOnly:0,converted:0};
 let known=0;
 for(const n of Object.keys(fees)){
  const r=data.taiwan[n], [points,prev]=fees[n], [rate,price,pure,ticket,copay,value]=valuesFor(n);
  const paid=r.visits*copay;
  Object.assign(r,{points,visitPts:points/r.visits,patientPts:points/r.people,sitePts:r.sites?points/r.sites/1e4:null,
   growth:100*(points/prev-1),addon:r.visits*rate*price/1e6,privateOnly:r.visits*pure*ticket/1e6,
   converted:((points-paid)*value+paid)/1e4});
  if(n!=='全國'){
   known+=r.visits;
   for(const k in sums)sums[k]+=r[k];
  }
  r.cash=r.addon+r.privateOnly;
 }
 const national=data.taiwan['全國'],unknown=national.visits-known;
 const [rate,price,pure,ticket,copay,value]=valuesFor('全國');
 const remainder=national.points-Object.keys(fees).reduce((s,k)=>s+(k==='全國'?0:fees[k][0]),0);
 national.addon=sums.addon+unknown*rate*price/1e6;
 national.privateOnly=sums.privateOnly+unknown*pure*ticket/1e6;
 national.cash=national.addon+national.privateOnly;
 national.converted=sums.converted+((remainder-unknown*copay)*value+unknown*copay)/1e4;
}
const box=document.createElement('section');
box.id='finance';
box.innerHTML=`<style>
#finance{background:white;border:1px solid var(--line);border-radius:16px;padding:14px 18px;margin:12px 0}
#finance .actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#finance strong{margin-right:auto;font-size:18px}
#finance .inputs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:10px;margin:12px 0}
#finance label,#finance p,#finance summary{font-size:14px}
#finance input{display:block;width:100%;margin-top:4px}
#finance p{color:var(--muted);margin:7px 0}
#finance summary{color:var(--pine);padding:6px 0}
#finance button.primary{background:var(--pine);color:white}
#finance output{display:block;font-weight:700;color:var(--pine);margin:8px 0}
</style>
<div class="actions"><strong>2025 中醫費用</strong><button data-view="points">申報點數</button><button class="primary" data-view="cash">自費推估</button></div>
<output id="estimate"></output><p id="modelNote"></p>
<details id="evidence"><summary>2024 年中醫診所家庭自付占 25.88% · 與加購率有何不同？</summary>
<p>衛福部統計顯示，2024 年全臺中醫診所支出 316.22 億元，其中健保 234.38 億元、家庭自付 81.84 億元。家庭自付占支出的比例從 2022 年的 24.65%、2023 年的 25.31% 增至 2024 年的 25.88%。</p>
<p>家庭自付包含掛號費及部分負擔。這裡的分母是中醫診所支出，未包含醫院中醫門診。網站試算涵蓋醫院與診所，排除掛號費和部分負擔。不能用 25.88% 當作購買自費服務的人次比例，也無法用這筆總額推算每筆自費金額。</p>
<p><a href="https://dep.mohw.gov.tw/DOS/cp-5071-85844-113.html" target="_blank" rel="noopener">衛福部 113 年國民醫療保健支出表 4</a> · <a href="https://www.mohw.gov.tw/dl-99631-cfe880cf-a90b-4eba-b240-351bf8abfd75.html" target="_blank" rel="noopener">年報第 56–57 頁與家庭部門定義</a></p>
<p><a href="https://doi.org/10.1007/s00038-012-0428-z" target="_blank" rel="noopener">臺灣家庭支出研究（13,765 戶）</a>及<a href="https://doi.org/10.1089/acm.2007.7111" target="_blank" rel="noopener">中部兩家醫院中醫門診調查（641 份問卷）</a>探討支出與購買行為。尚未找到全國代表性的門診加購率、純自費人次比與客單價。預設值僅為試算示例。</p>
</details>
<details id="assumptions"><summary>調整自費與點值假設 · 預設為示例</summary>
<p>自費合計 ＝ 健保人次 × 加購比例 × 每次加購金額 ＋ 推估純自費人次 × 純自費客單價。純自費人次以健保人次乘上設定比例推估，不含掛號費、部分負擔。兩種人次分開計算。</p>
<details id="receipts"><summary>用院所實收資料換算比例和客單價</summary>
<p>請填同一期間的合計數，排除掛號費及部分負擔。同一次看診加購多項也只計一次。換算結果僅代表這批資料，請留意下方套用範圍。原始數字只在此頁計算，套用後的比例及均價會出現在網址與 CSV。</p>
<form id="calibrate" autocomplete="off"><div class="inputs">${['健保總人次（含加購）','其中有加購的人次','加購實收總額（元）','純自費人次','純自費實收總額（元）'].map((label,i)=>`<label>${label}<input type="number" required min="${i===0?1:0}" step="1" max="9007199254740991"></label>`).join('')}</div>
<button>換算並帶入下方欄位</button> <button type="reset">清除原始數字</button>
<output id="receiptResult" role="status"></output></form></details>
<form id="simulation" autocomplete="off">
<label>設定範圍 <select id="locality"></select></label>
<div class="inputs">${fields.map(([label,d,max],i)=>`<label>${label}<input type="number" required min="0" max="${max}" step="any" name="f${i}" value="${d}"></label>`).join('')}</div>
<div class="actions"><button class="primary">套用試算</button><button type="button" id="restore">還原此範圍</button></div>
<details id="quarters"><summary>用各季資料計算加權點值</summary>
<p>輸入所選分區各季的申請點數與點值。若含多個分區，可分列輸入各分區、各季資料，每行一組，使用逗號分隔。</p>
<textarea aria-label="申請點數與點值" rows="4" style="width:100%" placeholder="申請點數,點值"></textarea>
<button type="button" id="weight">帶入加權點值</button></details>
<p id="statusSim" role="status"></p></form>
<p>全國設定適用於未另設的縣市及戶籍不詳者。全國結果加總各地及不詳者。比較連結及 CSV 會包含已套用的假設。</p>
<p>衛福部 113、114 年全民健康保險醫療統計年報「八、中醫門診」表 15，按戶籍地統計，原表以千點顯示，這裡取未縮放的點數。總點數含部分負擔，無法單獨辨識健保申請點數。</p>
<p>醫療費用試算 ＝（總點數 − 推估部分負擔）× 加權點值 ＋ 推估部分負擔。請依實際就醫分區與各季申請點數加權後輸入點值。年報未列跨區流向及季度明細，預設值僅供示範，非核付金額。</p>
</details>`;
$('pair').before(box);
const sourceNote=document.createElement('p');
sourceNote.textContent='申報總點數另取兩年度表 15，含部分負擔。自費金額為情境推估，未收錄於健保原表。每家院所對應點數以戶籍地點數除以當地特約院所數，並非院所實際申報。';
$('sources').append(sourceNote);
const loc=$('locality'),inputs=[...$('simulation').querySelectorAll('input')];
for(const n of Object.keys(fees))loc.add(new Option(n==='全國'?'全國共用':n,n));
function populate(){
 receiptResult.textContent='';
 valuesFor(loc.value).forEach((x,i)=>inputs[i].value=x);
 $('statusSim').textContent='個別設定：'+([...settings.keys()].filter(n=>n!=='全國').join('、')||'無');
}
const sheet=$('quarters').querySelector('textarea');
loc.onchange=()=>{sheet.value='';$('calibrate').reset();populate()};
const receiptResult=$('receiptResult');
$('calibrate').onreset=()=>{receiptResult.textContent=''};
$('calibrate').onsubmit=e=>{
 e.preventDefault();
 const [visits,extras,added,privateVisits,amount]=[...e.currentTarget.querySelectorAll('input')].map(el=>el.valueAsNumber);
 if(extras>visits||Boolean(extras)!==Boolean(added)||Boolean(privateVisits)!==Boolean(amount)){
  receiptResult.textContent='加購人次不可超過健保人次。各類人次與實收金額須同時為零或同時大於零。';return;
 }
 const result=[100*extras/visits,extras?added/extras:0,100*privateVisits/visits,privateVisits?amount/privateVisits:0];
 if(result.some((x,i)=>x>fields[i][2])){
  receiptResult.textContent='換算結果超出試算欄位範圍，請檢查人次與金額單位。';return;
 }
 result.forEach((x,i)=>inputs[i].value=Number(x.toFixed(6)));
 receiptResult.textContent='加購率 '+fmt(result[0],2)+'%，每次 '+(extras?fmt(result[1],2)+' 元':'無資料')+'。純自費人次相當於健保人次的 '+fmt(result[2],2)+'%，每次 '+(privateVisits?fmt(result[3],2)+' 元':'無資料')+'。請確認範圍後按「套用試算」。';
};
$('weight').onclick=()=>{
 const pairs=sheet.value.trim().split(/\r?\n/).map(line=>line.trim().split(/[,，\s]+/).map(Number));
 if(!pairs.every(pair=>pair.length===2&&pair.every(x=>Number.isFinite(x)&&x>0)&&pair[1]<=10)){
  $('statusSim').textContent='每行請輸入兩個正數，以逗號分隔。點數請勿加千分位符號。';return;
 }
 inputs[5].value=(pairs.reduce((s,[p,v])=>s+p*v,0)/pairs.reduce((s,[p])=>s+p,0)).toFixed(6);
 $('statusSim').textContent='已帶入每點 '+inputs[5].value+' 元，請按「套用試算」。';
};
function applyScenario(){
 calculate();populate();setMetric(['converted','cash','addon','privateOnly'].includes(m)?m:'cash');
}
$('simulation').onsubmit=e=>{
 e.preventDefault();const v=inputs.map(el=>el.valueAsNumber);
 if(!valid(v,loc.value)){$('statusSim').textContent='點值須大於零，部分負擔不得超過每人次平均點數。';return}
 settings.set(loc.value,v);applyScenario();
};
$('restore').onclick=()=>{settings.delete(loc.value);applyScenario()};
for(const btn of box.querySelectorAll('[data-view]'))btn.onclick=()=>{setMetric(btn.dataset.view);$('assumptions').open=m==='cash'};
function updateBox(){
 box.hidden=tc()||!['compare','all'].includes(tab);
 if(box.hidden)return;
 const describe=n=>{
  const [r,x,u,y,c,v]=valuesFor(n);
  return n+'：加購 '+r+'% × '+x+' 元，純自費 '+u+'% × '+y+' 元'+(m==='converted'?'，部分負擔 '+c+' 元／次，點值 '+v+' 元':'');
 };
 $('modelNote').textContent=(tab==='all'?describe('全國')+(settings.size>Number(settings.has('全國'))?'（部分縣市另設）':''):[a,b].map(describe).join(' ／ '))+'。以戶籍地健保人次為基準，非院所營收。';
 const label=n=>n+' '+fmt(rows[n].cash/10000,3)+' 億元';
 $('estimate').textContent='自費情境推估（非實收） · '+(tab==='all'?label(ref):[a,b].map(label).join(' ／ '))+(settings.size?' · 已自訂':' · 示例假設');
}
calculate();populate();

const preset={taiwan:['臺中市','臺北市','people','全國'],taichung:['清水區','東區','docRate','臺中市']};
const index=k=>groups.findIndex(([,arr])=>arr.includes(k)), year=k=>index(k)===5?'2026.12.29':['prevPeople','prevTraffic','prevStations'].includes(k)?'2024 年':k==='change'?'2024 → 2025':'2025 年';
const descr=k=>cfg[k][3]||(index(k)===5?'按特約代碼計數，含僅有地址的院所。':index(k)===4?'2025 年底執業人力，按執業地統計。':index(k)===3?'以年底戶籍人口計算。':'全年中醫門診依戶籍地歸戶。');
let scope,rows,names,keys,ref,a,b,m,target='a',tab,area,kind='all',before='';
const tc=()=>scope==='taichung', head=()=>rows[ref], val=(x,k)=>Number.isFinite(x[k])?fmt(x[k],cfg[k][2]):k==='sitePts'?'無特約院所':index(k)===7?'無可用站':k==='asmr'?(x.deathStatus==='suppressed'?'隱匿':'未列'):'未分區';
const withUnit=(r,k)=>val(r,k)+(Number.isFinite(r[k])?' '+cfg[k][1]:'');
const allowed=(o,n,f)=>o.includes(n)?n:f;
const opt=(el,list,v)=>{el.replaceChildren(...list.map(n=>new Option(n,n)));el.value=v};
const pressed=(id,yes)=>$(id).setAttribute('aria-pressed',String(yes));
const hash=()=>allowed(['compare','all','sites','reports','ai'],location.hash.slice(1),'compare');
function setup(p) {
 scope=p.get('scope')==='taichung'?'taichung':'taiwan';
 rows=data[scope];const [x,y,z,total]=preset[scope];ref=total;
 names=Object.keys(rows).filter(n=>n!==ref);
 keys=Object.keys(cfg).filter(k=>!tc()||(index(k)>=3&&index(k)<6)||index(k)===7||['dm','asmr'].includes(k));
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
 resetReports(/^[0-9A-Za-z]{10}$/.test(p.get('report')||'')?p.get('report'):'');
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
 if(!tc())for(const [n,v] of settings)p.set('sim'+n,v.join(','));
 if(tab==='reports'&&reportSelection)p.set('report',reportSelection);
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
 tab=hash();updateBox();
 for(const [name,id] of Object.entries({compare:'mapTab',all:'listTab',sites:'siteTab',reports:'reportTab',ai:'aiTab'})){
  $(name==='compare'?'panels':name).hidden=name!==tab;$(id).setAttribute('aria-current',name===tab?'page':'false');
 }
 $('profile').hidden=tab!=='compare';
 $('pair').hidden=!['ai','compare'].includes(tab);
 $('a').value=a;$('b').value=b;$('metric').value=$('rankMetric').value=m;
 document.querySelectorAll('[data-layer]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.layer===m)));
 pressed('setA',target==='a');pressed('setB',target==='b');sync();
 if(tab==='compare'){draw();compare()}else if(tab==='all')rank();else if(tab==='sites')directory();else if(tab==='reports')openReports();else ai();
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
 $('legend').innerHTML=[ds[0],...cuts].map((v,i)=>`<span><i style="background:${color(v)}"></i>${'≥ '}${fmt(v,cfg[m][2])}</span>`).join('')+'<span>'+cfg[m][1]+'</span>'+(ds.length<names.length?(index(m)===7?'<span>斜線　無可用站</span>':'<span>斜線　隱匿或未列</span>'):'');
}
function compare(){
 const x=rows[a],y=rows[b],u=cfg[m][1],v=x[m]-y[m];
 const diff=Number.isFinite(x[m])&&Number.isFinite(y[m])?(v===0?'兩地相同':a+'比'+b+(v>0?'多':'少')+' '+fmt(Math.abs(v),cfg[m][2])+' '+(u==='%'?'個百分點':u)):'有缺值，無法計算差異';
 $('readout').innerHTML=`<b>${cfg[m][0]}</b><span>${diff}</span>`;
 let table=`<thead><tr><th>指標</th><th class="a">A ${a}</th><th class="b">B ${b}</th></tr></thead>`;
 const order=tc()?[4,5,2,3]:finance.includes(m)?[6,0,2,4,3,1,5]:[0,6,2,4,3,1,5];
 const priority=index(m)===7?[7,3]:['density','age4064','share4064'].includes(m)?[3,7]:[];
 for(const i of new Set([...priority,...order,7])){
  const [title,list]=groups[i],show=list.filter(k=>keys.includes(k));
  table+='<tbody><tr><th colspan="3">'+title+' · '+(i===7?'2024、2025 年':i===5?'2026.12.29':i===0?'2025 年與前一年':'2025 年')+'</th></tr>';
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
 const extra=['density','age4064','share4064'].includes(m)||index(m)===7?['density','age4064','share4064','traffic','stations','prevTraffic','prevStations','docRate','sites','olderPct']:finance.includes(m)?[...finance,'visits']:tc()?['docRate','sites','dm','olderPct']:['people','visits','rate','td','docRate','olderPct'];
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
 ks.push('density','age4064','share4064',...trafficKeys);
 $('prompt').value=['請以醫療管理者的角度，比較下列兩地的中醫利用、供給與糖尿病照護需求。先說明可觀察到的差異，再提出三個值得核實的問題。請勿把區域資料推論為個人療效或因果關係。',
 finance.includes(m)?scenario+feeNote+[a,b].map(n=>n+fields.map(([f],i)=>f+valuesFor(n)[i]).join('、')).join('；'):'',
 ...[a,b].map(n=>n+'\n'+[...new Set([m,...ks])].map(k=>year(k)+' '+cfg[k][0]+' '+withUnit(rows[n],k)).join('，')),
 tc()?'臺中全市中醫就診 '+fmt(head().people)+' 人，未提供區別中醫就診或糖尿病中醫人數。請勿推估。':'年度中醫就診人數按戶籍地歸戶。中醫糖尿病申報含次診斷，不代表治療目的。',
 '糖尿病就醫 E08–E13 含門急診及住院。死亡率按 WHO 2000 標準化。中醫師按執業地，院所以特約代碼計，人口基準為 2025 年底，就診率採年中人口。跨年、跨區及自費未申報均須留意。',
 '交通部公路局 2024、2025 年調查。'+flowInfo+'兩年測站不同，勿直接估算成長率。'+home+'siting/#methods',
 '來源　衛福部 114 年全民健康保險醫療統計、醫事機構服務量與死因年報、健保署、內政部、臺中市衛生局。',sync().replace(/#ai$/,'#compare'),data.links.visits].join('\n\n');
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
 return `<div class="meta"><span class="${r.type}">${kindName(r)}</span> ${esc(r.county+r.town)} ‧ ${esc(r.code)}</div><strong>${esc(r.name)}</strong><p>${esc(r.address)}</p><a href="tel:${r.phone.split(/(?:#|轉|,|、|;)/)[0].replace(/[^0-9+]/g,'')}">${esc(r.phone)}</a> · <a target="_blank" rel="noopener noreferrer" href="${esc(mapSearch(r))}">外部地圖 ↗</a><a class="rfTag" href="?scope=${scope}&amp;report=${esc(r.code)}#reports">${financials[r.code]?'2024 全院醫務收入 '+fmt(financials[r.code][0],2)+' 億元 · 未分科 ↗':'2024 未配對到公開財報 · 查看說明 ↗'}</a>`;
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
 const columns=['範圍','地區','選取',...keys.map(k=>year(k)+' '+cfg[k][0].replace(/^202[45] /,'')+'（'+cfg[k][1]+'）'),'糖尿病死亡率原表狀態','中醫就診統計','中醫人力','特約名冊','說明'];
 if(!tc())columns.push(...fields.map(f=>'情境假設 '+f[0]),'試算說明');
 const lines=[columns];
 for(const n of [ref,...names]){
  const row=rows[n];
  lines.push([ref,n,n===ref?'合計':n===a?'A':n===b?'B':'',...keys.map(k=>row[k]??''),row.deathStatus??'合計列不列示死亡率',tc()?'中醫就診人數未分區':data.links.visits,tc()?data.links.t4:data.links.staff,'https://data.gov.tw/dataset/168341',home+'#sources']);
  if(!tc())lines.at(-1).push(...valuesFor(n),scenario+feeNote+'全國列參數為共用設定，總額含個別縣市調整。');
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
 if(['#ai','#sites','#reports','#all','#compare'].includes(location.hash))document.querySelector('.tabs').scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',route);
// Compare NHI-published institution figures only. City-level scenarios never enter these fields.
const financials={"0101090517":[134.32,127.71,4.94,3.68],"0102020011":[16.25,15.63,0.42,2.57],"0111070010":[17.38,16.94,0.26,1.51],"0117030010":[24.69,23.84,0.74,2.99],"0121050011":[20.85,20.64,0.53,2.53],"0122020517":[8.44,7.58,0.1,1.22],"0131020016":[22.63,21.38,0.9,3.99],"0131060010":[8.27,8.0,0.35,4.2],"0131060029":[38.82,35.57,1.76,4.53],"0132010014":[81.25,76.25,2.33,2.86],"0132110519":[81.25,76.25,2.33,2.86],"0135010016":[13.33,12.67,0.46,3.42],"0136010010":[28.93,27.8,1.06,3.67],"0137170515":[21.05,20.56,0.48,2.26],"0138010027":[18.94,18.16,0.72,3.8],"0140010028":[5.14,4.84,0.02,0.42],"0141010013":[6.39,6.08,0.09,1.37],"0141060513":[20.85,20.64,0.53,2.53],"0141270028":[6.0,5.93,0.18,2.94],"0142030019":[17.67,16.98,0.86,4.85],"0143010011":[20.96,20.49,0.56,2.69],"0143040019":[3.51,3.1,0.01,0.26],"0145010019":[5.14,4.95,-0.15,-2.93],"0146010013":[4.26,4.16,-0.1,-2.31],"0434010518":[37.52,35.21,0.19,0.5],"0501110514":[157.86,155.09,1.88,1.19],"0502030015":[21.33,19.35,0.32,1.52],"0502080015":[31.83,28.69,0.79,2.49],"0512040014":[8.68,8.89,0.13,1.46],"0517050010":[4.53,4.11,0.04,0.8],"0532090029":[29.22,27.33,0.76,2.61],"0536190011":[17.58,16.89,0.26,1.46],"0542020011":[4.48,4.29,0.06,1.4],"0543010019":[2.74,null,0.08,3.05],"0545040515":[7.86,7.42,0.05,0.66],"0601160016":[308.98,289.52,1.14,0.37],"0602030026":[121.44,115.43,3.2,2.64],"0617060018":[211.64,194.25,10.03,4.74],"0622020017":[23.48,23.25,-0.04,-0.18],"0632010014":[14.63,13.69,-0.15,-1.01],"0633030010":[11.43,11.05,-0.07,-0.58],"0634070018":[12.3,12.03,-0.18,-1.43],"0638020014":[12.36,11.57,0.0,0.0],"0640140012":[23.48,23.25,-0.04,-0.18],"0641310018":[12.04,10.81,0.14,1.15],"0643010011":[25.39,19.76,-3.69,-14.52],"0643130018":[25.39,19.76,-3.69,-14.52],"0645030011":[12.71,13.39,-0.14,-1.12],"0646010013":[4.35,4.67,-0.03,-0.77],"0701160518":[11.01,10.72,-0.5,-4.54],"0903150014":[16.86,14.9,0.17,1.01],"0905320023":[44.0,42.13,3.31,7.52],"0922020022":[4.79,4.38,0.09,1.8],"0936050029":[54.55,53.19,2.22,4.07],"0936060016":[89.12,85.3,1.7,1.91],"0937010019":[54.41,52.07,2.06,3.78],"0937050014":[17.47,17.76,0.78,4.46],"0937050032":[3.12,null,0.22,7.09],"0938040012":[12.92,12.78,0.46,3.53],"0942020019":[7.93,7.3,0.57,7.2],"1101100011":[185.88,178.97,5.55,2.99],"1101150011":[93.11,89.68,2.67,2.87],"1101160017":[91.42,91.84,3.22,3.52],"1105040016":[15.38,14.71,-0.09,-0.59],"1107120017":[32.16,34.11,0.71,2.2],"1107320017":[19.37,16.61,1.01,5.2],"1107350015":[10.38,10.29,-0.36,-3.47],"1111060015":[70.91,69.31,-1.96,-2.76],"1112010519":[50.31,48.67,6.1,12.13],"1112010537":[14.61,12.45,0.05,0.36],"1121010018":[28.87,28.36,1.44,4.98],"1122010012":[89.54,87.2,6.61,7.38],"1122010021":[39.0,37.72,2.02,5.18],"1131010011":[149.22,145.91,5.62,3.77],"1131050515":[74.08,69.03,1.6,2.16],"1131090019":[40.25,39.3,-1.07,-2.66],"1131130018":[50.41,47.25,-0.04,-0.07],"1132070011":[362.64,350.22,4.44,1.22],"1132071036":[48.11,44.82,6.79,14.11],"1134020019":[51.54,47.09,0.04,0.07],"1134020028":[24.1,25.04,0.25,1.03],"1135050020":[29.18,27.01,2.26,7.75],"1136090519":[59.67,58.15,0.62,1.05],"1136200015":[26.4,25.89,-0.21,-0.81],"1137010024":[160.92,147.93,4.65,2.89],"1137010051":[9.97,8.65,0.7,6.99],"1137020511":[35.32,34.69,0.15,0.43],"1137020520":[23.71,21.85,2.11,8.91],"1137050019":[43.27,40.02,4.63,10.71],"1137080017":[14.05,13.27,0.77,5.47],"1138010019":[8.23,7.38,0.33,4.06],"1138020015":[13.94,14.12,-0.95,-6.78],"1139010013":[3.79,3.51,0.1,2.7],"1139030015":[16.22,16.43,0.64,3.97],"1139040011":[18.34,17.02,1.73,9.43],"1139130010":[8.96,8.98,0.03,0.32],"1140010510":[90.88,88.13,0.24,0.27],"1140030012":[55.58,55.09,-2.83,-5.1],"1141090512":[57.97,56.85,2.55,4.4],"1141310019":[124.93,121.61,1.76,1.41],"1142010518":[14.64,13.52,0.41,2.8],"1142100017":[224.68,219.65,7.21,3.21],"1142120001":[70.11,75.03,-3.22,-4.59],"1143010012":[39.52,37.07,0.85,2.16],"1145010010":[83.96,81.34,-1.35,-1.6],"1145010038":[29.72,30.19,-0.79,-2.64],"1145030012":[3.24,3.08,-0.24,-7.46],"1145060029":[2.44,2.67,-0.6,-24.38],"1146010014":[36.46,34.48,3.14,8.62],"1146010032":[11.38,10.58,-0.09,-0.81],"1146030516":[2.7,2.53,-0.02,-0.65],"1231030015":[20.49,19.61,0.69,3.39],"1231050017":[54.4,53.25,1.82,3.34],"1301110511":[5.89,6.24,0.47,8.05],"1301170017":[97.09,95.52,5.31,5.47],"1301200010":[68.45,67.65,2.22,3.24],"1302050014":[168.39,161.19,13.36,7.94],"1303180011":[42.06,37.5,6.52,15.5],"1305370013":[46.04,44.28,4.45,9.66],"1307020025":[5.07,null,-6.76,-133.27],"1317020519":[5.07,4.88,0.93,18.41],"1317040011":[113.04,108.9,9.35,8.28],"1317040039":[5.66,5.4,0.89,15.69],"1317050017":[266.9,257.53,17.8,6.67],"1333050017":[43.67,41.42,3.38,7.74],"1339060017":[19.55,19.78,2.06,10.54],"1401190039":[3.51,3.15,-0.28,-8.02],"1502040021":[11.22,11.35,0.15,1.34],"1507300077":[9.76,7.29,0.16,1.66],"1532010120":[3.23,3.17,0.44,13.58],"1532040039":[9.95,9.57,0.26,2.58],"1532100049":[50.03,48.89,3.75,7.5],"1536100081":[7.24,6.86,0.06,0.81],"1538041209":[3.99,3.85,-0.02,-0.43]};
let reportPage=0,reportRows=[],reportSelection='';
const batchSize=10;
function resetReports(code=''){
 reportSelection=code;
 opt($('rfArea'),[ref,...names],ref);
 $('rfType').value='all';$('rfState').value='any';$('rfText').value=code;
 reportPage=0;
}
function renderReports(){
 const first=reportPage*batchSize,items=reportRows.slice(first,first+batchSize);
 $('rfBody').innerHTML=items.map(r=>{
  const [rev,prior,net,rate]=financials[r.code]||[];
  const name=`<th scope="row"><a href="?scope=${scope}&amp;report=${r.code}#reports">${esc(r.name)}</a><small>${esc(r.county+r.town)} · ${esc(r.code)}</small></th>`;
  const money=v=>v!=null?fmt(v,2)+' 億元':'未列';
  const growth=prior>0?(rev/prior-1)*100:null;
  const cells=rev==null?`<td class="reportMissing" colspan="5">未配對到財報，${r.type==='clinic'?'診所實收':'全院收入'}未知</td>`:
   `<td data-col="2024 全院醫務收入"><b>${money(rev)}</b></td><td data-col="2023 全院醫務收入">${money(prior)}</td><td data-col="收入年增率">${growth==null?'無法比較':fmt(growth,1)+'%'}</td><td data-col="2024 醫務本業損益">${money(net)}</td><td data-col="2024 醫務利益率">${rate==null?'未列':fmt(rate,2)+'%'}</td>`;
  return '<tr>'+name+cells+'</tr>';
 }).join('')||'<tr><td colspan="6" class="reportMissing">查無符合條件的院所，請更換關鍵字或清除篩選。</td></tr>';
 $('rfPrev').disabled=!first;$('rfNext').disabled=first+batchSize>=reportRows.length;
 $('rfPage').textContent=reportRows.length?`${reportPage+1} / ${Math.ceil(reportRows.length/batchSize)} 頁`:'0 筆';
}
function filterReports(){
 if(tab!=='reports'||!window.tcmPlaces)return;
 const region=$('rfArea').value,category=$('rfType').value,match=$('rfState').value;
 const terms=normalize($('rfText').value);
 reportRows=window.tcmPlaces.records.filter(r=>
   (tc()?r.county==='臺中市'&&(region===ref||r.town===region):region===ref||r.county===region)
   &&(category==='all'||r.type===category)
   &&(match==='any'||!!financials[r.code]===(match==='found'))
   &&(!terms||normalize(r.name+r.county+r.town+r.code).includes(terms))
 ).sort((l,r)=>Number(!!financials[r.code])-Number(!!financials[l.code]));
 reportSelection=reportRows.length===1&&reportRows[0].code===terms?terms:'';
 const found=reportRows.filter(r=>financials[r.code]).length;
 $('rfCount').textContent=region+' · 符合 '+fmt(reportRows.length)+' 家，'+fmt(found)+' 家有全院財報';
 $('reportExport').disabled=reportRows.length===0;
 reportPage=0;renderReports();sync();
}
async function openReports(){
 try{
  if(!loading)loading=Promise.all([load('../accessibility/vendor/leaflet.js'),load('providers.js?v='+data.version)]);
  await loading;filterReports()
 }catch{loading=null;$('rfCount').textContent='名冊載入失敗，請重新整理。'}
}
for(const id of ['rfArea','rfType','rfState'])$(id).onchange=filterReports;
$('rfText').oninput=filterReports;
$('rfAll').onclick=()=>{resetReports();filterReports()};
$('rfPrev').onclick=()=>{reportPage--;renderReports();$('rfCount').scrollIntoView({block:'start'})};
$('rfNext').onclick=()=>{reportPage++;renderReports();$('rfCount').scrollIntoView({block:'start'})};
$('reportExport').onclick=()=>{
 const table=[['醫事機構代碼','院所名稱','縣市','行政區','機構','2024全院醫務收入_億元','2023全院醫務收入_億元','全院醫務收入年增率_pct','2024全院醫務本業損益_億元','2024全院醫務利益率_pct','資料範圍','來源']];
 for(const r of reportRows){
  const [rev,prior,net,rate]=financials[r.code]||[];
  table.push([r.code,r.name,r.county,r.town,kindName(r),rev,prior,prior>0?((rev/prior-1)*100).toFixed(1):null,net,rate,rev==null?'未配對，未知':'全院合計，無中醫科別明細','https://med.nhi.gov.tw/rgfe0000/RGFE0030S01.aspx'])
 }
 const quote=v=>{let t=String(v??'');if(typeof v==='string'&&/^[+=@\-\t\r]/.test(t)&&!/^-\d+\.\d+$/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'};
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\uFEFF'+table.map(t=>t.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 link.download='中醫院所-2024全院財報範圍.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
};

const anchor=location.hash;
setup(new URLSearchParams(location.search));

if(anchor==='#sources'){$('sources').open=true;requestAnimationFrame(()=>$('sources').scrollIntoView())}
else if(anchor&&anchor!=='#compare')requestAnimationFrame(()=>document.querySelector('.tabs').scrollIntoView());
})();
