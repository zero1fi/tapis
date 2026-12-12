// Défilement doux : la molette et les liens internes font glisser la page. Le doigt, le clavier et la barre restent ceux du navigateur.
(() => {
  let pos = scrollY, vise = scrollY, anim = 0, avant = 0, trajet = null;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  const borne = (y) => Math.max(0, Math.min(max(), y));
  const stop = () => {
    cancelAnimationFrame(anim);
    anim = 0;
    trajet = null;
  };
  const pas = (t) => {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016);
    avant = t;
    if (trajet) {
      const p = Math.min(1, (t - trajet.t0) / trajet.ms), e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      pos = trajet.de + (borne(trajet.cible()) - trajet.de) * e;
      if (p === 1) trajet = null;
      vise = pos;
    } else pos += (vise - pos) * (1 - Math.exp(-dt * 8.5));
    if (!trajet && Math.abs(vise - pos) < 0.4) pos = vise;
    scrollTo({ top: pos, behavior: "instant" });
    anim = trajet || pos !== vise ? requestAnimationFrame(pas) : 0;
  };
  const part = () => {
    if (anim) return;
    avant = performance.now();
    anim = requestAnimationFrame(pas);
  };

  // Une zone qui défile toute seule garde sa molette
  const libre = (el, dy) => {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return false;
    }
    return true;
  };
  addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !libre(e.target, e.deltaY)) return;
    e.preventDefault();
    trajet = null;
    if (!anim) pos = vise = scrollY;
    vise = borne(vise + e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1));
    part();
  }, { passive: false });
  for (const ev of ["pointerdown", "touchstart", "keydown"]) addEventListener(ev, stop, { passive: true });

  const va = (el) => {
    const rack = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const cible = () => (el.id === "haut" ? 0 : el.getBoundingClientRect().top + scrollY - rack);
    stop();
    pos = scrollY;
    trajet = { de: pos, cible, t0: performance.now(), ms: Math.min(1700, 650 + Math.abs(borne(cible()) - pos) * 0.16) };
    part();
  };
  addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href*="#"]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const u = new URL(a.href), el = u.hash.length > 1 && u.origin + u.pathname === location.origin + location.pathname && document.getElementById(u.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    history.pushState(null, "", u.hash);
    el.focus({ preventScroll: true });
    va(el);
  });
})();
