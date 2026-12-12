// Prépare une version dans sortie/, et la publie sur GitHub avec --publier.
//   Tapis-setup.exe  celui du site, le seul compté comme téléchargement
//   Tapis-maj.exe    le même, pris par l'appli quand elle se met à jour
//   latest.json      ce que l'appli lit pour savoir qu'une version est sortie
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const DEPOT = "zero1fi/tapis";
const publier = process.argv.includes("--publier");
const lance = (cmd, args, env = {}) => execFileSync(cmd, args, { stdio: "inherit", env: { ...process.env, ...env } });
const lit = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
const stop = (m) => { console.error(`\n${m}`); process.exit(1); };

const v = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")).version;
const ailleurs = {
  "package.json": JSON.parse(readFileSync("package.json", "utf8")).version,
  "src-tauri/Cargo.toml": readFileSync("src-tauri/Cargo.toml", "utf8").match(/^version = "(.+)"/m)?.[1],
  "docs/texte.js": readFileSync("docs/texte.js", "utf8").match(/const V = "(.+)"/)?.[1],
};
for (const [f, x] of Object.entries(ailleurs)) if (x !== v) stop(`${f} dit ${x}, tauri.conf.json dit ${v}. Mets la même version partout.`);

const cle = process.env.TAPIS_CLE ?? join(homedir(), ".tauri", "tapis-updater.key");
if (!existsSync(cle)) stop(`La clé de signature manque : ${cle}`);
if (publier) {
  if (lit("git", ["status", "--porcelain"])) stop("Il reste des changements à commit avant de publier.");
  if (lit("git", ["rev-parse", "HEAD"]) !== lit("git", ["ls-remote", "origin", "refs/heads/main"]).split("\t")[0]) stop("Fais d'abord un push : GitHub n'a pas ce commit.");
}

lance(process.execPath, ["node_modules/@tauri-apps/cli/tauri.js", "build"], { TAURI_SIGNING_PRIVATE_KEY: cle, TAURI_SIGNING_PRIVATE_KEY_PASSWORD: "" });

const exe = `src-tauri/target/release/bundle/nsis/Tapis_${v}_x64-setup.exe`;
const notes = readFileSync("nouveautes.txt", "utf8").trim();
mkdirSync("sortie", { recursive: true });
copyFileSync(exe, "sortie/Tapis-setup.exe");
copyFileSync(exe, "sortie/Tapis-maj.exe");
writeFileSync("sortie/latest.json", JSON.stringify({
  version: v,
  notes,
  pub_date: new Date().toISOString(),
  platforms: { "windows-x86_64": { signature: readFileSync(`${exe}.sig`, "utf8").trim(), url: `https://github.com/${DEPOT}/releases/download/v${v}/Tapis-maj.exe` } },
}, null, 2));

if (publier) {
  const corps = notes.split("\n").map((l) => `- ${l}`).join("\n");
  lance("gh", ["release", "create", `v${v}`, "sortie/Tapis-setup.exe", "sortie/Tapis-maj.exe", "sortie/latest.json", "--repo", DEPOT, "--target", "main", "--title", `Tapis ${v}`, "--notes", corps]);
} else console.log(`\nTapis ${v} est prêt dans sortie/. Rien n'est publié.`);
