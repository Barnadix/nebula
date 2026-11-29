// ======================================================
//  Nebula – page « Paramètres » (vue "parametres", bouton ⚙ en bas du menu)
// ======================================================
// Ce qu'on règle rarement, rangé hors du menu (validé par Raphaël le 29.11.2026) :
//   Mon profil      : prénom (salutation de l'Accueil), événements du calendrier
//   Synchronisation : bouton qui ouvre la fenêtre technique (dépôt, clé) ;
//                     l'ÉTAT de la synchro reste, lui, visible en bas du menu
//   Sauvegarde      : Exporter / Importer, état du stockage
//   À propos        : version, droits, crédits

const VERSION_NEBULA = "1.0";
const DATE_VERSION = "29.11.2026";
const AUTEUR_NEBULA = "Raphaël Grangier";

// Petites mentions en bas du menu, comme dans une vraie app
document.getElementById("pied-mentions").textContent = `Nebula ${VERSION_NEBULA} · © 2026 ${AUTEUR_NEBULA}`;
document.getElementById("btn-parametres").addEventListener("click", () => naviguer("parametres"));

async function afficherParametres(zone) {
  const entete = creer("div", "entete-vue");
  const textes = creer("div");
  textes.append(creer("p", "surtitre", "Nebula"), creer("h1", null, "Paramètres"));
  entete.append(textes);

  // --- Mon profil ---
  const profil = creer("section", "bloc bloc-parametres");
  const prenom = creer("input");
  prenom.value = lirePrenom();
  prenom.placeholder = "Ton prénom";
  prenom.maxLength = 30;
  prenom.autocomplete = "given-name";
  const confirmation = creer("small", "parametres-ok");
  const enregistrerPrenom = () => {
    ecrirePrenom(prenom.value.trim());
    confirmation.textContent = prenom.value.trim() ? "✓ Enregistré" : "✓ Prénom retiré";
    setTimeout(() => (confirmation.textContent = ""), 2000);
  };
  prenom.addEventListener("change", enregistrerPrenom);
  prenom.addEventListener("keydown", (e) => { if (e.key === "Enter") prenom.blur(); });
  const labelPrenom = creer("label", "champ-parametre");
  labelPrenom.append(creer("span", "champ-titre", "Prénom"), prenom, confirmation);
  const aidePrenom = creer("p", "aide-parametre", "Pour la salutation de l'Accueil (« Bonsoir, … »). Gardé sur cet appareil.");

  // Familles d'événements du calendrier (toutes cochées par défaut)
  const choisies = famillesCalendrier();
  const cases = creer("div", "cases-calendrier");
  for (const [cle, f] of Object.entries(FAMILLES_CALENDRIER)) {
    const c = creer("input");
    c.type = "checkbox";
    c.checked = choisies.includes(cle);
    c.addEventListener("change", () => {
      enregistrerFamillesCalendrier([...cases.querySelectorAll("input")].filter((x) => x.checked).map((x) => x.dataset.cle));
    });
    c.dataset.cle = cle;
    const label = creer("label", "case-parametre");
    label.append(c, creer("span", "case-symbole", f.symbole), creer("span", null, f.nom));
    cases.append(label);
  }
  profil.append(
    creer("h2", null, "Mon profil"),
    labelPrenom,
    aidePrenom,
    creer("h3", null, "Calendrier de l'Accueil"),
    creer("p", "aide-parametre", "Les événements à afficher (hémisphère nord) :"),
    cases
  );

  // --- Synchronisation (la partie technique reste derrière le bouton) ---
  const synchro = creer("section", "bloc bloc-parametres");
  const btnSynchro = bouton("Synchronisation…", "", ouvrirFenetreSynchro);
  synchro.append(
    creer("h2", null, "Synchronisation"),
    creer("p", "aide-parametre", "Tes données voyagent entre le PC et la tablette par ton dépôt GitHub privé. L'état et l'heure de la dernière synchronisation sont affichés en bas du menu (un clic dessus synchronise tout de suite)."),
    btnSynchro
  );

  // --- Sauvegarde ---
  const sauvegarde = creer("section", "bloc bloc-parametres");
  const actions = creer("div", "parametres-actions");
  actions.append(
    bouton("Exporter", "", telechargerSauvegarde),
    bouton("Importer…", "", () => document.getElementById("input-import").click())
  );
  const etat = creer("p", "aide-parametre");
  etat.id = "etat-stockage";
  sauvegarde.append(
    creer("h2", null, "Sauvegarde"),
    creer("p", "aide-parametre", "Exporter télécharge toute ta base dans un fichier .json ; Importer remplace la base par celle d'un fichier (après confirmation)."),
    actions,
    etat
  );

  // --- À propos ---
  const apropos = creer("section", "bloc bloc-parametres");
  const credits = creer("ul", "liste-credits");
  for (const ligne of [
    "Tarot Rider-Waite-Smith : illustrations de Pamela Colman Smith (1909), domaine public.",
    "Oracle de Belline : dessins du Mage Edmond (vers 1845), domaine public ; édition Grimaud (1961).",
    "Calculs de la lune et du soleil : d'après Jean Meeus, « Astronomical Algorithms ».",
    "Fiches PDF : bibliothèque jsPDF (licence MIT).",
  ]) credits.append(creer("li", null, ligne));
  apropos.append(
    creer("h2", null, "À propos"),
    creer("p", null, `Nebula ${VERSION_NEBULA} · version du ${DATE_VERSION}`),
    creer("p", "aide-parametre", `© 2026 ${AUTEUR_NEBULA}. Tous droits réservés.`),
    credits
  );

  zone.append(entete, profil, synchro, sauvegarde, apropos);
  afficherEtatStockage(etat); // remplit l'état du stockage (sauvegarde.js)
}
