/* v175: باب المدرسين — مواعيد (مادة × صف)، مجموعات، طلب حجز، أسعار، مراجعة محتوى */
(function(){
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var busy=false, lastKey='';

  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function sheet(h){ try{ window.openSheet && window.openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet && window.closeSheet(); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function hm(t){ if(!t) return ''; var p=String(t).split(':'); var h=parseInt(p[0],10), m=p[1]||'00';
    var ap = h>=12 ? 'م' : 'ص'; var hh = h%12; if(hh===0) hh=12; return hh+':'+m+' '+ap; }
  function itemOf(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m ? 't:'+m[1] : ''; }
  function ownerId(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m ? m[1] : ''; }
  function isAdminRoute(){ return /^#\/admin/.test(location.hash||''); }
  function signedIn(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }

  /* ---------- public teacher page ---------- */
  function pubHTML(card, groups, slots){
    var h='<div class="mg-wrap" id="tSec">';
    var pm = card && card.price_month ? String(card.price_month) : '';
    var ps = card && card.price_session ? String(card.price_session) : '';
    if(pm || ps){
      h+='<div class="mg-sec">الأسعار</div>';
      if(pm) h+='<div class="req" style="margin-top:8px"><div class="req-name">شهري</div><div class="req-when" style="font-size:13px">'+esc(pm)+'</div></div>';
      if(ps) h+='<div class="req" style="margin-top:8px"><div class="req-name">بالحصة</div><div class="req-when" style="font-size:13px">'+esc(ps)+'</div></div>';
    }
    if(card && card.grades && card.grades.length){
      h+='<div class="mg-fine" style="margin-top:8px">الصفوف: '+esc(card.grades.join(' · '))+'</div>';
    }
    if(slots && slots.length){
      h+='<div class="mg-sec">مواعيد متاحة للحجز</div>';
      var bySub={}, order=[];
      slots.forEach(function(s){ var k=String(s.subject||'')+'|'+String(s.grade||''); if(!bySub[k]){ bySub[k]=[]; order.push(k); } bySub[k].push(s); });
      order.forEach(function(k){
        var arr=bySub[k], f=arr[0];
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(f.subject||'')+(f.grade?' · '+esc(f.grade):'')+(f.stage?' ('+esc(f.stage)+')':'')+'</div>';
        arr.forEach(function(s){
          var full = Number(s.taken||0) >= Number(s.capacity||1);
          var label = DAYS[Number(s.day)] + ' · ' + (s.period ? esc(s.period) : hm(s.start_time) + (s.end_time ? ' – ' + hm(s.end_time) : ''));
          h+='<div class="req-when" style="font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px">'+
             '<span>'+label+(full?' · <b style="color:#A33">مكتمل</b>':'')+'</span>'+
             (full?'':'<button class="mini" data-tbook="'+esc(s.id)+'" data-tsub="'+esc(f.subject||'')+'" data-tgrade="'+esc(f.grade||'')+'" data-tlabel="'+esc(label)+'">احجز</button>')+
             '</div>';
        });
        h+='</div>';
      });
    }
    if(groups && groups.length){
      h+='<div class="mg-sec">جدول المجموعات</div>';
      groups.forEach(function(g){
        var when = (g.day!=null? DAYS[Number(g.day)] : '') + (g.start_time ? ' · '+hm(g.start_time)+(g.end_time?' – '+hm(g.end_time):'') : '');
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(g.subject||'')+(g.grade?' — '+esc(g.grade):'')+(g.stage?' ('+esc(g.stage)+')':'')+'</div>'+
           '<div class="req-when" style="font-size:12px">'+esc(when)+(g.place?' · '+esc(g.place):'')+(g.price?' · '+esc(g.price):'')+(g.capacity?' · عدد '+esc(String(g.capacity)):'')+'</div>'+
           (g.note?'<div class="req-when" style="font-size:12px">'+esc(g.note)+'</div>':'')+'</div>';
      });
    }
    h+='</div>';
    return h;
  }

  /* بنتأكد إن المستخدم بيكتب في خانة جوه القسم — ساعتها منعيدش الرسم */
  function typingIn(sec){
    try{
      var a=document.activeElement; if(!a||!sec.contains(a)) return false;
      var tg=String(a.tagName||'').toUpperCase();
      return tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT';
    }catch(e){ return false; }
  }
  function paintPublic(){
    var item=itemOf(); if(!item) return;
    var app=document.getElementById('app'); if(!app) return;
    var cur=document.getElementById('tSec');
    if(cur && typingIn(cur)) return;
    if(busy) return; busy=true;
    Promise.all([
      rpc('teacher_card',{p_item:item}),
      rpc('teacher_groups_public',{p_item:item}),
      rpc('teacher_slots_public',{p_item:item})
    ]).then(function(res){
      busy=false;
      if(itemOf()!==item) return;
      var card = res[0] && !res[0].error ? res[0].data : null;
      var groups = res[1] && !res[1].error ? (res[1].data||[]) : [];
      var slots = res[2] && !res[2].error ? (res[2].data||[]) : [];
      if(!card && !groups.length && !slots.length) return;
      var sig=JSON.stringify([card,groups,slots]);
      var have=document.getElementById('tSec');
      if(have && have.getAttribute('data-sig')===sig) return;
      var box=document.createElement('div');
      box.innerHTML=pubHTML(card, groups, slots);
      var sec=box.firstChild;
      sec.setAttribute('data-sig',sig);
      if(have && have.parentNode) have.remove();
      var qa=document.getElementById('qaBox'), tb=app.querySelector('.tabbar');
      if(qa&&qa.parentNode) qa.parentNode.insertBefore(sec,qa);
      else if(tb) app.insertBefore(sec,tb);
      else app.appendChild(sec);
    }, function(){ busy=false; });
  }

  function bookSheet(item, slotId, subject, grade, label){
    if(!signedIn()){ toast('سجّل دخول الأول عشان تبعت طلب حجز'); return; }
    sheet('<h3>طلب حجز</h3>'+
      '<p>'+esc(subject||'')+(grade?' — '+esc(grade):'')+'<br><b>'+esc(label||'')+'</b></p>'+
      '<div class="field"><label>اسمك</label><input id="tbName" type="text" maxlength="40" placeholder="الاسم"></div>'+
      '<div class="field"><label>موبايلك</label><input id="tbPhone" type="tel" maxlength="11" dir="ltr" placeholder="01xxxxxxxxx"></div>'+
      '<div class="field"><label>ملاحظة (اختياري)</label><input id="tbNote" type="text" maxlength="120" placeholder="مثلاً: الصف الثالث الإعدادي"></div>'+
      '<div class="rev-msg" id="tbMsg"></div>'+
      '<button class="btn btn-p" id="tbSend">ابعت الطلب</button><button class="close">إلغاء</button>');
    var btn=document.getElementById('tbSend');
    btn&&btn.addEventListener('click',function(){
      var nm=(document.getElementById('tbName').value||'').trim();
      var ph=(document.getElementById('tbPhone').value||'').replace(/[^0-9]/g,'');
      var nt=(document.getElementById('tbNote').value||'').trim();
      var m=document.getElementById('tbMsg');
      if(nm.length<2){ m.textContent='اكتب اسمك'; return; }
      if(!/^01[0-9]{9}$/.test(ph)){ m.textContent='رقم الموبايل لازم ١١ رقم ويبدأ بـ 01'; return; }
      btn.disabled=true; m.textContent='بنبعت…';
      rpc('booking_create_teacher',{p_item:item,p_name:nm,p_phone:ph,p_slot:slotId,p_note:nt||null}).then(function(r){
        btn.disabled=false;
        if(r.error){ m.textContent=msg(r)||'حصلت مشكلة'; return; }
        var d=r.data||{};
        closeS();
        toast('طلبك راح للمدرس — رقم الحجز '+String(d.ref_code||''));
        paintPublic();
      });
    });
  }

  /* ---------- owner screen ---------- */
  function ownerHTML(item, card, slots, groups, bookings){
    var h='<div class="mg-wrap" id="tSec"><div class="mg-sec">الأسعار</div>'+
      '<div class="field"><label>سعر الشهر</label><input id="tpMonth" type="text" maxlength="40" value="'+esc(card&&card.price_month||'')+'" placeholder="مثال: ٣٠٠ جنيه"></div>'+
      '<div class="field"><label>سعر الحصة</label><input id="tpSess" type="text" maxlength="40" value="'+esc(card&&card.price_session||'')+'" placeholder="مثال: ٧٥ جنيه"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="tpSave">احفظ الأسعار</button></div>';
    h+='<div class="mg-sec">مواعيدي (مادة × صف)</div>';
    if(slots.length){
      slots.forEach(function(s){
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(s.subject||'')+(s.grade?' · '+esc(s.grade):'')+' <span class="mg-fine">'+DAYS[Number(s.day)]+' '+(s.period?esc(s.period):hm(s.start_time))+' · '+esc(String(s.taken||0))+'/'+esc(String(s.capacity||1))+'</span></div>'+
           '<div class="mg-act"><button class="mini" data-tsdel="'+esc(s.id)+'">امسح</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش مواعيد لسه.</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف ميعاد</div>'+
      '<div class="field"><label>المادة</label><input id="tsSub" type="text" maxlength="40" placeholder="مثال: علوم"></div>'+
      '<div class="field"><label>الصف</label><input id="tsGrade" type="text" maxlength="40" placeholder="مثال: الثالث الإعدادي"></div>'+
      '<div class="field"><label>اليوم</label><select id="tsDay">'+DAYS.map(function(d,i){return '<option value="'+i+'">'+d+'</option>'}).join('')+'</select></div>'+
      '<div class="field"><label>من (مثال 17:00)</label><input id="tsFrom" type="text" dir="ltr" placeholder="17:00"></div>'+
      '<div class="field"><label>لـ (اختياري)</label><input id="tsTo" type="text" dir="ltr" placeholder="18:30"></div>'+
      '<div class="field"><label>عدد الطلبة في الميعاد</label><input id="tsCap" type="number" min="1" max="50" value="1"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="tsAdd">ضيف الميعاد</button></div></div>';
    h+='<div class="mg-sec">جدول المجموعات</div>';
    if(groups.length){
      groups.forEach(function(g){
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(g.subject||'')+(g.grade?' — '+esc(g.grade):'')+' <span class="mg-fine">'+(g.day!=null?DAYS[Number(g.day)]:'')+' '+(g.start_time?hm(g.start_time):'')+(g.price?' · '+esc(g.price):'')+'</span></div>'+
           '<div class="mg-act"><button class="mini" data-tgdel="'+esc(g.id)+'">امسح</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش مجموعات لسه.</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف مجموعة</div>'+
      '<div class="field"><label>المادة</label><input id="tgSub" type="text" maxlength="40"></div>'+
      '<div class="field"><label>الصف</label><input id="tgGrade" type="text" maxlength="40" placeholder="مثال: الثاني الثانوي"></div>'+
      '<div class="field"><label>اليوم</label><select id="tgDay"><option value="">—</option>'+DAYS.map(function(d,i){return '<option value="'+i+'">'+d+'</option>'}).join('')+'</select></div>'+
      '<div class="field"><label>من</label><input id="tgFrom" type="text" dir="ltr" placeholder="17:00"></div>'+
      '<div class="field"><label>لـ</label><input id="tgTo" type="text" dir="ltr" placeholder="19:00"></div>'+
      '<div class="field"><label>المكان</label><input id="tgPlace" type="text" maxlength="80"></div>'+
      '<div class="field"><label>السعر</label><input id="tgPrice" type="text" maxlength="40"></div>'+
      '<div class="field"><label>عدد الطلبة</label><input id="tgCap" type="number" min="1" max="100"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="tgAdd">ضيف المجموعة</button></div></div>';
    h+='<div class="mg-sec">طلبات الحجز</div>';
    if(bookings.length){
      bookings.forEach(function(b){
        var st=b.status==='confirmed'?'مؤكد':(b.status==='canceled'?'ملغي':(b.status==='done'?'خلص':'مستني'));
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(b.name||'')+' · '+esc(b.subject||'')+(b.grade?' — '+esc(b.grade):'')+'</div>'+
          '<div class="req-when" style="font-size:12px">'+esc(b.day_text||'')+' '+esc(b.period||'')+' · '+esc(b.phone||'')+' · '+st+(b.alt_day?' · اقترحت '+esc(b.alt_day)+' '+esc(b.alt_period||''):'')+'</div>'+
          '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
          '<button class="mini" data-tbconf="'+esc(b.id)+'">تأكيد</button>'+
          '<button class="mini" data-tbprop="'+esc(b.id)+'">اقترح ميعاد</button>'+
          '<button class="mini" data-tbcanc="'+esc(b.id)+'">إلغاء</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش طلبات لسه.</div>';
    h+='</div>';
    return h;
  }

  function paintOwner(){
    var id=ownerId(); if(!id) return;
    var item='t:'+id;
    var app=document.getElementById('app'); if(!app) return;
    var cur=document.getElementById('tSec');
    /* متلمسش الفورم وانت بتكتب جواه: الرسم المتكرر كان بيمسح اللي المستخدم كتبه */
    if(cur && typingIn(cur)) return;
    if(busy) return; busy=true;
    Promise.all([
      rpc('teacher_card',{p_item:item}),
      rpc('teacher_slots_owner',{p_item:item}),
      rpc('teacher_groups_owner',{p_item:item}),
      rpc('teacher_booking_list',{p_item:item})
    ]).then(function(res){
      busy=false;
      if(ownerId()!==id) return;
      if(res[1] && res[1].error && /الصلاحية/.test(msg(res[1])||'')) return;
      var sig=JSON.stringify([res[0]&&res[0].data, res[1]&&res[1].data, res[2]&&res[2].data, res[3]&&res[3].data]);
      var have=document.getElementById('tSec');
      if(have && have.getAttribute('data-sig')===sig) return;
      var box=document.createElement('div');
      box.innerHTML=ownerHTML(item, res[0]&&res[0].data, res[1]&&(res[1].data||[]), res[2]&&(res[2].data||[]), res[3]&&(res[3].data||[]));
      var sec=box.firstChild, tb=app.querySelector('.tabbar');
      sec.setAttribute('data-sig',sig);
      if(have && have.parentNode) have.remove();
      if(tb) app.insertBefore(sec,tb); else app.appendChild(sec);
      /* شيل سطر «بنجيب صلاحيتك من السيرفر…» اللي بيفضل معلّق فوق الفورم */
      var ph=document.getElementById('owBody');
      if(ph && /بنجيب صلاحيتك/.test(ph.textContent||'')) ph.remove();
    }, function(){ busy=false; });
  }

  /* ---------- admin content review ---------- */
  function adminSheet(){
    if(!(window.SB&&SB.isStaff&&SB.isStaff())){ toast('الأدمن بس'); return; }
    sheet('<h3>مراجعة المحتوى</h3><div id="cmList">بنجيب…</div><button class="close">إغلاق</button>');
    var box=document.getElementById('cmList');
    Promise.all([ rpc('questions_pending',{p_limit:30}), rpc('reviews_admin',{p_limit:30,p_only_hidden:true}) ]).then(function(res){
      var qs=(res[0]&&!res[0].error?res[0].data:[])||[];
      var rs=(res[1]&&!res[1].error?res[1].data:[])||[];
      var h='<div class="mg-sec">أسئلة مستنية</div>';
      if(!qs.length) h+='<div class="mg-fine">مفيش أسئلة مستنية.</div>';
      qs.forEach(function(q){
        h+='<div class="req" style="margin-top:8px"><div class="req-when" style="font-size:12.5px">'+esc(q.body||'')+'</div>'+
           '<div class="mg-act" style="display:flex;gap:6px"><button class="mini" data-cmok="'+esc(q.id)+'">انشر</button>'+
           '<button class="mini" data-cmdel="'+esc(q.id)+'">امسح</button></div></div>';
      });
      h+='<div class="mg-sec">تقييمات مخفية</div>';
      if(!rs.length) h+='<div class="mg-fine">مفيش تقييمات مخفية.</div>';
      rs.forEach(function(r){
        h+='<div class="req" style="margin-top:8px"><div class="req-when" style="font-size:12.5px">'+esc(r.stars)+'★ '+esc(r.comment||'')+'</div>'+
           '<div class="mg-act" style="display:flex;gap:6px"><button class="mini" data-cmunhide="'+esc(r.id)+'">أظهره</button></div></div>';
      });
      box.innerHTML=h;
    });
  }

  function adminBtn(){
    if(!isAdminRoute()){ var b=document.getElementById('cmBtn'); if(b) b.remove(); return; }
    if(document.getElementById('cmBtn')) return;
    if(!(window.SB&&SB.isStaff&&SB.isStaff())) return;
    var btn=document.createElement('button');
    btn.id='cmBtn'; btn.className='btn btn-p';
    btn.style.cssText='position:fixed;left:14px;bottom:76px;z-index:60;width:auto;padding:10px 14px;font-size:12.5px';
    btn.textContent='مراجعة المحتوى';
    btn.addEventListener('click',adminSheet);
    document.body.appendChild(btn);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('[data-tbook],[data-tsdel],[data-tgdel],[data-tbconf],[data-tbprop],[data-tbcanc],[data-cmok],[data-cmdel],[data-cmunhide],#tsAdd,#tgAdd,#tpSave'):null;
    if(!b) return;
    var id=b.getAttribute('data-tbook');
    if(id){ bookSheet(itemOf(), id, b.getAttribute('data-tsub'), b.getAttribute('data-tgrade'), b.getAttribute('data-tlabel')); return; }
    var del=b.getAttribute('data-tsdel');
    if(del){ rpc('teacher_slot_del',{p_id:del}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); paintOwner(); }); return; }
    var gdel=b.getAttribute('data-tgdel');
    if(gdel){ rpc('teacher_group_del',{p_id:gdel}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); paintOwner(); }); return; }
    if(b.id==='tsAdd'){
      var p={subject:(document.getElementById('tsSub').value||'').trim(), grade:(document.getElementById('tsGrade').value||'').trim(),
             day:document.getElementById('tsDay').value, start_time:(document.getElementById('tsFrom').value||'').trim(),
             end_time:(document.getElementById('tsTo').value||'').trim()||null, capacity:document.getElementById('tsCap').value||1};
      if(!p.subject){ toast('اكتب المادة'); return; }
      if(!p.start_time){ toast('اكتب وقت البداية زي 17:00'); return; }
      rpc('teacher_slot_save',{p_item:'t:'+ownerId(),p_payload:p}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضاف'); paintOwner(); });
      return;
    }
    if(b.id==='tgAdd'){
      var g={subject:(document.getElementById('tgSub').value||'').trim(), grade:(document.getElementById('tgGrade').value||'').trim(),
             day:document.getElementById('tgDay').value||null, start_time:(document.getElementById('tgFrom').value||'').trim()||null,
             end_time:(document.getElementById('tgTo').value||'').trim()||null, place:(document.getElementById('tgPlace').value||'').trim()||null,
             price:(document.getElementById('tgPrice').value||'').trim()||null, capacity:document.getElementById('tgCap').value||null};
      if(!g.subject){ toast('اكتب المادة'); return; }
      rpc('teacher_group_save',{p_item:'t:'+ownerId(),p_payload:g}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضافت'); paintOwner(); });
      return;
    }
    if(b.id==='tpSave'){
      rpc('teacher_price_set',{p_item:'t:'+ownerId(),p_month:(document.getElementById('tpMonth').value||'').trim(),p_session:(document.getElementById('tpSess').value||'').trim()})
        .then(function(r){ if(r.error){toast(msg(r));return;} toast('اتحفظ'); paintOwner(); });
      return;
    }
    var conf=b.getAttribute('data-tbconf');
    if(conf){ rpc('teacher_booking_status',{p_booking_id:conf,p_status:'confirmed'}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتأكد'); paintOwner(); }); return; }
    var canc=b.getAttribute('data-tbcanc');
    if(canc){ rpc('teacher_booking_status',{p_booking_id:canc,p_status:'canceled'}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتلغى'); paintOwner(); }); return; }
    var prop=b.getAttribute('data-tbprop');
    if(prop){
      sheet('<h3>اقترح ميعاد تاني</h3><div class="field"><label>اليوم</label><input id="pbDay" type="text" maxlength="20" placeholder="مثال: السبت"></div>'+
        '<div class="field"><label>الوقت</label><input id="pbTime" type="text" maxlength="20" dir="ltr" placeholder="18:00"></div>'+
        '<button class="btn btn-p" id="pbSend">ابعت الاقتراح</button><button class="close">إلغاء</button>');
      document.getElementById('pbSend').addEventListener('click',function(){
        var d=(document.getElementById('pbDay').value||'').trim(), tt=(document.getElementById('pbTime').value||'').trim();
        if(!d){ toast('اكتب اليوم'); return; }
        rpc('teacher_booking_status',{p_booking_id:prop,p_status:'proposed',p_alt_day:d,p_alt_period:tt}).then(function(r){
          if(r.error){ toast(msg(r)); return; } closeS(); toast('اتبعت للطالب'); paintOwner();
        });
      });
      return;
    }
    var cmok=b.getAttribute('data-cmok');
    if(cmok){ rpc('question_moderate',{p_id:cmok,p_status:'approved'}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتنشر'); adminSheet(); }); return; }
    var cmdel=b.getAttribute('data-cmdel');
    if(cmdel){ rpc('question_admin_delete',{p_id:cmdel}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); adminSheet(); }); return; }
    var cmu=b.getAttribute('data-cmunhide');
    if(cmu){ rpc('review_unhide',{p_id:cmu}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتظاهر'); adminSheet(); }); return; }
  });

  /* عدد الفروع جنب اسم المكان على أي كارت */
  function decorate(){
    var arts=document.querySelectorAll('article.doc[data-go]');
    Array.prototype.forEach.call(arts,function(a){
      var go=a.getAttribute('data-go')||''; var m=go.match(/^#\/[sd]\/([A-Za-z0-9_-]+)/); if(!m) return;
      var nm=a.querySelector('.doc-name .nm'); if(!nm) return;
      var tags=a.querySelectorAll('.doc-name .tag');
      Array.prototype.forEach.call(tags,function(t){ if(/فرع واحد|فروع/.test(t.textContent||'')) t.remove(); });
      var rows=null; try{ rows=(window.BRS&&BRS.of)?BRS.of(m[1]):null; }catch(e){}
      var n=rows?rows.length:0;
      var cur=nm.querySelector('.brcount');
      if(!n){ if(cur) cur.remove(); return; }
      if(cur){ cur.textContent=(n===1?'فرع واحد':n+' فروع'); return; }
      var sp=document.createElement('span'); sp.className='brcount'; sp.textContent=(n===1?'فرع واحد':n+' فروع');
      nm.appendChild(document.createTextNode(' ')); nm.appendChild(sp);
    });
  }

  function tick(){
    var k=(location.hash||'');
    if(k!==lastKey) lastKey=k;
    decorate();
    if(itemOf()) paintPublic();
    else if(ownerId()) paintOwner();
    adminBtn();
  }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 700); });
  setInterval(tick, 6000);
  setTimeout(tick, 1800);
})();
