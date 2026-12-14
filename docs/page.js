// La page : caméra liée au défilement, essai de saisie, onglets, limite, fichier chiffré, cartes.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const petit = () => innerWidth < 700;
  const COULEURS = { casino: "#c42b49", bets: "#5aa9ff", trading: "#2fc4d6", savings: "#f28fc0", custom: "#f29a5c" };
  const DESSINS = Object.fromEntries(Object.keys(COULEURS).map((k, i) => [k, Table.GLYPHS[i]]));
  const jeton = (k, n) => `<svg width="${n}" height="${n}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="${COULEURS[k]}"/><circle cx="20" cy="20" r="16.5" fill="none" stroke="#efe9da" stroke-width="5" stroke-dasharray="7.2 10.079" stroke-dashoffset="3.6"/><circle cx="20" cy="20" r="12.8" fill="#101614"/><path fill="${COULEURS[k]}" fill-rule="evenodd" d="${DESSINS[k]}"/></svg>`;

  // Télécharger, ou envoyer le lien à son PC depuis un téléphone
  for (const a of $$("[data-get]")) {
    $("b", a).textContent = MOBILE ? T.send : T.get;
    $("small", a).textContent = MOBILE ? T.sendMeta : T.getMeta;
    if (!MOBILE) {
      a.href = FICHIER;
      continue;
    }
    $("use", a).setAttribute("href", "#env");
    a.href = "#";
    a.addEventListener("click", async (e) => {
      e.preventDefault();
      const url = location.origin + location.pathname;
      try {
        if (navigator.share) await navigator.share({ title: "Tapis", url });
        else {
          await navigator.clipboard.writeText(url);
          $("small", a).textContent = T.sent;
        }
      } catch { /* partage annulé */ }
    });
  }

  // Un bouton par partie de la page : son jeton se remplit pendant que tu la lis
  const ton = Table.toneOf;
  const ICONES = [
    ["#2fb877", "M14.500 25.500l1-4 8.500-8.500 3 3-8.500 8.500zM22 15l3 3"],
    ["#5aa9ff", "M13.500 15h13v11.500h-13zM13.500 19h13M17 13v3.500M23 13v3.500"],
    ["#e2506b", "M20 13v8.500M20 26.300v.1"],
    ["#f0b23c", "M20 23.500V13M16 16.500l4-3.800 4 3.800M14 22v4.500h12V22"],
    ["#efe6d0", "M14.500 19.500h11v7.500h-11zM16.800 19.500v-2.800a3.200 3.200 0 0 1 6.400 0v2.800"],
  ];
  const cases = $$(".parties a").map((a, k) => {
    const [c, d] = ICONES[k];
    a.style.setProperty("--c", c);
    a.insertAdjacentHTML("afterbegin", `<svg class="rond" width="32" height="32" viewBox="0 0 40 40" aria-hidden="true"><circle class="fond" cx="20" cy="20" r="16.5"/><circle class="plein" cx="20" cy="20" r="16.5" pathLength="1" transform="rotate(-90 20 20)"/><circle class="crans" cx="20" cy="20" r="16.5"/><path d="${d}"/></svg>`);
    return { a, k, but: $(a.hash), p: -1 };
  });

  // Les téléchargements du site, comptés par GitHub. Les mises à jour passent par un autre fichier, elles n'y sont pas.
  fetch("https://api.github.com/repos/zero1fi/tapis/releases?per_page=100").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((l) => {
    if (!l.length) return;
    const total = l.flatMap((v) => v.assets).filter((f) => f.name === "Tapis-setup.exe").reduce((s, f) => s + f.download_count, 0);
    const chiffres = String(total).padStart(3, "0");
    for (const c of $$(".compteur")) {
      c.innerHTML = `<span aria-hidden="true">${[...chiffres].map((n, i) => `<i><b style="--n:${n};--i:${i}">${[..."0123456789"].map((x) => `<span>${x}</span>`).join("")}</b></i>`).join("")}</span><span class="cache">${total}</span>${T.dl(total)}`;
      c.hidden = false;
      io.observe(c);
    }
  }).catch(() => { /* GitHub ne répond pas : la page vit sans compteur */ });

  // Découpe des titres et des paragraphes en mots
  // Chaque partie a sa façon d'entrer : mot par mot par défaut, sinon rideau, lettres qui tombent ou glissement
  const TITRES = { appli: "rideau", image: "lettres", donnees: "glisse" }, TEXTES = { image: "monte", donnees: "volet" };
  for (const h of $$("[data-mots]")) {
    const e = TITRES[h.closest("section")?.id];
    if (e) h.classList.add(e);
    if (e === "rideau") continue;
    let n = 0;
    h.innerHTML = h.textContent.split(" ").map((m, i) => e === "lettres"
      ? `<span class="m">${[...m].map((l) => `<i style="--i:${n++}">${l}</i>`).join("")}</span>`
      : `<span class="m" style="--i:${i}"><i>${m}</i></span>`).join(" ");
  }
  for (const p of $$(".corps")) {
    const e = TEXTES[p.closest("section")?.id];
    if (e) p.classList.add(e);
    if (e !== "volet") p.innerHTML = p.textContent.split(" ").map((m, i) => `<span class="f" style="--i:${i}">${m}</span>`).join(" ");
  }

  // Contenus répétés
  const onglets = $(".onglets"), vues = $$(".ecran img");
  onglets.innerHTML = T.tabs.map(([t, p], i) => `<button type="button" role="tab" aria-selected="${!i}" aria-controls="vue${i}" tabindex="${i ? -1 : 0}"><b>${t}</b><span><i>${p}</i></span></button>`).join("");
  $(".activites ul").innerHTML = Object.keys(T.kinds).map((k) => `<li title="${T.kinds[k]}">${jeton(k, 44)}${T.kinds[k]}</li>`).join("");
  $(".faits").innerHTML = T.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  const PIQUE = "M10 0c3.5 5 9 7.5 9 12.2 0 4.2-5 5.6-7.4 2.600.3 3 1.200 4.700 2.900 6.200h-9c1.700-1.500 2.600-3.200 2.900-6.200C6 17.800 1 16.400 1 12.200 1 7.500 6.500 5 10 0Z";
  const COEUR = "M10 20C5 14.500 1 11.500 1 6.600 1 1 7.500-.5 10 4.200 12.500-.5 19 1 19 6.600 19 11.500 15 14.500 10 20Z";
  $(".cartes").innerHTML = T.steps.map(([t, p], i) => {
    const coin = (bas) => `<span class="coin${bas ? " bas" : ""}"${bas ? ' aria-hidden="true"' : ""}>${i + 1}<svg width="22" height="23" viewBox="0 0 20 21" aria-hidden="true"><path fill="currentColor" d="${i === 1 ? COEUR : PIQUE}"/></svg></span>`;
    return `<li class="${i === 1 ? "rouge" : ""}" style="--i:${i}">${coin(false)}<h3>${t}</h3><p>${p}</p>${coin(true)}</li>`;
  }).join("");

  // Apparitions, une seule fois
  for (const e of $$(".ecran, .mini, .jauge, .fichier, .touches, .activites, .onglets, .faits div, .essai .aparte, .installer .btn")) e.classList.add("app");
  const vu = (es, io) => {
    for (const { isIntersecting, target: el } of es) {
      if (!isIntersecting) continue;
      io.unobserve(el);
      el.classList.add("vu");
      if (el.matches(".touches")) setTimeout(() => el.classList.add("joue"), 500);
      if (el.matches(".cartes")) [...el.children].forEach((c, i) => {
        c.classList.add("donne", "vu");
        setTimeout(() => c.classList.remove("donne"), 1100 + i * 150);
      });
    }
  };
  const io = new IntersectionObserver(vu, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  // Les images démarrent presque entièrement masquées : seul leur bord haut compte
  const bord = new IntersectionObserver(vu, { rootMargin: "0px 0px -22% 0px" });
  for (const e of $$("[data-mots], .corps, .app, .cartes")) (e.matches(".ecran") ? bord : io).observe(e);
  // L'image est distribuée quand on la voit vraiment, et à nouveau si on revient dessus plus tard
  new IntersectionObserver((es) => {
    for (const { isIntersecting, intersectionRatio: r, target: el } of es) {
      if (r > 0.4) el.classList.add("vu");
      else if (!isIntersecting) el.classList.remove("vu");
    }
  }, { threshold: [0, 0.42] }).observe($(".tirage"));

  // Groupe de choix, au clavier et à la souris
  function groupe(el, attr, change) {
    const bs = $$("button", el);
    const go = (i, focus) => {
      bs.forEach((b, j) => {
        b.setAttribute(attr, i === j);
        b.tabIndex = i === j ? 0 : -1;
      });
      if (focus) bs[i].focus();
      change(i);
    };
    bs.forEach((b, i) => {
      b.addEventListener("click", () => go(i));
      b.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        go((i + d + bs.length) % bs.length, true);
      });
    });
  }
  const montre = (l) => (i) => l.forEach((v, j) => {
    v.classList.toggle("on", i === j);
    v.setAttribute("aria-hidden", i !== j);
  });
  const radios = (l) => l.map((t, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${t}</button>`).join("");
  montre(vues)(0);
  // Sur téléphone la capture défile : le fondu à droite part quand on arrive au bout
  const ecran = $(".ecran");
  ecran.addEventListener("scroll", () => ecran.classList.toggle("bout", ecran.scrollLeft + ecran.clientWidth >= ecran.scrollWidth - 4), { passive: true });
  groupe(onglets, "aria-selected", montre(vues));
  const tirages = $$(".face img"), carte = $(".carte"), parts = $(".image .segments");
  parts.innerHTML = radios(T.shareOpt);
  tirages.forEach((t, i) => (t.alt = `${T.shareAlt}, ${T.shareOpt[i].toLowerCase()}`));
  montre(tirages)(0);
  // Changer d'image retourne la carte
  groupe(parts, "aria-checked", async (i) => {
    const tourne = (a, b, easing) => carte.animate([a, b].map((d) => ({ transform: `perspective(1400px) rotateY(${d}deg)` })), { duration: 190, easing, fill: "forwards" });
    const aller = tourne(0, 90, "ease-in");
    await aller.finished;
    montre(tirages)(i);
    const retour = tourne(-90, 0, "cubic-bezier(.2,.7,.3,1)");
    aller.cancel();
    await retour.finished;
    retour.cancel();
  });

  // Le fichier : les lignes deviennent lisibles avec le mot de passe
  const lignes = [14, 15, 16, 18, 19, 20, 21].map((j) => {
    const [d, k, w, l] = MOIS.find((m) => m[0] === j);
    const [a, b, c] = petit() ? [8, 15, 8] : [10, 20, 10];
    return `${T.dayName(d).padEnd(a)} ${T.kinds[k].padEnd(b)} ${argent(w - l).padStart(c)}`;
  });
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const flou = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => ABC[b % 64]).join("");
  const boite = $(".fichier"), liste = $("ol", boite), cles = $(".segments", boite);
  liste.innerHTML = lignes.map(() => "<li></li>").join("");
  const lis = [...liste.children], brouille = lignes.map((l) => flou(l.length));
  let part = 0, vise = 0, anim = 0;
  const ecrit = () => lis.forEach((li, j) => {
    const n = lignes[j].length, c = Math.round(Math.max(0, Math.min(1, part * 1.6 - j * 0.1)) * n);
    li.textContent = lignes[j].slice(0, c) + (c > 0 && c < n ? flou(n - c) : brouille[j].slice(c));
  });
  const pas = () => {
    part += Math.sign(vise - part) * 0.028;
    if (Math.abs(vise - part) < 0.03) part = vise;
    ecrit();
    if (part !== vise) anim = requestAnimationFrame(pas);
  };
  ecrit();
  cles.innerHTML = radios([T.safeOff, T.safeOn]);
  groupe(cles, "aria-checked", (i) => {
    vise = i;
    boite.classList.toggle("clair", !!i);
    cancelAnimationFrame(anim);
    pas();
  });

  // Inclinaison et reflet
  if (matchMedia("(hover: hover)").matches) for (const el of $$("[data-tilt]")) {
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      el.style.cssText = `--rx:${(0.5 - y) * 4}deg;--ry:${(x - 0.5) * 5}deg;--lx:${x * 100}%;--ly:${y * 100}%;--lo:1`;
    });
    el.addEventListener("pointerleave", () => (el.style.cssText = ""));
  }

  // La table
  let trois = false, tour = null;
  try {
    trois = Table.start($(".table canvas"), { arc: T.arc, month: T.month, days: T.days, money: argent });
  } catch (e) {
    console.warn("3D indisponible", e);
  }
  if (!trois) document.documentElement.classList.add("sans3d");
  else {
    tour = Table.pile(0, 40, "loss", "casino", 1);
    // Quelques jetons oubliés plus loin sur la table, à côté du texte
    for (const p of [
      [13.6, 31, "loss", "trading", 2], [4.2, 37.5, "gain", "trading", 3], [-3.8, 36, "flat", "bets", 1],
      [13, 52, "gain", "casino", 4], [12, 64, "big", "savings", 1], [-11.5, 66, "loss", "bets", 2], [12.8, 70, "gain", "trading", 2], [-12.5, 80, "flat", "casino", 1],
      [-12, 86.5, "gain", "savings", 5], [-10.2, 88, "big", "casino", 2], [12.5, 99, "loss", "casino", 3], [10.8, 100, "gain", "bets", 1],
    ]) Table.pile(...p);
  }

  const scenes = $$("[data-cam]"), fiche = $(".fiche");
  const camera = (s) => {
    const [x, z, dist, pitch, yaw, sx, sy] = (petit() ? s.dataset.camm : s.dataset.cam).split(",").map(Number);
    return { x, z, dist, pitch, yaw, sx, sy, dim: s.matches(".hero, .essai, .limite") ? 1 : 0.74 };
  };
  let reperes = [], haut = [];
  function mesure() {
    reperes = scenes.map((s) => {
      const b = s.getBoundingClientRect(), t = b.top + scrollY, demi = Math.min(b.height, innerHeight) / 2;
      return { a: t + demi, b: t + Math.max(b.height - innerHeight / 2, demi), c: camera(s) };
    });
    haut = cases.map((c) => c.but.offsetTop);
    haut.push($("#installer").offsetTop);
    defile();
  }
  function defile() {
    const y = scrollY, m = y + innerHeight / 2;
    const lu = y + innerHeight * 0.45;
    for (const c of cases) {
      const v = (lu - haut[c.k]) / (haut[c.k + 1] - haut[c.k]), p = Math.max(0, Math.min(1, v));
      if (p === c.p) continue;
      c.p = p;
      c.a.style.setProperty("--p", p.toFixed(3));
      c.a.classList.toggle("ici", v >= 0 && v < 1);
      c.a.classList.toggle("lu", v >= 1);
    }
    if (!trois || !reperes.length) return;
    const i = Math.max(0, reperes.findLastIndex((r) => m >= r.a)), p = reperes[i], q = reperes[i + 1];
    let c = { ...p.c };
    if (q) {
      let t = Math.max(0, Math.min(1, (m - p.b) / Math.max(1, q.a - p.b)));
      t = Math.max(0, Math.min(1, (t - 0.12) / 0.76));
      t = t * t * (3 - 2 * t);
      for (const k in c) c[k] += (q.c[k] - c[k]) * t;
    }
    // Sur un écran plus étroit, la caméra recule pour garder la même largeur de table
    const asp = innerWidth / innerHeight, ref = petit() ? 0.5 : 1.5;
    if (asp < ref) c.dist *= (ref / asp) ** 0.9;
    Table.camera(c);
    if (!fiche.hidden && y > innerHeight * 1.8) survol(null);
  }

  // Survol d'une pile : la fiche du jour
  const survol = (x, y) => {
    if (trois) document.body.style.cursor = Table.hoverAt(x, y) ? "pointer" : "";
  };
  if (trois) {
    Table.onHover((s) => {
      fiche.hidden = !s;
      if (!s) return;
      const d = s.data, cle = `${d.day} ${d.won} ${d.lost} ${d.kind}`;
      if (fiche.dataset.jour !== cle) {
        fiche.dataset.jour = cle;
        $("b", fiche).textContent = `${T.dayName(d.day)}, ${T.kinds[d.kind].toLowerCase()}`;
        $("strong", fiche).textContent = argent(d.net);
        $("strong", fiche).className = ton(d.net);
        $("span", fiche).textContent = T.wonLost(argent(d.won, false), argent(d.lost, false));
      }
      const [x, y] = Table.above(s), w = fiche.offsetWidth, l = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2));
      fiche.style.transform = `translate(${l}px, ${Math.max(72, y - fiche.offsetHeight)}px)`;
    });
    const libre = (e) => scrollY < innerHeight * 1.8 && !e.target.closest?.("a, button, input, form, .ecran, .tirage, .fichier, .cartes, header, footer");
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      Table.mouse(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
      libre(e) ? survol(e.clientX, e.clientY) : survol(null);
    }, { passive: true });
    // Au doigt : un appui court, pas un défilement
    let appui = null;
    addEventListener("pointerdown", (e) => (appui = [e.clientX, e.clientY]), { passive: true });
    addEventListener("pointerup", (e) => {
      if (appui && libre(e) && Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) < 10) survol(e.clientX, e.clientY);
      appui = null;
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && survol(null));
  }

  // L'essai : remplir la case du 30
  const form = $(".mini"), retour = $(".retour"), K = ["casino", "bets", "trading", "savings"];
  let activite = "casino";
  $(".choix").innerHTML = K.map((k, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${jeton(k, 32)}<span>${T.kinds[k]}</span></button>`).join("");
  groupe($(".choix"), "aria-checked", (i) => (activite = K[i]));
  const montant = (s) => {
    s = s.replace(/[\s  €]/g, "").replace(",", ".");
    if (!s) return 0;
    return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) < 1e7 ? Number(s) : null;
  };
  let mois = MOIS.reduce((s, m) => s + m[2] - m[3], 0), mien = 0;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const w = montant(form.won.value), l = montant(form.lost.value);
    if (w === null || l === null || (!w && !l)) {
      retour.className = "retour loss";
      retour.textContent = w === null || l === null ? T.badNum : T.needOne;
      form.animate([0, -7, 6, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), 380);
      (l === null && w !== null ? form.lost : form.won).focus();
      return;
    }
    const net = Math.round((w - l) * 100) / 100;
    mois = Math.round((mois - mien + net) * 100) / 100;
    mien = net;
    if (trois) Table.note(30, activite, w, l);
    retour.className = `retour ${ton(net)}`;
    retour.textContent = T.done(argent(net), argent(mois));
    if (petit()) document.activeElement.blur();
  });

  // La limite : la pile rouge monte avec le curseur
  const jauge = $(".jauge"), curseur = $("input", jauge);
  const limite = () => {
    const v = Number(curseur.value), p = v / 500, etat = T.limS[p >= 1 ? 2 : p >= 0.8 ? 1 : 0], dit = T.limOf(argent(v, false), argent(500, false));
    jauge.classList.toggle("plein", p >= 1);
    jauge.classList.toggle("pres", p >= 0.8 && p < 1);
    curseur.style.setProperty("--p", `${p * 100}%`);
    if ($("b", jauge).textContent !== etat) $("b", jauge).textContent = etat;
    $("output", jauge).textContent = dit;
    curseur.setAttribute("aria-valuetext", dit);
    if (tour) Table.grow(tour, Math.round(v / 25));
  };
  curseur.addEventListener("input", limite);
  limite();

  addEventListener("scroll", defile, { passive: true });
  addEventListener("resize", mesure);
  new ResizeObserver(mesure).observe($("main"));
  mesure();
  Promise.all([document.fonts.load('900 60px "Big Shoulders"', "TAPIS"), document.fonts.load('700 20px "Big Shoulders"', "é")]).finally(() => {
    if (trois) Table.go();
    document.documentElement.classList.add("prete");
  });
})();
