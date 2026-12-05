// La animación externa solo se reproduce cuando el lector la solicita.
(() => {
  const button = document.getElementById('light-clock-toggle');
  const picture = document.getElementById('light-clock-animation');
  const placeholder = document.getElementById('light-clock-placeholder');
  if (!button || !picture || !placeholder) return;
  button.addEventListener('click', () => {
    const playing = button.getAttribute('aria-pressed') === 'true';
    if (playing) picture.removeAttribute('src');
    else picture.src = picture.dataset.src;
    picture.hidden = playing;
    placeholder.hidden = !playing;
    button.setAttribute('aria-pressed', String(!playing));
    button.textContent = playing ? 'Reproducir animación' : 'Detener animación';
  });
})();
