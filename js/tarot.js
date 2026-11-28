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

const JEUX_TAROT = {
  rws: {
    id: "rws",
    nom: "Rider-Waite-Smith (1909)",
    credit: "Illustrations de Pamela Colman Smith, 1909 · domaine public · numérisations Wikimedia Commons",
    cartes: cartesRWS(),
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

// Types de tirage. Les modèles de mise en page (position de chaque carte) seront
// fournis par Raphaël et ajoutés ici, ex. :
//   croix: { id: "croix", nom: "…", positions: [{ nom: "…", x: …, y: … }, …] }
// Sans "positions", les cartes s'affichent simplement en ligne, dans l'ordre.
const TYPES_TIRAGE = {
  libre: {
    id: "libre",
    nom: "Tirage libre",
    description: `De 1 à ${MAX_CARTES_TIRAGE} cartes, posées dans l'ordre du tirage.`,
  },
};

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

// Première position libre (1 à 10), ou null si le tirage est complet
function premierePositionLibre(cartes) {
  const prises = new Set(cartes.map((c) => c.position));
  for (let p = 1; p <= MAX_CARTES_TIRAGE; p++) if (!prises.has(p)) return p;
  return null;
}

// Positions propres : chaque carte garde la sienne si elle est valide (1 à 10, pas
// déjà prise) ; sinon (ancienne donnée sans position, doublon) elle reçoit la
// première position libre. Résultat trié par position.
function placerCartes(cartes) {
  const placees = [];
  const aPlacer = [];
  for (const c of cartes) {
    const p = Number(c.position);
    const valide = Number.isInteger(p) && p >= 1 && p <= MAX_CARTES_TIRAGE && !placees.some((x) => x.position === p);
    (valide ? placees : aPlacer).push({ ...c, position: valide ? p : null });
  }
  for (const c of aPlacer) {
    const p = premierePositionLibre(placees);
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
  const vues = new Set();
  const cartes = placerCartes(
    (Array.isArray(t.cartes) ? t.cartes : [])
      .filter((c) => c && carteTarot(jeu, c.carteId) && !vues.has(c.carteId) && vues.add(c.carteId))
      .map((c) => ({ carteId: c.carteId, renversee: c.renversee === true, position: c.position }))
  );
  return {
    ...t,
    date: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(t.date ?? "") ? t.date.slice(0, 16) : dateLocaleTirage(),
    jeu,
    typeTirage: TYPES_TIRAGE[t.typeTirage] ? t.typeTirage : "libre",
    intention: String(t.intention ?? "").trim(),
    cartes,
    echo: String(t.echo ?? "").trim(),
    tags: [...new Set((Array.isArray(t.tags) ? t.tags : []).map((x) => String(x).trim().toLowerCase()).filter(Boolean))],
  };
}
