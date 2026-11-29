// ======================================================
//  Nebula – gestion des catégories de l'Inventaire
// ======================================================
// Une FENÊTRE (pas de nouvelle page, pas de nouvelle entrée de menu), ouverte depuis :
//   - la page « Tous les éléments » : bouton « Catégories » (liste complète) ;
//   - la page d'une catégorie : bouton ✎ à côté du titre (réglages de celle-ci) ;
//   - le formulaire d'un élément : option « + Nouvelle catégorie… » de la liste.
//
// Une catégorie (magasin "categories") :
//   { id: "cat_…", nom, couleur: "#rrggbb", dessin: "encens", champs: ["precautions"] | [], ordre? }
// "couleur" et "dessin" sont facultatifs : sans eux, les 4 catégories de départ
// gardent leur apparence d'origine (voir DESSIN_DEFAUT / COULEUR_DEFAUT).

let dlgCategories = null;

function fenetreCategories() {
  if (!dlgCategories) {
    dlgCategories = creer("dialog", "dialogue dialogue-categories");
    dlgCategories.setAttribute("aria-label", "Catégories de l'inventaire");
    document.body.append(dlgCategories);
  }
  return dlgCategories;
}

// ======================================================
//  Liste des catégories
// ======================================================
async function ouvrirGestionCategories() {
  const dlg = fenetreCategories();
  await afficherListeCategories();
  if (!dlg.open) dlg.showModal();
}

async function afficherListeCategories() {
  const dlg = fenetreCategories();
  const [categories, elements] = await Promise.all([lireTout("categories"), lireTout("objets")]);
  trierCategories(categories);
  memoriserCategories(categories);

  const liste = creer("ul", "liste-categories");
  for (const c of categories) {
    const n = elements.filter((e) => e.categorieId === c.id).length;
    const li = creer("li", "ligne-categorie");
    const vignette = creer("span", "vignette-categorie");
    vignette.append(illustrationDessin(dessinCategorie(c.id), couleurCategorie(c.id)));
    const textes = creer("span", "ligne-categorie-textes");
    textes.append(creer("strong", null, c.nom), creer("small", null, `${n} élément${n > 1 ? "s" : ""}`));
    const actions = creer("span", "ligne-categorie-actions");
    actions.append(
      boutonOutil("crayon", `Modifier « ${c.nom} »`, false, () => afficherReglagesCategorie(c, { depuisListe: true })),
      boutonOutil("croix", `Supprimer « ${c.nom} »`, categories.length < 2, () => demanderSuppressionCategorie(c, n, categories))
    );
    li.append(vignette, textes, actions);
    liste.append(li);
  }

  const nouvelle = bouton("Nouvelle catégorie", "btn-principal", () => afficherReglagesCategorie(null, { depuisListe: true }));
  nouvelle.prepend(icone("plus"));
  const pied = creer("div", "pied-dialogue");
  pied.append(bouton("Fermer", "btn-discret", () => dlg.close()), nouvelle);

  dlg.replaceChildren(
    creer("h2", null, "Catégories de l'inventaire"),
    creer("p", "aide-dialogue", "Nom, couleur et illustration de chaque catégorie. L'ordre se règle en glissant les catégories dans le menu."),
    liste,
    pied
  );
}

// ======================================================
//  Réglages d'une catégorie (nouvelle ou existante)
// ======================================================
// apres(categorie) : appelé après l'enregistrement (ex. le formulaire d'un élément
// sélectionne la nouvelle catégorie). annuler() : appelé si on renonce.
async function ouvrirReglagesCategorie(categorie = null, { apres = null, annuler = null } = {}) {
  const dlg = fenetreCategories();
  memoriserCategories(await lireTout("categories"));
  afficherReglagesCategorie(categorie, { apres, annuler });
  if (!dlg.open) dlg.showModal();
}

function afficherReglagesCategorie(categorie, { depuisListe = false, apres = null, annuler = null } = {}) {
  const dlg = fenetreCategories();
  let couleur = categorie ? couleurCategorie(categorie.id) : TEINTES_CATEGORIE[0].couleur;
  let dessin = categorie ? dessinCategorie(categorie.id) : "lune";
  let annule = true; // passe à false à l'enregistrement

  const nom = creer("input");
  nom.value = categorie?.nom ?? "";
  nom.placeholder = "ex. Encens";
  nom.maxLength = 40;
  nom.autocomplete = "off";

  // --- 12 pastilles de couleur ---
  const grilleCouleurs = creer("div", "grille-couleurs");
  grilleCouleurs.setAttribute("role", "radiogroup");
  grilleCouleurs.setAttribute("aria-label", "Couleur");
  const pastilles = TEINTES_CATEGORIE.map((t) => {
    const b = creer("button", "choix-couleur");
    b.type = "button";
    b.style.background = t.couleur;
    b.title = t.nom;
    b.setAttribute("aria-label", t.nom);
    b.setAttribute("role", "radio");
    b.addEventListener("click", () => {
      couleur = t.couleur;
      majChoix();
    });
    b.dataset.couleur = t.couleur;
    return b;
  });
  grilleCouleurs.append(...pastilles);

  // --- 12 illustrations, dessinées dans la couleur choisie ---
  const grilleDessins = creer("div", "grille-dessins");
  grilleDessins.setAttribute("role", "radiogroup");
  grilleDessins.setAttribute("aria-label", "Illustration");
  const dessins = Object.entries(DESSINS_CATEGORIE).map(([cle, d]) => {
    const b = creer("button", "choix-dessin");
    b.type = "button";
    b.title = d.nom;
    b.setAttribute("role", "radio");
    b.dataset.dessin = cle;
    b.addEventListener("click", () => {
      dessin = cle;
      majChoix();
    });
    return b;
  });
  grilleDessins.append(...dessins);

  // Grand aperçu
  const apercu = creer("div", "apercu-categorie");

  const precautions = creer("input");
  precautions.type = "checkbox";
  precautions.checked = categorie ? (categorie.champs ?? []).includes("precautions") : false;
  const labelPrecautions = creer("label", "case-precautions");
  labelPrecautions.append(precautions, creer("span", null, "Fiches avec un champ « Précautions » (comme les huiles essentielles)"));

  const erreur = creer("p", "erreur-formulaire");

  function majChoix() {
    for (const b of pastilles) {
      const actif = b.dataset.couleur === couleur;
      b.classList.toggle("actif", actif);
      b.setAttribute("aria-checked", String(actif));
    }
    for (const b of dessins) {
      const actif = b.dataset.dessin === dessin;
      b.classList.toggle("actif", actif);
      b.setAttribute("aria-checked", String(actif));
      b.replaceChildren(illustrationDessin(b.dataset.dessin, couleur), creer("span", null, DESSINS_CATEGORIE[b.dataset.dessin].nom));
    }
    apercu.replaceChildren(illustrationDessin(dessin, couleur), creer("span", "apercu-categorie-nom", nom.value.trim() || "Nouvelle catégorie"));
  }
  nom.addEventListener("input", majChoix);
  majChoix();

  async function enregistrerCategorie() {
    const texte = nom.value.trim();
    if (!texte) {
      erreur.textContent = "Donne un nom à la catégorie.";
      nom.focus();
      return;
    }
    const toutes = await lireTout("categories");
    if (toutes.some((c) => c.id !== categorie?.id && normaliser(c.nom) === normaliser(texte))) {
      erreur.textContent = `Une catégorie « ${texte} » existe déjà.`;
      nom.focus();
      return;
    }
    const champs = (categorie?.champs ?? []).filter((c) => c !== "precautions");
    if (precautions.checked) champs.push("precautions");
    const fiche = { ...(categorie ?? {}), id: categorie?.id ?? genererId("cat"), nom: texte, couleur, dessin, champs };
    try {
      await enregistrer("categories", fiche);
    } catch (e) {
      erreur.textContent = "Enregistrement impossible : " + e.message;
      return;
    }
    annule = false;
    memoriserCategories(await lireTout("categories"));
    if (depuisListe) await afficherListeCategories();
    else dlg.close();
    await rendre(); // menu, pages et illustrations à jour
    if (apres) await apres(fiche);
  }

  const pied = creer("div", "pied-dialogue");
  pied.append(
    bouton(depuisListe ? "Retour à la liste" : "Annuler", "btn-discret", () => (depuisListe ? afficherListeCategories() : dlg.close())),
    bouton("Enregistrer", "btn-principal", enregistrerCategorie)
  );

  const champ = (titre, contenu) => {
    const bloc = creer("div", "champ-categorie");
    bloc.append(creer("span", "champ-titre", titre), contenu);
    return bloc;
  };
  const labelNom = creer("label", "champ-categorie");
  labelNom.append(creer("span", "champ-titre", "Nom"), nom);

  const haut = creer("div", "reglages-haut");
  const gauche = creer("div");
  gauche.append(labelNom, champ("Couleur", grilleCouleurs));
  haut.append(gauche, apercu);

  dlg.replaceChildren(
    creer("h2", null, categorie ? `Modifier « ${categorie.nom} »` : "Nouvelle catégorie"),
    haut,
    champ("Illustration (pour les éléments sans photo)", grilleDessins),
    labelPrecautions,
    erreur,
    pied
  );
  nom.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      enregistrerCategorie();
    }
  });

  // Fermeture sans enregistrer (Annuler, Échap) : prévenir l'appelant une seule fois
  if (annuler) {
    dlg.addEventListener("close", () => { if (annule) annuler(); }, { once: true });
  }
  setTimeout(() => nom.focus(), 0);
}

// ======================================================
//  Supprimer une catégorie
// ======================================================
function demanderSuppressionCategorie(categorie, nombre, categories) {
  if (categories.length < 2) return; // il faut toujours au moins une catégorie
  if (!nombre) {
    if (confirm(`Supprimer la catégorie « ${categorie.nom} » ? Elle est vide.`)) supprimerCategorie(categorie, null);
    return;
  }
  // Elle contient des éléments : on les déplace d'abord (aucun élément perdu)
  const dlg = fenetreCategories();
  const choix = creer("select");
  for (const c of categories.filter((x) => x.id !== categorie.id)) {
    const o = creer("option", null, c.nom);
    o.value = c.id;
    choix.append(o);
  }
  const label = creer("label", "champ-categorie");
  label.append(creer("span", "champ-titre", "Déplacer ses éléments vers"), choix);
  const pied = creer("div", "pied-dialogue");
  pied.append(
    bouton("Retour à la liste", "btn-discret", afficherListeCategories),
    bouton(`Déplacer et supprimer`, "btn-danger", () => supprimerCategorie(categorie, choix.value))
  );
  dlg.replaceChildren(
    creer("h2", null, `Supprimer « ${categorie.nom} »`),
    creer("p", null, nombre > 1
      ? `Cette catégorie contient ${nombre} éléments. Ils seront déplacés, pas supprimés : les rituels et recettes qui les utilisent continueront de fonctionner.`
      : "Cette catégorie contient 1 élément. Il sera déplacé, pas supprimé : les rituels et recettes qui l'utilisent continueront de fonctionner."),
    label,
    pied
  );
}

async function supprimerCategorie(categorie, versId) {
  if (versId) {
    const elements = (await lireTout("objets")).filter((e) => e.categorieId === categorie.id);
    for (const e of elements) await enregistrer("objets", { ...e, categorieId: versId });
  }
  await supprimer("categories", categorie.id);
  // On était sur la page de cette catégorie ? → retour à tout l'inventaire
  if (etat.vue === "inventaire" && etat.params.categorieId === categorie.id) {
    etat.params = {};
  }
  await afficherListeCategories();
  await rendre();
}
