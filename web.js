/* Web de XSOOW BOT. Animaciones propias: no carga nada de otros sitios. */
(function () {
  'use strict';
  var d = document, raiz = d.documentElement;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  var $ = function (id) { return d.getElementById(id); };
  var todos = function (s, e) { return Array.prototype.slice.call((e || d).querySelectorAll(s)); };
  var entre = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var tramo = function (p, a, b) { return entre((p - a) / (b - a), 0, 1); };
  var suave = function (t) { return t * t * (3 - 2 * t); };
  if (!quieto) raiz.classList.add('anim');

  /* Menú del móvil */
  var boton = $('menu-b'), menu = $('menu');
  function abrir(si) {
    boton.setAttribute('aria-expanded', String(si));
    boton.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('abierto', si);
  }
  boton.addEventListener('click', function () { abrir(boton.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') { abrir(false); boton.focus(); } });

  /* Comandos por pestañas */
  var tabs = todos('#tabs button'), paneles = tabs.map(function (b) { return $(b.getAttribute('aria-controls')); });
  function verTab(n, foco) {
    tabs.forEach(function (b, i) { var si = i === n; b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1; if (!quieto) paneles[i].hidden = !si; });
    if (foco) tabs[n].focus();
  }
  if (!quieto) {
    $('tabs').hidden = false; verTab(0);
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { verTab(i); });
      b.addEventListener('keydown', function (e) {
        var s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (s) { e.preventDefault(); verTab((i + s + tabs.length) % tabs.length, true); }
      });
    });
    if (location.hash === '#falsos') verTab(1);
  }

  /* Detector: puntos reales que da el bot a cada mensaje con la sensibilidad media */
  var CASOS = [
    [7, [['Invitación a otro servidor', 4], ['Promesa de dinero', 3]]],
    [11, [['Frases típicas de estafa', 6], ['Imita a Discord', 3], ['Tipo de dirección sospechosa', 2]]],
    [6, [['Frase típica de estafa', 3], ['Enlace acortado', 2], ['Palabra sospechosa', 1]]],
    [0, []]
  ];
  var ops = todos('#ops button'), total = $('total'), marcador = $('marcador'), pideNum = 0;
  function numero(a, b) {
    cancelAnimationFrame(pideNum);
    if (quieto) { total.textContent = b; return; }
    var t0 = performance.now();
    pideNum = requestAnimationFrame(function paso(t) {
      var p = entre((t - t0) / 700, 0, 1);
      total.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - p, 4)));
      if (p < 1) pideNum = requestAnimationFrame(paso);
    });
  }
  function caso(n, desde) {
    var c = CASOS[n], sen = $('sen'), fallo = $('fallo');
    ops.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === n)); });
    numero(desde == null ? +total.textContent : desde, c[0]);
    marcador.classList.toggle('ok', !c[0]);
    marcador.style.setProperty('--x', Math.min(1, c[0] / 12) || 0.012);
    sen.replaceChildren.apply(sen, (c[1].length ? c[1] : [['YouTube está en la lista de sitios permitidos', 0]]).map(function (s, i) {
      var li = d.createElement('li'), b = d.createElement('b');
      li.style.setProperty('--i', i); li.textContent = s[0];
      if (s[1]) { b.textContent = '+' + s[1]; li.appendChild(b); }
      return li;
    }));
    fallo.textContent = c[0] ? 'Mensaje borrado' : 'El mensaje se queda';
  }
  ops.forEach(function (b, i) { b.addEventListener('click', function () { caso(i); }); });
  marcador.style.setProperty('--x', 7 / 12);

  if (quieto) return;

  /* Aparecer una vez al llegar */
  var porVer = todos('.rv').filter(function (e) { return e.getBoundingClientRect().top > innerHeight * 0.9; });
  porVer.forEach(function (e) { e.classList.add('oc'); });
  var ojo = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { ojo.unobserve(e.target); e.target.classList.remove('oc'); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  porVer.forEach(function (e) { ojo.observe(e); });

  /* Tarjetas que se actúan: al llegar y otra vez al pasar el puntero */
  function toca(e) { e.classList.remove('toca'); void e.offsetWidth; e.classList.add('toca'); e._t = performance.now(); }
  var ojo2 = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { ojo2.unobserve(e.target); toca(e.target); } });
  }, { threshold: 0.35 });
  todos('.demo').forEach(function (e) {
    ojo2.observe(e);
    e.closest('.tj').addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse' && performance.now() - (e._t || 1e9) > 3800) toca(e); });
  });
  ojo2.observe($('vista'));
  new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); caso(0, 0); } }, { threshold: 0.45 }).observe(marcador);

  /* Comandos que se escriben solos */
  var ojo3 = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      ojo3.unobserve(e.target);
      var t = e.target, texto = t.dataset.texto, n = 0;
      (function letra() { t.textContent = texto.slice(0, ++n); if (n < texto.length) setTimeout(letra, 34); })();
    });
  }, { threshold: 1 });
  todos('[data-escribe]').forEach(function (e) {
    e.dataset.texto = e.textContent; e.setAttribute('aria-label', e.textContent);
    e.style.minWidth = Math.min(e.offsetWidth, innerWidth - 120) + 'px';
    if (e.getBoundingClientRect().top > innerHeight) { e.textContent = '\u00a0'; ojo3.observe(e); }
  });

  /* Sección actual en la barra */
  var enlaces = todos('#menu a[href^="#"]');
  var ojo4 = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) enlaces.forEach(function (a) { a.classList.toggle('aqui', a.getAttribute('href') === '#' + e.target.id); }); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  enlaces.forEach(function (a) { var s = d.querySelector(a.getAttribute('href')); if (s) ojo4.observe(s); });
  ojo4.observe($('escena'));

  /* Escudo 3D */
  function crearEscudo(T, lienzo, lado, dpr) {
    var r = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true });
    r.setPixelRatio(dpr); r.setSize(lado, lado, false);
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    /* Estudio: paneles de luz que se reflejan en el metal */
    var est = new T.Scene(); est.background = new T.Color(0x000000);
    [[0xffffff, 9, -5, 3, 2.5, 1.6, 7], [0xffffff, 6, 5, 2, 1, 0.7, 7], [0xffb59a, 3, 0, 6, 1, 7, 1.4],
      [0xff3037, 3, 3, -5, 2, 6, 1.6], [0xffffff, 0.2, 0, 1.5, 7, 5, 1]].forEach(function (p) {
      var m = new T.Mesh(new T.PlaneGeometry(p[5], p[6]),
        new T.MeshBasicMaterial({ color: new T.Color(p[0]).multiplyScalar(p[1]), side: T.DoubleSide }));
      m.position.set(p[2], p[3], p[4]); m.lookAt(0, 0, 0); est.add(m);
    });
    var esc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.1, 50), g = new T.Group();
    cam.position.z = 7;
    esc.environment = new T.PMREMGenerator(r).fromScene(est, 0.035).texture;
    var l = new T.DirectionalLight(0xffffff, 0.55); l.position.set(-3, 4, 5); esc.add(l);
    function forma(k) {
      var s = new T.Shape();
      s.moveTo(0, 1.42 * k);
      s.bezierCurveTo(0.42 * k, 1.2 * k, 0.82 * k, 1.08 * k, 1.14 * k, 1.05 * k);
      s.lineTo(1.14 * k, 0.08 * k);
      s.bezierCurveTo(1.14 * k, -0.74 * k, 0.62 * k, -1.24 * k, 0, -1.56 * k);
      s.bezierCurveTo(-0.62 * k, -1.24 * k, -1.14 * k, -0.74 * k, -1.14 * k, 0.08 * k);
      s.lineTo(-1.14 * k, 1.05 * k);
      s.bezierCurveTo(-0.82 * k, 1.08 * k, -0.42 * k, 1.2 * k, 0, 1.42 * k);
      return s;
    }
    function pieza(s, fondo, bisel, z, mat) {
      var geo = new T.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 5, curveSegments: 26 });
      var m = new T.Mesh(geo, mat); m.position.z = z; g.add(m); return m;
    }
    var bronce = new T.MeshStandardMaterial({ color: 0x9a7a64, metalness: 1, roughness: 0.27 });
    var rojo = new T.MeshStandardMaterial({ color: 0xb80509, metalness: 0.5, roughness: 0.4 });
    var plata = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.18, roughness: 0.24 });
    pieza(forma(1), 0.3, 0.09, -0.2, bronce);
    pieza(forma(0.86), 0.06, 0.05, 0.2, rojo);
    var v = new T.Shape(), a = 0.115;
    v.moveTo(-0.56 - a, 0.02); v.lineTo(-0.56 + a * 0.4, 0.02 + a * 1.4); v.lineTo(-0.13, -0.27);
    v.lineTo(0.52, 0.55); v.lineTo(0.52 + a * 1.5, 0.55 - a * 1.2); v.lineTo(-0.13, -0.62); v.closePath();
    pieza(v, 0.07, 0.035, 0.31, plata);
    g.position.y = 0.05; esc.add(g);
    return { pinta: function (x, y, golpe) { g.rotation.set(x, y, 0); g.position.z = -0.5 * (golpe || 0); rojo.emissive.setRGB(0.55 * (golpe || 0), 0.03 * (golpe || 0), 0.03 * (golpe || 0)); r.render(esc, cam); }, medida: function (n) { r.setSize(n, n, false); }, calidad: function (k) { r.setPixelRatio(k); } };
  }

  /* Movimiento ligado al scroll */
  var escena = $('escena'), caja = $('escudo'), portada = $('portada'), halo = d.querySelector('.halo'), cuenta = $('cuenta'), num = cuenta.querySelector('strong');
  var spam = todos('.spam').map(function (e, i) { return { e: e, x: +e.dataset.x, y: +e.dataset.y, r: +e.dataset.r, a: 0.2 + i * 0.085 }; });
  var voces = todos('#palabras span'), palabrasF = todos('#frase i'), frase = $('frase'), vista = $('vista'), cierre = d.querySelector('.cierre img'), barra = d.querySelector('.barra'), leido = d.createElement('i');
  leido.className = 'leido'; barra.appendChild(leido);
  var tres = null, px = 0, py = 0, X = 0.1, Y = -0.5, G = 0, pide = 0, W, H, largo, ancho;
  /* Resolución del 3D según el equipo: si los cuadros tardan, baja sola; si ni así, se queda la imagen */
  var nivel = 0, lentos = 0, antes = 0, LADO = [820, 600, 430];
  function nitidez() { return Math.min(devicePixelRatio || 1, LADO[nivel] / caja.clientWidth); }
  function vigila(t) {
    var dt = t - antes; antes = t;
    if (!tres || dt > 250) return;
    lentos = entre(lentos + (dt > 24 ? 1 : -0.6), 0, 30);
    if (lentos < 16) return;
    lentos = 0;
    if (++nivel < LADO.length) tres.calidad(nitidez());
    else { tres = null; caja.classList.remove('vivo'); }
  }
  function mide() { W = innerWidth; H = innerHeight; largo = escena.offsetHeight - H; ancho = W > 1040; if (tres) { tres.calidad(nitidez()); tres.medida(caja.clientWidth); } pedir(); }
  function pedir() { if (!pide) pide = requestAnimationFrame(cuadro); }

  function cuadro(t) {
    pide = 0;
    vigila(t || 0);
    var y = scrollY, p = entre(y / largo, 0, 1), sigue = false;
    barra.classList.toggle('lisa', y < largo);
    leido.style.transform = 'scaleX(' + (y / Math.max(1, raiz.scrollHeight - H)).toFixed(4) + ')';

    if (y < largo + H) {
      var sale = suave(tramo(p, 0.02, 0.17)), centro = suave(tramo(p, 0.03, 0.22)), fin = suave(tramo(p, 0.68, 0.82));
      portada.style.transform = 'translate3d(0,' + (-sale * 90).toFixed(1) + 'px,0)';
      portada.style.opacity = (1 - sale).toFixed(3);
      portada.style.visibility = sale > 0.98 ? 'hidden' : '';
      var golpe = 0, frenados = 0;
      spam.forEach(function (s) {
        var t = tramo(p, s.a, s.a + 0.19), viaje = Math.min(1, t / 0.62), roto = tramo(t, 0.62, 1), k = 1 - suave(viaje) * 0.74;
        s.e.style.opacity = t <= 0 || t >= 1 ? 0 : (Math.min(1, viaje * 5) * (1 - roto)).toFixed(3);
        s.e.style.transform = 'translate(-50%,-50%) translate3d(' + (s.x * k * W / 100).toFixed(1) + 'px,' + (s.y * k * H / 100).toFixed(1) + 'px,0) rotate(' + (s.r * (1 + roto * 3)).toFixed(1) + 'deg) scale(' + (1 - viaje * 0.12 - roto * 0.45).toFixed(3) + ')';
        s.e.style.filter = roto > 0 ? 'blur(' + (roto * 9).toFixed(1) + 'px)' : 'none';
        golpe = Math.max(golpe, Math.sin(Math.PI * tramo(t, 0.55, 0.95)));
        if (t >= 0.62) frenados++;
      });
      var ve = tramo(p, 0.2, 0.25) * (1 - tramo(p, 0.69, 0.74));
      cuenta.style.opacity = ve.toFixed(3);
      if (num.textContent !== String(frenados)) num.textContent = frenados;
      voces.forEach(function (e, i) {
        var t = suave(tramo(p, 0.74 + i * 0.055, 0.82 + i * 0.055));
        e.style.opacity = t.toFixed(3); e.style.transform = 'translate3d(0,' + ((1 - t) * 60).toFixed(1) + 'px,0)';
      });
      var dx = ancho ? 23 * (1 - centro) : 0, dy = ancho ? 0 : 17 * centro;
      caja.style.transform = 'translate3d(' + dx.toFixed(2) + 'vw,' + dy.toFixed(2) + 'svh,0) scale(' + (1 - centro * 0.1 + fin * 0.35 + golpe * 0.02).toFixed(4) + ')';
      caja.style.opacity = (1 - fin * 0.8).toFixed(3);
      halo.style.transform = 'translate3d(' + dx.toFixed(2) + 'vw,0,0)';
      halo.style.opacity = (0.6 + golpe * 0.4 - fin * 0.4).toFixed(3);
      if (tres) {
        var ox = 0.1 * (1 - centro) + py * 0.16, oy = -0.5 * (1 - centro) + px * 0.36 + fin * 0.5;
        X += (ox - X) * 0.14; Y += (oy - Y) * 0.14; G += (golpe - G) * 0.35;
        tres.pinta(X, Y, G);
        sigue = Math.abs(ox - X) + Math.abs(oy - Y) + Math.abs(golpe - G) > 0.002;
      }
    }

    var f = frase.getBoundingClientRect();
    if (f.top < H && f.bottom > 0) {
      var q = tramo(H * 0.86 - f.top, 0, f.height + H * 0.3) * (palabrasF.length + 2);
      palabrasF.forEach(function (e, i) { e.style.opacity = (0.16 + 0.84 * entre(q - i, 0, 1)).toFixed(3); });
    }
    var v = vista.getBoundingClientRect();
    if (v.top < H * 1.2 && v.bottom > -H) vista.style.setProperty('--v', suave(tramo(H - v.top, H * 0.05, H * 0.72)).toFixed(4));
    var c = cierre.parentElement.getBoundingClientRect();
    if (c.top < H) cierre.style.setProperty('--v', tramo(H - c.top, H * 0.4, c.height).toFixed(4));
    if (sigue) pedir();
  }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', mide);
  addEventListener('load', mide);
  mide();

  /* El 3D solo en ordenadores; en el móvil se mueve la imagen */
  var red = navigator.connection || {};
  if (red.saveData || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches) return;
  addEventListener('pointermove', function (e) { px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; if (scrollY < largo + H) pedir(); }, { passive: true });
  function carga3d() {
    var s = d.createElement('script');
    s.src = 'three.min.js';
    s.onload = function () {
      var l = d.createElement('canvas');
      try { tres = crearEscudo(window.THREE, l, caja.clientWidth, nitidez()); tres.pinta(X, Y, 0); } catch (x) { tres = null; return; }
      caja.appendChild(l); requestAnimationFrame(function () { caja.classList.add('vivo'); }); pedir();
    };
    d.head.appendChild(s);
  }
  if (d.readyState === 'complete') carga3d(); else addEventListener('load', carga3d);
})();
