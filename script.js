// Abre la lectura enlazada, también si se entra directamente con su dirección.
function openLinkedReading() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
window.addEventListener('hashchange', openLinkedReading);
openLinkedReading();

// Esperamos la foto para que el movimiento inicial también se vea sin caché.
const galaxyImage = document.querySelector('#galaxy-image');
function revealGalaxy() {
  if (galaxyImage.naturalWidth > 0) {
    galaxyImage.parentElement.classList.add('is-ready');
  }
}
if (galaxyImage.complete) revealGalaxy();
else galaxyImage.addEventListener('load', revealGalaxy, {once: true});


if (document.querySelector("#scale")) {
// El laboratorio aplica una relación cosmológica sencilla, sin dependencias.
const scaleInput = document.querySelector('#scale');
const emittedWavelength = 450; // nanómetros; valor elegido para la demostración.
const format = value => value.toLocaleString('es', {minimumFractionDigits: 2, maximumFractionDigits: 2});

function wavePath(period, baseline) {
  const points = [];
  for (let x = 0; x <= 600; x += 2) {
    const y = baseline - 28 * Math.sin(2 * Math.PI * x / period);
    points.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(2)}`);
  }
  return points.join(' ');
}

function updateLab() {
  const ratio = Number(scaleInput.value);
  const wavelength = emittedWavelength * ratio;
  document.querySelector('#scale-value').textContent = `${format(ratio)}×`;
  document.querySelector('#wavelength').textContent = `${Math.round(wavelength)} nm`;
  document.querySelector('#redshift').textContent = `z = ${format(ratio - 1)}`;
  document.querySelector('#observed-wave').setAttribute('d', wavePath(90 * ratio, 158));
  document.querySelector('#spectrum-note').textContent = wavelength > 750
    ? 'La longitud observada está en el infrarrojo (límite aproximado: 750 nm).'
    : 'La longitud observada está en el visible (aproximadamente).';
  document.querySelector('#wave-desc').textContent = `Onda emitida: 450 nanómetros. Onda observada: ${Math.round(wavelength)} nanómetros. Factor: ${format(ratio)}. Los colores solo distinguen las curvas.`;
}

document.querySelector('#emitted-wave').setAttribute('d', wavePath(90, 62));
scaleInput.addEventListener('input', updateLab);
document.querySelector('#reset').addEventListener('click', () => {
  scaleInput.value = '1';
  updateLab();
});


updateLab();
}
if(document.querySelector("#bh-mass")) {
// Radio areal de Schwarzschild; escala fija del SVG: 1 unidad = 1 km.
const gravitationalConstant = 6.67430e-11;
const speedOfLight = 299792458;
const solarMassKg = 1.98847e30;
function schwarzschildRadiusKm(solarMasses) {
  return 2 * gravitationalConstant * solarMassKg * solarMasses / speedOfLight ** 2 / 1000;
}
const blackHoleMass = document.querySelector('#bh-mass');
function updateBlackHole() {
  const mass = Number(blackHoleMass.value);
  const radius = schwarzschildRadiusKm(mass);
  const number = value => value.toLocaleString('es', {minimumFractionDigits:1,maximumFractionDigits:1});
  document.querySelector('#bh-mass-value').textContent = mass + ' M☉';
  document.querySelector('#bh-radius').textContent = number(radius) + ' km';
  document.querySelector('#bh-diameter').textContent = number(2 * radius) + ' km';
  document.querySelector('#bh-horizon').setAttribute('r', radius.toFixed(3));
  document.querySelector('#bh-radius-line').setAttribute('x2', (300 + radius).toFixed(3));
  document.querySelector('#bh-svg-desc').textContent = 'Para ' + mass + ' masas solares, el radio del horizonte es ' + number(radius) + ' kilómetros. La escala permanece fija.';
}
blackHoleMass.addEventListener('input', updateBlackHole);
document.querySelector('#bh-reset').addEventListener('click', () => {blackHoleMass.value = '10'; updateBlackHole();});
updateBlackHole();


}
if(document.querySelector("#rel-speed")) {
// Modelo de crucero relativista de ida y vuelta. La animación representa
// tiempo del marco terrestre, no señales ópticas recibidas por los viajeros.
function relativisticTrip(beta, shipYears) {
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  return {gamma, shipYears, earthYears: gamma * shipYears,
    gapYears: (gamma - 1) * shipYears, turnDistanceLy: beta * gamma * shipYears / 2};
}
const relSpeed = document.querySelector('#rel-speed');
const relYears = document.querySelector('#rel-years');
const relProgress = document.querySelector('#rel-progress');
const relPlay = document.querySelector('#rel-play');
const relFormat = value => value.toLocaleString('es', {minimumFractionDigits: 2, maximumFractionDigits: 2});
let relFrame = null;
let relPlaying = false;

function stopRelTrip() {
  if (relFrame !== null) cancelAnimationFrame(relFrame);
  relFrame = null;
  relPlaying = false;
  relPlay.textContent = 'Reproducir viaje';
}
function renderRelTrip() {
  const beta = Number(relSpeed.value);
  const trip = relativisticTrip(beta, Number(relYears.value));
  const progress = Number(relProgress.value) / 100;
  document.querySelector('#rel-speed-value').textContent = beta.toLocaleString('es', {minimumFractionDigits: 3, maximumFractionDigits: 3}) + 'c';
  document.querySelector('#rel-years-value').textContent = trip.shipYears + (trip.shipYears === 1 ? ' año' : ' años');
  document.querySelector('#rel-earth-total').textContent = relFormat(trip.earthYears) + ' años';
  document.querySelector('#rel-ship-total').textContent = relFormat(trip.shipYears) + ' años';
  document.querySelector('#rel-gap').textContent = relFormat(trip.gapYears) + ' años';
  document.querySelector('#rel-gamma').textContent = relFormat(trip.gamma);
  document.querySelector('#rel-distance').textContent = beta === 0 ? 'Sin movimiento: ambos relojes permanecen juntos en la Tierra.' : 'Punto de giro: a ' + relFormat(trip.turnDistanceLy) + ' años luz de la Tierra, en el marco terrestre.';
  document.querySelector('#rel-earth-clock').textContent = relFormat(trip.earthYears * progress) + ' a';
  document.querySelector('#rel-ship-clock').textContent = relFormat(trip.shipYears * progress) + ' a';
  const position = beta === 0 ? 70 : 70 + 460 * (progress <= .5 ? progress * 2 : (1 - progress) * 2);
  document.querySelector('#rel-ship').setAttribute('transform', 'translate(' + position.toFixed(2) + ' 110) scale(' + (progress > .5 && beta !== 0 ? '-1' : '1') + ' 1)');
  document.querySelector('#rel-phase').textContent = progress === 0 ? 'Salida' : progress === 1 ? 'Reencuentro' : beta === 0 ? 'En la Tierra' : progress === .5 ? 'Giro idealizado' : progress < .5 ? 'Ida' : 'Regreso';
}
function resetRelProgress() {stopRelTrip(); relProgress.value = '0'; renderRelTrip();}
relSpeed.addEventListener('input', resetRelProgress);
relYears.addEventListener('input', resetRelProgress);
relProgress.addEventListener('input', () => {stopRelTrip(); renderRelTrip();});
document.querySelector('#rel-reset').addEventListener('click', () => {
  relSpeed.value = '0.8'; relYears.value = '5'; resetRelProgress();
});
relPlay.addEventListener('click', () => {
  if (relPlaying) {stopRelTrip(); return;}
  // La preferencia de movimiento reducido permite comparar sin animación.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    relProgress.value = '100'; renderRelTrip(); return;
  }
  if (Number(relProgress.value) >= 100) relProgress.value = '0';
  const initial = Number(relProgress.value);
  const started = performance.now();
  relPlaying = true; relPlay.textContent = 'Pausar viaje';
  function tick(now) {
    const progress = Math.min(100, initial + (now - started) / 8000 * 100);
    relProgress.value = String(progress); renderRelTrip();
    if (progress < 100) relFrame = requestAnimationFrame(tick);
    else stopRelTrip();
  }
  relFrame = requestAnimationFrame(tick);
});
document.addEventListener('visibilitychange', () => {if (document.hidden) stopRelTrip();});
const barnAnswers = document.querySelectorAll('[data-barn-answer]');
const barnMessages = {
  never: 'Revisa qué longitud estás comparando: 12 m es la longitud en reposo del barrote. En el marco del granero mide 7,2 m y sí cabe durante el cierre idealizado.',
  frame: '¡Exacto! En el marco del granero el barrote mide 7,2 m. En el del barrote, las puertas no se cierran a la vez: la delantera se cierra y abre antes que la trasera.',
  both: 'La simultaneidad es la clave: dos cierres separados en el espacio pueden ser simultáneos en un marco y no en otro. El término −v Δx/c² explica la diferencia.'
};
barnAnswers.forEach(button => button.addEventListener('click', () => {
  barnAnswers.forEach(answer => answer.setAttribute('aria-pressed', String(answer === button)));
  document.querySelector('#barn-feedback').textContent = barnMessages[button.dataset.barnAnswer];
}));
renderRelTrip();

}

