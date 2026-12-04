// Evolución numérica 1D de Schrödinger mediante operador dividido y FFT.
// x en nm, t en fs, energías en eV. El electrón no tiene trayectoria asignada.
class TunnelWaveSolver {
  constructor(energy = 2.5, width = .125, options = {}) {
    this.n = options.n || 2048;
    this.length = 64;
    this.dx = this.length / this.n;
    this.dt = options.dt || .005;
    this.hbar = .6582119569;
    this.alpha = .0380998212; // ℏ²/(2m_e), eV nm².
    this.width = width;
    this.height = options.height === undefined ? 5 : options.height;
    this.time = 0;
    this.re = new Float64Array(this.n);
    this.im = new Float64Array(this.n);
    this.x = new Float64Array(this.n);
    this.rev = new Uint32Array(this.n);
    this.cos = new Float64Array(this.n / 2);
    this.sin = new Float64Array(this.n / 2);
    this.kinRe = new Float64Array(this.n);
    this.kinIm = new Float64Array(this.n);
    this.potRe = new Float64Array(this.n);
    this.potIm = new Float64Array(this.n);
    const bits = Math.log2(this.n), sigma = 1.2;
    const k0 = Math.sqrt(energy / this.alpha);
    let norm = 0;
    for (let i = 0; i < this.n; i++) {
      const x = (i + .5) * this.dx - this.length / 2;
      this.x[i] = x;
      const envelope = Math.exp(-((x + 8) ** 2) / (4 * sigma ** 2));
      this.re[i] = envelope * Math.cos(k0 * x);
      this.im[i] = envelope * Math.sin(k0 * x);
      norm += envelope * envelope * this.dx;
      let value = i, reversed = 0;
      for (let j = 0; j < bits; j++) {reversed = (reversed << 1) | (value & 1); value >>= 1;}
      this.rev[i] = reversed;
      const k = 2 * Math.PI * (i < this.n / 2 ? i : i - this.n) / this.length;
      const kineticPhase = -this.alpha * k * k * this.dt / this.hbar;
      this.kinRe[i] = Math.cos(kineticPhase); this.kinIm[i] = Math.sin(kineticPhase);
      const potentialPhase = Math.abs(x) < width / 2 ? -this.height * this.dt / (2 * this.hbar) : 0;
      this.potRe[i] = Math.cos(potentialPhase); this.potIm[i] = Math.sin(potentialPhase);
      if (i < this.n / 2) {this.cos[i] = Math.cos(2 * Math.PI * i / this.n); this.sin[i] = Math.sin(2 * Math.PI * i / this.n);}
    }
    const scale = 1 / Math.sqrt(norm);
    for (let i = 0; i < this.n; i++) {this.re[i] *= scale; this.im[i] *= scale;}
  }
  fft(inverse) {
    const n = this.n, re = this.re, im = this.im;
    for (let i = 0; i < n; i++) {const j = this.rev[i]; if (j > i) {
      let temp = re[i]; re[i] = re[j]; re[j] = temp;
      temp = im[i]; im[i] = im[j]; im[j] = temp;
    }}
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2, stride = n / size;
      for (let start = 0; start < n; start += size) for (let j = 0; j < half; j++) {
        const a = start + j, b = a + half, k = j * stride;
        const c = this.cos[k], s = (inverse ? 1 : -1) * this.sin[k];
        const r = re[b] * c - im[b] * s, q = re[b] * s + im[b] * c;
        re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q;
      }
    }
    if (inverse) for (let i = 0; i < n; i++) {re[i] /= n; im[i] /= n;}
  }
  phase(real, imaginary) {
    for (let i = 0; i < this.n; i++) {
      const r = this.re[i] * real[i] - this.im[i] * imaginary[i];
      this.im[i] = this.re[i] * imaginary[i] + this.im[i] * real[i]; this.re[i] = r;
    }
  }
  step(count = 1) {
    for (let k = 0; k < count; k++) {
      this.phase(this.potRe, this.potIm); this.fft(false);
      this.phase(this.kinRe, this.kinIm); this.fft(true); this.phase(this.potRe, this.potIm);
      this.time += this.dt;
    }
  }
  snapshot() {
    let left = 0, inside = 0, right = 0;
    for (let i = 0; i < this.n; i++) {
      const p = (this.re[i] ** 2 + this.im[i] ** 2) * this.dx;
      if (this.x[i] < -this.width / 2) left += p;
      else if (this.x[i] > this.width / 2) right += p;
      else inside += p;
    }
    return {re: Float32Array.from(this.re), im: Float32Array.from(this.im), left, inside, right, time: this.time};
  }
}

if (typeof document !== 'undefined' && document.querySelector('#wave-lab')) {
  const energy = document.querySelector('#wave-energy');
  const width = document.querySelector('#wave-width');
  const play = document.querySelector('#wave-play');
  const timeline = document.querySelector('#wave-time');
  const plot = document.querySelector('#wave-density');
  const realPlot = document.querySelector('#wave-real');
  const status = document.querySelector('#wave-status');
  const oscillations = document.querySelector('#wave-show-real');
  let solver, frames = [], current = 0, playing = false, ready = false, version = 0;
  let playbackFrame = null, lastFrameTime = 0;
  const pct = p => (100 * p).toLocaleString('es', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %';
  const decimal = (n, d) => n.toLocaleString('es', {minimumFractionDigits: d, maximumFractionDigits: d});
  function pause() {
    playing = false;
    if (playbackFrame !== null) cancelAnimationFrame(playbackFrame);
    playbackFrame = null; play.textContent = 'Reproducir';
  }
  function render() {
    const f = frames[current]; if (!f) return;
    let d = '', wave = '';
    // Ventana mostrada: -24 a 24 nm. Los cálculos cubren -32 a 32 nm.
    for (let i = 0; i < solver.n; i += 2) {
      const x = solver.x[i]; if (x < -24 || x > 24) continue;
      const px = 50 + (x + 24) / 48 * 750;
      const density = f.re[i] ** 2 + f.im[i] ** 2;
      d += (d ? 'L' : 'M') + px.toFixed(2) + ' ' + (265 - density * 490).toFixed(2);
      wave += (wave ? 'L' : 'M') + px.toFixed(2) + ' ' + (265 - f.re[i] * 210).toFixed(2);
    }
    plot.setAttribute('d', d + 'L800 265L50 265Z');
    realPlot.setAttribute('d', wave);
    realPlot.setAttribute('visibility', oscillations.checked ? 'visible' : 'hidden');
    document.querySelector('#wave-left').textContent = pct(f.left);
    document.querySelector('#wave-inside').textContent = pct(f.inside);
    document.querySelector('#wave-right').textContent = pct(f.right);
    document.querySelector('#wave-time-value').textContent = decimal(f.time, 1) + ' fs';
    document.querySelector('#wave-plot-desc').textContent = 'Tiempo ' + decimal(f.time, 1) + ' femtosegundos. Probabilidad a la izquierda: ' + pct(f.left) + '; en la barrera: ' + pct(f.inside) + '; a la derecha: ' + pct(f.right) + '.';
    timeline.value = String(current);
  }
  function prepare() {
    pause(); ready = false; play.disabled = true; timeline.disabled = true;
    const localVersion = ++version;
    solver = new TunnelWaveSolver(Number(energy.value), Number(width.value));
    frames = [solver.snapshot()]; current = 0;
    document.querySelector('#wave-energy-value').textContent = decimal(Number(energy.value), 1) + ' eV';
    document.querySelector('#wave-width-value').textContent = decimal(Number(width.value), 3) + ' nm';
    // El mínimo visual de 8 px permite localizar barreras subnanométricas.
    const drawnWidth = Math.max(8, Number(width.value) / 48 * 750);
    document.querySelector('#wave-wall').setAttribute('x', String(425 - drawnWidth / 2));
    document.querySelector('#wave-wall').setAttribute('width', String(drawnWidth));
    render(); status.textContent = 'Preparando la evolución de la onda…';
    function build() {
      if (version !== localVersion) return;
      // Pequeños bloques para mantener los controles y el navegador disponibles.
      for (let i = 0; i < 5 && frames.length < 201; i++) {solver.step(20); frames.push(solver.snapshot());}
      if (frames.length < 201) requestAnimationFrame(build);
      else {ready = true; play.disabled = false; timeline.disabled = false; status.textContent = 'Listo. Pulsa Reproducir o recorre el tiempo con el control.'; render();}
    }
    requestAnimationFrame(build);
  }
  function tick(now) {
    if (!playing) return;
    if (now - lastFrameTime >= 40) {
      current = Math.min(frames.length - 1, current + 1); lastFrameTime = now; render();
    }
    if (current === frames.length - 1) {pause(); status.textContent = 'Fin de la ventana simulada. Puedes volver atrás con el control de tiempo.';}
    else playbackFrame = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (!ready) return;
    if (playing) {pause(); status.textContent = 'Pausa. Puedes inspeccionar la onda.'; return;}
    if (current === frames.length - 1) current = 0;
    playing = true; play.textContent = 'Pausar'; lastFrameTime = 0;
    status.textContent = 'Evolución en curso. El tiempo de pantalla está ralentizado.';
    playbackFrame = requestAnimationFrame(tick);
  });
  timeline.addEventListener('input', () => {pause(); current = Number(timeline.value); render(); status.textContent = 'Inspeccionando la evolución en el instante elegido.';});
  oscillations.addEventListener('change', render);
  energy.addEventListener('input', prepare); width.addEventListener('input', prepare);
  document.querySelector('#wave-reset').addEventListener('click', () => {pause(); current = 0; render(); status.textContent = ready ? 'Volvemos al inicio con la misma barrera.' : 'Preparando la evolución de la onda…';});
  document.addEventListener('visibilitychange', () => {if (document.hidden) pause();});
  prepare();
}
