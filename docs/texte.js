// Tous les textes du site, en français et en anglais. La langue suit le navigateur.
const V = "0.4.0";
const FR = navigator.languages.some((l) => l.toLowerCase().startsWith("fr"));
const MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
const nb = (n, d = 0) => new Intl.NumberFormat(FR ? "fr-FR" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n).replace(/\u202f/g, "\u00a0");
const argent = (n, signe = true) => {
  const d = Number.isInteger(n) ? 0 : 2, s = n < 0 ? "−" : signe && n > 0 ? "+" : "";
  return FR ? `${s}${nb(Math.abs(n), d)}\u00a0€` : `${s}€${nb(Math.abs(n), d)}`;
};

const T = FR ? {
  desc: "Tapis, l'appli Windows gratuite pour noter chaque jour ce que tu gagnes et ce que tu perds : casino, paris sportifs, memecoins, épargne. Tout reste sur ton PC.",
  skip: "Aller au contenu", home: "Accueil", nav: ["Essayer", "L'appli", "Ta limite", "Partager", "Tes données"], navGet: "Télécharger",
  dl: (n) => (n < 2 ? "téléchargement" : "téléchargements"),
  arc: "Note chaque jour ce que tu gagnes et ce que tu perds", month: "Juin, exemple",
  days: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
  alt: "Une table de casino vue de haut. Le mois de juin est imprimé sur le tapis, et chaque jour porte une pile de jetons : verte pour un jour gagnant, rouge pour un jour perdant, dorée pour un gros win.",
  get: "Télécharger Tapis", getMeta: "Gratuit, Windows 10 et 11, 3,3 Mo",
  send: "Envoyer le lien à mon PC", sendMeta: "Tapis s'installe sur Windows", sent: "Lien copié",
  hint: MOBILE ? "Touche une pile pour voir la journée." : "Passe la souris sur une pile pour voir la journée.",
  kinds: { casino: "Casino", bets: "Paris sportifs", trading: "Memecoins", savings: "Épargne", custom: "Autre" },
  tones: { gain: "Jour gagnant", loss: "Jour perdant", flat: "Jour neutre", big: "Gros win" },
  dayName: (d) => `${d === 1 ? "1er" : d} juin`, wonLost: (w, l) => `${w} gagnés, ${l} perdus`,
  tryH: "La case du 30 juin est vide, remplis-la",
  tryP: "Dans Tapis, ces trois touches ouvrent la même petite fenêtre par-dessus ce que tu fais. Tu tapes deux montants et tu retournes à ta partie.",
  quick: "Noter aujourd'hui", won: "Gagné", lost: "Perdu", kind: "Activité", add: "Ajouter",
  needOne: "Mets au moins un montant.", badNum: "Écris un montant, par exemple 45,50.",
  done: (n, t) => `${n} noté, le mois passe à ${t}`,
  remind: "Si tu n'as rien noté le soir, un rappel Windows peut te le dire à l'heure que tu veux.",
  appH: "Un coup d'œil et tu sais où en est ton mois",
  tabs: [
    ["Calendrier", "Vert, rouge ou jaune selon le résultat du jour. Un gros win passe en doré, à partir du montant que tu choisis."],
    ["Année", "Les douze mois sur un écran, pour voir quand ça tourne."],
    ["Évolution", "La courbe, ton solde si tu notes ta mise de départ, et ce que chaque plateforme te rapporte ou te coûte."],
  ],
  altShots: ["Le calendrier de juin dans Tapis, avec le net de chaque jour", "Les douze mois de l'année dans Tapis", "La courbe du net cumulé et le solde dans Tapis"],
  kindsP: "Un portfolio par activité, chacun dans sa devise : euro, dollar, SOL ou une autre. « Tout » les additionne.",
  limH: "Fixe ta limite avant de jouer",
  limP: "Choisis la perte que tu acceptes par mois. Tapis te prévient à 80 %, puis quand tu l'atteins. Il ne bloque rien : c'est toi qui décides de t'arrêter. Dans l'Aide, tu vois tes jours de jeu, tes pertes en heures de travail et qui appeler si ça déborde.",
  limL: "Perdu ce mois-ci", limOf: (a, b) => `${a} sur ${b}`,
  limS: ["Limite de perte du mois", "Tu approches de ta limite", "Limite du mois atteinte"],
  help: `Si le jeu te pèse, Joueurs Info Service répond tous les jours au <a href="tel:+33974751313">09 74 75 13 13</a>, ou sur <a href="https://www.joueurs-info-service.fr">joueurs-info-service.fr</a>.`,
  shareH: "Montre ton mois sans montrer ton argent",
  shareP: "Tapis fabrique l'image, tu la colles dans Discord ou où tu veux. Le pseudo n'y est que si tu le coches.",
  shareOpt: ["Montants", "En %", "Cachés"], shareAlt: "Image du mois de juin faite par Tapis",
  safeH: "Ton argent ne regarde que toi",
  safeP: "Tout est écrit dans un fichier chiffré, sur ton PC. Sans ton mot de passe, voilà ce qu'on y trouve.",
  safeOff: "Sans le mot de passe", safeOn: "Avec le mot de passe",
  facts: [
    ["Mot de passe oublié", "À la création du compte, Tapis te donne une clé de secours. C'est le seul autre moyen d'entrer : note-la ailleurs que sur ce PC."],
    ["Rien de ton compte n'est envoyé", "Pas de serveur, pas d'inscription, pas de statistiques. Tapis va seulement voir si une nouvelle version est sortie, et chercher les cours publics sur Coinbase quand tu utilises une autre devise que l'euro."],
    ["Une copie de secours", "La version précédente de ton fichier est gardée à côté, au cas où une sauvegarde serait coupée."],
  ],
  getH: "Installe Tapis",
  steps: [
    ["Lance le fichier", "Pas besoin des droits administrateur, Tapis s'installe juste pour toi."],
    ["Windows s'inquiète", "L'appli n'est pas signée, un certificat coûte cher. Clique sur « Informations complémentaires », puis « Exécuter quand même »."],
    ["Crée ton compte", "Un pseudo, un mot de passe, et la clé de secours à mettre de côté. Le compte n'existe que sur ton PC."],
  ],
  ver: `Version ${V}`,
  foot: "Tes gains et tes pertes, jour par jour, sur ton PC.",
  f: { gh: "GitHub", get: "Télécharger", ver: "Versions", lic: "Licence", cred: "Crédits", ment: "Mentions légales", conf: "Confidentialité", cond: "Conditions d'utilisation" },
} : {
  desc: "Tapis is a free Windows app to log what you win and lose every day: casino, sports bets, memecoins, savings. Everything stays on your PC.",
  skip: "Skip to content", home: "Home", nav: ["Try it", "The app", "Your limit", "Share", "Your data"], navGet: "Download",
  dl: (n) => (n === 1 ? "download" : "downloads"),
  arc: "Log what you win and what you lose, every day", month: "June, example",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  alt: "A casino table seen from above. The month of June is printed on the felt and each day holds a stack of chips: green for a winning day, red for a losing day, gold for a big win.",
  get: "Download Tapis", getMeta: "Free, Windows 10 and 11, 3.3 MB",
  send: "Send the link to my PC", sendMeta: "Tapis runs on Windows", sent: "Link copied",
  hint: MOBILE ? "Tap a stack to see that day." : "Hover a stack to see that day.",
  kinds: { casino: "Casino", bets: "Sports bets", trading: "Memecoins", savings: "Savings", custom: "Other" },
  tones: { gain: "Winning day", loss: "Losing day", flat: "Break-even day", big: "Big win" },
  dayName: (d) => `${d} June`, wonLost: (w, l) => `${w} won, ${l} lost`,
  tryH: "30 June is still empty, fill it in",
  tryP: "In Tapis, these three keys open the same small window on top of whatever you're doing. Type two amounts and get back to your game.",
  quick: "Log today", won: "Won", lost: "Lost", kind: "Activity", add: "Add",
  needOne: "Enter at least one amount.", badNum: "Enter an amount, like 45.50.",
  done: (n, t) => `${n} logged, the month is now at ${t}`,
  remind: "If you haven't logged anything by evening, a Windows reminder can tell you, at the time you pick.",
  appH: "One look and you know how your month is going",
  tabs: [
    ["Calendar", "Green, red or yellow depending on the day. A big win turns gold, from the amount you choose."],
    ["Year", "All twelve months on one screen, so you can spot your good and bad stretches."],
    ["Trend", "The curve, your balance if you enter what you started with, and what each platform earns or costs you."],
  ],
  altShots: ["June's calendar in Tapis, with the net result of each day", "The twelve months of the year in Tapis", "The running net curve and balance in Tapis"],
  kindsP: "One portfolio per activity, each in its own currency: euro, dollar, SOL or another. “Tout” (All) adds them up.",
  limH: "Set your limit before you play",
  limP: "Pick the loss you can live with each month. Tapis warns you at 80%, then when you reach it. It doesn't block anything: stopping is your call. The Help page shows how often you play, your losses in hours of work, and who to call if it gets out of hand.",
  limL: "Lost this month", limOf: (a, b) => `${a} of ${b}`,
  limS: ["Monthly loss limit", "You're getting close to your limit", "Monthly limit reached"],
  help: `If gambling is weighing on you, in the UK <a href="https://www.gamcare.org.uk">GamCare</a> is free to call on <a href="tel:+448088020133">0808 8020 133</a>.`,
  shareH: "Show your month without showing your money",
  shareP: "Tapis makes the picture, you paste it in Discord or anywhere else. Your username is only on it if you tick the box.",
  shareOpt: ["Amounts", "In %", "Hidden"], shareAlt: "Picture of June made by Tapis",
  safeH: "Your money is nobody else's business",
  safeP: "Everything is written to an encrypted file on your PC. Without your password, this is all anyone finds in it.",
  safeOff: "Without the password", safeOn: "With the password",
  facts: [
    ["Forgot your password", "When you create your account, Tapis gives you a recovery key. It's the only other way in, so keep it somewhere other than this PC."],
    ["Nothing from your account is sent", "No server, no sign-up, no analytics. Tapis only checks whether a new version is out, and fetches public rates from Coinbase when you use a currency other than the euro."],
    ["A backup copy", "The version before your last change is kept next to the file, in case a save gets cut off."],
  ],
  getH: "Install Tapis",
  steps: [
    ["Run the file", "No admin rights needed, Tapis installs just for you."],
    ["Windows gets worried", "The app isn't signed, certificates are expensive. Click “More info”, then “Run anyway”."],
    ["Create your account", "A username, a password, and a recovery key to put aside. The account only exists on your PC."],
  ],
  ver: `Version ${V}, the app itself is in French for now`,
  foot: "Your wins and losses, day by day, on your PC.",
  f: { gh: "GitHub", get: "Download", ver: "Versions", lic: "License", cred: "Credits", ment: "Legal notice", conf: "Privacy", cond: "Terms of use" },
};
// Espaces insécables du français, pour ne jamais commencer une ligne par « % » ou « : »
const colle = (v) => {
  if (typeof v === "string") return v.replace(/ ([%:;?!»€])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
  if (v && typeof v === "object") for (const k of Object.keys(v)) v[k] = colle(v[k]);
  return v;
};
if (FR) colle(T);

// Le fichier de la dernière version publiée sur GitHub, c'est lui que le compteur compte
const FICHIER = "https://github.com/zero1fi/tapis/releases/latest/download/Tapis-setup.exe";
document.documentElement.lang = FR ? "fr" : "en";
if (!document.body.dataset.page) document.querySelector('meta[name="description"]').content = T.desc;
const lire = (k) => k.split(".").reduce((o, p) => o?.[p], T);
for (const el of document.querySelectorAll("[data-t]")) el.textContent = lire(el.dataset.t);
for (const el of document.querySelectorAll("[data-h]")) el.innerHTML = lire(el.dataset.h);
for (const el of document.querySelectorAll("[data-a]")) {
  const v = lire(el.dataset.a);
  el.tagName === "IMG" ? (el.alt = v) : el.setAttribute("aria-label", v);
}
document.querySelector("[data-pied]").innerHTML = `
  <div class="pied">
    <div class="pied-logo"><a class="logo" href="./"><img src="favicon.svg" alt="" width="36" height="36"><span>Tapis</span></a><p>${T.foot}</p></div>
    <nav aria-label="${FR ? "Bas de page" : "Footer"}">
      <ul><li><a href="https://github.com/zero1fi/tapis">${T.f.gh}</a></li><li><a href="./#installer">${T.f.get}</a></li><li><a href="versions.html">${T.f.ver}</a></li><li><a href="licence.html">${T.f.lic}</a></li><li><a href="credits.html">${T.f.cred}</a></li></ul>
      <ul><li><a href="mentions.html">${T.f.ment}</a></li><li><a href="confidentialite.html">${T.f.conf}</a></li><li><a href="conditions.html">${T.f.cond}</a></li></ul>
    </nav>
  </div>
  <p class="geant" aria-hidden="true">TAPIS</p>`;
