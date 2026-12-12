<div align="center">

<a href="https://zero1fi.github.io/tapis/"><img src=".github/assets/banner.svg" width="100%" alt="TAPIS : ce que tu gagnes, ce que tu perds. Appli Windows gratuite, données chiffrées." /></a>

[![Télécharger](https://img.shields.io/badge/télécharger-Windows_10_et_11-d3141c?style=for-the-badge&labelColor=0d0b0c&logo=windows&logoColor=ebe5d8)](https://zero1fi.github.io/tapis/telecharger/Tapis-setup.exe)
[![Site](https://img.shields.io/badge/le_site-zero1fi.github.io%2Ftapis-ebe5d8?style=for-the-badge&labelColor=0d0b0c)](https://zero1fi.github.io/tapis/)
[![Chiffré](https://img.shields.io/badge/données-chiffrées-ebe5d8?style=for-the-badge&labelColor=0d0b0c)](#第六話--ton-argent-ne-regarde-que-toi)
[![MIT](https://img.shields.io/badge/licence-MIT-ebe5d8?style=for-the-badge&labelColor=0d0b0c)](LICENSE)

**[⬇ Télécharger Tapis](https://zero1fi.github.io/tapis/telecharger/Tapis-setup.exe)** &nbsp;&nbsp;┃&nbsp;&nbsp; [Le site](https://zero1fi.github.io/tapis/) &nbsp;&nbsp;┃&nbsp;&nbsp; [Installer](#第七話--installer) &nbsp;&nbsp;┃&nbsp;&nbsp; [Notes techniques](#第八話--notes-techniques)

<br />

<a href="https://zero1fi.github.io/tapis/"><img src="docs/img/partage.jpg" width="820" alt="Une table de casino vue de haut : le mois de juin imprimé sur le tapis, une pile de jetons par jour, verte, rouge ou dorée." /></a>

</div>

<br />

> [!TIP]
> **Note chaque jour ce que tu gagnes et ce que tu perds : casino, paris sportifs, memecoins, épargne.**
> Appli Windows gratuite, 2,4 Mo. Tout reste sur ton PC, dans un fichier chiffré.

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第一話 — Noter, en deux secondes

<kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>N</kbd> ouvre une petite fenêtre par-dessus ce que tu fais. Tu tapes ce que tu as gagné et ce que tu as perdu, et tu retournes à ta partie.

Si tu n'as rien noté le soir, un rappel Windows peut te le dire, à l'heure que tu veux.

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第二話 — Un coup d'œil, et tu sais où en est ton mois

<p align="center"><img src="docs/img/mois.webp" width="100%" alt="Le calendrier de juin dans Tapis, avec le net de chaque jour." /><br /><sub><b>Le mois</b> : vert, rouge ou jaune selon le jour. Un gros win passe en doré, à partir du montant que tu choisis.</sub></p>

<table>
  <tr>
    <td width="50%"><img src="docs/img/annee.webp" width="100%" alt="Les douze mois de l'année dans Tapis." /></td>
    <td width="50%"><img src="docs/img/evolution.webp" width="100%" alt="La courbe du net cumulé et le solde dans Tapis." /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>L'année</b> : les douze mois sur un écran, pour voir quand ça tourne</sub></td>
    <td align="center"><sub><b>L'évolution</b> : la courbe, ton solde, et ce que chaque plateforme te rapporte ou te coûte</sub></td>
  </tr>
</table>

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第三話 — Un portfolio par activité

Casino, paris sportifs, trading, épargne : chaque activité a son portfolio, dans sa devise (euro, dollar, SOL ou une autre). **Tout** les additionne. Tu peux ajouter la mise, la plateforme, des étiquettes et une note à chaque journée.

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第四話 — Fixe ta limite avant de jouer

Choisis la perte que tu acceptes par mois. Tapis te prévient à 80 %, puis quand tu l'atteins. Il ne bloque rien : c'est toi qui décides de t'arrêter.

> [!NOTE]
> Si le jeu te pèse, **Joueurs Info Service** répond tous les jours au [09 74 75 13 13](tel:+33974751313), ou sur [joueurs-info-service.fr](https://www.joueurs-info-service.fr).

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第五話 — Montre ton mois sans montrer ton argent

Tapis fait l'image, tu la colles dans Discord ou où tu veux. Montants, pourcentages ou rien du tout : tu choisis. Ton pseudo n'y est que si tu le coches.

<table>
  <tr>
    <td width="33%"><img src="docs/img/partage-montants.webp" width="100%" alt="Image du mois avec les montants." /></td>
    <td width="33%"><img src="docs/img/partage-pourcent.webp" width="100%" alt="Image du mois en pourcentages." /></td>
    <td width="33%"><img src="docs/img/partage-caches.webp" width="100%" alt="Image du mois avec les montants cachés." /></td>
  </tr>
  <tr>
    <td align="center"><sub>En euros</sub></td>
    <td align="center"><sub>En pourcentages</sub></td>
    <td align="center"><sub>Montants cachés</sub></td>
  </tr>
</table>

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第六話 — Ton argent ne regarde que toi

- **Un fichier chiffré par compte, sur ton PC** (XChaCha20-Poly1305). La clé est protégée par ton mot de passe et par une clé de secours (Argon2id).
- **La clé de secours** t'est donnée à la création du compte. Note-la ailleurs que sur ce PC : sans le mot de passe ni elle, les données sont perdues.
- **La version précédente** de ton fichier est gardée à côté, au cas où une sauvegarde serait coupée.
- **Pas de serveur, pas d'inscription, pas de statistiques.** Seule connexion : les cours publics de Coinbase, quand tu utilises une autre devise que l'euro.

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第七話 — Installer

1. Télécharge **[Tapis-setup.exe](https://zero1fi.github.io/tapis/telecharger/Tapis-setup.exe)** (Windows 10 et 11, 2,4 Mo) et ouvre-le. Pas besoin des droits administrateur : Tapis s'installe juste pour toi.
2. Si Windows affiche « Windows a protégé votre ordinateur », clique sur **Informations complémentaires**, puis **Exécuter quand même**. Il apparaît parce que l'appli n'est pas signée : un certificat coûte cher.
3. Crée ton compte : un pseudo, un mot de passe, et la clé de secours à mettre de côté. Le compte n'existe que sur ton PC.

L'appli est en français pour l'instant.

<p align="center"><img src=".github/assets/divider.svg" width="100%" alt="" /></p>

## 第八話 — Notes techniques

<sub>Pour lancer le projet chez toi ou comprendre comment il marche.</sub>

### Lancer

```
npm install
npm run dev      # application en développement
npm run build    # installateur dans src-tauri/target/release/bundle/nsis
npm test         # tests des calculs
npm run web      # interface seule dans un navigateur, données en mémoire
```

Il faut Node, Rust et les outils C++ de Visual Studio.
Les scripts appellent `node` directement parce que le `&` du nom de dossier casse les raccourcis npm sous Windows.

### Site

Le site est dans `docs/`, sans étape de construction : `npm run site` l'ouvre sur http://localhost:1438.
L'installateur proposé est `docs/telecharger/Tapis-setup.exe`. Après un `npm run build`, copie le nouveau à cet endroit et change `V` en haut de `docs/texte.js`.
L'hébergeur cité dans les mentions légales est `HOST`, en haut de `docs/legal.js`.

### Données

Un fichier par compte dans `%LOCALAPPDATA%\fr.zero1fi.tapis\comptes`, avec une copie `.bak` de la version précédente.
Le contenu est chiffré (XChaCha20-Poly1305). La clé de chiffrement est protégée par le mot de passe et par la clé de secours (Argon2id).
Sans l'un des deux, les données sont perdues.

Les réglages du raccourci et du rappel sont à part, en clair, dans `reglages.json` : ils servent aussi quand aucun compte n'est ouvert. On y trouve le dernier jour noté, jamais un montant.

Seule connexion réseau : les cours publics de Coinbase, quand une devise autre que l'euro est utilisée.

### Code

- `src-tauri/src/vault.rs` : comptes et chiffrement
- `src-tauri/src/desk.rs` : icône près de l'horloge, raccourci, mini-fenêtre, rappel
- `src/lib/calc.ts` : tous les calculs
- `src/ui` : les écrans

<p align="center"><a href="https://zero1fi.github.io/tapis/"><img src=".github/assets/end.svg" width="100%" alt="To be continued" /></a></p>

<div align="center">

<sub><b>TAPIS</b> ┃ gratuit, sous licence <a href="LICENSE">MIT</a>, fait par <a href="https://github.com/zero1fi">zero</a><br />Les autres chapitres : <a href="https://github.com/zero1fi/megapole">Mégapole</a> ┃ <a href="https://github.com/zero1fi/epure">Épure</a> ┃ <a href="https://github.com/zero1fi/aoze">Aoze</a> ┃ <a href="https://zero1fi.github.io/">le portfolio</a></sub>

</div>
