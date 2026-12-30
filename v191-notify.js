/* v191: الإشعارات المحفوظة — «اللي فاتك» + عدّاد غير مقروء + استدراك عند فتح التطبيق/رجوع النت */
(function(){
  var rows=[], unread=0, loading=false, lastAt=0;
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function when(s){
    try{
      var d=new Date(s), now=Date.now(), diff=(now-d.getTime())/1000;
      if(diff<60) return 'الآن';
      if(diff<3600) return Math.floor(diff/60)+' دقيقة';
      if(diff<86400) return Math.floor(diff/3600)+' ساعة';
      if(diff<172800) return 'امبارح';
      if(diff<604800) return Math.floor(diff/86400)+' يوم';
      return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
    }catch(e){ return ''; }
  }

  function paintBadge(){
    var nav=document.querySelector('.tabbar a[href="#/reqs"]');
    if(!nav) return;
    var b=nav.querySelector('.nbadge');
    if(unread>0){
      if(!b){ b=document.createElement('span'); b.className='nbadge'; nav.appendChild(b); }
      b.textContent=unread>99?'99+':String(unread);
    } else if(b){ b.remove(); }
  }

  function paintList(){
    var box=document.getElementById('pastBox');
    if(!box) return;
    var h='<div class="mg-sec">اللي فاتك'+(unread?' ('+unread+')':'')+'</div>';
    if(!rows.length){ h+='<div class="mg-fine">مفيش إشعارات لسه.</div>'; }
    else{
      h+=rows.slice(0,30).map(function(n){
        var isNew=!n.read_at;
        return '<div class="req" data-nid="'+esc(n.id)+'" style="margin-top:8px;'+(isNew?'border-inline-start:3px solid #0B5A49':'')+'">'+
          '<div class="req-name">'+esc(n.title||'إشعار')+'</div>'+
          '<div class="req-when" style="font-size:12.5px">'+esc(n.body||'')+'</div>'+
          '<div class="req-when" style="font-size:11.5px">'+esc(when(n.created_at))+(n.url?' · <a href="'+esc(n.url)+'">افتح</a>':'')+'</div>'+
          (isNew?'<div class="mg-act"><button class="mini" data-nread="'+esc(n.id)+'">تم</button></div>':'')+
          '</div>';
      }).join('');
      if(unread) h+='<div class="mg-act"><button class="mini" id="nReadAll">تحديد الكل كمقروء</button></div>';
    }
    box.innerHTML=h;
  }

  /* تاب «حسابي» في الشريط بيودّي على #/reqs، فالصندوق لازم يشتغل على الاتنين */
  function routeOk(){
    var h=location.hash||'';
    return h.indexOf('#/reqs')===0 || h.indexOf('#/accounts')===0;
  }
  function ensureBox(){
    var box=document.getElementById('pastBox');
    if(!routeOk()){ if(box && box.parentNode) box.remove(); return false; }
    var app=document.getElementById('app'); if(!app) return false;
    if(!box){
      box=document.createElement('div'); box.className='mg-wrap'; box.id='pastBox';
      box.innerHTML='<div class="mg-sec">اللي فاتك</div><div class="mg-fine">بنجيب…</div>';
    }
    /* أول حاجة تحت الهيدر — تبان من غير سكرول */
    var head=app.querySelector('.pagehead')||app.querySelector('header')||app.querySelector('.hero');
    if(head && head.parentNode===app){
      if(box.previousSibling!==head || box.parentNode!==app) app.insertBefore(box, head.nextSibling);
    } else if(box.parentNode!==app || box!==app.firstChild){
      app.insertBefore(box, app.firstChild);
    }
    return true;
  }

  function load(force){
    if(!signed()) { rows=[]; unread=0; paintBadge(); return; }
    var c=cli(); if(!c) return;
    if(loading) return;
    if(!force && Date.now()-lastAt < 20000) return;
    loading=true;
    c.rpc('notifications_list',{p_limit:50}).then(function(r){
      loading=false; lastAt=Date.now();
      if(r && !r.error && r.data){
        rows=r.data.rows||[]; unread=Number(r.data.unread||0);
        paintBadge(); paintList();
      }
    }, function(){ loading=false; });
  }

  function markRead(id){
    var c=cli(); if(!c) return;
    c.rpc('notification_read',{p_id:id}).then(function(){ load(true); });
  }
  function markAll(){
    var c=cli(); if(!c) return;
    c.rpc('notifications_read_all',{}).then(function(r){ toast('اتعلموا مقروء'); load(true); });
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.closest) return;
    if(t.closest('#nReadAll')){ markAll(); return; }
    var b=t.closest('[data-nread]');
    if(b){ markRead(b.getAttribute('data-nread')); }
  }, false);

  function tick(){
    if(ensureBox()){ if(!rows.length) load(false); else paintList(); }
    paintBadge();
  }

  window.addEventListener('online', function(){ load(true); });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) load(true); });
  window.addEventListener('focus', function(){ load(true); });
  window.addEventListener('hashchange', function(){ setTimeout(tick, 600); });
  setInterval(function(){ if(!document.hidden) { load(false); tick(); } }, 30000);

  var st=document.createElement('style');
  st.textContent='.nbadge{position:absolute;top:2px;inset-inline-end:14px;background:#B42318;color:#fff;border-radius:999px;font-size:10px;font-weight:900;padding:1px 5px;line-height:1.35}';
  document.head.appendChild(st);
  var navCss=document.createElement('style');
  navCss.textContent='.tabbar a{position:relative}';
  document.head.appendChild(navCss);

  setTimeout(function(){ load(true); tick(); }, 1800);
})();
