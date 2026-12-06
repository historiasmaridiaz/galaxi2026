/* =========================================================
   Reproductor de música (lista de canciones de config.js)
   - Intenta sonar apenas se abre la página.
   - Si el navegador lo bloquea (pasa en casi todos los celulares),
     empieza con el primer toque en cualquier parte de la pantalla.
   ========================================================= */
(function () {
  const CFG = window.CONFIG || {};
  const list = (CFG.canciones || []).filter((c) => c && c.archivo);
  const audio = document.getElementById("music");
  const ui = document.getElementById("player");
  const noop = { start() {}, duck() {}, unduck() {} };

  if (!audio || !ui || !list.length) {
    if (ui) ui.remove();
    window.Player = noop;
    return;
  }

  const $ = (id) => document.getElementById(id);
  const titleEl = $("plTitle"), artistEl = $("plArtist"), bar = $("plBar");
  const playlist = $("playlist"), items = $("playlistItems");

  let index = 0;
  let userPaused = false;   // ella pausó a propósito
  let ducked = false;       // pausada porque se está viendo un video
  let errors = 0;

  audio.volume = CFG.volumen ?? 0.6;
  audio.preload = "auto";

  /* ---------- Lista desplegable ---------- */
  list.forEach((song, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.innerHTML = `<span class="pl-num">${String(i + 1).padStart(2, "0")}</span><span class="pl-txt"><strong></strong><small></small></span>`;
    b.querySelector("strong").textContent = song.titulo || "Canción " + (i + 1);
    b.querySelector("small").textContent = song.artista || "";
    b.addEventListener("click", () => { load(i); play(); togglePlaylist(false); });
    li.appendChild(b);
    items.appendChild(li);
  });

  function togglePlaylist(force) {
    const open = force ?? !playlist.classList.contains("is-open");
    playlist.classList.toggle("is-open", open);
    playlist.setAttribute("aria-hidden", String(!open));
    $("plInfo").setAttribute("aria-expanded", String(open));
  }
  $("plInfo").addEventListener("click", () => togglePlaylist());
  document.addEventListener("pointerdown", (e) => {
    if (playlist.classList.contains("is-open") && !ui.contains(e.target)) togglePlaylist(false);
  });

  /* ---------- Reproducción ---------- */
  function render() {
    const s = list[index];
    titleEl.textContent = s.titulo || "";
    artistEl.textContent = s.artista || "";
    // texto en movimiento si el título es largo
    const wrap = titleEl.parentElement;
    wrap.classList.remove("is-long");
    requestAnimationFrame(() => {
      if (titleEl.scrollWidth > wrap.clientWidth + 4) {
        wrap.style.setProperty("--shift", `-${titleEl.scrollWidth - wrap.clientWidth + 12}px`);
        wrap.classList.add("is-long");
      }
    });
    [...items.children].forEach((li, i) => li.classList.toggle("is-current", i === index));
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: s.titulo || "",
          artist: s.artista || "",
          album: "J & K · Nuestra galaxia",
          artwork: CFG.imagenIntro ? [{ src: new URL(CFG.imagenIntro, location.href).href, sizes: "512x512" }] : [],
        });
      } catch (_) {}
    }
  }

  function load(i) {
    index = (i + list.length) % list.length;
    audio.src = list[index].archivo;
    bar.style.width = "0%";
    render();
  }

  function play() {
    if (document.body.classList.contains("access-locked")) return;
    userPaused = false;
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  }
  function pause(byUser) {
    if (byUser) userPaused = true;
    audio.pause();
  }
  function toggle() { audio.paused ? play() : pause(true); }

  function syncUI() {
    const on = !audio.paused;
    ui.classList.toggle("is-playing", on);
    $("plPlay").setAttribute("aria-label", on ? "Pausar" : "Reproducir");
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = on ? "playing" : "paused";
  }

  audio.addEventListener("play", syncUI);
  audio.addEventListener("pause", syncUI);
  audio.addEventListener("playing", () => { errors = 0; });
  audio.addEventListener("ended", () => { load(index + 1); play(); });
  audio.addEventListener("error", () => {
    // si un archivo falta o falla, pasa a la siguiente
    if (++errors < list.length) { const wasOn = !userPaused; load(index + 1); if (wasOn) play(); }
  });
  audio.addEventListener("timeupdate", () => {
    if (audio.duration) bar.style.width = (100 * audio.currentTime) / audio.duration + "%";
  });

  $("plPlay").addEventListener("click", toggle);
  $("plDisc").addEventListener("click", toggle);
  $("plNext").addEventListener("click", () => { load(index + 1); play(); });
  $("plPrev").addEventListener("click", () => {
    if (audio.currentTime > 4) { audio.currentTime = 0; play(); }
    else { load(index - 1); play(); }
  });

  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler("play", play);
      ms.setActionHandler("pause", () => pause(true));
      ms.setActionHandler("nexttrack", () => { load(index + 1); play(); });
      ms.setActionHandler("previoustrack", () => { load(index - 1); play(); });
    } catch (_) {}
  }

  /* ---------- Arranque automático ---------- */
  load(0);
  if (!document.body.classList.contains("access-locked")) play();

  const unlockEvents = ["pointerdown", "touchstart", "keydown"];
  function unlock(e) {
    if (document.body.classList.contains("access-locked")) return;
    // el primer toque tras ingresar arranca la música
    // (si toca el propio reproductor, lo maneja el botón)
    if (e && ui.contains(e.target)) return removeUnlock();
    if (audio.paused && !userPaused && !ducked) play();
    removeUnlock();
  }
  function removeUnlock() { unlockEvents.forEach((ev) => removeEventListener(ev, unlock, true)); }
  unlockEvents.forEach((ev) => addEventListener(ev, unlock, true));

  /* ---------- API para main.js ---------- */
  window.Player = {
    start() { if (audio.paused && !userPaused) play(); },
    duck() { if (!audio.paused) { ducked = true; audio.pause(); } },
    unduck() { if (ducked) { ducked = false; if (!userPaused) play(); } },
  };
})();
