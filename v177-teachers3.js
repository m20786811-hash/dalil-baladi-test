/* v177: باب المدرسين — المدفوعات والمصاريف + تقرير الشهر */
(function(){
  var busy=false, lastKey='';
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function oid(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function today(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  function thisMonth(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2); }
  function money(n){ var v=Number(n||0); if(!isFinite(v)) v=0; v=Math.round(v*100)/100;
    var s=(v%1===0)? String(v) : v.toFixed(2); return s; }
  var KINDS={monthly:'شهري',session:'حصة',other:'تاني'};
  var MON=new Date().getMonth();

  function monthVal(){ var i=document.getElementById('payMonth'); return (i&&i.value)||thisMonth(); }

  function shell(){
    var h='<div class="mg-wrap" id="tSec4">';
    h+='<div class="mg-sec">المدفوعات والمصاريف</div>';
    h+='<div class="field"><label>الشهر</label><input id="payMonth" type="month" dir="ltr" value="'+esc(thisMonth())+'"></div>';
    h+='<div id="paySum" class="mg-fine" style="margin-top:6px">…</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف دفعة</div>'+
       '<div class="field"><label>الطالب (اختياري)</label><select id="payStudent"><option value="">بدون طالب</option></select></div>'+
       '<div class="field"><label>المبلغ (ج.م)</label><input id="payAmt" type="number" inputmode="decimal" min="1" step="any" dir="ltr" placeholder="300"></div>'+
       '<div class="field"><label>النوع</label><select id="payKind"><option value="monthly">شهري</option><option value="session">حصة</option><option value="other">تاني</option></select></div>'+
       '<div class="field"><label>تاريخ الدفع</label><input id="payDate" type="date" dir="ltr" value="'+esc(today())+'"></div>'+
       '<div class="field"><label>ملاحظة (اختياري)</label><input id="payNote" type="text" maxlength="60"></div>'+
       '<div class="mg-act"><button class="btn btn-p" id="payAdd">سجّل الدفعة</button></div></div>';
    h+='<div class="mg-sec">دفعات الشهر</div><div id="payList"><div class="mg-fine">…</div></div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف مصروف</div>'+
       '<div class="field"><label>اسم المصروف</label><input id="expTitle" type="text" maxlength="60" placeholder="ورق / باص / إيجار"></div>'+
       '<div class="field"><label>المبلغ (ج.م)</label><input id="expAmt" type="number" inputmode="decimal" min="1" step="any" dir="ltr"></div>'+
       '<div class="field"><label>التاريخ</label><input id="expDate" type="date" dir="ltr" value="'+esc(today())+'"></div>'+
       '<div class="mg-act"><button class="btn btn-p" id="expAdd">سجّل المصروف</button></div></div>';
    h+='<div class="mg-sec">مصاريف الشهر</div><div id="expList"><div class="mg-fine">…</div></div>';
    h+='</div>';
    return h;
  }

  function ensure(){
    var id=oid(); if(!id) return false;
    var app=document.getElementById('app'); if(!app) return false;
    if(document.getElementById('tSec4')) return true;
    var box=document.createElement('div'); box.innerHTML=shell();
    var sec=box.firstChild;
    var prev=document.getElementById('tSec2')||document.getElementById('tSec');
    if(prev&&prev.parentNode) prev.parentNode.insertBefore(sec,prev.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
    var m=document.getElementById('payMonth');
    m&&m.addEventListener('change', function(){ lastKey=''; refresh(true); });
    return true;
  }

  function refresh(force){
    var id=oid(); if(!id) return;
    if(!ensure()) return;
    if(busy) return;
    var item='t:'+id, mv=monthVal();
    var key=id+'|'+mv;
    if(!force && key===lastKey) return;
    busy=true;
    Promise.all([
      rpc('payments_list',{p_item:item,p_month:mv+'-01'}),
      rpc('expenses_list',{p_item:item,p_month:mv+'-01'}),
      rpc('teacher_report',{p_item:item,p_month:mv+'-01'}),
      rpc('teacher_students_list',{p_item:item})
    ]).then(function(res){
      busy=false;
      if(oid()!==id) return;
      var pays=(res[0]&&!res[0].error)?(res[0].data||[]):null;
      var exps=(res[1]&&!res[1].error)?(res[1].data||[]):null;
      var rep=(res[2]&&!res[2].error)?(res[2].data||null):null;
      var sts=(res[3]&&!res[3].error)?(res[3].data||[]):null;
      if(pays===null||exps===null){ return; }
      lastKey=key;
      var sum=document.getElementById('paySum');
      if(sum){
        if(rep){
          sum.innerHTML='المحصّل <b>'+esc(money(rep.income))+'</b> ج.م · المصاريف <b>'+esc(money(rep.expenses))+'</b> ج.م · الصافي <b>'+esc(money(rep.net))+'</b> ج.م'+
            (Number(rep.expected||0)>0?'<br>المتوقع من '+esc(String(rep.students||0))+' طالب: '+esc(money(rep.expected))+' ج.م':'');
        } else sum.textContent='مش عارفين نجيب التقرير';
      }
      var pl=document.getElementById('payList');
      if(pl){
        if(!pays.length) pl.innerHTML='<div class="mg-fine">مفيش دفعات الشهر ده.</div>';
        else pl.innerHTML=pays.slice(0,20).map(function(p){
          return '<div class="req" style="margin-top:8px"><div class="req-name">'+esc(p.student_name||'دفعة عامة')+'</div>'+
            '<div class="req-when" style="font-size:12.5px">'+esc(KINDS[p.kind]||p.kind)+' · <b>'+esc(money(p.amount))+'</b> ج.م · '+esc(p.paid_at||'')+
            (p.note?' · '+esc(p.note):'')+'</div>'+
            '<div class="mg-act"><button class="mini" data-paydel="'+esc(p.id)+'">امسح</button></div></div>';
        }).join('');
      }
      var el=document.getElementById('expList');
      if(el){
        if(!exps.length) el.innerHTML='<div class="mg-fine">مفيش مصاريف الشهر ده.</div>';
        else el.innerHTML=exps.slice(0,20).map(function(e){
          return '<div class="req" style="margin-top:8px"><div class="req-name">'+esc(e.title||'')+'</div>'+
            '<div class="req-when" style="font-size:12.5px"><b>'+esc(money(e.amount))+'</b> ج.م · '+esc(e.spent_at||'')+
            (e.note?' · '+esc(e.note):'')+'</div>'+
            '<div class="mg-act"><button class="mini" data-expdel="'+esc(e.id)+'">امسح</button></div></div>';
        }).join('');
      }
      var sel=document.getElementById('payStudent');
      if(sel&&sts){
        var cur=sel.value||'';
        sel.innerHTML='<option value="">بدون طالب</option>'+sts.filter(function(s){return s.active!==false;}).map(function(s){
          return '<option value="'+esc(s.id)+'">'+esc(s.name||'')+'</option>';
        }).join('');
        if(cur) sel.value=cur;
      }
    }, function(){ busy=false; });
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('#payAdd,#expAdd,[data-paydel],[data-expdel]'):null;
    if(!b) return;
    var id=oid(); if(!id) return;
    var item='t:'+id;
    var pd=b.getAttribute('data-paydel'), ed=b.getAttribute('data-expdel');
    if(pd){ rpc('payment_del',{p_id:pd}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسحت'); lastKey=''; refresh(true); }); return; }
    if(ed){ rpc('expense_del',{p_id:ed}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); lastKey=''; refresh(true); }); return; }
    if(b.id==='payAdd'){
      var amt=parseFloat((document.getElementById('payAmt')||{}).value||'');
      if(!(amt>0)){ toast('اكتب المبلغ'); return; }
      var payload={amount:amt, kind:(document.getElementById('payKind')||{}).value||'monthly',
        student_id:(document.getElementById('payStudent')||{}).value||'',
        paid_at:(document.getElementById('payDate')||{}).value||today(),
        month:monthVal()+'-01', note:(document.getElementById('payNote')||{}).value||''};
      b.disabled=true;
      rpc('payment_save',{p_item:item,p_payload:payload}).then(function(r){
        b.disabled=false;
        if(r.error){ toast(msg(r)||'حصلت مشكلة'); return; }
        var a=document.getElementById('payAmt'); if(a) a.value='';
        var n=document.getElementById('payNote'); if(n) n.value='';
        toast('اتسجلت الدفعة'); lastKey=''; refresh(true);
      }); return;
    }
    if(b.id==='expAdd'){
      var title=((document.getElementById('expTitle')||{}).value||'').trim();
      var eamt=parseFloat((document.getElementById('expAmt')||{}).value||'');
      if(title.length<2){ toast('اكتب اسم المصروف'); return; }
      if(!(eamt>0)){ toast('اكتب المبلغ'); return; }
      var p2={title:title, amount:eamt, spent_at:(document.getElementById('expDate')||{}).value||today()};
      b.disabled=true;
      rpc('expense_save',{p_item:item,p_payload:p2}).then(function(r){
        b.disabled=false;
        if(r.error){ toast(msg(r)||'حصلت مشكلة'); return; }
        var tt=document.getElementById('expTitle'); if(tt) tt.value='';
        var ea=document.getElementById('expAmt'); if(ea) ea.value='';
        toast('اتسجل المصروف'); lastKey=''; refresh(true);
      }); return;
    }
  });

  function tick(){
    if(oid()) refresh(false);
    else { var o=document.getElementById('tSec4'); if(o) o.remove(); lastKey=''; }
  }
  window.addEventListener('hashchange', function(){ lastKey=''; setTimeout(tick, 1100); });
  setInterval(tick, 6000);
  setTimeout(tick, 2600);
})();
