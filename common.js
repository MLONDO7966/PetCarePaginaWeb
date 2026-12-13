/* PetCare — utilidades compartidas del frontend: íconos, cliente de la API, estructura de navegación. */
(function () {
  'use strict';

  const PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    steth: '<path d="M5 3v5a4 4 0 0 0 8 0V3"/><path d="M9 12v3a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="11" r="2"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>',
    casa: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M12 17.5s-3-1.8-3-3.6a1.5 1.5 0 0 1 3-.6 1.5 1.5 0 0 1 3 .6c0 1.8-3 3.6-3 3.6z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    filter: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-8"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    msg: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    heart: '<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8C20 15.4 12 20 12 20z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    paw: '<circle cx="5.5" cy="10" r="2.1"/><circle cx="9.3" cy="5.4" r="2.1"/><circle cx="14.7" cy="5.4" r="2.1"/><circle cx="18.5" cy="10" r="2.1"/><path d="M12 10.8c-3 0-6.2 4.6-6.2 7.2 0 1.7 1.3 2.6 3 2.6 1.3 0 2.1-.7 3.2-.7s1.9.7 3.2.7c1.7 0 3-.9 3-2.6 0-2.6-3.2-7.2-6.2-7.2z"/>',
    star: '<path d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z"/>',
  };
  const FILLED = ['paw', 'star'];
  const CAT_ICON = { vet: 'steth', pel: 'scissors', pas: 'route', cui: 'casa' };
  const CAT_MINI = { vet: 'm-vet', pel: 'm-pel', pas: 'm-pas', cui: 'm-cui' };
  const CAT_LABEL = { vet: 'Veterinaria', pel: 'Peluquería', pas: 'Paseo', cui: 'Cuidado temporal' };
  const STATUS_LABEL = { pendiente: 'Pendiente', aceptada: 'Aceptada', rechazada: 'Rechazada', cancelada: 'Cancelada' };
  const STATUS_CLASS = { pendiente: 'e-pendiente', aceptada: 'e-aceptada', rechazada: 'e-rechazada', cancelada: 'e-cancelada' };

  const PC = { CAT_ICON, CAT_MINI, CAT_LABEL, STATUS_LABEL, STATUS_CLASS, me: null, notifications: 0 };

  PC.pawPaths = () => PATHS.paw;
  PC.ic = (name, cls) => `<svg class="i${FILLED.includes(name) ? ' fill' : ''} ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || ''}</svg>`;
  PC.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PC.money = (n) => '$' + Number(n).toLocaleString('es-CO');
  PC.$ = (sel, root) => (root || document).querySelector(sel);
  PC.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  PC.qs = (k) => new URLSearchParams(location.search).get(k);
  PC.stars = (n) => `<span class="meta" aria-label="${n} de 5 estrellas">${Array.from({ length: n }, () => PC.ic('star', 'estrella')).join('')}</span>`;

  // ---------------------------------------------------------------- API
  PC.api = async function (path, opts) {
    opts = opts || {};
    let res;
    try {
      res = await fetch('/api' + path, {
        method: opts.method || 'GET', credentials: 'same-origin',
        headers: opts.body ? { 'Content-Type': 'application/json' } : {},
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
    } catch (e) {
      const err = new Error('No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
      err.network = true;
      throw err;
    }
    let data = {};
    try { data = await res.json(); } catch (e) { /* respuesta vacía */ }
    if (!res.ok) {
      const e = (data && data.error) || {};
      const err = new Error(e.message || 'Ocurrió un error inesperado.');
      err.status = res.status; err.code = e.code; err.fields = e.fields || {};
      throw err;
    }
    return data;
  };

  // ---------------------------------------------------------------- avisos
  PC.toast = function (msg, kind) {
    let box = PC.$('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || 'ok');
    t.innerHTML = PC.ic(kind === 'error' ? 'info' : 'check') + '<span>' + PC.esc(msg) + '</span>';
    box.appendChild(t);
    setTimeout(() => t.remove(), 4200);
  };

  PC.errorBox = (msg, retry) => `<div class="aviso ambar" role="alert">${PC.ic('info')}<span>${PC.esc(msg)}${retry ? ' <button class="btn-texto" style="min-height:auto;padding:0;border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;font:inherit" data-retry>Reintentar</button>' : ''}</span></div>`;

  // ---------------------------------------------------------------- formularios
  PC.clearErrors = (form) => PC.$$('.campo.error', form).forEach((c) => { c.classList.remove('error'); const m = PC.$('.msg-error', c); if (m) m.innerHTML = ''; PC.$$('[aria-invalid]', c).forEach((i) => i.removeAttribute('aria-invalid')); });
  PC.fieldError = (form, name, msg) => {
    const c = PC.$(`[data-field="${name}"]`, form);
    if (!c) return false;
    c.classList.add('error');
    const m = PC.$('.msg-error', c);
    if (m) m.innerHTML = PC.ic('info') + '<span>' + PC.esc(msg) + '</span>';
    const inp = PC.$('input,select,textarea', c); if (inp) inp.setAttribute('aria-invalid', 'true');
    return true;
  };
  PC.showFieldErrors = (form, fields) => {
    let first = null;
    Object.keys(fields || {}).forEach((k) => { if (PC.fieldError(form, k, fields[k]) && !first) first = k; });
    if (first) { const el = PC.$(`[data-field="${first}"]`, form); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = PC.$('input,select,textarea,button', el); if (i) i.focus({ preventScroll: true }); }
    return !!first;
  };
  PC.field = (name, label, control, opts) => {
    opts = opts || {};
    return `<div class="campo" data-field="${name}"><label for="${opts.id || name}">${label}${opts.optional ? ' <span class="caption">(opcional)</span>' : ''}</label>${control}${opts.help ? `<span class="ayuda">${opts.help}</span>` : ''}<span class="msg-error" role="alert"></span></div>`;
  };
  PC.busy = (btn, on, text) => {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + PC.esc(text || 'Procesando…'); }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  };

  // ---------------------------------------------------------------- sesión y estructura
  PC.loadMe = async function () {
    try { const d = await PC.api('/auth/me'); PC.me = d.user; PC.notifications = d.notifications || 0; } catch (e) { PC.me = null; }
    return PC.me;
  };
  PC.logout = async function () { try { await PC.api('/auth/logout', { method: 'POST' }); } catch (e) { /* ya cerrada */ } location.href = 'index.html'; };
  PC.home = () => (PC.me && PC.me.role === 'provider' ? 'proveedor.html' : 'inicio.html');
  PC.loginUrl = () => 'login.html?next=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.search);

  const NAV_OWNER = [['inicio.html', 'home', 'Inicio'], ['resultados.html', 'search', 'Buscar'], ['solicitudes.html', 'clip', 'Solicitudes'], ['mascotas.html', 'paw', 'Mascotas']];
  const NAV_PROV = [['proveedor.html', 'home', 'Panel'], ['servicios.html', 'brief', 'Servicios'], ['reportes.html', 'chart', 'Reportes']];

  function navLinks(items, active) {
    return items.map(([h, i, t]) => `<a href="${h}"${h === active ? ' aria-current="page"' : ''}>${PC.ic(i)}${t}</a>`).join('');
  }

  PC.shell = function (active) {
    const me = PC.me, app = PC.$('#app');
    let top, bottom;
    if (!me) {
      const guest = [['resultados.html', 'search', 'Buscar']];
      top = `<a class="marca" href="index.html">${PC.ic('paw')}PetCare</a><nav class="topnav" aria-label="Principal">${navLinks(guest, active)}</nav>
        <div class="fila solo-escritorio"><a class="btn btn-secundario btn-sm" href="${PC.loginUrl()}">Iniciar sesión</a><a class="btn btn-primario btn-sm" href="registro.html">Crear cuenta</a></div>`;
      bottom = `${navLinks(guest, active)}<a href="${PC.loginUrl()}">${PC.ic('user')}Ingresar</a><a href="registro.html">${PC.ic('plus')}Crear cuenta</a>`;
    } else {
      const items = me.role === 'provider' ? NAV_PROV : NAV_OWNER;
      const initials = me.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      const dot = PC.notifications > 0 ? `<span class="punto"></span>` : '';
      const bellTarget = me.role === 'provider' ? 'proveedor.html' : 'solicitudes.html';
      top = `<a class="marca" href="${PC.home()}">${PC.ic('paw')}PetCare${me.role === 'provider' ? ' <span class="etiqueta" style="font-family:Inter">Proveedor</span>' : ''}</a>
        <nav class="topnav" aria-label="Principal">${navLinks(items, active)}</nav>
        <div class="fila" style="position:relative"><a class="icon-btn" href="${bellTarget}" aria-label="Notificaciones${PC.notifications ? ', ' + PC.notifications + ' nueva' + (PC.notifications > 1 ? 's' : '') : ''}">${PC.ic('bell')}${dot}</a>
        <button class="avatar av-verde" id="btn-user" style="width:42px;height:42px;font-size:14px;border:0;cursor:pointer" aria-haspopup="true" aria-expanded="false" aria-label="Menú de cuenta">${PC.esc(initials)}</button>
        <div class="menu-usuario oculto" id="menu-user" role="menu"><b>${PC.esc(me.name)}</b><span class="caption">${PC.esc(me.email)}</span><button class="btn btn-secundario btn-sm btn-bloque" id="btn-logout" role="menuitem">${PC.ic('logout')}Cerrar sesión</button></div></div>`;
      bottom = navLinks(items, active) + (me.role === 'provider' ? `<a href="#" id="tab-logout">${PC.ic('logout')}Salir</a>` : '');
    }
    app.className = 'app';
    app.innerHTML = `<a class="skip" href="#principal">Saltar al contenido</a><header class="topbar">${top}</header><main id="principal" tabindex="-1"><div class="contenido" id="view"><div class="cargando" role="status"><span class="spinner"></span>Cargando…</div></div></main><nav class="tabbar" aria-label="Principal">${bottom}</nav>`;
    const bu = PC.$('#btn-user'), mu = PC.$('#menu-user');
    if (bu) {
      bu.addEventListener('click', () => { const open = mu.classList.toggle('oculto') === false; bu.setAttribute('aria-expanded', open); });
      document.addEventListener('click', (e) => { if (!mu.contains(e.target) && e.target !== bu) { mu.classList.add('oculto'); bu.setAttribute('aria-expanded', 'false'); } });
      PC.$('#btn-logout').addEventListener('click', PC.logout);
    }
    const tl = PC.$('#tab-logout'); if (tl) tl.addEventListener('click', (e) => { e.preventDefault(); PC.logout(); });
  };

  PC.view = () => PC.$('#view');

  /** Inicia una página: valida la sesión y el rol, y dibuja la estructura. Devuelve el usuario o null. */
  PC.start = async function (opts) {
    opts = opts || {};
    await PC.loadMe();
    if (opts.roles) {
      if (!PC.me) { location.replace(PC.loginUrl()); return new Promise(() => {}); }
      if (!opts.roles.includes(PC.me.role)) { location.replace(PC.home()); return new Promise(() => {}); }
    }
    if (opts.shell !== false) PC.shell(opts.active);
    return PC.me;
  };

  PC.back = (href, title, extra) => `<div class="volver"><a class="icon-btn" href="${href}" aria-label="Volver">${PC.ic('left')}</a><h1>${title}</h1><span style="margin-left:auto">${extra || ''}</span></div>`;

  /** Tarjeta de servicio de la lista de resultados. */
  PC.providerCard = (p) => {
    const next = p.next_available ? p.next_available.label : 'Sin cupos esta semana';
    return `<a class="servicio" href="detalle.html?id=${p.id}">
      <div class="miniatura ${CAT_MINI[p.category]}">${PC.ic(CAT_ICON[p.category])}</div>
      <div class="info"><h3>${PC.esc(p.name)}</h3>
        <div class="meta"><span>${PC.ic('star', 'estrella')}<b class="calif">${p.rating.toFixed(1)}</b>&nbsp;(${p.review_count})</span><span>${PC.ic('pin')}${String(p.distance_km).replace('.', ',')} km · ${PC.esc(p.locality)}</span></div>
        <div class="etiquetas">${p.service_names.map((n) => `<span class="etiqueta">${PC.esc(n)}</span>`).join('')}</div>
        <div class="fila entre"><span class="precio">${p.min_price ? 'Desde ' + PC.money(p.min_price) : ''}</span><span class="caption" style="white-space:nowrap;display:inline-flex;gap:4px;align-items:center">${PC.ic('clock')} ${PC.esc(next)}</span></div>
      </div></a>`;
  };

  PC.requestCard = (r, role, actions) => {
    const who = role === 'provider' ? r.owner.name : r.provider.name;
    return `<article class="sol" data-id="${r.id}" data-estado-item="${r.status}"><div class="cab"><div><span class="caption">${r.code}</span><h3>${PC.esc(r.service.name)}</h3><p class="small">${PC.esc(who)}</p></div><span class="estado ${STATUS_CLASS[r.status]}">${STATUS_LABEL[r.status]}</span></div>
      <div class="detalle"><span>${PC.ic('calendar')}${PC.esc(r.date_label)} · ${PC.fmtTime(r.time)}</span><span>${PC.ic('paw')}${PC.esc(r.pet.name)}${role === 'provider' ? ' · ' + PC.esc(r.pet.species) + (r.pet.breed ? ', ' + PC.esc(r.pet.breed) : '') : ''}</span>${r.note ? `<span>${PC.ic('msg')}${PC.esc(r.note)}</span>` : ''}</div>
      ${r.status === 'rechazada' && r.reject_reason ? `<p class="small" style="margin-top:8px">Motivo: ${PC.esc(r.reject_reason)}</p>` : ''}
      ${actions ? `<div class="pie">${actions}</div>` : ''}</article>`;
  };

  PC.fmtTime = (t) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
  PC.fmtDate = (ds) => { const d = new Date(ds + 'T12:00:00'); return d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }); };

  window.PC = PC;
})();
