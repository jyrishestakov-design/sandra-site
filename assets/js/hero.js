// Avalehe taustavideod: mängivad järjest ja sulanduvad üksteiseks (crossfade).
// Seaded tulevad data/home.yaml failist (admin: "Avaleht").
(function () {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const vids = Array.from(hero.querySelectorAll('.hero-video'));
  const btn = hero.querySelector('.hero-toggle');
  const fade = parseFloat(hero.dataset.fade) || 1.2;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, paused = reduce, switching = false, visible = true;
  const cta = hero.querySelector('.hero-cta');
  // Väike tähesadu (kuldsed tähekesed) videote peal, kui videol on "stars".
  const stars = { on: false };
  (function () {
    const cv = hero.querySelector('.hero-stars');
    if (!cv || reduce) return;
    const cx = cv.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), alpha = 0, last = 0;
    const P = [];
    function size() { W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function spawn(p, top) {
      p.x = Math.random() * W; p.y = top ? -10 : Math.random() * H;
      p.v = 14 + Math.random() * 30; p.r = 1 + Math.random() * 2.6; p.ph = Math.random() * 6.3;
      p.sw = 8 + Math.random() * 18; p.star = Math.random() < 0.35; return p;
    }
    size(); window.addEventListener('resize', size);
    for (let i = 0; i < 70; i++) P.push(spawn({}, false));
    function star(x, y, r, a) {
      cx.save(); cx.translate(x, y); cx.globalAlpha = a; cx.fillStyle = '#f3d79a';
      cx.beginPath();
      for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * 0.35 : r * 2.4, an = k * Math.PI / 4; cx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      cx.closePath(); cx.fill(); cx.restore();
    }
    function tick(t) {
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      alpha += ((stars.on && visible ? 1 : 0) - alpha) * Math.min(1, dt * 2.5);
      cx.clearRect(0, 0, W, H);
      if (alpha > 0.01) {
        for (const p of P) {
          p.y += p.v * dt; p.ph += dt * 2;
          if (p.y > H + 10) spawn(p, true);
          const x = p.x + Math.sin(p.ph * 0.5) * p.sw, tw = 0.55 + 0.45 * Math.sin(p.ph * 2.2);
          if (p.star) star(x, p.y, p.r, alpha * tw * 0.9);
          else { cx.globalAlpha = alpha * (0.35 + 0.5 * tw); cx.fillStyle = '#ffffff'; cx.beginPath(); cx.arc(x, p.y, p.r * 0.8, 0, 7); cx.fill(); }
        }
        cx.globalAlpha = 1;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();
  // Video juures võib olla link (nt kampaanialeht) ja valik peita nimi/tagline.
  function setExtras() {
    const v = vids[cur];
    if (cta) {
      if (v.dataset.link) { cta.href = v.dataset.link; cta.textContent = v.dataset.linkText || '→'; cta.hidden = false; }
      else cta.hidden = true;
    }
    hero.classList.toggle('hero-hide-title', v.hasAttribute('data-hide-title'));
    const ord = hero.querySelector('.hero-order');
    if (ord) {
      if (v.dataset.order) { ord.href = v.dataset.order; ord.textContent = v.dataset.orderText || 'Telli'; ord.hidden = false; }
      else ord.hidden = true;
    }
    stars.on = v.hasAttribute('data-stars');
  }

  function setBtn() {
    btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    btn.classList.toggle('is-paused', paused);
    const en = document.documentElement.lang === 'en';
    btn.setAttribute('aria-label', paused ? (en ? 'Play video' : 'Esita video') : (en ? 'Pause video' : 'Peata video'));
  }
  function playCur() {
    if (paused || !visible) return;
    const p = vids[cur].play();
    if (p && p.catch) p.catch(() => { paused = true; setBtn(); });
  }
  function next() {
    if (vids.length < 2 || switching) return;
    switching = true;
    const prev = vids[cur];
    cur = (cur + 1) % vids.length;
    const v = vids[cur];
    v.currentTime = 0;
    playCur();
    v.classList.add('is-active');
    prev.classList.remove('is-active');
    setExtras();
    setTimeout(() => { prev.pause(); switching = false; }, fade * 1000 + 50);
  }
  vids.forEach((v) => {
    v.addEventListener('timeupdate', () => {
      if (v !== vids[cur] || !v.duration) return;
      if (v.duration - v.currentTime <= fade) next();
    });
    v.addEventListener('ended', () => {
      if (vids.length > 1) next(); else { v.currentTime = 0; playCur(); }
    });
  });
  btn.addEventListener('click', () => {
    paused = !paused;
    setBtn();
    if (paused) vids.forEach((v) => v.pause()); else playCur();
  });
  // Peata, kui avaleht pole nähtav (kerimisel allapoole või teises kaardis).
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible) playCur(); else vids[cur].pause();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) vids[cur].pause(); else playCur();
  });
  setBtn();
  setExtras();
  playCur();
})();
