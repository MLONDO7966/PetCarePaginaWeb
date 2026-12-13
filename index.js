(async function () {
  await PC.loadMe();
  if (PC.me) { location.replace(PC.home()); return; }
  const app = PC.$('#app'); app.className = '';
  const paws = [[290,40,70,20],[320,150,50,35],[30,520,60,-15],[300,600,80,25],[60,300,40,10]].map(([x,y,s,r]) => `<use href="#paw" x="${x}" y="${y}" width="${s}" height="${s}" fill="#fff" transform="rotate(${r} ${x+s/2} ${y+s/2})"/>`).join('');
  app.innerHTML = `<main id="principal" class="bienvenida"><svg class="huellas" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><symbol id="paw" viewBox="0 0 24 24">${PC.pawPaths()}</symbol>${paws}</svg>
    <div class="cuerpo" style="max-width:560px"><div class="logo-grande">${PC.ic('paw')}</div><h1>PetCare</h1>
    <p class="lema">Tu mascota, en buenas manos. Encuentra y reserva servicios confiables en Bogotá.</p>
    <ul class="beneficios"><li>${PC.ic('search')}Veterinaria, peluquería, paseo y cuidado en un solo lugar</li><li>${PC.ic('star')}Precios, horarios y calificaciones visibles antes de solicitar</li><li>${PC.ic('clip')}Sigue el estado de tu solicitud sin escribir a nadie</li></ul></div>
    <div class="acciones" style="max-width:560px;width:100%;align-self:flex-end"><a class="btn btn-primario btn-bloque" href="registro.html">Crear cuenta gratis</a><a class="btn btn-secundario btn-bloque" href="login.html">Ya tengo cuenta</a><a class="btn btn-secundario btn-bloque" style="border-color:transparent" href="resultados.html">Explorar servicios sin cuenta</a></div></main>`;
})();
