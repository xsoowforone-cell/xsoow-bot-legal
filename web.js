/* Web de XSOOW BOT. El escudo 3D solo se carga en ordenadores; en el móvil se queda la imagen escudo.webp. */
(function () {
  'use strict';
  var d = document, raiz = d.documentElement;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  raiz.classList.add('js');

  /* Menú del móvil */
  var boton = d.getElementById('menu-b'), menu = d.getElementById('menu');
  if (boton && menu) {
    var abrir = function (si) {
      boton.setAttribute('aria-expanded', String(si));
      boton.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
      menu.classList.toggle('abierto', si);
    };
    boton.addEventListener('click', function () { abrir(boton.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') { abrir(false); boton.focus(); }
    });
  }

  /* Medidor: las señales suman puntos al llegar a la pantalla */
  var medidor = d.getElementById('medidor'), total = d.getElementById('total');
  if (medidor && total && !quieto && 'IntersectionObserver' in window) {
    var fin = +total.textContent;
    medidor.classList.add('espera');
    total.textContent = '0';
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      medidor.classList.remove('espera');
      var t0 = performance.now();
      requestAnimationFrame(function paso(t) {
        var p = Math.min(1, Math.max(0, (t - t0 - 500) / 1100));
        total.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(paso);
      });
    }, { threshold: 0.45 }).observe(medidor);
  }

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
      var geo = new T.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 8, curveSegments: 48 });
      var m = new T.Mesh(geo, mat); m.position.z = z; g.add(m); return m;
    }
    var bronce = new T.MeshPhysicalMaterial({ color: 0x8a6a55, metalness: 1, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    var rojo = new T.MeshPhysicalMaterial({ color: 0xb00508, metalness: 0.5, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.35 });
    var plata = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
    pieza(forma(1), 0.3, 0.09, -0.2, bronce);
    pieza(forma(0.86), 0.06, 0.05, 0.2, rojo);
    var v = new T.Shape(), a = 0.115;
    v.moveTo(-0.56 - a, 0.02); v.lineTo(-0.56 + a * 0.4, 0.02 + a * 1.4); v.lineTo(-0.13, -0.27);
    v.lineTo(0.52, 0.55); v.lineTo(0.52 + a * 1.5, 0.55 - a * 1.2); v.lineTo(-0.13, -0.62); v.closePath();
    pieza(v, 0.07, 0.035, 0.31, plata);
    g.position.y = 0.05; esc.add(g);
    return { pinta: function (x, y) { g.rotation.set(x, y, 0); r.render(esc, cam); }, medida: function (n) { r.setSize(n, n, false); } };
  }
  window.xsEscudo = crearEscudo;

  var caja = d.getElementById('escudo');
  var red = navigator.connection || {};
  if (!caja || quieto || red.saveData || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches) return;
  addEventListener('load', function () {
    var s = d.createElement('script');
    s.src = 'three.min.js';
    s.onload = function () {
      var lienzo = d.createElement('canvas'), e;
      try { e = crearEscudo(window.THREE, lienzo, caja.clientWidth, Math.min(devicePixelRatio || 1, 1.75)); } catch (x) { return; }
      var X = 0.1, Y = -0.5, ox = X, oy = Y, viva = true, pide = 0;
      e.pinta(X, Y);
      lienzo.setAttribute('aria-hidden', 'true');
      caja.appendChild(lienzo);
      requestAnimationFrame(function () { caja.classList.add('vivo'); });
      /* Solo se dibuja mientras algo cambia: puntero, scroll o tamaño */
      function cuadro() {
        pide = 0;
        X += (ox - X) * 0.09; Y += (oy - Y) * 0.09;
        e.pinta(X, Y);
        if (viva && Math.abs(ox - X) + Math.abs(oy - Y) > 0.0008) pedir();
      }
      function pedir() { if (!pide && viva) pide = requestAnimationFrame(cuadro); }
      var px = 0, py = 0;
      function meta() { ox = 0.1 + py * 0.22 + scrollY * 0.0004; oy = -0.5 + px * 0.55 + scrollY * 0.0016; pedir(); }
      addEventListener('pointermove', function (ev) { px = ev.clientX / innerWidth * 2 - 1; py = ev.clientY / innerHeight * 2 - 1; meta(); }, { passive: true });
      addEventListener('scroll', meta, { passive: true });
      addEventListener('resize', function () { e.medida(caja.clientWidth); pedir(); });
      new IntersectionObserver(function (es) { viva = es[0].isIntersecting; pedir(); }).observe(caja);
    };
    d.head.appendChild(s);
  });
})();
