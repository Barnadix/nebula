// ======================================================
//  Nebula – page d'Accueil (vue "accueil", ouverte au démarrage et par le logo)
// ======================================================
// Point de départ, sans répéter le menu (validé par Raphaël le 29.11.2026) :
//   1. Bandeau du jour : date, salutation avec le prénom (« Bonsoir, Raphaël »),
//      prochain événement du calendrier de sorcière (calendrier.js)
//   2. Actions rapides : Nouveau rituel · Nouvelle recette · Nouveau tirage · Ajouter un élément
//   3. Reprendre : brouillon de tirage, dernier tirage, 3 dernières fiches modifiées
//   4. En chiffres : rituels · recettes · éléments · tirages (chaque chiffre ouvre sa page)
// Plus tard : « Pour cette lune : rituels conseillés » sous le bandeau.

function salutation(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "Bonjour";
  if (h >= 12 && h < 18) return "Bon après-midi";
  if (h >= 18 && h < 23) return "Bonsoir";
  return "Bonne nuit";
}

// --- Prénom (« Bonsoir, Raphaël ») ---------------------
// Gardé sur l'appareil (localStorage) : chaque appareil le demande une fois.
const CLE_PRENOM = "nebula.prenom";
const lirePrenom = () => { try { return localStorage.getItem(CLE_PRENOM) ?? ""; } catch { return ""; } };
function ecrirePrenom(prenom) {
  try {
    if (prenom) localStorage.setItem(CLE_PRENOM, prenom);
    else localStorage.removeItem(CLE_PRENOM);
  } catch { /* stockage indisponible : tant pis */ }
}

// « Bonsoir, Raphaël ». Le prénom se règle dans Paramètres → Mon profil ;
// tant qu'il n'y en a pas, un discret « Comment t'appelles-tu ? » y mène.
function blocSalutation(date) {
  const bloc = creer("div", "salutation");
  const prenom = lirePrenom();
  bloc.append(creer("h1", null, salutation(date) + (prenom ? ", " + prenom : "")));
  if (!prenom) bloc.append(bouton("Comment t'appelles-tu ?", "btn-discret salutation-demander", () => naviguer("parametres")));
  return bloc;
}

// Calendrier de sorcière : l'événement le plus proche, en une ligne (clic → 2 prochains mois)
function ligneCalendrier(maintenant) {
  const familles = famillesCalendrier();
  if (!familles.length) return null;
  const dans60jours = new Date(maintenant.getTime() + 60 * 86400000);
  const prochain = evenementsEntre(maintenant, dans60jours, familles)[0];
  if (!prochain) return null;
  const b = creer("button", "accueil-evenement");
  b.type = "button";
  b.title = "Voir le calendrier des 2 prochains mois";
  b.append(
    creer("span", "evenement-symbole", FAMILLES_CALENDRIER[prochain.famille].symbole),
    creer("strong", null, prochain.nom),
    creer("span", null, `${delaiEvenement(prochain.date, maintenant)} · ${formatJourEvenement.format(prochain.date)}`)
  );
  b.addEventListener("click", ouvrirCalendrier);
  return b;
}

async function afficherAccueil(zone) {
  const [rituels, recettes, objets, tirages, categories] = await Promise.all([
    lireTout("rituels"), lireTout("recettes"), lireTout("objets"), lireTout("tirages"), lireTout("categories"),
  ]);
  const objetsParId = indexerParId(objets);
  const categoriesParId = indexerParId(categories);

  // --- 1. Bandeau du jour (la lune reste accessible par le bouton en haut à droite) ---
  const maintenant = new Date();
  const banniere = creer("section", "banniere banniere-accueil");
  const texte = creer("div", "banniere-texte");
  const jour = formatJour.format(maintenant);
  texte.append(creer("p", "surtitre", jour.charAt(0).toUpperCase() + jour.slice(1)), blocSalutation(maintenant));
  const evenement = ligneCalendrier(maintenant);
  if (evenement) texte.append(evenement);
  banniere.append(illustrationBanniere(), texte);

  // --- 2. Actions rapides ---
  const actions = creer("div", "actions-rapides");
  const tuile = (texteTuile, nomIcone, action) => {
    const b = creer("button", "tuile-action");
    b.type = "button";
    b.append(icone(nomIcone), creer("span", null, texteTuile));
    b.addEventListener("click", action);
    return b;
  };
  actions.append(
    tuile("Nouveau rituel", "livre", () => ouvrirFormulaireRituel(null)),
    tuile("Nouvelle recette", "mortier", () => ouvrirFormulaireRecette(null)),
    tuile("Nouveau tirage", "cartes", () => naviguer("tirage")),
    tuile("Ajouter un élément", "bocal", () => ouvrirFormulaireElement(null))
  );

  // --- 3. Reprendre ---
  const cartes = [];
  const brouillon = lireBrouillonTirage();
  if (brouillon && !brouillonVide(brouillon)) {
    const b = creer("button", "carte carte-tirage carte-brouillon");
    b.type = "button";
    const entete = creer("span", "carte-tirage-entete");
    entete.append(creer("span", "carte-cat", "Tirage en cours"), creer("span", "carte-type-tirage", "Brouillon"));
    b.append(entete, creer("span", "carte-titre", brouillon.intention?.trim() || "Tirage sans intention"));
    if (brouillon.cartes.length) b.append(miniCartesTirage(brouillon));
    b.append(creer("p", "resume", "Reprendre là où tu t'étais arrêté."));
    b.addEventListener("click", () => naviguer("tirage"));
    cartes.push(b);
  }
  const dernierTirage = [...tirages].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (dernierTirage) cartes.push(carteTirage(dernierTirage));

  // Les 3 fiches modifiées le plus récemment (rituels, recettes, éléments)
  const recentes = [
    ...rituels.map((f) => ({ f, type: "rituel" })),
    ...recettes.map((f) => ({ f, type: "recette" })),
    ...objets.map((f) => ({ f, type: "element" })),
  ].filter((x) => x.f.modifieLe).sort((a, b) => b.f.modifieLe - a.f.modifieLe).slice(0, 3);
  for (const { f, type } of recentes) {
    cartes.push(type === "element" ? carteElement(f, categoriesParId.get(f.categorieId)) : carteFiche(f, type, objetsParId));
  }

  const titreReprendre = creer("h2", "section-titre", "Reprendre");
  const grille = creer("div", "grille-cartes grille-rituels");
  grille.append(...cartes);

  // --- 4. En chiffres ---
  const chiffres = creer("div", "accueil-chiffres");
  const chiffre = (n, singulier, pluriel, vue) => {
    const b = creer("button", "accueil-chiffre");
    b.type = "button";
    b.append(creer("strong", null, String(n)), creer("span", null, n > 1 ? pluriel : singulier));
    b.addEventListener("click", () => naviguer(vue));
    return b;
  };
  chiffres.append(
    chiffre(rituels.length, "rituel", "rituels", "rituels"),
    chiffre(recettes.length, "recette", "recettes", "recettes"),
    chiffre(objets.length, "élément", "éléments", "inventaire"),
    chiffre(tirages.length, "tirage", "tirages", "archives")
  );

  zone.append(
    banniere,
    actions,
    titreReprendre,
    cartes.length ? grille : creer("p", "vide", "Rien à reprendre pour l'instant : tes dernières fiches et ton dernier tirage apparaîtront ici."),
    chiffres
  );
}
