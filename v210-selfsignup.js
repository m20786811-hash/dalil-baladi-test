/* v210: «سجّل نفسك» في كل الأقسام — زرار بيروح على مسار «ضيف مكانك» الموجود (#/add) */
(function(){
  'use strict';
  var MAP = [
    {h:'#/clinic', label:'سجّل عيادتك',   fine:'دكتور أو معمل أو مركز — ابعت بياناتك والإدارة بتراجعها.'},
    {h:'#/shops',  label:'ضيف محلك',      fine:'محل أو كافيه أو مطعم — الطلب بيتراجع قبل ما يظهر.'},
    {h:'#/trade',  label:'سجّل كصنايعي',  fine:'نجار أو سباك أو كهربائي — اكتب تخصصك ومنطقتك.'},
    {h:'#/doors',  label:'ضيف مكانك',     fine:'أي نشاط تاني — اكتب البيانات والإدارة بتراجعها.'},
    {h:'#/svc',    label:'ضيف خدمتك',     fine:'مكتب خدمات أو نقل — ابعت بياناتك.'}
  ];
  function cur(){ return (location.hash||'').split('?')[0]; }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function tick(){
    var h = cur();
    var hit = null, i;
    for(i=0;i<MAP.length;i++){ if(h === MAP[i].h){ hit = MAP[i]; break; } }
    var old = document.getElementById('selfSignWrap210');
    if(!hit){ if(old && old.parentNode) old.parentNode.removeChild(old); return; }
    if(old) return;
    var app = document.getElementById('app'); if(!app) return;
    var wrap = document.createElement('div'); wrap.className='mg-wrap'; wrap.id='selfSignWrap210';
    wrap.innerHTML = '<div class="mg-act"><a class="btn btn-p" href="#/add" id="selfSign210">'+hit.label+'</a></div>'+
      '<div class="mg-fine" style="text-align:center;margin-top:4px">'+hit.fine+'</div>';
    var list = app.querySelector('.list');
    if(list) app.insertBefore(wrap, list);
    else {
      var first = app.firstElementChild;
      if(first && first.nextSibling) app.insertBefore(wrap, first.nextSibling);
      else app.appendChild(wrap);
    }
  }
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('#selfSign210') : null;
    if(!t) return;
    if(!signed()){
      e.preventDefault();
      try{ window.toast && toast('سجّل دخول الأول عشان تبعت بياناتك'); }catch(x){}
      location.hash = '#/start';
    }
  }, true);
  var tmr=null;
  function sched(){ clearTimeout(tmr); tmr = setTimeout(tick, 120); }
  function boot(){
    try{ new MutationObserver(sched).observe(document.body, {childList:true, subtree:true}); }catch(e){}
    window.addEventListener('hashchange', function(){ setTimeout(tick, 400); });
    setTimeout(tick, 1200); setInterval(tick, 8000);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
