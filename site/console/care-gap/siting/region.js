/* Carry only the two public districts and rate mode, never the full URL. */
(()=>{
  const link=document.getElementById('sitingRegion');
  if(!link)return;
  function update(){
    const value=id=>document.getElementById(id)?.value||'';
    const a=value('careDistrictA'),b=value('careDistrictB');
    const q=new URLSearchParams();
    if(a!==b && [a,b].every(s=>/^[\u3400-\u9fff]{1,5}區$/.test(s))){q.set('a',a);q.set('b',b)}
    if(value('careRate')==='crude')q.set('careRate','crude');
    link.href='../care-gap/siting/'+(q.size?'?'+q:'');
  }
  for(const event of ['change','click','pageshow','popstate','load'])window.addEventListener(event,()=>requestAnimationFrame(update));
  for(const event of ['focus','pointerdown','click'])link.addEventListener(event,update);
  update();
})();
