'use strict';
// Pure address parsing and lookup. This module makes no network or storage calls.
((root) => {

  const digits={'〇':0,'零':0,'一':1,'二':2,'兩':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
  const numeral='〇零一二兩三四五六七八九十百千';
  function number(s){
    if(!/[十百千]/.test(s))return [...s].map(c=>digits[c]).join('');
    let total=0,value=0;
    for(const c of s){if(Object.hasOwn(digits,c))value=digits[c];else{total+=(value||1)*({'十':10,'百':100,'千':1000}[c]);value=0;}}
    return String(total+value);
  }
  function normalize(s){
    return String(s).normalize('NFKC').replace(/\s/g,'').replace(/台/g,'臺')
      .replace(new RegExp('([0-9'+numeral+'])[－–—−-](?=[0-9'+numeral+'])','g'),'$1之')
      .replace(new RegExp('['+numeral+']+(?=段|巷|弄|之|號)','g'),number)
      .replace(new RegExp('(?<=之)['+numeral+']+$'),number)
      .replace(/\d+(?=段|巷|弄|之|號)/g,s=>String(Number(s)))
      .replace(/(?<=之)\d+$/,s=>String(Number(s)))
      .replace(/(\d+(?:之\d+)*)號((?:之\d+)+)/g,'$1$2號');
  }
  function stripFloor(s){
    s=String(s).normalize('NFKC').trim();
    if(s.split('號').length!==2)return s;
    const at=s.indexOf('號'),base=s.slice(0,at+1);
    let tail=s.slice(at+1),suffix='';
    // Parse a complete suffix token before testing the remaining floor text.
    // Retain spaces until here; an unseparated digit string must not be split.
    for(;;){
      tail=tail.trimStart();
      const m=tail.match(new RegExp('^之\\s*([0-9]+|['+numeral+']+)'));
      if(!m)break;
      suffix+='之'+m[1];tail=tail.slice(m[0].length);
    }
    const floor=tail.replace(/\s/g,'');
    return new RegExp('^[地下上底屋負B0-9'+numeral+'][地下上底屋頂室負B0-9'+numeral+'樓層F之至及、,\\-]*$','i').test(floor)&&/樓|層|F|地下室|屋頂/i.test(floor)?base+suffix:s;
  }
  function parse(raw,catalog){
    const input=String(raw||'').normalize('NFKC').trim();
    if(!input)return {ok:false,message:'請輸入縣市、鄉鎮市區與完整門牌。'};
    if(input.length>160)return {ok:false,message:'請只填縣市、鄉鎮市區、道路與完整門牌。'};
    const building=stripFloor(input),floorRemoved=building.replace(/\s/g,'')!==input.replace(/\s/g,'');
    let s=building.replace(/\s/g,'').replace(/台/g,'臺').replace(/^\d{3}(?:\d{2,3})?(?=[^0-9]{2,3}[縣市])/,'');
    const county=catalog.counties.find(c=>s.startsWith(c.name));
    if(!county)return {ok:false,message:'請加上完整縣市名稱，例如「臺北市中正區中山南路7號」。'};
    s=s.slice(county.name.length);
    const town=[...county.towns].sort((a,b)=>b.name.length-a.name.length).find(t=>s.startsWith(t.name));
    if(!town)return {ok:false,message:'請在縣市後加上鄉鎮市區，再填道路與門牌。'};
    let body=normalize(s.slice(town.name.length));
    if(/\D\d+(?:之\d+)*$/.test(body))body+='號';
    if(!body.endsWith('號')||body.length<2||/[<>、,;；&]/.test(body))return {ok:false,message:'請填單一完整門牌（含附號），省略樓層；不輸入兩個地址或門牌範圍。'};
    return {ok:true,county:county.name,countyCode:county.code,town:town.name,townCode:town.code,body,floorRemoved,index:town.index||null,source:county.source||null};
  }
  function lookup(index,query){
    if(index.schemaVersion!==2||index.townCode!==query.townCode||index.county!==query.county||index.town!==query.town||index.release!=='20261206')throw new Error('Address index version mismatch');
    const found=[],seen=new Set();
    const explicitVillage=[...index.villages].filter(Boolean).sort((a,b)=>b.length-a.length).find(v=>query.body.startsWith(v));
    function add(key){
      const parts=key.match(/^(.*?)(\d+(?:之\d+)*號)$/);
      const bucket=parts&&Object.hasOwn(index.roads,parts[1])?index.roads[parts[1]]:null;
      const value=parts?(bucket&&Object.hasOwn(bucket,parts[2])?bucket[parts[2]]:null):(Object.hasOwn(index.other,key)?index.other[key]:null);
      if(!value)return;
      for(const row of (Array.isArray(value[0])?value:[value])){
        if(![3,4].includes(row.length)||!row.every(Number.isFinite)||(row.length===4&&row[3]!==1)||!index.villages[row[2]]&&index.villages[row[2]]!=='')throw new Error('Invalid address index row');
        const [lon,lat,vi]=row,village=index.villages[vi];
        if(explicitVillage&&village!==explicitVillage)continue;
        const identity=lon+','+lat+','+vi;
        if(seen.has(identity))continue;
        seen.add(identity);
        found.push({lon,lat,county:index.county,town:index.town,label:index.county+index.town+(key.startsWith(village)?'':village)+key,sourceKey:key,floorReference:row[3]===1});
      }
    }
    add(query.body);
    if(explicitVillage)add(query.body.slice(explicitVillage.length));
    else for(const village of index.villages.filter(Boolean))add(village+query.body);
    return found;
  }
  const api=Object.freeze({normalize,stripFloor,parse,lookup});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.TaiwanAddressLookup=api;
})(globalThis);
