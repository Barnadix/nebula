// ======================================================
//  Nebula – service worker (fonctionnement hors ligne)
// ======================================================
// Un service worker est un petit programme que le navigateur garde en
// arrière-plan, entre l'app et le réseau. Il intercepte chaque demande
// de fichier (index.html, style.css, app.js…).
//
// Stratégie « réseau d'abord » :
//   - avec Internet : on prend la version la plus récente du fichier
//     et on en garde une copie dans le cache ;
//   - sans Internet : on sert la copie du cache → l'app marche hors ligne.
// Avantage : chaque mise à jour publiée est vue tout de suite, sans
// devoir changer de numéro de version à chaque modification.
//
// ⚠ « Le réseau » doit vraiment être le serveur : GitHub Pages autorise le
// navigateur à garder chaque fichier 10 min (max-age=600). Sans précaution,
// on peut recevoir un index.html neuf avec un style.css et un app.js anciens
// (bug du 28.11.2026 : bouton ☰ affiché mais inactif). D'où cache: "no-cache" :
// le navigateur DEMANDE au serveur si sa copie est encore bonne (réponse
// « 304 inchangé » très légère) au lieu de la réutiliser les yeux fermés.
//
// ⚠ Ne concerne que les fichiers de l'app (même origine). Les données
// restent dans IndexedDB ; les échanges avec GitHub (api.github.com) ne
// passent pas par ce cache.

// Changer ce nom force le remplacement complet de la copie hors ligne.
// v2 (28.11.2026) : on jette la v1, qui pouvait contenir des versions mélangées.
const CACHE = "nebula-v2";

// La liste des cartes de tarot (données pures) : sert à mettre leurs images en copie
importScripts("js/tarot.js");

// Fichiers mis en cache dès l'installation (l'app complète)
const FICHIERS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/theme.js",
  "js/db.js",
  "js/outils.js",
  "js/illustrations.js",
  "js/donnees-exemple.js",
  "js/elements.js",
  "js/fiches.js",
  "js/recherche.js",
  "js/lune.js",
  "js/calendrier.js",
  "js/accueil.js",
  "js/parametres.js",
  "js/sauvegarde.js",
  "js/synchro.js",
  "js/tarot.js",
  "js/cartomancie.js",
  "js/archives.js",
  "js/pdf.js",
  "js/categories.js",
  "js/lib/jspdf.umd.min.js",   // outil PDF (≈ 420 Ko), pour créer des PDF hors ligne
  "js/app.js",
  "icones/icone.svg",
  "icones/icone-192.png",
  "icones/icone-512.png",
  "icones/icone-maskable-512.png",
  // Les images des cartes de chaque jeu (≈ 4,4 Mo pour le Rider-Waite-Smith), pour les tirages hors ligne
  // (les cartes sans image, dessinées par l'app, n'ont rien à mettre en copie)
  ...Object.values(JEUX_TAROT).flatMap((jeu) => jeu.cartes.map((c) => c.image)).filter(Boolean),
];

// Installation : on remplit le cache avec des copies FRAÎCHES du serveur
// (cache: "reload" = ignorer la mémoire du navigateur)
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" })))
    )
  );
  self.skipWaiting(); // la nouvelle version prend la main sans attendre
});

// Activation : on supprime les anciens caches (autres numéros de version)
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Chaque demande de fichier : réseau d'abord, cache en secours
self.addEventListener("fetch", (e) => {
  const requete = e.request;
  if (requete.method !== "GET" || new URL(requete.url).origin !== self.location.origin) return;

  e.respondWith(
    // no-cache : toujours vérifier auprès du serveur (voir l'explication en haut).
    // On repart de l'adresse seule : une requête de navigation (« mode navigate »)
    // ne peut pas être recopiée avec d'autres options.
    fetch(requete.url, { cache: "no-cache", credentials: "same-origin" })
      .then((reponse) => {
        if (reponse.ok) {
          const copie = reponse.clone();
          caches.open(CACHE).then((cache) => cache.put(requete, copie));
        }
        return reponse;
      })
      .catch(() =>
        caches.match(requete, { ignoreSearch: true }).then((enCache) => enCache || caches.match("index.html"))
      )
  );
});
