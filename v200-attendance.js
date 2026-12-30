/* v200: حضور بالـQR — شاشة الكود للمدرس + قارئ للطالب + GPS */
(function(){
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var qrTimer=null, scanStream=null, scanRAF=null, lastToken=null;
  function cli(){ try{ return window.SB&&SB.client&&SB.client()||null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast&&toast(m); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){return r||{};},function(){return {error:{message:'مش عارفين نوصل بالسيرفر'}};}); }
  function ownerId(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function pageId(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function sheet(h){ try{ window.openSheet&&openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet&&closeSheet(); }catch(e){} }
  function stopQr(){ if(qrTimer){ clearInterval(qrTimer); qrTimer=null; } }
  function stopScan(){ if(scanRAF){ cancelAnimationFrame(scanRAF); scanRAF=null; } if(scanStream){ scanStream.getTracks().forEach(function(t){t.stop();}); scanStream=null; } }

  /* ---------- QR drawing ---------- */
  function drawQr(box, text){
    try{
      var qr=window.qrcode(0,'M'); qr.addData(text); qr.make();
      box.innerHTML=qr.createSvgTag({cellSize:5,margin:8});
      var svg=box.querySelector('svg'); if(svg){ svg.style.width='100%'; svg.style.height='auto'; svg.style.maxWidth='280px'; }
    }catch(e){ box.textContent='مش قادرين نرسم الكود'; }
  }

  /* ---------- owner screen ---------- */
  function ownerBtn(){
    if(!ownerId()) return;
    var sec=document.getElementById('tSec'); if(!sec) return;
    if(document.getElementById('qrOpenBtn')) return;
    var slotsBox=null;
    var secs=sec.querySelectorAll('.mg-sec');
    for(var i=0;i<secs.length;i++){ if(/مواعيدي/.test(secs[i].textContent||'')) { slotsBox=secs[i]; break; } }
    if(!slotsBox) return;
    var wrap=document.createElement('div'); wrap.className='mg-act';
    wrap.innerHTML='<button class="btn btn-p" id="qrOpenBtn">كود الحصة (QR)</button>';
    slotsBox.parentNode.insertBefore(wrap, slotsBox.nextSibling);
  }

  function openQr(){
    var item='t:'+ownerId();
    sheet('<h3>كود الحصة</h3><div id="qrBox" class="mg-fine">بنجيب…</div>'+
          '<div class="field"><label>الميعاد</label><select id="qrSlot" class="mg-in"></select></div>'+
          '<div class="mg-fine" id="qrTimer">الكود بيتغير كل ٦٠ ثانية</div>'+
          '<button class="close">إغلاق</button>');
    var sel=document.getElementById('qrSlot');
    rpc('teacher_slots_owner',{p_item:item}).then(function(r){
      var list=(r&&!r.error&&r.data)||[];
      if(!list.length){ document.getElementById('qrBox').textContent='مفيش مواعيد — ضيف ميعاد الأول'; return; }
      sel.innerHTML=list.map(function(s){
        return '<option value="'+esc(s.id)+'">'+esc(s.subject||'')+(s.grade?' · '+esc(s.grade):'')+' — '+(s.day!=null?DAYS[Number(s.day)]:'')+' '+(s.start_time||'')+'</option>';
      }).join('');
      sel.addEventListener('change',function(){ refreshQr(item); });
      refreshQr(item);
    });
  }

  function refreshQr(item){
    stopQr();
    var sel=document.getElementById('qrSlot'); var box=document.getElementById('qrBox');
    if(!sel||!box) return;
    var slot=sel.value; if(!slot) return;
    rpc('teacher_qr_issue',{p_item:item,p_slot:slot}).then(function(r){
      if(r&&r.error){ box.textContent=(r.error.message||'مش عارفين نجيب الكود'); return; }
      var tok=r.data&&r.data.token; if(!tok){ box.textContent='مش عارفين نجيب الكود'; return; }
      lastToken=tok;
      drawQr(box, tok);
      var left=60;
      var tEl=document.getElementById('qrTimer');
      qrTimer=setInterval(function(){
        left--;
        if(tEl) tEl.textContent='الكود بيتغير بعد '+left+' ثانية';
        if(left<=0){ clearInterval(qrTimer); refreshQr(item); }
      },1000);
    });
  }

  /* ---------- student scanner ---------- */
  function studentBtn(){
    if(!pageId()) return;
    if(document.getElementById('attScanBtn')) return;
    var app=document.getElementById('app'); if(!app) return;
    var signed=false; try{ signed=!!(window.SB&&SB.session&&SB.session()); }catch(e){}
    if(!signed) return;
    var sec=document.getElementById('tSec');
    var wrap=document.createElement('div'); wrap.className='mg-wrap';
    wrap.innerHTML='<div class="mg-act"><button class="btn btn-p" id="attScanBtn">سجّل حضوري بالـQR</button></div>';
    if(sec&&sec.parentNode) sec.parentNode.insertBefore(wrap, sec.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(wrap,tb); else app.appendChild(wrap); }
  }

  function openScan(){
    sheet('<h3>سجّل حضوري</h3><div id="attMsg" class="mg-fine">بنفتح الكاميرا…</div>'+
          '<video id="attVid" playsinline muted style="width:100%;border-radius:14px;background:#000;max-height:46vh"></video>'+
          '<canvas id="attCanvas" style="display:none"></canvas>'+
          '<button class="close">إغلاق</button>');
    startScan();
  }

  function msg(t,err){ var m=document.getElementById('attMsg'); if(m){ m.textContent=t; m.style.color=err?'#9B3324':'#1F6B3D'; } }

  function startScan(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      msg('المتصفح ده مش بيدعم الكاميرا',true); return;
    }
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(function(st){
      scanStream=st;
      var v=document.getElementById('attVid');
      if(!v){ stopScan(); return; }
      v.srcObject=st; v.play();
      msg('وجّه الكاميرا على كود المدرس');
      var cv=document.getElementById('attCanvas'); var ctx=cv.getContext('2d');
      function loop(){
        if(!scanStream) return;
        if(v.readyState===v.HAVE_ENOUGH_DATA){
          cv.width=v.videoWidth; cv.height=v.videoHeight;
          ctx.drawImage(v,0,0,cv.width,cv.height);
          var img=ctx.getImageData(0,0,cv.width,cv.height);
          if(window.jsQR){
            var code=window.jsQR(img.data,img.width,img.height,{inversionAttempts:'dontInvert'});
            if(code&&code.data){ stopScan(); submitToken(code.data); return; }
          }
        }
        scanRAF=requestAnimationFrame(loop);
      }
      scanRAF=requestAnimationFrame(loop);
    },function(){
      msg('لازم توافق على الكاميرا عشان تسجل الحضور',true);
    });
  }

  function submitToken(tok){
    msg('بناخد موقعك…');
    function send(lat,lng,acc){
      rpc('teacher_attend_scan',{p_token:tok,p_lat:lat,p_lng:lng,p_acc:acc}).then(function(r){
        if(r&&r.error){ msg((r.error.message||'حصلت مشكلة'),true); return; }
        var d=r.data||{};
        if(d.ok===false){ msg(d.error||'الكود مش صالح',true); return; }
        msg((d.msg||'اتسجل')+(d.distance!=null?(' · '+d.distance+' متر'):' · بدون موقع'),false);
        if(window.toast) toast(d.msg||'اتسجل');
      });
    }
    if(!navigator.geolocation){ send(null,null,null); return; }
    navigator.geolocation.getCurrentPosition(function(p){
      send(p.coords.latitude,p.coords.longitude,p.coords.accuracy);
    },function(){ send(null,null,null); },{enableHighAccuracy:true,timeout:8000,maximumAge:30000});
  }

  document.addEventListener('click',function(ev){
    var t=ev.target; if(!t||!t.closest) return;
    if(t.closest('#qrOpenBtn')){ openQr(); return; }
    if(t.closest('#attScanBtn')){ openScan(); return; }
  },false);

  var mo=new MutationObserver(function(){ setTimeout(tick,60); });
  function tick(){
    try{ ownerBtn(); }catch(e){}
    try{ studentBtn(); }catch(e){}
  }
  window.addEventListener('hashchange',function(){ setTimeout(tick,700); setTimeout(tick,2000); });
  document.addEventListener('visibilitychange',function(){ if(document.hidden) stopScan(); });
  setTimeout(tick,1500);
})();
