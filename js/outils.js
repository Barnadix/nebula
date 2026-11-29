// ======================================================
//  Nebula – petits outils partagés par tous les fichiers
// ======================================================

// creer("h3", "titre", "Pierres") → <h3 class="titre">Pierres</h3>
// On utilise textContent (jamais innerHTML) pour le texte saisi :
// il est affiché tel quel, jamais interprété comme du code.
function creer(balise, classe, texte) {
  const el = document.createElement(balise);
  if (classe) el.className = classe;
  if (texte !== undefined && texte !== null) el.textContent = texte;
  return el;
}

// Crée un bouton avec son action au clic
function bouton(texte, classe, action) {
  const b = creer("button", "btn " + (classe || ""), texte);
  b.type = "button";
  if (action) b.addEventListener("click", action);
  return b;
}

// Transforme un texte SVG écrit PAR NOUS (illustrations, icônes) en élément.
// ⚠ Ne jamais y passer du texte saisi par l'utilisateur.
function svg(code) {
  const modele = document.createElement("template");
  modele.innerHTML = code.trim();
  return modele.content.firstElementChild;
}

// Tri alphabétique « à la française » (é, è, ç… bien placés)
const parNom = (a, b) => a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" });

// Catégories dans l'ordre choisi par l'utilisateur (glisser-déposer du menu).
// Champ "ordre" : 0, 1, 2… ; une catégorie sans ordre va à la fin, par nom.
function trierCategories(categories) {
  const rang = (c) => (Number.isInteger(c.ordre) ? c.ordre : Infinity);
  return categories.sort((a, b) => rang(a) - rang(b) || parNom(a, b));
}

// "Énergie " → "energie" : sert à comparer sans tenir compte des accents ni majuscules
function normaliser(texte) {
  return (texte ?? "").toString().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// --- Mots-clés ------------------------------------------
// À l'écran : « mots-clés », séparés par des barres obliques « / ».
// (Dans la base, le champ garde son nom : "tags" pour les éléments et les
// tirages, "motsCles" pour les rituels et les recettes.)
// La virgule est encore acceptée comme séparateur de secours, pour qu'une
// vieille habitude ne crée pas un mot-clé « amour, chance ».
const SEPARATEUR_MOTS_CLES = " / ";

// "Amour / protection /  amour" → ["amour", "protection"]
function lireTags(texte) {
  const tags = texte.split(/[\/,]/).map((t) => t.trim().toLowerCase()).filter(Boolean);
  return [...new Set(tags)];
}

// ["amour", "protection"] → "amour / protection" (pour remplir un champ de formulaire)
const texteMotsCles = (liste) => (liste ?? []).join(SEPARATEUR_MOTS_CLES);

// Texte tapé dans une recherche → liste de termes : "amour/Travail" → ["amour", "travail"]
// (sans accents ni majuscules, grâce à normaliser). Un seul terme si pas de « / ».
function termesRecherche(texte) {
  return [...new Set(String(texte ?? "").split("/").map(normaliser).filter(Boolean))];
}

// Un texte contient-il l'un des termes recherchés ? (sert au surlignage)
// correspondTerme("Amour de soi", "amour / travail") → true
function correspondTerme(texte, recherche) {
  const t = normaliser(texte);
  return termesRecherche(recherche).some((terme) => t.includes(terme));
}

// Une valeur par ligne, lignes vides ignorées
function lireLignes(texte) {
  return texte.split("\n").map((l) => l.trim()).filter(Boolean);
}

// Dessine des pastilles de tags. Les tags qui contiennent "terme" sont surlignés.
// Si "cliquable" est vrai, un clic sur un tag lance une recherche sur ce tag.
function dessinerTags(conteneur, tags, { terme = "", classe = "", cliquable = false, max = 0 } = {}) {
  const liste = max ? tags.slice(0, max) : tags;
  conteneur.replaceChildren(
    ...liste.map((tag) => {
      const el = creer(cliquable ? "button" : "span", `tag ${classe}`, tag);
      // terme peut contenir plusieurs mots-clés séparés par « / » : chacun est surligné
      if (terme && correspondTerme(tag, terme)) el.classList.add("trouve");
      if (cliquable) {
        el.type = "button";
        el.title = `Rechercher « ${tag} »`;
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          lancerRecherche(tag);
        });
      }
      return el;
    })
  );
  if (max && tags.length > max) conteneur.append(creer("span", `tag ${classe}`, `+${tags.length - max}`));
  return conteneur;
}

// Affiche une liste de sources ; les adresses web deviennent des liens
function listeSources(sources) {
  const ul = creer("ul", "liste-sources");
  for (const source of sources) {
    const li = creer("li");
    if (/^https?:\/\//i.test(source)) {
      const a = creer("a", null, source.replace(/^https?:\/\/(www\.)?/i, ""));
      a.href = source;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.append(a);
    } else {
      li.textContent = source;
    }
    ul.append(li);
  }
  return ul;
}

// --- Petites icônes (traits fins, couleur du texte) ---
const ICONES = {
  livre: '<path d="M4 5.5c3-1.2 6-1 8 .8v13c-2-1.8-5-2-8-.8zM20 5.5c-3-1.2-6-1-8 .8v13c2-1.8 5-2 8-.8z"/>',
  bocal: '<path d="M8 3h8M9 3v3c-2.5 1-4 3-4 6v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6c0-3-1.5-5-4-6V3"/><path d="M5 13h14"/>',
  tri: '<path d="M7 4v16M4 17l3 3 3-3"/><path d="M14 6h6M14 12h4M14 18h2"/>',
  cartes: '<rect x="3" y="7" width="11" height="15" rx="2"/><path d="M8 7V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-5"/>',
  renverser: '<path d="M4 11a8 8 0 0 1 14-4.5L20 8"/><path d="M20 3v5h-5"/><path d="M20 13a8 8 0 0 1-14 4.5L4 16"/><path d="M4 21v-5h5"/>',
  archives: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',
  mortier: '<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M13 11l6-7"/><path d="M8 20h8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  retour: '<path d="M15 18l-6-6 6-6"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  crayon: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  croix: '<path d="M6 6l12 12M18 6L6 18"/>',
  pdf: '<path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v5h5"/><path d="M12 11v6M9 14l3 3 3-3"/>',
};
function icone(nom) {
  return svg(`<svg viewBox="0 0 24 24" class="icone" aria-hidden="true">${ICONES[nom]}</svg>`);
}

// Redimensionne une photo choisie par l'utilisateur (max 640 px) et la
// convertit en texte "data:image/jpeg…" que l'on peut ranger dans la base.
function redimensionnerImage(fichier, max = 640) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext("2d");
      // Fond blanc : une image PNG transparente (ex. sigil noir sur fond vide)
      // deviendrait NOIRE sur noir une fois convertie en JPEG
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image illisible"));
    };
    img.src = url;
  });
}
