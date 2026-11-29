// ======================================================
//  Nebula – thèmes de couleurs (Paramètres → Apparence)
// ======================================================
// Chargé dans le <head>, AVANT l'affichage de la page : le thème choisi est posé tout de suite
// sur <html data-theme="…">, sans « flash » de l'ancien thème. Les couleurs elles-mêmes sont
// dans css/style.css (:root = Terre & sauge, html[data-theme="lavande"] = Lavande,
// html[data-theme="nuit"] = Nuit étoilée, "foret" = Forêt, "argile" = Argile).
// Le choix est gardé sur l'appareil (localStorage), comme le prénom.

const CLE_THEME = "nebula.theme";

// apercu = [menu, page, vignette, accent] : les couleurs de la petite vignette de choix
const THEMES = {
  terre: {
    nom: "Terre & sauge",
    description: "Sombre · bruns chauds, beige et vert sauge",
    barre: "#2f2822",
    apercu: ["#2f2822", "#3a3129", "#463b32", "#b5cfa8"],
  },
  lavande: {
    nom: "Lavande",
    description: "Ton moyen · bruyère et mauve rosé",
    barre: "#54404f",
    apercu: ["#54404f", "#735b6d", "#634c5e", "#e8bfd2"],
  },
  nuit: {
    nom: "Nuit étoilée",
    description: "Ton moyen · bleu nuit et argent lunaire",
    barre: "#3a4459",
    apercu: ["#3a4459", "#56627d", "#46516b", "#d8dee9"],
  },
  foret: {
    nom: "Forêt",
    description: "Sombre · verts de sous-bois et mousse dorée",
    barre: "#232c22",
    apercu: ["#232c22", "#2f3a2e", "#3a4738", "#b9d39c"],
  },
  argile: {
    nom: "Argile",
    description: "Sombre · terre cuite, terracotta et ocre",
    barre: "#3a281e",
    apercu: ["#3a281e", "#4b3427", "#5a3f30", "#e3a98a"],
  },
};

function lireTheme() {
  const cle = localStorage.getItem(CLE_THEME);
  return THEMES[cle] ? cle : "terre";
}

function appliquerTheme(cle) {
  if (!THEMES[cle]) cle = "terre";
  if (cle === "terre") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = cle;
  // Couleur de la barre du navigateur / du téléphone
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = THEMES[cle].barre;
}

function choisirTheme(cle) {
  localStorage.setItem(CLE_THEME, cle);
  appliquerTheme(cle);
}

appliquerTheme(lireTheme());
