/* TAM · dönen tel-kafes beyin (canvas). new Beyin(canvas,{renk,hiz,yogunluk,nokta}) */
function Beyin(cv, o){
  o = o || {};
  var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var renk = o.renk || [22,224,106], renk2 = o.renk2 || [56,224,224];
  var hiz = o.hiz || 0.35, yog = o.yogunluk || 1, nN = o.nokta || 26, cizgiK = o.kalinlik || 0.7;
  var W, H, R, aci = o.baslangic || 0.6, son = 0, calis = true, self = this;

  // --- beyin yüzeyi: iki yarımküre + kıvrımlar + beyincik ---
  function yuzey(u, v, yari){            // u: 0..2π (boylam), v: 0..π (enlem)
    var sx = Math.sin(v) * Math.cos(u), sy = Math.cos(v), sz = Math.sin(v) * Math.sin(u);
    var z = sz * 1.0;
    var gen = 0.70 * (1 - 0.16 * Math.max(0, z));            // ön (alın) daha dar
    var x = yari * (0.06 + Math.abs(sx) * gen);              // iki yarımküre, ortada yarık
    var y = sy * 0.70; if (y < 0) y *= 0.72;                  // alt taraf basık
    // şakak lobu (alt-yan-ön çıkıntı)
    var sak = Math.exp(-Math.pow((sy + 0.45) / 0.22, 2)) * Math.exp(-Math.pow((sz - 0.2) / 0.45, 2));
    x += yari * sak * 0.08; y -= sak * 0.05;
    // kıvrımlar (gyri)
    var k = 1 + 0.05 * Math.sin(11 * v + 4 * u) * Math.sin(7 * u + 2 * v) + 0.025 * Math.sin(17 * v - 6 * u);
    return [x * k, y * k, z * k];
  }
  // çizgi ağı
  var hatlar = [];
  function agKur(){
    hatlar = [];
    var NU = Math.round(22 * yog), NV = Math.round(13 * yog), ADIM = 40;
    [-1, 1].forEach(function(yr){
      // boylam çizgileri: her yarımkürede x>0 / x<0 tarafı
      for (var i = 0; i < NU; i++){
        var u = (i / NU) * Math.PI * 2, h = [];
        for (var j = 0; j <= ADIM; j++){
          var v = 0.06 + (j / ADIM) * (Math.PI - 0.12), p = yuzey(u + 0.11 * Math.sin(9 * v + 2 * u), v, yr);
          if (p[0] * yr < 0.02) { if (h.length > 1) hatlar.push(h); h = []; continue; }
          h.push(p);
        }
        if (h.length > 1) hatlar.push(h);
      }
      // enlem çizgileri
      for (var j2 = 1; j2 < NV; j2++){
        var v2 = (j2 / NV) * Math.PI, h2 = [];
        for (var i2 = 0; i2 <= ADIM * 2; i2++){
          var u2 = (i2 / (ADIM * 2)) * Math.PI * 2, p2 = yuzey(u2, v2 + 0.07 * Math.sin(10 * u2 + 3 * v2), yr);
          if (p2[0] * yr < 0.02) { if (h2.length > 1) hatlar.push(h2); h2 = []; continue; }
          h2.push(p2);
        }
        if (h2.length > 1) hatlar.push(h2);
      }
    });
    // beyincik (arka-alt küçük top, yatay çizgiler)
    for (var b = 1; b < 8; b++){
      var vb = (b / 8) * Math.PI, hb = [];
      for (var ib = 0; ib <= 48; ib++){
        var ub = (ib / 48) * Math.PI * 2;
        hb.push([Math.sin(vb) * Math.cos(ub) * 0.40, -0.42 + Math.cos(vb) * 0.16, -0.70 + Math.sin(vb) * Math.sin(ub) * 0.24]);
      }
      hb.soluk = true; hatlar.push(hb);
    }
    // beyin sapı
    for (var s = 0; s < 6; s++){
      var as = s / 6 * Math.PI * 2, hs = [];
      for (var t = 0; t <= 10; t++) hs.push([Math.cos(as) * 0.09, -0.40 - t * 0.035, -0.38 + Math.sin(as) * 0.09 - t * 0.012]);
      hs.soluk = true; hatlar.push(hs);
    }
  }
  // sinyal noktaları (nöronlar) + aralarında akan sinyaller
  var noktalar = [], akislar = [];
  function noktaKur(){
    noktalar = [];
    for (var i = 0; i < nN; i++){
      var yr = Math.random() < 0.5 ? -1 : 1, u, v, p;
      do { u = Math.random() * Math.PI * 2; v = 0.3 + Math.random() * 2.3; p = yuzey(u, v, yr); } while (p[0] * yr < 0.08);
      noktalar.push({p: p, faz: Math.random() * 6.28, h: 0.6 + Math.random() * 1.6});
    }
  }
  function boyut(){
    var r = cv.getBoundingClientRect(); W = Math.max(10, r.width); H = Math.max(10, r.height);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); R = Math.min(W, H) * (o.olcek || 0.36);
  }
  function proj(p, ca, sa){
    // y ekseni etrafında dönüş + hafif öne eğim
    var x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca, y = p[1];
    var e = o.egim != null ? o.egim : 0.55, y2 = y * Math.cos(e) - z * Math.sin(e), z2 = y * Math.sin(e) + z * Math.cos(e);
    var per = 2.8 / (2.8 - z2);
    return [W / 2 + x * R * per, H / 2 - y2 * R * per + R * 0.06, z2];
  }
  var _parl = null, _parlRenk = null;
  function parlama(){
    var key = renk.join(",");
    if (_parl && _parlRenk === key) return _parl;
    _parl = document.createElement("canvas"); _parl.width = _parl.height = 64; _parlRenk = key;
    var c2 = _parl.getContext("2d"), g2 = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    g2.addColorStop(0, "rgba(" + key + ",1)"); g2.addColorStop(1, "rgba(" + key + ",0)");
    c2.fillStyle = g2; c2.fillRect(0, 0, 64, 64); return _parl;
  }
  var gorunur = true;
  try { new IntersectionObserver(function(e){ gorunur = e[0].isIntersecting; }).observe(cv); } catch(e){}
  function rgba(c, a){ return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")"; }
  var FPS = o.fps || 30;
  function ciz(t){
    if (!calis) return;
    if (!o.statik && (!gorunur || (son && t - son < 1000 / FPS - 2))){ requestAnimationFrame(ciz); return; }
    var dt = son ? Math.min(0.08, (t - son) / 1000) : 0.016; son = t;
    aci += dt * hiz;
    var ca = Math.cos(aci), sa = Math.sin(aci), zaman = t / 1000;
    ctx.clearRect(0, 0, W, H);
    // hafif hale
    var g = ctx.createRadialGradient(W / 2, H / 2, R * 0.1, W / 2, H / 2, R * 1.5);
    g.addColorStop(0, rgba(renk, 0.10)); g.addColorStop(1, rgba(renk, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = cizgiK; ctx.lineCap = "round";
    // segmentleri derinliğe göre 8 kovaya topla, her kova TEK stroke (çok daha hızlı)
    var KOVA = 8, kovalar = [];
    for (var kk = 0; kk < KOVA * 2; kk++) kovalar.push(new Path2D());
    for (var i = 0; i < hatlar.length; i++){
      var h = hatlar[i], onceki = null;
      for (var j = 0; j < h.length; j++){
        var q = proj(h[j], ca, sa);
        if (onceki){
          var z = (q[2] + onceki[2]) / 2;
          var kv = Math.max(0, Math.min(KOVA - 1, Math.floor((z + 1.1) / 2.2 * KOVA)));
          var pth = kovalar[kv + (h.soluk ? KOVA : 0)];
          pth.moveTo(onceki[0], onceki[1]); pth.lineTo(q[0], q[1]);
        }
        onceki = q;
      }
    }
    for (var kv2 = 0; kv2 < KOVA * 2; kv2++){
      var lvl = kv2 % KOVA, zc = (lvl + 0.5) / KOVA * 2.2 - 1.1;
      var al2 = (0.10 + 0.55 * Math.max(0, (zc + 1.1) / 2.2)) * (kv2 >= KOVA ? 0.45 : 1);
      ctx.strokeStyle = rgba(zc > 0 ? renk2 : renk, al2); ctx.stroke(kovalar[kv2]);
    }
    // akan sinyaller (iki nöron arası ışık)
    if (Math.random() < 0.06 && akislar.length < 6){
      var a1 = noktalar[(Math.random() * noktalar.length) | 0], a2 = noktalar[(Math.random() * noktalar.length) | 0];
      if (a1 !== a2) akislar.push({a: a1, b: a2, t: 0});
    }
    for (var k = akislar.length - 1; k >= 0; k--){
      var f = akislar[k]; f.t += dt * 1.1;
      if (f.t >= 1){ f.b.flas = 1; akislar.splice(k, 1); continue; }
      var pa = proj(f.a.p, ca, sa), pb = proj(f.b.p, ca, sa);
      var mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2 - R * 0.25;
      var tt = f.t, x = (1-tt)*(1-tt)*pa[0] + 2*(1-tt)*tt*mx + tt*tt*pb[0], y = (1-tt)*(1-tt)*pa[1] + 2*(1-tt)*tt*my + tt*tt*pb[1];
      ctx.strokeStyle = rgba(renk2, 0.18); ctx.lineWidth = cizgiK * 0.8;
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.quadraticCurveTo(mx, my, pb[0], pb[1]); ctx.stroke();
      ctx.fillStyle = rgba([255,255,255], 0.95);
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, R * 0.022), 0, 6.283); ctx.fill();
    }
    ctx.lineWidth = cizgiK;
    // yanıp sönen nöronlar
    for (var n = 0; n < noktalar.length; n++){
      var d = noktalar[n], q2 = proj(d.p, ca, sa), on = q2[2] > -0.2;
      var par = 0.5 + 0.5 * Math.sin(zaman * d.h * 3 + d.faz);
      d.flas = Math.max(0, (d.flas || 0) - dt * 1.5);
      var al = (on ? 0.30 + 0.70 * par : 0.10 * par) + d.flas, rr = R * (0.010 + 0.012 * par + 0.025 * d.flas);
      ctx.globalAlpha = Math.min(1, al) * 0.9;
      ctx.drawImage(parlama(), q2[0] - rr * 5, q2[1] - rr * 5, rr * 10, rr * 10);
      ctx.globalAlpha = 1;
      ctx.fillStyle = rgba([235,255,245], Math.min(1, al));
      ctx.beginPath(); ctx.arc(q2[0], q2[1], rr, 0, 6.283); ctx.fill();
    }
    if (!o.statik) requestAnimationFrame(ciz);
  }
  this.renk = function(c1, c2){ renk = c1; renk2 = c2 || c1; };
  this.dur = function(){ calis = false; };
  this.basla = function(){ if (!calis){ calis = true; son = 0; requestAnimationFrame(ciz); } };
  agKur(); noktaKur(); boyut();
  if (o.statik){ ciz(1000); return; }
  window.addEventListener("resize", boyut);
  if (window.ResizeObserver) new ResizeObserver(function(){ boyut(); }).observe(cv);   // kutu boyu değişince beyni yeniden ölçekle
  document.addEventListener("visibilitychange", function(){ document.hidden ? self.dur() : self.basla(); });
  requestAnimationFrame(ciz);
}
