// ======================================================
//  Nebula – fiches en PDF (bouton « PDF » : Partager / Télécharger)
// ======================================================
// Un clic sur « PDF » FABRIQUE le fichier dans l'app (sans serveur), puis une
// petite fenêtre propose :
//   - Partager    → fenêtre de partage de l'appareil (mail, WhatsApp, Drive…)
//   - Télécharger → fichier enregistré dans les Téléchargements
// Fiches concernées : élément, rituel, recette, tirage.
//
// Outil : jsPDF 4.2.1 (licence MIT, js/lib/jspdf.umd.min.js + jspdf-LICENSE.txt),
// chargé seulement au premier clic. Le texte du PDF est du vrai texte.
// Mise en page : A4, fond blanc, marges 18 mm. Cartes de tarot en CONTOURS noirs
// (seuil adaptatif) ; photos des éléments en couleur.

const CHEMIN_JSPDF = "js/lib/jspdf.umd.min.js";
let promesseJsPDF = null;

function chargerJsPDF() {
  if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  promesseJsPDF ??= new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = CHEMIN_JSPDF;
    s.onload = () => (window.jspdf?.jsPDF ? ok(window.jspdf.jsPDF) : ko(new Error("outil PDF introuvable")));
    s.onerror = () => {
      promesseJsPDF = null; // on pourra réessayer
      ko(new Error("impossible de charger l'outil PDF"));
    };
    document.head.append(s);
  });
  return promesseJsPDF;
}

// Les polices de base du PDF connaissent les accents français (é, à, ç, «, »…),
// mais pas quelques signes typographiques : on les remplace par un équivalent.
function textePdf(s) {
  return String(s ?? "")
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...")
    .replace(/œ/g, "oe").replace(/Œ/g, "OE").replace(/ʳᵉ/g, "re").replace(/ᵉ/g, "e")
    .replace(/[  ]/g, " ")
    .replace(/[^\n\x20-\x7e\xa0-\xff]/g, ""); // tout autre signe (✦, ☉…) est retiré
}

// Couleurs (texte foncé sur blanc, touches de la palette)
const COULEURS_PDF = { texte: "#2b2520", titre: "#3b2f25", accent: "#5f7a55", pale: "#8a7a68", trait: "#cfc4b2" };

// ======================================================
//  Mise en page : un « curseur » qui descend dans la page
// ======================================================
class PagePdf {
  constructor(doc) {
    this.doc = doc;
    this.marge = 18;
    this.largeur = 210 - 2 * this.marge; // A4 : 210 × 297 mm
    this.bas = 297 - 16;                 // au-delà : pied de page
    this.y = this.marge;
  }
  // Pas assez de place pour « hauteur » mm ? → nouvelle page
  place(hauteur) {
    if (this.y + hauteur > this.bas) {
      this.doc.addPage();
      this.y = this.marge;
    }
  }
  police(taille, style = "normal", couleur = COULEURS_PDF.texte) {
    this.doc.setFont("helvetica", style);
    this.doc.setFontSize(taille);
    this.doc.setTextColor(couleur);
    return taille * 0.3528 * 1.4; // hauteur d'une ligne en mm
  }
  lignes(texte, largeur) {
    return this.doc.splitTextToSize(textePdf(texte), largeur);
  }
  // Texte qui peut s'étendre sur plusieurs pages (ligne par ligne)
  paragraphe(texte, { taille = 10.5, style = "normal", couleur = COULEURS_PDF.texte, x = this.marge, largeur = this.largeur } = {}) {
    const h = this.police(taille, style, couleur);
    for (const ligne of this.lignes(texte, largeur)) {
      this.place(h);
      this.doc.text(ligne, x, this.y + h * 0.75);
      this.y += h;
    }
  }
  surtitre(texte) {
    const h = this.police(8.5, "bold", COULEURS_PDF.accent);
    this.place(h);
    this.doc.setCharSpace(0.5);
    this.doc.text(textePdf(texte).toUpperCase(), this.marge, this.y + h * 0.75);
    this.doc.setCharSpace(0);
    this.y += h + 0.5;
  }
  titre(texte, largeur = this.largeur, x = this.marge) {
    this.paragraphe(texte, { taille: 20, style: "bold", couleur: COULEURS_PDF.titre, x, largeur });
    this.y += 1.5;
  }
  motsCles(liste, x = this.marge, largeur = this.largeur) {
    if (!liste?.length) return;
    this.paragraphe("Mots-clés : " + liste.join(" · "), { taille: 9, couleur: COULEURS_PDF.pale, x, largeur });
  }
  // Titre de section + filet ; garde au moins 2 lignes de contenu avec le titre
  section(titre) {
    this.y += 4;
    this.place(16);
    const h = this.police(12, "bold", COULEURS_PDF.accent);
    this.doc.text(textePdf(titre), this.marge, this.y + h * 0.75);
    this.y += h;
    this.doc.setDrawColor(COULEURS_PDF.trait);
    this.doc.setLineWidth(0.3);
    this.doc.line(this.marge, this.y, this.marge + this.largeur, this.y);
    this.y += 2.5;
  }
  // Liste : chaque point reste entier sur une page (jamais coupé)
  liste(items, numerotee = false) {
    const retrait = 7;
    items.forEach((item, i) => {
      const h = this.police(10.5);
      const lignes = this.lignes(item, this.largeur - retrait);
      this.place(lignes.length * h + 1);
      this.police(10.5, "bold", COULEURS_PDF.accent);
      this.doc.text(numerotee ? `${i + 1}.` : "•", this.marge + 1, this.y + h * 0.75);
      this.police(10.5);
      lignes.forEach((l, j) => this.doc.text(l, this.marge + retrait, this.y + h * 0.75 + j * h));
      this.y += lignes.length * h + 1;
    });
  }
}

// Pied de page de chaque page : « Nebula · titre · date · page 1/2 »
function piedsDePage(doc, titre) {
  const n = doc.getNumberOfPages();
  const date = new Date().toLocaleDateString("fr-FR");
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(COULEURS_PDF.pale);
    doc.text(textePdf(`Nebula · ${titre}`).slice(0, 90), 18, 289);
    doc.text(`${date} · page ${i}/${n}`, 192, 289, { align: "right" });
  }
}

// ======================================================
//  Images
// ======================================================
const chargerImage = (src) => new Promise((ok, ko) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => ko(new Error("image illisible"));
  img.src = src;
});

// Carte de tarot en CONTOURS : niveaux de gris, puis seuil adaptatif — un point
// devient noir s'il est nettement plus sombre que la moyenne de ses voisins
// (comme un comparateur dont la consigne suit la moyenne locale du signal).
// rotation : 0, 90 (carte en travers) ou 180 (carte renversée).
const cacheContours = new Map();
async function imageContours(src, rotation = 0) {
  const cle = src + "|" + rotation;
  if (cacheContours.has(cle)) return cacheContours.get(cle);
  const img = await chargerImage(src);
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, w, h), p = d.data;
  const gris = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gris[i] = 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2];
  // « Image intégrale » : la moyenne de n'importe quel carré se calcule en 4 lectures
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let somme = 0;
    for (let x = 0; x < w; x++) {
      somme += gris[y * w + x];
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + somme;
    }
  }
  const rayon = 6, seuil = 30;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rayon), x1 = Math.min(w, x + rayon + 1);
      const y0 = Math.max(0, y - rayon), y1 = Math.min(h, y + rayon + 1);
      const moyenne = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const g = gris[y * w + x];
      const v = g < moyenne - seuil || g < 55 ? 0 : 255;
      const k = (y * w + x) * 4;
      p[k] = p[k + 1] = p[k + 2] = v;
      p[k + 3] = 255;
    }
  }
  ctx.putImageData(d, 0, 0);
  // Rotation éventuelle sur une 2ᵉ toile
  let finale = c;
  if (rotation) {
    finale = document.createElement("canvas");
    const couchee = rotation === 90 || rotation === 270;
    finale.width = couchee ? h : w;
    finale.height = couchee ? w : h;
    const r = finale.getContext("2d");
    r.translate(finale.width / 2, finale.height / 2);
    r.rotate((rotation * Math.PI) / 180);
    r.drawImage(c, -w / 2, -h / 2);
  }
  const url = finale.toDataURL("image/png");
  cacheContours.set(cle, url);
  return url;
}

// Image d'un élément en COULEUR : sa photo, sinon son illustration (SVG → PNG)
async function imageElementPdf(element) {
  if (typeof element.image === "string" && element.image.startsWith("data:image/")) {
    const img = await chargerImage(element.image);
    return { url: element.image, format: element.image.startsWith("data:image/png") ? "PNG" : "JPEG", rapport: img.naturalHeight / img.naturalWidth };
  }
  const code = new XMLSerializer().serializeToString(illustration(element.categorieId, element.teinte));
  const lien = URL.createObjectURL(new Blob([code], { type: "image/svg+xml" }));
  try {
    const img = await chargerImage(lien);
    const c = document.createElement("canvas");
    c.width = c.height = 480;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 480, 480);
    ctx.drawImage(img, 0, 0, 480, 480);
    // JPEG sur fond blanc : 10 fois plus léger qu'un PNG pour ce dessin en dégradés
    return { url: c.toDataURL("image/jpeg", 0.9), format: "JPEG", rapport: 1 };
  } finally {
    URL.revokeObjectURL(lien);
  }
}

// ======================================================
//  Les 4 sortes de fiches
// ======================================================
// Chaque fonction renvoie { blob, nom } (nom du fichier).

async function pdfElement(element) {
  const JsPDF = await chargerJsPDF();
  const [categorie, rituels, recettes] = await Promise.all([
    lireUn("categories", element.categorieId),
    fichesUtilisant("rituels", element.id),
    fichesUtilisant("recettes", element.id),
  ]);
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const p = new PagePdf(doc);

  // En-tête : image à gauche (48 mm), titre à droite
  const cote = 48;
  try {
    const im = await imageElementPdf(element);
    const hImg = Math.min(cote, cote * im.rapport), lImg = hImg / im.rapport;
    doc.addImage(im.url, im.format, p.marge + (cote - lImg) / 2, p.y, lImg, hImg);
  } catch { /* sans image : tant pis */ }
  const yDebut = p.y;
  const xTexte = p.marge + cote + 8, largeurTexte = p.largeur - cote - 8;
  p.paragraphe((categorie?.nom ?? "Sans catégorie").toUpperCase(), { taille: 8.5, style: "bold", couleur: COULEURS_PDF.accent, x: xTexte, largeur: largeurTexte });
  p.titre(element.nom, largeurTexte, xTexte);
  p.motsCles(element.tags, xTexte, largeurTexte);
  p.y = Math.max(p.y, yDebut + cote) + 2;

  if (element.description) { p.section("Description"); p.paragraphe(element.description); }
  for (const champ of categorie?.champs ?? []) {
    if (!element[champ]) continue;
    p.section(LIBELLES_CHAMPS[champ] ?? champ);
    p.paragraphe(element[champ]);
  }
  if (element.notes) { p.section("Notes personnelles"); p.paragraphe(element.notes); }
  if (rituels.length) { p.section("Utilisé dans les rituels"); p.liste(rituels.map((r) => r.nom)); }
  if (recettes.length) { p.section("Utilisé dans les recettes"); p.liste(recettes.map((r) => r.nom)); }
  if (element.sources?.length) { p.section(`Sources (${element.sources.length})`); p.liste(element.sources); }

  piedsDePage(doc, element.nom);
  return { blob: doc.output("blob"), nom: element.nom };
}

async function pdfFiche(type, fiche) {
  const JsPDF = await chargerJsPDF();
  const T = TYPES_FICHE[type];
  const [objets, categories] = await Promise.all([lireTout("objets"), lireTout("categories")]);
  const objetsParId = indexerParId(objets);
  const categoriesParId = indexerParId(categories);
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const p = new PagePdf(doc);

  if (T.image && typeof fiche.image === "string" && fiche.image.startsWith("data:image/")) {
    // Rituel avec image (sigil) : l'image en couleur à gauche, le titre à droite
    const cote = 48;
    try {
      const img = await chargerImage(fiche.image);
      const rapport = img.naturalHeight / img.naturalWidth;
      const h = Math.min(cote, cote * rapport), l = h / rapport;
      doc.addImage(fiche.image, "JPEG", p.marge + (cote - l) / 2, p.y + (cote - h) / 2, l, h);
    } catch { /* image illisible : on continue sans */ }
    const yDebut = p.y, x = p.marge + cote + 8, largeur = p.largeur - cote - 8;
    p.paragraphe(T.surtitre.toUpperCase(), { taille: 8.5, style: "bold", couleur: COULEURS_PDF.accent, x, largeur });
    p.titre(fiche.nom, largeur, x);
    p.motsCles(fiche.motsCles, x, largeur);
    p.y = Math.max(p.y, yDebut + cote) + 2;
  } else {
    p.surtitre(T.surtitre);
    p.titre(fiche.nom);
    p.motsCles(fiche.motsCles);
  }

  if (fiche[T.champTexte]) { p.section(T.titreTexte); p.paragraphe(fiche[T.champTexte]); }
  if (fiche.ingredients?.length) {
    p.section(`Ingrédients (${fiche.ingredients.length})`);
    p.liste(fiche.ingredients.map((ing) => {
      const objet = objetsParId.get(ing.objetId);
      if (!objet) return "Élément supprimé" + (ing.quantite ? " : " + ing.quantite : "");
      const categorie = categoriesParId.get(objet.categorieId)?.nom;
      return objet.nom + (ing.quantite ? " : " + ing.quantite : "") + (categorie ? ` (${categorie})` : "");
    }));
  }
  if (fiche.etapes?.length) { p.section("Étapes"); p.liste(fiche.etapes, true); }
  if (fiche.notes) { p.section("Notes"); p.paragraphe(fiche.notes); }
  if (fiche.sources?.length) { p.section(`Sources (${fiche.sources.length})`); p.liste(fiche.sources); }

  piedsDePage(doc, fiche.nom);
  return { blob: doc.output("blob"), nom: `${T.surtitre} - ${fiche.nom}` };
}

async function pdfTirage(t) {
  const JsPDF = await chargerJsPDF();
  const jeu = JEUX_TAROT[t.jeu] ?? JEUX_TAROT.rws;
  const type = TYPES_TIRAGE[t.typeTirage] ?? TYPES_TIRAGE.libre;
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const p = new PagePdf(doc);

  p.surtitre("Tirage du " + texteDate(t, false));
  p.titre(t.intention || "Tirage sans intention");
  p.paragraphe(`${jeu.nom} · ${type.nom} · ${t.cartes.length} carte${t.cartes.length > 1 ? "s" : ""}`, { taille: 9.5, couleur: COULEURS_PDF.pale });
  p.motsCles(t.tags);

  await cartesTiragePdf(p, t, jeu, type); // (avec son titre de section)

  p.section("L'Écho de l'Univers");
  p.paragraphe(t.echo || "Aucune lecture écrite pour ce tirage.", t.echo ? {} : { couleur: COULEURS_PDF.pale, style: "italic" });

  const titre = `Tirage du ${t.date.slice(8, 10)}.${t.date.slice(5, 7)}.${t.date.slice(0, 4)}`;
  piedsDePage(doc, titre);
  return { blob: doc.output("blob"), nom: titre + (t.intention ? " - " + t.intention.slice(0, 40) : "") };
}

// Les cartes dans la disposition du modèle (ou en lignes de 5 pour un tirage libre)
async function cartesTiragePdf(p, t, jeu, type) {
  const doc = p.doc;
  const parPosition = new Map(t.cartes.map((c) => [c.position, c]));
  let cases, colonnes, lignes;
  if (type.positions) {
    const intitules = intitulesTirage(t.typeTirage, t.intitules);
    cases = type.positions.map((pos, i) => ({ ...pos, p: i + 1, intitule: intitules[i] }));
    colonnes = type.colonnes;
    lignes = type.lignes;
  } else {
    const derniere = Math.max(0, ...t.cartes.map((c) => c.position));
    colonnes = Math.min(5, derniere);
    lignes = Math.ceil(derniere / 5);
    cases = Array.from({ length: derniere }, (_, i) => ({ p: i + 1, colonne: (i % 5) + 1, ligne: Math.floor(i / 5) + 1 }));
  }
  const R = jeu.rapport;
  const hIntitule = type.positions ? 8 : 0, hNom = 8, ecartX = 5, ecartY = 3;
  const largeurCarte = (hauteurDispo) => Math.min(34, (p.largeur - (colonnes - 1) * ecartX) / colonnes,
    (hauteurDispo - lignes * (hIntitule + hNom + ecartY)) / (lignes * R));
  // Trop serré sous l'en-tête ? Le titre « Les cartes » et les cartes passent
  // ENSEMBLE sur une nouvelle page (pas de titre seul en bas de page)
  if (cases.length && largeurCarte(p.bas - p.y - 14) < 24) {
    doc.addPage();
    p.y = p.marge;
  }
  p.section("Les cartes");
  if (!cases.length) return;
  const w = largeurCarte(p.bas - p.y);
  const hCarte = w * R;
  const hLigne = hIntitule + hCarte + hNom + ecartY;
  const x0 = p.marge + (p.largeur - (colonnes * w + (colonnes - 1) * ecartX)) / 2;
  const yHaut = p.y;

  for (const cas of cases.filter((c) => !c.traverse)) {
    const x = x0 + (cas.colonne - 1) * (w + ecartX);
    const yLigne = yHaut + (cas.ligne - 1) * hLigne;
    const yCarte = yLigne + hIntitule;
    const croisees = cases.filter((c) => c.traverse && c.colonne === cas.colonne && c.ligne === cas.ligne);

    // Intitulé au-dessus (aligné en bas de sa zone, 2 lignes au plus)
    if (hIntitule) {
      const texte = croisees.length
        ? [`${cas.p} · ${cas.intitule}`, ...croisees.map((c) => `${c.p} · ${c.intitule}`)].join("\n")
        : cas.intitule;
      const h = p.police(6.5, "bold", COULEURS_PDF.accent);
      const lignesTexte = p.lignes(texte, w + ecartX - 1).slice(0, 3);
      lignesTexte.forEach((l, j) => doc.text(l, x + w / 2, yCarte - 1.2 - (lignesTexte.length - 1 - j) * h, { align: "center" }));
    }

    // La carte (ou la place libre)
    const noms = [];
    await carteSeulePdf(p, t, jeu, parPosition.get(cas.p), x, yCarte, w, hCarte, 0, noms, cas.p);
    // Carte(s) posée(s) en travers, centrée(s) sur la carte
    for (const c of croisees) {
      const lc = w * 0.95, hc = lc / R;
      await carteSeulePdf(p, t, jeu, parPosition.get(c.p), x + (w - lc) / 2, yCarte + (hCarte - hc) / 2, lc, hc, 90, noms, c.p);
    }

    // Nom(s) sous la carte
    const h = p.police(6.5, "normal", COULEURS_PDF.texte);
    const lignesNom = p.lignes(noms.join("\n"), w + ecartX - 1).slice(0, 3);
    lignesNom.forEach((l, j) => doc.text(l, x + w / 2, yCarte + hCarte + 2.8 + j * h, { align: "center" }));
  }
  p.y = yHaut + lignes * hLigne;
}

// Dessine une carte en contours (ou une place libre) avec son numéro
async function carteSeulePdf(p, t, jeu, pose, x, y, w, h, rotation, noms, numero) {
  const doc = p.doc;
  const carte = pose && carteTarot(t.jeu, pose.carteId);
  if (carte?.image) {
    // En travers : couchée (renversée = couchée dans l'autre sens) ; sinon debout ou à l'envers
    const angle = rotation === 90 ? (pose.renversee ? 270 : 90) : pose.renversee ? 180 : 0;
    try {
      doc.addImage(await imageContours(carte.image, angle), "PNG", x, y, w, h, undefined, "FAST");
    } catch { /* image illisible : on garde le cadre */ }
  }
  doc.setDrawColor(carte ? COULEURS_PDF.texte : COULEURS_PDF.trait);
  doc.setLineWidth(carte ? 0.25 : 0.4);
  if (!carte) doc.setLineDashPattern([1.2, 1.2], 0);
  doc.rect(x, y, w, h);
  doc.setLineDashPattern([], 0);
  if (carte && !carte.image) { // jeu sans image : le nom au milieu
    p.police(7, "bold", COULEURS_PDF.titre);
    doc.text(p.lignes(carte.nom, w - 3), x + w / 2, y + h / 2, { align: "center" });
  }
  // Pastille du numéro
  doc.setFillColor(COULEURS_PDF.accent);
  doc.circle(x + 1.2, y + 1.2, 2.3, "F");
  p.police(6.5, "bold", "#ffffff");
  doc.text(String(numero), x + 1.2, y + 2.1, { align: "center" });
  noms.push(carte ? (rotation === 90 ? `${numero} : ` : "") + carte.nom + (pose.renversee ? " (renversée)" : "") : (rotation === 90 ? `${numero} : ` : "") + "Place libre");
}

// ======================================================
//  Bouton « PDF » et fenêtre Partager / Télécharger
// ======================================================
// fabriquer : fonction async qui renvoie { blob, nom }
function boutonPdf(fabriquer) {
  const b = bouton("PDF", "", async () => {
    b.disabled = true;
    const texte = b.lastChild;
    texte.textContent = "Préparation…";
    try {
      const { blob, nom } = await fabriquer();
      proposerPdf(blob, nomFichierPdf(nom));
    } catch (e) {
      alert("Création du PDF impossible : " + e.message);
    } finally {
      b.disabled = false;
      texte.textContent = "PDF";
    }
  });
  b.replaceChildren(icone("pdf"), creer("span", null, "PDF"));
  b.title = "Créer un PDF de cette fiche (partager ou télécharger)";
  return b;
}

// « Nebula - Rituel - Amour.pdf » (sans caractères interdits dans un nom de fichier)
const nomFichierPdf = (nom) => ("Nebula - " + nom).replace(/[\\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) + ".pdf";

let dlgPdf = null;
function proposerPdf(blob, nomFichier) {
  const fichier = new File([blob], nomFichier, { type: "application/pdf" });
  if (!dlgPdf) {
    dlgPdf = creer("dialog", "dialogue dialogue-pdf");
    dlgPdf.setAttribute("aria-label", "PDF prêt");
    document.body.append(dlgPdf);
  }
  const partageable = typeof navigator.canShare === "function" && navigator.canShare({ files: [fichier] });

  const message = creer("p", "pdf-message");
  const actions = creer("div", "pdf-actions");
  if (partageable) {
    actions.append(bouton("Partager", "btn-principal", async () => {
      try {
        await navigator.share({ files: [fichier], title: nomFichier.replace(/\.pdf$/, "") });
        dlgPdf.close();
      } catch (e) {
        if (e.name !== "AbortError") message.textContent = "Partage impossible : " + e.message; // AbortError = partage annulé
      }
    }));
  }
  actions.append(
    bouton("Télécharger", partageable ? "" : "btn-principal", () => {
      const url = URL.createObjectURL(fichier);
      const lien = creer("a");
      lien.href = url;
      lien.download = nomFichier;
      document.body.append(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      dlgPdf.close();
    }),
    bouton("Fermer", "btn-discret", () => dlgPdf.close())
  );
  dlgPdf.replaceChildren(
    creer("h2", null, "PDF prêt"),
    creer("p", "pdf-nom", nomFichier),
    creer("p", "pdf-taille", `${Math.max(1, Math.round(blob.size / 1024))} Ko`),
    actions,
    message
  );
  dlgPdf.showModal();
}
