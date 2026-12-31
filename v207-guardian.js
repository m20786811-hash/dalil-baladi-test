/* v201: حساب ولي الأمر — طلب ربط، موافقة الطالب أو المدرس، وشاشة «ابني» (قراءة فقط) */
(function(){
  var links=[], pending=[], students=[], busy=false, lastRoute='';

  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function uid(){ try{ return (window.SB && SB.uid && SB.uid()) || ''; }catch(e){ return ''; } }
  function sheet(h){ try{ window.openSheet && openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet && closeSheet(); }catch(e){} }
  function rpc(n,a){
    var c=cli(); if(!c) return Promise.resolve({ok:false,msg:'مفيش نت'});
    return c.rpc(n,a||{}).then(function(r){ return (r&&r.data)||{ok:false,msg:'مفيش رد'}; },
                               function(e){ return {ok:false,msg:(e&&e.message)||'مش عارفين نوصل بالسيرفر'}; });
  }
  function when(s){
    try{ var d=new Date(s), diff=(Date.now()-d.getTime())/1000;
      if(diff<3600) return Math.floor(diff/60)+' دقيقة';
      if(diff<86400) return Math.floor(diff/3600)+' ساعة';
      if(diff<172800) return 'امبارح';
      return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
    }catch(e){ return ''; }
  }
  function dayName(n){ return ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][n]||''; }
  function hm(t){ return String(t||'').slice(0,5); }

  var ST={pending:'مستني موافقة',approved:'متأكد',rejected:'مرفوض',revoked:'اتفك'};
  var STC={pending:'#8A6D1F',approved:'#0B5A49',rejected:'#9B3324',revoked:'#7A7A7A'};

  function teacherIdFromHash(){
    var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:'';
  }
  function ownerIdFromHash(){
    var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:'';
  }
  function routeOk(){ var h=location.hash||''; return h.indexOf('#/reqs')===0 || h.indexOf('#/accounts')===0; }

  /* ---------- صندوق «متابعة الأبناء» في حسابي ---------- */
  function ensureBox(){
    var box=document.getElementById('gdBox');
    if(!routeOk()){ if(box&&box.parentNode) box.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(!box){
      box=document.createElement('div'); box.className='mg-wrap'; box.id='gdBox';
      app.insertBefore(box, app.firstChild);
      load();
    }
    paintBox();
  }

  function load(){
    if(busy||!signed()) return; busy=true;
    Promise.all([rpc('guardian_list'),rpc('guardian_pending'),rpc('guardian_teacher_students')]).then(function(r){
      busy=false;
      if(r[0]&&r[0].ok) links=r[0].items||[];
      if(r[1]&&r[1].ok) pending=r[1].items||[];
      if(r[2]&&r[2].ok) students=r[2].items||[];
      paintBox(); paintOwner();
    });
  }

  function paintBox(){
    var box=document.getElementById('gdBox'); if(!box) return;
    var h='<div class="mg-sec">متابعة الأبناء</div>';
    if(pending.length){
      h+='<div class="mg-fine" style="margin-bottom:6px">طلبات مستنية موافقتك:</div>';
      h+=pending.map(function(p){
        return '<div class="req" style="margin-top:8px;border-inline-start:3px solid #8A6D1F">'+
          '<div class="req-name">'+esc(p.guardian||'ولي أمر')+' ('+esc(p.relation||'ولي أمر')+')</div>'+
          '<div class="req-when" style="font-size:12px">على: '+esc(p.teacher||'مدرس')+' · '+esc(when(p.created_at))+'</div>'+
          '<div class="mg-act"><button class="mini" data-gok="'+esc(p.id)+'">موافق</button>'+
          '<button class="mini" data-gno="'+esc(p.id)+'">رفض</button></div></div>';
      }).join('');
    }
    if(!links.length){
      h+='<div class="mg-fine">لسه مضفتش حد. افتح صفحة مدرس ابنك واضغط «أنا ولي أمر — تابع ابني».</div>';
    }else{
      h+=links.map(function(l){
        var st=l.status||'pending';
        return '<div class="req" style="margin-top:8px">'+
          '<div class="req-name">'+esc(l.student_name||l.student_phone||'طالب')+
            ' <span style="font-size:11.5px;color:'+(STC[st]||'#666')+'">· '+esc(ST[st]||st)+'</span></div>'+
          '<div class="req-when" style="font-size:12px">'+esc(l.teacher||'')+(l.relation?' · '+esc(l.relation):'')+'</div>'+
          '<div class="mg-act">'+
            (st==='approved'?'<button class="mini" data-gview="'+esc(l.id)+'">افتح بيانات ابني</button>':'')+
            (st!=='revoked'?'<button class="mini" data-grev="'+esc(l.id)+'">فك الربط</button>':'')+
          '</div></div>';
      }).join('');
    }
    box.innerHTML=h;
  }

  /* ---------- زر «أنا ولي أمر» على صفحة المدرس ---------- */
  function ensureTeacherBtn(){
    var tid=teacherIdFromHash();
    var old=document.getElementById('gdAddBtn');
    if(!tid||!signed()){ if(old&&old.parentNode) old.parentNode.remove(); return; }
    if(old) return;
    var app=document.getElementById('app'); if(!app) return;
    var wrap=document.createElement('div'); wrap.className='mg-wrap'; wrap.id='gdAddWrap';
    wrap.innerHTML='<div class="mg-act"><button class="btn btn-p" id="gdAddBtn">أنا ولي أمر — تابع ابني</button></div>';
    var sec=document.getElementById('tSec');
    if(sec&&sec.parentNode) sec.parentNode.insertBefore(wrap, sec.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(wrap,tb); else app.appendChild(wrap); }
  }

  function openRequest(){
    var tid=teacherIdFromHash(); if(!tid) return;
    sheet('<h3>متابعة ابني</h3>'+
      '<div class="mg-fine" style="margin-bottom:8px">اكتب رقمك انت اللي المدرس يعرفك بيه — هو اللي مسجّله في قايمة طلابه، مش رقم ابنك.</div>'+
      '<input id="gdPhone" type="tel" inputmode="tel" placeholder="رقم ولي الأمر" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="gdName" type="text" placeholder="اسم الطالب (ابنك)" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<select id="gdRel" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:10px">'+
        '<option>ولي أمر</option><option>الأب</option><option>الأم</option><option>أخ / أخت</option></select>'+
      '<div class="mg-fine" id="gdMsg"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="gdSend">ابعت الطلب</button></div>'+
      '<button class="close">إغلاق</button>');
  }

  function sendRequest(){
    var tid=teacherIdFromHash();
    var ph=(document.getElementById('gdPhone')||{}).value||'';
    var nm=(document.getElementById('gdName')||{}).value||'';
    var rel=(document.getElementById('gdRel')||{}).value||'ولي أمر';
    var m=document.getElementById('gdMsg');
    if(m){ m.textContent='بنبعت…'; m.style.color='#1F6B3D'; }
    rpc('guardian_request',{p_teacher:tid,p_phone:ph,p_name:nm,p_relation:rel}).then(function(r){
      if(m){ m.textContent=r.msg||''; m.style.color=r.ok?'#1F6B3D':'#9B3324'; }
      if(r.ok){ toast(r.msg||'تم إرسال الطلب'); load(); setTimeout(closeS,1400); }
    });
  }

  /* ---------- طلبات المدرس على صفحته ---------- */
  function paintOwner(){
    var tid=ownerIdFromHash();
    var box=document.getElementById('gdOwnerBox');
    if(!tid||!signed()){ if(box&&box.parentNode) box.remove(); return; }
    var mine=pending.filter(function(p){ return String(p.teacher_id)===String(tid); });
    var app=document.getElementById('app'); if(!app) return;
    if(!box){
      box=document.createElement('div'); box.className='mg-wrap'; box.id='gdOwnerBox';
      var sec=document.getElementById('tSec');
      if(sec&&sec.parentNode) sec.parentNode.insertBefore(box, sec.nextSibling);
      else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(box,tb); else app.appendChild(box); }
    }
    if(!mine.length){ box.innerHTML=''; box.style.display='none'; return; }
    box.style.display='';
    box.innerHTML='<div class="mg-sec">طلبات ربط أولياء أمور ('+mine.length+')</div>'+
      mine.map(function(p){
        var matched=!!(p.student&&p.student.length);
        var opts='<option value="">اختار الطالب من قايمتك</option>'+students.map(function(st){
          return '<option value="'+esc(st.id)+'">'+esc(st.name||'')+(st.phone?' · '+esc(st.phone):'')+'</option>';
        }).join('');
        return '<div class="req" style="margin-top:8px;border-inline-start:3px solid #8A6D1F">'+
          '<div class="req-name">'+esc(p.guardian||'ولي أمر')+' ('+esc(p.relation||'')+')</div>'+
          '<div class="req-when" style="font-size:12px">'+(matched?'الطالب: '+esc(p.student):'اسم مكتوب: '+esc(p.note||'—'))+' · '+esc(when(p.created_at))+'</div>'+
          (matched?'<div class="mg-act"><button class="mini" data-gok="'+esc(p.id)+'">موافق</button><button class="mini" data-gno="'+esc(p.id)+'">رفض</button></div>'
                 :'<select id="gsel-'+esc(p.id)+'" style="width:100%;padding:9px;border-radius:10px;border:1px solid #d8d2c4;margin-top:6px">'+opts+'</select>'+
                  '<div class="mg-act"><button class="mini" data-gattach="'+esc(p.id)+'">اربط الطالب</button><button class="mini" data-gno="'+esc(p.id)+'">رفض</button></div>')+
          '</div>';
      }).join('');
  }

  /* ---------- شاشة «ابني» ---------- */
  function openChild(id){
    sheet('<h3>بيانات ابني</h3><div class="mg-fine" id="gdChildMsg">بنجيب البيانات…</div><button class="close">إغلاق</button>');
    rpc('guardian_child',{p_id:id}).then(function(r){
      var m=document.getElementById('gdChildMsg'); if(!m) return;
      if(!r.ok){ m.textContent=r.msg||'مش عارفين نجيب البيانات'; m.style.color='#9B3324'; return; }
      var h='<div style="font-weight:800;font-size:15px;margin-bottom:6px">'+esc(r.name||'')+'</div>'+
            '<div class="mg-fine" style="margin-bottom:8px">'+esc(r.teacher||'')+' · '+esc(r.relation||'')+'</div>';
      var s=r.summary||{};
      h+='<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'+
         '<span class="pill-spec">حضر: '+(s.present||0)+'</span>'+
         '<span class="pill-spec">غاب: '+(s.absent||0)+'</span>'+
         '<span class="pill-spec">متأخر: '+(s.late||0)+'</span></div>';
      if(r.no_account){
        h+='<div class="mg-fine" style="color:#8A6D1F">الطالب ده لسه ماعملش حساب، فالحضور مش بيتسجل. الحجوزات تحت.</div>';
      }
      var att=r.attendance||[];
      if(att.length){
        h+='<div class="mg-sec">آخر الحضور</div>';
        h+=att.slice(0,10).map(function(a){
          var c=a.status==='present'?'#0B5A49':(a.status==='absent'?'#9B3324':'#8A6D1F');
          var t=a.status==='present'?'حضر':(a.status==='absent'?'غاب':(a.status==='late'?'متأخر':esc(a.status||'')));
          return '<div class="req" style="margin-top:6px"><div class="req-name" style="font-size:13px">'+esc(a.day||'')+
            ' · '+esc(a.subject||'')+' <span style="color:'+c+'">· '+t+'</span></div>'+
            (a.note?'<div class="req-when" style="font-size:11.5px">'+esc(a.note)+'</div>':'')+'</div>';
        }).join('');
      }
      var sl=r.slots||[];
      if(sl.length){
        h+='<div class="mg-sec">مواعيد المدرس</div>';
        h+=sl.slice(0,8).map(function(x){
          return '<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(dayName(x.day))+' · '+esc(hm(x.start_time))+'–'+esc(hm(x.end_time))+' · '+esc(x.subject||'')+'</div>';
        }).join('');
      }
      var pay=r.payments||[];
      h+='<div class="mg-sec">الحجوزات والدفع</div>';
      if(!pay.length){ h+='<div class="mg-fine">مفيش حجوزات.</div>'; }
      else{
        h+=pay.slice(0,10).map(function(b){
          return '<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(b.day_text||'')+' · '+esc(b.period||'')+
            ' · '+esc(b.subject||'')+' <b>'+esc(b.status||'')+'</b>'+(b.ref?' · '+esc(b.ref):'')+'</div>';
        }).join('');
      }
      m.outerHTML=h;
    });
  }

  function respond(id,act){
    rpc('guardian_respond',{p_id:id,p_action:act}).then(function(r){
      toast(r.msg||'');
      load();
    });
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button,a'):null; if(!t) return;
    if(t.id==='gdAddBtn'){ e.preventDefault(); openRequest(); return; }
    if(t.id==='gdSend'){ e.preventDefault(); sendRequest(); return; }
    var gok=t.getAttribute&&t.getAttribute('data-gok');
    if(gok){ e.preventDefault(); respond(gok,'approve'); return; }
    var gno=t.getAttribute&&t.getAttribute('data-gno');
    if(gno){ e.preventDefault(); respond(gno,'reject'); return; }
    var gv=t.getAttribute&&t.getAttribute('data-gview');
    if(gv){ e.preventDefault(); openChild(gv); return; }
    var ga=t.getAttribute&&t.getAttribute('data-gattach');
    if(ga){
      e.preventDefault();
      var sel=document.getElementById('gsel-'+ga);
      if(!sel||!sel.value){ toast('اختار الطالب الأول'); return; }
      rpc('guardian_attach',{p_link:ga,p_ts:sel.value}).then(function(r){ toast(r.msg||''); load(); });
      return;
    }
    var gr=t.getAttribute&&t.getAttribute('data-grev');
    if(gr){
      e.preventDefault();
      rpc('guardian_revoke',{p_id:gr}).then(function(r){ toast(r.msg||''); load(); });
      return;
    }
  },true);

  function tick(){
    var r=(location.hash||'');
    var changed=(r!==lastRoute); lastRoute=r;
    if(!signed()){
      ['gdBox','gdAddWrap','gdOwnerBox'].forEach(function(id){ var el=document.getElementById(id); if(el&&el.parentNode) el.parentNode.removeChild(el); });
      return;
    }
    ensureBox();
    ensureTeacherBtn();
    paintOwner();
    if(changed) load();
  }

  var mo=new MutationObserver(function(){ setTimeout(tick,80); });
  function boot(){
    try{ mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true}); }catch(e){}
    window.addEventListener('hashchange',function(){ setTimeout(tick,500); });
    setTimeout(tick,1500);
    setInterval(tick,15000);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
