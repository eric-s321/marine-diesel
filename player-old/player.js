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
  let cur = 0, want = 0, whole = null, at = -1, tries = 0;

  function show(n) {
    const v = VIDEOS[n - 1]; cur = n; at = -1; $('h2').textContent = `${n} ${v.name}`; $('.stops').innerHTML = rail(n);
    $('.six').querySelectorAll('a').forEach((a, i) => i + 1 === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (whole) { URL.revokeObjectURL(whole); whole = null; } tries++; say('');
    film.replaceChildren(); const cc = document.createElement('track'); Object.assign(cc, { kind: 'captions', srclang: 'en', label: 'English', src: me.videos + v.file + '.vtt' }); film.append(cc);
  }
  /** Go to a moment. The extra twentieth of a second lands safely inside the chapter, not on the last frame of the one before. */
  function seek(t, fresh) {
    want = t ? t + .05 : 0;
    if (fresh || !film.src) { film.src = me.videos + VIDEOS[cur - 1].file + '.mp4' + (want ? `#t=${want.toFixed(2)}` : ''); } else if (film.readyState) film.currentTime = want;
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

  // Some servers can't send a film from the middle. Then fetch all of it first, and jump inside the copy.
  async function fetchWhole() {
    const id = ++tries, v = VIDEOS[cur - 1], mb = n => Math.round(n / 1e6);
    try {
      say('Loading the video'); const r = await fetch(me.videos + v.file + '.mp4'); if (!r.ok) throw new Error(r.status);
      const all = +r.headers.get('content-length') || 0, parts = [], rd = r.body.getReader(); let got = 0, told = 0;
      for (;;) { const { done, value } = await rd.read(); if (id !== tries) { rd.cancel(); return; } if (done) break; parts.push(value); got += value.length; if (got - told > 1e6) { told = got; say(`Loading the video: ${mb(got)}${all ? ' of ' + mb(all) : ''} MB`); } }
      whole = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })); film.src = whole + (want ? `#t=${want.toFixed(2)}` : ''); say(''); if (dlg.open) film.play().catch(() => {});
    } catch (e) { if (id === tries) say('This video didn’t load. Check your connection, then <button type="button" class="again">try again</button>'); }
  }
  film.addEventListener('loadedmetadata', () => {
    const r = film.seekable, can = r.length && r.end(r.length - 1) >= want - .5;
    if (want > .5 && !can && !whole) fetchWhole(); else if (Math.abs(film.currentTime - want) > .3) film.currentTime = want;
  });
  film.addEventListener('error', () => { if (!film.src || !film.error) return; if (!whole) fetchWhole(); else say('This video can’t play in this browser. Try an up-to-date Chrome, Safari, Edge or Firefox.'); });

  /** Fill in the stop we are at, and offer the matching part in 3D. */
  function here(t) {
    const v = VIDEOS[cur - 1], i = chapterAt(v, t); if (i === at) return; at = i;
    $('.stops').querySelectorAll('a').forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const box = $('.stops'), row = box.querySelectorAll('li')[i]; if (box.scrollHeight > box.clientHeight + 4) { const y = row.getBoundingClientRect().top - box.getBoundingClientRect().top; if (y < 0 || y > box.clientHeight - row.offsetHeight) box.scrollTop += y - box.clientHeight / 3; } // a list that scrolls by itself follows along
    const to = v.ch[i][3], see = $('.see'); see.hidden = !to; if (!to) return;
    see.href = me.engine + '#' + to.slice(1); see.textContent = (to[0] === '!' ? 'Try it in 3D: ' : 'See it in 3D: ') + to.slice(1).replace(/-/g, ' '); see.style.setProperty('--c', `var(--${v.ch[i][2]})`);
  }
  film.addEventListener('timeupdate', () => { if (!film.seeking) here(film.currentTime); });

  // ---- wiring
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-v]'); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); open(+a.dataset.v, +a.dataset.t); return; }
    if (e.target.closest('.player .shut')) close(); else if (e.target.closest('.player .again')) fetchWhole();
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
