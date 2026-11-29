// ======================================================
//  Nebula – Cartomancie : créer / modifier un tirage
// ======================================================
// La page du tirage (vue "tirage") :
//   date · jeu · type  →  Intention  →  les cartes posées (1 à 10)
//   →  L'Écho de l'Univers  →  tags  →  Enregistrer
// Les cartes se choisissent dans une grande fenêtre (la « matrice » des
// 78 cartes) : chaque clic pose la carte à la position suivante.
//
// L'état du tirage en cours est gardé dans la variable "edition", PAS dans
// les champs de la page : si la page est redessinée (ex. la synchronisation
// apporte des nouveautés), rien de ce qui a été tapé n'est perdu.
// Un NOUVEAU tirage est aussi gardé en brouillon dans l'appareil (localStorage).

const CLE_BROUILLON_TIRAGE = "nebula.brouillonTirage";

// { id: null (nouveau) | "tir_…", tirage: {…}, modifie: bool, message: texte à afficher une fois }
let edition = null;

// --- Brouillon (nouveau tirage seulement) -------------
function lireBrouillonTirage() {
  try {
    const b = JSON.parse(localStorage.getItem(CLE_BROUILLON_TIRAGE));
    return b ? nettoyerBrouillon(b) : null;
  } catch {
    return null;
  }
}
// Comme nettoyerTirage, mais sans enlever les espaces en cours de frappe
const nettoyerBrouillon = (b) => ({
  ...nettoyerTirage(b), intention: b.intention ?? "", echo: b.echo ?? "", tagsTexte: b.tagsTexte ?? "",
  intitulesTexte: b.intitulesTexte ?? intitulesParDefaut(b.typeTirage).join(SEPARATEUR_MOTS_CLES),
});

// Intitulés des places pendant la saisie (champ « Intitulés des positions »)
const intitulesEdition = (t) => intitulesTirage(t.typeTirage, decouperIntitules(t.intitulesTexte));

function sauverBrouillonTirage() {
  if (!edition || edition.id) return;
  try { localStorage.setItem(CLE_BROUILLON_TIRAGE, JSON.stringify(edition.tirage)); } catch { /* ignoré */ }
}
function effacerBrouillonTirage() {
  try { localStorage.removeItem(CLE_BROUILLON_TIRAGE); } catch { /* ignoré */ }
}

function marquerModifie() {
  edition.modifie = true;
  sauverBrouillonTirage();
}

// Un brouillon « vide » (rien de saisi) n'a pas besoin d'être signalé
const brouillonVide = (t) => !t.cartes.length && !t.intention.trim() && !t.echo.trim() && !(t.tagsTexte ?? "").trim();

// --- Protection : quitter une MODIFICATION non enregistrée ---
// (un nouveau tirage, lui, reste en brouillon : pas besoin de demander)
function confirmerSortieTirage() {
  if (!edition?.id || !edition.modifie) return true;
  if (!confirm("Les modifications de ce tirage ne sont pas enregistrées.\nQuitter quand même ?")) return false;
  edition = null; // on abandonne les modifications
  return true;
}
window.addEventListener("beforeunload", (e) => {
  if (edition?.id && edition.modifie) {
    e.preventDefault();
    e.returnValue = "";
  }
});

// ======================================================
//  La page « tirage »
// ======================================================
let zoneCartesTirage = null; // conteneur des cartes posées (redessiné après chaque changement)

async function afficherEditeurTirage(zone, { id } = {}) {
  // Charger l'état si on change de tirage (sinon on garde celui en mémoire)
  if (!edition || edition.id !== (id ?? null)) {
    if (id) {
      const t = await lireUn("tirages", id);
      if (!t) {
        zone.append(lienRetour(), creer("p", "vide", "Ce tirage n'existe plus (il a peut-être été supprimé)."));
        return;
      }
      // placerCartes : chaque carte a bien une position (sécurité pour d'anciennes données)
      edition = {
        id,
        tirage: {
          ...t,
          cartes: placerCartes(t.cartes.map((c) => ({ ...c })), maxCartesTirage(t.typeTirage)),
          tagsTexte: texteMotsCles(t.tags),
          intitulesTexte: intitulesTirage(t.typeTirage, t.intitules).join(SEPARATEUR_MOTS_CLES),
        },
        modifie: false,
      };
    } else {
      edition = { id: null, tirage: lireBrouillonTirage() ?? { ...nouveauTirage(), tagsTexte: "", intitulesTexte: "" }, modifie: false };
    }
  }
  gardeSortie = confirmerSortieTirage;
  const t = edition.tirage;
  const jeu = JEUX_TAROT[t.jeu];

  // --- En-tête ---
  const entete = creer("div", "entete-vue");
  const textes = creer("div");
  textes.append(
    creer("p", "surtitre", "Cartomancie"),
    creer("h1", null, edition.id ? "Modifier le tirage" : "Nouveau tirage"),
    creer("p", "sous-titre", jeu.nom)
  );
  const actions = creer("div", "entete-actions");
  if (edition.id) {
    actions.append(bouton("Supprimer", "btn-danger", supprimerTirageEnCours));
  } else {
    actions.append(bouton("Recommencer", "btn-discret", recommencerTirage));
  }
  const btnEnregistrer = bouton("Enregistrer", "btn-principal", enregistrerTirageEnCours);
  actions.append(btnEnregistrer);
  entete.append(textes, actions);

  // Message « enregistré » (affiché une seule fois) ou brouillon retrouvé
  const message = creer("p", "message-tirage");
  if (edition.message) {
    message.textContent = edition.message;
    message.classList.add("ok");
    edition.message = null;
  } else if (!edition.id && !brouillonVide(t) && !edition.modifie) {
    message.textContent = "Brouillon retrouvé : tu reprends là où tu t'étais arrêté.";
  }

  // --- Date, jeu, type ---
  const meta = creer("div", "tirage-meta");
  const champDate = creer("input");
  champDate.type = "datetime-local";
  champDate.value = t.date;
  champDate.addEventListener("change", () => {
    if (champDate.value) {
      t.date = champDate.value;
      marquerModifie();
    }
  });

  const choixJeu = creer("select");
  for (const j of Object.values(JEUX_TAROT)) {
    const o = creer("option", null, j.nom);
    o.value = j.id;
    choixJeu.append(o);
  }
  choixJeu.value = t.jeu;
  choixJeu.addEventListener("change", () => {
    // Les cartes d'un jeu n'existent pas dans un autre : on vide le tirage (après accord)
    if (t.cartes.length && !confirm("Changer de jeu retire les cartes déjà posées. Continuer ?")) {
      choixJeu.value = t.jeu;
      return;
    }
    t.jeu = choixJeu.value;
    t.cartes = [];
    marquerModifie();
    rendre();
  });

  const choixType = creer("select");
  for (const ty of Object.values(TYPES_TIRAGE)) {
    const o = creer("option", null, ty.nom);
    o.value = ty.id;
    choixType.append(o);
  }
  choixType.value = t.typeTirage;
  const aideType = creer("small", "aide-champ", TYPES_TIRAGE[t.typeTirage].description);
  choixType.addEventListener("change", () => {
    // Un modèle a un nombre de places fixe : les cartes posées au-delà sont retirées (après accord)
    const max = maxCartesTirage(choixType.value);
    const enTrop = t.cartes.filter((c) => c.position > max).length;
    if (enTrop && !confirm(`Ce modèle n'a que ${max} places : ${enTrop} carte${enTrop > 1 ? "s" : ""} posée${enTrop > 1 ? "s" : ""} au-delà de la position ${max} ${enTrop > 1 ? "seront retirées" : "sera retirée"}. Continuer ?`)) {
      choixType.value = t.typeTirage;
      return;
    }
    t.typeTirage = choixType.value;
    t.cartes = t.cartes.filter((c) => c.position <= max);
    t.intitulesTexte = intitulesParDefaut(t.typeTirage).join(SEPARATEUR_MOTS_CLES);
    marquerModifie();
    rendre(); // la page change de forme (disposition, champ des intitulés)
  });

  const champType = champEtiquete("Type de tirage", choixType);
  champType.append(aideType); // l'aide SOUS la liste, pour garder les 3 listes alignées
  meta.append(champEtiquete("Date et heure", champDate), champEtiquete("Jeu", choixJeu), champType);

  // --- Intention ---
  const intention = creer("textarea", "tirage-intention");
  intention.rows = 2;
  intention.placeholder = "Quelle question poses-tu aux cartes ?";
  intention.value = t.intention;
  intention.addEventListener("input", () => {
    t.intention = intention.value;
    marquerModifie();
  });

  // --- Les cartes posées ---
  const blocCartes = creer("section", "bloc tirage-bloc");
  const enteteCartes = creer("div", "tirage-bloc-entete");
  const titreCartes = creer("h2");
  // Toujours disponible, même à 10 cartes (la case « + Ajouter » disparaît alors)
  const btnMatrice = bouton("Choisir les cartes", "btn-discret", ouvrirChoixCartes);
  btnMatrice.prepend(icone("cartes"));
  enteteCartes.append(titreCartes, btnMatrice);
  blocCartes.append(enteteCartes);

  // Intitulés des places (modèles seulement) : saisis comme les mots-clés,
  // séparés par des « / », dans l'ordre des positions
  if (TYPES_TIRAGE[t.typeTirage].positions) {
    const intitules = creer("input");
    intitules.autocomplete = "off";
    intitules.value = t.intitulesTexte ?? "";
    intitules.placeholder = intitulesParDefaut(t.typeTirage).join(SEPARATEUR_MOTS_CLES);
    intitules.addEventListener("input", () => {
      t.intitulesTexte = intitules.value;
      marquerModifie();
      dessinerCartesTirage(); // les intitulés au-dessus des cartes suivent la frappe
    });
    const parDefaut = bouton("Intitulés par défaut", "btn-discret btn-petit", () => {
      intitules.value = t.intitulesTexte = intitulesParDefaut(t.typeTirage).join(SEPARATEUR_MOTS_CLES);
      marquerModifie();
      dessinerCartesTirage();
    });
    const ligne = creer("div", "ligne-intitules");
    ligne.append(intitules, parDefaut);
    blocCartes.append(champEtiquete("Intitulés des positions", ligne,
      creer("small", null, "dans l'ordre des positions, séparés par des / (une place vide garde l'intitulé par défaut)")));
  }

  zoneCartesTirage = creer("div", "tirage-cartes");
  blocCartes.append(zoneCartesTirage);
  dessinerCartesTirage(titreCartes);

  // --- L'Écho de l'Univers ---
  const echo = creer("textarea", "tirage-echo");
  echo.rows = 8;
  echo.placeholder = "Ta lecture de ce tirage : ce que les cartes te disent, ensemble et une à une…";
  echo.value = t.echo;
  echo.addEventListener("input", () => {
    t.echo = echo.value;
    marquerModifie();
  });

  // --- Tags ---
  const tags = creer("input");
  tags.placeholder = "amour / chance / amitié…";
  tags.autocomplete = "off";
  tags.value = t.tagsTexte ?? "";
  const apercuTags = creer("div", "tags");
  dessinerTags(apercuTags, lireTags(tags.value));
  tags.addEventListener("input", () => {
    t.tagsTexte = tags.value;
    dessinerTags(apercuTags, lireTags(tags.value));
    marquerModifie();
  });

  const formulaire = creer("div", "tirage-formulaire");
  formulaire.append(
    meta,
    champEtiquete("Intention", intention),
    blocCartes,
    champEtiquete("L'Écho de l'Univers", echo, null, "titre-echo"),
    champEtiquete("Mots-clés", tags, creer("small", null, "séparés par des /")),
    apercuTags
  );

  const pied = creer("div", "tirage-pied");
  pied.append(bouton("Enregistrer le tirage", "btn-principal", enregistrerTirageEnCours));

  zone.append(entete, message, formulaire, pied);
}

// Un champ avec son titre : <label>Titre <small>aide</small> [champ]</label>
function champEtiquete(titre, champ, aide = null, classe = "") {
  const label = creer("label", `champ-tirage ${classe}`);
  const span = creer("span", "champ-titre", titre);
  if (aide) span.append(" ", aide);
  label.append(span, champ);
  return label;
}

// --- Dessin des cartes posées --------------------------
function dessinerCartesTirage(titre = null) {
  const t = edition.tirage;
  const zone = zoneCartesTirage;
  if (!zone) return;
  titre ??= zone.parentElement?.querySelector(".tirage-bloc-entete h2");
  const max = maxCartesTirage(t.typeTirage);
  if (titre) titre.textContent = `Les cartes du tirage · ${t.cartes.length} / ${max}`;

  const parPosition = new Map(t.cartes.map((c) => [c.position, c]));
  const type = TYPES_TIRAGE[t.typeTirage];

  // --- Modèle : chaque place à sa case de la grille, avec son intitulé ---
  if (type.positions) {
    const intitules = intitulesEdition(t);
    const libre = premierePositionLibre(t.cartes, max);
    zone.className = "tirage-cartes disposition-modele";
    appliquerFormat(zone, JEUX_TAROT[t.jeu]);
    remplirModele(zone, type, intitules, (p) =>
      parPosition.has(p)
        ? blocCartePosee(parPosition.get(p))
        : emplacementLibre(p, p === libre ? "Choisir la carte" : "Place libre"));
    return;
  }
  zone.className = "tirage-cartes";
  zone.removeAttribute("style");
  appliquerFormat(zone, JEUX_TAROT[t.jeu]);

  // On parcourt les positions 1 → dernière occupée : une position sans carte
  // (carte retirée) s'affiche comme une PLACE LIBRE, qu'on peut toucher.
  const derniere = Math.max(0, ...t.cartes.map((c) => c.position));
  const elements = [];
  for (let p = 1; p <= derniere; p++) {
    elements.push(parPosition.has(p) ? blocCartePosee(parPosition.get(p)) : emplacementLibre(p, "Position libre"));
  }
  // Puis l'emplacement suivant, s'il n'y a pas déjà une place libre plus haut
  const libre = premierePositionLibre(t.cartes);
  if (libre !== null && libre > derniere) {
    elements.push(emplacementLibre(libre, t.cartes.length ? "Ajouter une carte" : "Choisir la 1ʳᵉ carte"));
  }
  zone.replaceChildren(...elements);
}

// --- Visuel d'une carte (partagé avec les Archives) ---
// L'image du jeu si elle existe, sinon une carte DESSINÉE par l'app : symbole
// de la famille (planète du Belline) + nom. Classe commune « visuel » pour le CSS.
function imageCarte(carte, { decorative = false, renversee = false } = {}) {
  const texteAlt = decorative ? "" : carte.nom + (renversee ? " (renversée)" : "");
  if (carte.image) {
    const img = creer("img", "visuel");
    img.src = carte.image;
    img.alt = texteAlt;
    img.loading = "lazy";
    return img;
  }
  const famille = Object.values(JEUX_TAROT).flatMap((j) => j.familles).find((f) => f.id === carte.famille);
  const dessin = creer("div", "visuel carte-dessinee" + (carte.id === "bel-mai-1" ? " carte-bleue" : ""));
  if (decorative) dessin.setAttribute("aria-hidden", "true");
  else {
    dessin.setAttribute("role", "img");
    dessin.setAttribute("aria-label", texteAlt);
  }
  dessin.append(
    creer("span", "carte-dessinee-symbole", carte.symbole ?? famille?.symbole ?? "✦"),
    creer("span", "carte-dessinee-nom", carte.nom),
    creer("span", "carte-dessinee-famille", famille?.nom ?? "")
  );
  return dessin;
}

// Format des cartes du jeu (hauteur / largeur) sur une zone : toutes les cartes
// et places libres qu'elle contient prennent ces proportions (CSS --rapport-carte)
function appliquerFormat(zone, jeu) {
  zone.style.setProperty("--rapport-carte", String(jeu?.rapport ?? JEUX_TAROT.rws.rapport));
}

// --- Modèles de tirage (partagé avec la fiche des Archives) ---
// La zone devient une grille de "colonnes × lignes" cases (voir TYPES_TIRAGE)
function appliquerGrille(zone, type) {
  zone.style.setProperty("--colonnes", type.colonnes);
  zone.style.setProperty("--lignes", type.lignes);
}
// Remplit la zone avec les places du modèle. construire(p) fabrique la carte
// (ou la place libre) de la position p : la page du tirage et la fiche des
// Archives ont chacune la leur, la mise en page est commune.
//
// Chaque case : l'intitulé AU-DESSUS de la carte. Chaque ligne du modèle occupe
// 2 lignes de grille (intitulés, puis cartes) : toutes les cartes d'une ligne
// commencent à la même hauteur, même si les intitulés font 1 ou 3 lignes.
//
// Carte « traverse » (croix celtique, position 2) : dessinée PAR-DESSUS la carte
// de sa case, couchée ; son nom et ses boutons passent sous la carte du dessous.
function remplirModele(zone, type, intitules, construire) {
  appliquerGrille(zone, type);
  const enfants = [];
  type.positions.forEach((pos, i) => {
    if (pos.traverse) return; // dessinée avec la carte qu'elle croise
    const croisees = type.positions
      .map((q, j) => ({ q, p: j + 1 }))
      .filter(({ q }) => q.traverse && q.colonne === pos.colonne && q.ligne === pos.ligne);

    const titre = creer("span", "position-intitule");
    let contenu = construire(i + 1);
    if (!croisees.length) {
      titre.textContent = intitules[i];
    } else {
      // « 1 · Sujet de la question » / « 2 · Difficulté ou obstacle »
      titre.append(creer("span", null, `${i + 1} · ${intitules[i]}`));
      const pile = creer("div", "pile-croisee");
      pile.append(contenu);
      for (const { p } of croisees) {
        titre.append(creer("span", null, `${p} · ${intitules[p - 1]}`));
        const dessus = construire(p);
        dessus.classList.add("croisee");
        const legende = creer("div", "legende-croisee");
        legende.append(creer("span", "legende-numero", String(p)));
        legende.append(...dessus.querySelectorAll(":scope > .position-nom, :scope > .position-outils"));
        pile.append(dessus, legende);
      }
      contenu = pile;
    }
    for (const [el, ligne] of [[titre, pos.ligne * 2 - 1], [contenu, pos.ligne * 2]]) {
      el.style.gridColumn = String(pos.colonne);
      el.style.gridRow = String(ligne);
    }
    enfants.push(titre, contenu);
  });
  zone.replaceChildren(...enfants);
}

// Un emplacement vide numéroté (en pointillés) : le toucher ouvre la matrice
function emplacementLibre(position, texte) {
  const b = creer("button", "position position-vide");
  b.type = "button";
  b.append(creer("span", "position-numero", String(position)), icone("plus"), creer("span", "position-nom", texte));
  b.addEventListener("click", ouvrirChoixCartes);
  return b;
}

// Une carte posée : numéro de position, image, nom, outils
function blocCartePosee(pose) {
  const carte = carteTarot(edition.tirage.jeu, pose.carteId);
  const bloc = creer("div", "position" + (pose.renversee ? " renversee" : ""));

  const numero = creer("span", "position-numero", String(pose.position));
  const image = creer("div", "position-image");
  image.append(imageCarte(carte, { renversee: pose.renversee }));

  const nom = creer("span", "position-nom", carte.nom);
  if (pose.renversee) nom.append(creer("small", null, "renversée"));

  // Outils : renverser (seulement si le jeu le permet), retirer. Retirer laisse
  // la place libre : les autres cartes gardent leur position.
  const outils = creer("div", "position-outils");
  if (JEUX_TAROT[edition.tirage.jeu].renversable) {
    outils.append(boutonOutil("renverser", pose.renversee ? "Remettre à l'endroit" : "Renverser la carte", false, () => {
      pose.renversee = !pose.renversee;
      marquerModifie();
      dessinerCartesTirage();
    }));
  }
  outils.append(boutonOutil("croix", "Retirer la carte", false, () => retirerCarte(pose.carteId)));

  bloc.append(numero, image, nom, outils);
  return bloc;
}

function boutonOutil(nomIcone, titre, desactive, action) {
  const b = creer("button", "btn-icone");
  b.type = "button";
  b.title = titre;
  b.setAttribute("aria-label", titre);
  b.disabled = desactive;
  b.append(icone(nomIcone));
  b.addEventListener("click", action);
  return b;
}

// Retire une carte du tirage. Les autres cartes GARDENT leur position (elles
// portent leur numéro) : la place retirée devient libre pour la prochaine carte.
function retirerCarte(carteId) {
  const cartes = edition.tirage.cartes;
  const i = cartes.findIndex((c) => c.carteId === carteId);
  if (i < 0) return;
  cartes.splice(i, 1);
  marquerModifie();
  dessinerCartesTirage();
}

// ======================================================
//  La matrice des cartes (fenêtre de choix)
// ======================================================
let dlgCartes = null;
let filtreFamille = "tous";

function creerFenetreCartes() {
  dlgCartes = creer("dialog", "dialogue dialogue-cartes");
  dlgCartes.setAttribute("aria-label", "Choisir les cartes");

  const entete = creer("div", "choix-entete");
  const ligne = creer("div", "choix-ligne");
  const titre = creer("h2", null, "Choisir les cartes");
  const compteur = creer("span", "choix-compteur");
  const termine = bouton("Terminé", "btn-principal", () => dlgCartes.close());
  ligne.append(titre, compteur, creer("span", "espace"), termine);

  // Les onglets dépendent du jeu (familles du tarot, planètes du Belline) :
  // ils sont (re)construits à chaque ouverture par remplirOngletsCartes()
  const filtres = creer("div", "choix-filtres");
  const recherche = creer("input", "choix-recherche");
  recherche.type = "search";
  recherche.placeholder = "Chercher une carte par son nom…";
  recherche.autocomplete = "off";
  recherche.addEventListener("input", remplirGrilleCartes);

  entete.append(ligne, filtres, recherche);
  const grille = creer("div", "choix-grille");
  const note = creer("p", "choix-note",
    "Chaque carte touchée est posée à la position suivante, dans l'ordre du tirage. " +
    "Toucher une carte déjà posée la retire : sa place devient libre et les autres cartes ne bougent pas. " +
    "La carte suivante prend la première place libre.");
  dlgCartes.append(entete, grille, note);
  document.body.append(dlgCartes);
}

// Un onglet par famille du jeu en cours (+ « Toutes »)
let ongletsDuJeu = null; // jeu pour lequel les onglets sont construits
function remplirOngletsCartes() {
  const jeu = JEUX_TAROT[edition.tirage.jeu];
  if (ongletsDuJeu === jeu.id) return;
  ongletsDuJeu = jeu.id;
  filtreFamille = "tous"; // changement de jeu : on repart de « Toutes »
  const filtres = dlgCartes.querySelector(".choix-filtres");
  filtres.replaceChildren(...[{ id: "tous", nom: "Toutes" }, ...jeu.familles].map((f) => {
    const b = bouton(f.symbole ? `${f.symbole} ${f.nom}` : f.nom, "filtre", () => {
      filtreFamille = f.id;
      remplirGrilleCartes();
    });
    b.dataset.famille = f.id;
    return b;
  }));
}

function ouvrirChoixCartes() {
  if (!dlgCartes) creerFenetreCartes();
  dlgCartes.querySelector(".choix-recherche").value = "";
  remplirOngletsCartes();
  remplirGrilleCartes();
  dlgCartes.showModal();
  dlgCartes.scrollTop = 0;
}

function remplirGrilleCartes() {
  const t = edition.tirage;
  const jeu = JEUX_TAROT[t.jeu];
  const texte = normaliser(dlgCartes.querySelector(".choix-recherche").value);
  const positions = new Map(t.cartes.map((c) => [c.carteId, c.position]));
  const max = maxCartesTirage(t.typeTirage);
  const libre = premierePositionLibre(t.cartes, max);
  // Avec un modèle, on rappelle le sens de la prochaine place : « 2 – Présent »
  const intitule = libre !== null && TYPES_TIRAGE[t.typeTirage].positions ? ` – ${intitulesEdition(t)[libre - 1]}` : "";

  dlgCartes.querySelector(".choix-compteur").textContent =
    libre !== null
      ? `Prochaine position : ${libre}${intitule} · ${t.cartes.length} / ${max} cartes`
      : `Tirage complet (${max} cartes)`;
  dlgCartes.querySelectorAll(".filtre").forEach((b) => b.classList.toggle("actif", b.dataset.famille === filtreFamille));

  const cartes = jeu.cartes.filter(
    (c) => (filtreFamille === "tous" || c.famille === filtreFamille) && (!texte || normaliser(c.nom).includes(texte))
  );
  const grille = dlgCartes.querySelector(".choix-grille");
  appliquerFormat(grille, jeu);
  if (!cartes.length) {
    grille.replaceChildren(creer("p", "vide", "Aucune carte ne correspond."));
    return;
  }
  grille.replaceChildren(
    ...cartes.map((c) => {
      const b = creer("button", "choix-carte");
      b.type = "button";
      b.append(imageCarte(c, { decorative: true }), creer("span", null, c.nom));
      const position = positions.get(c.id);
      if (position) {
        // Carte déjà posée : grisée avec son numéro, mais TOUCHABLE pour la retirer
        b.classList.add("deja");
        b.append(creer("span", "choix-position", String(position)));
        b.title = `Position ${position} — toucher pour la retirer`;
        b.setAttribute("aria-pressed", "true");
      } else if (libre === null) {
        b.disabled = true; // tirage complet : il faut d'abord en retirer une
        b.title = "Tirage complet : retire d'abord une carte";
      }
      b.addEventListener("click", () => basculerCarte(c.id));
      return b;
    })
  );
}

// Toucher une carte dans la matrice :
//   - pas encore posée → elle prend la PREMIÈRE POSITION LIBRE
//     (ex. 1-2-3, on retire la 2 → la carte suivante prend la place 2) ;
//   - déjà posée       → elle est retirée ; les autres gardent leur position.
// La fenêtre reste ouverte (même à 10 cartes) pour pouvoir corriger ; « Terminé » la ferme.
function basculerCarte(carteId) {
  const t = edition.tirage;
  if (t.cartes.some((c) => c.carteId === carteId)) {
    retirerCarte(carteId);
  } else {
    const position = premierePositionLibre(t.cartes, maxCartesTirage(t.typeTirage));
    if (position === null) return; // tirage complet
    t.cartes.push({ carteId, renversee: false, position });
    t.cartes.sort((a, b) => a.position - b.position);
    marquerModifie();
    dessinerCartesTirage();
  }
  remplirGrilleCartes();
}

// ======================================================
//  Enregistrer / recommencer / supprimer
// ======================================================
async function enregistrerTirageEnCours() {
  const message = document.querySelector(".message-tirage");
  const propre = nettoyerTirage({
    ...edition.tirage,
    tags: lireTags(edition.tirage.tagsTexte ?? ""),
    intitules: decouperIntitules(edition.tirage.intitulesTexte),
  });
  if (!propre.cartes.length) {
    if (message) {
      message.textContent = "Pose au moins une carte avant d'enregistrer.";
      message.className = "message-tirage erreur";
    }
    return;
  }
  delete propre.tagsTexte;
  delete propre.intitulesTexte;
  const id = edition.id ?? genererId("tir");
  try {
    await enregistrer("tirages", { ...propre, id });
  } catch (e) {
    if (message) {
      message.textContent = "Enregistrement impossible : " + e.message;
      message.className = "message-tirage erreur";
    }
    return;
  }
  const etaitNouveau = !edition.id;
  if (etaitNouveau) effacerBrouillonTirage();
  // Le formulaire est terminé : on oublie l'état en mémoire (un prochain
  // « Modifier » relira le tirage dans la base, à jour même après une synchro)
  edition = null;
  gardeSortie = null;
  messageFicheTirage = "✓ Tirage enregistré" + (etaitNouveau ? " : il est rangé dans les Archives." : ".");
  // Venu de la fiche par « Modifier » : on retire cette fiche de l'historique,
  // sinon « Retour » afficherait deux fois la même fiche
  const precedente = historique.at(-1);
  if (precedente?.vue === "tirageFiche" && precedente.params.id === id) historique.pop();
  // On affiche la fiche du tirage, À LA PLACE du formulaire (« Retour » ne
  // ramène pas au formulaire, mais à la page d'avant)
  await naviguer("tirageFiche", { id }, { remplacer: true });
}

function recommencerTirage() {
  if (!brouillonVide(edition.tirage) && !confirm("Effacer ce brouillon et recommencer un tirage vide ?")) return;
  effacerBrouillonTirage();
  edition = { id: null, tirage: { ...nouveauTirage(), tagsTexte: "", intitulesTexte: "" }, modifie: false };
  rendre();
}

async function supprimerTirageEnCours() {
  if (!confirm("Supprimer définitivement ce tirage ?")) return;
  const id = edition.id;
  await supprimer("tirages", id);
  edition = null;
  gardeSortie = null;
  for (let i = historique.length - 1; i >= 0; i--) {
    if (historique[i].vue === "tirage" && historique[i].params.id === id) historique.splice(i, 1);
  }
  await naviguer("archives", {}, { remplacer: true });
}

// Ouvre la page « Nouveau tirage » (menu, boutons)
function ouvrirNouveauTirage() {
  return naviguer("tirage");
}
