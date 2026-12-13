(async function () {
  await PC.start({ roles: ['provider'], active: 'reportes.html' });
  const v = PC.view(); let days = 30;
  v.innerHTML = `<h1>Reportes</h1><div class="segmento" style="grid-template-columns:repeat(3,1fr);margin:12px 0" role="radiogroup" aria-label="Periodo" id="per">${[7, 30, 90].map((d) => `<button type="button" role="radio" data-d="${d}" class="${d === days ? 'activo' : ''}" aria-checked="${d === days}">${d} días</button>`).join('')}</div><div id="rep" aria-live="polite"></div>`;
  async function load() {
    PC.$('#rep').innerHTML = '<div class="cargando"><span class="spinner"></span>Cargando…</div>';
    try {
      const r = await PC.api('/provider/report?days=' + days), max = Math.max(1, ...r.weekly.map((w) => w.count));
      const s = r.by_status, tot = Math.max(1, s.aceptada + s.rechazada + s.pendiente + s.cancelada);
      const a = (s.aceptada / tot) * 100, rj = (s.rechazada / tot) * 100, p = (s.pendiente / tot) * 100;
      PC.$('#rep').innerHTML = r.total === 0 ? `<div class="vacio tarjeta-plana" style="text-align:center;padding:28px 16px">${PC.ic('chart')}<h3>Sin solicitudes en este periodo</h3><p>Prueba con un periodo más largo.</p></div>` : `
      <div class="kpis" style="margin-top:16px"><div class="kpi"><div class="rotulo">Solicitudes recibidas</div><div class="valor">${r.total}</div></div><div class="kpi"><div class="rotulo">Tasa de aceptación</div><div class="valor">${r.acceptance_rate}%</div><div class="var">${s.aceptada} aceptadas</div></div><div class="kpi"><div class="rotulo">Respuesta promedio</div><div class="valor">${String(r.avg_response_hours).replace('.', ',')} h</div></div><div class="kpi"><div class="rotulo">Calificación</div><div class="valor">${String(r.rating).replace('.', ',')}</div><div class="var">${r.review_count} opiniones</div></div></div>
      <h2 class="seccion-titulo">Solicitudes por semana</h2><div class="tarjeta"><div class="barras" role="img" aria-label="Solicitudes por semana: ${r.weekly.map((w) => w.label + ' ' + w.count).join(', ')}">${r.weekly.map((w, i) => `<div><span class="n">${w.count}</span><span class="b${i === r.weekly.length - 1 ? ' act' : ''}" style="height:${Math.max(6, Math.round((w.count / max) * 110))}px"></span></div>`).join('')}</div><div class="ejes" aria-hidden="true">${r.weekly.map((w) => `<span>${PC.esc(w.label)}</span>`).join('')}</div></div>
      <h2 class="seccion-titulo">Estado de las solicitudes</h2><div class="tarjeta fila" style="gap:22px"><div class="dona" role="img" aria-label="Aceptadas ${s.aceptada}, rechazadas ${s.rechazada}, pendientes ${s.pendiente}, canceladas ${s.cancelada}" style="background:conic-gradient(var(--verde-500) 0 ${a}%,var(--err) ${a}% ${a + rj}%,var(--ambar-500) ${a + rj}% ${a + rj + p}%,var(--gris-200) ${a + rj + p}% 100%)"></div>
        <div class="leyenda"><span><i style="background:var(--verde-500)"></i>Aceptadas · ${s.aceptada}</span><span><i style="background:var(--err)"></i>Rechazadas · ${s.rechazada}</span><span><i style="background:var(--ambar-500)"></i>Pendientes · ${s.pendiente}</span><span><i style="background:var(--gris-200)"></i>Canceladas · ${s.cancelada}</span></div></div>
      <h2 class="seccion-titulo">Servicios más solicitados</h2><div class="tarjeta stack">${r.top_services.map((t, i) => `<div class="fila entre"><span>${i + 1}. ${PC.esc(t.name)}</span><b>${t.count}</b></div>`).join('')}</div>
      ${r.insight ? `<div class="aviso ambar" style="margin-top:12px">${PC.ic('info')}<span>${PC.esc(r.insight)}</span></div>` : ''}`;
    } catch (e) { PC.$('#rep').innerHTML = PC.errorBox(e.message, true); const b = PC.$('[data-retry]'); if (b) b.addEventListener('click', load); }
  }
  PC.$$('#per button').forEach((b) => b.addEventListener('click', () => { days = +b.dataset.d; PC.$$('#per button').forEach((x) => { x.classList.toggle('activo', x === b); x.setAttribute('aria-checked', x === b); }); load(); }));
  load();
})();
