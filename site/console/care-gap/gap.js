/* Public area statistics only. Map state has no personal address, search or GPS. */
(() => {
'use strict';
const $=id=>document.getElementById(id), many=sel=>Array.from(document.querySelectorAll(sel));
const html=x=>String(x??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const valid=n=>Number.isFinite(n)&&n>=0, fmt=(n,d=0)=>Number.isFinite(n)?n.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}):'未列';
const signed=n=>Number.isFinite(n)?(Math.abs(n)<0.05?'約 0':(n>0?'+':'−')+fmt(Math.abs(n),1))+'%':'未列';
const tone=n=>!Number.isFinite(n)||!n?'':n<0?'less':'more';
const pressed=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
const groups=(data,key)=>many('[data-'+data+']').forEach(b=>pressed(b,b.dataset[data]===key));
const types={hospital:'醫院',clinic:'診所／基層門診',health_center:'方案衛生所'};
const defaults={taiwan:['臺中市','臺北市'],taichung:['西屯區','北屯區']};
/* ATLAS_GUIDE_20261229 */
const gdAreas={"taiwan":{"新北市":[1970.6209790892544,2052.5667],"臺北市":[8975.38518254435,271.7997],"桃園市":[1928.9064125265982,1220.954],"臺中市":[1295.078398235078,2214.8968],"臺南市":[845.241886136086,2191.6531],"高雄市":[920.8780827733916,2952.1226],"基隆市":[2710.447284513505,132.7589],"新竹市":[4375.694893838464,104.1526],"嘉義市":[4358.007250239898,60.0256],"新竹縣":[418.3674691701489,1427.5369],"苗栗縣":[291.80225904869536,1820.3149],"彰化縣":[1126.4059062021825,1074.396],"南投縣":[113.93846147851811,4106.436],"雲林縣":[504.3171360872045,1290.8326],"嘉義縣":[248.56686152352495,1903.6367],"屏東縣":[281.833086702001,2775.6003],"宜蘭縣":[209.61501150550998,2143.6251],"花蓮縣":[67.58175967643062,4628.5714],"臺東縣":[59.26174409201774,3515.2526],"澎湖縣":[841.1835972509165,126.8641],"金門縣":[918.6118584164161,151.656],"連江縣":[472.9513888888889,28.8]},"taichung":{"豐原區":[3927.958333839187,41.1845],"東勢區":[395.95763437288394,117.4065],"大甲區":[1249.2993752477819,58.5192],"清水區":[1412.4782416952232,64.1709],"沙鹿區":[2506.6237605164556,40.4604],"梧棲區":[3955.760046733193,16.6049],"后里區":[894.9865889430458,58.9439],"神岡區":[1805.4473597854158,35.0445],"潭子區":[4228.830508671281,25.8497],"大雅區":[2923.1215424440543,32.4109],"新社區":[327.76676141064985,68.8874],"石岡區":[750.5559979132918,18.2105],"外埔區":[726.7878490635442,42.4099],"大安區":[638.1068802568922,27.4045],"烏日區":[1894.9754856784753,43.4032],"大肚區":[1493.281516874581,37.0024],"龍井區":[2083.222697481709,38.0377],"霧峰區":[638.5434435280526,98.0779],"太平區":[1669.0725175635398,120.7473],"大里區":[7310.412179056511,28.8758],"和平區":[10.087498863000414,1037.8192],"中區":[20480.51800522549,0.8803],"東區":[8372.731678423348,9.2855],"西區":[19860.45370078188,5.7042],"南區":[18840.986182288074,6.8101],"北區":[20689.71978782288,6.9376],"西屯區":[5974.196106578462,39.8467],"南屯區":[5953.8739130712975,31.2578],"北屯區":[5058.4497810326075,62.7034]}};
const params=new URLSearchParams(location.search);
const from=(k,set,fallback)=>set.includes(params.get(k))?params.get(k):fallback;
const state={scope:from('scope',Object.keys(defaults),'taichung'),mode:from('mode',['pop','visit'],'visit'),
  a:params.get('a'),b:params.get('b'),base:from('base',['street','photo','plain'],'plain'),pair:params.get('view')==='pair',
  target:from('target',['a','b'],'a'),forest:params.get('forest')==='1',
  opacity:params.has('opacity')&&/^(100|[1-9]?[05])$/.test(params.get('opacity'))?Number(params.get('opacity')):90,
  visible:new Set(params.has('types')?Object.keys(types).filter(t=>params.get('types').split(',').includes(t)):[]),
  crude:params.get('careRate')==='crude',below:params.get('below')==='1',order:from('order',['ratio','older','demand','located','death','main'],'ratio')};
if(state.pair&&!params.has('types'))state.visible=new Set(Object.keys(types));
let context,ref,layerSource,landTiles,dualLand;
state.land=from('land',['none','ROAD','LUIMAP03','LUIMAP06','LUIMAP07','SCHOOL'],'none');
state.lens=from('lens',['gap','env','reach'],'gap');
state.split=params.has('split')?params.get('split')==='1':state.lens==='env';
state.year=from('year',['2023','2024','2025'],'2025');
state.primary=params.get('primary')||(state.lens==='env'?'wood':'gap');
state.secondary=params.get('secondary')||'dm';
state.higher=params.get('higher')==='1';state.aged=params.get('aged')==='1';
state.tool=from('tool',['radius','box','polygon'],'radius');
state.radius=Number(from('radius',['500','1000','3000','5000'],'1000'));
const cache=new Map(),pairs={},country=()=>state.scope==='taiwan',level=()=>country()?'縣市':'行政區';
const unit=()=>state.mode==='visit'?'每千名糖尿病就醫者':'每萬名居民';
const val=r=>state.mode==='visit'?r.visitPatients:r.population2025;
const rate=(n,d)=>valid(n)&&valid(d)&&d>0?n/d*(state.mode==='visit'?1000:10000):null;
const total=(rows,key)=>rows.every(r=>valid(r[key]))?rows.reduce((sum,r)=>sum+r[key],0):null;
const distanceLink=()=>country()?'../accessibility/taiwan/':'../accessibility/';
const query=(url,obj)=>url+'?'+new URLSearchParams(obj);
const coord=f=>f.lat+','+f.lon;
const selected=()=>[byName.get(state.a),byName.get(state.b)];
const mortality=r=>r.deathStatus==='suppressed'?'隱匿':r.deathStatus==='reported'?fmt(state.crude?r.deathCrude:r.deathAsmr,2):'未列';
const unlocated=r=>r.careInstitutions-r.locatedCount;
let rows,byName,features,facilities,selectedSites,base,available,version=0,timer,limit=8;
let map,polygons,markers,tiles,forest,labels,paths,resizeObserver,focusedPoint;
function toast(message){
  $('toast').textContent=message;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500);
}
function sync(){
  const url=new URL(location.href);
  url.search=new URLSearchParams({scope:state.scope,a:state.a,b:state.b,mode:state.mode,view:state.pair?'pair':'all',base:state.base,
    types:[...state.visible].join(','),opacity:state.opacity,forest:state.forest?1:0,target:state.target,
    careRate:state.crude?'crude':'asmr',below:state.below?1:0,order:state.order,
    land:state.land,lens:state.lens,year:state.year,primary:state.primary,secondary:state.secondary,split:split()?1:0,
    higher:state.higher?1:0,aged:state.aged?1:0,...(reach()?{tool:state.tool,radius:state.radius}:{})});
  url.hash='';history.replaceState(null,'',url);
  const compare={a:state.a,b:state.b,careRate:state.crude?'crude':'asmr'};
  const path='../'+state.scope+'/';
  $('return').href=query(path,compare)+'#diabetesCare';
  const gd=new URLSearchParams({scope:state.scope,a:state.a,b:state.b,q:state.primary==='populationDensity'?(state.secondary==='dm'&&split()&&state.year==='2025'&&!state.crude?'paired':'density'):'gap'});
  $('gapGuide').href='../guide/?'+gd+'#maps';
  $('gapAI').href='../guide/?'+gd+'#ai';
  $('gapTCM').href=query('../tcm/',{scope:state.scope,a:state.a,b:state.b,metric:({tcmPeople:'people',tcmDm:'td',tcmRate:'docRate',tcmSites:'sites',tcmDocs:'doctors',tcmUse:'rate',allDm25:'dm'})[state.primary]||(country()?'people':'docRate')});
  const siting=$('sitingEntry');
  if(siting)siting.href=query('siting/',{scope:state.scope,mode:state.mode,lens:state.lens,...(country()?{}:compare)});
  $('return').textContent=(country()?'雙縣市':'雙區')+'健康比較 ↗';
  $('green').href=query(path,compare)+'#parks';
  $('nearby').href=query(distanceLink(),country()?{county:state.a,compareA:state.a,compareB:state.b,compareRate:compare.careRate}:{district:state.a})+'#explore';
  $('nearby').textContent='A 區附近院所 ↗';
  $('network').href=query('../endocrinology/',{scope:state.scope,care:'nhi'});
  $('definitions').href=path+'care-outcomes.json';
  return url.href;
}
async function get(path){
  const response=await fetch(path);
  if(!response.ok)throw Error('讀取資料失敗');
  return response.json();
}
async function load(scope){
  const v=++version;state.scope=scope;clearShape();
  if(map){map.closePopup();paths=null;}
  groups('scope',scope);$('share').disabled=$('print').disabled=true;
  $('loading').textContent='正在載入'+(country()?'全國':'臺中')+'的行政區與方案名單…';
  $('loading').hidden=false;$('workspace').hidden=true;
  $('example').textContent='';
  try{
    if(!cache.has(scope)){
      const path=distanceLink(),kind=country()?'counties':'districts';
      const [data,geometry,layerData]=await Promise.all([get(path+'data.json'+(country()?'?v=geo-rev2':'')),get(path+kind+'.geojson'+(country()?'?v=geo-rev2':'')),layerSource||get('layers.json?v=plan-1217a')]);
      layerSource=layerData;
      const ctx=layerData[scope],summary=data[kind][kind==='counties'?'全國':'臺中市'];
      if(!valid(summary.deathAsmr)||!valid(summary.olderPct))throw Error('缺參照率');
      const field=kind==='counties'?'county':'district';
      const list=geometry.features.map(f=>{
        const name=f.properties[field],r=data[kind][name];
        if(!r||!valid(r.careInstitutions)||!valid(r.locatedCount))throw Error('行政區欄位缺漏');
        const ext=ctx.places[name],q=ext.history['2025'].dm;
        if(q.asmr!==r.deathAsmr||q.status!==r.deathStatus)throw Error('版本不同，請重新整理');
        return {...r,...ext,name};
      });
      const fs=data.facilities.map(f=>({...f,region:f[field]}));
      if((country()&&(data.metadata?.locatedCount!==1987||data.metadata?.addressReview?.added!==179))||list.length!==(kind==='counties'?22:29)||new Set(list.map(r=>r.name)).size!==list.length||
        new Set(fs.map(f=>f.code)).size!==fs.length||fs.some(f=>!(f.type in types)||f.located&&(!valid(f.lat)||!valid(f.lon)))||
        total(list,'careInstitutions')!==fs.length||list.some(r=>{
          const sites=fs.filter(f=>f.region===r.name);
          return sites.length!==r.careInstitutions||sites.filter(f=>f.located).length!==r.locatedCount;
        }))throw Error('方案家數與點位未通過核對');
      cache.set(scope,{list,features:geometry,fs,ctx,summary});
    }
    if(v!==version)return;
    const data=cache.get(scope);rows=data.list;ref=data.summary;context=data.ctx;features=data.features;facilities=data.fs;
    byName=new Map(rows.map(r=>[r.name,r]));
    for(const [i,slot] of ['a','b'].entries()){
      if(!byName.has(state[slot]))state[slot]=defaults[scope][i];
      $(slot).replaceChildren(...rows.map(r=>new Option(r.name,r.name)));
    }
    if(state.a===state.b)state.b=defaults[scope].find(k=>k!==state.a);
    $('loading').hidden=true;$('workspace').hidden=false;
    $('below').checked=state.below;$('order').value=state.order;
    if(!map)initMap();
    map.invalidateSize({pan:false});
    compute();render(true);
    $('share').disabled=$('print').disabled=false;
  }catch(err){
    if(v!==version)return;
    console.error(err);
    $('workspace').hidden=true;$('loading').hidden=false;
    $('loading').innerHTML='地圖資料無法完整載入，暫停顯示比較結果。 <button id="retry">重新載入</button> <a href="../'+scope+'/#diabetesCare">回照護比較</a>';
    $('retry').onclick=()=>load(scope);
  }
}
function compute(){
  const denom=state.mode==='visit'?'visitPatients':'population2025';
  const eligible=rows.filter(r=>valid(val(r))&&val(r)>0);
  const n=total(eligible,'careInstitutions'),d=total(eligible,denom);
  base=rate(n,d);
  for(const r of rows){
    r.ratio=rate(r.careInstitutions,val(r));
    r.delta=valid(r.ratio)&&base>0?(r.ratio/base-1)*100:null;
  }
  available=rows.filter(r=>valid(r.ratio));
  $('period').textContent='2026-11-29 健保方案名冊 × '+(state.mode==='visit'?'2024 年糖尿病就醫人數':'2025 年底戶籍人口');
  $('baseLabel').textContent=(country()?'22 縣市':'臺中 29 區')+'基準';
  $('baseValue').textContent=fmt(base,3);$('baseNote').textContent=state.mode==='visit'?'／千名就醫者':'／萬名居民';
  $('lowCount').textContent=rows.filter(r=>r.delta<0).length;
  $('lowLabel').textContent='/ '+available.length+' '+(country()?'縣市':'區');
  $('example').textContent='本頁基準取 '+eligible.length+' 個'+level()+'合計，'+fmt(n)+' 家方案院所對應 '+fmt(d)+' 名'+(state.mode==='visit'?'糖尿病就醫者':'居民')+'，換算'+unit()+'有 '+fmt(base,3)+' 家。';
  $('rankHeading').textContent=country()?'全國 22 縣市':'臺中 29 行政區';
  $('rankDesc').textContent=unit()+'的方案院所數 · 較基準低的區域可優先查核。';
  groups('mode',state.mode);
}
const envList=['wood','pm25','income','overweight','exercise','parks','tax','station'];
const deathKeys=['dm','kidney','heart','stroke'];
const tcmStats={"taiwan":{"全國":{"tcmRate":3.534037233661752,"tcmPeople":6281448,"tcmUse":26.901649513,"tcmDm":123688,"tcmSites":4241,"tcmDocs":8234,"allDm25":2679529},"新北市":{"tcmRate":2.810995070004161,"tcmPeople":1004351,"tcmUse":24.823822343,"tcmDm":12770,"tcmSites":582,"tcmDocs":1137,"allDm25":447841},"臺北市":{"tcmRate":4.939522616659842,"tcmPeople":592987,"tcmUse":24.054433171,"tcmDm":8620,"tcmSites":578,"tcmDocs":1205,"allDm25":242210},"桃園市":{"tcmRate":2.84488256579534,"tcmPeople":565248,"tcmUse":24.085113962,"tcmDm":8908,"tcmSites":304,"tcmDocs":670,"allDm25":241239},"臺中市":{"tcmRate":5.769636373461067,"tcmPeople":969472,"tcmUse":33.843980851,"tcmDm":21667,"tcmSites":822,"tcmDocs":1655,"allDm25":299867},"臺南市":{"tcmRate":3.670760824560845,"tcmPeople":515785,"tcmUse":27.796669907,"tcmDm":11004,"tcmSites":373,"tcmDocs":680,"allDm25":232361},"高雄市":{"tcmRate":3.7556854861699915,"tcmPeople":756502,"tcmUse":27.761760321999997,"tcmDm":16573,"tcmSites":521,"tcmDocs":1021,"allDm25":334098},"基隆市":{"tcmRate":2.445558532220234,"tcmPeople":86876,"tcmUse":24.089496823,"tcmDm":1481,"tcmSites":45,"tcmDocs":88,"allDm25":46599},"新竹市":{"tcmRate":3.071926975907316,"tcmPeople":109787,"tcmUse":24.050200333,"tcmDm":1852,"tcmSites":81,"tcmDocs":140,"allDm25":41411},"嘉義市":{"tcmRate":4.931343466161045,"tcmPeople":74975,"tcmUse":28.629033028000002,"tcmDm":1760,"tcmSites":75,"tcmDocs":129,"allDm25":31842},"新竹縣":{"tcmRate":2.394367376325902,"tcmPeople":142981,"tcmUse":23.992596545,"tcmDm":2363,"tcmSites":79,"tcmDocs":143,"allDm25":54733},"苗栗縣":{"tcmRate":2.4097655749926576,"tcmPeople":139018,"tcmUse":26.130564479,"tcmDm":3774,"tcmSites":67,"tcmDocs":128,"allDm25":64122},"彰化縣":{"tcmRate":3.3548007529296666,"tcmPeople":374855,"tcmUse":30.77777609,"tcmDm":9279,"tcmSites":238,"tcmDocs":406,"allDm25":145699},"南投縣":{"tcmRate":2.992213832149628,"tcmPeople":146923,"tcmUse":31.254227913999998,"tcmDm":3954,"tcmSites":87,"tcmDocs":140,"allDm25":62247},"雲林縣":{"tcmRate":2.565327524735441,"tcmPeople":179359,"tcmUse":27.395266287,"tcmDm":4368,"tcmSites":96,"tcmDocs":167,"allDm25":90821},"嘉義縣":{"tcmRate":1.8597534558657258,"tcmPeople":120770,"tcmUse":25.372728256,"tcmDm":2944,"tcmSites":45,"tcmDocs":88,"allDm25":70294},"屏東縣":{"tcmRate":2.2115522284264997,"tcmPeople":196344,"tcmUse":24.988180045,"tcmDm":4720,"tcmSites":92,"tcmDocs":173,"allDm25":109017},"宜蘭縣":{"tcmRate":1.891680168070219,"tcmPeople":106459,"tcmUse":23.695784755000002,"tcmDm":1537,"tcmSites":58,"tcmDocs":85,"allDm25":58847},"花蓮縣":{"tcmRate":3.356702375586224,"tcmPeople":84749,"tcmUse":26.982350628,"tcmDm":3000,"tcmSites":52,"tcmDocs":105,"allDm25":43537},"臺東縣":{"tcmRate":2.9281874039938556,"tcmPeople":50829,"tcmUse":24.288775956000002,"tcmDm":1977,"tcmSites":32,"tcmDocs":61,"allDm25":30576},"澎湖縣":{"tcmRate":0.46853330334720195,"tcmPeople":22144,"tcmUse":20.635830340000002,"tcmDm":403,"tcmSites":6,"tcmDocs":5,"allDm25":14121},"金門縣":{"tcmRate":0.5742464809457839,"tcmPeople":34914,"tcmUse":24.681705395,"tcmDm":642,"tcmSites":8,"tcmDocs":8,"allDm25":15550},"連江縣":{"tcmRate":0.0,"tcmPeople":2740,"tcmUse":19.875956621,"tcmDm":43,"tcmSites":0,"tcmDocs":0,"allDm25":1318}},"taichung":{"臺中市":{"tcmRate":5.769636373461067,"tcmPeople":969472,"tcmUse":33.843980851,"tcmDm":21667,"tcmSites":822,"tcmDocs":1655,"allDm25":299867},"豐原區":{"tcmRate":5.748867225893393,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":53,"tcmDocs":93,"allDm25":17075},"東勢區":{"tcmRate":4.087076234727242,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":9,"tcmDocs":19,"allDm25":6870},"大甲區":{"tcmRate":3.6931662745527167,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":16,"tcmDocs":27,"allDm25":8896},"清水區":{"tcmRate":2.64783759929391,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":11,"tcmDocs":24,"allDm25":10892},"沙鹿區":{"tcmRate":4.930042694169732,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":13,"tcmDocs":50,"allDm25":10307},"梧棲區":{"tcmRate":2.740351678465403,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":8,"tcmDocs":18,"allDm25":7742},"后里區":{"tcmRate":3.0329453690715398,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":7,"tcmDocs":16,"allDm25":6251},"神岡區":{"tcmRate":3.7932069984669123,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":12,"tcmDocs":24,"allDm25":7296},"潭子區":{"tcmRate":7.6842856358746365,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":27,"tcmDocs":84,"allDm25":11125},"大雅區":{"tcmRate":3.905384152584414,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":17,"tcmDocs":37,"allDm25":9519},"新社區":{"tcmRate":1.3286682315425837,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":4,"tcmDocs":3,"allDm25":3177},"石岡區":{"tcmRate":0.7316359379572724,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":1,"tcmDocs":1,"allDm25":1986},"外埔區":{"tcmRate":0.32443305323946403,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":1,"tcmDocs":1,"allDm25":3900},"大安區":{"tcmRate":0.0,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":0,"tcmDocs":0,"allDm25":2501},"烏日區":{"tcmRate":3.525921602956911,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":19,"tcmDocs":29,"allDm25":8488},"大肚區":{"tcmRate":1.809790969143064,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":8,"tcmDocs":10,"allDm25":6798},"龍井區":{"tcmRate":1.1357756716851124,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":6,"tcmDocs":9,"allDm25":8394},"霧峰區":{"tcmRate":3.99188848260335,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":14,"tcmDocs":25,"allDm25":8229},"太平區":{"tcmRate":4.713798031120991,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":54,"tcmDocs":95,"allDm25":22021},"大里區":{"tcmRate":4.879342851999583,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":61,"tcmDocs":103,"allDm25":23811},"和平區":{"tcmRate":0.0,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":0,"tcmDocs":0,"allDm25":1622},"中區":{"tcmRate":9.983914803927007,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":8,"tcmDocs":18,"allDm25":1966},"東區":{"tcmRate":7.203035564988102,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":32,"tcmDocs":56,"allDm25":8466},"西區":{"tcmRate":10.94555469246522,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":65,"tcmDocs":124,"allDm25":10919},"南區":{"tcmRate":6.079074733650796,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":40,"tcmDocs":78,"allDm25":11869},"北區":{"tcmRate":15.187721632749744,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":66,"tcmDocs":218,"allDm25":15205},"西屯區":{"tcmRate":7.141296859509687,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":75,"tcmDocs":170,"allDm25":21204},"南屯區":{"tcmRate":7.039037102710835,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":80,"tcmDocs":131,"allDm25":15069},"北屯區":{"tcmRate":6.053306934189203,"tcmPeople":null,"tcmUse":null,"tcmDm":null,"tcmSites":115,"tcmDocs":192,"allDm25":28269}}};
const extras={tcmRate:['每萬人口中醫師','人／萬人',2,'2025 年底'],tcmPeople:['全部中醫就診人數','人',0,'2025 戶籍地'],tcmUse:['中醫就診率','%',2,'2025 年中人口'],tcmDm:['中醫申報含糖尿病人數','人',0,'2025 含次診斷'],tcmDocs:['執業中醫師','人',0,'2025 年底'],tcmSites:['中醫特約院所','筆',0,'2026-12-29 特約代碼'],allDm25:['糖尿病就醫人數（全醫療別）','人',0,'2025 戶籍地'],populationDensity:['人口密度','人／平方公里',2,'2025 年底'],wood:['森林利用土地占比','%',2,'2024–25 版'],pm25:['PM2.5 年平均','μg/m³',1,'2025'],income:['每戶可支配所得中位數','元／戶',0,'2025'],overweight:['過重或肥胖','%',1,'2025 · 13 歲以上自陳'],exercise:['規律運動','%',1,'2025 · 13 歲以上'],parks:['每人公園與綠地','m²／人',2,'2026 清冊 ÷ 2025 人口'],tax:['綜所稅申報所得中位數','千元',0,'2023'],station:['PM2.5 測站年均','μg/m³',1,'2025 · 5 站']};
const unavailable={suppressed:'隱匿',not_listed:'未列',no_station:'無測站',review:'待核',outside_survey:'未調查',source_conflict:'原表矛盾'};
const reach=()=>state.lens==='reach',split=()=>state.split&&!reach();
const when=()=>state.year+' '+(state.crude?'粗死亡率':'標準化死亡率');
const envKeys=()=>country()?['wood','pm25','income','overweight','exercise']:['wood','parks','station','tax'];
const keys=()=>['gap','visits','older','populationDensity',...deathKeys,...envKeys(),...(country()?["tcmPeople","tcmUse","tcmDm"]:[]),"tcmRate","tcmDocs","tcmSites","allDm25"];
const isRate=k=>deathKeys.includes(k);
const compared=()=>[...new Set([state.primary,...(split()?[state.secondary]:[])])];
const gapLabel=()=>state.mode==='visit'?'家／千名就醫者':'家／萬名居民';
function meta(k){
 if(k==='gap')return ['院所密度相對差異','%',1,unit()+' · 基準 '+fmt(base,3)+' 家'];
 if(k==='visits')return ['糖尿病就醫人數','人',0,'2024 · 戶籍地'];
 if(k==='older')return ['65 歲以上占比','%',2,'2025 年底'];
 if(isRate(k))return [{dm:'糖尿病',heart:'心臟疾病',kidney:'腎臟病',stroke:'腦血管疾病'}[k]+'死亡率','／10 萬人',2,state.year+' · '+(state.crude?'粗率':'WHO 2000 標準化')];
 return extras[k];
}
function value(r,k){
 if(k.startsWith('tcm')||k==='allDm25')return tcmStats[state.scope][r.name]?.[k]??null;
 if(k==='gap')return r.delta;
 if(k==='visits')return r.visitPatients;
 if(k==='older')return r.olderPct;
 if(k==='populationDensity')return gdAreas[state.scope][r.name][0];
 if(isRate(k))return r.history[state.year][k][state.crude?'crude':'asmr'];
 return r.env[k]?.v??null;
}
function flag(r,k){
 return isRate(k)?r.history[state.year][k].status:r.env[k]?.s||(Number.isFinite(value(r,k))?'reported':'not_listed');
}
function label(r,k){
 const n=value(r,k),[,u,d]=meta(k);
 if(!Number.isFinite(n))return unavailable[flag(r,k)]||'未列';
 return k==='gap'?signed(n):fmt(n,d)+(u==='%'?'%':'');
}
function column(k){const [t,u,,date]=meta(k);return t+'（'+date+'，'+u+'）'}
function three(r){
 if(!Number.isFinite(r.delta)||!valid(r.olderPct)||!valid(r.deathAsmr))return null;
 return r.delta<0&&r.deathAsmr>ref.deathAsmr&&r.olderPct>ref.olderPct;
}
function match(r){
 return (!state.below||r.delta<0)&&(!state.higher||valid(r.deathAsmr)&&r.deathAsmr>ref.deathAsmr)&&(!state.aged||valid(r.olderPct)&&r.olderPct>ref.olderPct);
}
const tests=['below','higher','aged'];
function filterName(){
 return tests.filter(k=>state[k]).map(k=>({below:'院所密度較低',higher:'糖尿病標準化死亡率較高',aged:'高齡占比較高'})[k]).join('、')||'全部地區';
}
function setFilters(pick){
 for(const k of tests)state[k]=pick==='all3'||pick===k;
 updateFilter();
}
function updateFilter(){
 for(const k of tests)$(k).checked=!!state[k];
 const act=tests.every(k=>state[k])?'all3':!state.higher&&!state.aged?state.below?'below':'all':'';
 groups('filter',act);pressed($('triple'),act==='all3');pressed($('low'),act==='below');
 const count=rows.filter(match).length;
 $('matches').textContent='顯示 '+count+' / '+rows.length+' 個'+level();
 const missed=rows.filter(r=>(!state.below||r.delta<0)&&(!state.aged||r.olderPct>ref.olderPct)&&!valid(r.deathAsmr));
 $('excluded').textContent=state.higher&&missed.length?missed.length+' 地死亡率隱匿或未列，無法判定。':'勾選多項時，須同時符合。未符合區域以淡色保留。';
 $('rankDesc').textContent=filterName()+'　·　各項條件依全部地區的基準計算';
 $('order').value=state.order;
 compare();rank();refreshStyle();drawLabels();sync();
}
function filterRows(){
 for(const k of tests)state[k]=$(k).checked;
 state.order=$('order').value;
 updateFilter();
}
const compareTitle=()=>country()?'全國':'臺中市';
function setupLens(){
 document.body.dataset.lens=state.lens;
 $('regionResults').hidden=reach();$('serviceResults').hidden=!reach();
 $('serviceControls').hidden=!reach();
 $('secondaryView').hidden=!split();$('maps').classList.toggle('dual',split());
 $('year').value=state.year;$('mort').value=state.crude?'crude':'asmr';$('split').checked=split();
 for(const [slot,alt] of [['primary','gap'],['secondary','dm']]){
   if(!keys().includes(state[slot]))state[slot]=slot==='primary'&&state.lens==='env'?'wood':alt;
   if(slot==='secondary'&&state.primary===state.secondary)state.secondary=state.primary==='gap'?'dm':'gap';
   $(slot).replaceChildren(...keys().map(k=>new Option(meta(k)[0],k)));
   $(slot).value=state[slot];
 }
 groups('lens',state.lens);
 $('periodInfo').textContent=reach()?'點選地圖或以方案院所為圓心':state.lens==='env'?'調整兩張地圖的指標，同步縮放比較':'點選地圖或統計表，切換 A、B 兩地';
 $('tripleCount').textContent=rows.filter(r=>three(r)).length;
 $('tripleUnit').textContent='/ '+rows.length+' '+(country()?'縣市':'區');
 $('rules').innerHTML='<b>密度較低，死亡率與高齡占比較高</b><br>2025 '+compareTitle()+'糖尿病標準化死亡率 '+fmt(ref.deathAsmr,2)+'／10 萬人，65 歲以上 '+fmt(ref.olderPct,2)+'%。';
 $('icds').textContent=deathKeys.map(k=>context.diseases[k]+' '+context.icd[k]).join('、')+'。';
 $('mapNote').textContent=reach()?'圈內只計算已定位院所。下方統計表維持行政區口徑。':'灰色為未列、隱匿或不適用。各圖採獨立單位，深淺僅表示數值。';
 $('firstScope').textContent=meta(state.primary)[3]+' · '+meta(state.primary)[1];
 $('secondScope').textContent=meta(state.secondary)[3]+' · '+meta(state.secondary)[1];
 $('sitePick').placeholder='輸入院所名稱或代碼';
 setScales();
}
function getRows(){
 const desc=fn=>(r,s)=>(fn(s)??-Infinity)-(fn(r)??-Infinity);
 const order={ratio:(r,s)=>(r.ratio??Infinity)-(s.ratio??Infinity),demand:desc(r=>r.visitPatients),older:desc(r=>r.olderPct),located:desc(unlocated),death:desc(r=>r.deathAsmr),main:desc(r=>value(r,state.primary))};
 return rows.filter(match).sort(order[state.order]);
}
function asmr(r){return valid(r.deathAsmr)?fmt(r.deathAsmr,2):unavailable[r.deathStatus]||'未列'}
function extraKeys(){return compared().filter(k=>!['gap','visits','older','populationDensity'].includes(k)&&!(k==='dm'&&state.year==='2025'&&!state.crude))}
function rank(){
 const list=getRows(),x=extraKeys();
 $('showing').textContent='顯示 '+list.length+' ／ '+rows.length;
 const heads=[level(),gapLabel(),'相對差異','方案院所','待定位','2024 就醫人數','2025 糖尿病標準化死亡率','2025 高齡占比','2025 人口密度（人/km²）','三項條件',...x.map(k=>column(k)),'加入比較'];
 $('rankHead').innerHTML='<tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr>';
 $('rankRows').innerHTML=list.map(r=>`<tr><th scope="row">${r.name}</th><td><b>${fmt(r.ratio,3)}</b></td><td class="${tone(r.delta)}"><span aria-hidden="true" class="diffbar"><i style="${r.delta<0?'right':'left'}:50%;width:${Math.min(50,Math.abs(r.delta??0))}%"></i></span><span class="delta">${signed(r.delta)}</span></td><td>${r.careInstitutions}</td><td>${unlocated(r)}</td><td>${fmt(r.visitPatients)}</td><td>${asmr(r)}</td><td>${label(r,'older')}</td><td>${label(r,'populationDensity')}</td><td>${threeText(r)}</td>${x.map(k=>'<td>'+label(r,k)+'</td>').join('')}<td>${['a','b'].map(slot=>`<button data-assign="${slot}" data-name="${r.name}" aria-label="將${r.name}設為${slot.toUpperCase()}" aria-pressed="${state[slot]===r.name}">${slot.toUpperCase()}</button>`).join('')}</td></tr>`).join('')||'<tr><td colspan="'+heads.length+'">沒有符合的地區，請調整條件。</td></tr>';
 for(const id of ['xlsx','csv','json'])$(id).disabled=!list.length;
 $('rankRows').closest('.scroll').scrollTop=0;
}
function threeText(r){return three(r)==null?'無法判定':three(r)?'均符合':'未全符合'}
function compare(){
 const two=selected();
 for(const slot of ['a','b'])$(slot).value=state[slot];
 const desc=n=>!Number.isFinite(n)?'無法比較':n===0?'等於基準':Math.abs(n)<0.05?'接近基準':(n<0?'低於':'高於')+'基準 '+fmt(Math.abs(n),1)+'%';
 $('result').innerHTML=`<div class="value-unit">${unit()}的院所數（家）</div><div class="result-values">${two.map(r=>`<div aria-label="${r.name}"><b>${fmt(r.ratio,3)}</b><small class="${tone(r.delta)}">${desc(r.delta)}</small></div>`).join('')}</div>`;
 const items=[
 ['方案院所（家）',r=>fmt(r.careInstitutions)],
 ['2024 就醫人數',r=>fmt(r.visitPatients)],
 ['2025 糖尿病標準化死亡率',asmr],
 ['2025 高齡占比',r=>label(r,'older')],
 ['2025 人口密度（人/km²）',r=>label(r,'populationDensity')],
 ['三項條件',threeText],
 ...extraKeys().map(k=>[meta(k)[0]+' '+meta(k)[3]+' '+meta(k)[1],r=>label(r,k)]),
 ...state.crude&&!extraKeys().includes('dm')?[['2025 糖尿病粗死亡率',r=>valid(r.deathCrude)?fmt(r.deathCrude,2):asmr(r)]]:[],
 ['醫院／診所／衛生所',r=>[r.careHospitals,r.careClinics,r.careHealthCenters].join(' / ')],
 ['已定位／待定位',r=>[r.locatedCount,unlocated(r)].join(' / ')],
 ['2025 年底人口',r=>fmt(r.population2025)],
 ['每萬人口院所',r=>fmt(r.carePer10k,2)]];
 $('comparison').innerHTML=`<table><thead><tr><th>指標</th>${two.map(r=>`<th scope="col">${r.name}</th>`).join('')}</tr></thead><tbody>${items.map(([name,get])=>`<tr><th scope="row">${name}</th>${two.map(r=>`<td>${get(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 $('comparisonNote').textContent=(two.every(match)?'':'保留所選兩地，部分不符合篩選。')+'死亡率為全體人口每十萬人，標準化採 WHO 2000。院所數未反映診次或跨區就醫。';
 const n=selectedSites.filter(f=>f.located),u=new Set(n.map(coord)).size;
 $('mapCaption').textContent=reach()?'服務圈限定目前範圍的已定位方案院所。':`院所按所在地、就醫者按戶籍。兩地共 ${selectedSites.length} 家，已定位 ${n.length} 家（${u} 個位置），待核 ${selectedSites.length-n.length} 家。相對差異只供查核，無法推算實際缺額。`;
 $('dirNote').textContent=state.a+' 與 '+state.b+' · 共 '+selectedSites.length+' 家。名單獨立於圖層與圈選。';
 $('dirArea').options[1].text='A '+state.a;$('dirArea').options[2].text='B '+state.b;
}

function network(f){
  const links=(f.localNetworks||[]).filter(x=>typeof x.url==='string'&&/^https:\/\//.test(x.url));
  return links.map(x=>`<a target="_blank" rel="noopener noreferrer" href="${html(x.url)}">地方共照網${x.year?' '+html(x.year):''} ↗</a>`).join(' ');
}
function directory(reset=true){
  if(reset)limit=8;
  const q=$('query').value.trim().replaceAll('台','臺').toLowerCase(),slot=$('dirArea').value;
  const found=selectedSites.filter(f=>(slot==='all'||f.region===state[slot])&&f.name.replaceAll('台','臺').toLowerCase().includes(q));
  $('hits').textContent=found.length?'符合 '+found.length+' 家':'無符合的院所';
  $('dirList').innerHTML=found.slice(0,limit).map(f=>{
    const s=f.region===state.a?'a':'b';
    return `<li><div><span class="badge ${s}">${s.toUpperCase()}</span> ${f.region}</div><div><b>${html(f.name)}</b><small>${types[f.type]} · ${html(f.address)} · ${html(f.code)}</small></div><div class="dir-action">${network(f)}<a href="west/?report=${html(f.code)}" style="color:#086453;font-weight:650">財報與周邊</a>${f.located?`<button class="outline" data-site="${html(f.code)}">地圖定位</button><button data-center="${html(f.code)}" class="outline">畫服務圈</button>`:'待定位'}</div></li>`;
  }).join('');
  $('more').hidden=found.length<=limit;
}

const palette=[[184,88,44],[232,164,112],[247,238,215],[132,188,170],[20,114,102]];
function color(delta){
  if(!Number.isFinite(delta))return '#a9b1b1';
  const index=Math.max(0,Math.min(4,delta/12.5+2)),i=Math.min(3,Math.floor(index));
  return 'rgb('+palette[i].map((c,k)=>Math.round(c+(palette[i+1][k]-c)*(index-i))).join(',')+')';
}
function initMap(){
  map=L.map('map',{scrollWheelZoom:false,zoomSnap:0.25,zoomDelta:0.75,minZoom:5,maxZoom:19,attributionControl:true,zoomAnimation:false,fadeAnimation:false}).setView([23.8,120.7],7);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  map.attributionControl.addAttribution('<a rel="noopener" href="https://maps.nlsc.gov.tw/S09SOA/homePage.action" target="_blank">內政部國土測繪中心</a>');
  shapeGroup=L.layerGroup().addTo(map);
  map.on('click',e=>choosePoint(e.latlng));
  markers=L.layerGroup().addTo(map);labels=L.layerGroup().addTo(map);
  map.on('moveend',()=>{if(paths)drawLabels()});
  map.on('zoomend',()=>{if(paths){drawSites();drawLabels()}});
  if('ResizeObserver' in window){
    resizeObserver=new ResizeObserver(()=>{
      if($('workspace').hidden)return;
      const size=map.getSize();
      if(size.x===$('map').clientWidth&&size.y===$('map').clientHeight)return;
      map.invalidateSize({pan:false});
      if(split()&&map2)map2.invalidateSize({pan:false});
      if(!focusedPoint&&paths)fit();
    });
    resizeObserver.observe($('map'));
  }
}
function setTiles(){
  const land=state.land==='none'?null:state.land;
  const id={plain:null,photo:'PHOTO2',street:'EMAP'}[state.base];
  $('mapWarning').hidden=true;
  function tile(current,source,z,target=map){
    if(current&&current.name===source)return current;
    if(current)current.remove();
    if(!source)return null;
    const layer=L.tileLayer('https://wmts.nlsc.gov.tw/wmts/'+source+'/default/GoogleMapsCompatible/{z}/{y}/{x}',{
      zIndex:z,maxZoom:19,maxNativeZoom:source.startsWith('LUIMAP')?16:19,opacity:z===2 ? .55 : z===3 ? .76 : 1,
      bounds:[[20,116],[27,124]],noWrap:true,updateWhenIdle:true,keepBuffer:1,referrerPolicy:'no-referrer'});
    layer.name=source;
    layer.on('tileerror',()=>{
      if(!target.hasLayer(layer))return;
      $('mapWarning').textContent='部分外部圖磚無法載入，可切回簡圖並關閉外部圖層。區域數據與院所仍可查閱。';
      $('mapWarning').hidden=false;
    });
    return layer.addTo(target);
  }
  $('land').value=state.land;landTiles=tile(landTiles,land,3);tiles=tile(tiles,id,1);forest=tile(forest,state.forest?'LUIMAP02':null,2);
  if(split()){
   dualLand=tile(dualLand,land,3,map2);dualTiles=tile(dualTiles,id,1,map2);dualForest=tile(dualForest,state.forest?'LUIMAP02':null,2,map2);
  }
  groups('base',state.base);$('forest').checked=state.forest;
}
function featureName(f){return f.properties[country()?'county':'district']}
let map2,secondRegions,map2Labels,dualTiles,dualForest,syncing=false,limits={},shapeGroup;
const sea=['#e9f4ec','#afdaca','#65b5a3','#207e79','#06474c'],iris=['#ede9fc','#c8c1e9','#9696ce','#6267ab','#333f78'];
const tint=k=>isRate(k)||k==='overweight'||k==='pm25'||k==='station'?iris:sea;
function setScales(){
 const shared=split()&&compared().every(isRate);
 for(const [i,k] of [state.primary,state.secondary].entries()){
   const vals=(shared?compared():[k]).flatMap(m=>rows.map(r=>value(r,m))).filter(Number.isFinite);
   const min=Math.min(...vals),max=Math.max(...vals);
   limits[k]=[min,max];
   const gap=k==='gap',ramp=gap?'#b8582c,#e8a470,#f7eed7,#84bcaa,#147266':tint(k).join(',');
   const precision=meta(k)[2];
   $('scale'+(i+1)).innerHTML=vals.length?`<b>${gap?'−25%':fmt(min,precision)}</b><i style="background:linear-gradient(90deg,${ramp})"></i><b>${gap?'+25%':fmt(max,precision)}</b>`:'無可用數值';
 }
}
function shade(k,n){
 if(!Number.isFinite(n))return '#b6c0c4';
 if(k==='gap')return color(n);
 const [min,max]=limits[k];
 return tint(k)[max===min?2:Math.min(4,Math.max(0,Math.floor((n-min)*5/(max-min))))];
}
function style(f,k=state.primary){
 const name=featureName(f),r=byName.get(name),active=!reach()&&(name===state.a||name===state.b);
 const faded=(!reach()&&!match(r))||state.pair&&!active&&!reach();
 return {color:active?(name===state.a?'#a4481f':'#156185'):(state.base==='plain'?'#ffffff':'#54706a'),weight:active?2.8:1.15,opacity:active?1:.86,fillColor:shade(k,value(r,k)),fillOpacity:state.opacity/100*(reach() ? .18 : faded ? .14 : 1),smoothFactor:.55};
}
function tip(r,k){
 return '<b>'+r.name+'</b><br>'+meta(k)[0]+' '+label(r,k)+(k==='gap'||meta(k)[1]==='%'?'':' '+meta(k)[1])+'<br>'+fmt(r.ratio,3)+' '+gapLabel()+'<br>三項條件 '+threeText(r)+(match(r)?'':' · 篩選外');
}
function bindArea(layer,r,second){
 layer.on('mouseover',e=>{
  if(reach()||e.originalEvent?.pointerType==='touch')return;
  layer.bindTooltip(tip(r,second?state.secondary:state.primary),{className:'hover-tip',sticky:true}).openTooltip(e.latlng);
 });
 layer.on('mouseout',()=>layer.unbindTooltip());
 layer.on('click',()=>{layer.unbindTooltip();if(!reach())assign(state.target,r.name,true)});
}
function mirror(a,b){
 if(syncing||!split()||!a||!b||a.getZoom()==null)return;
 syncing=true;
 try{b.setView(a.getCenter(),a.getZoom(),{animate:false})}finally{syncing=false}
}
function setupSecond(){
 if(secondRegions){secondRegions.remove();secondRegions=null}
 if(!split()){
   dualTiles?.remove();dualForest?.remove();dualLand?.remove();dualLand=dualTiles=dualForest=null;
   return;
 }
 if(!map2){
  map2=L.map('map2',{scrollWheelZoom:false,zoomSnap:.25,zoomDelta:.75,minZoom:5,maxZoom:19,zoomAnimation:false,fadeAnimation:false});
  map2.attributionControl.setPrefix('Leaflet');map2.attributionControl.addAttribution('內政部國土測繪中心');
  map2Labels=L.layerGroup().addTo(map2);
  map.on('move',()=>mirror(map,map2));map2.on('move',()=>mirror(map2,map));
 }
 map2.invalidateSize({pan:false});
 mirror(map,map2);
 secondRegions=L.geoJSON(features,{style:f=>style(f,state.secondary),onEachFeature:(f,l)=>bindArea(l,byName.get(featureName(f)),true)}).addTo(map2);
}
function refreshStyle(){
 $('opacity').value=state.opacity;$('opacityText').textContent=state.opacity+'%';
 polygons.setStyle(f=>style(f));
 for(const name of [state.a,state.b])paths.get(name)?.bringToFront();
 if(secondRegions){
  secondRegions.setStyle(f=>style(f,state.secondary));
  secondRegions.eachLayer(l=>{if([state.a,state.b].includes(featureName(l.feature)))l.bringToFront()});
 }
}
function fit(){
 focusedPoint=null;
 if(reach()&&selection.length){fitSelection();return}
 const bounds=L.latLngBounds([]);
 for(const r of state.pair&&!reach()?selected():rows)bounds.extend(frames.get(r.name));
 map.fitBounds(bounds,{padding:[18,20],maxZoom:15,animate:false});
 mirror(map,map2);drawSites();drawLabels();
}

let selection=[],finished=false,inside=[],siteOptions=[],siteDots;
const pairsOf=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
const cross=(a,b,p)=>(b.lng-a.lng)*(p.lat-a.lat)-(b.lat-a.lat)*(p.lng-a.lng);
const within=(v,a,b)=>v>=Math.min(a,b)-1e-10&&v<=Math.max(a,b)+1e-10;
const edge=(a,b,p)=>Math.abs(cross(a,b,p))<1e-13&&within(p.lat,a.lat,b.lat)&&within(p.lng,a.lng,b.lng);
function simple(poly){
 const lines=pairsOf(poly);
 if(Math.abs(lines.reduce((s,[a,b])=>s+cross(poly[0],a,b),0))<1e-12)return false;
 return !lines.some(([a,b],i)=>lines.some(([c,d],j)=>{
   if(j<=i+1||i===0&&j===lines.length-1)return false;
   return edge(a,b,c)||edge(a,b,d)||edge(c,d,a)||edge(c,d,b)||cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
 }));
}
function contains(p){
 if(!finished)return false;
 if(state.tool==='radius')return p.distanceTo(selection[0])<=state.radius+1e-6;
 if(state.tool==='box')return L.latLngBounds(selection).contains(p);
 let hit=false;
 for(const [a,b]of pairsOf(selection)){
  if(edge(a,b,p))return true;
  if((a.lat>p.lat)!==(b.lat>p.lat)&&p.lng<a.lng+(p.lat-a.lat)*(b.lng-a.lng)/(b.lat-a.lat))hit=!hit;
 }
 return hit;
}
function shapeBounds(){
 return state.tool==='radius'?selection[0].toBounds(2*state.radius):L.latLngBounds(selection);
}
function fitSelection(){
 if(!selection.length)return;
 map.fitBounds(shapeBounds(),{padding:[32,38],maxZoom:17,animate:false});
}
function clearShape(){
 selection=[];finished=false;inside=[];
 shapeGroup?.clearLayers();map?.closePopup();
 $('sitePick').value='';
}
function choosePoint(p){
 if(!reach()||!paths||$('workspace').hidden)return;
 if(finished)clearShape();
 if(selection.some(s=>s.distanceTo(p)<.5)){if(state.tool==='polygon'&&selection.length>=3&&p.distanceTo(selection[0])<.5)finishShape();return}
 if(state.tool==='box'&&selection.length&& (Math.abs(p.lat-selection[0].lat)<1e-7||Math.abs(p.lng-selection[0].lng)<1e-7)){toast('請選另一個對角');return}
 selection.push(p);
 finished=state.tool==='radius'||state.tool==='box'&&selection.length===2;
 drawShape();
 if(state.tool==='radius')fitSelection();
}
function finishShape(){
 if(selection.length<3||state.tool!=='polygon')return;
 if(!simple(selection)){toast('邊界有交叉或面積過小，請復原重畫');return}
 finished=true;drawShape();
}
function serviceUI(){
 if(!reach()){siteDots?.clearLayers();$('fitShape').hidden=true;return}
 siteOptions=facilities.filter(f=>f.located);
 const options=siteOptions.map(f=>new Option(f.region,f.name+'（'+f.code+'）'));
 $('siteChoices').replaceChildren(...options);
 $('coverageNote').textContent=(country()?'全國':'臺中市內')+' '+fmt(siteOptions.length)+' 家已定位。'+(country()?'本次補入 179 家，含 30 家醫院、87 家診所與 62 家方案衛生所。':'')+'同址不同代碼各計一家。直線距離不代表交通時間。分享不含圓心或自訂範圍。';
 if(!siteDots)siteDots=L.layerGroup().addTo(map);
 siteDots.clearLayers();
 const canvas=L.canvas({padding:.2});siteDots.addLayer(canvas);
 for(const f of siteOptions)L.circleMarker([f.lat,f.lon],{radius:3,renderer:canvas,interactive:false,color:'#446e69',weight:1,fillOpacity:.6}).addTo(siteDots);
 drawShape();
}
function drawShape(){
 if(!reach())return;
 shapeGroup.clearLayers();markers.clearLayers();labels.clearLayers();
 const o={color:'#085a62',fillColor:'#10a681',fillOpacity:.12,weight:2.5,interactive:false};
 const circle=state.tool==='radius',poly=state.tool==='polygon';
 groups('tool',state.tool);
 $('radius').hidden=!circle;$('radius').value=state.radius;
 $('undo').hidden=circle;$('undo').disabled=!selection.length;
 $('finish').hidden=!poly;$('finish').disabled=finished||selection.length<3;
 $('fitShape').hidden=!finished;
 if(finished){
  (circle?L.circle(selection[0],{...o,radius:state.radius}):poly?L.polygon(selection,o):L.rectangle(shapeBounds(),o)).addTo(shapeGroup);
 }else if(selection.length>1)L.polyline(selection,{...o,dashArray:'6 4'}).addTo(shapeGroup);
 for(const p of selection)L.circleMarker(p,{...o,radius:4.2,fillOpacity:1,fillColor:'#fff'}).addTo(shapeGroup);
 const distance=circle?(state.radius===500?'500 公尺':state.radius/1000+' 公里'):null;
 const what=circle?'直線半徑 '+distance:poly?'自訂範圍（'+selection.length+' 點）':'矩形範圍';
 $('guide').textContent=finished?what+'。再點地圖可重新圈選。':circle?'點選地圖設定圓心，或查詢方案院所。':poly?'依序點選邊界，再按「完成」。已選 '+selection.length+' 點。':selection.length?'再點選另一個對角。':'在地圖上點選矩形的兩個對角。';
 inside=siteOptions.filter(f=>contains(L.latLng(f.lat,f.lon)));
 if(circle&&finished)inside.sort((a,b)=>selection[0].distanceTo([a.lat,a.lon])-selection[0].distanceTo([b.lat,b.lon]));
 $('points').disabled=!inside.length;
 $('coverage').innerHTML=finished?`<div class="summary-count"><strong>${inside.length}</strong> 家 <small>${what}</small></div><div class="breakdown">${Object.keys(types).map(t=>'<span>'+types[t]+' <b>'+inside.filter(f=>f.type===t).length+'</b></span>').join('')}</div>`:'<p>灰綠色圓點代表可定位的方案院所。選定範圍後，這裡會列出醫院、診所和方案衛生所。</p>';
 $('siteList').innerHTML=inside.map((f,i)=>`<button data-found="${i}">${html(f.name)}<small>${types[f.type]}　${html(f.region)}${f.boundaryReview?' · 鄉鎮界差異':''}${circle?'　'+fmt(selection[0].distanceTo([f.lat,f.lon]))+' 公尺':''}</small></button>`).join('')||(finished?'<p>範圍內查無已定位院所。可調整範圍或切換全國。</p>':'');
 drawSites();
}
function startAt(f){
 if(!f?.located)return;
 if(!reach())switchLens('reach');
 state.tool='radius';clearShape();sync();choosePoint(L.latLng(f.lat,f.lon));$('sitePick').value=f.name;
 $('serviceControls').scrollIntoView({block:'nearest'});
}
function selectSite(){
 const norm=x=>x.trim().replaceAll('台','臺');
 const q=norm($('sitePick').value);
 if(!q){toast('請輸入院所名稱或代碼');return}
 const exact=siteOptions.filter(f=>[f.name+'（'+f.code+'）',f.code,f.name].map(norm).includes(q));
 const found=exact.length?exact:siteOptions.filter(f=>norm(f.name).includes(q));
 if(found.length!==1){toast(found.length?'找到多家院所，請從建議名單選擇':'查無已定位院所，請確認名稱與地區');return}
 startAt(found[0]);
}
$('goSite').onclick=selectSite;
$('sitePick').onkeydown=e=>{if(e.key==='Enter')selectSite()};
$('siteList').onclick=e=>{const btn=e.target.closest('[data-found]');if(!btn)return;const f=inside[+btn.dataset.found];map.setView([f.lat,f.lon],17,{animate:false});showMembers(inside.filter(x=>coord(x)===coord(f)),[f.lat,f.lon]);$('map').scrollIntoView({block:'nearest'})};
for(const el of many('[data-tool]'))el.onclick=()=>{state.tool=el.dataset.tool;clearShape();drawShape();sync()};
$('radius').onchange=()=>{state.radius=Number($('radius').value);drawShape();fitSelection();sync()};
$('clear').onclick=()=>{clearShape();drawShape()};
$('undo').onclick=()=>{if(!finished||state.tool==='box')selection.pop();finished=false;drawShape()};
$('finish').onclick=finishShape;
$('fitShape').onclick=fitSelection;
$('points').onclick=()=>saveFile('服務圈內已定位方案院所.geojson','application/geo+json',JSON.stringify({type:'FeatureCollection',features:inside.map(f=>({type:'Feature',geometry:{type:'Point',coordinates:[f.lon,f.lat]},properties:{code:f.code,name:f.name,region:f.region,category:types[f.type],source:'https://data.gov.tw/dataset/39263',date:'2026-11-29',address:f.address,referenceAddress:f.referenceAddress,pointSource:f.coordinateSource,pointChecked:f.coordinateChecked,pointNotes:f.reviewNotes||[]}}))}));

let frames,centers,occupied=[];
function drawRegions(){
  frames=new Map();centers=new Map();
  if(polygons)polygons.remove();
  map.closePopup();markers.clearLayers();labels.clearLayers();paths=new Map();
  polygons=L.geoJSON(features,{style,onEachFeature:(f,l)=>{
    const name=featureName(f),r=byName.get(name);
    paths.set(name,l);
    // Fit the main islands without clipping geometry or changing area statistics.
    const rings=f.geometry.type==='Polygon'?[f.geometry.coordinates[0]]:f.geometry.coordinates.map(p=>p[0]);
    const frame=L.latLngBounds([]);
    let max=-1,anchor;
    for(const ring of rings){
      const box=L.latLngBounds([]);
      for(const [lon,lat] of ring)if(lat>=21.6&&lat<=26.6&&lon>=118&&lon<=122.4)box.extend([lat,lon]);
      if(!box.isValid())continue;
      frame.extend(box);
      const area=(box.getEast()-box.getWest())*(box.getNorth()-box.getSouth());
      if(area>max){max=area;anchor=box.getCenter()}
    }
    frames.set(name,frame.isValid()?frame:l.getBounds());
    centers.set(name,anchor||l.getBounds().getCenter());
    bindArea(l,r,false);
  }}).addTo(map);
  setupSecond();refreshStyle();
}
function drawLabels(){
  labels.clearLayers();map2Labels?.clearLayers();
  if(reach()||!paths||!polygons||!map.hasLayer(polygons)||map.getZoom()==null||focusedPoint)return;
  const points=selected().map(r=>country()?centers.get(r.name):paths.get(r.name).getCenter());
  const size=map.getSize(),used=[],dots=occupied.map(pt=>map.latLngToContainerPoint(pt));
  const pos=points.map(p=>map.latLngToContainerPoint(p));
  points.forEach((ll,i)=>{
    const k=i?'b':'a',sgn=pos[i].x<pos[1-i].x?-1:1;
    const p=pos[i];
    if(p.x<0||p.y<0||p.x>size.x||p.y>size.y)return;
    const offsets=[[0,-31],[0,31],[55*sgn,0],[55*sgn,-38],[55*sgn,38],[0,-69],[0,69],[-55*sgn,-38],[-55*sgn,38],[96*sgn,0],[0,-104],[0,104]];
    const chosen=offsets.find(([dx,dy])=>{
      const x=p.x+dx,y=p.y+dy;
      return x>45&&x<size.x-45&&y>22&&y<size.y-28&&
        used.every(t=>Math.abs(t.x-x)>96||Math.abs(t.y-y)>38)&&
        dots.every(t=>Math.abs(t.x-x)>61||Math.abs(t.y-y)>35);
    });
    if(!chosen)return;
    const goal=p.add(chosen);
    used.push(goal);
    L.polyline([ll,map.containerPointToLatLng(goal)],{color:i?'#156185':'#a4481f',weight:1.5,interactive:false}).addTo(labels);
    const label=L.tooltip({className:'place-label '+k,permanent:true,direction:'center',opacity:1,offset:chosen})
        .setContent(k.toUpperCase()+' '+state[k]).setLatLng(ll);
    label.addTo(labels);
    if(split()&&map2Labels)L.tooltip({className:'place-label '+k,permanent:true,direction:'center',opacity:1,offset:chosen}).setContent(k.toUpperCase()+' '+state[k]).setLatLng(ll).addTo(map2Labels);
  });
}

function showMembers(list,point){
  const body=list.map(f=>`<p><strong>${html(f.name)}</strong><br>${html(f.region)} · ${types[f.type]}<br>${html(f.address)}<br>健保方案 · ${html(f.code)} ${network(f)}<br><a href="west/?report=${html(f.code)}" style="color:#086453;font-weight:650">財報與周邊</a>${f.coordinateBatch?'<br><small>'+html(f.coordinateTitle)+' · '+html(f.referenceAddress)+'<br>'+html(f.reviewNotes.join(' '))+'</small>':''}</p>`).join('');
  map.closePopup();
  focusedPoint=point;
  labels.clearLayers();
  const popup=L.popup({minWidth:170,maxWidth:Math.max(175,Math.min(270,map.getSize().x-92)),autoPanPaddingTopLeft:[25,72],autoPanPaddingBottomRight:[20,96]})
    .setLatLng(point).setContent((list.length>1?'<b>'+(list.every(f=>coord(f)===coord(list[0]))?'同一參考座標':'鄰近位置')+' · '+list.length+' 家</b>':'')+body);
  popup.on('remove',()=>{focusedPoint=null;drawLabels()});popup.openOn(map);
}
function drawSites(){
  occupied=[];
  markers.clearLayers();
  const shown=reach()?inside:selectedSites.filter(f=>f.located&&state.visible.has(f.type));
  const summary=new Set(shown.map(coord)).size;
  $('pointNote').textContent=`地圖顯示 ${shown.length} 家，對應 ${summary} 個位置。勾選不影響比較數字。`;
  for(const box of many('[data-type]')){
    box.checked=state.visible.has(box.dataset.type);
    box.nextElementSibling.nextElementSibling.textContent=selectedSites.filter(f=>f.type===box.dataset.type&&f.located).length;
  }
  if(!state.visible.size)$('pointNote').textContent='勾選類型顯示已定位點位，或按「看兩地」一次查看。';
  if(!shown.length||map.getZoom()==null)return;
  const buckets=new Map();
  for(const f of shown){
    const p=map.project([f.lat,f.lon]);
    const key=map.getZoom()>=16?coord(f):Math.floor(p.x/32)+'/'+Math.floor(p.y/32);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(f);
  }
  const clusters=[];
  for(const list of buckets.values()){
    let bounds=L.latLngBounds(list.map(f=>[f.lat,f.lon]));
    // Join adjacent cells that would still obscure one another.
    for(let k=0;k<clusters.length;){
      const old=clusters[k];
      const dist=map.project(old.bounds.getCenter()).distanceTo(map.project(bounds.getCenter()));
      if(dist<36){
        list.push(...old.list);bounds.extend(old.bounds);clusters.splice(k,1);k=0;
      }else k++;
    }
    clusters.push({list,bounds});
  }
  for(const {list,bounds} of clusters){
    const first=list[0],multi=list.length>1;
    const singleXY=list.every(f=>coord(f)===coord(first));
    occupied.push(bounds.getCenter());
    const label=multi?(singleXY?'同位置 ':'附近 ')+list.length+' 家':first.name;
    const size=multi?32:20;
    const icon=L.divIcon({className:multi?'pin group':'pin',iconSize:[size,size],html:multi?String(list.length):'<i class="'+first.type+'"></i>'});
    const m=L.marker(bounds.getCenter(),{icon,title:label,alt:label,riseOnHover:true});
    m.on('click',()=>{
      if(singleXY||map.getZoom()>=18)showMembers(list,m.getLatLng());
      else map.fitBounds(bounds,{maxZoom:18,paddingTopLeft:[48,87],paddingBottomRight:[48,104],animate:false});
    });
    m.addTo(markers);
    const el=m.getElement();el.setAttribute('aria-label',label);
  }
}
function setView(pair,focus=false){
  if(reach()){clearShape();drawShape()}
  state.pair=pair;pressed($('all'),!pair);pressed($('pair'),pair);
  if(!pair)state.visible.clear();
  if(pair&&focus&&!state.visible.size)state.visible=new Set(Object.keys(types));
  map.closePopup();refreshStyle();fit();sync();
}
function render(refit){
  selectedSites=facilities.filter(f=>f.region===state.a||f.region===state.b);
  pairs[state.scope]=[state.a,state.b];
  setupLens();map.invalidateSize({pan:false});directory();
  groups('target',state.target);
  pressed($('all'),!state.pair);pressed($('pair'),state.pair);
  drawRegions();updateFilter();serviceUI();
  if(refit||map.getZoom()==null)fit();else{drawSites();drawLabels()}
  setTiles();sync();
}
function assign(slot,name,fromMap=false){
  if(!byName.has(name))return;
  if(reach())switchLens('gap');
  const other=slot==='a'?'b':'a';
  if(name===state[other])state[other]=state[slot];
  state[slot]=name;
  if(fromMap)state.target=other;
  $('query').value='';$('dirArea').value='all';
  render(state.pair);
}
function showOnMap(code){
  const f=selectedSites.find(f=>f.code===code);
  if(!f?.located)return;
  if(reach())switchLens('gap');
  const same=selectedSites.filter(s=>s.located&&coord(s)===coord(f));
  for(const s of same)state.visible.add(s.type);
  map.closePopup();state.pair=true;pressed($('all'),false);pressed($('pair'),true);
  refreshStyle();map.setView([f.lat,f.lon],17,{animate:false});drawSites();
  $('map').scrollIntoView({block:'center'});showMembers(same,[f.lat,f.lon]);sync();
}

function exportTable(kind='csv'){
  const label=unit()+'對應院所數（家）',crude=state.crude?'粗':'WHO 2000 標準化';
  const header=['比較範圍',level(),'選取組別',label,'同範圍基準（家）','相對差異（%）','低於基準','健保方案院所（2026-11-29）','醫院','診所與基層門診','方案衛生所','已定位','待定位','2024 戶籍糖尿病就醫人數','2025 年底戶籍人口','每萬人口院所','2025 年底高齡人口占比（%）','2025 糖尿病'+crude+'死亡率（每十萬人口）','死亡率狀態','解讀與限制','來源'];
  const precise=x=>Number.isFinite(x)?x.toFixed(6):'';
  const body=getRows().map(r=>[country()?'22 縣市（就醫排除戶籍不詳）':'臺中 29 區',r.name,r.name===state.a?'A':r.name===state.b?'B':'',precise(r.ratio),precise(base),precise(r.delta),Number.isFinite(r.delta)?r.delta<0?'是':'否':'未列',r.careInstitutions,r.careHospitals,r.careClinics,r.careHealthCenters,r.locatedCount,unlocated(r),r.visitPatients,r.population2025,precise(r.carePer10k),precise(r.olderPct),r.deathStatus==='reported'?precise(state.crude?r.deathCrude:r.deathAsmr):'',r.deathStatus==='suppressed'?'隱匿':r.deathStatus==='reported'?'已公布':'未列','跨年比較，院所所在地與就醫者戶籍可能不同。低於基準只供查核，不代表實際不足或品質。',$('definitions').href]);
const count=country()?'全國':'臺中';
  const list=getRows();
  const name='糖尿病照護資源_'+count+'_'+unit()+'_'+filterName();
  header.push('篩選用 2025 糖尿病標準化死亡率（每十萬人口）','同範圍糖尿病標準化死亡率','同範圍高齡占比（%）','三項條件','篩選','圖層與方法');
  const xx=compared().filter(k=>!['visits','older','gap','populationDensity'].includes(k));
  for(const k of xx)header.push(column(k),meta(k)[0]+'狀態');
  for(const [i,r] of list.entries()){
   const a=body[i];
   a.push(r.deathAsmr,ref.deathAsmr,ref.olderPct,threeText(r),filterName(),new URL('layers.json',location.href).href);
   for(const k of xx)a.push(value(r,k),unavailable[flag(r,k)]||'已公布');
   for(const j of [3,4,5,15,16,17])a[j]=a[j]===''?null:Number(a[j]);
  }
  header.push('死因資料來源','圖層定義與限制');
  for(const row of body)row.push(context.sources[state.year],new URL('./#method',location.href).href);
  header.push('2025 年底人口密度（人／平方公里）','2025 土地面積（平方公里）','人口密度來源');
  for(const [i,r] of list.entries())body[i].push(...gdAreas[state.scope][r.name],'https://data.gov.tw/dataset/8410');
  if(kind==='geojson'){
    const geo=new Map(features.features.map(f=>[featureName(f),f.geometry]));
    const fs=body.map(a=>({type:'Feature',geometry:geo.get(a[1]),properties:Object.fromEntries(header.map((h,i)=>[h,a[i]]))}));
    saveFile(name+'.geojson','application/geo+json',JSON.stringify({type:'FeatureCollection',features:fs}));
  }else if(kind==='xlsx'){
    const order=[1,7,13,3,5,21,16,24,4,22,23,2,8,9,10,11,12,14,15,17,18,0,25,19,20,26,...header.slice(27).map((_,i)=>i+27)];
    const exportRows=[header,...body].map(a=>order.map(i=>a[i]));
    saveFile(name+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',AtlasXlsx(exportRows));
  }else{
    const lines=[header,...body].map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
    saveFile(name+'.csv','text/csv;charset=utf-8','\ufeff'+lines);
  }
}
function saveFile(name,type,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}

for(const button of many('[data-scope]'))button.onclick=()=>{
  const scope=button.dataset.scope;if(scope===state.scope)return;
  if(!state.pair)state.visible.clear();
  [state.a,state.b]=pairs[scope]||defaults[scope];$('query').value='';$('dirArea').value='all';
  load(scope);
};
for(const button of many('[data-mode]'))button.onclick=()=>{
  state.mode=button.dataset.mode;compute();render(false);
};
for(const slot of ['a','b'])$(slot).onchange=()=>assign(slot,$(slot).value);
$('swap').onclick=()=>assign('a',state.b);
for(const button of many('[data-target]'))button.onclick=()=>{
  state.target=button.dataset.target;groups('target',state.target);sync();
};
for(const button of many('[data-base]'))button.onclick=()=>{
  state.base=button.dataset.base;state.opacity=state.base==='plain'?90:state.base==='photo'?25:45;
  setTiles();refreshStyle();sync();
};
$('land').onchange=()=>{
  state.land=$('land').value;
  if(state.land!=='none'&&state.opacity>45)state.opacity=35;
  setTiles();refreshStyle();sync();
};
$('forest').onchange=()=>{
  state.forest=$('forest').checked;
  if(state.forest&&state.opacity>45)state.opacity=40;
  setTiles();refreshStyle();sync();
};
$('opacity').oninput=()=>{state.opacity=Number($('opacity').value);refreshStyle();sync()};
for(const box of many('[data-type]'))box.onchange=()=>{
  state.visible[box.checked?'add':'delete'](box.dataset.type);map.closePopup();drawSites();drawLabels();sync();
};
$('all').onclick=()=>setView(false);$('pair').onclick=()=>setView(true,true);
$('dirList').onclick=e=>{const link=e.target.closest('[data-site]'),b=e.target.closest('[data-center]');if(link)showOnMap(link.dataset.site);if(b)startAt(selectedSites.find(f=>f.code===b.dataset.center))};
$('rankRows').onclick=e=>{
  const b=e.target.closest('[data-assign]');if(!b)return;
  assign(b.dataset.assign,b.dataset.name);$('workspace').scrollIntoView({block:'start'});
  $(b.dataset.assign).focus({preventScroll:true});toast('已將'+b.dataset.name+'設為 '+b.dataset.assign.toUpperCase());
};
$('query').oninput=()=>directory();$('dirArea').onchange=()=>directory();
$('more').onclick=()=>{limit+=15;directory(false)};
const lensMemory={};
function switchLens(lens){
 if(!rows||$('workspace').hidden||lens===state.lens)return;
 lensMemory[state.lens]={primary:state.primary,secondary:state.secondary,split:state.split};
 clearShape();state.lens=lens;
 Object.assign(state,lensMemory[lens]||{primary:lens==='env'?'wood':'gap',secondary:'dm',split:lens==='env'});
 state.pair=false;
 state.visible.clear();
 render(true);
}
for(const b of many('[data-lens]'))b.onclick=()=>switchLens(b.dataset.lens);
for(const b of many('[data-filter]'))b.onclick=()=>setFilters(b.dataset.filter);
for(const id of ['year','primary','secondary','split','mort'])$(id).onchange=()=>{
 state.year=$('year').value;state.crude=$('mort').value==='crude';
 state.primary=$('primary').value;state.secondary=$('secondary').value;
 state.split=$('split').checked;
 if(state.split&&state.primary===state.secondary){
  if(id==='secondary')state.primary=state.secondary==='gap'?'dm':'gap';
  else state.secondary=state.primary==='dm'?'gap':'dm';
 }
 render(id==='split');
};
$('reset').onclick=()=>setFilters('all');
$('order').onchange=filterRows;
for(const k of tests)$(k).onchange=filterRows;
function focusList(v){
 $('rankBody').hidden=false;$('fold').setAttribute('aria-expanded','true');$('arrow').textContent='⌃';
 $('order').value=state.order='ratio';setFilters(v);
 $('ranking').scrollIntoView({block:'start'});
}
$('low').onclick=()=>focusList('below');
$('triple').onclick=()=>focusList('all3');
$('fold').onclick=()=>{
 const off=$('rankBody').hidden=!$('rankBody').hidden;
 $('fold').setAttribute('aria-expanded',String(!off));$('arrow').textContent=off?'⌄':'⌃';
};
function expand(active){
 document.body.classList.toggle('expanded',active);
 pressed($('expand'),active);$('expand').textContent=active?'還原':'放大地圖';
 requestAnimationFrame(()=>{map.invalidateSize({pan:false});if(split())map2.invalidateSize({pan:false});fit()});
}
$('expand').onclick=()=>expand(!document.body.classList.contains('expanded'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('expanded'))expand(false)});
$('xlsx').onclick=()=>exportTable('xlsx');$('json').onclick=()=>exportTable('geojson');

$('share').onclick=async()=>{
  const url=sync();
  try{await navigator.clipboard.writeText(url);toast(reach()?'已複製設定，分享不含圈選或搜尋位置':'已複製比較與篩選連結')}
  catch{ $('linkText').value=url;$('manual').showModal();$('linkText').select() }
};
$('csv').onclick=()=>exportTable('csv');
$('print').onclick=()=>window.print();
function paper(){
  if(!map||$('workspace').hidden)return;
  map.closePopup();map.invalidateSize({pan:false});if(split())map2.invalidateSize({pan:false});fit();
}
window.addEventListener('beforeprint',paper);
window.addEventListener('afterprint',paper);
const narrow=matchMedia('(max-width:1100px)');
function adapt(){
  $('layers').open=!narrow.matches;
  $('layers').querySelector('summary').tabIndex=narrow.matches?0:-1;
}
narrow.addEventListener('change',adapt);adapt();
load(state.scope);
})();
