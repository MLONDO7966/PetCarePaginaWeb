(async function () {
  await PC.start({ active: 'resultados.html' });
  const id = parseInt(PC.qs('id'), 10), v = PC.view();
  if (!id) { v.innerHTML = PC.errorBox('No encontramos este servicio.') + '<a class="btn btn-secundario" href="resultados.html">Volver a buscar</a>'; return; }
  let p;
  try { p = await PC.api('/providers/' + id); } catch (e) { v.innerHTML = PC.back('resultados.html', 'Servicio') + PC.errorBox(e.status === 404 ? 'Este servicio ya no está disponible.' : e.message); return; }
  const isOwner = PC.me && PC.me.role === 'owner';
  const visible = p.services.filter((s) => s.visible !== false);
  const cta = !PC.me ? `<a class="btn btn-primario btn-bloque" href="${PC.loginUrl().replace(/next=.*/, 'next=' + encodeURIComponent('solicitud.html?provider=' + id))}">Inicia sesión para solicitar</a>`
    : isOwner ? `<a class="btn btn-primario btn-bloque" href="solicitud.html?provider=${id}">Solicitar servicio</a>` : '';
  v.innerHTML = `${PC.back('resultados.html', 'Detalle')}
  <section class="tarjeta"><div class="fila"><div class="miniatura ${PC.CAT_MINI[p.category]}">${PC.ic(PC.CAT_ICON[p.category])}</div><div><h2>${PC.esc(p.name)}</h2>
    <div class="meta"><span>${PC.ic('star', 'estrella')}<b class="calif">${p.rating.toFixed(1)}</b>&nbsp;(${p.review_count})</span><span>${PC.ic('pin')}${String(p.distance_km).replace('.', ',')} km · ${PC.esc(p.locality)}</span></div>
    ${p.verified ? `<span class="etiqueta">${PC.ic('shield')} Verificado</span>` : ''}</div></div>
    <p style="margin-top:12px">${PC.esc(p.description)}</p></section>
  <h2 class="seccion-titulo">Servicios y precios</h2>
  <div class="tabla-precios">${visible.map((s) => `<div class="fila entre"><div><b>${PC.esc(s.name)}</b><div class="caption">${PC.esc(s.duration || '')}${s.conditions ? ' · ' + PC.esc(s.conditions) : ''}</div></div><span class="precio">${PC.money(s.price)}<span class="caption"> ${PC.esc(s.unit)}</span></span></div>`).join('') || '<p>Sin servicios publicados.</p>'}</div>
  <h2 class="seccion-titulo">Información</h2>
  <div class="tarjeta stack"><div class="fila">${PC.ic('pin')}<span>${PC.esc(p.address)}</span></div><div class="fila" style="align-items:flex-start">${PC.ic('clock')}<span style="white-space:pre-line">${PC.esc(p.hours_text)}</span></div><div class="fila" style="align-items:flex-start">${PC.ic('info')}<span>${PC.esc(p.conditions)}</span></div></div>
  <h2 class="seccion-titulo">Reseñas</h2>
  <div class="stack">${p.reviews.map((r) => `<article class="resena"><div class="fila entre"><b>${PC.esc(r.author)}</b>${PC.stars(r.stars)}</div><p>${PC.esc(r.comment)}</p></article>`).join('')}</div>
  <div class="barra-accion">${cta}</div>`;
})();
