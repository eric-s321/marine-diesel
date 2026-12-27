// The video player. Any link with data-v (which video) and data-t (seconds) opens it at that moment, on top of the page.
// The chapters are drawn as a line with stops, like the engine map, and the stop you are at fills in as it plays.
// The script tag says where things are: data-videos, the folder with the films; data-engine, the 3D page ('' on the 3D page itself).
const Player = (() => {
  const me = document.currentScript.dataset, framed = window.top !== window; // inside a viewer, the address bar isn't ours to use
  const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const hash = (n, t) => `#video-${n}` + (t >= 1 ? `-${Math.floor(t / 60)}m${String(Math.floor(t % 60)).padStart(2, '0')}` : '');
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const chapterAt = (v, t) => { let i = 0; v.ch.forEach((c, k) => { if (c[0] <= t + .06) i = k; }); return i; };

  // ---- pieces of page
  const link = (n, t, html, cls = '') => `<a${cls && ` class="${cls}"`} href="${hash(n, t)}" data-v="${n}" data-t="${t}">${html}</a>`;
  const PLAY = '<svg class="tri" viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.2v11.6L11 7z" fill="currentColor"/></svg>';
  /** A mention of a video, such as [3, '4:52'], as a link that plays it from there. */
  function mention([n, at]) { const v = VIDEOS[n - 1], c = v.ch.find(c => clock(c[0]) === at); return link(n, c[0], `${PLAY}<span>${n} ${v.name}${c[0] ? ', at ' + at : ''}</span>`, 'watch'); }
  /** One video's chapters as a line with stops. */
  const rail = n => `<ol class="rail">${VIDEOS[n - 1].ch.map(([t, name, c]) => `<li style="--c:var(--${c})">${link(n, t, `<time>${clock(t)}</time><span>${esc(name)}</span>`)}</li>`).join('')}</ol>`;

  // ---- the player itself
  const dlg = document.createElement('dialog'); dlg.className = 'player'; dlg.setAttribute('aria-labelledby', 'pName');
  dlg.innerHTML = `<div class="bar"><h2 id="pName"></h2><button class="shut" type="button">Close</button></div>
    <div class="screen"><video controls playsinline preload="metadata"></video><div class="wait" role="status" hidden></div></div>
    <div class="stops"></div>
    <div class="foot"><a class="see"></a><nav class="six" aria-label="All six videos">${VIDEOS.map((v, i) => link(i + 1, 0, `${i + 1} ${v.name}`)).join('')}</nav></div>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s), film = $('video'), wait = $('.wait');
  let cur = 0, want = 0, at = -1, tries = 0, placed = true;

  function show(n) {
    const v = VIDEOS[n - 1]; cur = n; at = -1; $('h2').textContent = `${n} ${v.name}`; $('.stops').innerHTML = rail(n);
    $('.six').querySelectorAll('a').forEach((a, i) => i + 1 === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  const url = () => me.videos + VIDEOS[cur - 1].file + '.mp4', mark = () => want ? `#t=${want.toFixed(2)}` : '';
  /** Start loading. The first try names the moment in the address; the second asks for the plain film and jumps once it can. */
  function load(plain) { tries = plain ? 2 : 1; placed = false; say(''); film.replaceChildren(); film.src = url() + (plain ? '' : mark()); film.load(); }
  /** Go to a moment. The extra twentieth of a second lands safely inside the chapter, not on the last frame of the one before. */
  function seek(t, fresh) {
    want = t ? t + .05 : 0;
    if (fresh || film.error || !film.getAttribute('src') || !film.readyState) load(); else { placed = true; film.currentTime = want; }
    here(want);
  }
  function open(n, t = 0, { push = true } = {}) {
    n = Math.min(Math.max(n, 1), VIDEOS.length); const fresh = n !== cur;
    if (!framed) { if (!dlg.open && push) history.pushState({ player: 1 }, '', hash(n, t)); else history.replaceState(history.state, '', hash(n, t)); }
    if (!dlg.open) { dlg.showModal(); dlg.scrollTop = 0; document.dispatchEvent(new CustomEvent('player', { detail: true })); }
    if (fresh) show(n); seek(t, fresh); film.play().catch(() => { /* the browser wants a tap first: the picture is there, and so is the play button */ }); film.focus({ preventScroll: true });
  }
  function close(back = true) {
    if (!dlg.open) return; film.pause(); dlg.close(); document.dispatchEvent(new CustomEvent('player', { detail: false }));
    if (back && !framed) { if (history.state?.player) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  }
  const say = html => { wait.innerHTML = html; wait.hidden = !html; };

  // iPhones say "nothing to skip to yet" for a moment while a film opens, so only jump once the moment we want is really reachable.
  function place() {
    if (placed) return; if (Math.abs(film.currentTime - want) < 1.5) { placed = true; return; }
    const r = film.seekable; for (let i = 0; i < r.length; i++) if (r.start(i) <= want && r.end(i) >= want) { placed = true; film.currentTime = want; return; }
  }
  for (const e of ['loadeddata', 'canplay', 'progress', 'durationchange', 'timeupdate']) film.addEventListener(e, place);
  film.addEventListener('playing', () => { const id = film.src; setTimeout(() => { if (placed || film.src !== id) return; place(); if (!placed) { placed = true; film.currentTime = want; } }, 600); }); // still at the start: jump anyway
  film.addEventListener('loadeddata', () => { // captions join once the film is open, so they can never stop it from opening
    say(''); if (film.querySelector('track')) return; const cc = document.createElement('track'); Object.assign(cc, { kind: 'captions', srclang: 'en', label: 'English', src: me.videos + VIDEOS[cur - 1].file + '.vtt' }); film.append(cc);
  });
  film.addEventListener('error', () => {
    if (!film.error || !cur) return; if (tries < 2) { load(true); film.play().catch(() => {}); return; }
    say(`This video didn’t open (error ${film.error.code}). <button type="button" class="again">Try again</button> or <a href="${url()}${mark()}" target="_blank" rel="noopener">play it on its own page</a>.`);
  });

  /** Fill in the stop we are at, and offer the matching part in 3D. */
  function here(t) {
    const v = VIDEOS[cur - 1], i = chapterAt(v, t); if (i === at) return; at = i;
    $('.stops').querySelectorAll('a').forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const box = $('.stops'), row = box.querySelectorAll('li')[i]; if (box.scrollHeight > box.clientHeight + 4) { const y = row.getBoundingClientRect().top - box.getBoundingClientRect().top; if (y < 0 || y > box.clientHeight - row.offsetHeight) box.scrollTop += y - box.clientHeight / 3; } // a list that scrolls by itself follows along
    const to = v.ch[i][3], see = $('.see'); see.hidden = !to; if (!to) return;
    see.href = me.engine + '#' + to.slice(1); see.textContent = (to[0] === '!' ? 'Try it in 3D: ' : 'See it in 3D: ') + to.slice(1).replace(/-/g, ' '); see.style.setProperty('--c', `var(--${v.ch[i][2]})`);
  }
  film.addEventListener('timeupdate', () => { if (placed && !film.seeking) here(film.currentTime); });

  // ---- wiring
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-v]'); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); open(+a.dataset.v, +a.dataset.t); return; }
    if (e.target.closest('.player .shut')) close(); else if (e.target.closest('.player .again')) { load(); film.play().catch(() => {}); }
    else if (me.engine === '' && e.target.closest('.player .see')) { e.preventDefault(); const to = e.target.closest('.see').hash.slice(1); close(); document.dispatchEvent(new CustomEvent('goto', { detail: to })); }
  });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  /** #video-3-4m52 opens video 3 at 4:52, on the chapter that starts there if one does. */
  function route(push) {
    const m = /^#video-(\d)(?:-(\d+)m(\d\d?))?$/.exec(location.hash); if (!m) { if (dlg.open && !framed) close(false); return; }
    const t = (+m[2] || 0) * 60 + (+m[3] || 0), v = VIDEOS[m[1] - 1]; if (!v) return; const c = v.ch.find(c => Math.floor(c[0]) === t); open(+m[1], c ? c[0] : t, { push });
  }
  addEventListener('popstate', () => route(false)); if (framed) addEventListener('hashchange', () => route(false));
  route(false);
  return { open, close, mention, rail, link, clock, PLAY, film, dlg };
})();
