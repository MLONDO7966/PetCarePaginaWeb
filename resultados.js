(async function () {
  await PC.start({ active: 'resultados.html' });
  const meta = await PC.api('/meta').catch(() => ({ categories: PC.CAT_LABEL, localities: [] }));
  const st = { q: PC.qs('q') || '', category: PC.qs('category') || '', locality: '', available: '', min_rating: '', sort: 'distance' };
  const v = PC.view();
  v.innerHTML = `${PC.back(PC.me ? PC.home() : 'index.html', 'Servicios')}
  <form class="buscador" id="bq" role="search">${PC.ic('search')}<input class="control" id="q" type="search" value="${PC.esc(st.q)}" placeholder="Busca veterinaria, paseo…" aria-label="Buscar servicios"><button type="button" class="icon-btn" id="bf" aria-label="Filtros" aria-expanded="false">${PC.ic('filter')}</button></form>
  <div class="chips" id="chips" role="group" aria-label="Categorías"></div>
  <div class="tarjeta oculto" id="filtros"><div class="stack">
    <div class="campo"><label for="f-loc">Localidad</label><select class="control" id="f-loc"><option value="">Todas</option>${meta.localities.map((l) => `<option>${PC.esc(l)}</option>`).join('')}</select></div>
    <div class="campo"><label for="f-av">Disponibilidad</label><select class="control" id="f-av"><option value="">Cualquiera</option><option value="today">Hoy</option><option value="tomorrow">Mañana</option></select></div>
    <div class="campo"><label for="f-r">Calificación mínima</label><select class="control" id="f-r"><option value="">Todas</option><option value="4">4 o más</option><option value="4.5">4,5 o más</option></select></div>
    <div class="campo"><label for="f-s">Ordenar por</label><select class="control" id="f-s"><option value="distance">Más cerca</option><option value="rating">Mejor calificados</option><option value="price">Menor precio</option></select></div>
    <button class="btn btn-secundario btn-sm" type="button" id="limpiar">Limpiar filtros</button></div></div>
  <p class="small" id="cuenta" aria-live="polite"></p><div class="lista-resultados" id="lista"></div>`;
  const drawChips = () => {
    PC.$('#chips').innerHTML = [['', 'Todos'], ...Object.entries(meta.categories)].map(([k, l]) => `<button type="button" class="chip${st.category === k ? ' activo' : ''}" data-c="${k}" aria-pressed="${st.category === k}">${PC.esc(l)}</button>`).join('');
    PC.$$('#chips .chip').forEach((b) => b.addEventListener('click', () => { st.category = b.dataset.c; drawChips(); load(); }));
  };
  async function load() {
    const list = PC.$('#lista'); list.innerHTML = '<div class="cargando"><span class="spinner"></span>Buscando…</div>';
    const p = new URLSearchParams(); Object.entries(st).forEach(([k, val]) => { if (val) p.set(k, val); });
    try {
      const d = await PC.api('/providers?' + p);
      PC.$('#cuenta').textContent = d.providers.length ? `${d.providers.length} resultado${d.providers.length > 1 ? 's' : ''}` : '';
      list.innerHTML = d.providers.length ? d.providers.map(PC.providerCard).join('')
        : `<div class="vacio tarjeta-plana" style="text-align:center;padding:28px 16px">${PC.ic('search')}<h3>No encontramos resultados</h3><p>Prueba con otra palabra o quita algunos filtros.</p><button class="btn btn-secundario btn-sm" id="reset" type="button">Quitar filtros</button></div>`;
      const r = PC.$('#reset'); if (r) r.addEventListener('click', clear);
    } catch (e) { list.innerHTML = PC.errorBox(e.message, true); const b = PC.$('[data-retry]'); if (b) b.addEventListener('click', load); }
  }
  function clear() { Object.assign(st, { q: '', category: '', locality: '', available: '', min_rating: '', sort: 'distance' }); PC.$('#q').value = ''; ['f-loc', 'f-av', 'f-r'].forEach((i) => (PC.$('#' + i).value = '')); PC.$('#f-s').value = 'distance'; drawChips(); load(); }
  PC.$('#bq').addEventListener('submit', (e) => { e.preventDefault(); st.q = PC.$('#q').value.trim(); load(); });
  PC.$('#bf').addEventListener('click', () => { const h = PC.$('#filtros').classList.toggle('oculto'); PC.$('#bf').setAttribute('aria-expanded', !h); });
  [['f-loc', 'locality'], ['f-av', 'available'], ['f-r', 'min_rating'], ['f-s', 'sort']].forEach(([id, k]) => PC.$('#' + id).addEventListener('change', (e) => { st[k] = e.target.value; load(); }));
  PC.$('#limpiar').addEventListener('click', clear);
  drawChips(); load();
})();
