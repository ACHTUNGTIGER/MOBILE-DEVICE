// ACHTUNG MOBILE V10 service worker (GitHub Pages ve tunel icin ortak)
var C='achtung-mobile-v8';      // achtung-mobile.html MOB_CACHE ile ayni olmali
 function shell(){ var s=self.registration.scope; return /trycloudflare\.com\/$/.test(s) ? s+'app' : s; }
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll([shell()])}).then(function(){return self.skipWaiting()}).catch(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(Promise.all([caches.keys().then(function(ks){return Promise.all(ks.map(function(k){if(k!==C&&k.indexOf('achtung-mobile-')===0)return caches.delete(k)}))}),self.clients.claim()]))});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET') return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(function(r){if(r.ok){var rc=r.clone();caches.open(C).then(function(c){c.put(shell(),rc)})}return r}).catch(function(){return caches.match(shell())}));
  }
});
// bildirim govdesiz gelir (VAPID); olay metni bilgisayardan /olay ile alinir (adres + anahtar uygulamanin kaydettigi cfg.json'da)
// V8.4: tunel adresi degistiyse (panel yeniden acildi) yeni adres adres defterinden bulunur; bulunamazsa genel metin
async function olayAl(cfg){ try{ var ab=new AbortController(); setTimeout(function(){ab.abort()},7000); var rr=await fetch(cfg.base+'/olay?k='+encodeURIComponent(cfg.k)+'&dev='+encodeURIComponent(cfg.dev),{cache:'no-store',signal:ab.signal}); if(rr.ok) return await rr.json(); }catch(x){} return null; }
async function adresBul(cfg){
  if(!cfg.defter||!cfg.mk||!cfg.id) return '';
  try{
    var enc=new TextEncoder(), body=JSON.stringify({yol:'mobil/'+cfg.id+'.json'}), ts=String(Math.floor(Date.now()/1000));
    var k=await crypto.subtle.importKey('raw',enc.encode(cfg.mk),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    var sg=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(ts+'\n/mob/oku\n'+body)))).map(function(b){return b.toString(16).padStart(2,'0')}).join('');
    var r=await fetch(cfg.defter+'/mob/oku',{method:'POST',cache:'no-store',headers:{'content-type':'application/json','x-mob-ts':ts,'x-mob-sig':sg},body:body});
    if(!r.ok) return '';
    var x=await r.json(); var bin=atob(String(x.content||'').replace(/\s+/g,'')); var t; try{ t=decodeURIComponent(escape(bin)); }catch(y){ t=bin; }
    var j=JSON.parse(t); return j.adres?('https://'+j.adres+'.trycloudflare.com'):'';
  }catch(e){ return ''; }
}
// V9.5.3: bilgisayara ulasilamiyorsa depodaki nabiz okunur; neden yazilmaz, bilgisayar adi kilit ekraninda gosterilmez
async function kesikMi(cfg){
  if(!cfg||!cfg.defter||!cfg.mk) return 0;
  try{
    var enc=new TextEncoder(), body='{}', ts=String(Math.floor(Date.now()/1000));
    var k=await crypto.subtle.importKey('raw',enc.encode(cfg.mk),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    var sg=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(ts+'\n/mob/acil\n'+body)))).map(function(b){return b.toString(16).padStart(2,'0')}).join('');
    var r=await fetch(cfg.defter+'/mob/acil',{method:'POST',cache:'no-store',headers:{'content-type':'application/json','x-mob-ts':ts,'x-mob-sig':sg},body:body});
    if(!r.ok) return 0; var j=await r.json(), n=0;
    (j.liste||[]).forEach(function(x){ if(x.b&&!x.kap&&j.sn-x.ts>=900&&x.ts>n) n=x.ts; }); return n;
  }catch(e){ return 0; }
}
self.addEventListener('push',function(e){
  e.waitUntil((async function(){
    var cfg=null, evs=null, ck=null, cc=null;
    try{ cc=await caches.open('achtung-cfg'); ck=new URL('cfg.json',self.registration.scope).href; var r=await cc.match(ck); if(!r){ ck=self.registration.scope+'cfg.json'; r=await cc.match(ck); } if(r) cfg=await r.json(); }catch(x){}
    if(!cfg){ try{ var ks=await cc.keys(); if(ks.length){ ck=ks[0]; var r2=await cc.match(ks[0]); cfg=await r2.json(); } }catch(x){} }
    if(cfg&&cfg.base){ evs=await olayAl(cfg); }
    if(cfg&&evs===null){ var nb=await adresBul(cfg); if(nb&&nb!==cfg.base){ cfg.base=nb; try{ await cc.put(ck,new Response(JSON.stringify(cfg),{headers:{'Content-Type':'application/json'}})); }catch(x){} evs=await olayAl(cfg); } }
    var vib=(cfg&&cfg.vib)?[90,60,90]:undefined;
    if(!evs||!evs.length){ var ks0=await kesikMi(cfg); if(ks0) return self.registration.showNotification('Bilgisayarın bağlantısı kesildi',{body:'Neden bilinmiyor. Son kayıtlı raporu telefonunda açabilirsin.',tag:'acil-'+ks0,vibrate:vib,data:{go:'acil'}}); }
    if(!evs||!evs.length){ return self.registration.showNotification('ACHTUNG MOBILE',{body:'Bilgisayarından yeni bildirim var. Görmek için dokun.',tag:'ach-genel',vibrate:vib,data:{go:''}}); }
    var ps=[]; evs.slice(-4).forEach(function(ev){ ps.push(self.registration.showNotification(ev.b||'ACHTUNG MOBILE',{body:ev.m||'',tag:ev.tag||'ach',renotify:true,vibrate:vib,data:{go:ev.h||''}})); });
    return Promise.all(ps);
  })());
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var go=(e.notification.data&&e.notification.data.go)||'';
  var url=shell()+(go?('?go='+encodeURIComponent(go)):'');
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(ws){
    for(var i=0;i<ws.length;i++){ if('focus' in ws[i]){ try{ if(go&&ws[i].navigate) ws[i].navigate(url); }catch(x){} return ws[i].focus(); } }
    if(clients.openWindow) return clients.openWindow(url);
  }));
});