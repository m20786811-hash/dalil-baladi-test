/* v203: السجل الطبي العائلي — أولاد تحت ولي الأمر + موافقة متبادلة للبالغين */
(function(){
  var data={children:[],adults:[],minor_age:18,admin:false}, pend=[], busy=false, lastRoute='';

  function cli(){ try{ return window.SB&&SB.client&&SB.client()||null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast&&toast(m); }catch(e){} }
  function signed(){ try{ return !!(window.SB&&SB.session&&SB.session()); }catch(e){ return false; } }
  function sheet(h){ try{ window.openSheet&&openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet&&closeSheet(); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({ok:false,msg:'مفيش نت'});
    return c.rpc(n,a||{}).then(function(r){return (r&&r.data)||{ok:false,msg:'مفيش رد'};},function(e){return {ok:false,msg:(e&&e.message)||'مش عارفين نوصل'};}); }
  function routeOk(){ var h=location.hash||''; return h.indexOf('#/reqs')===0||h.indexOf('#/accounts')===0; }

  function ensureBox(){
    var box=document.getElementById('fmBox');
    if(!routeOk()){ if(box&&box.parentNode) box.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(!box){ box=document.createElement('div'); box.className='mg-wrap'; box.id='fmBox'; app.insertBefore(box, app.firstChild); load(); }
    paint();
  }
  function load(){
    if(busy||!signed()) return; busy=true;
    Promise.all([rpc('family_list'),rpc('family_adult_pending')]).then(function(r){
      busy=false;
      if(r[0]&&r[0].ok){ data.children=r[0].children||[]; data.adults=r[0].adults||[]; data.minor_age=r[0].minor_age||18; data.admin=!!r[0].admin; }
      pend=(r[1]&&r[1].ok)?(r[1].items||[]):[];
      paint(); try{ ensureAdminCard(); }catch(e){}
    });
  }

  function paint(){
    var box=document.getElementById('fmBox'); if(!box) return;
    var h='<div class="mg-sec">السجل الطبي العائلي</div>';
    if(pend.length){
      h+='<div class="mg-fine" style="margin-bottom:4px">حد من العيلة طلب يشوف ملفك الطبي:</div>';
      h+=pend.map(function(p){
        return '<div class="req" style="margin-top:6px;border-inline-start:3px solid #8A6D1F">'+
          '<div class="req-name">'+esc(p.viewer||'حساب')+(p.relation?' ('+esc(p.relation)+')':'')+'</div>'+
          '<div class="mg-act"><button class="mini" data-faok="'+esc(p.id)+'">موافق</button>'+
          '<button class="mini" data-fano="'+esc(p.id)+'">رفض</button></div></div>';
      }).join('');
    }
    if(data.children.length){
      h+=data.children.map(function(c){
        var st=c.status==='active'?'<span style="color:#0B5A49">تحت يدك</span>':'<span style="color:#8A6D1F">اتفصل — بقى ملفه</span>';
        return '<div class="req" style="margin-top:6px"><div class="req-name">'+esc(c.name)+
          (c.age!=null?' <span style="font-size:12px;color:#666">· '+c.age+' سنة</span>':'')+'</div>'+
          '<div class="req-when" style="font-size:12px">'+st+(c.linked?' · عنده حساب':' · من غير حساب')+'</div>'+
          '<div class="mg-act">'+(c.status==='active'?'<button class="mini" data-fmview="'+esc(c.id)+'">افتح الملف</button>':'')+
          '<button class="mini" data-fmdel="'+esc(c.id)+'">حذف</button></div></div>';
      }).join('');
    } else {
      h+='<div class="mg-fine">لسه مفيش أولاد متسجلين.</div>';
    }
    h+='<div class="mg-act"><button class="mini" id="fmAddChild">+ ضيف ابن</button></div>';

    h+='<div class="mg-sec">ملفات البالغين</div>';
    if(data.adults.length){
      h+=data.adults.map(function(a){
        var st=a.status==='approved'?'<span style="color:#0B5A49">موافقة</span>':(a.status==='pending'?'<span style="color:#8A6D1F">مستني موافقة صاحبه</span>':'<span style="color:#9B3324">مرفوض</span>');
        return '<div class="req" style="margin-top:6px"><div class="req-name">'+esc(a.owner||'حساب')+(a.relation?' · '+esc(a.relation):'')+'</div>'+
          '<div class="req-when" style="font-size:12px">'+st+'</div><div class="mg-act">'+
          (a.status==='approved'?'<button class="mini" data-faview="'+esc(a.id)+'">افتح الملف</button>':'')+
          (a.status!=='rejected'?'<button class="mini" data-farev="'+esc(a.id)+'">اسحب</button>':'')+'</div></div>';
      }).join('');
    } else {
      h+='<div class="mg-fine">مفيش ملفات بالغين مربوطة بيك.</div>';
    }
    h+='<div class="mg-act"><button class="mini" id="fmAskAdult">اطلب ملف بالغ</button></div>';

    box.innerHTML=h;
  }

  function addChildSheet(){
    sheet('<h3>ضيف ابن</h3>'+
      '<input id="fmName" placeholder="اسم الابن" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmBirth" type="date" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmPhone" type="tel" placeholder="موبايل الابن (اختياري)" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmBlood" placeholder="فصيلة الدم" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmChronic" placeholder="أمراض مزمنة" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmAllergy" placeholder="حساسية" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<div class="mg-fine" id="fmMsg"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="fmSaveChild">احفظ الملف</button></div>'+
      '<button class="close">إغلاق</button>');
  }

  function saveChild(){
    var v=function(id){ var e=document.getElementById(id); return e?e.value:''; };
    var m=document.getElementById('fmMsg'); if(m){ m.textContent='بنحفظ…'; m.style.color='#1F6B3D'; }
    rpc('family_add',{p_name:v('fmName'),p_birth:v('fmBirth')||null,p_relation:'ابن',p_phone:v('fmPhone')||null,
      p_blood:v('fmBlood')||null,p_chronic:v('fmChronic')||null,p_allergies:v('fmAllergy')||null,p_meds:null,p_notes:null}).then(function(r){
      if(m){ m.textContent=r.msg||''; m.style.color=r.ok?'#1F6B3D':'#9B3324'; }
      if(r.ok){ toast(r.msg||'تم'); load(); setTimeout(closeS,1000); }
    });
  }

  function openChild(id){
    sheet('<h3>الملف الطبي</h3><div class="mg-fine" id="fmChildMsg">بنجيب البيانات…</div><button class="close">إغلاق</button>');
    rpc('family_view',{p_id:id}).then(function(r){
      var m=document.getElementById('fmChildMsg'); if(!m) return;
      if(!r.ok){ m.textContent=r.msg||''; m.style.color='#9B3324'; return; }
      var h='<div style="font-weight:800;margin-bottom:6px">'+esc(r.name)+
            (r.age!=null?' <span style="font-size:12px;color:#666">· '+r.age+' سنة</span>':'')+'</div>'+
        '<input id="fcBlood" value="'+esc(r.blood_type||'')+'" placeholder="فصيلة الدم" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcChronic" value="'+esc(r.chronic||'')+'" placeholder="أمراض مزمنة" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcAllergy" value="'+esc(r.allergies||'')+'" placeholder="حساسية" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcMeds" value="'+esc(r.meds||'')+'" placeholder="أدوية" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcNotes" value="'+esc(r.notes||'')+'" placeholder="ملاحظات" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
        '<div class="mg-act"><button class="mini" data-fcsave="'+esc(r.id)+'">احفظ</button></div>';
      var bk=r.bookings||[];
      h+='<div class="mg-sec">كشوفات وحجوزات</div>';
      if(!bk.length) h+='<div class="mg-fine">مفيش حجوزات.</div>';
      else h+=bk.slice(0,8).map(function(b){
        return '<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(b.day||'')+' · '+esc(b.period||'')+
          (b.subject?' · '+esc(b.subject):'')+' <b>'+esc(b.status||'')+'</b></div>';
      }).join('');
      m.outerHTML=h;
    });
  }

  function saveChildFile(id){
    var v=function(x){ var e=document.getElementById(x); return e?e.value:null; };
    rpc('family_update',{p_id:id,p_blood:v('fcBlood'),p_chronic:v('fcChronic'),p_allergies:v('fcAllergy'),p_meds:v('fcMeds'),p_notes:v('fcNotes')}).then(function(r){
      toast(r.msg||''); if(r.ok){ load(); setTimeout(closeS,900); }
    });
  }

  function askAdultSheet(){
    sheet('<h3>اطلب ملف بالغ</h3>'+
      '<div class="mg-fine" style="margin-bottom:8px">اكتب رقم موبايل صاحب الملف (الزوجة/الزوج/الأخ) — هو اللي هيوافق أو يرفض.</div>'+
      '<input id="faPhone" type="tel" placeholder="01xxxxxxxxx" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="faRel" placeholder="الصلة (الزوجة، الأخ…)" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<div class="mg-fine" id="faMsg"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="faSend">ابعت الطلب</button></div>'+
      '<button class="close">إغلاق</button>');
  }

  function openAdult(id){
    sheet('<h3>الملف الطبي</h3><div class="mg-fine" id="faViewMsg">بنجيب…</div><button class="close">إغلاق</button>');
    rpc('family_adult_view',{p_id:id}).then(function(r){
      var m=document.getElementById('faViewMsg'); if(!m) return;
      if(!r.ok){ m.textContent=r.msg||''; m.style.color='#9B3324'; return; }
      var rows=[['فصيلة الدم',r.blood_type],['أمراض مزمنة',r.chronic],['حساسية',r.allergies],['أدوية',r.meds],['ملاحظات',r.notes]];
      var h='<div style="font-weight:800;margin-bottom:6px">'+esc(r.name||'')+(r.relation?' · '+esc(r.relation):'')+'</div>';
      h+=rows.map(function(x){ return '<div class="req-when" style="font-size:13px;margin-top:4px">'+x[0]+': <b>'+esc(x[1]||'—')+'</b></div>'; }).join('');
      h+='<div class="mg-fine" style="margin-top:8px">الوصول مسجل في لوج الملفات الطبية.</div>';
      m.outerHTML=h;
    });
  }

  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button,a'):null; if(!t) return;
    if(t.id==='fmAddChild'){ e.preventDefault(); addChildSheet(); return; }
    if(t.id==='fmSaveChild'){ e.preventDefault(); saveChild(); return; }
    if(t.id==='fmAskAdult'){ e.preventDefault(); askAdultSheet(); return; }
    if(t.id==='faSend'){ e.preventDefault();
      var p=(document.getElementById('faPhone')||{}).value||'', rl=(document.getElementById('faRel')||{}).value||'';
      var m=document.getElementById('faMsg'); if(m){ m.textContent='بنبعت…'; m.style.color='#1F6B3D'; }
      rpc('family_adult_request',{p_phone:p,p_relation:rl}).then(function(r){
        if(m){ m.textContent=r.msg||''; m.style.color=r.ok?'#1F6B3D':'#9B3324'; }
        if(r.ok){ toast(r.msg||''); load(); setTimeout(closeS,1200); }
      }); return; }
    if(t.id==='fmAgeSave'){ e.preventDefault();
      var a=(document.getElementById('fmAge')||{}).value||'';
      rpc('family_admin_set_age',{p_age:parseInt(a,10)}).then(function(r){ toast(r.msg||''); load(); }); return; }
    var g;
    if((g=t.getAttribute&&t.getAttribute('data-fmview'))){ e.preventDefault(); openChild(g); return; }
    if((g=t.getAttribute&&t.getAttribute('data-fmdel'))){ e.preventDefault();
      if(!confirm('تحذف ملف الابن؟')) return;
      rpc('family_remove',{p_id:g}).then(function(r){ toast(r.msg||''); load(); }); return; }
    if((g=t.getAttribute&&t.getAttribute('data-fcsave'))){ e.preventDefault(); saveChildFile(g); return; }
    if((g=t.getAttribute&&t.getAttribute('data-faview'))){ e.preventDefault(); openAdult(g); return; }
    if((g=t.getAttribute&&t.getAttribute('data-farev'))){ e.preventDefault();
      rpc('family_adult_revoke',{p_id:g}).then(function(r){ toast(r.msg||''); load(); }); return; }
    if((g=t.getAttribute&&t.getAttribute('data-faok'))){ e.preventDefault();
      rpc('family_adult_respond',{p_id:g,p_action:'approve'}).then(function(r){ toast(r.msg||''); load(); }); return; }
    if((g=t.getAttribute&&t.getAttribute('data-fano'))){ e.preventDefault();
      rpc('family_adult_respond',{p_id:g,p_action:'reject'}).then(function(r){ toast(r.msg||''); load(); }); return; }
  },true);

  function ensureAdminCard(){
    var box=document.getElementById('fmAdminCard');
    var isAdmin=/^#\/admin\/?$/.test(location.hash||'');
    if(!isAdmin){ if(box&&box.parentNode) box.remove(); return; }
    if(!signed()||!data.admin){ if(box&&box.parentNode) box.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(!box){ box=document.createElement('div'); box.className='mg-wrap'; box.id='fmAdminCard'; app.insertBefore(box, app.firstChild); }
    box.innerHTML='<div class="mg-sec">السجل الطبي العائلي</div>'+
      '<div class="mg-fine">سن الفصل: بعد السن ده ملف الابن بيبقى بتاعه هو ومش تحت يد ولي الأمر.</div>'+
      '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">'+
      '<input id="fmAge" type="number" min="10" max="30" value="'+esc(data.minor_age)+'" style="width:90px;padding:8px;border-radius:10px;border:1px solid #d8d2c4">'+
      '<button class="mini" id="fmAgeSave">حفظ</button></div>';
  }

  function tick(){
    var r=location.hash||''; var changed=(r!==lastRoute); lastRoute=r;
    if(!signed()){ ['fmBox','fmAdminCard'].forEach(function(id){ var b=document.getElementById(id); if(b&&b.parentNode) b.parentNode.removeChild(b); }); return; }
    ensureBox();
    ensureAdminCard();
    if(changed) load();
  }
  var mo=new MutationObserver(function(){ setTimeout(tick,90); });
  function boot(){
    try{ mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true}); }catch(e){}
    window.addEventListener('hashchange',function(){ setTimeout(tick,500); });
    setTimeout(tick,1600); setInterval(tick,15000);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
