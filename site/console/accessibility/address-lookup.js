'use strict';
// Pure address parsing and lookup. This module makes no network or storage calls.
((root) => {
  const districts=['中區','東區','南區','西區','北區','西屯區','南屯區','北屯區','豐原區','東勢區','大甲區','清水區','沙鹿區','梧棲區','后里區','神岡區','潭子區','大雅區','新社區','石岡區','外埔區','大安區','烏日區','大肚區','龍井區','霧峰區','太平區','大里區','和平區'];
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
  function parse(raw){
    const input=String(raw||'').normalize('NFKC').trim(),building=stripFloor(input);
    const floorRemoved=building.replace(/\s/g,'')!==input.replace(/\s/g,'');
    let s=building.replace(/\s/g,'').replace(/台/g,'臺');
    if(!s)return {ok:false,message:'請輸入台中市地址，包含行政區與門牌。'};
    if(s.length>160)return {ok:false,message:'地址太長，請只輸入行政區、道路與門牌。'};
    s=s.replace(/^\d{3}(?:\d{2,3})?(?=臺中市)/,'');
    if(s.startsWith('臺中市'))s=s.slice(3);
    const district=districts.find(d=>s.startsWith(d));
    if(!district)return {ok:false,message:/^[^區]{1,5}[市縣]/.test(s)?'目前支援台中市地址；請輸入台中市行政區與門牌。':'請加上行政區，例如「西屯區臺灣大道四段1650號」。'};
    let body=normalize(s.slice(district.length));
    if(/\D\d+(?:之\d+)*$/.test(body))body+='號';
    if(!body.endsWith('號')||body.length<2||/[<>、,;；&]/.test(body))return {ok:false,message:'請輸入單一完整門牌（含附號），省略樓層，例如「西屯區臺灣大道四段1650號」。'};
    return {ok:true,district,code:'660'+String(districts.indexOf(district)+1).padStart(2,'0')+'00',body,floorRemoved};
  }
  function lookup(index,query){
    if(index.schemaVersion!==1||index.code!==query.code||index.district!==query.district||index.version!=='2026-10')throw new Error('Address index version mismatch');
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
        found.push({lon,lat,district:index.district,label:'臺中市'+index.district+(key.startsWith(village)?'':village)+key,sourceKey:key,floorReference:row[3]===1});
      }
    }
    add(query.body);
    if(explicitVillage)add(query.body.slice(explicitVillage.length));
    else for(const village of index.villages.filter(Boolean))add(village+query.body);
    return found;
  }
  const api=Object.freeze({normalize,stripFloor,parse,lookup,districts});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.TaichungAddressLookup=api;
})(globalThis);
