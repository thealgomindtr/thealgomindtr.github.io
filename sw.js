/* TAM · TheAlgoMind — telefon ve akıllı saat bildirimi (panel kapalıyken, telefon kilitliyken de gelir) */
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { metin: e.data ? e.data.text() : "" }; }
  var tehlike = d.tur === "tehlike";
  e.waitUntil(self.registration.showNotification(d.baslik || "TAM", {
    body: d.metin || "",
    icon: "ikon-192.png",
    badge: "rozet-96.png",
    vibrate: tehlike ? [500, 150, 500, 150, 500] : [300, 120, 300],
    tag: "tam-" + (d.id || Date.now()),
    renotify: true,
    requireInteraction: tehlike,
    timestamp: d.zaman || Date.now(),
    data: { url: self.registration.scope }
  }));
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(l){
    for (var i = 0; i < l.length; i++) { if ("focus" in l[i]) return l[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
