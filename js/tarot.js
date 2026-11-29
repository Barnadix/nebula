// ======================================================
//  Nebula – jeux de tarot (données uniquement)
// ======================================================
// ⚠ Ce fichier ne contient QUE des données (aucun document, aucun affichage) :
// il est aussi lu par le service worker (sw.js) pour mettre les images de
// cartes en copie hors ligne. Ne pas y utiliser document / window.
//
// Pour ajouter un jeu plus tard (ex. Tarot de Marseille) : ajouter une entrée
// dans JEUX_TAROT avec son dossier d'images et sa liste de cartes.

// --- Rider-Waite-Smith (1909) ---------------------------
// Illustrations de Pamela Colman Smith (†1951), éditées par Rider en 1909.
// Numérisations du jeu original de 1909 : Wikimedia Commons, domaine public
// (États-Unis : publié avant 1929 ; pays à « 70 ans après la mort de l'auteur »,
// dont la Suisse et la France : depuis 2022). PAS les versions recolorisées
// vendues depuis 1971, qui sont protégées.
// Images réduites à 300 px de large, JPEG qualité 70 (≈ 56 Ko par carte).

const ARCANES_MAJEURS_RWS = [
  "Le Fou", "Le Bateleur", "La Grande Prêtresse", "L'Impératrice", "L'Empereur",
  "Le Hiérophant", "Les Amoureux", "Le Chariot", "La Force", "L'Ermite",
  "La Roue de Fortune", "La Justice", "Le Pendu", "La Mort", "La Tempérance",
  "Le Diable", "La Tour", "L'Étoile", "La Lune", "Le Soleil", "Le Jugement", "Le Monde",
];
// Dans le Rider-Waite-Smith, la Force est la VIII et la Justice la XI
// (inversées par rapport au Tarot de Marseille).

const FAMILLES_TAROT = [
  { id: "majeurs", nom: "Arcanes majeurs" },
  { id: "batons", nom: "Bâtons", prefixe: "bat", de: "de Bâtons" },
  { id: "coupes", nom: "Coupes", prefixe: "cou", de: "de Coupes" },
  { id: "epees", nom: "Épées", prefixe: "epe", de: "d'Épées" },
  { id: "deniers", nom: "Deniers", prefixe: "den", de: "de Deniers" },
];

const RANGS_MINEURS = ["As", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix",
  "Valet", "Cavalier", "Reine", "Roi"];

function chiffreRomain(n) {
  if (n === 0) return "0";
  const table = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let texte = "";
  for (const [valeur, lettres] of table) while (n >= valeur) { texte += lettres; n -= valeur; }
  return texte;
}

// Construit les 78 cartes : { id, nom, famille, numero, image }
function cartesRWS() {
  const deux = (n) => String(n).padStart(2, "0");
  const cartes = ARCANES_MAJEURS_RWS.map((nom, n) => ({
    id: "maj-" + deux(n),
    nom,
    famille: "majeurs",
    numero: chiffreRomain(n),
  }));
  for (const f of FAMILLES_TAROT.filter((x) => x.prefixe)) {
    RANGS_MINEURS.forEach((rang, i) => {
      // « As de Coupes », « Valet d'Épées »…
      cartes.push({ id: `${f.prefixe}-${deux(i + 1)}`, nom: `${rang} ${f.de}`, famille: f.id, numero: rang });
    });
  }
  return cartes.map((c) => ({ ...c, image: `tarot/rws/${c.id}.jpg` }));
}

// --- Oracle de Belline ---------------------------------
// Dessins du Mage Edmond (Jules Billaudot, vers 1845, †1881), publiés par
// Marcel Belline (Grimaud, 1961). 53 cartes : 4 cartes maîtresses sans planète,
// puis 7 planètes de 7 cartes. Liste validée par Raphaël le 29.11.2026.
// Pas de cartes renversées dans ce jeu.
// Images : scans à plat du jeu Grimaud (reproduction des dessins d'Edmond, domaine
// public), récupérés sur oraclenova.app à la demande de Raphaël (29.11.2026),
// réduits à 300 px de large (JPEG qualité 70, ≈ 30 Ko par carte), dossier tarot/belline/.
// Une carte avec image: null serait dessinée par l'app (symbole + nom).
const FAMILLES_BELLINE = [
  { id: "maitresses", nom: "Maîtresses", symbole: "✦", prefixe: "mai",
    cartes: ["La Carte bleue", "La Destinée", "L'Étoile de l'Homme", "L'Étoile de la Femme"] },
  { id: "soleil", nom: "Soleil", symbole: "☉", prefixe: "sol",
    cartes: ["La Nativité", "La Réussite", "L'Élévation", "Les Honneurs", "La Pensée", "La Campagne", "Les Présents"] },
  { id: "lune", nom: "Lune", symbole: "☽", prefixe: "lun",
    cartes: ["La Trahison", "Le Départ", "L'Inconstance", "La Découverte", "L'Eau", "Les Pénates", "La Maladie"] },
  { id: "mercure", nom: "Mercure", symbole: "☿", prefixe: "mer",
    cartes: ["Le Changement", "L'Argent", "L'Intelligence", "Le Vol-Perte", "Les Entreprises", "Le Trafic", "La Nouvelle"] },
  { id: "venus", nom: "Vénus", symbole: "♀", prefixe: "ven",
    cartes: ["Les Plaisirs", "La Paix", "L'Union", "La Famille", "L'Amour", "La Table", "Les Passions"] },
  { id: "mars", nom: "Mars", symbole: "♂", prefixe: "mar",
    cartes: ["La Méchanceté", "Le Procès", "Le Despotisme", "Les Ennemis", "Les Pourparlers", "Le Feu", "L'Accident"] },
  { id: "jupiter", nom: "Jupiter", symbole: "♃", prefixe: "jup",
    cartes: ["L'Appui", "La Beauté", "L'Héritage", "La Sagesse", "La Renommée", "Le Hasard", "Le Bonheur"] },
  { id: "saturne", nom: "Saturne", symbole: "♄", prefixe: "sat",
    cartes: ["L'Infortune", "La Stérilité", "La Fatalité", "La Grâce", "La Ruine", "Le Retard", "Le Cloître"] },
];

// Identifiants : "bel-sol-1" (Soleil, 1ʳᵉ carte)… "bel-mai-1" = la Carte bleue
function cartesBelline() {
  return FAMILLES_BELLINE.flatMap((f) =>
    f.cartes.map((nom, i) => {
      const id = `bel-${f.prefixe}-${i + 1}`;
      return { id, nom, famille: f.id, symbole: f.symbole, image: `tarot/belline/${id}.jpg` };
    })
  );
}

const JEUX_TAROT = {
  rws: {
    id: "rws",
    nom: "Rider-Waite-Smith (1909)",
    credit: "Illustrations de Pamela Colman Smith, 1909 · domaine public · numérisations Wikimedia Commons",
    familles: FAMILLES_TAROT,
    renversable: true,
    rapport: 518 / 300,      // hauteur / largeur des cartes
    cartes: cartesRWS(),
  },
  belline: {
    id: "belline",
    nom: "Oracle de Belline",
    credit: "Dessins du Mage Edmond (vers 1845, domaine public) · édition Marcel Belline (Grimaud, 1961)",
    familles: FAMILLES_BELLINE,
    renversable: false,      // toutes les cartes à l'endroit
    rapport: 1161 / 720,     // proportions des scans (carte entière, bordure comprise)
    cartes: cartesBelline(),
  },
};

// Retrouver une carte : carteTarot("rws", "maj-18") → { nom: "La Lune", … }
function carteTarot(jeuId, carteId) {
  return JEUX_TAROT[jeuId]?.cartes.find((c) => c.id === carteId) ?? null;
}

// ======================================================
//  Tirages
// ======================================================
// Un tirage enregistré (magasin "tirages", identifiants "tir_…") :
// {
//   id: "tir_…",
//   date: "2026-11-29T14:30",        ← date et heure du tirage (heure locale, modifiable)
//   jeu: "rws",                      ← clé de JEUX_TAROT
//   typeTirage: "libre",             ← clé de TYPES_TIRAGE
//   intitules: ["Situation", …],     ← (facultatif) intitulés des places changés par
//                                      l'utilisateur ; absent = ceux du modèle
//   intention: "…",                  ← la question posée (saisie par l'utilisateur)
//   cartes: [                        ← triées par position
//     { carteId: "maj-18", renversee: false, position: 1 },
//     { carteId: "cou-03", renversee: true,  position: 3 },   ← la place 2 est libre
//   ],
//   Chaque carte GARDE sa position (1 à 10) : en retirer une laisse une place
//   libre, que la prochaine carte posée vient combler (« première position libre »).
//   Important pour les modèles de tirage, où chaque position a un sens.
//   echo: "…",                       ← « L'Écho de l'Univers » : la lecture du tirage
//   tags: ["amour", "chance"],       ← minuscules, sans doublon (comme les éléments)
//   modifieLe: 1795…                 ← posé par enregistrer() (synchronisation)
// }
// Seules des RÉFÉRENCES de cartes sont enregistrées (pas d'image) : ≈ 1 à 3 Ko par tirage.

const MAX_CARTES_TIRAGE = 10;

// Types de tirage (modèles validés par Raphaël).
// Un modèle a une grille (colonnes × lignes) et une liste de "positions" :
// la position 1 est la 1ʳᵉ de la liste, etc. Chaque position a :
//   intitule : le sens de la place, affiché AU-DESSUS de la carte (par défaut ;
//              l'utilisateur peut le changer pour un tirage, voir "intitules")
//   colonne, ligne : sa case dans la grille (1 = première colonne / ligne)
//   traverse : (facultatif) carte couchée EN TRAVERS de la carte de la même case
// Sans "positions" (tirage libre), les cartes s'affichent en ligne, dans l'ordre.
// Pour ajouter un modèle : une entrée de plus ici, rien d'autre à changer.
const TYPES_TIRAGE = {
  libre: {
    id: "libre",
    nom: "Libre", // sans « Tirage » : la liste s'appelle déjà « Type de tirage »
    description: `De 1 à ${MAX_CARTES_TIRAGE} cartes, posées dans l'ordre du tirage.`,
  },
  trois: {
    id: "trois",
    nom: "3 cartes",
    description: "Trois cartes en ligne. Les intitulés se changent pour chaque tirage (ex. Situation / Obstacle / Conseil).",
    colonnes: 3,
    lignes: 1,
    positions: [
      { intitule: "Passé", colonne: 1, ligne: 1 },
      { intitule: "Présent", colonne: 2, ligne: 1 },
      { intitule: "Futur", colonne: 3, ligne: 1 },
    ],
  },
  //        [3]
  //  [1]   [5]   [2]
  //        [4]
  croix: {
    id: "croix",
    nom: "En croix",
    description: "Cinq cartes en croix, pour une question précise. La 5ᵉ, au centre, fait la synthèse.",
    colonnes: 3,
    lignes: 3,
    positions: [
      { intitule: "Ce qui est favorable à la question", colonne: 1, ligne: 2 },
      { intitule: "Ce qui s'oppose à la question ou au consultant", colonne: 3, ligne: 2 },
      { intitule: "La force majeure", colonne: 2, ligne: 1 },
      { intitule: "Résultat possible", colonne: 2, ligne: 3 },
      { intitule: "Synthèse", colonne: 2, ligne: 2 },
    ],
  },
  //        [5]           [10]
  //  [3]  [1+2]  [4]     [9]
  //        [6]           [8]
  //                      [7]
  // La 2 est posée EN TRAVERS de la 1 ("traverse": même case que la 1, couchée).
  // La colonne de droite se lit de bas en haut (7 → 10).
  celtique: {
    id: "celtique",
    nom: "Croix celtique",
    description: "Dix cartes : une croix de six (la 2ᵉ couchée en travers de la 1ʳᵉ) et une colonne de quatre, lue de bas en haut.",
    colonnes: 4,
    lignes: 4,
    positions: [
      { intitule: "Sujet de la question", colonne: 2, ligne: 2 },
      { intitule: "Difficulté ou obstacle", colonne: 2, ligne: 2, traverse: true },
      { intitule: "Passé", colonne: 1, ligne: 2 },
      { intitule: "Avenir", colonne: 3, ligne: 2 },
      { intitule: "But conscient", colonne: 2, ligne: 1 },
      { intitule: "Inconscient", colonne: 2, ligne: 3 },
      { intitule: "État actuel", colonne: 4, ligne: 4 },
      { intitule: "Facteurs extérieurs", colonne: 4, ligne: 3 },
      { intitule: "Espoirs et craintes", colonne: 4, ligne: 2 },
      { intitule: "Dénouement", colonne: 4, ligne: 1 },
    ],
  },
};

// Nombre de places d'un type de tirage (10 pour le tirage libre)
const maxCartesTirage = (typeId) => TYPES_TIRAGE[typeId]?.positions?.length ?? MAX_CARTES_TIRAGE;

// Intitulés par défaut d'un modèle (liste vide pour le tirage libre)
const intitulesParDefaut = (typeId) => (TYPES_TIRAGE[typeId]?.positions ?? []).map((p) => p.intitule);

// « Situation / Obstacle / Conseil » → ["Situation", "Obstacle", "Conseil"]
// (même saisie que les mots-clés, mais l'ORDRE compte et les majuscules restent)
const decouperIntitules = (texte) => String(texte ?? "").split("/").map((x) => x.trim());

// Intitulés à afficher pour un tirage : ceux de l'utilisateur, sinon ceux du
// modèle (une place laissée vide reprend son intitulé par défaut)
function intitulesTirage(typeId, intitules = []) {
  return intitulesParDefaut(typeId).map((defaut, i) => String(intitules?.[i] ?? "").trim() || defaut);
}

// Date et heure locales au format des champs <input type="datetime-local"> :
// "2026-11-29T14:30". Ce format se trie aussi dans l'ordre chronologique.
function dateLocaleTirage(date = new Date()) {
  const d = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${d(date.getMonth() + 1)}-${d(date.getDate())}T${d(date.getHours())}:${d(date.getMinutes())}`;
}

// Un tirage vide, prêt à être rempli
function nouveauTirage(jeu = "rws") {
  return { date: dateLocaleTirage(), jeu, typeTirage: "libre", intention: "", cartes: [], echo: "", tags: [] };
}

// Première position libre (1 à max), ou null si le tirage est complet
function premierePositionLibre(cartes, max = MAX_CARTES_TIRAGE) {
  const prises = new Set(cartes.map((c) => c.position));
  for (let p = 1; p <= max; p++) if (!prises.has(p)) return p;
  return null;
}

// Positions propres : chaque carte garde la sienne si elle est valide (1 à max, pas
// déjà prise) ; sinon (ancienne donnée sans position, doublon) elle reçoit la
// première position libre. Résultat trié par position.
function placerCartes(cartes, max = MAX_CARTES_TIRAGE) {
  const placees = [];
  const aPlacer = [];
  for (const c of cartes) {
    const p = Number(c.position);
    const valide = Number.isInteger(p) && p >= 1 && p <= max && !placees.some((x) => x.position === p);
    (valide ? placees : aPlacer).push({ ...c, position: valide ? p : null });
  }
  for (const c of aPlacer) {
    const p = premierePositionLibre(placees, max);
    if (p === null) break; // plus de place : la carte est écartée
    placees.push({ ...c, position: p });
  }
  return placees.sort((a, b) => a.position - b.position);
}

// Remet un tirage « au propre » avant enregistrement (ou à la lecture d'un fichier) :
// jeu et type connus, 10 cartes maximum, cartes existantes, pas deux fois la même
// carte, une position fixe et unique par carte.
function nettoyerTirage(t) {
  const jeu = JEUX_TAROT[t.jeu] ? t.jeu : "rws";
  const typeTirage = TYPES_TIRAGE[t.typeTirage] ? t.typeTirage : "libre";
  const vues = new Set();
  const cartes = placerCartes(
    (Array.isArray(t.cartes) ? t.cartes : [])
      .filter((c) => c && carteTarot(jeu, c.carteId) && !vues.has(c.carteId) && vues.add(c.carteId))
      // Jeu non renversable (Belline) : toujours à l'endroit, même si une donnée dit le contraire
      .map((c) => ({ carteId: c.carteId, renversee: JEUX_TAROT[jeu].renversable && c.renversee === true, position: c.position })),
    maxCartesTirage(typeTirage)
  );
  const propre = {
    ...t,
    date: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(t.date ?? "") ? t.date.slice(0, 16) : dateLocaleTirage(),
    jeu,
    typeTirage,
    intention: String(t.intention ?? "").trim(),
    cartes,
    echo: String(t.echo ?? "").trim(),
    tags: [...new Set((Array.isArray(t.tags) ? t.tags : []).map((x) => String(x).trim().toLowerCase()).filter(Boolean))],
  };
  // "intitules" n'est enregistré QUE s'il diffère du modèle : un tirage aux
  // intitulés par défaut suivra ainsi une future correction du modèle.
  const intitules = intitulesTirage(typeTirage, Array.isArray(t.intitules) ? t.intitules : []);
  if (intitules.some((x, i) => x !== intitulesParDefaut(typeTirage)[i])) propre.intitules = intitules;
  else delete propre.intitules;
  return propre;
}
