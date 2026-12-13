(async function () {
  await PC.start({ roles: ['owner'], active: 'solicitudes.html' });
  const v = PC.view(); let all = [], tab = '';
  const TABS = [['', 'Todas'], ['pendiente', 'Pendientes'], ['aceptada', 'Aceptadas'], ['rechazada', 'Rechazadas'], ['cancelada', 'Canceladas']];
  v.innerHTML = `<h1>Mis solicitudes</h1><div class="pestanas" role="tablist" id="tabs"></div><div id="lista" aria-live="polite"></div>`;
  function draw() {
    PC.$('#tabs').innerHTML = TABS.map(([k, l]) => { const n = k ? all.filter((r) => r.status === k).length : all.length; return `<button role="tab" type="button" class="${tab === k ? 'activo' : ''}" aria-selected="${tab === k}" data-t="${k}">${l} <span class="contador">${n}</span></button>`; }).join('');
    PC.$$('#tabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; draw(); }));
    const rows = all.filter((r) => !tab || r.status === tab);
    PC.$('#lista').innerHTML = rows.length ? `<div class="stack">${rows.map((r) => PC.requestCard(r, 'owner', r.can_cancel ? `<button class="btn btn-secundario btn-sm" data-cancel="${r.id}">Cancelar solicitud</button>` : (r.status === 'aceptada' ? `<span class="caption">Ya no se puede cancelar gratis (menos de 4 h).${r.provider.phone ? ' Contacta al proveedor: ' + PC.esc(r.provider.phone) : ''}</span>` : '')) + (r.status === 'aceptada' && r.provider.phone ? `<p class="small" style="margin:-4px 4px 0">${PC.ic('phone')} Contacto del proveedor: <b>${PC.esc(r.provider.phone)}</b></p>` : '')).join('')}</div>`
      : `<div class="vacio tarjeta-plana" style="text-align:center;padding:28px 16px">${PC.ic('clip')}<h3>${tab ? 'No hay solicitudes en este estado' : 'Aún no has enviado solicitudes'}</h3><p>Encuentra un servicio y solicítalo en pocos pasos.</p><a class="btn btn-primario btn-sm" href="resultados.html">Buscar servicios</a></div>`;
    PC.$$('[data-cancel]').forEach((b) => b.addEventListener('click', () => askCancel(b)));
  }
  function askCancel(btn) {
    const pie = btn.parentElement, id = btn.dataset.cancel;
    pie.innerHTML = `<div class="confirmar"><p>¿Seguro que quieres cancelar esta solicitud?</p><button class="btn btn-peligro btn-sm" data-yes>Sí, cancelar</button><button class="btn btn-secundario btn-sm" data-no>No, mantener</button></div>`;
    PC.$('[data-no]', pie).addEventListener('click', draw);
    PC.$('[data-yes]', pie).addEventListener('click', async (e) => {
      PC.busy(e.target, true, 'Cancelando…');
      try { const d = await PC.api(`/requests/${id}/cancel`, { method: 'POST', body: {} }); const i = all.findIndex((r) => r.id === +id); all[i] = d.request; PC.toast('Solicitud cancelada'); }
      catch (err) { PC.toast(err.message, 'error'); await load(true); return; }
      draw();
    });
  }
  async function load(quiet) {
    try { const d = await PC.api('/requests'); all = d.requests; draw(); if (!quiet) PC.api('/requests/seen', { method: 'POST', body: {} }).catch(() => {}); }
    catch (e) { PC.$('#lista').innerHTML = PC.errorBox(e.message, true); const b = PC.$('[data-retry]'); if (b) b.addEventListener('click', () => load()); }
  }
  load();
})();
