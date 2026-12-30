/* v183: بوابة الحقول الإجبارية — رسالة بتسمّي الحقل الناقص قبل ما الفورم يتبعت */
(function(){
  function el(id){ return document.getElementById(id); }
  function val(id){ var e=el(id); return e? String(e.value||'').trim() : ''; }
  function visible(id){ var e=el(id); if(!e) return false; var b=e.getBoundingClientRect(); return !!(b.width||b.height) && e.style.display!=='none'; }
  function digits(s){ return String(s||'').replace(/[^0-9]/g,''); }
  function phoneOk(s){ var d=digits(s); if(/^20\d{10}$/.test(d)) d='0'+d.slice(2); return /^01\d{9}$/.test(d)||/^0\d{8,10}$/.test(d); }
  function numOk(s){ return /^[0-9٠-٩\s.,]+$/.test(String(s||'')) && digits(String(s||'').replace(/[٠-٩]/g,function(c){return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c));}))!==''; }

  var MSG={'adMsg':'ads','jbMsg':'jobs','tchMsg':'teacher','svcAddMsg':'svc'};
  function say(boxId, text){
    var box=el(boxId);
    if(box){ box.style.display='block'; box.style.background='#FDECEA'; box.style.color='#9B3324'; box.textContent=text; return; }
    try{ window.toast && window.toast(text); }catch(e){}
  }
  function focusField(id){
    var e=el(id); if(!e) return;
    try{ e.classList.add('fld-bad'); setTimeout(function(){ e.classList.remove('fld-bad'); },2500); }catch(_e){}
    try{ e.scrollIntoView({block:'center'}); e.focus({preventScroll:true}); }catch(_e){}
  }

  /* كل فورم: زرار الإرسال + الحقول الإجبارية بالترتيب */
  var FORMS=[
    { btn:'tchSend', msg:'tchMsg', fields:[
      {id:'tchName', label:'اسم المدرس', kind:'text'},
      {id:'tchSubs', label:'المواد', kind:'text'},
      {id:'tchStage', label:'المرحلة', kind:'select'},
      {id:'tchArea', label:'المنطقة', kind:'select'},
      {id:'tchPhone', label:'تليفون المدرس', kind:'phone'},
      {id:'tchPerson', label:'اسمك (اللي بيبعت)', kind:'text'},
      {id:'tchPersonPhone', label:'رقمك للتواصل', kind:'phone'}
    ]},
    { btn:'apSend', msg:null, fields:[
      {id:'apName', label:'اسم المكان', kind:'text'},
      {id:'apType', label:'النوع', kind:'select'},
      {id:'apSpec', label:'تخصص الدكتور', kind:'select', onlyIf:'apSpecWrap'},
      {id:'apBranch', label:'الفرع', kind:'select'},
      {id:'apArea', label:'المنطقة', kind:'select'},
      {id:'apAddr', label:'العنوان أو أقرب علامة', kind:'text'},
      {id:'apPhone', label:'رقم تليفون المكان', kind:'phone'},
      {id:'apLink', label:'لينك صفحة المكان', kind:'text'},
      {id:'apPerson', label:'اسمك', kind:'text'},
      {id:'apPP', label:'رقم تليفونك', kind:'phone'}
    ]},
    { btn:'adSave', msg:'adMsg', fields:[
      {id:'adTitle', label:'العنوان', kind:'text'},
      {id:'adBody', label:'الوصف', kind:'text'},
      {id:'adCat', label:'القسم', kind:'select'},
      {id:'adPhone', label:'رقم التليفون', kind:'phone'}
    ]},
    { btn:'jbSave', msg:'jbMsg', fields:[
      {id:'jbTitle', label:'اسم الوظيفة', kind:'text'},
      {id:'jbPlace', label:'اسم المكان', kind:'text'},
      {id:'jbBody', label:'تفاصيل الوظيفة', kind:'text'},
      {id:'jbEnds', label:'تاريخ انتهاء الإعلان', kind:'select'}
    ]},
    { btn:'ocSave', msg:null, fields:[
      {id:'ocType', label:'نوع المناسبة', kind:'select'},
      {id:'ocTitle', label:'اسم صاحب المناسبة', kind:'text'},
      {id:'ocDate', label:'اليوم', kind:'select'}
    ]},
    { btn:'odSave', msg:null, fields:[
      {id:'odName', label:'اسم المتوفى', kind:'text'}
    ]},
    { btn:'svcAddSave', msg:'svcAddMsg', fields:[
      {id:'svcAddCat', label:'القسم', kind:'select'},
      {id:'svcAddName', label:'اسم الخدمة', kind:'text'},
      {id:'svcAddPhone', label:'التليفون', kind:'phone'}
    ]}
  ];

  function check(cfg){
    for(var i=0;i<cfg.fields.length;i++){
      var f=cfg.fields[i];
      var node=el(f.id);
      if(!node) continue;
      if(f.onlyIf && !visible(f.onlyIf)) continue;
      if(!visible(f.id)) continue;
      var v=val(f.id);
      if(f.kind==='select'){
        if(!v){ say(cfg.msg, 'اختار '+f.label); focusField(f.id); return false; }
        continue;
      }
      if(!v){ say(cfg.msg, 'اكتب '+f.label); focusField(f.id); return false; }
      if(f.kind==='phone' && !phoneOk(v)){ say(cfg.msg, f.label+': الرقم مش صح — أرقام بس، مثال 01012345678'); focusField(f.id); return false; }
    }
    return true;
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.closest) return;
    for(var i=0;i<FORMS.length;i++){
      var cfg=FORMS[i];
      var btn=t.closest('#'+cfg.btn);
      if(!btn) continue;
      if(!check(cfg)){ ev.preventDefault(); ev.stopPropagation(); }
      return;
    }
  }, true);

  var st=document.createElement('style');
  st.textContent='.fld-bad{border-color:#B42318 !important;box-shadow:0 0 0 3px rgba(180,35,24,.12) !important}';
  document.head.appendChild(st);
})();
