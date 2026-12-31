/* v209: الأماكن من الداتابيز (areas_list) + «➕ مكان جديد» في كل قوايم المناطق + شاشة «طلبات الأماكن» للأدمن */
(function(){
  'use strict';
  var AREAS = [], lastLoad = 0;
  function sb(){ try{ return (window.SB && SB.client) ? SB.client() : null; }catch(e){ return null; } }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function T(m){ try{ window.toast && toast(m); }catch(e){} }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function dstr(iso){ try{ var d=new Date(iso); return d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'}); }catch(e){ return ''; } }

  var AREA_SEL = 'button.chip[data-area],button.chip[data-parea],button.chip[data-tarea],button.chip[data-svcarea],button.chip[data-occarea],button.chip[data-city]';

  function load(){
    var c = sb(); if(!c) return;
    lastLoad = Date.now();
    c.rpc('areas_list').then(function(r){
      if(!r || r.error) return;
      var items = (r.data && r.data.items) || [];
      if(!items.length) return;
      AREAS = items; window.AREAS = AREAS;
      var names = items.map(function(a){ return a.name; });
      try{
        if(Array.isArray(window.CITY_LIST)){
          window.CITY_LIST.length = 0;
          for(var i=0;i<names.length;i++) window.CITY_LIST.push(names[i]);
        }
      }catch(e){}
      paint();
    }).catch(function(){});
  }

  function paint(){
    var chips = document.querySelectorAll(AREA_SEL), rows = [], i;
    for(i=0;i<chips.length;i++){
      var p = chips[i].parentNode;
      if(p && rows.indexOf(p) < 0) rows.push(p);
    }
    for(i=0;i<rows.length;i++){
      var row = rows[i];
      if(row.querySelector('button[data-newarea]')) continue;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.setAttribute('data-newarea','1');
      b.style.borderStyle = 'dashed';
      b.textContent = '➕ مكان جديد';
      try{
        row.style.flexWrap = 'wrap';
        row.style.overflowX = 'visible';
        row.style.rowGap = '8px';
        row.style.paddingBottom = '4px';
      }catch(e){}
      row.appendChild(b);
    }
  }

  /* v224: عدادات الهيدر في الأبواب اللي ملهاش عداداتها — نعرض عدد المناطق بس بدل أرقام الدكاترة/الصيدليات */
  function heroStats(){
    try{
      var hero=document.querySelector('header.hero[data-door]')||document.querySelector('header.hero')||document.querySelector('header');
      if(!hero) return;
      var door=hero.getAttribute('data-door')||'';
      if(!door){ var hh=(location.hash||''); if(hh.indexOf('#/favs')===0) door='favs'; else if(hh.indexOf('#/jobs')===0) door='jobs'; else if(hh.indexOf('#/reqs')===0) door='reqs'; }
      if(['ads','jobs','occ','favs','reqs'].indexOf(door)<0) return;
      var st=hero.querySelector('.stats')||document.querySelector('.stats'); if(!st) return;
      var n=(window.CITY_LIST||[]).length||3;
      var want='<span class="stat"><b>'+n+'</b> مناطق</span>';
      if(st.innerHTML!==want) st.innerHTML=want;
    }catch(e){}
  }

  /* v226: حارس لشاشة «موافقة الإعلانات» — لو السيرفر ماردش، تظهر رسالة بدل ما تفضل «بنجيب…» للأبد */
  var adsWatch = 0;
  function adsWatchdog(){
    try{
      if((location.hash||'').indexOf('#/admin/ads')!==0){ adsWatch=0; return; }
      var l=document.getElementById('admList'); if(!l){ adsWatch=0; return; }
      var txt=l.innerText||'';
      if(txt.indexOf('بنجيب الإعلانات')<0){ adsWatch=0; return; }
      if(!adsWatch){ adsWatch=Date.now(); return; }
      if(Date.now()-adsWatch > 12000){
        l.innerHTML='<div class="mg-note warn">السيرفر ماردش على طلب الإعلانات — اضغط «تحديث» أو جرّب تاني بعد شوية.</div>';
        adsWatch=0;
      }
    }catch(e){}
  }

  function overlay(html){
    var o = document.createElement('div'); o.id = 'areaModal';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.25);max-height:85vh;overflow:auto">'+html+'</div>';
    document.body.appendChild(o);
    o.addEventListener('click', function(e){ if(e.target === o) o.remove(); });
    return o;
  }

  function newAreaModal(){
    if(!signed()){ T('سجّل دخول الأول عشان تقترح مكان'); return; }
    var o = overlay(
      '<div style="font-weight:700;margin-bottom:6px">إضافة مكان جديد</div>'+
      '<div style="font-size:13px;color:#6b6455;margin-bottom:10px">اكتب اسم القرية أو المنطقة. هيظهر في القوايم بعد موافقة الإدارة.</div>'+
      '<input class="mg-in" id="areaNewName" placeholder="مثال: كفر الشرفا" maxlength="40">'+
      '<div class="mg-err" id="areaNewErr"></div>'+
      '<div class="mg-act" style="margin-top:10px"><button class="btn btn-p" id="areaNewGo">ابعت الطلب</button><button class="btn btn-s" id="areaNewCancel">إلغاء</button></div>'
    );
    var inp = o.querySelector('#areaNewName'), err = o.querySelector('#areaNewErr');
    setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 80);
    o.querySelector('#areaNewCancel').addEventListener('click', function(){ o.remove(); });
    o.querySelector('#areaNewGo').addEventListener('click', function(){
      var v = (inp.value||'').trim();
      if(v.length < 3){ err.textContent = 'اكتب ٣ حروف على الأقل'; return; }
      err.textContent = '';
      var c = sb(); if(!c){ err.textContent = 'مفيش اتصال'; return; }
      this.disabled = true; var btn = this;
      c.rpc('area_request', { p_name: v }).then(function(r){
        var d = (r && r.data) || {};
        if(r && r.error){ err.textContent = r.error.message || 'حصل خطأ'; btn.disabled = false; return; }
        T(d.msg || (d.ok ? 'تم إرسال الطلب' : 'مش عارف أبعت الطلب'));
        if(d.ok) o.remove(); else btn.disabled = false;
      }).catch(function(){ err.textContent = 'حصل خطأ في الاتصال'; btn.disabled = false; });
    });
  }

  function adminCard(){
    if((location.hash||'').indexOf('#/admin') !== 0) return;
    var app = document.getElementById('app'); if(!app) return;
    if(document.getElementById('areaAdminCard')) return;
    var c = sb(); if(!c) return;
    c.rpc('areas_pending').then(function(r){
      if(!r || r.error || !r.data || !r.data.ok) return;
      var items = r.data.items || [];
      if(document.getElementById('areaAdminCard')) return;
      var wrap = document.createElement('div'); wrap.id = 'areaAdminCard'; wrap.className = 'mg-wrap';
      wrap.innerHTML = '<div class="mg-sec">طلبات الأماكن ('+items.length+')</div>'+
        (items.length ? items.map(function(a){
          return '<div class="req" style="margin-top:8px;border-inline-start:3px solid #8A6D1F">'+
            '<div class="req-name">'+esc(a.name)+'</div>'+
            '<div class="req-when" style="font-size:12px">'+(a.by ? esc(a.by) : '—')+' · '+esc(dstr(a.created_at))+'</div>'+
            '<div class="mg-act"><button class="mini" data-aok="'+esc(a.id)+'">موافق</button><button class="mini" data-ano="'+esc(a.id)+'">رفض</button></div>'+
          '</div>';
        }).join('') : '<div class="mg-fine">مفيش طلبات جديدة.</div>');
      var tb = app.querySelector('.tabbar');
      if(tb) app.insertBefore(wrap, tb); else app.appendChild(wrap);
    }).catch(function(){});
  }

  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('button') : null;
    if(!t) return;
    if(t.hasAttribute('data-newarea')){
      e.preventDefault(); e.stopPropagation(); newAreaModal(); return;
    }
    var ok = t.getAttribute('data-aok'), no = t.getAttribute('data-ano');
    if(ok || no){
      e.preventDefault(); e.stopPropagation();
      var c = sb(); if(!c) return;
      t.disabled = true;
      c.rpc('area_decide', { p_id: (ok||no), p_approve: !!ok }).then(function(r){
        var d = (r && r.data) || {};
        if(r && r.error){ T('حصل خطأ: '+(r.error.message||'')); t.disabled = false; return; }
        T(d.msg || (d.ok ? 'تم' : 'مش عارف'));
        var card = document.getElementById('areaAdminCard'); if(card) card.remove();
        load(); setTimeout(adminCard, 600);
      }).catch(function(){ t.disabled = false; });
    }
  }, true);

  function tick(){ paint(); adminCard(); heroStats(); adsWatchdog(); }
  function soft(){ paint(); setTimeout(paint,400); setTimeout(paint,1200); setTimeout(paint,3000); }

  function boot(){
    load();
    try{
      var mo = new MutationObserver(tick);
      mo.observe(document.body, { childList:true, subtree:true });
    }catch(e){}
    window.addEventListener('hashchange', function(){ setTimeout(soft, 250); });
    setInterval(function(){ paint(); adminCard(); heroStats(); if(Date.now()-lastLoad > 120000) load(); }, 4000);
    setTimeout(function(){ paint(); adminCard(); }, 1500);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
