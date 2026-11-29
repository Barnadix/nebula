// ======================================================
//  Nebula – illustrations originales (dessinées en SVG)
// ======================================================
// Chaque catégorie a son dessin : cristaux (pierres), fiole (huiles),
// brin de plante (plantes), bougie (couleurs). Le dessin est teinté
// avec la couleur « teinte » de l'élément. Une photo choisie par
// l'utilisateur remplace l'illustration.

const TEINTES_DEFAUT = {
  cat_pierre: "#c9b3d9",
  cat_huile: "#e3c9a8",
  cat_plante: "#c9b3d9",
  cat_couleur: "#f3e6cf",
};

// --- Calculs de couleurs ------------------------------
function teinteValide(t) {
  return /^#[0-9a-f]{6}$/i.test(t || "") ? t : null;
}
function versRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function versHex(rgb) {
  return "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}
function melanger(h1, h2, p) {
  const a = versRgb(h1), b = versRgb(h2);
  return versHex(a.map((v, i) => v + (b[i] - v) * p));
}
const eclaircir = (h, p) => melanger(h, "#ffffff", p);
const assombrir = (h, p) => melanger(h, "#000000", p);
function luminosite(h) {
  const [r, g, b] = versRgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
// Contour lisible : plus clair pour les teintes sombres, plus foncé sinon
const contour = (t) => (luminosite(t) < 0.35 ? eclaircir(t, 0.45) : assombrir(t, 0.32));

// --- Les dessins (dans un carré de 120 × 120) ---------
function prisme(x, base, l, h, pointe, t) {
  const gauche = `${x - l},${base} ${x - l},${base - h} ${x},${base - h - pointe} ${x},${base}`;
  const droite = `${x},${base} ${x},${base - h - pointe} ${x + l},${base - h} ${x + l},${base}`;
  return `<polygon points="${gauche}" fill="${eclaircir(t, 0.3)}"/>
          <polygon points="${droite}" fill="${t}"/>
          <path d="M${x - l * 0.55} ${base - h * 0.85} L${x - l * 0.55} ${base - 6}" stroke="#ffffff" stroke-opacity=".45" stroke-width="2"/>`;
}

function dessinCristaux(t) {
  return `<ellipse cx="60" cy="99" rx="40" ry="6" fill="#000" opacity=".18"/>
    <g stroke="${contour(t)}" stroke-width="1.6" stroke-linejoin="round">
      ${prisme(60, 98, 14, 46, 18, t)}
      ${prisme(37, 99, 10, 24, 12, eclaircir(t, 0.1))}
      ${prisme(83, 99, 11, 30, 13, assombrir(t, 0.06))}
    </g>`;
}

function dessinFiole(t) {
  const c = contour(t);
  return `<ellipse cx="60" cy="102" rx="30" ry="5" fill="#000" opacity=".18"/>
    <g stroke="${c}" stroke-width="1.6" stroke-linejoin="round">
      <rect x="50" y="16" width="20" height="20" rx="9" fill="${assombrir(t, 0.25)}"/>
      <rect x="52" y="34" width="16" height="16" fill="#efe5d3" fill-opacity=".35"/>
      <path d="M40 58 Q40 50 50 50 H70 Q80 50 80 58 V92 Q80 101 70 101 H50 Q40 101 40 92 Z" fill="#efe5d3" fill-opacity=".22"/>
      <path d="M40 72 H80 V92 Q80 101 70 101 H50 Q40 101 40 92 Z" fill="${t}"/>
    </g>
    <rect x="47" y="78" width="26" height="12" rx="2" fill="#efe5d3" opacity=".55"/>
    <path d="M46 58 V90" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
    <path d="M96 58 q7 10 0 13 q-7 -3 0 -13z" fill="${t}" stroke="${c}" stroke-width="1.2"/>`;
}

function dessinBrin(t) {
  const f = "#a9c79b", fc = "#7f9f72";
  const feuille = (x, y, a) =>
    `<ellipse cx="0" cy="0" rx="14" ry="5.5" fill="${f}" stroke="${fc}" stroke-width="1.2" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const bouton = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${t}" stroke="${contour(t)}" stroke-width="1"/>`;
  return `<ellipse cx="60" cy="104" rx="26" ry="4" fill="#000" opacity=".15"/>
    <path d="M60 104 C57 82 63 58 60 24" stroke="${fc}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${feuille(48, 88, -30)}${feuille(72, 80, 30)}${feuille(47, 66, -38)}${feuille(73, 56, 36)}${feuille(50, 44, -45)}
    ${bouton(60, 22, 5)}${bouton(54, 29, 4.2)}${bouton(66, 30, 4.2)}${bouton(57, 36, 3.6)}${bouton(64, 38, 3.4)}`;
}

function dessinBougie(t) {
  const c = contour(t);
  return `<circle cx="60" cy="28" r="20" fill="#f6dfa8" opacity=".16"/>
    <ellipse cx="60" cy="102" rx="30" ry="5" fill="#c4b59c" opacity=".5"/>
    <path d="M60 12 C67 22 67 31 60 38 C53 31 53 22 60 12Z" fill="#f3c98b"/>
    <path d="M60 22 C63 27 63 31 60 35 C57 31 57 27 60 22Z" fill="#fbe7bd"/>
    <path d="M60 38 V45" stroke="#2f2822" stroke-width="2"/>
    <g stroke="${c}" stroke-width="1.6" stroke-linejoin="round">
      <rect x="44" y="45" width="32" height="56" rx="4" fill="${t}"/>
      <path d="M44 50 Q44 45 49 45 H71 Q76 45 76 50 Q72 54 70 50 Q68 62 65 52 Q60 49 55 50 Q51 58 48 50 Q46 52 44 50Z" fill="${eclaircir(t, 0.28)}"/>
    </g>
    <path d="M50 58 V94" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`;
}

function dessinGenerique(t) {
  return `<path d="M70 26a30 30 0 1 0 22 48A26 26 0 0 1 70 26z" fill="${t}" stroke="${contour(t)}" stroke-width="1.6"/>`;
}

// --- Nouveaux dessins (29.11.2026), même style : traits fins, aplats pastel ---
function dessinEncens(t) {
  const c = contour(t);
  return `<ellipse cx="60" cy="103" rx="36" ry="4.5" fill="#000" opacity=".15"/>
    <path d="M74 27 C68 19 80 14 74 6" stroke="#cbbfae" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>
    <path d="M77 26 C84 20 76 13 83 7" stroke="#cbbfae" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".6"/>
    <path d="M42 92 L74 30" stroke="#9a7a5e" stroke-width="4" stroke-linecap="round"/>
    <path d="M44 88 L56 64" stroke="#c9a987" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="74.5" cy="29.5" r="3.2" fill="#f0a46a"/>
    <path d="M20 88 Q60 112 100 88 L93 80 Q60 100 27 80 Z" fill="${t}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M32 87 Q60 101 88 87" stroke="#fff" stroke-opacity=".4" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}

function dessinPlume(t) {
  const c = contour(t);
  const barbe = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="1" opacity=".55"/>`;
  return `<ellipse cx="58" cy="104" rx="26" ry="4" fill="#000" opacity=".15"/>
    <path d="M92 16 C98 44 80 74 46 90 C38 72 54 38 92 16Z" fill="${t}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M30 104 C44 80 64 46 92 16" stroke="${assombrir(t, 0.35)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${barbe(62, 56, 52, 50)}${barbe(70, 44, 62, 36)}${barbe(56, 66, 66, 72)}${barbe(66, 54, 78, 58)}${barbe(76, 38, 86, 40)}
    <path d="M84 26 C86 36 80 48 72 56" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}

function dessinCoquillage(t) {
  const c = contour(t);
  const cotes = [-62, -38, -14, 10, 34, 58].map((a) => {
    const r = (a * Math.PI) / 180;
    return `<path d="M60 96 L${(60 + Math.sin(r) * 34).toFixed(1)} ${(96 - Math.cos(r) * 66).toFixed(1)}" stroke="${c}" stroke-width="1.1" opacity=".6"/>`;
  }).join("");
  return `<ellipse cx="60" cy="104" rx="30" ry="4.5" fill="#000" opacity=".15"/>
    <path d="M60 98 C40 92 24 74 26 56 C28 36 44 26 60 26 C76 26 92 36 94 56 C96 74 80 92 60 98Z" fill="${t}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
    ${cotes}
    <path d="M48 92 L42 102 H78 L72 92 Z" fill="${eclaircir(t, 0.25)}" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M38 50 C42 40 50 34 58 32" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}

function dessinBol(t) {
  const c = contour(t);
  return `<ellipse cx="60" cy="103" rx="30" ry="4.5" fill="#000" opacity=".15"/>
    <path d="M36 62 Q46 40 60 42 Q74 40 84 62Z" fill="#d9b77a" stroke="#a88552" stroke-width="1.2"/>
    <circle cx="52" cy="52" r="3" fill="#f0d49c"/><circle cx="64" cy="48" r="2.6" fill="#f0d49c"/><circle cx="70" cy="56" r="2.4" fill="#c99a5b"/>
    <path d="M26 60 H94 Q92 92 60 98 Q28 92 26 60Z" fill="${t}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
    <ellipse cx="60" cy="60" rx="34" ry="5" fill="${eclaircir(t, 0.3)}" stroke="${c}" stroke-width="1.4"/>
    <path d="M36 70 Q40 84 52 90" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

function dessinTalisman(t) {
  const c = contour(t);
  // Étoile à 5 branches inscrite (centre 60,70 ; rayon 19) : points 0-2-4-1-3
  const pts = [0, 2, 4, 1, 3].map((k) => {
    const a = ((-90 + k * 72) * Math.PI) / 180;
    return `${(60 + 19 * Math.cos(a)).toFixed(1)},${(70 + 19 * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return `<ellipse cx="60" cy="106" rx="24" ry="3.5" fill="#000" opacity=".15"/>
    <path d="M34 10 Q60 30 86 10" stroke="#b9a37f" stroke-width="1.6" fill="none" stroke-dasharray="3 2"/>
    <circle cx="60" cy="36" r="5" fill="none" stroke="${c}" stroke-width="2"/>
    <circle cx="60" cy="70" r="29" fill="${t}" stroke="${c}" stroke-width="1.8"/>
    <circle cx="60" cy="70" r="23" fill="${eclaircir(t, 0.35)}" stroke="${c}" stroke-width="1.2"/>
    <polygon points="${pts}" fill="none" stroke="${assombrir(t, 0.35)}" stroke-width="1.6" stroke-linejoin="round"/>`;
}

function dessinPendule(t) {
  const c = contour(t);
  return `<path d="M30 98 Q60 112 90 98" stroke="#cbbfae" stroke-width="1.6" fill="none" stroke-dasharray="3 3"/>
    <circle cx="60" cy="12" r="3.5" fill="none" stroke="#8a7458" stroke-width="1.6"/>
    <path d="M60 15 V54" stroke="#8a7458" stroke-width="1.5"/>
    <circle cx="60" cy="56" r="3" fill="#b9a37f"/>
    <path d="M60 59 L76 74 L60 102 L44 74Z" fill="${t}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M44 74 H76 M60 59 V102" stroke="${c}" stroke-width="1" opacity=".5"/>
    <path d="M50 74 L60 64" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>`;
}

function dessinSachet(t) {
  const c = contour(t);
  return `<ellipse cx="60" cy="104" rx="30" ry="4.5" fill="#000" opacity=".15"/>
    <path d="M40 54 Q28 72 33 90 Q37 102 60 102 Q83 102 87 90 Q92 72 80 54 Z" fill="${t}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M42 54 Q36 40 45 34 Q51 43 55 34 Q60 43 65 34 Q69 43 75 34 Q84 40 78 54Z" fill="${eclaircir(t, 0.28)}" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M39 55 Q60 60 81 55" stroke="#8a7458" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M60 57 q-12 -10 -14 2 q2 6 14 -2 q12 -10 14 2 q-2 6 -14 -2 M58 58 L52 72 M62 58 L68 72" stroke="#8a7458" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M60 78 l2.2 5 5.3 .5 -4 3.6 1.2 5.2 -4.7 -2.8 -4.7 2.8 1.2 -5.2 -4 -3.6 5.3 -.5z" fill="${eclaircir(t, 0.45)}"/>`;
}

// --- Les 12 illustrations et les 12 teintes proposées pour les catégories ---
const DESSINS_CATEGORIE = {
  cristaux: { nom: "Cristaux", dessiner: dessinCristaux },
  fiole: { nom: "Fiole", dessiner: dessinFiole },
  brin: { nom: "Brin", dessiner: dessinBrin },
  bougie: { nom: "Bougie", dessiner: dessinBougie },
  lune: { nom: "Lune", dessiner: dessinGenerique },
  encens: { nom: "Encens", dessiner: dessinEncens },
  plume: { nom: "Plume", dessiner: dessinPlume },
  coquillage: { nom: "Coquillage", dessiner: dessinCoquillage },
  bol: { nom: "Bol", dessiner: dessinBol },
  talisman: { nom: "Talisman", dessiner: dessinTalisman },
  pendule: { nom: "Pendule", dessiner: dessinPendule },
  sachet: { nom: "Sachet", dessiner: dessinSachet },
};

const TEINTES_CATEGORIE = [
  { nom: "Améthyste", couleur: "#c9b3d9" },
  { nom: "Sable", couleur: "#e3c9a8" },
  { nom: "Sauge", couleur: "#b5cfa8" },
  { nom: "Rose ancien", couleur: "#e8a7a0" },
  { nom: "Lin", couleur: "#c4b59c" },
  { nom: "Ciel", couleur: "#a9c4d6" },
  { nom: "Menthe", couleur: "#a8d1c4" },
  { nom: "Miel", couleur: "#e6cf8f" },
  { nom: "Pêche", couleur: "#efbf9c" },
  { nom: "Lavande", couleur: "#b7b6e0" },
  { nom: "Terre cuite", couleur: "#d6a58c" },
  { nom: "Mousse", couleur: "#c3c98f" },
];

// Catégories de départ : leur dessin et leur couleur tant que l'utilisateur ne
// les a pas changés (les fiches n'ont alors pas de champ "dessin" / "couleur")
const DESSIN_DEFAUT = { cat_pierre: "cristaux", cat_huile: "fiole", cat_plante: "brin", cat_couleur: "bougie" };
const COULEUR_DEFAUT = { cat_pierre: "#c9b3d9", cat_huile: "#e3c9a8", cat_plante: "#b5cfa8", cat_couleur: "#e8a7a0" };

// Copie des catégories en mémoire, pour dessiner sans relire la base à chaque
// illustration. Rafraîchie par rendre() (app.js) à chaque affichage.
const categoriesConnues = new Map();
function memoriserCategories(liste) {
  categoriesConnues.clear();
  for (const c of liste) categoriesConnues.set(c.id, c);
}

// Dessin et couleur d'une catégorie (réglage de l'utilisateur, sinon défaut)
const dessinCategorie = (categorieId) => {
  const choisi = categoriesConnues.get(categorieId)?.dessin;
  return DESSINS_CATEGORIE[choisi] ? choisi : DESSIN_DEFAUT[categorieId] ?? "lune";
};
const couleurCategorie = (categorieId) =>
  teinteValide(categoriesConnues.get(categorieId)?.couleur) || COULEUR_DEFAUT[categorieId] || "#c4b59c";

const ETINCELLES = `<g fill="#efe5d3" opacity=".65">
  <path d="M22 26l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/>
  <circle cx="98" cy="22" r="1.8"/><circle cx="104" cy="44" r="1.2"/><circle cx="16" cy="58" r="1.2"/>
</g>`;

// Un dessin précis dans une teinte précise (aperçus de la fenêtre Catégories)
function illustrationDessin(cleDessin, t) {
  const d = DESSINS_CATEGORIE[cleDessin] ?? DESSINS_CATEGORIE.lune;
  return svg(`<svg viewBox="0 0 120 120" class="illu" aria-hidden="true">
    <circle cx="60" cy="60" r="58" fill="${eclaircir(t, 0.4)}" opacity=".14"/>
    ${d.dessiner(t)}${ETINCELLES}</svg>`);
}

// Illustration d'une catégorie ou d'un élément sans photo.
// Teinte : celle de l'élément, sinon la couleur choisie pour la catégorie,
// sinon la teinte d'origine des catégories de départ.
function illustration(categorieId, teinte) {
  const t = teinteValide(teinte) || teinteValide(categoriesConnues.get(categorieId)?.couleur)
    || TEINTES_DEFAUT[categorieId] || couleurCategorie(categorieId);
  return illustrationDessin(dessinCategorie(categorieId), t);
}

// Image d'un élément : sa photo s'il en a une, sinon l'illustration
function imageElement(element) {
  if (typeof element?.image === "string" && element.image.startsWith("data:image/")) {
    const img = creer("img");
    img.src = element.image;
    img.alt = element.nom;
    img.loading = "lazy";
    return img;
  }
  return illustration(element?.categorieId, element?.teinte);
}

// Couleur représentative d'une catégorie (pastilles du menu)
function teinteCategorie(categorieId) {
  return couleurCategorie(categorieId);
}

// --- Grande illustration de la bannière d'accueil -----
function illustrationBanniere() {
  const g = (x, y, s, code, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r} 60 60) scale(${s})">${code}</g>`;
  return svg(`<svg viewBox="0 0 640 240" preserveAspectRatio="xMaxYMid slice" class="banniere-art" aria-hidden="true">
    <defs>
      <linearGradient id="fondu" x1="0" x2="1">
        <stop offset="0" style="stop-color: var(--fondu-banniere)" stop-opacity="1"/>
        <stop offset=".35" style="stop-color: var(--fondu-banniere)" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="M560 30a42 42 0 1 0 30 70A36 36 0 0 1 560 30z" fill="#e3c9a8" opacity=".85"/>
    <g style="fill: var(--etoiles-banniere)" opacity=".7">
      <circle cx="420" cy="40" r="2"/><circle cx="470" cy="22" r="1.4"/><circle cx="610" cy="140" r="1.6"/>
      <circle cx="350" cy="70" r="1.2"/><circle cx="500" cy="90" r="1.3"/>
      <path d="M520 46l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
    </g>
    ${g(250, 70, 1.35, dessinBrin("#c9b3d9"), -12)}
    ${g(330, 92, 1.25, dessinCristaux("#c9b3d9"))}
    ${g(420, 70, 1.45, dessinBougie("#f2c4c0"))}
    ${g(500, 100, 1.15, dessinCristaux("#f2c4c0"))}
    ${g(555, 88, 1.3, dessinBrin("#efe5d3"), 14)}
    <rect width="640" height="240" fill="url(#fondu)"/>
  </svg>`);
}
