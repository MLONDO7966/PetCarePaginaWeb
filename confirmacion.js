(async function () {
  await PC.start({ roles: ['owner'], active: 'solicitudes.html' });
  const v = PC.view();
  try {
    const { request: r } = await PC.api('/requests/' + parseInt(PC.qs('id'), 10));
    v.innerHTML = `<div class="exito" style="text-align:center;padding:16px 0"><div class="circulo m-vet" style="margin:0 auto 12px;width:64px;height:64px">${PC.ic('check')}</div><h1>¡Solicitud enviada!</h1><p>${PC.esc(r.provider.name)} la revisará y te avisaremos su respuesta.</p></div>
      ${PC.requestCard(r, 'owner')}
      <div class="aviso">${PC.ic('info')}<span>Estado actual: <b>Pendiente</b>. Podrás cancelarla sin costo hasta 4 horas antes de la cita.</span></div>
      <div class="stack" style="margin-top:16px"><a class="btn btn-primario btn-bloque" href="solicitudes.html">Ver mis solicitudes</a><a class="btn btn-secundario btn-bloque" href="inicio.html">Volver al inicio</a></div>`;
  } catch (e) { v.innerHTML = PC.errorBox(e.status === 404 ? 'No encontramos esta solicitud.' : e.message) + '<a class="btn btn-secundario" href="solicitudes.html">Ver mis solicitudes</a>'; }
})();
