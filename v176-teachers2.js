/* v176: باب المدرسين — الطلبة + الحضور + حصص الطالب */
(function(){
  var busy=false;
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function sheet(h){ try{ window.openSheet && window.openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet && window.closeSheet(); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function signedIn(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function tid(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function oid(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function today(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  var ST={present:'حاضر',absent:'غايب',late:'متأخر',excused:'بعذر'};

  /* ---------- owner: students + attendance ---------- */
  function ownerBox(students, att, date){
    var h='<div class="mg-wrap" id="tSec2">';
    h+='<div class="mg-sec">طلبتي ('+students.length+')</div>';
    h+='<div class="mg-act"><button class="mini" id="tsPull">اسحب من الحجوزات المؤكدة</button></div>';
    if(students.length){
      students.forEach(function(s){
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(s.name||'')+(s.active?'':' <span class="mg-fine">(متوقف)</span>')+'</div>'+
           '<div class="req-when" style="font-size:12px">'+esc(s.phone||'')+(s.grade?' · '+esc(s.grade):'')+(s.group_name?' · '+esc(s.group_name):'')+'</div>'+
           '<div class="req-when" style="font-size:12px">حضر '+esc(String(s.attended||0))+' · غاب '+esc(String(s.absent||0))+'</div>'+
           '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
           '<button class="mini" data-attp="'+esc(s.id)+'">حاضر</button>'+
           '<button class="mini" data-atta="'+esc(s.id)+'">غايب</button>'+
           '<button class="mini" data-attl="'+esc(s.id)+'">سجل الحضور</button>'+
           '<button class="mini" data-stdel="'+esc(s.id)+'">إيقاف</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش طلبة لسه — ضيف واحد أو اسحب من الحجوزات.</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف طالب</div>'+
      '<div class="field"><label>الاسم</label><input id="stName" type="text" maxlength="40"></div>'+
      '<div class="field"><label>الموبايل</label><input id="stPhone" type="tel" maxlength="11" dir="ltr" placeholder="01xxxxxxxxx"></div>'+
      '<div class="field"><label>الصف</label><input id="stGrade" type="text" maxlength="40"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="stAdd">ضيف الطالب</button></div></div>';
    h+='<div class="mg-sec">الحضور</div>';
    h+='<div class="field"><label>تاريخ الحصة</label><input id="attDay" type="date" dir="ltr" value="'+esc(date)+'"></div>';
    if(att.length){
      att.slice(0,40).forEach(function(a){
        h+='<div class="req-when" style="font-size:12px;margin-top:6px">'+esc(a.day)+' · '+esc(a.student_name||'')+' · '+esc(ST[a.status]||a.status)+(a.by_who==='student'?' <span class="mg-fine">(سجّله الطالب)</span>':'')+'</div>';
      });
    } else h+='<div class="mg-fine">مفيش تسجيل حضور لسه.</div>';
    h+='</div>';
    return h;
  }

  function paintOwner(){
    var id=oid(); if(!id) return;
    var item='t:'+id;
    var app=document.getElementById('app'); if(!app) return;
    var old=document.getElementById('tSec2'); if(old) old.remove();
    if(busy) return; busy=true;
    Promise.all([ rpc('teacher_students_list',{p_item:item}), rpc('attendance_list',{p_item:item}) ]).then(function(res){
      busy=false;
      if(oid()!==id) return;
      if(res[0] && res[0].error && /الصلاحية/.test(msg(res[0])||'')) return;
      var d=document.getElementById('attDay');
      var day=(d&&d.value)||today();
      var box=document.createElement('div');
      box.innerHTML=ownerBox(res[0]&&(res[0].data||[])||[], res[1]&&(res[1].data||[])||[], day);
      var sec=box.firstChild, t1=document.getElementById('tSec'), tb=app.querySelector('.tabbar');
      if(t1&&t1.parentNode) t1.parentNode.insertBefore(sec,t1.nextSibling);
      else if(tb) app.insertBefore(sec,tb);
      else app.appendChild(sec);
    }, function(){ busy=false; });
  }

  /* ---------- student: my sessions on the teacher page ---------- */
  function studentBox(rows, id){
    var mine=(rows||[]).filter(function(r){ return String(r.teacher_id)===String(id); });
    if(!mine.length) return '';
    var h='<div class="mg-wrap" id="tSec3"><div class="mg-sec">حصصي مع المدرس</div>';
    mine.forEach(function(r){
      h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(r.subject||'')+(r.grade?' — '+esc(r.grade):'')+'</div>'+
         '<div class="req-when" style="font-size:12px">'+esc(r.day_text||'')+' '+esc(r.period||'')+
         (r.next_date?' · الجاية '+esc(r.next_date):'')+' · '+(r.status==='confirmed'?'مؤكد':'مستني تأكيد')+'</div></div>';
    });
    h+='<div class="mg-act"><button class="mini" id="attByRef">سجّل حضورك برقم الحجز</button></div></div>';
    return h;
  }

  function paintStudent(){
    var id=tid(); if(!id) return;
    if(!signedIn()) { var o=document.getElementById('tSec3'); if(o) o.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    var old=document.getElementById('tSec3'); if(old) old.remove();
    rpc('my_teacher_sessions').then(function(r){
      if(tid()!==id) return;
      var html=studentBox(r&&!r.error?(r.data||[]):[], id);
      if(!html) return;
      var box=document.createElement('div'); box.innerHTML=html;
      var sec=box.firstChild;
      var qa=document.getElementById('qaBox');
      if(qa&&qa.parentNode) qa.parentNode.insertBefore(sec,qa);
      else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
    });
  }

  function attByRefSheet(){
    sheet('<h3>سجّل حضورك</h3><p>اكتب رقم الحجز اللي المدرس أكّده.</p>'+
      '<div class="field"><label>رقم الحجز</label><input id="arRef" type="text" dir="ltr" maxlength="10" placeholder="ABC123"></div>'+
      '<div class="rev-msg" id="arMsg"></div>'+
      '<button class="btn btn-p" id="arGo">سجّل حاضر</button><button class="close">إلغاء</button>');
    var b=document.getElementById('arGo');
    b&&b.addEventListener('click',function(){
      var ref=(document.getElementById('arRef').value||'').trim();
      var m=document.getElementById('arMsg');
      if(!ref){ m.textContent='اكتب رقم الحجز'; return; }
      b.disabled=true;
      rpc('attendance_mark_by_ref',{p_ref:ref,p_status:'present'}).then(function(r){
        b.disabled=false;
        if(r.error){ m.textContent=msg(r)||'حصلت مشكلة'; return; }
        closeS(); toast('اتسجل حضورك'); paintStudent();
      });
    });
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('[data-attp],[data-atta],[data-attl],[data-stdel],#stAdd,#tsPull,#attByRef'):null;
    if(!b) return;
    var id=oid(), item='t:'+id;
    var day=(document.getElementById('attDay')||{}).value||today();
    var p=b.getAttribute('data-attp'), a=b.getAttribute('data-atta'), l=b.getAttribute('data-attl'), del=b.getAttribute('data-stdel');
    if(p||a){
      rpc('attendance_mark',{p_item:item,p_student:p||a,p_day:day,p_status:p?'present':'absent'}).then(function(r){
        if(r.error){ toast(msg(r)); return; } toast(p?'اتسجل حاضر':'اتسجل غايب'); paintOwner();
      }); return;
    }
    if(l){
      rpc('attendance_student_history',{p_item:item,p_student:l}).then(function(r){
        var rows=(r&&!r.error?(r.data||[]):[]);
        sheet('<h3>سجل الحضور</h3>'+(rows.length?rows.map(function(x){return '<div class="req-when" style="font-size:12.5px;margin-top:6px">'+esc(x.day)+' · '+esc(ST[x.status]||x.status)+'</div>';}).join(''):'<div class="mg-fine">مفيش سجل.</div>')+'<button class="close">إغلاق</button>');
      }); return;
    }
    if(del){ rpc('teacher_student_del',{p_id:del}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتوقف'); paintOwner(); }); return; }
    if(b.id==='stAdd'){
      var payload={name:(document.getElementById('stName').value||'').trim(), phone:(document.getElementById('stPhone').value||'').trim(), grade:(document.getElementById('stGrade').value||'').trim()};
      if(payload.name.length<2){ toast('اكتب الاسم'); return; }
      rpc('teacher_student_save',{p_item:item,p_payload:payload}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضاف'); paintOwner(); }); return;
    }
    if(b.id==='tsPull'){
      rpc('teacher_students_from_bookings',{p_item:item}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضاف '+((r.data||{}).added||0)+' طالب'); paintOwner(); }); return;
    }
    if(b.id==='attByRef'){ attByRefSheet(); return; }
  });

  function tick(){
    if(oid()) paintOwner();
    else if(tid()) paintStudent();
  }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 900); });
  setInterval(tick, 6000);
  setTimeout(tick, 2200);
})();
