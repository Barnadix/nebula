// ======================================================
//  Nebula – Cartomancie : Archives et fiche d'un tirage
// ======================================================
// Vue "archives" : tous les tirages, du plus récent au plus ancien, groupés
// par mois, avec des filtres (recherche, période, jeu, tags).
// Vue "tirageFiche" ({ id }) : la lecture d'un tirage (cartes à leur position,
// intention, Écho, tags) avec Modifier / Supprimer.

// Filtres des Archives : gardés pendant la session (on les retrouve en revenant)
const filtresArchives = { texte: "", periode: "", jeu: "", tags: new Set() };

// Message affiché une seule fois en haut de la fiche (ex. après enregistrement)
let messageFicheTirage = null;

// --- Dates --------------------------------------------
// "2026-11-29T14:30" → objet Date (heure locale)
function dateDuTirage(t) {
  const [j, h] = (t.date ?? "").split("T");
  const [a, m, d] = (j ?? "").split("-").map(Number);
  const [hh, mm] = (h ?? "00:00").split(":").map(Number);
  return new Date(a, (m || 1) - 1, d || 1, hh || 0, mm || 0);
}
const formatDateTirage = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const formatHeureTirage = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// enDebut = true : « Dimanche 29 novembre… » (début de ligne) ; false : « dimanche… » (dans une phrase)
const texteDate = (t, enDebut = true) => {
  const jour = formatDateTirage.format(dateDuTirage(t));
  return (enDebut ? majuscule(jour) : jour) + " · " + formatHeureTirage.format(dateDuTirage(t));
};
const texteMois = (cleMois) => majuscule(formatMois.format(new Date(cleMois + "-01T12:00")));

// Tous les textes d'un tirage où chercher (accents et majuscules ignorés)
function texteRecherchableTirage(t) {
  const noms = t.cartes.map((c) => carteTarot(t.jeu, c.carteId)?.nom ?? "");
  // + les intitulés changés par l'utilisateur (ex. « Obstacle ») ; ceux par
  // défaut, communs à tous les tirages du modèle, n'apporteraient rien
  return normaliser([t.intention, t.echo, ...(t.tags ?? []), ...noms, ...(t.intitules ?? [])].join(" "));
}

// Le tirage passe-t-il les filtres ?
function tiragePasseFiltres(t, f) {
  if (f.periode && !t.date.startsWith(f.periode)) return false;
  if (f.jeu && t.jeu !== f.jeu) return false;
  for (const tag of f.tags) if (!(t.tags ?? []).includes(tag)) return false;
  // « amour / travail » : CHAQUE terme doit se trouver dans le tirage
  if (f.texte) {
    const texte = texteRecherchableTirage(t);
    if (!termesRecherche(f.texte).every((terme) => texte.includes(terme))) return false;
  }
  return true;
}

// ======================================================
//  Miniatures des cartes (cartes des archives, recherche)
// ======================================================
function miniCartesTirage(t) {
  const rangee = creer("div", "mini-cartes");
  appliquerFormat(rangee, JEUX_TAROT[t.jeu]);
  for (const pose of t.cartes) {
    const carte = carteTarot(t.jeu, pose.carteId);
    if (!carte) continue;
    const vignette = creer("span", "mini-carte" + (pose.renversee ? " renversee" : ""));
    vignette.title = `${pose.position}. ${carte.nom}${pose.renversee ? " (renversée)" : ""}`;
    vignette.append(imageCarte(carte, { decorative: true }));
    rangee.append(vignette);
  }
  return rangee;
}

// Carte d'un tirage dans une liste (archives, recherche)
function carteTirage(t, terme = "") {
  const carte = creer("button", "carte carte-tirage");
  carte.type = "button";
  carte.addEventListener("click", () => naviguer("tirageFiche", { id: t.id }));

  // En-tête : la date à gauche, le type de tirage à droite (« En croix »…)
  const entete = creer("span", "carte-tirage-entete");
  entete.append(
    creer("span", "carte-cat", texteDate(t)),
    creer("span", "carte-type-tirage", (TYPES_TIRAGE[t.typeTirage] ?? TYPES_TIRAGE.libre).nom)
  );
  carte.append(
    entete,
    creer("span", "carte-titre", t.intention || "Tirage sans intention"),
    miniCartesTirage(t)
  );
  if (t.tags?.length) {
    const actifs = [...filtresArchives.tags];
    const tagsEl = dessinerTags(creer("div", "tags"), t.tags, { terme, max: 5 });
    tagsEl.querySelectorAll(".tag").forEach((el) => { if (actifs.includes(el.textContent)) el.classList.add("trouve"); });
    carte.append(tagsEl);
  }
  if (t.echo) carte.append(creer("p", "resume", t.echo));
  return carte;
}

// ======================================================
//  Vue « Archives »
// ======================================================
async function afficherArchives(zone, { tag } = {}) {
  // Arrivée depuis un tag cliqué sur une fiche : on filtre sur ce tag seul
  if (tag) {
    filtresArchives.tags = new Set([tag]);
    filtresArchives.texte = filtresArchives.periode = filtresArchives.jeu = "";
    // Appliqué une seule fois : sinon chaque redessin (clic sur un autre tag…)
    // remettrait ce filtre et on ne pourrait plus le retirer.
    etat.params = {};
  }
  const tous = (await lireTout("tirages")).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  // --- En-tête ---
  const entete = creer("div", "entete-vue");
  const textes = creer("div");
  textes.append(
    creer("p", "surtitre", "Cartomancie"),
    creer("h1", null, "Archives"),
    creer("p", "sous-titre", `${tous.length} tirage${tous.length > 1 ? "s" : ""}`)
  );
  const btnNouveau = bouton("Nouveau tirage", "btn-principal", () => naviguer("tirage"));
  btnNouveau.prepend(icone("plus"));
  entete.append(textes, btnNouveau);
  zone.append(entete);

  if (!tous.length) {
    const vide = creer("div", "etat-vide");
    vide.append(
      creer("h2", null, "Aucun tirage pour l'instant"),
      creer("p", null, "Tes tirages enregistrés apparaîtront ici, classés par date."),
      btnNouveau.cloneNode(true)
    );
    vide.querySelector(".btn").addEventListener("click", () => naviguer("tirage"));
    zone.append(vide);
    return;
  }

  // --- Filtres ---
  const barre = creer("div", "archives-filtres");

  const recherche = creer("input", "archives-recherche");
  recherche.type = "search";
  recherche.placeholder = "Chercher : intention, lecture, carte, mot-clé… (ex. amour / travail)";
  recherche.value = filtresArchives.texte;
  recherche.autocomplete = "off";

  // Périodes : les mois qui ont au moins un tirage (plus récents d'abord)
  const choixPeriode = creer("select");
  choixPeriode.setAttribute("aria-label", "Période");
  const mois = new Map();
  for (const t of tous) mois.set(t.date.slice(0, 7), (mois.get(t.date.slice(0, 7)) ?? 0) + 1);
  choixPeriode.append(creerOption("", "Toutes les dates"));
  for (const [cle, n] of mois) choixPeriode.append(creerOption(cle, `${texteMois(cle)} (${n})`));
  choixPeriode.value = mois.has(filtresArchives.periode) ? filtresArchives.periode : "";

  const choixJeu = creer("select");
  choixJeu.setAttribute("aria-label", "Jeu de tarot");
  choixJeu.append(creerOption("", "Tous les jeux"));
  for (const j of Object.values(JEUX_TAROT)) choixJeu.append(creerOption(j.id, j.nom));
  choixJeu.value = filtresArchives.jeu;

  barre.append(recherche, choixPeriode, choixJeu);

  // Nuage de tags : chaque tag utilisé, avec son nombre de tirages
  const compteTags = new Map();
  for (const t of tous) for (const tg of t.tags ?? []) compteTags.set(tg, (compteTags.get(tg) ?? 0) + 1);
  const nuage = creer("div", "archives-tags");
  const tagsTries = [...compteTags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
  for (const [tg, n] of tagsTries) {
    const b = creer("button", "tag" + (filtresArchives.tags.has(tg) ? " trouve" : ""));
    b.type = "button";
    b.append(creer("span", null, tg), creer("small", null, String(n)));
    b.setAttribute("aria-pressed", String(filtresArchives.tags.has(tg)));
    b.addEventListener("click", () => {
      const actif = !filtresArchives.tags.has(tg);
      actif ? filtresArchives.tags.add(tg) : filtresArchives.tags.delete(tg);
      // Mise à jour sur place (pas de redessin de toute la page : plus fluide)
      b.classList.toggle("trouve", actif);
      b.setAttribute("aria-pressed", String(actif));
      dessinerResultats();
    });
    nuage.append(b);
  }

  const resultats = creer("div", "archives-resultats");
  zone.append(barre, ...(tagsTries.length ? [nuage] : []), resultats);

  // --- Résultats (redessinés à chaque changement de filtre) ---
  const dessinerResultats = () => {
    const visibles = tous.filter((t) => tiragePasseFiltres(t, filtresArchives));
    const filtreActif = filtresArchives.texte || filtresArchives.periode || filtresArchives.jeu || filtresArchives.tags.size;

    const ligne = creer("div", "archives-compte");
    ligne.append(creer("span", null, filtreActif ? `${visibles.length} tirage${visibles.length > 1 ? "s" : ""} sur ${tous.length}` : ""));
    if (filtreActif) {
      ligne.append(bouton("Effacer les filtres", "btn-discret", () => {
        Object.assign(filtresArchives, { texte: "", periode: "", jeu: "", tags: new Set() });
        rendre();
      }));
    }

    const blocs = [ligne];
    if (!visibles.length) {
      blocs.push(creer("p", "vide", "Aucun tirage ne correspond à ces filtres."));
    } else {
      // Groupés par mois, du plus récent au plus ancien
      const parMois = new Map();
      for (const t of visibles) {
        const cle = t.date.slice(0, 7);
        if (!parMois.has(cle)) parMois.set(cle, []);
        parMois.get(cle).push(t);
      }
      for (const [cle, liste] of parMois) {
        const titre = creer("h2", "section-titre", texteMois(cle));
        titre.append(creer("span", "compteur", String(liste.length)));
        const grille = creer("div", "grille-cartes grille-rituels");
        grille.append(...liste.map((t) => carteTirage(t, filtresArchives.texte)));
        blocs.push(titre, grille);
      }
    }
    resultats.replaceChildren(...blocs);
  };
  dessinerResultats();

  // La recherche texte redessine seulement les résultats (le champ garde le focus)
  recherche.addEventListener("input", () => {
    filtresArchives.texte = recherche.value.trim();
    dessinerResultats();
  });
  choixPeriode.addEventListener("change", () => {
    filtresArchives.periode = choixPeriode.value;
    dessinerResultats();
  });
  choixJeu.addEventListener("change", () => {
    filtresArchives.jeu = choixJeu.value;
    dessinerResultats();
  });
}

function creerOption(valeur, texte) {
  const o = creer("option", null, texte);
  o.value = valeur;
  return o;
}

// ======================================================
//  Vue « fiche d'un tirage »
// ======================================================
async function afficherFicheTirage(zone, { id }) {
  const t = await lireUn("tirages", id);
  zone.append(lienRetour());
  if (!t) {
    zone.append(creer("p", "vide", "Ce tirage n'existe plus (il a peut-être été supprimé)."));
    return;
  }
  const jeu = JEUX_TAROT[t.jeu] ?? JEUX_TAROT.rws;
  const type = TYPES_TIRAGE[t.typeTirage] ?? TYPES_TIRAGE.libre;

  const fiche = creer("article", "fiche-tirage");
  if (messageFicheTirage) {
    fiche.append(creer("p", "message-tirage ok", messageFicheTirage));
    messageFicheTirage = null;
  }
  fiche.append(
    creer("p", "surtitre", "Tirage du " + texteDate(t, false)),
    creer("h1", null, t.intention || "Tirage sans intention"),
    creer("p", "sous-titre", `${jeu.nom} · ${type.nom} · ${t.cartes.length} carte${t.cartes.length > 1 ? "s" : ""}`)
  );

  // Tags : un clic affiche les Archives filtrées sur ce tag
  if (t.tags?.length) {
    const tags = creer("div", "tags");
    for (const tg of t.tags) {
      const b = creer("button", "tag", tg);
      b.type = "button";
      b.title = `Voir les tirages avec le mot-clé « ${tg} »`;
      b.addEventListener("click", () => naviguer("archives", { tag: tg }));
      tags.append(b);
    }
    fiche.append(tags);
  }

  const actions = creer("div", "fiche-actions");
  const btnModifier = bouton("Modifier", "", () => naviguer("tirage", { id: t.id }));
  btnModifier.prepend(icone("crayon"));
  actions.append(btnModifier, boutonPdf(() => pdfTirage(t)), bouton("Supprimer", "btn-danger", () => supprimerTirageDepuisFiche(t)));
  fiche.append(actions);

  // Les cartes, à leur position (mise en page selon le type de tirage)
  const blocCartes = creer("section", "bloc");
  blocCartes.append(creer("h2", null, "Les cartes"), dispositionTirage(t));
  fiche.append(blocCartes);

  // L'Écho de l'Univers
  const echo = creer("section", "bloc bloc-echo");
  echo.append(creer("h2", null, "L'Écho de l'Univers"));
  echo.append(t.echo ? creer("p", null, t.echo) : creer("p", "vide", "Aucune lecture écrite pour ce tirage."));
  fiche.append(echo);

  zone.append(fiche);
}

// Mise en page des cartes :
//   - tirage libre : en ligne, par position (places libres visibles) ;
//   - modèle (3 cartes, croix…) : chaque carte à sa case, avec son intitulé au-dessus.
function dispositionTirage(t) {
  const parPosition = new Map(t.cartes.map((c) => [c.position, c]));
  const type = TYPES_TIRAGE[t.typeTirage];

  if (type?.positions) {
    const conteneur = creer("div", "disposition disposition-modele");
    remplirModele(conteneur, type, intitulesTirage(t.typeTirage, t.intitules), (p) => figureCarte(t, p, parPosition.get(p)));
    appliquerFormat(conteneur, JEUX_TAROT[t.jeu]);
    return conteneur;
  }

  const conteneur = creer("div", "disposition disposition-libre");
  appliquerFormat(conteneur, JEUX_TAROT[t.jeu]);
  const derniere = Math.max(0, ...t.cartes.map((c) => c.position));
  for (let p = 1; p <= derniere; p++) conteneur.append(figureCarte(t, p, parPosition.get(p)));
  return conteneur;
}

// Une carte de la fiche (ou une place restée libre)
function figureCarte(t, p, pose) {
  const carte = pose && carteTarot(t.jeu, pose.carteId);
  const bloc = creer("figure", "position" + (pose?.renversee ? " renversee" : "") + (carte ? "" : " position-absente"));
  bloc.append(creer("span", "position-numero", String(p)));
  const image = creer("div", "position-image");
  if (carte) image.append(imageCarte(carte, { renversee: pose.renversee }));
  const legende = creer("figcaption", "position-nom", carte ? carte.nom : "Position libre");
  if (pose?.renversee) legende.append(creer("small", null, "renversée"));
  bloc.append(image, legende);
  return bloc;
}

async function supprimerTirageDepuisFiche(t) {
  if (!confirm(`Supprimer définitivement le tirage du ${texteDate(t, false)} ?`)) return;
  await supprimer("tirages", t.id);
  for (let i = historique.length - 1; i >= 0; i--) {
    const h = historique[i];
    if ((h.vue === "tirageFiche" || h.vue === "tirage") && h.params.id === t.id) historique.splice(i, 1);
  }
  if (edition?.id === t.id) edition = null;
  await naviguer("archives", {}, { remplacer: true });
}
