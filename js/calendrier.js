// ======================================================
//  Nebula – calendrier de sorcière (Accueil)
// ======================================================
// 4 familles d'événements, toutes CALCULÉES (aucune liste à tenir à jour) :
//   sabbats  : les 8 fêtes de la Roue de l'année (hémisphère nord)
//   lunes    : les pleines lunes (esbats) et leur nom traditionnel ; « Lune bleue »
//              = 2ᵉ pleine lune d'un même mois
//   signes   : l'entrée du Soleil dans chaque signe du zodiaque
//   fetes    : fêtes populaires liées : Chandeleur, Walpurgis, Saint-Jean, Douze nuits de Yule
// Solstices, équinoxes et signes : position du Soleil (Meeus, « Astronomical
// Algorithms », ch. 25, précision ≈ 0,01° soit environ 15 minutes) ; pleines lunes : lune.js.
// Les textes de sens sont des résumés rédigés pour Nebula.

const FAMILLES_CALENDRIER = {
  sabbats: { nom: "Sabbats (Roue de l'année)", symbole: "✦" },
  lunes: { nom: "Pleines lunes (esbats)", symbole: "○" },
  signes: { nom: "Entrée du Soleil dans les signes", symbole: "☉" },
  fetes: { nom: "Fêtes populaires (Chandeleur, Walpurgis, Saint-Jean…)", symbole: "❀" },
};

// --- Familles affichées (Paramètres → Mon profil) : toutes par défaut ---
const CLE_FAMILLES_CALENDRIER = "nebula.calendrier.familles";
function famillesCalendrier() {
  try {
    const l = JSON.parse(localStorage.getItem(CLE_FAMILLES_CALENDRIER));
    if (Array.isArray(l)) return l.filter((f) => FAMILLES_CALENDRIER[f]);
  } catch { /* défaut */ }
  return Object.keys(FAMILLES_CALENDRIER);
}
function enregistrerFamillesCalendrier(liste) {
  try { localStorage.setItem(CLE_FAMILLES_CALENDRIER, JSON.stringify(liste)); } catch { /* ignoré */ }
}

// ======================================================
//  Position du Soleil
// ======================================================
// Longitude apparente du Soleil (degrés, 0 à 360) pour un jour julien
function longitudeSoleil(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = rad(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const omega = rad(125.04 - 1934.136 * T);
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega);
  return ((lambda % 360) + 360) % 360;
}

// Instant où le Soleil atteint la longitude « cible » (0 = équinoxe de printemps,
// 90 = solstice d'été…), en partant d'une date approchée. Corrections successives
// (méthode de Meeus) : chaque degré d'écart ≈ 1 jour.
function instantSoleil(cible, dateApprochee) {
  let jd = dateVersJourJulien(dateApprochee);
  for (let i = 0; i < 8; i++) {
    const ecart = ((cible - longitudeSoleil(jd) + 540) % 360) - 180; // −180…180
    jd += 58 * Math.sin(rad(ecart));
    if (Math.abs(ecart) < 0.0001) break;
  }
  return jourJulienVersDate(jd);
}

// ======================================================
//  Les événements d'une année
// ======================================================
const SIGNES = [
  { nom: "Bélier", glyphe: "♈", sens: "Élan, courage et nouveaux départs : le moment d'oser." },
  { nom: "Taureau", glyphe: "♉", sens: "Ancrage, sensualité et abondance : on cultive et on savoure." },
  { nom: "Gémeaux", glyphe: "♊", sens: "Communication, curiosité, échanges : propice aux messages et aux études." },
  { nom: "Cancer", glyphe: "♋", sens: "Foyer, famille et émotions : protection de la maison, magie lunaire." },
  { nom: "Lion", glyphe: "♌", sens: "Rayonnement, créativité, confiance : briller et célébrer." },
  { nom: "Vierge", glyphe: "♍", sens: "Ordre, santé et soin : tri, purification, travail des plantes." },
  { nom: "Balance", glyphe: "♎", sens: "Harmonie, relations et beauté : rééquilibrer et apaiser." },
  { nom: "Scorpion", glyphe: "♏", sens: "Transformation et mystère : magie profonde, lâcher-prise, renaissance." },
  { nom: "Sagittaire", glyphe: "♐", sens: "Expansion, voyages et sagesse : viser loin, s'ouvrir." },
  { nom: "Capricorne", glyphe: "♑", sens: "Ambition, structure, persévérance : poser des bases solides." },
  { nom: "Verseau", glyphe: "♒", sens: "Liberté, innovation et amitié : rêver le futur, se relier aux autres." },
  { nom: "Poissons", glyphe: "♓", sens: "Intuition, rêve et compassion : divination, méditation, guérison." },
];

const SENS_SABBATS = {
  samhain: "Nouvel an celtique : le voile entre les mondes s'amincit. On honore les ancêtres, on fait le bilan et l'on pratique la divination.",
  yule: "La nuit la plus longue : le soleil renaît. Fête de la lumière qui revient, de l'espoir et des vœux pour l'année.",
  imbolc: "Le réveil de la terre sous la neige. Purification, bougies, nouveaux projets ; fête de Brigid.",
  ostara: "Jour et nuit égaux, la vie reprend. Équilibre, fertilité : on sème ses intentions.",
  beltane: "Fête du feu et de la fertilité : union, passion, abondance ; feux de joie et fleurs de mai.",
  litha: "Le jour le plus long, apogée du soleil : force, réussite, cueillette des herbes magiques.",
  lughnasadh: "Première moisson, celle du blé : gratitude, partage du pain, récolter ce que l'on a semé.",
  mabon: "Seconde moisson et nouvel équilibre : remerciements, bilan, préparation à l'introspection de l'hiver.",
};

// Noms traditionnels des pleines lunes, par mois (janvier = 0)
const NOMS_PLEINES_LUNES = [
  "Lune du Loup", "Lune de Neige", "Lune des Vers", "Lune Rose", "Lune des Fleurs", "Lune des Fraises",
  "Lune du Cerf", "Lune de l'Esturgeon", "Lune des Moissons", "Lune du Chasseur", "Lune du Castor", "Lune Froide",
];
const SENS_PLEINE_LUNE = "Esbat : temps fort de l'intuition, de la divination et de la gratitude ; on recharge ses pierres et l'on prépare l'eau de lune.";
const SENS_LUNE_BLEUE = "Deuxième pleine lune du mois, plus rare : réputée amplifier les intentions et les rituels.";

const jourLocal = (a, m, j) => new Date(a, m, j, 12, 0); // midi : évite les décalages d'heure

function evenementsAnnee(annee) {
  const ev = [];
  const ajouter = (famille, date, nom, sous, sens, cle = null) => ev.push({ famille, date, nom, sous, sens, cle });

  // Sabbats : 4 dates fixes + solstices et équinoxes calculés
  ajouter("sabbats", jourLocal(annee, 1, 1), "Imbolc", "Fête de la lumière naissante", SENS_SABBATS.imbolc, "imbolc");
  ajouter("sabbats", instantSoleil(0, jourLocal(annee, 2, 20)), "Ostara", "Équinoxe de printemps", SENS_SABBATS.ostara, "ostara");
  ajouter("sabbats", jourLocal(annee, 4, 1), "Beltane", "Fête du feu et de mai", SENS_SABBATS.beltane, "beltane");
  ajouter("sabbats", instantSoleil(90, jourLocal(annee, 5, 21)), "Litha", "Solstice d'été", SENS_SABBATS.litha, "litha");
  ajouter("sabbats", jourLocal(annee, 7, 1), "Lughnasadh", "Première moisson", SENS_SABBATS.lughnasadh, "lughnasadh");
  ajouter("sabbats", instantSoleil(180, jourLocal(annee, 8, 22)), "Mabon", "Équinoxe d'automne", SENS_SABBATS.mabon, "mabon");
  ajouter("sabbats", jourLocal(annee, 9, 31), "Samhain", "Nouvel an celtique", SENS_SABBATS.samhain, "samhain");
  ajouter("sabbats", instantSoleil(270, jourLocal(annee, 11, 21)), "Yule", "Solstice d'hiver", SENS_SABBATS.yule, "yule");

  // Entrée du Soleil dans les signes (Bélier = 0°, Taureau = 30°…), vers le 20 de chaque mois
  SIGNES.forEach((s, i) => {
    const date = instantSoleil(i * 30, jourLocal(annee, (2 + i) % 12, 20));
    // ︎ : affiche le symbole du signe comme un caractère, pas comme un emoji coloré
    ajouter("signes", date, `Le Soleil entre en ${s.nom}`, s.glyphe + "︎ " + s.nom, s.sens);
  });

  // Pleines lunes de l'année (k + 0,5 = pleine lune de la lunaison k)
  const debut = new Date(annee, 0, 1), fin = new Date(annee + 1, 0, 1);
  let k = Math.floor((dateVersJourJulien(debut) - 2451550.09766) / MOIS_SYNODIQUE) - 1;
  const parMois = new Map();
  for (; ; k++) {
    const date = instantPhase(k + 0.5);
    if (date >= fin) break;
    if (date < debut) continue;
    const mois = date.getMonth();
    const bleue = parMois.has(mois);
    parMois.set(mois, true);
    ajouter("lunes", date, bleue ? "Lune bleue" : NOMS_PLEINES_LUNES[mois], "Pleine lune", bleue ? SENS_LUNE_BLEUE : SENS_PLEINE_LUNE);
  }

  // Fêtes populaires
  ajouter("fetes", jourLocal(annee, 1, 2), "Chandeleur", "Fête des chandelles",
    "Héritière d'Imbolc : on allume des bougies pour appeler la lumière, et l'on fait des crêpes dorées comme le soleil.");
  ajouter("fetes", jourLocal(annee, 3, 30), "Nuit de Walpurgis", "La veille de Beltane",
    "Grande nuit des sorcières de la tradition germanique : feux, protection de la maison et des bêtes, rassemblements.");
  ajouter("fetes", jourLocal(annee, 5, 24), "Saint-Jean", "Feux et herbes de la Saint-Jean",
    "Proche de Litha : on cueille à l'aube les herbes de la Saint-Jean (millepertuis, armoise, sureau…), réputées plus puissantes ce jour-là.");
  ajouter("fetes", jourLocal(annee, 11, 25), "Les Douze nuits de Yule", "Du 25 décembre au 6 janvier",
    "Chaque nuit annoncerait un mois de l'année à venir : temps propice à la divination, aux rêves et aux vœux.");

  return ev;
}

// Événements de « debut » à « fin » (familles choisies), du plus proche au plus lointain
function evenementsEntre(debut, fin, familles = famillesCalendrier()) {
  const liste = [];
  for (let a = debut.getFullYear(); a <= fin.getFullYear(); a++) liste.push(...evenementsAnnee(a));
  // Un événement « du jour » reste affiché toute la journée
  const depuis = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate());
  // Tri par jour ; le même jour, le sabbat passe avant la fête, la lune et le signe
  // (ex. le 21 décembre : « Yule » avant « Le Soleil entre en Capricorne »)
  const priorite = ["sabbats", "fetes", "lunes", "signes"];
  const jour = (d) => d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
  return liste
    .filter((e) => familles.includes(e.famille) && e.date >= depuis && e.date < fin)
    .sort((a, b) => jour(a.date) - jour(b.date) || priorite.indexOf(a.famille) - priorite.indexOf(b.famille) || a.date - b.date);
}

// « aujourd'hui », « demain », « dans 23 jours »
function delaiEvenement(date, maintenant = new Date()) {
  const jour = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const n = Math.round((jour(date) - jour(maintenant)) / 86400000);
  return n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`;
}

const formatJourEvenement = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// ======================================================
//  Fenêtre « Calendrier » (2 prochains mois)
// ======================================================
let dlgCalendrier = null;
function ouvrirCalendrier() {
  if (!dlgCalendrier) {
    dlgCalendrier = creer("dialog", "dialogue dialogue-calendrier");
    dlgCalendrier.setAttribute("aria-label", "Calendrier des 2 prochains mois");
    document.body.append(dlgCalendrier);
  }
  const maintenant = new Date();
  const fin = new Date(maintenant.getFullYear(), maintenant.getMonth() + 2, maintenant.getDate() + 1);
  const familles = famillesCalendrier();
  const evenements = evenementsEntre(maintenant, fin, familles);

  const liste = creer("ol", "liste-evenements");
  for (const e of evenements) {
    const li = creer("li", "evenement evenement-" + e.famille);
    const date = creer("div", "evenement-date");
    date.append(creer("strong", null, String(e.date.getDate())), creer("small", null, e.date.toLocaleDateString("fr-FR", { month: "short" })));
    const textes = creer("div", "evenement-textes");
    const titre = creer("p", "evenement-titre");
    titre.append(creer("span", "evenement-symbole", FAMILLES_CALENDRIER[e.famille].symbole), creer("strong", null, e.nom));
    textes.append(
      titre,
      creer("p", "evenement-sous", `${e.sous} · ${formatJourEvenement.format(e.date)} · ${delaiEvenement(e.date, maintenant)}`),
      creer("p", "evenement-sens", e.sens)
    );
    li.append(date, textes);
    liste.append(li);
  }

  const pied = creer("div", "pied-dialogue");
  pied.append(
    bouton("Choisir les événements", "btn-discret", () => { dlgCalendrier.close(); naviguer("parametres"); }),
    bouton("Fermer", "btn-principal", () => dlgCalendrier.close())
  );
  dlgCalendrier.replaceChildren(
    creer("h2", null, "Calendrier de sorcière"),
    creer("p", "aide-dialogue", "Les 2 prochains mois · hémisphère nord"),
    evenements.length ? liste : creer("p", "vide", familles.length ? "Aucun événement dans les 2 prochains mois." : "Aucune famille d'événements choisie (Paramètres → Mon profil)."),
    pied
  );
  dlgCalendrier.showModal();
}
