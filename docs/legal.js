// Les pages légales, en français et en anglais. Chaque page : un titre, puis des sections [titre, paragraphes].
(() => {
  // À changer si le site est hébergé ailleurs que sur GitHub Pages
  const HOST = { nom: "GitHub Pages", adresse: "GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, " + (FR ? "États-Unis" : "USA") };
  const moi = `<a href="https://github.com/zero1fi/tapis/issues">${FR ? "les tickets GitHub du projet" : "the project's GitHub issues"}</a>`;
  const MIT = `MIT License

Copyright (c) 2026 zero

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

  // Ce qui a été fait par d'autres, avec sa licence
  const pieces = [
    ["Tauri", "https://tauri.app", "Tauri Programme", "MIT / Apache-2.0", FR ? "la fenêtre de l'appli et l'installateur" : "the app window and installer"],
    ["React", "https://react.dev", "Meta Platforms", "MIT", FR ? "les écrans de l'appli" : "the app's screens"],
    ["chacha20poly1305", "https://github.com/RustCrypto/AEADs", "RustCrypto", "MIT / Apache-2.0", FR ? "le chiffrement du fichier" : "encrypting the file"],
    ["argon2", "https://github.com/RustCrypto/password-hashes", "RustCrypto", "MIT / Apache-2.0", FR ? "la protection du mot de passe" : "protecting the password"],
    ["serde", "https://serde.rs", "David Tolnay, Erick Tryzelaar", "MIT / Apache-2.0", FR ? "la lecture et l'écriture des données" : "reading and writing data"],
    ["chrono", "https://github.com/chronotope/chrono", "Kang Seonghoon", "MIT / Apache-2.0", FR ? "l'heure du rappel" : "the reminder's time"],
    ["minisign-verify", "https://github.com/jedisct1/rust-minisign-verify", "Frank Denis", "MIT", FR ? "la signature des mises à jour" : "signing the updates"],
    ["Big Shoulders", "https://github.com/xotypeco/big_shoulders", "The Big Shoulders Project Authors", "OFL-1.1", FR ? "la police des titres et des chiffres" : "headings and figures"],
    ["Hanken Grotesk", "https://github.com/marcologous/hanken-grotesk", "The Hanken Grotesk Project Authors", "OFL-1.1", FR ? "la police des textes" : "body text"],
  ];
  const liste = `<ul>${pieces.map(([n, u, a, l, w]) => `<li><span><a href="${u}">${n}</a>, ${a}, ${l}. <em>${w[0].toUpperCase() + w.slice(1)}.</em></span></li>`).join("")}</ul>`;
  const puces = (l) => `<ul>${l.map((x) => `<li><span>${x}</span></li>`).join("")}</ul>`;

  const PAGES = FR ? {
    mentions: ["Mentions légales", [
      ["Éditeur", ["Zero, particulier.", "Directeur de la publication : Zero."]],
      ["Hébergement", [`${HOST.nom} : ${HOST.adresse}.`]],
      ["Contact", [`Pour un bug, une idée ou une question : ${moi}. Ils sont publics, n'y mets rien de personnel.`]],
      ["Propriété intellectuelle", ['Tapis est sous <a href="licence.html">licence MIT</a>. Ce qui a été fait par d\'autres garde sa licence, la liste est dans les <a href="credits.html">crédits</a>.', "Les captures montrent la vraie appli avec un mois inventé. Les marques citées (Stake, Winamax, Axiom et les autres) appartiennent à leurs propriétaires, Tapis n'a aucun lien avec elles."]],
    ]],
    confidentialite: ["Confidentialité", [
      ["En bref", ["Pas de serveur, pas d'inscription en ligne, pas de publicité, pas de statistiques, pas de cookie. Ce que tu écris dans Tapis reste sur ton PC."]],
      ["Ce que l'appli enregistre", ["Tout est dans <code>%LOCALAPPDATA%\\fr.zero1fi.tapis</code> :", puces([
        "un fichier chiffré par compte, dans <code>comptes</code>, avec tes portfolios, tes montants, tes notes, tes réglages et, si tu l'indiques dans l'Aide, ce que tu gagnes de l'heure ;",
        "une copie <code>.bak</code> de sa version précédente, chiffrée aussi ;",
        "<code>reglages.json</code>, en clair : le raccourci, l'heure du rappel, le dernier jour noté et le choix pour les mises à jour, jamais un montant ;",
        "le cache de WebView2, le composant de Windows qui affiche les fenêtres.",
      ]), "Ton pseudo sert de nom au fichier de ton compte : quelqu'un qui utilise ta session Windows peut donc le voir. Si tu coches « Lancer Tapis avec Windows », une entrée de démarrage est ajoutée."]],
      ["Mot de passe et clé de secours", ["Ils ne sont enregistrés nulle part. Si tu perds les deux, personne ne peut rouvrir ton compte, moi non plus."]],
      ["Les connexions à internet", ["Au lancement puis toutes les six heures, Tapis demande à GitHub si une nouvelle version est sortie, et la télécharge seulement si tu dis oui. GitHub voit ton adresse IP, aucune donnée de ton compte. Ça se coupe dans Réglages.", "Quand tu utilises une autre devise que l'euro, Tapis demande les cours publics à <code>api.coinbase.com</code>. Coinbase voit alors ton adresse IP, comme n'importe quel site, mais aucun de tes montants."]],
      ["Le site", ["Des pages fixes, sans formulaire envoyé et sans rien garder dans ton navigateur. Ce que tu tapes dans la case du 30 juin ne quitte pas la page. Les polices viennent du site lui-même.", "Le compteur de téléchargements vient de GitHub : ton navigateur le demande à <code>api.github.com</code>, qui voit ton adresse IP. GitHub donne un total, jamais qui a téléchargé.", `L'hébergeur, ${HOST.nom}, peut garder des journaux techniques, dont l'adresse IP, pour protéger son service.`]],
      ["Tout effacer", ["Un compte se supprime dans Réglages. À la désinstallation, coche la suppression des données pour enlever le reste."]],
      ["Tes droits", [`Je n'ai aucune donnée sur toi, donc rien à te rendre ni à effacer. Pour une question : ${moi}. Tu peux aussi saisir la <a href="https://www.cnil.fr">CNIL</a>.`]],
    ]],
    conditions: ["Conditions d'utilisation", [
      ["Ce que fait Tapis", ["Tapis est un carnet : tu y notes des montants, il fait les comptes. On ne peut ni jouer, ni parier, ni acheter avec, et il n'est relié à aucun casino, aucune banque et aucun portefeuille."]],
      ["Gratuit et sans garantie", ["L'appli est fournie telle quelle. Les calculs sont testés, mais vérifie les chiffres qui comptent pour toi. Ne t'en sers pas comme seule preuve pour tes impôts."]],
      ["Pas un conseil", ["Rien dans Tapis ni sur ce site n'est un conseil pour jouer, parier ou investir."]],
      ["Tes données", ["Elles sont sur ton PC, donc à toi de garder ton mot de passe, ta clé de secours et une sauvegarde de tes fichiers."]],
      ["Jeu responsable", ["Les jeux d'argent sont interdits aux mineurs. " + T.help]],
      ["Droit applicable", ["Ces conditions suivent le droit français."]],
    ]],
    licence: ["Licence", [["Tapis", [`<pre>${MIT}</pre>`]]]],
    credits: ["Crédits", [["Fait par d'autres", [liste]], ["Le reste", ["Le logo, les icônes et la table en 3D ont été dessinés pour Tapis. Les cours des devises viennent de Coinbase."]]]],
    versions: ["Versions", [
      ["0.4.0, décembre 2026", [puces(["une page Aide : tes jours de jeu, les signes à surveiller et des numéros pour parler à quelqu'un", "un conseil quand tu notes une perte au casino ou aux paris", "tes pertes traduites en heures de travail", "les couleurs du calendrier expliquées, avec un exemple"]), `<a href="${FICHIER}">Télécharger la version ${V}</a>`]],
      ["0.3.0, décembre 2026", ["Tapis te prévient quand une nouvelle version sort, et l'installe en un clic."]],
      ["0.2.0, décembre 2026", [puces(["un accueil avec le mois, la semaine et le solde", "l'année entière sur un écran", "les plateformes et les étiquettes", "une image du mois à partager", "la saisie rapide avec Ctrl+Alt+N et le rappel du soir"])]],
      ["0.1.0, décembre 2026", ["La première : comptes chiffrés, calendrier, courbes, portfolios dans plusieurs devises et limite de perte."]],
      ["Mettre à jour", ["À partir de la 0.3.0, une fenêtre s'ouvre dans Tapis quand une version sort. Clique sur « Mettre à jour », tes comptes restent en place.", "Avec la 0.1.0 ou la 0.2.0, télécharge la dernière version ici et lance l'installateur une fois."]],
    ]],
  } : {
    mentions: ["Legal notice", [
      ["Publisher", ["Zero, private individual.", "Publication director: Zero."]],
      ["Hosting", [`${HOST.nom}: ${HOST.adresse}.`]],
      ["Contact", [`For a bug, an idea or a question: ${moi}. They are public, so keep personal details out.`]],
      ["Intellectual property", ['Tapis is under the <a href="licence.html">MIT License</a>. Parts made by others keep their own license, listed in the <a href="credits.html">credits</a>.', "Screenshots show the real app with a made-up month. The brands mentioned (Stake, Winamax, Axiom and others) belong to their owners, Tapis has no link with them."]],
    ]],
    confidentialite: ["Privacy", [
      ["In short", ["No server, no online sign-up, no ads, no analytics, no cookies. What you write in Tapis stays on your PC."]],
      ["What the app saves", ["Everything is in <code>%LOCALAPPDATA%\\fr.zero1fi.tapis</code>:", puces([
        "one encrypted file per account, in <code>comptes</code>, with your portfolios, amounts, notes, settings and, if you enter it in Help, your hourly pay;",
        "a <code>.bak</code> copy of its previous version, encrypted too;",
        "<code>reglages.json</code>, in plain text: the shortcut, the reminder time, the last day you logged and your choice about updates, never an amount;",
        "the cache of WebView2, the Windows component that draws the windows.",
      ]), "Your username is the name of your account's file, so someone using your Windows session can see it. If you tick “Lancer Tapis avec Windows”, a startup entry is added."]],
      ["Password and recovery key", ["They aren't stored anywhere. If you lose both, nobody can reopen your account, me included."]],
      ["Internet connections", ["At launch and then every six hours, Tapis asks GitHub whether a new version is out, and only downloads it if you say yes. GitHub sees your IP address, and nothing from your account. You can turn this off in the settings.", "When you use a currency other than the euro, Tapis asks <code>api.coinbase.com</code> for public rates. Coinbase then sees your IP address, like any website would, but none of your amounts."]],
      ["The site", ["Static pages, no form is ever sent and nothing is kept in your browser. What you type in the 30 June box doesn't leave the page. Fonts come from the site itself.", "The download counter comes from GitHub: your browser asks <code>api.github.com</code>, which sees your IP address. GitHub gives a total, never who downloaded.", `The host, ${HOST.nom}, may keep technical logs, including IP addresses, to protect its service.`]],
      ["Deleting everything", ["You can delete an account in the settings. When uninstalling, tick the box that removes app data to clear the rest."]],
      ["Your rights", [`I hold no data about you, so there's nothing to hand over or delete. For a question: ${moi}. You can also contact your data protection authority.`]],
    ]],
    conditions: ["Terms of use", [
      ["What Tapis does", ["Tapis is a notebook: you write down amounts, it does the maths. You can't gamble, bet or buy with it, and it isn't connected to any casino, bank or wallet."]],
      ["Free, no warranty", ["The app is provided as is. The calculations are tested, but double-check the figures that matter to you. Don't use it as your only evidence for taxes."]],
      ["Not advice", ["Nothing in Tapis or on this site is advice to gamble, bet or invest."]],
      ["Your data", ["It's on your PC, so keeping your password, your recovery key and a backup of your files is up to you."]],
      ["Gambling responsibly", ["Gambling is not for minors. " + T.help]],
      ["Governing law", ["These terms follow French law."]],
    ]],
    licence: ["License", [["Tapis", [`<pre>${MIT}</pre>`]]]],
    credits: ["Credits", [["Made by others", [liste]], ["Everything else", ["The logo, the icons and the 3D table were drawn for Tapis. Currency rates come from Coinbase."]]]],
    versions: ["Versions", [
      ["0.4.0, December 2026", [puces(["a Help page: how often you play, warning signs, and numbers to talk to someone", "a tip when you log a casino or betting loss", "your losses shown in hours of work", "the calendar colours explained, with an example"]), `<a href="${FICHIER}">Download version ${V}</a>`]],
      ["0.3.0, December 2026", ["Tapis tells you when a new version is out, and installs it in one click."]],
      ["0.2.0, December 2026", [puces(["a home screen with the month, the week and the balance", "the whole year on one screen", "platforms and tags", "a picture of the month to share", "quick entry with Ctrl+Alt+N and the evening reminder"])]],
      ["0.1.0, December 2026", ["The first one: encrypted accounts, calendar, charts, portfolios in several currencies and a loss limit."]],
      ["Updating", ["From 0.3.0 on, a window opens in Tapis when a version is out. Click “Mettre à jour” and your accounts stay in place.", "On 0.1.0 or 0.2.0, download the latest version here and run the installer once."]],
    ]],
  };

  // Une description par page, pour les moteurs de recherche et les liens partagés
  const DESC = FR ? {
    mentions: "Qui publie Tapis, qui héberge le site et comment me joindre.",
    confidentialite: "Ce que Tapis enregistre sur ton PC, ses seules connexions à internet et comment tout effacer.",
    conditions: "Les règles d'utilisation de Tapis : un carnet gratuit, sans garantie, qui ne permet pas de jouer.",
    licence: "Tapis est sous licence MIT : le texte complet.",
    credits: "Les bibliothèques et les polices utilisées par Tapis, avec leur licence.",
    versions: "Ce qui a changé dans chaque version de Tapis, et comment mettre à jour.",
  } : {
    mentions: "Who publishes Tapis, who hosts the site and how to reach me.",
    confidentialite: "What Tapis saves on your PC, the only times it goes online, and how to delete everything.",
    conditions: "The terms for using Tapis: a free notebook, no warranty, and no way to gamble with it.",
    licence: "Tapis is under the MIT License: the full text.",
    credits: "The libraries and fonts Tapis uses, with their licenses.",
    versions: "What changed in each version of Tapis, and how to update.",
  };
  const page = document.body.dataset.page;
  const [titre, sections] = PAGES[page];
  const bloc = (p) => (/^<(ul|pre)/.test(p) ? p : `<p>${p}</p>`);
  const jour = page === "confidentialite" ? 13 : 12;
  document.title = `Tapis, ${titre.toLowerCase()}`;
  document.querySelector('meta[name="description"]').content = DESC[page];
  document.querySelector(".page h1").textContent = titre;
  document.querySelector(".loi").innerHTML = sections.map(([h, ps]) => `<h2>${h}</h2>${ps.map(bloc).join("")}`).join("") + `<p class="date">${FR ? `Mis à jour le ${jour} décembre 2026` : `Last updated ${jour} December 2026`}</p>`;
})();
