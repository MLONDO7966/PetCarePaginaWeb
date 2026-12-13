(async function () {
  await PC.loadMe();
  const next = PC.qs('next');
  const safe = next && /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : null;
  if (PC.me) { location.replace(safe || PC.home()); return; }
  const app = PC.$('#app'); app.className = 'app';
  app.innerHTML = `<main class="form-pagina" id="principal"><a class="marca" href="index.html">${PC.ic('paw')}PetCare</a>
  <h1>Inicia sesión</h1><p>${safe ? 'Para continuar con tu solicitud, ingresa a tu cuenta.' : 'Bienvenido de nuevo.'}</p>
  <form id="f" class="stack" novalidate>
    <div id="top"></div>
    ${PC.field('email', 'Correo electrónico', '<input class="control" id="email" name="email" type="email" autocomplete="email" inputmode="email">')}
    ${PC.field('password', 'Contraseña', '<input class="control" id="password" name="password" type="password" autocomplete="current-password">')}
    <button class="btn btn-primario btn-bloque" type="submit">Iniciar sesión</button>
  </form>
  <p class="small" style="margin-top:16px">¿No tienes cuenta? <a href="registro.html${safe ? '?next=' + encodeURIComponent(safe) : ''}">Crear cuenta</a></p>
  <details class="aviso" style="margin-top:20px"><summary>Cuentas de demostración</summary><p class="small">Dueña: laura@petcare.test · Proveedor: happy@petcare.test<br>Contraseña: Petcare2026</p></details></main>`;
  const f = PC.$('#f');
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); PC.clearErrors(f); PC.$('#top').innerHTML = '';
    const email = f.email.value.trim(), password = f.password.value;
    let bad = false;
    if (!email) { PC.fieldError(f, 'email', 'Escribe tu correo'); bad = true; }
    if (!password) { PC.fieldError(f, 'password', 'Escribe tu contraseña'); bad = true; }
    if (bad) return;
    const btn = PC.$('button[type=submit]', f); PC.busy(btn, true, 'Ingresando…');
    try {
      const d = await PC.api('/auth/login', { method: 'POST', body: { email, password } });
      location.href = safe || (d.user.role === 'provider' ? 'proveedor.html' : 'inicio.html');
    } catch (err) {
      PC.busy(btn, false);
      if (!PC.showFieldErrors(f, err.fields)) PC.$('#top').innerHTML = PC.errorBox(err.message);
    }
  });
})();
