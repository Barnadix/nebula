// ======================================================
//  Nebula – base de données locale (IndexedDB)
// ======================================================
// IndexedDB est une base de données intégrée au navigateur.
// Elle est organisée en "magasins" (object stores), l'équivalent de tables :
//   - categories : Pierres, Huiles essentielles, Plantes, Couleurs…
//   - objets     : les fiches de la base de données
//   - rituels    : les fiches de rituels
//   - recettes   : les fiches de recettes (depuis la version 2)
//   - suppressions : les « pierres tombales » (depuis la version 3)
//   - tirages    : les tirages de cartomancie (depuis la version 4)
// Chaque enregistrement est un objet JavaScript identifié par son "id".
//
// SYNCHRONISATION (v3) :
//   - chaque enregistrement porte "modifieLe" (millisecondes), mis à jour
//     automatiquement par enregistrer() ;
//   - chaque suppression laisse une pierre tombale { cle, magasin, id, supprimeLe }
//     pour que l'autre appareil sache que la fiche a été supprimée (et ne la
//     renvoie pas comme si elle était nouvelle).

const DB_NOM = "nebula";
const DB_VERSION = 4; // v1 : categories, objets, rituels · v2 : + recettes · v3 : + suppressions · v4 : + tirages

let db = null; // la connexion à la base, remplie par ouvrirBase()

// Catégories créées automatiquement au tout premier lancement
const CATEGORIES_DEFAUT = [
  { id: "cat_pierre",  nom: "Pierres",             champs: [] },
  { id: "cat_huile",   nom: "Huiles essentielles", champs: ["precautions"] },
  { id: "cat_plante",  nom: "Plantes",             champs: [] },
  { id: "cat_couleur", nom: "Couleurs",            champs: [] },
];

// --- Ouverture de la base ------------------------------
// "onupgradeneeded" ne s'exécute que lorsque la base est créée
// ou que DB_VERSION augmente : c'est là qu'on crée les magasins.
// On ne crée que ceux qui manquent : une base v1 existante reçoit juste
// le magasin "recettes", sans toucher aux données déjà enregistrées.
// (Comme une mise à jour de programme automate qui ajoute un DB sans
// réinitialiser les autres.)
function ouvrirBase() {
  return new Promise((resolve, reject) => {
    const requete = indexedDB.open(DB_NOM, DB_VERSION);

    requete.onupgradeneeded = () => {
      const base = requete.result;
      const existe = (nom) => base.objectStoreNames.contains(nom);

      if (!existe("categories")) base.createObjectStore("categories", { keyPath: "id" });

      if (!existe("objets")) {
        const objets = base.createObjectStore("objets", { keyPath: "id" });
        objets.createIndex("categorieId", "categorieId");
        // multiEntry : chaque tag du tableau est indexé séparément
        objets.createIndex("tags", "tags", { multiEntry: true });
      }

      if (!existe("rituels")) base.createObjectStore("rituels", { keyPath: "id" });
      if (!existe("recettes")) base.createObjectStore("recettes", { keyPath: "id" });
      // Clé "cle" = "objets:obj_123" (magasin + id)
      if (!existe("suppressions")) base.createObjectStore("suppressions", { keyPath: "cle" });
      // v4 : tirages de cartomancie (on AJOUTE un magasin : le reste de la base n'est pas touché)
      if (!existe("tirages")) base.createObjectStore("tirages", { keyPath: "id" });
      // Les fiches existantes n'ont pas encore de date : elles comptent comme
      // « très anciennes » (0). On ne les date PAS maintenant, sinon un appareil
      // mis à jour plus tard écraserait les modifications faites ailleurs.
    };

    // Une autre fenêtre (ancienne version) garde la base ouverte : la mise à jour
    // ATTEND qu'elle la libère. On prévient, mais on n'abandonne pas : dès que la
    // base est libérée, onsuccess ci-dessous prend le relais tout seul.
    requete.onblocked = () =>
      afficherBandeauBase("Mise à jour de la base en attente : ferme les autres fenêtres de Nebula (ou l'ancienne version encore ouverte).");

    requete.onsuccess = () => {
      db = requete.result;
      retirerBandeauBase();
      // Une version PLUS RÉCENTE de Nebula (autre fenêtre) demande la base :
      // on la libère tout de suite et on arrête de s'en servir (db = null : la
      // synchro et l'affichage n'essaient plus de l'utiliser).
      db.onversionchange = () => {
        db.close();
        db = null;
        afficherBandeauBase("Nebula a été mise à jour dans une autre fenêtre : ferme celle-ci et rouvre l'app.");
      };
      resolve(db);
    };
    requete.onerror = () => reject(requete.error);
  });
}

// --- Bandeau d'information sur la base -----------------
// (créé ici, sans les outils de outils.js : db.js est chargé en premier)
function afficherBandeauBase(texte) {
  let bandeau = document.getElementById("bandeau-base");
  if (!bandeau) {
    bandeau = document.createElement("p");
    bandeau.id = "bandeau-base";
    bandeau.className = "bandeau-base";
    bandeau.setAttribute("role", "status");
    document.body.prepend(bandeau);
  }
  bandeau.textContent = texte;
}
function retirerBandeauBase() {
  document.getElementById("bandeau-base")?.remove();
}

// --- Outil interne -------------------------------------
// IndexedDB fonctionne avec des "événements" ; on l'enveloppe dans
// une Promise pour pouvoir écrire simplement : await lireTout("objets")
function executer(magasin, mode, action) {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("la base n'est pas disponible (mise à jour en cours) : ferme et rouvre l'app"));
      return;
    }
    const transaction = db.transaction(magasin, mode);
    const requete = action(transaction.objectStore(magasin));
    requete.onsuccess = () => resolve(requete.result);
    requete.onerror = () => reject(requete.error);
  });
}

// --- Fonctions utilisées par le reste de l'application -
function lireTout(magasin) {
  return executer(magasin, "readonly", (store) => store.getAll());
}

function lireUn(magasin, id) {
  return executer(magasin, "readonly", (store) => store.get(id));
}

// Prévient la synchronisation (synchro.js) qu'une modification a eu lieu
function signalerModification() {
  if (typeof surModificationBase === "function") surModificationBase();
}

// put = ajoute si l'id n'existe pas, sinon remplace (création ET modification).
// dater = false : on garde la date telle quelle (exemples, catégories par défaut) ;
// ces écritures « techniques » ne doivent pas passer pour des modifications récentes.
async function enregistrer(magasin, element, { dater = true } = {}) {
  const aEcrire = dater ? { ...element, modifieLe: Date.now() } : element;
  const resultat = await executer(magasin, "readwrite", (store) => store.put(aEcrire));
  if (dater) signalerModification();
  return resultat;
}

// Supprime ET laisse une pierre tombale, dans une seule transaction
function supprimer(magasin, id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([magasin, "suppressions"], "readwrite");
    transaction.objectStore(magasin).delete(id);
    transaction.objectStore("suppressions").put({ cle: `${magasin}:${id}`, magasin, id, supprimeLe: Date.now() });
    transaction.oncomplete = () => {
      signalerModification();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

// Génère un identifiant unique, ex. "obj_lq2k9x3f"
function genererId(prefixe) {
  return prefixe + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Au premier lancement, la base est vide : on y met les 4 catégories
async function initialiserCategories() {
  const existantes = await lireTout("categories");
  if (existantes.length === 0) {
    for (const categorie of CATEGORIES_DEFAUT) {
      await enregistrer("categories", categorie, { dater: false });
    }
  }
}
