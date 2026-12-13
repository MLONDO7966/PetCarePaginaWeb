(async function () {
  const me = await PC.start({ roles: ['owner'], active: 'resultados.html' });
  const pid = parseInt(PC.qs('provider'), 10), v = PC.view();
  let p, pets, days;
  try { [p, pets, days] = await Promise.all([PC.api('/providers/' + pid), PC.api('/pets'), PC.api(`/providers/${pid}/days`)]); }
  catch (e) { v.innerHTML = PC.back('resultados.html', 'Solicitar') + PC.errorBox(e.status === 404 ? 'Este servicio ya no está disponible.' : e.message); return; }
  const services = p.services.filter((s) => s.visible !== false);
  const sel = { service: services.length === 1 ? services[0].id : null, pet: pets.pets.length === 1 ? pets.pets[0].id : null, date: null, time: null };
  const sum = () => { const s = services.find((x) => x.id === sel.service); return s ? `${PC.esc(s.name)} · ${PC.money(s.price)}` : 'Elige un servicio'; };
  v.innerHTML = `${PC.back('detalle.html?id=' + pid, 'Solicitar servicio')}<p class="small">${PC.esc(p.name)}</p>
  <form id="f" class="stack" novalidate><div id="top"></div>
    <section data-field="service"><h2 class="seccion-titulo">1. Servicio</h2><div class="stack" id="sv" role="radiogroup" aria-label="Servicio">${services.map((s) => `<button type="button" class="op" role="radio" data-id="${s.id}" aria-checked="false"><b>${PC.esc(s.name)}</b><span class="caption">${PC.money(s.price)} ${PC.esc(s.unit)}${s.duration ? ' · ' + PC.esc(s.duration) : ''}</span></button>`).join('')}</div><span class="msg-error" role="alert"></span></section>
    <section data-field="pet_id"><h2 class="seccion-titulo">2. Mascota</h2><div id="pt"></div><span class="msg-error" role="alert"></span></section>
    <section data-field="date"><h2 class="seccion-titulo">3. Día</h2><div class="dias" id="ds" role="radiogroup" aria-label="Día">${days.days.map((d) => `<button type="button" class="op${d.open && d.free ? '' : ' deshabilitado'}" role="radio" data-d="${d.date}" aria-checked="false" ${d.open && d.free ? '' : 'disabled'}><span class="caption">${PC.esc(d.weekday)}</span><b>${d.day}</b><span class="caption">${!d.open ? 'Cerrado' : d.free ? d.free + ' cupos' : 'Sin cupos'}</span></button>`).join('')}</div><span class="msg-error" role="alert"></span></section>
    <section data-field="time"><h2 class="seccion-titulo">4. Hora</h2><div class="horas" id="hs"><p class="small">Elige un día para ver los horarios.</p></div><span class="msg-error" role="alert"></span></section>
    ${PC.field('note', 'Nota para el proveedor', '<textarea class="control" id="note" name="note" rows="3" maxlength="300" placeholder="Ej.: es sensible al ruido"></textarea>', { optional: true })}
    <div class="aviso">${PC.ic('info')}<span>Cancelación gratuita hasta 4 horas antes. El proveedor confirmará tu solicitud.</span></div>
    <div class="barra-accion"><p class="small" id="resumen"></p><button class="btn btn-primario btn-bloque" type="submit">Enviar solicitud</button></div></form>`;
  const f = PC.$('#f'), setErr = (name, msg) => { const s = PC.$(`[data-field="${name}"]`, f); const m = PC.$('.msg-error', s); if (m) m.innerHTML = msg ? PC.ic('info') + '<span>' + PC.esc(msg) + '</span>' : ''; };
  function refresh() {
    PC.$$('#sv .op').forEach((b) => b.setAttribute('aria-checked', +b.dataset.id === sel.service)); PC.$$('#sv .op').forEach((b) => b.classList.toggle('activo', +b.dataset.id === sel.service));
    PC.$$('#ds .op').forEach((b) => { const on = b.dataset.d === sel.date; b.setAttribute('aria-checked', on); b.classList.toggle('activo', on); });
    PC.$('#resumen').innerHTML = sum() + (sel.date && sel.time ? ` · ${PC.esc(PC.fmtDate(sel.date))}, ${PC.fmtTime(sel.time)}` : '');
  }
  function drawPets() {
    PC.$('#pt').innerHTML = pets.pets.length ? `<div class="stack" role="radiogroup" aria-label="Mascota">${pets.pets.map((x) => `<button type="button" class="op${sel.pet === x.id ? ' activo' : ''}" role="radio" aria-checked="${sel.pet === x.id}" data-id="${x.id}"><b>${PC.esc(x.name)}</b><span class="caption">${PC.esc(x.species)}${x.breed ? ' · ' + PC.esc(x.breed) : ''}</span></button>`).join('')}</div>`
      : `<div class="aviso ambar">${PC.ic('info')}<span>Aún no tienes mascotas registradas. <a href="mascotas.html?nueva=1&volver=${encodeURIComponent('solicitud.html?provider=' + pid)}">Agrega una</a> para continuar.</span></div>`;
    PC.$$('#pt .op').forEach((b) => b.addEventListener('click', () => { sel.pet = +b.dataset.id; setErr('pet_id'); drawPets(); }));
  }
  async function loadSlots(date) {
    const box = PC.$('#hs'); box.innerHTML = '<div class="cargando"><span class="spinner"></span></div>';
    try {
      const d = await PC.api(`/providers/${pid}/availability?date=${date}`);
      box.innerHTML = d.slots.map((s) => `<button type="button" class="op${s.available ? '' : ' deshabilitado'}" role="radio" aria-checked="${sel.time === s.time}" data-t="${s.time}" ${s.available ? '' : 'disabled'}>${PC.fmtTime(s.time)}</button>`).join('') || '<p class="small">Sin horarios este día.</p>';
      PC.$$('#hs .op').forEach((b) => b.addEventListener('click', () => { sel.time = b.dataset.t; setErr('time'); PC.$$('#hs .op').forEach((x) => { const on = x === b; x.classList.toggle('activo', on); x.setAttribute('aria-checked', on); }); refresh(); }));
    } catch (e) { box.innerHTML = PC.errorBox(e.message); }
  }
  PC.$$('#sv .op').forEach((b) => b.addEventListener('click', () => { sel.service = +b.dataset.id; setErr('service'); refresh(); }));
  PC.$$('#ds .op').forEach((b) => b.addEventListener('click', () => { sel.date = b.dataset.d; sel.time = null; setErr('date'); refresh(); loadSlots(sel.date); }));
  drawPets(); refresh();
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); PC.$('#top').innerHTML = '';
    const miss = [['service', sel.service, 'Elige un servicio'], ['pet_id', sel.pet, 'Elige tu mascota'], ['date', sel.date, 'Elige un día'], ['time', sel.time, 'Elige una hora']].filter((x) => !x[1]);
    ['service', 'pet_id', 'date', 'time'].forEach((k) => setErr(k));
    if (miss.length) { miss.forEach((m) => setErr(m[0], m[2])); PC.$(`[data-field="${miss[0][0]}"]`, f).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const btn = PC.$('button[type=submit]', f); PC.busy(btn, true, 'Enviando…');
    try {
      const d = await PC.api('/requests', { method: 'POST', body: { provider_id: pid, service_id: sel.service, pet_id: sel.pet, date: sel.date, time: sel.time, note: f.note.value.trim() } });
      location.href = 'confirmacion.html?id=' + d.request.id;
    } catch (err) {
      PC.busy(btn, false);
      if (err.code === 'slot_taken') { sel.time = null; setErr('time', 'Ese horario acaba de ser ocupado. Elige otro.'); loadSlots(sel.date); refresh(); PC.toast('Ese horario ya no está disponible', 'error'); }
      else if (!PC.showFieldErrors(f, err.fields)) PC.$('#top').innerHTML = PC.errorBox(err.message);
    }
  });
})();
