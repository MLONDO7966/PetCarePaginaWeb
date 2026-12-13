(async function () {
  await PC.start({ roles: ['owner'], active: 'mascotas.html' });
  const v = PC.view(); let pets = [], editing = null;
  const back = PC.qs('volver') && /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(PC.qs('volver')) ? PC.qs('volver') : null;
  v.innerHTML = `<div class="fila entre"><h1>Mis mascotas</h1><button class="btn btn-primario btn-sm" id="nueva">${PC.ic('plus')}Agregar</button></div><div id="form"></div><div id="lista"></div>`;
  function form(p) {
    editing = p || {};
    const sp = (x) => `<option${(editing.species || 'Perro') === x ? ' selected' : ''}>${x}</option>`;
    PC.$('#form').innerHTML = `<form class="tarjeta stack" id="f" novalidate><h2>${p && p.id ? 'Editar mascota' : 'Nueva mascota'}</h2><div id="top"></div>
      ${PC.field('name', 'Nombre', `<input class="control" id="name" name="name" value="${PC.esc(editing.name || '')}" maxlength="40">`)}
      ${PC.field('species', 'Especie', `<select class="control" id="species" name="species">${sp('Perro')}${sp('Gato')}${sp('Otra')}</select>`)}
      ${PC.field('breed', 'Raza', `<input class="control" id="breed" name="breed" value="${PC.esc(editing.breed || '')}" maxlength="40">`, { optional: true })}
      <div class="grid-2">${PC.field('age_years', 'Edad (años)', `<input class="control" id="age_years" name="age_years" type="number" min="0" max="40" inputmode="numeric" value="${editing.age_years ?? ''}">`)}
      ${PC.field('weight_kg', 'Peso (kg)', `<input class="control" id="weight_kg" name="weight_kg" type="number" min="0.1" max="120" step="0.1" inputmode="decimal" value="${editing.weight_kg ?? ''}">`)}</div>
      ${PC.field('care_notes', 'Cuidados especiales', `<textarea class="control" id="care_notes" name="care_notes" rows="3" maxlength="300">${PC.esc(editing.care_notes || '')}</textarea>`, { optional: true, help: 'Alergias, miedos, medicinas…' })}
      <div class="fila"><button class="btn btn-primario" type="submit">Guardar</button><button class="btn btn-secundario" type="button" id="cancel">Cancelar</button></div></form>`;
    const f = PC.$('#f'); PC.$('#name', f).focus();
    PC.$('#cancel').addEventListener('click', () => { PC.$('#form').innerHTML = ''; });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); PC.clearErrors(f); PC.$('#top').innerHTML = '';
      const body = { name: f.name.value.trim(), species: f.species.value, breed: f.breed.value.trim(), age_years: f.age_years.value === '' ? null : Number(f.age_years.value), weight_kg: f.weight_kg.value === '' ? null : Number(f.weight_kg.value), care_notes: f.care_notes.value.trim() };
      const btn = PC.$('button[type=submit]', f); PC.busy(btn, true, 'Guardando…');
      try {
        await PC.api(editing.id ? '/pets/' + editing.id : '/pets', { method: editing.id ? 'PUT' : 'POST', body });
        PC.toast(editing.id ? 'Mascota actualizada' : 'Mascota agregada');
        if (back && !editing.id) { setTimeout(() => (location.href = back), 600); return; }
        PC.$('#form').innerHTML = ''; load();
      } catch (err) { PC.busy(btn, false); if (!PC.showFieldErrors(f, err.fields)) PC.$('#top').innerHTML = PC.errorBox(err.message); }
    });
  }
  function draw() {
    PC.$('#lista').innerHTML = pets.length ? `<div class="stack">${pets.map((p) => `<article class="tarjeta" data-pet="${p.id}"><div class="fila entre"><div class="fila"><span class="avatar av-verde">${PC.esc(p.name[0].toUpperCase())}</span><div><h3>${PC.esc(p.name)}</h3><p class="small">${PC.esc(p.species)}${p.breed ? ' · ' + PC.esc(p.breed) : ''} · ${p.age_years} ${p.age_years === 1 ? 'año' : 'años'} · ${String(p.weight_kg).replace('.', ',')} kg</p></div></div></div>${p.care_notes ? `<p class="small" style="margin-top:8px">${PC.ic('info')} ${PC.esc(p.care_notes)}</p>` : ''}
      <div class="pie"><button class="btn btn-secundario btn-sm" data-edit="${p.id}">${PC.ic('edit')}Editar</button><button class="btn btn-secundario btn-sm" data-del="${p.id}">${PC.ic('trash')}Eliminar</button></div></article>`).join('')}</div>`
      : `<div class="vacio tarjeta-plana" style="text-align:center;padding:28px 16px">${PC.ic('paw')}<h3>Aún no tienes mascotas</h3><p>Agrega a tu mascota para poder solicitar servicios.</p></div>`;
    PC.$$('[data-edit]').forEach((b) => b.addEventListener('click', () => { form(pets.find((p) => p.id === +b.dataset.edit)); PC.$('#form').scrollIntoView({ behavior: 'smooth' }); }));
    PC.$$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const pie = b.parentElement; pie.innerHTML = `<div class="confirmar"><p>¿Eliminar esta mascota?</p><button class="btn btn-peligro btn-sm" data-yes>Sí, eliminar</button><button class="btn btn-secundario btn-sm" data-no>No</button></div>`;
      PC.$('[data-no]', pie).addEventListener('click', draw);
      PC.$('[data-yes]', pie).addEventListener('click', async () => { try { await PC.api('/pets/' + b.dataset.del, { method: 'DELETE' }); PC.toast('Mascota eliminada'); load(); } catch (err) { PC.toast(err.message, 'error'); draw(); } });
    }));
  }
  async function load() { try { pets = (await PC.api('/pets')).pets; draw(); } catch (e) { PC.$('#lista').innerHTML = PC.errorBox(e.message); } }
  PC.$('#nueva').addEventListener('click', () => form());
  await load();
  if (PC.qs('nueva')) form();
})();
