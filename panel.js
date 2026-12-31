/* Panel de XSOOW BOT. El inicio de sesión y los permisos los comprueba el bot (panel_api.py) en cada petición:
   esta página solo muestra lo que el bot responde. La dirección del bot está al principio de panel.html. */
(function () {
  'use strict';
  /* No dejar que otra web meta el panel dentro de la suya para engañar con los clics */
  if (window.top !== window.self) { document.documentElement.hidden = true; return; }

  const $ = s => document.querySelector(s);
  const API = document.querySelector('meta[name="xs-api"]').content.replace(/\/+$/, '');
  const S = { tok: null, gid: null, st: null, tab: 'general', guilds: [], pausa: false, turno: 0 };
  let timer = null;

  /* sessionStorage puede estar bloqueado: en ese caso devuelve undefined */
  const guarda = (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const lee = k => { try { return sessionStorage.getItem(k); } catch (e) { return undefined; } };

  /* Crea elementos. Los textos siempre entran como texto, nunca como HTML. */
  function h(tipo, props, ...hijos) {
    const e = document.createElement(tipo);
    for (const [k, v] of Object.entries(props || {})) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...hijos.flat(Infinity).filter(c => c != null && c !== false));
    return e;
  }

  async function api(ruta, cuerpo) {
    let r, d = {};
    try {
      r = await fetch(API + ruta, {
        method: cuerpo ? 'POST' : 'GET',
        headers: { Authorization: 'Bearer ' + S.tok, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
      });
    } catch (e) {
      throw new Error('El bot no responde. Puede estar apagado o reiniciándose.');
    }
    try { d = await r.json(); } catch (e) { /* respuesta sin JSON */ }
    if (r.status === 401) { salir(); throw new Error(d.error || 'Tu sesión venció. Entra de nuevo.'); }
    if (r.status === 429) throw new Error(d.error || 'Vas muy rápido. Espera unos segundos.');
    if (!r.ok) throw new Error(d.error || (r.status === 404 ? 'El bot no responde. Puede estar apagado o reiniciándose.' : 'Error ' + r.status));
    return d;
  }

  function aviso(texto, mal) {
    const e = h('div', { class: 'nota' + (mal ? ' mal' : '') }, texto);
    $('#avisos').append(e);
    setTimeout(() => e.remove(), mal ? 6500 : 3000);
  }
  /* Una acción a la vez: evita guardar dos veces por un doble clic */
  let ocupado = false;
  async function accion(f) {
    if (ocupado) return;
    ocupado = true; $('#vista').setAttribute('aria-busy', 'true');
    try { await f(); } catch (e) { aviso(e.message, true); if (S.tok && S.st) pintar(); }
    ocupado = false; $('#vista').removeAttribute('aria-busy');
  }
  const ruta = fin => '/api/guild/' + encodeURIComponent(S.gid) + (fin || '');
  const cambia = (c, texto) => accion(async () => { S.st = await api(ruta('/config'), c); aviso(texto || 'Guardado'); pintar(); });
  const lista = (l, a, v, f) => {
    if (!String(v).trim()) return aviso('Escribe algo antes de añadir', true);
    return accion(async () => { S.st = await api(ruta('/list'), { lista: l, accion: a, valor: v, fuerte: f }); aviso(a === 'add' ? 'Añadido' : 'Quitado'); pintar(); });
  };

  /* Piezas */
  const premium = () => S.st.plan !== 'gratis';
  const marca = () => premium() ? null : h('span', { class: 'etq pro' }, 'Premium');
  const tarjeta = (titulo, texto, ...resto) => h('section', { class: 'tj' }, h('h2', null, titulo), texto && h('p', { class: 'mut' }, texto), ...resto);
  const ancha = e => { e.classList.add('ancha'); return e; };
  const interruptor = (k, titulo, texto, on, fn) => h('label', { class: 'inter' },
    h('span', null, h('b', null, titulo), h('span', { class: 'mut' }, texto)),
    h('input', { type: 'checkbox', role: 'switch', 'data-k': k, checked: on, onchange: e => fn(e.target.checked) }), h('i'));
  const fichas = (items, vacio) => h('div', { class: 'fichas' }, items.length ? items : h('span', { class: 'mut' }, vacio));
  const ficha = (texto, quitar, extra, clase) => h('span', { class: 'ficha' + (clase || '') }, texto, extra && h('small', null, extra),
    h('button', { type: 'button', 'aria-label': 'Quitar ' + texto, title: 'Quitar', onclick: quitar }, '×'));
  const alEnter = f => e => { if (e.key === 'Enter') { e.preventDefault(); f(); } };
  const boton = (texto, fn, props) => h('button', { type: 'button', class: 'btn', onclick: fn, ...props }, texto);

  /* Pestañas */
  function vGeneral() {
    const s = S.st, p = premium();
    const cmin = h('input', { class: 'campo corto', type: 'number', 'data-k': 'cmin', 'aria-label': 'Minutos de silencio', min: 1, max: 10080, value: s.castigo_min, disabled: !p });
    const pban = h('input', { class: 'campo corto', type: 'number', 'data-k': 'pban', 'aria-label': 'Puntos para banear', min: 8, max: 40, value: s.p_ban || 12, disabled: !p });
    const guardaMin = () => cambia({ castigo_min: Number(cmin.value) }), guardaBan = () => cambia({ p_ban: Number(pban.value) });
    cmin.onkeydown = alEnter(guardaMin); pban.onkeydown = alEnter(guardaBan);
    const falta = !s.logs_id
      ? h('div', { class: 'aviso' }, h('div', null, h('b', null, 'Falta elegir el canal de registro'), h('p', null, 'Sin él, el bot no puede enseñarte lo que detecta.')))
      : s.prueba && h('div', { class: 'aviso' }, h('div', null, h('b', null, 'El bot está en modo prueba'), h('p', null, 'Te avisa del spam, pero no borra ni castiga.')),
        boton('Activarlo de verdad', () => cambia({ prueba: false }, 'Listo: el bot ya actúa'), { 'data-k': 'activar' }));
    return h('div', null, falta, h('div', { class: 'rej' },
      tarjeta('Plan', null,
        h('p', { class: 'grande' }, { premium: 'Premium', prueba: 'Prueba gratis', gratis: 'Gratis' }[s.plan] || s.plan),
        h('p', { class: 'mut' }, s.hasta ? 'Vence el ' + new Date(s.hasta * 1000).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Con Premium: silencio y baneo, palabras propias y canales vigilados.'),
        h('div', { class: 'linea' }, h('a', { class: 'btn borde', href: 'index.html#planes' }, 'Ver planes'))),
      tarjeta('Comportamiento', null,
        interruptor('prueba', 'Modo prueba', 'Solo avisa en el registro.', s.prueba, v => cambia({ prueba: v })),
        interruptor('staff', 'Ignorar al staff', 'No revisa a quien gestiona mensajes.', s.ignorar_staff, v => cambia({ ignorar_staff: v }))),
      tarjeta('Sensibilidad', s.sensibilidad === 'personalizada' ? 'Tienes valores personalizados. Si eliges uno, los reemplaza.' : 'Bajo comete menos errores. Alto actúa con menos señales.',
        h('div', { class: 'trio', role: 'group', 'aria-label': 'Sensibilidad' }, ['bajo', 'medio', 'alto'].map(n =>
          h('button', { type: 'button', 'data-k': 's-' + n, 'aria-pressed': String(s.sensibilidad === n), onclick: () => cambia({ sensibilidad: n }) }, n[0].toUpperCase() + n.slice(1))))),
      tarjeta('Canal de registro', 'Aquí deja el bot cada detección. Mejor uno privado del staff.',
        h('div', { class: 'linea' }, h('select', { class: 'campo', 'data-k': 'logs', 'aria-label': 'Canal de registro', onchange: e => e.target.value && cambia({ logs_id: e.target.value }) },
          !s.logs_id && h('option', { value: '' }, 'Elige un canal'), s.canales.map(c => h('option', { value: c.id, selected: c.id === s.logs_id }, '# ' + c.nombre))))),
      tarjeta(['Silencio', marca()], 'Minutos del primer silencio. Crece si reincide.',
        h('div', { class: 'linea' }, cmin, boton('Guardar', guardaMin, { disabled: !p, 'data-k': 'cmin-b' }))),
      tarjeta(['Baneo automático', marca()], 'Para el spam muy grave: de 8 a 40 puntos, más que los de silencio (' + s.p_castigo + ').',
        h('div', { class: 'linea' }, pban, boton(s.p_ban ? 'Actualizar' : 'Activar', guardaBan, { disabled: !p, 'data-k': 'pban-b' }),
          s.p_ban ? boton('Desactivar', () => cambia({ p_ban: 0 }, 'Baneo desactivado'), { class: 'btn borde', 'data-k': 'pban-x' }) : null))));
  }

  function vCanales() {
    const s = S.st, p = premium(), nombres = {};
    s.canales.forEach(c => { nombres[c.id] = '# ' + c.nombre; });
    s.categorias.forEach(c => { nombres[c.id] = c.nombre + ' (categoría)'; });
    const nombre = i => nombres[i] || 'Canal borrado (' + i + ')';
    const elige = (k, op, texto) => h('select', { class: 'campo', 'data-k': k, 'aria-label': texto, disabled: !op.length },
      op.length ? op.map(c => h('option', { value: c.id }, nombres[c.id])) : h('option', { value: '' }, 'No quedan canales'));
    const lib = elige('lib', s.canales.filter(c => !s.libres.includes(c.id)), 'Canal libre');
    const vig = elige('vig', [...s.categorias, ...s.canales].filter(c => !s.vigilados.includes(c.id)), 'Canal vigilado');
    vig.disabled = vig.disabled || !p;
    return h('div', { class: 'rej' },
      ancha(tarjeta('Canales libres', 'Permiten enlaces e imágenes, por ejemplo el de memes.', fichas(s.libres.map(i => ficha(nombre(i), () => lista('libres', 'remove', i))), 'Ninguno'),
        h('div', { class: 'linea' }, lib, boton('Añadir', () => lista('libres', 'add', lib.value), { 'data-k': 'lib-b' })))),
      ancha(tarjeta(['Canales vigilados', marca()], s.vigilados.length ? 'El bot solo revisa estos. Lo que se escriba en los demás no se vigila.' : 'Sin lista, el bot vigila todo el servidor.',
        fichas(s.vigilados.map(i => ficha(nombre(i), () => lista('vigilados', 'remove', i))), 'Todos'),
        h('div', { class: 'linea' }, vig, boton('Añadir', () => lista('vigilados', 'add', vig.value), { disabled: !p, 'data-k': 'vig-b' }),
          s.vigilados.length ? boton('Vigilar todo', () => accion(async () => { S.st = await api(ruta('/vigilar-todos'), {}); aviso('El bot vigila todo el servidor'); pintar(); }), { class: 'btn borde', 'data-k': 'vig-x' }) : null))));
  }

  function vSitios() {
    const campo = h('input', { class: 'campo', type: 'text', 'data-k': 'dom', 'aria-label': 'Sitio web', placeholder: 'miweb.com', autocapitalize: 'none', spellcheck: 'false' });
    const pon = () => lista('dominios', 'add', campo.value);
    campo.onkeydown = alEnter(pon);
    return tarjeta('Sitios permitidos', 'Los enlaces a estos sitios no se borran. YouTube, Twitch, GitHub y otros conocidos ya vienen permitidos.',
      fichas(S.st.dominios.map(d => ficha(d, () => lista('dominios', 'remove', d))), 'Ninguno'),
      h('div', { class: 'linea' }, campo, boton('Añadir', pon, { 'data-k': 'dom-b' })));
  }

  function vPalabras() {
    const s = S.st, p = premium();
    const campo = h('input', { class: 'campo', type: 'text', 'data-k': 'pal', 'aria-label': 'Palabra o frase', maxlength: 40, placeholder: 'gana dinero fácil', disabled: !p });
    const tipo = h('select', { class: 'campo corto', 'data-k': 'tipo', 'aria-label': 'Tipo de palabra', disabled: !p }, h('option', { value: '1' }, 'Fuerte'), h('option', { value: '0' }, 'Débil'));
    const pon = () => lista('palabras', 'add', campo.value, tipo.value === '1');
    campo.onkeydown = alEnter(pon);
    return tarjeta(['Palabras propias', marca()], 'Fuerte suma 3 puntos y débil suma 1. Mínimo 4 letras. Llevas ' + s.palabras.length + ' de ' + s.max_palabras + '.',
      fichas(s.palabras.map(w => ficha(w.p, () => lista('palabras', 'remove', w.p), w.f ? 'fuerte' : 'débil', w.f ? ' f' : '')), 'Ninguna'),
      h('div', { class: 'linea' }, campo, tipo, boton('Añadir', pon, { disabled: !p, 'data-k': 'pal-b' })));
  }

  function vUsuarios() {
    const campo = h('input', { class: 'campo', type: 'text', 'data-k': 'uid', 'aria-label': 'ID del usuario', inputmode: 'numeric', placeholder: 'ID del usuario' });
    const perdona = () => {
      const id = campo.value.trim();
      if (!/^\d{15,21}$/.test(id)) return aviso('Pega el ID del usuario: son solo números, unos 18', true);
      return accion(async () => {
        const r = await api(ruta('/perdonar'), { user_id: id });
        aviso(!r.miembro ? 'Avisos borrados. Ese usuario no está en el servidor' : r.silencio_quitado ? r.miembro + ' ya puede escribir' : 'Avisos de ' + r.miembro + ' borrados, pero no pude quitar el silencio');
        campo.value = '';
      });
    };
    campo.onkeydown = alEnter(perdona);
    return tarjeta('Perdonar a un usuario', 'Quita su silencio y borra sus avisos. Para copiar su ID, activa el modo desarrollador en los ajustes de Discord y haz clic derecho sobre el usuario.',
      h('div', { class: 'linea' }, campo, boton('Perdonar', perdona, { 'data-k': 'uid-b' })));
  }

  function mensajes(d) {
    if (!d.canal) return [h('p', { class: 'mut' }, 'Aún no hay canal de registro. Un administrador puede elegirlo en General.')];
    if (!d.mensajes.length) return [h('p', { class: 'mut' }, 'El canal #' + d.canal + ' todavía no tiene mensajes.')];
    return d.mensajes.map(m => h('article', { class: 'msj' },
      h('header', null, h('b', null, m.autor), m.bot && h('span', { class: 'app' }, 'APP'), h('small', null, new Date(m.ts * 1000).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' }))),
      m.texto && h('p', null, m.texto),
      m.embeds.map(e => h('div', { class: 'emb', style: 'border-color:#' + (Number(e.color) || 0xff3037).toString(16).padStart(6, '0') },
        e.titulo && h('b', null, e.titulo), e.texto && h('p', null, e.texto),
        e.campos.length ? h('dl', null, e.campos.map(f => [h('dt', null, f.n), h('dd', null, f.v)])) : null))));
  }
  function vRegistro() {
    const caja = h('div', { class: 'reg' }, h('p', { class: 'mut' }, 'Cargando…')), gid = S.gid;
    let ultimo = '';
    const carga = async () => {
      try {
        const d = await api(ruta('/logs')), firma = JSON.stringify(d);
        if (S.gid !== gid || firma === ultimo) return;
        if (ultimo) $('#vista').classList.remove('entra');
        ultimo = firma; caja.replaceChildren(...mensajes(d));
      } catch (e) { ultimo = ''; caja.replaceChildren(h('p', { class: 'mut' }, e.message)); }
    };
    carga();
    timer = setInterval(() => { if (!S.pausa && !document.hidden && S.tok) carga(); }, 6000);
    const pausa = boton(S.pausa ? 'Reanudar' : 'Pausar', () => { S.pausa = !S.pausa; pausa.textContent = S.pausa ? 'Reanudar' : 'Pausar'; if (!S.pausa) carga(); }, { class: 'btn borde p' });
    return h('div', null, h('div', { class: 'reg-c' }, h('h2', null, 'Registro'), h('span', { class: 'mut' }, 'Se actualiza cada 6 segundos'), pausa), caja);
  }

  const PESTANAS = [['general', 'General', vGeneral], ['canales', 'Canales', vCanales], ['sitios', 'Sitios', vSitios], ['palabras', 'Palabras', vPalabras], ['usuarios', 'Usuarios', vUsuarios], ['registro', 'Registro', vRegistro]];

  /* Pestaña, servidor y nivel activos se deslizan de un sitio a otro */
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pintar(entra) {
    if (quieto || !document.startViewTransition || document.hidden) return dibuja(entra === true);
    document.startViewTransition(() => dibuja(entra === true));
  }
  function dibuja(entra) {
    const g = S.guilds.find(x => x.id === S.gid), admin = g.nivel >= 2;
    const tabs = PESTANAS.filter(t => admin || t[0] === 'usuarios' || t[0] === 'registro');
    if (!tabs.some(t => t[0] === S.tab)) S.tab = tabs[0][0];
    clearInterval(timer);
    /* al volver a pintar, el foco del teclado se queda donde estaba */
    const foco = document.activeElement && document.activeElement.getAttribute('data-k');
    $('#cabeza').replaceChildren(h('h1', null, S.st.nombre), h('span', { class: 'etq' + (premium() ? ' pro' : '') }, { premium: 'Premium', prueba: 'Prueba de Premium', gratis: 'Plan gratis' }[S.st.plan] || S.st.plan));
    if (!admin) $('#cabeza').append(h('p', { class: 'mut' }, 'Entraste como staff: puedes perdonar usuarios y ver el registro.'));
    $('#pestanas').replaceChildren(...tabs.map(t => h('button', { type: 'button', 'data-k': 't-' + t[0], 'aria-current': t[0] === S.tab ? 'page' : null, onclick: () => { S.tab = t[0]; pintar(true); } }, t[1])));
    $('#vista').classList.toggle('entra', entra && !quieto);
    $('#vista').replaceChildren(tabs.find(t => t[0] === S.tab)[2]());
    pintaServidores();
    const e = foco && document.querySelector('[data-k="' + foco + '"]');
    if (e) e.focus({ preventScroll: true });
  }

  function pintaServidores() {
    $('#servidores').replaceChildren(...S.guilds.map(g => h('button', { type: 'button', class: 'sv', 'data-k': 'g-' + g.id, title: g.nombre, 'aria-current': g.id === S.gid ? 'true' : null, onclick: () => elegir(g.id) },
      g.icono ? h('img', { src: g.icono.replace(/\?.*$/, '') + '?size=64', alt: '', referrerpolicy: 'no-referrer' }) : h('span', { class: 'ini', 'aria-hidden': 'true' }, g.nombre.slice(0, 1).toUpperCase()),
      h('span', null, g.nombre))));
    if (!S.guilds.length) $('#vista').replaceChildren(tarjeta('Todavía no hay servidores', 'Aquí aparecen los servidores donde está el bot y tienes permiso para gestionarlos.',
      h('div', { class: 'linea' }, h('a', { class: 'btn', href: 'index.html#empezar' }, 'Cómo añadir el bot'))));
  }
  async function elegir(id) {
    const turno = ++S.turno;
    try {
      const st = await api('/api/guild/' + encodeURIComponent(id));
      if (turno !== S.turno) return;
      S.st = st; S.gid = id; guarda('xs_gid', id); pintar(true);
    } catch (e) { aviso(e.message, true); }
  }

  /* Entrada y salida */
  function salir() {
    S.tok = S.st = S.gid = null; S.guilds = []; S.turno++;
    guarda('xs_tok', null); guarda('xs_gid', null); clearInterval(timer);
    $('#app').hidden = $('#quien').hidden = true;
    verEntrada();
  }
  function verEntrada(texto) {
    $('#entrada').hidden = false;
    if (texto) $('#mensaje').textContent = texto;
    comprobar();
  }
  /* Antes de mandar a nadie a Discord, comprueba que el bot está encendido */
  async function comprobar() {
    const e = $('#estado'), b = $('#entrar');
    const pon = (clase, ...cont) => { e.className = clase; e.replaceChildren(h('i'), ...cont); };
    b.setAttribute('aria-disabled', 'true'); pon('', h('span', null, 'Comprobando el bot…'));
    try {
      const r = await fetch(API + '/api/health', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
      if (!r.ok || !(await r.json()).ok) throw new Error();
      b.removeAttribute('aria-disabled'); pon('bien', h('span', null, 'El bot está en línea'));
    } catch (x) {
      pon('mal', h('span', null, 'El bot está apagado o reiniciándose'), h('button', { type: 'button', class: 'btn borde p', onclick: comprobar }, 'Reintentar'));
    }
  }

  async function iniciar() {
    try { localStorage.removeItem('xs_api'); } catch (e) { /* ajuste de una versión antigua */ }
    const datos = new URLSearchParams(location.hash.slice(1)), nuevo = datos.get('token');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    /* Solo se acepta una sesión si se pidió desde esta misma pestaña: un enlace ajeno no puede colar otra cuenta */
    const pedida = lee('xs_ida');
    guarda('xs_ida', null);
    if (nuevo && pedida !== null) { S.tok = nuevo; guarda('xs_tok', nuevo); } else S.tok = lee('xs_tok') || null;

    $('#entrar').href = API + '/api/login';
    $('#entrar').addEventListener('click', e => {
      if (e.currentTarget.getAttribute('aria-disabled') === 'true') return e.preventDefault();
      guarda('xs_ida', '1');
    });
    $('#salir').addEventListener('click', salir);
    if (!quieto) addEventListener('pointermove', e => {
      if ($('#entrada').hidden) return;
      const i = $('#entrada img').style;
      i.setProperty('--px', (e.clientX / innerWidth * 2 - 1).toFixed(3)); i.setProperty('--py', (e.clientY / innerHeight * 2 - 1).toFixed(3));
    }, { passive: true });

    if (datos.get('error')) aviso('No se pudo entrar con Discord. Inténtalo otra vez.', true);
    if (!S.tok) return verEntrada(nuevo ? 'Por seguridad, pulsa «Entrar con Discord» desde esta página.' : '');
    try {
      const d = await api('/api/me');
      S.guilds = d.servidores;
      $('#nombre').textContent = d.usuario.nombre;
      if (d.usuario.avatar) $('#avatar').src = d.usuario.avatar; else $('#avatar').hidden = true;
      $('#quien').hidden = $('#app').hidden = false;
      pintaServidores();
      const previo = S.guilds.find(g => g.id === lee('xs_gid')) || S.guilds[0];
      if (previo) await elegir(previo.id);
    } catch (e) {
      aviso(e.message, true);
      if (S.tok) verEntrada();
    }
  }
  iniciar();
})();
