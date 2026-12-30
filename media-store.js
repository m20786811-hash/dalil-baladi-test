/* v181: طبقة التخزين — مكان واحد لتغيير مكان تخزين صور المدرسين لاحقاً.
   دلوقتي: Supabase Storage (نفس bucket الصور ونفس سياسات الوصول بتاعة باقي التطبيق).
   لو احتاجنا ننقل التخزين (R2 / Worker / أي استضافة تانية) بنغيّر الملف ده بس:
   setHost({ put, remove, url }) أو تعديل الدوال تحت. */
(function(){
  var BUCKET='places', PREFIX='pages', EDGE=1600, Q=0.82, MAXSRC=12*1024*1024, MAXOUT=2*1024*1024;
  function cfg(){ try{ return window.SBCFG||{}; }catch(e){ return {}; } }
  function client(){ try{ return (window.SB && window.SB.client && SB.client()) || null; }catch(e){ return null; } }
  function base(){ var c=cfg(); return c.img||''; }
  function norm(item){ return String(item||'').replace(/[^a-z0-9]/gi,'_'); }

  function publicUrl(path){
    var c=cfg();
    if(c.img) return c.img + '/p/' + String(path).replace(/^\/+/,'');
    var cl=client();
    try{ return cl.storage.from(BUCKET).getPublicUrl(path).data.publicUrl||''; }catch(e){ return ''; }
  }
  function pathOf(url){
    var b=base(); var s=String(url||'');
    if(b && s.indexOf(b+'/p/')===0) return s.slice((b+'/p/').length);
    var m=s.match(/\/storage\/v1\/object\/public\/[^/]+\/(.+)$/);
    return m?m[1]:'';
  }

  function compress(file){
    return new Promise(function(res,rej){
      if(!file) return rej(new Error('مفيش صورة'));
      if(file.type && !/^image\//i.test(String(file.type))) return rej(new Error('الملف لازم يكون صورة (JPG أو PNG أو WebP)'));
      if(file.size > MAXSRC) return rej(new Error('الصورة كبيرة — أقصى حجم ١٢ ميجا'));
      var fr=new FileReader();
      fr.onerror=function(){ rej(new Error('الصورة مش مقروءة')); };
      fr.onload=function(){
        var im=new Image();
        im.onerror=function(){ rej(new Error('الصورة مش مقروءة')); };
        im.onload=function(){
          try{
            var sw=im.naturalWidth||im.width, sh=im.naturalHeight||im.height;
            if(!sw||!sh) return rej(new Error('الصورة مش مقروءة'));
            var sc=Math.min(1, EDGE/Math.max(sw,sh));
            var w=Math.max(1,Math.round(sw*sc)), h=Math.max(1,Math.round(sh*sc));
            var cv=document.createElement('canvas'); cv.width=w; cv.height=h;
            cv.getContext('2d').drawImage(im,0,0,w,h);
            cv.toBlob(function(b){ b?res(b):rej(new Error('الضغط فشل')); },'image/webp',Q);
          }catch(e){ rej(new Error('الصورة مش مقروءة')); }
        };
        im.src=fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function put(file, itemKey, tag){
    var cl=client();
    if(!cl) return Promise.reject(new Error('مفيش اتصال بالسيرفر'));
    return compress(file).then(function(blob){
      if(blob.size > MAXOUT) throw new Error('الصورة لسه كبيرة بعد الضغط ('+Math.round(blob.size/1024)+' ك.ب) — جرّب صورة أصغر');
      var p=PREFIX+'/'+norm(itemKey)+'/'+(tag||'img')+'-'+Date.now()+'-'+Math.floor(Math.random()*1000)+'.webp';
      return cl.storage.from(BUCKET).upload(p, blob, {upsert:true, contentType:blob.type||'image/webp', cacheControl:'31536000'}).then(function(r){
        if(r && r.error){
          var m=String(r.error.message||'الرفع فشل');
          if(/row-level security|policy|Unauthorized|403/i.test(m)) throw new Error('السيرفر رفض رفع الصورة (صلاحيات التخزين)');
          throw new Error(m);
        }
        return {url:publicUrl(p), path:p, bytes:blob.size};
      });
    });
  }

  function remove(urls){
    var cl=client(); if(!cl) return Promise.resolve(false);
    var paths=(urls||[]).map(pathOf).filter(Boolean);
    if(!paths.length) return Promise.resolve(false);
    return cl.storage.from(BUCKET).remove(paths).then(function(){ return true; }, function(){ return false; });
  }

  window.MEDIA={
    maxEdge:EDGE, quality:Q, maxSourceBytes:MAXSRC, maxStoredBytes:MAXOUT, bucket:BUCKET,
    compress:compress, put:put, remove:remove, url:publicUrl, pathOf:pathOf
  };
})();
