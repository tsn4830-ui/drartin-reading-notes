/* Read only region names and the death-rate control. Never copy an address or map point. */
(() => {
  const link=document.getElementById('gapEntry');
  if(!link)return;
  const {scope,source}=link.dataset;
  const url=new URL(link.href);
  const get=id=>document.getElementById(id)?.value;
  const allowed=v=>v&&v!=='all'&&/^[\u3400-\u9fff]{2,8}$/.test(v);
  function update(){
    const key=scope==='taiwan'?'county':'district';
    const a=get(source==='region'?'districtA':key);
    const b=source==='region'?get('districtB'):null;
    const q=new URLSearchParams({scope});
    if(allowed(a))q.set('a',a);
    if(allowed(b))q.set('b',b);
    if(get('careRate')==='crude')q.set('careRate','crude');
    url.search=q;
    link.href=url.href;
  }
  const schedule=()=>requestAnimationFrame(update);
  for(const event of ['change','click','pageshow','popstate','hashchange','load'])window.addEventListener(event,schedule);
  link.addEventListener('pointerdown',update);
  link.addEventListener('focus',update);
  link.addEventListener('click',update);
  const selection=document.getElementById('analysisSelection');
  if(selection)new MutationObserver(schedule).observe(selection,{childList:true});
  update();
})();
