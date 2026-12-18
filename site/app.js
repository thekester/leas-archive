const form = document.querySelector("#search-form");
const query = document.querySelector("#query");
const results = document.querySelector("#results");
const count = document.querySelector("#count");
let catalog = [];

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr");
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function render(items) {
  results.replaceChildren();
  count.textContent = `${items.length} ressource${items.length === 1 ? "" : "s"}`;
  results.setAttribute("aria-busy", "false");

  if (!items.length) {
    results.append(element("p", "empty", "Aucun résultat. Essaie un autre titre, auteur ou sujet."));
    return;
  }

  for (const book of items) {
    const card = element("article", "card");
    card.append(element("h3", "", book.title));
    card.append(element("p", "authors", book.authors));
    card.append(element("p", "description", book.description));
    card.append(element("p", "tags", book.subjects.join(" · ")));

    const links = element("div", "card-links");
    const source = element("a", "", "Lire chez OpenStax");
    source.href = book.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    const license = element("a", "", "Voir la licence");
    license.href = book.license;
    license.target = "_blank";
    license.rel = "noopener noreferrer";
    links.append(source, license);
    card.append(links);
    results.append(card);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
  const matches = catalog.filter((book) => {
    const searchable = normalize([
      book.title,
      book.authors,
      book.description,
      ...book.subjects,
    ].join(" "));
    return terms.every((term) => searchable.includes(term));
  });
  render(matches);
});

fetch("catalog.json")
  .then((response) => {
    if (!response.ok) throw new Error("catalogue indisponible");
    return response.json();
  })
  .then((data) => {
    if (!Array.isArray(data)) throw new Error("format de catalogue invalide");
    catalog = data;
    render(catalog);
  })
  .catch(() => {
    count.textContent = "Catalogue indisponible";
    results.setAttribute("aria-busy", "false");
    results.append(element("p", "empty", "Le catalogue n’a pas pu être chargé. Recharge la page ou consulte le code source."));
  });
