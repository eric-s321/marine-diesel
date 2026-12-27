// Drives the player by itself, muted because no finger taps the screen, and reports what the video element says.
(async () => {
  const f = Player.film, q = new URLSearchParams(location.search), tag = q.get('tag'), t0 = performance.now(), L = [], wait = ms => new Promise(r => setTimeout(r, ms)); f.muted = true;
  const note = m => L.push(Math.round(performance.now() - t0) + ' ' + m), sk = () => f.seekable.length ? f.seekable.end(f.seekable.length - 1).toFixed(0) : 'none';
  for (const e of ['loadstart', 'loadedmetadata', 'loadeddata', 'canplay', 'playing', 'error', 'stalled']) f.addEventListener(e, () => note(`${e} ${f.src.slice(0, 5)} t=${f.currentTime.toFixed(1)} seekable=${sk()} ready=${f.readyState}${f.error ? ' CODE ' + f.error.code + ' ' + f.error.message : ''}`), true);
  const steps = [['video 1 from the start', 1, 0], ['1 at 0:50', 1, 50.959], ['back to 0:00', 1, 0], ['3 at 4:52', 3, 292.631], ['5 at 1:57', 5, 117.265], ['6 from the start', 6, 0], ['2 at 7:01', 2, 421.438], ['4 at 4:34', 4, 274.381]];
  const out = [];
  for (const [name, n, t] of steps) { L.length = 0; Player.open(n, t); await wait(9000); const d = f.currentTime - t; out.push(`${d > 1 && d < 12 && !f.error ? 'PASS' : 'FAIL'} ${name}: at ${f.currentTime.toFixed(1)} ready=${f.readyState} ${f.src.slice(0, 5)} ${f.videoWidth}px ${document.querySelector('.wait').textContent} || ${L.slice(0, 9).join(' ; ')}`); }
  await fetch('/report?tag=' + tag, { method: 'POST', body: navigator.userAgent + '\n' + out.join('\n') });
})();
