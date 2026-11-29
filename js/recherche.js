// ======================================================
//  Nebula – recherche globale (depuis n'importe où)
// ======================================================
// Chercher « amour » trouve :
//   - les éléments dont le NOM ou un TAG contient « amour » ;
//   - les rituels dont le NOM, l'OBJECTIF ou un MOT-CLÉ contient « amour ».
// La comparaison ignore accents et majuscules : « energie » trouve « Énergie ».

const champRecherche = document.getElementById("recherche");
const DELAI_RECHERCHE = 150; // ms
let minuterieRecherche = null;

// Lance (ou met à jour) la vue « recherche ».
// Si on est déjà dans la recherche, on remplace la vue au lieu d'empiler
// une entrée d'historique à chaque lettre tapée.
function lancerRecherche(terme) {
  terme = (terme ?? "").trim();
  if (!terme) return;
  champRecherche.value = terme;
  return naviguer("recherche", { terme }, { remplacer: etat.vue === "recherche" });
}

// Ferme la recherche : retour à la vue d'avant
function fermerRecherche() {
  champRecherche.value = "";
  if (etat.vue === "recherche") retour();
}

// --- Saisie : temporisation (debounce) ------------------
// On attend 150 ms sans nouvelle frappe avant de chercher : taper « amour »
// lance une seule recherche au lieu de cinq. C'est comme une temporisation
// d'enclenchement sur une entrée qui rebondit.
champRecherche.addEventListener("input", () => {
  clearTimeout(minuterieRecherche);
  minuterieRecherche = setTimeout(() => {
    const terme = champRecherche.value.trim();
    if (terme) lancerRecherche(terme);
    else if (etat.vue === "recherche") retour();
  }, DELAI_RECHERCHE);
});

// --- Raccourcis clavier --------------------------------
champRecherche.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    clearTimeout(minuterieRecherche);
    fermerRecherche();
  }
});

document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return; // pas pendant un formulaire
  const dansUnChamp = e.target.closest?.("input, textarea, select, [contenteditable]");
  const ctrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
  if (ctrlK || (e.key === "/" && !dansUnChamp)) {
    e.preventDefault();
    champRecherche.focus();
    champRecherche.select();
  }
});

// ======================================================
//  Vue « résultats de recherche »
// ======================================================
// --- Plusieurs termes : « amour / travail » ---------------
// Une fiche est retenue si CHAQUE terme s'y trouve (mots-clés, nom, textes).
// Avec 2 termes ou plus, les fiches dont les mots-clés sont EXACTEMENT ces
// termes (ni plus, ni moins) passent en premier, dans « Correspondance exacte ».

// Les termes tels que tapés, remis en forme : "amour/Travail" → "amour / Travail"
const termesAffiches = (texte) => String(texte).split("/").map((s) => s.trim()).filter(Boolean).join(" / ");

// Mots-clés d'une fiche, quel que soit son type (élément / tirage : "tags" ;
// rituel / recette : "motsCles")
const motsClesDe = (fiche) => fiche.tags ?? fiche.motsCles ?? [];

// Où chercher, selon le type de fiche
const TEXTES_RECHERCHABLES = {
  rituel: (r) => [r.nom, r.objectif, ...(r.motsCles ?? [])],
  recette: (r) => [r.nom, r.utilisation, ...(r.motsCles ?? [])],
  element: (o) => [o.nom, ...(o.tags ?? [])],
  tirage: (t) => [texteRecherchableTirage(t)],
};

function correspondATousLesTermes(type, fiche, termes) {
  const textes = TEXTES_RECHERCHABLES[type](fiche).map(normaliser);
  return termes.every((terme) => textes.some((texte) => texte.includes(terme)));
}

// Pertinence d'une fiche pour une recherche à plusieurs termes :
//   exacte    : ses mots-clés sont exactement les termes recherchés ;
//   identiques: nombre de termes présents tels quels parmi ses mots-clés ;
//   enTrop    : nombre de ses mots-clés qui ne font pas partie de la recherche.
function pertinence(fiche, termes) {
  const mc = [...new Set(motsClesDe(fiche).map(normaliser))];
  const identiques = termes.filter((t) => mc.includes(t)).length;
  const enTrop = mc.filter((m) => !termes.includes(m)).length;
  return { exacte: identiques === termes.length && enTrop === 0, identiques, enTrop };
}

// Tri : les plus précises d'abord (plus de mots-clés identiques, moins en trop)
function trierParPertinence(fiches, termes, ordreParDefaut) {
  return fiches.sort((a, b) => {
    const pa = pertinence(a, termes), pb = pertinence(b, termes);
    return pb.identiques - pa.identiques || pa.enTrop - pb.enTrop || ordreParDefaut(a, b);
  });
}

async function afficherRecherche(zone, { terme }) {
  const termes = termesRecherche(terme);
  const plusieurs = termes.length > 1;
  const [rituels, recettes, objets, categories, tirages] = await Promise.all([
    lireTout("rituels"),
    lireTout("recettes"),
    lireTout("objets"),
    lireTout("categories"),
    lireTout("tirages"),
  ]);
  trierCategories(categories);
  const objetsParId = indexerParId(objets);
  const categoriesParId = indexerParId(categories);
  const parDate = (a, b) => (a.date < b.date ? 1 : -1);

  // Fiches retenues, par type
  const trouver = (liste, type, ordre) => {
    const ok = liste.filter((f) => correspondATousLesTermes(type, f, termes));
    return plusieurs ? trierParPertinence(ok, termes, ordre) : ok.sort(ordre);
  };
  let rituelsTrouves = trouver(rituels, "rituel", parNom);
  let recettesTrouvees = trouver(recettes, "recette", parNom);
  let elementsTrouves = trouver(objets, "element", parNom);
  let tiragesTrouves = trouver(tirages, "tirage", parDate);

  // Correspondances exactes (plusieurs termes seulement), sorties de leurs sections
  const exactes = [];
  if (plusieurs) {
    const extraire = (liste, type) =>
      liste.filter((f) => {
        if (!pertinence(f, termes).exacte) return true;
        exactes.push({ type, fiche: f });
        return false;
      });
    rituelsTrouves = extraire(rituelsTrouves, "rituel");
    recettesTrouvees = extraire(recettesTrouvees, "recette");
    elementsTrouves = extraire(elementsTrouves, "element");
    tiragesTrouves = extraire(tiragesTrouves, "tirage");
  }
  const total = exactes.length + rituelsTrouves.length + recettesTrouvees.length + elementsTrouves.length + tiragesTrouves.length;

  // --- En-tête ---
  const entete = creer("div", "entete-vue");
  const textes = creer("div");
  const resume = total ? `${total} résultat${total > 1 ? "s" : ""}` : "Aucun résultat";
  textes.append(
    creer("p", "surtitre", plusieurs ? "Recherche · plusieurs mots-clés" : "Recherche"),
    creer("h1", null, `« ${termes.length ? termesAffiches(terme) : terme} »`),
    creer("p", "sous-titre", plusieurs ? `${resume} contenant ${termes.length === 2 ? "les deux" : `les ${termes.length}`} termes` : resume)
  );
  entete.append(textes);
  zone.append(entete);

  // --- Correspondance exacte : en premier, tous types confondus ---
  if (exactes.length) {
    const titre = creer("h2", "section-titre", "Correspondance exacte");
    titre.append(creer("span", "compteur", String(exactes.length)));
    const aide = creer("p", "aide-exacte", `Fiches dont les mots-clés sont exactement : ${termesAffiches(terme)}.`);
    const grille = creer("div", "grille-cartes grille-rituels");
    grille.append(
      ...exactes.map(({ type, fiche }) => {
        if (type === "rituel") return carteRituel(fiche, objetsParId, terme);
        if (type === "recette") return carteRecette(fiche, objetsParId, terme);
        if (type === "tirage") return carteTirage(fiche, terme);
        return carteElement(fiche, categoriesParId.get(fiche.categorieId), terme);
      })
    );
    zone.append(titre, aide, grille);
  }

  // --- Aucun résultat : proposer de créer ---
  if (!total) {
    const vide = creer("div", "etat-vide");
    const illu = creer("div", "illu-vide");
    illu.append(illustration(null));
    const boutons = creer("div", "boutons");
    // Nom pré-rempli seulement pour une recherche simple (pas « amour / travail »)
    const nom = plusieurs ? "" : terme;
    const btnRituel = bouton("Créer un rituel", "btn-principal", () => ouvrirFormulaireRituel(null, nom));
    btnRituel.prepend(icone("plus"));
    const btnRecette = bouton("Créer une recette", "", () => ouvrirFormulaireRecette(null, nom));
    btnRecette.prepend(icone("plus"));
    const btnElement = bouton("Créer un élément", "", () => ouvrirFormulaireElement(null, null, nom));
    btnElement.prepend(icone("plus"));
    boutons.append(btnRituel, btnRecette, btnElement);
    vide.append(
      illu,
      creer("h2", null, `Rien ne correspond à « ${termesAffiches(terme) || terme} »`),
      creer("p", null, plusieurs
        ? "Aucune fiche ne contient tous ces termes à la fois. Essaie avec moins de mots-clés."
        : "Vérifiez l'orthographe, essayez un mot plus court, ou créez une nouvelle fiche avec ce nom."),
      boutons
    );
    zone.append(vide);
    return;
  }

  // --- Rituels ---
  if (rituelsTrouves.length) {
    const titre = creer("h2", "section-titre", "Rituels");
    titre.append(creer("span", "compteur", String(rituelsTrouves.length)));
    const grille = creer("div", "grille-cartes grille-rituels");
    grille.append(...rituelsTrouves.map((r) => carteRituel(r, objetsParId, terme)));
    zone.append(titre, grille);
  }

  // --- Recettes ---
  if (recettesTrouvees.length) {
    const titre = creer("h2", "section-titre", "Recettes");
    titre.append(creer("span", "compteur", String(recettesTrouvees.length)));
    const grille = creer("div", "grille-cartes grille-rituels");
    grille.append(...recettesTrouvees.map((r) => carteRecette(r, objetsParId, terme)));
    zone.append(titre, grille);
  }

  // --- Tirages de cartomancie ---
  if (tiragesTrouves.length) {
    const titre = creer("h2", "section-titre", "Tirages");
    titre.append(creer("span", "compteur", String(tiragesTrouves.length)));
    const grille = creer("div", "grille-cartes grille-rituels");
    grille.append(...tiragesTrouves.map((tr) => carteTirage(tr, terme)));
    zone.append(titre, grille);
  }

  // --- Éléments, groupés par catégorie ---
  for (const c of categories) {
    const liste = elementsTrouves.filter((o) => o.categorieId === c.id);
    if (!liste.length) continue;
    const grille = creer("div", "grille-cartes");
    grille.append(...liste.map((o) => carteElement(o, c, terme)));
    zone.append(titreCategorie(c, liste.length), grille);
  }
}
