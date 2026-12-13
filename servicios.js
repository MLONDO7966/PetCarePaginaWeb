(async function () {
  await PC.start({ roles: ['provider'], active: 'servicios.html' });
  const v = PC.view(); let data, units = [], editing = null;
  v.innerHTML = `<div class="fila entre"><h1>Mis servicios</h1><button class="btn btn-primario btn-sm" id="nuevo">${PC.ic('plus')}Agregar</button></div><div id="form"></div><div id="lista"></div><div id="info"></div>`;
  function form(s) {
    editing = s || {};
    PC.$('#form').innerHTML = `<form class="tarjeta stack" id="f" novalidate><h2>${editing.id ? 'Editar servicio' : 'Nuevo servicio'}</h2><div id="top"></div>
      ${PC.field('name', 'Nombre', `<input class="control" id="name" name="name" maxlength="60" value="${PC.esc(editing.name || '')}">`)}
      <div class="grid-2">${PC.field('price', 'Precio (COP)', `<input class="control" id="price" name="price" type="number" inputmode="numeric" min="1000" step="500" value="${editing.price ?? ''}">`)}
      ${PC.field('unit', 'Unidad', `<select class="control" id="unit" name="unit">${units.map((u) => `<option${(editing.unit || 'por servicio') === u ? ' selected' : ''}>${PC.esc(u)}</option>`).join('')}</select>`)}</div>
      ${PC.field('duration', 'Duración', `<input class="control" id="duration" name="duration" maxlength="20" placeholder="30 min" value="${PC.esc(editing.duration || '')}">`, { optional: true })}
      ${PC.field('conditions', 'Condiciones', `<textarea class="control" id="conditions" name="conditions" rows="2" maxlength="300">${PC.esc(editing.conditions || '')}</textarea>`, { optional: true })}
      <div class="fila"><button class="btn btn-primario" type="submit">Guardar</button><button class="btn btn-secundario" type="button" id="cancel">Cancelar</button></div></form>`;
    const f = PC.$('#f'); PC.$('#name', f).focus();
    PC.$('#cancel').addEventListener('click', () => { PC.$('#form').innerHTML = ''; });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); PC.clearErrors(f); PC.$('#top').innerHTML = '';
      const body = { name: f.name.value.trim(), price: f.price.value === '' ? null : Number(f.price.value), unit: f.unit.value, duration: f.duration.value.trim(), conditions: f.conditions.value.trim() };
      const btn = PC.$('button[type=submit]', f); PC.busy(btn, true, 'Guardando…');
      try { await PC.api(editing.id ? '/provider/services/' + editing.id : '/provider/services', { method: editing.id ? 'PUT' : 'POST', body }); PC.toast('Servicio guardado'); PC.$('#form').innerHTML = ''; load(); }
      catch (err) { PC.busy(btn, false); if (!PC.showFieldErrors(f, err.fields)) PC.$('#top').innerHTML = PC.errorBox(err.message); }
    });
  }
  function draw() {
    PC.$('#lista').innerHTML = data.services.length ? `<div class="stack">${data.services.map((s) => `<article class="tarjeta fila"><div class="miniatura ${PC.CAT_MINI[data.provider.category]}" style="width:50px;height:50px">${PC.ic(PC.CAT_ICON[data.provider.category])}</div><div style="flex:1"><h3>${PC.esc(s.name)}</h3><span class="caption">${PC.esc(s.duration || '—')} · <b style="color:var(--tinta)">${PC.money(s.price)}</b> ${PC.esc(s.unit)} · ${s.visible ? 'Visible' : 'Oculto'}</span>${s.conditions ? `<div class="caption">${PC.esc(s.conditions)}</div>` : ''}</div><button class="icon-btn" data-edit="${s.id}" aria-label="Editar ${PC.esc(s.name)}">${PC.ic('edit')}</button><label class="toggle"><input type="checkbox" data-vis="${s.id}" ${s.visible ? 'checked' : ''} aria-label="Visible: ${PC.esc(s.name)}"><span></span></label></article>`).join('')}</div>`
      : `<div class="vacio tarjeta-plana" style="text-align:center;padding:28px 16px"><h3>Aún no tienes servicios</h3><p>Agrega el primero para aparecer en las búsquedas.</p></div>`;
    PC.$$('[data-edit]').forEach((b) => b.addEventListener('click', () => { form(data.services.find((s) => s.id === +b.dataset.edit)); PC.$('#form').scrollIntoView({ behavior: 'smooth' }); }));
    PC.$$('[data-vis]').forEach((c) => c.addEventListener('change', async () => {
      const s = data.services.find((x) => x.id === +c.dataset.vis);
      try { await PC.api('/provider/services/' + s.id, { method: 'PUT', body: { name: s.name, price: s.price, unit: s.unit, duration: s.duration, conditions: s.conditions, visible: c.checked } }); PC.toast(c.checked ? 'Servicio visible' : 'Servicio oculto'); load(); }
      catch (err) { c.checked = !c.checked; PC.toast(err.message, 'error'); }
    }));
    PC.$('#info').innerHTML = `<h2 class="seccion-titulo">Horario y dirección</h2><div class="tarjeta stack"><div class="fila" style="align-items:flex-start">${PC.ic('clock')}<span style="white-space:pre-line">${PC.esc(data.provider.hours_text)}</span></div><div class="fila">${PC.ic('pin')}<span>${PC.esc(data.provider.address)}</span></div><p class="caption">En esta versión el horario es de solo lectura.</p></div>`;
  }
  async function load() { try { const [d, m] = await Promise.all([PC.api('/provider/services'), PC.api('/meta')]); data = d; units = m.units; draw(); } catch (e) { PC.$('#lista').innerHTML = PC.errorBox(e.message); } }
  PC.$('#nuevo').addEventListener('click', () => form());
  load();
})();
