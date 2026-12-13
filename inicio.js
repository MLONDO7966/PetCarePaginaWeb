(async function () {
  const me = await PC.start({ roles: ['owner'], active: 'inicio.html' });
  const v = PC.view();
  v.innerHTML = `<div class="saludo"><h1>¡Hola, ${PC.esc(me.name.split(' ')[0])}!</h1><p>¿Qué necesita tu mascota hoy?</p></div>
    <form class="buscador" id="bq" role="search">${PC.ic('search')}<input class="control" id="q" type="search" placeholder="Busca veterinaria, paseo…" aria-label="Buscar servicios"></form>
    <h2 class="seccion-titulo">Categorías</h2><div class="categorias" id="cats"></div>
    <h2 class="seccion-titulo">Próximas solicitudes</h2><div id="prox"><div class="cargando"><span class="spinner"></span>Cargando…</div></div>
    <h2 class="seccion-titulo">Cerca de ti</h2><div class="lista-resultados" id="cerca"><div class="cargando"><span class="spinner"></span>Cargando…</div></div>`;
  PC.$('#cats').innerHTML = Object.entries(PC.CAT_LABEL).map(([k, l]) => `<a class="cat" href="resultados.html?category=${k}"><span class="ic">${PC.ic(PC.CAT_ICON[k])}</span>${l}</a>`).join('');
  PC.$('#bq').addEventListener('submit', (e) => { e.preventDefault(); location.href = 'resultados.html?q=' + encodeURIComponent(PC.$('#q').value.trim()); });
  try {
    const [rq, pr] = await Promise.all([PC.api('/requests'), PC.api('/providers?sort=distance')]);
    const act = rq.requests.filter((r) => ['pendiente', 'aceptada'].includes(r.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 2);
    PC.$('#prox').innerHTML = act.length ? act.map((r) => PC.requestCard(r, 'owner')).join('') + '<a class="btn-texto" href="solicitudes.html">Ver todas mis solicitudes</a>'
      : `<div class="vacio tarjeta-plana"><p>Aún no tienes solicitudes activas.</p></div>`;
    PC.$('#cerca').innerHTML = pr.providers.slice(0, 3).map(PC.providerCard).join('');
  } catch (e) { PC.$('#prox').innerHTML = PC.errorBox(e.message); PC.$('#cerca').innerHTML = ''; }
})();
