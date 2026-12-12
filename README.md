# Tapis

[![Le mois de juin posé en jetons sur une table](docs/img/partage.jpg)](https://zero1fi.github.io/tapis/)

**[Voir le site et télécharger](https://zero1fi.github.io/tapis/)**

Suivi des gains et pertes au jour le jour : casino, paris sportifs, trading, épargne ou autre.
Application Windows, sans serveur.

## Lancer

```
npm install
npm run dev      # application en développement
npm run build    # installateur dans src-tauri/target/release/bundle/nsis
npm test         # tests des calculs
npm run web      # interface seule dans un navigateur, données en mémoire
```

Il faut Node, Rust et les outils C++ de Visual Studio.
Les scripts appellent `node` directement parce que le `&` du nom de dossier casse les raccourcis npm sous Windows.

## Site

Le site est dans `docs/`, sans étape de construction : `npm run site` l'ouvre sur http://localhost:1438.
L'installateur proposé est `docs/telecharger/Tapis-setup.exe`. Après un `npm run build`, copie le nouveau à cet endroit et change `V` en haut de `docs/texte.js`.
L'hébergeur cité dans les mentions légales est `HOST`, en haut de `docs/legal.js`.

## Données

Un fichier par compte dans `%LOCALAPPDATA%\fr.zero1fi.tapis\comptes`, avec une copie `.bak` de la version précédente.
Le contenu est chiffré (XChaCha20-Poly1305). La clé de chiffrement est protégée par le mot de passe et par la clé de secours (Argon2id).
Sans l'un des deux, les données sont perdues.

Les réglages du raccourci et du rappel sont à part, en clair, dans `reglages.json` : ils servent aussi quand aucun compte n'est ouvert. On y trouve le dernier jour noté, jamais un montant.

Seule connexion réseau : les cours publics de Coinbase, quand une devise autre que l'euro est utilisée.

## Code

- `src-tauri/src/vault.rs` : comptes et chiffrement
- `src-tauri/src/desk.rs` : icône près de l'horloge, raccourci, mini-fenêtre, rappel
- `src/lib/calc.ts` : tous les calculs
- `src/ui` : les écrans
