/* v208: «سجّل نفسك» — زرار في باب المدرسين بيفتح نفس مسار إضافة المدرس الموجود (TCHADD) */
(function(){
  function signed(){ try{ return !!(window.SB&&SB.session&&SB.session()); }catch(e){ return false; } }
  function isTeachers(){ return (location.hash||'').indexOf('#/teachers')===0; }
  function tick(){
    var old=document.getElementById('selfSignWrap');
    if(!isTeachers()){ if(old&&old.parentNode) old.parentNode.removeChild(old); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(old) return;
    var wrap=document.createElement('div'); wrap.className='mg-wrap'; wrap.id='selfSignWrap';
    wrap.innerHTML='<div class="mg-act"><button class="btn btn-p" id="selfSignBtn">سجّل نفسك كمدرس</button></div>'+
      '<div class="mg-fine" style="text-align:center;margin-top:4px">ابعت بياناتك ومستني موافقة الإدارة — صفحتك تظهر بعد الموافقة.</div>';
    var tb=app.querySelector('.tabbar');
    if(tb) app.insertBefore(wrap,tb); else app.appendChild(wrap);
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button'):null; if(!t) return;
    if(t.id!=='selfSignBtn') return;
    e.preventDefault();
    if(!signed()){ try{ window.toast&&toast('سجّل دخول الأول عشان تبعت طلبك'); }catch(x){} return; }
    try{ if(window.TCHADD&&TCHADD.open) TCHADD.open(); else toast&&toast('المسار مش جاهز'); }catch(x){}
  },true);
  var mo=new MutationObserver(function(){ setTimeout(tick,90); });
  function boot(){ try{ mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true}); }catch(e){} window.addEventListener('hashchange',function(){ setTimeout(tick,500); }); setTimeout(tick,1500); setInterval(tick,15000); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
