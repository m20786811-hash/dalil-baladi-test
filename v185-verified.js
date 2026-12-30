/* v193: شارة «✓ موثقة» على الكروت + عدد الموثّق في كل باب */
(function(){
  var KEYRE=/#\/([a-z]{1,4})\/([A-Za-z0-9_-]{4,})/;
  var counts=null, fetching=false;
  var KEYS={};
  function has(k){ if(KEYS[k]) return true; try{ return !!(window.OWNERS && OWNERS.has && OWNERS.has(k)); }catch(e){ return false; } }
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function loadKeys(){
    var c=cli(); if(!c) return;
    c.rpc('owners_keys',{}).then(function(r){
      if(r && !r.error && Array.isArray(r.data)){
        var o={}; for(var i=0;i<r.data.length;i++) o[r.data[i]]=1;
        if(Object.keys(o).length!==Object.keys(KEYS).length){ KEYS=o; setTimeout(decorateCards, 250); }
        else KEYS=o;
      }
    }, function(){});
  }

  function style(){
    if(document.getElementById('vfc-style')) return;
    var st=document.createElement('style'); st.id='vfc-style';
    st.textContent=
      '.vfc{display:inline-flex;align-items:center;gap:4px;background:#E7F3EF;color:#0B5A49;border:1px solid #BFE0D6;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;margin-inline-start:6px;vertical-align:middle;white-space:nowrap}'+
      '.vfc.on-dark{background:rgba(255,255,255,.18);color:#fff;border-color:rgba(255,255,255,.35)}'+
      /* مساحة سفلية: سطر بيانات الكارت يبان كامل فوق زر «اسأل» وشريط التنقل */
      'body.has-fab #app{padding-bottom:214px!important}'+
      '#app{padding-bottom:186px}'+
      '.doc,.fcard,.wcard,.pn-card,.jobcard,.mg-row{margin-bottom:10px}'+
      '.doc .doc-foot,.doc .doc-hrs,.doc .doc-meta,.doc .svc-acts{padding-bottom:2px}'+
      '.doc:last-of-type,.fcard:last-of-type{margin-bottom:34px}'+
      'body.has-fab #aiFab{right:12px;bottom:78px;height:44px;padding:0 12px;font-size:13px;box-shadow:0 8px 18px rgba(9,63,53,.30)}'+
      'body.has-fab #aiFab svg{width:16px;height:16px}';
    document.head.appendChild(st);
  }

  /* ---------- شارة على الكروت ---------- */
  var CARDCLS=['doc','dcard','card','req','mg-row','fcard','wcard','pn-card','jobcard','doorcard','svc-card','cv-doc'];
  function isCard(el){
    if(!el || el.nodeType!==1) return false;
    if(el.tagName==='ARTICLE') return true;
    if(el.tagName!=='A' && el.tagName!=='DIV') return false;
    var cl=el.classList||{contains:function(){return false}};
    for(var q=0;q<CARDCLS.length;q++){ if(cl.contains(CARDCLS[q])) return true; }
    return false;
  }
  function cardOf(a){
    var cur=a;
    for(var d=0; d<4 && cur; d++){
      if(isCard(cur)) return cur;
      cur=cur.parentElement;
    }
    return null;
  }
  function titleNode(card){
    return card.querySelector('.doc-name, .nm, .req-name, .card-name, .mg-t, .fname, h3, h4') || null;
  }
  function decorateCards(){
    style();
    if(!Object.keys(KEYS).length) return;
    var cands=document.querySelectorAll('[data-go],[data-fav]');
    for(var i=0;i<cands.length;i++){
      var a=cands[i];
      if(a.classList && a.classList.contains('favbtn')) continue;
      var src=a.getAttribute('data-go')||a.getAttribute('data-fav')||'';
      var m=KEYRE.exec(src);
      if(!m) continue;
      var key=m[1]+':'+m[2];
      if(!has(key)) continue;
      var card=cardOf(a);
      if(!card) continue;                       /* مفيش كارت حقيقي: منحطش شارة في الشرايط/الفلاتر */
      if(card.getAttribute('data-vf')) continue;
      if(card.querySelector('.vfc')){ card.setAttribute('data-vf','1'); continue; }
      var el=document.createElement('span');
      el.className='vfc';
      el.textContent='✓ موثقة';
      el.title='الصفحة دي عليها صاحب موثّق';
      var tn=titleNode(card);
      if(tn && tn.parentNode && card.contains(tn)) tn.parentNode.insertBefore(el, tn.nextSibling);
      else card.appendChild(el);                /* جوه الكارت نفسه بس، مش في الحاوية */
      card.setAttribute('data-vf','1');
    }
  }
  function cleanStray(){
    /* شيل أي شارة اتحطت غلط بره الكروت (نسخة قديمة) */
    var all=document.querySelectorAll('.vfc');
    for(var i=0;i<all.length;i++){
      var p=all[i].parentElement;
      if(!p || !isCard(p)) { if(p && !p.closest('[data-vf]')) all[i].remove(); }
    }
  }

  /* ---------- عدد الموثّق في شاشة الأبواب ---------- */
  var NAMES=[['عيادتنا','clinic'],['محلات','shops'],['صنعتنا','trade'],['خدماتي','svc'],['مدرسين','teachers'],['إعلانات ووظائف','ads'],['المناسبات','occ']];
  function paintDoors(){
    var cards=document.querySelectorAll('.doorcard');
    if(!cards.length || !counts) return;
    for(var i=0;i<cards.length;i++){
      var c=cards[i];
      if(c.querySelector('.vfc')) continue;
      var t=c.innerText||'';
      var id=null;
      for(var j=0;j<NAMES.length;j++){ if(t.indexOf(NAMES[j][0])>=0){ id=NAMES[j][1]; break; } }
      if(!id) continue;
      var n=Number((counts||{})[id]||0);
      if(!n) continue;
      var el=document.createElement('span');
      el.className='vfc on-dark';
      el.textContent='✓ '+n+' موثقة';
      c.appendChild(el);
    }
  }
  function loadCounts(){
    if(counts || fetching) return;
    var c=cli(); if(!c) return;
    fetching=true;
    c.rpc('owners_counts',{}).then(function(r){
      fetching=false;
      if(r && !r.error && r.data){ counts=r.data; paintDoors(); }
    }, function(){ fetching=false; });
  }

  function tick(){
    try{ if(!Object.keys(KEYS).length) loadKeys(); }catch(e){}
    try{ cleanStray(); }catch(e){}
    try{ decorateCards(); }catch(e){}
    try{ if(document.querySelector('.doorcard')){ loadCounts(); paintDoors(); } }catch(e){}
  }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 600); setTimeout(tick, 1600); });
  setInterval(tick, 4000);
  setTimeout(tick, 900);
})();
