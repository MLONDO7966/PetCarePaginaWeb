(async function () {
  await PC.start({ roles: ['provider'], active: 'proveedor.html' });
  const v = PC.view(); let reasons = [];
  v.innerHTML = '<div class="cargando"><span class="spinner"></span>Cargando…</div>';
  async function load() {
    try {
      const [d, rq, meta] = await Promise.all([PC.api('/provider/dashboard'), PC.api('/requests?status=pendiente'), PC.api('/meta')]);
      reasons = meta.reject_reasons;
      v.innerHTML = `<div class="saludo"><h1>${PC.esc(d.provider.name)}</h1><p>Resumen de hoy</p></div>
        <div class="kpis" style="margin-top:16px"><div class="kpi"><div class="rotulo">Pendientes</div><div class="valor">${d.pending}</div></div><div class="kpi"><div class="rotulo">Citas hoy</div><div class="valor">${d.today}</div></div><div class="kpi"><div class="rotulo">Calificación</div><div class="valor">${d.rating.toFixed(1).replace('.', ',')}</div></div><div class="kpi"><div class="rotulo">Tiempo de respuesta</div><div class="valor">${String(d.avg_response_hours).replace('.', ',')} h</div></div></div>
        <div class="seccion-titulo"><h2>Solicitudes por responder</h2><a href="reportes.html">Ver reporte</a></div>
        <div id="lista" aria-live="polite"></div>`;
      draw(rq.requests);
    } catch (e) { v.innerHTML = PC.errorBox(e.message, true); const b = PC.$('[data-retry]'); if (b) b.addEventListener('click', load); }
  }
  function draw(rows) {
    const box = PC.$('#lista');
    box.innerHTML = rows.length ? `<div class="stack">${rows.map((r) => PC.requestCard(r, 'provider', `<button class="btn btn-primario btn-sm" style="flex:1" data-ok="${r.id}">${PC.ic('check')}Aceptar</button><button class="btn btn-peligro btn-sm" style="flex:1" data-no="${r.id}">${PC.ic('x')}Rechazar</button>`)).join('')}</div>`
      : `<div class="vacio tarjeta-plana" style="text-align:center;padding:28px 16px">${PC.ic('check')}<h3>Todo al día</h3><p>No tienes solicitudes pendientes.</p></div>`;
    PC.$$('[data-ok]', box).forEach((b) => b.addEventListener('click', async () => {
      PC.busy(b, true, 'Aceptando…');
      try { await PC.api(`/requests/${b.dataset.ok}/respond`, { method: 'POST', body: { action: 'accept' } }); PC.toast('Solicitud aceptada'); load(); } catch (e) { PC.toast(e.message, 'error'); load(); }
    }));
    PC.$$('[data-no]', box).forEach((b) => b.addEventListener('click', () => {
      const pie = b.parentElement;
      pie.innerHTML = `<div class="confirmar"><div class="campo" style="flex:1 0 100%"><label for="m${b.dataset.no}">Motivo del rechazo</label><select class="control" id="m${b.dataset.no}">${reasons.map((x) => `<option>${PC.esc(x)}</option>`).join('')}</select></div><button class="btn btn-peligro btn-sm" data-yes>Rechazar solicitud</button><button class="btn btn-secundario btn-sm" data-back>Volver</button></div>`;
      PC.$('[data-back]', pie).addEventListener('click', load);
      PC.$('[data-yes]', pie).addEventListener('click', async (e) => {
        PC.busy(e.target, true, 'Rechazando…');
        try { await PC.api(`/requests/${b.dataset.no}/respond`, { method: 'POST', body: { action: 'reject', reason: PC.$('select', pie).value } }); PC.toast('Solicitud rechazada'); } catch (err) { PC.toast(err.message, 'error'); }
        load();
      });
    }));
  }
  load();
})();
