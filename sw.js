// ACHTUNG MOBILE V3 service worker (GitHub Pages ve tunel icin ortak)
var C='achtung-mobile-v3';
 function shell(){ var s=self.registration.scope; return /trycloudflare\.com\/$/.test(s) ? s+'app' : s; }
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll([shell()])}).then(function(){return self.skipWaiting()}).catch(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(Promise.all([caches.keys().then(function(ks){return Promise.all(ks.map(function(k){if(k!==C&&k!=='achtung-cfg')return caches.delete(k)}))}),self.clients.claim()]))});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET') return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(function(r){var rc=r.clone();caches.open(C).then(function(c){c.put(shell(),rc)});return r}).catch(function(){return caches.match(shell())}));
  }
});
// bildirim govdesiz gelir (VAPID); olay metni bilgisayardan /olay ile alinir (adres + anahtar uygulamanin kaydettigi cfg.json'da)
self.addEventListener('push',function(e){
  e.waitUntil((async function(){
    var cfg=null, evs=[];
    try{ var c=await caches.open('achtung-cfg'); var r=await c.match(new URL('cfg.json',self.registration.scope).href); if(!r) r=await c.match(self.registration.scope+'cfg.json'); if(r) cfg=await r.json(); }catch(x){}
    if(!cfg){ try{ var cs=await caches.open('achtung-cfg'); var ks=await cs.keys(); if(ks.length){ var r2=await cs.match(ks[0]); cfg=await r2.json(); } }catch(x){} }
    if(cfg&&cfg.base){ try{ var rr=await fetch(cfg.base+'/olay?k='+encodeURIComponent(cfg.k)+'&dev='+encodeURIComponent(cfg.dev),{cache:'no-store'}); if(rr.ok) evs=await rr.json(); }catch(x){} }
    var vib=(cfg&&cfg.vib)?[90,60,90]:undefined;
    if(!evs||!evs.length){ return self.registration.showNotification('ACHTUNG MOBILE',{body:'Yeni bildirim',tag:'ach-genel',vibrate:vib,data:{go:''}}); }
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