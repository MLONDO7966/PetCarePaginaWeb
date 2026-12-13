(async function () {
  await PC.loadMe();
  if (PC.me) { location.replace(PC.home()); return; }
  const meta = await PC.api('/meta').catch(() => ({ categories: {}, localities: [] }));
  const next = PC.qs('next');
  const safe = next && /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : null;
  const app = PC.$('#app'); app.className = 'app';
  const cats = Object.entries(meta.categories).map(([k, v]) => `<option value="${k}">${PC.esc(v)}</option>`).join('');
  app.innerHTML = `<main class="form-pagina" id="principal"><a class="marca" href="index.html">${PC.ic('paw')}PetCare</a>
  <h1>Crea tu cuenta</h1>
  <form id="f" class="stack" novalidate><div id="top"></div>
    <div class="segmento" role="radiogroup" aria-label="Tipo de cuenta">
      <button type="button" class="activo" data-role="owner" role="radio" aria-checked="true">Tengo una mascota</button>
      <button type="button" data-role="provider" role="radio" aria-checked="false">Ofrezco servicios</button></div>
    ${PC.field('name', 'Nombre', '<input class="control" id="name" name="name" autocomplete="name">')}
    ${PC.field('email', 'Correo electrónico', '<input class="control" id="email" name="email" type="email" autocomplete="email" inputmode="email">')}
    ${PC.field('phone', 'Celular', '<input class="control" id="phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="10">', { help: '10 dígitos, empieza por 3' })}
    ${PC.field('password', 'Contraseña', '<input class="control" id="password" name="password" type="password" autocomplete="new-password">', { help: 'Mínimo 8 caracteres, con letras y números' })}
    <div id="biz" class="stack oculto">
      ${PC.field('business_name', 'Nombre del negocio', '<input class="control" id="business_name" name="business_name">')}
      ${PC.field('category', 'Categoría', `<select class="control" id="category" name="category"><option value="">Elige una</option>${cats}</select>`)}
      ${PC.field('locality', 'Localidad o barrio', '<input class="control" id="locality" name="locality" list="locs">')}<datalist id="locs">${meta.localities.map((l) => `<option value="${PC.esc(l)}">`).join('')}</datalist>
    </div>
    <button class="btn btn-primario btn-bloque" type="submit">Crear cuenta</button>
  </form>
  <p class="small" style="margin-top:16px">¿Ya tienes cuenta? <a href="login.html${safe ? '?next=' + encodeURIComponent(safe) : ''}">Iniciar sesión</a></p></main>`;
  const f = PC.$('#f'); let role = 'owner';
  PC.$$('.segmento button', f).forEach((b) => b.addEventListener('click', () => {
    role = b.dataset.role;
    PC.$$('.segmento button', f).forEach((x) => { const on = x === b; x.classList.toggle('activo', on); x.setAttribute('aria-checked', on); });
    PC.$('#biz').classList.toggle('oculto', role !== 'provider');
  }));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); PC.clearErrors(f); PC.$('#top').innerHTML = '';
    const body = { role, name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), password: f.password.value };
    if (role === 'provider') Object.assign(body, { business_name: f.business_name.value.trim(), category: f.category.value, locality: f.locality.value.trim() });
    const btn = PC.$('button[type=submit]', f); PC.busy(btn, true, 'Creando cuenta…');
    try {
      const d = await PC.api('/auth/register', { method: 'POST', body });
      location.href = safe || (d.user.role === 'provider' ? 'proveedor.html' : 'inicio.html');
    } catch (err) {
      PC.busy(btn, false);
      if (!PC.showFieldErrors(f, err.fields)) PC.$('#top').innerHTML = PC.errorBox(err.message);
    }
  });
})();
