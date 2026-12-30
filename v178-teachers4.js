/* v180: باب المدرسين — مكتبة المحتوى (درس/شرح/مراجعة/أسئلة) بنص أو يوتيوب أو ملف أو صور */
(function(){
  var busy=false, lastKey='', pubKey='', pubRows=null, pubF={kind:'',grade:'',subject:''};
  var IMGS=[];
  function cli(){ try{ return window.SB && window.SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function oid(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function tid(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  var KINDS={lesson:'درس',explain:'شرح',review:'مراجعة',question:'أسئلة'};

  function fmt(t){
    var s=esc(t||'');
    s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
    return s.split('\n').map(function(l){
      var h=l.match(/^#\s+(.*)$/);
      if(h) return '<div style="font-weight:700;font-size:14.5px;margin:5px 0 2px">'+h[1]+'</div>';
      var b=l.match(/^[-•]\s+(.*)$/);
      if(b) return '<div style="margin:2px 0">• '+b[1]+'</div>';
      return '<div>'+l+'</div>';
    }).join('');
  }
  function gallery(imgs, size){
    var a=Array.isArray(imgs)?imgs:[];
    if(!a.length) return '';
    return a.map(function(u){
      return '<div style="margin-top:6px"><a href="'+esc(u)+'" target="_blank" rel="noopener">'+
        '<img src="'+esc(u)+'" loading="lazy" alt="صورة" style="width:100%;max-width:420px;border-radius:10px;border:1px solid var(--line);display:block"></a></div>';
    }).join('');
  }

  function shell(){
    var h='<div class="mg-wrap" id="tSec5">';
    h+='<div class="mg-sec">مكتبة المحتوى</div>';
    h+='<div class="req"><div class="req-name">ضيف محتوى</div>'+
       '<div class="field"><label>النوع</label><select id="rsKind">'+
         '<option value="lesson">درس</option><option value="explain">شرح</option>'+
         '<option value="review">مراجعة</option><option value="question">أسئلة</option></select></div>'+
       '<div class="field"><label>العنوان</label><input id="rsTitle" type="text" maxlength="80" placeholder="مراجعة الوحدة الأولى"></div>'+
       '<div class="field"><label>الصف</label><input id="rsGrade" type="text" maxlength="40" placeholder="الثالث الإعدادي"></div>'+
       '<div class="field"><label>المادة</label><input id="rsSubject" type="text" maxlength="40" placeholder="علوم"></div>'+
       '<div class="field"><label>النص (أو السؤال) — تكتبه بنفسك</label>'+
         '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">'+
         '<button class="mini" type="button" id="edBold">غامق</button>'+
         '<button class="mini" type="button" id="edHead">عنوان</button>'+
         '<button class="mini" type="button" id="edBullet">نقطة</button></div>'+
         '<textarea id="rsBody" rows="6" maxlength="6000" placeholder="اكتب الدرس أو السؤال هنا..."></textarea></div>'+
       '<div class="field"><label>الإجابة (للأسئلة)</label><textarea id="rsAns" rows="3" maxlength="2000"></textarea></div>'+
       '<div class="field"><label>لينك يوتيوب (اختياري)</label><input id="rsVid" type="url" dir="ltr" maxlength="300" placeholder="https://youtu.be/..."></div>'+
       '<div class="field"><label>لينك ملف PDF أو صورة (اختياري)</label><input id="rsUrl" type="url" dir="ltr" maxlength="300" placeholder="https://..."></div>'+
       '<div class="field"><label>صور (رفع من الموبايل أو لينك)</label>'+
         '<input id="rsImgFile" type="file" accept="image/*" multiple style="display:none">'+
         '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px">'+
         '<button class="mini" type="button" id="rsImgPick">ارفع صور من الموبايل</button>'+
         '<span class="mg-fine" id="rsImgState"></span></div>'+
         '<div style="display:flex;gap:6px"><input id="rsImgUrl" type="url" dir="ltr" maxlength="300" placeholder="https://...jpg">'+
         '<button class="mini" type="button" id="rsImgAdd" style="white-space:nowrap">ضيف لينك</button></div>'+
         '<div id="rsImgs" class="mg-fine" style="margin-top:6px"></div></div>'+
       '<div class="mg-act"><button class="btn btn-p" id="rsAdd">ضيف للمكتبة</button></div></div>';
    h+='<div class="mg-sec">المحتوى</div><div id="rsList"><div class="mg-fine">…</div></div>';
    h+='</div>';
    return h;
  }

  function paintImgs(){
    var el=document.getElementById('rsImgs'); if(!el) return;
    el.innerHTML=IMGS.length? IMGS.map(function(u,i){
      return '<div style="margin-top:6px;display:flex;gap:6px;align-items:center;justify-content:space-between">'+
        '<img src="'+esc(u)+'" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">'+
        '<button class="mini" type="button" data-imgdel="'+i+'">شيل</button></div>';
    }).join('') : 'مفيش صور مضافة.';
  }

  var UPLOADING=false;
  function uploadFiles(files){
    var st=document.getElementById('rsImgState');
    if(UPLOADING){ return; }
    var list=[].slice.call(files||[]).filter(function(f){ return f && (!f.type || /^image\//i.test(f.type)); });
    if(!list.length){ if(st) st.textContent='اختار صور بس'; return; }
    var room=6-IMGS.length;
    if(room<=0){ if(st) st.textContent='٦ صور بالكتير'; return; }
    if(list.length>room){ list=list.slice(0,room); }
    var i=0;
    UPLOADING=true;
    function next(){
      if(i>=list.length){ UPLOADING=false; if(st) st.textContent='خلص الرفع'; paintImgs(); return; }
      if(st) st.textContent='بنضغط ونرفع '+(i+1)+' من '+list.length+'…';
      var M=window.MEDIA;
      if(!M){ UPLOADING=false; if(st) st.textContent='التخزين مش محمّل'; return; }
      M.put(list[i], 't:'+oid(), 'teacher').then(function(res){
        if(res&&res.url){ IMGS.push(res.url); }
        i++; paintImgs(); next();
      }, function(e){
        if(st) st.textContent=(e&&e.message)||'الرفع فشل';
        i++; next();
      });
    }
    next();
  }

  function ensureOwner(){
    var id=oid(); if(!id) return false;
    var app=document.getElementById('app'); if(!app) return false;
    if(document.getElementById('tSec5')) return true;
    var box=document.createElement('div'); box.innerHTML=shell();
    var sec=box.firstChild;
    var prev=document.getElementById('tSec4')||document.getElementById('tSec2')||document.getElementById('tSec');
    if(prev&&prev.parentNode) prev.parentNode.insertBefore(sec,prev.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
    IMGS=[]; paintImgs();
    var fi=document.getElementById('rsImgFile');
    if(fi) fi.addEventListener('change', function(){
      var fs=fi.files; if(!fs||!fs.length) return;
      var arr=[].slice.call(fs); fi.value='';
      uploadFiles(arr);
    });
    return true;
  }

  function refreshOwner(force){
    var id=oid(); if(!id) return;
    if(!ensureOwner()) return;
    if(busy) return;
    if(!force && lastKey===id) return;
    busy=true;
    rpc('resources_list',{p_item:'t:'+id}).then(function(r){
      busy=false;
      if(oid()!==id) return;
      if(r&&r.error) return;
      lastKey=id;
      var rows=r&&r.data||[];
      window.__RS_CACHE={}; rows.forEach(function(x){ window.__RS_CACHE[x.id]=x; });
      var el=document.getElementById('rsList'); if(!el) return;
      if(!rows.length){ el.innerHTML='<div class="mg-fine">المكتبة فاضية لسه.</div>'; return; }
      el.innerHTML=rows.map(function(x){
        var nimg=Array.isArray(x.images)?x.images.length:0;
        var ways=[];
        if(x.body) ways.push('نص');
        if(x.video_url) ways.push('يوتيوب');
        if(x.file_url) ways.push('ملف');
        if(nimg) ways.push('صور '+nimg);
        return '<div class="req" style="margin-top:8px"><div class="req-name">'+esc(x.title||'')+
          ' <span class="mg-fine">('+esc(KINDS[x.kind]||x.kind)+(x.published?'':' · مخفي')+')</span></div>'+
          '<div class="req-when" style="font-size:12px">'+(x.grade?esc(x.grade)+' · ':'')+(x.subject?esc(x.subject)+' · ':'')+esc(String(x.created_at||'').slice(0,10))+
          (ways.length?' · '+esc(ways.join(' + ')):'')+(x.answer?' · فيه إجابة':'')+'</div>'+
          (x.body?'<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(String(x.body).slice(0,140))+(String(x.body).length>140?'…':'')+'</div>':'')+
          '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
          '<button class="mini" data-rstog="'+esc(x.id)+'">'+(x.published?'إخفاء':'نشر')+'</button>'+
          '<button class="mini" data-rsdel="'+esc(x.id)+'">امسح</button></div></div>';
      }).join('');
    }, function(){ busy=false; });
  }

  /* ---------- public view ---------- */
  function opts(list, cur){
    var h='<option value="">الكل</option>', seen={};
    list.forEach(function(v){ if(!v||seen[v]) return; seen[v]=1;
      h+='<option value="'+esc(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+esc(v)+'</option>'; });
    return h;
  }
  function uniq(rows,key){
    var out=[]; rows.forEach(function(r){ var v=r[key]; if(v&&out.indexOf(v)<0) out.push(v); });
    return out.sort();
  }
  function matches(r){
    if(pubF.kind && r.kind!==pubF.kind) return false;
    if(pubF.grade && r.grade!==pubF.grade) return false;
    if(pubF.subject && r.subject!==pubF.subject) return false;
    return true;
  }
  function renderPub(){
    var listEl=document.getElementById('rsPubList'); if(!listEl||!pubRows) return;
    var rows=pubRows.filter(matches);
    var c=document.getElementById('rsPubCount'); if(c) c.textContent='بيظهر '+rows.length+' من '+pubRows.length;
    if(!rows.length){ listEl.innerHTML='<div class="mg-fine">مفيش محتوى بالفلتر ده.</div>'; return; }
    listEl.innerHTML=rows.map(function(x){
      var h='<details class="req" style="margin-top:8px"><summary class="req-name">'+esc(x.title||'')+
        ' <span class="mg-fine">('+esc(KINDS[x.kind]||x.kind)+')</span></summary>'+
        '<div class="req-when" style="font-size:12px">'+(x.grade?esc(x.grade)+' · ':'')+(x.subject?esc(x.subject)+' · ':'')+esc(String(x.created_at||'').slice(0,10))+'</div>'+
        (x.body?'<div class="req-when" style="font-size:12.5px;margin-top:6px">'+fmt(String(x.body).slice(0,4000))+'</div>':'')+
        gallery(x.images);
      if(x.kind==='question' && x.has_answer){
        h+='<div class="mg-act"><button class="mini" data-ans="'+esc(x.id)+'">اعرض الإجابة</button></div>'+
           '<div class="req-when" id="ans_'+esc(x.id)+'" style="font-size:12.5px;margin-top:6px;white-space:pre-wrap"></div>';
      }
      if(x.video_url||x.file_url){
        h+='<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
          (x.video_url?'<a class="mini" href="'+esc(x.video_url)+'" target="_blank" rel="noopener">شوف الفيديو</a>':'')+
          (x.file_url?'<a class="mini" href="'+esc(x.file_url)+'" target="_blank" rel="noopener">افتح الملف</a>':'')+'</div>';
      }
      return h+'</details>';
    }).join('');
  }
  function paintPublic(){
    var id=tid(); if(!id) return;
    var app=document.getElementById('app'); if(!app) return;
    if(pubKey===id && document.getElementById('tSec6')) return;
    rpc('resources_public',{p_item:'t:'+id}).then(function(r){
      if(tid()!==id) return;
      var rows=(r&&!r.error)?(r.data||[]):[];
      var o=document.getElementById('tSec6'); if(o) o.remove();
      if(!rows.length){ pubKey=id; pubRows=null; return; }
      pubRows=rows; pubF={kind:'',grade:'',subject:''};
      var h='<div class="mg-wrap" id="tSec6"><div class="mg-sec">مكتبة المدرس ('+rows.length+')</div>'+
        '<div class="field"><label>النوع</label><select id="rsFKind"><option value="">الكل</option>'+
          Object.keys(KINDS).map(function(k){
            var has=rows.some(function(x){return x.kind===k;});
            return has?'<option value="'+k+'">'+KINDS[k]+'</option>':'';
          }).join('')+'</select></div>'+
        '<div class="field"><label>الصف</label><select id="rsFGrade">'+opts(uniq(rows,'grade'),'')+'</select></div>'+
        '<div class="field"><label>المادة</label><select id="rsFSubject">'+opts(uniq(rows,'subject'),'')+'</select></div>'+
        '<div class="mg-fine" id="rsPubCount" style="margin-top:6px"></div>'+
        '<div id="rsPubList"></div></div>';
      var box=document.createElement('div'); box.innerHTML=h;
      var sec=box.firstChild;
      var anchor=document.getElementById('tSec3')||document.getElementById('qaBox');
      if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(sec,anchor.nextSibling);
      else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
      ['rsFKind','rsFGrade','rsFSubject'].forEach(function(fid){
        var e=document.getElementById(fid);
        e&&e.addEventListener('change', function(){
          pubF.kind=(document.getElementById('rsFKind')||{}).value||'';
          pubF.grade=(document.getElementById('rsFGrade')||{}).value||'';
          pubF.subject=(document.getElementById('rsFSubject')||{}).value||'';
          renderPub();
        });
      });
      renderPub();
      pubKey=id;
    });
  }

  function wrapSel(before, after){
    var t=document.getElementById('rsBody'); if(!t) return;
    var s=t.selectionStart||0, e=t.selectionEnd||0, v=t.value||'';
    var sel=v.slice(s,e)||'نص';
    t.value=v.slice(0,s)+before+sel+after+v.slice(e);
    t.focus(); t.selectionStart=s+before.length; t.selectionEnd=s+before.length+sel.length;
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('#rsAdd,#rsImgAdd,#edBold,#edHead,#edBullet,[data-imgdel],[data-rsdel],[data-rstog],[data-ans]'):null;
    if(!b) return;
    if(b.id==='edBold'){ wrapSel('**','**'); return; }
    if(b.id==='edHead'){ wrapSel('# ',''); return; }
    if(b.id==='edBullet'){ wrapSel('- ',''); return; }
    if(b.id==='rsImgPick'){
      var fi=document.getElementById('rsImgFile');
      if(fi){ fi.value=''; fi.click(); }
      return;
    }
    if(b.id==='rsImgAdd'){
      var inp=document.getElementById('rsImgUrl');
      var u=((inp&&inp.value)||'').trim();
      if(!/^https?:\/\//i.test(u)){ toast('لينك الصورة لازم يبدأ بـ http'); return; }
      if(IMGS.length>=6){ toast('٦ صور بالكتير'); return; }
      IMGS.push(u); if(inp) inp.value=''; paintImgs(); return;
    }
    var di=b.getAttribute('data-imgdel');
    if(di!==null && di!==undefined && di!==''){ IMGS.splice(parseInt(di,10),1); paintImgs(); return; }
    var ans=b.getAttribute('data-ans');
    if(ans){
      b.disabled=true;
      rpc('resource_answer',{p_id:ans}).then(function(r){
        b.disabled=false;
        var box=document.getElementById('ans_'+ans);
        var a=(r&&!r.error&&r.data)?r.data.answer:null;
        if(box) box.textContent=a?('الإجابة: '+a):'مفيش إجابة منشورة.';
        if(a) b.remove();
      });
      return;
    }
    var id=oid(); if(!id) return;
    var item='t:'+id;
    var del=b.getAttribute('data-rsdel'), tog=b.getAttribute('data-rstog');
    if(del){
      var old=(window.__RS_CACHE||{})[del];
      rpc('resource_del',{p_id:del}).then(function(r){
        if(r.error){toast(msg(r));return;}
        try{ if(old&&old.images&&old.images.length&&window.MEDIA) MEDIA.remove(old.images); }catch(e){}
        toast('اتمسح'); lastKey=''; refreshOwner(true);
      }); return;
    }
    if(tog){
      var c=(window.__RS_CACHE||{})[tog];
      if(!c){ toast('حدّث الصفحة وجرب تاني'); return; }
      var pl={id:c.id, kind:c.kind, title:c.title, body:c.body||'', answer:c.answer||'', grade:c.grade||'',
              subject:c.subject||'', file_url:c.file_url||'', video_url:c.video_url||'',
              images:(c.images||[]), published:!c.published};
      rpc('resource_save',{p_item:item,p_payload:pl}).then(function(r){ if(r.error){toast(msg(r));return;} toast(c.published?'اتخفي':'اتنشر'); lastKey=''; refreshOwner(true); }); return;
    }
    if(b.id==='rsAdd'){
      var payload={kind:(document.getElementById('rsKind')||{}).value||'lesson',
        title:((document.getElementById('rsTitle')||{}).value||'').trim(),
        grade:((document.getElementById('rsGrade')||{}).value||'').trim(),
        subject:((document.getElementById('rsSubject')||{}).value||'').trim(),
        body:((document.getElementById('rsBody')||{}).value||'').trim(),
        answer:((document.getElementById('rsAns')||{}).value||'').trim(),
        video_url:((document.getElementById('rsVid')||{}).value||'').trim(),
        file_url:((document.getElementById('rsUrl')||{}).value||'').trim(),
        images:IMGS.slice()};
      if(payload.title.length<2){ toast('اكتب العنوان'); return; }
      if(!payload.body && !payload.video_url && !payload.file_url && !payload.images.length){ toast('ضيف نص أو يوتيوب أو ملف أو صورة'); return; }
      b.disabled=true;
      rpc('resource_save',{p_item:item,p_payload:payload}).then(function(r){
        b.disabled=false;
        if(r.error){ toast(msg(r)||'حصلت مشكلة'); return; }
        ['rsTitle','rsGrade','rsSubject','rsBody','rsAns','rsVid','rsUrl'].forEach(function(k){ var e=document.getElementById(k); if(e) e.value=''; });
        IMGS=[]; paintImgs();
        toast('اتضاف للمكتبة'); lastKey=''; refreshOwner(true);
      }); return;
    }
  });

  function tick(){
    if(oid()) refreshOwner(false);
    else { var o=document.getElementById('tSec5'); if(o) o.remove(); lastKey=''; }
    if(tid()) paintPublic();
  }
  window.addEventListener('hashchange', function(){ lastKey=''; pubKey=''; pubRows=null; setTimeout(tick, 1200); });
  setInterval(tick, 8000);
  setTimeout(tick, 3000);
})();
