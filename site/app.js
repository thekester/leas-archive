const forms = [
  document.querySelector("#search-form"),
  document.querySelector("#top-search-form"),
];
const queryInputs = [
  document.querySelector("#query"),
  document.querySelector("#top-query"),
];
const results = document.querySelector("#results");
const count = document.querySelector("#count");
const noticeDialog = document.querySelector("#notice-dialog");
const noticeButton = document.querySelector("#acknowledge-notice");
const themeToggle = document.querySelector("#theme-toggle");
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
    results.append(element("p", "empty", "Aucun résultat dans ce petit catalogue. Essaie un autre titre, auteur ou sujet."));
    return;
  }

  for (const book of items) {
    const card = element("article", "book");
    card.append(element("h3", "", book.title));
    card.append(element("p", "authors", book.authors));
    card.append(element("p", "description", book.description));
    card.append(element("p", "subjects", book.subjects.join(" · ")));

    const links = element("div", "book-links");
    const source = element("a", "", "Lire chez OpenStax");
    source.href = book.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    const license = element("a", "", "Licence et conditions");
    license.href = book.license;
    license.target = "_blank";
    license.rel = "noopener noreferrer";
    links.append(source, license);
    card.append(links);
    results.append(card);
  }
}

function search(value) {
  const terms = normalize(value).trim().split(/\s+/).filter(Boolean);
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
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  document.querySelector("#catalogue").scrollIntoView({ behavior, block: "start" });
}

for (const [index, form] of forms.entries()) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = queryInputs[index].value;
    queryInputs.forEach((input) => { input.value = value; });
    search(value);
  });
}

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => {
    const value = button.dataset.search;
    queryInputs.forEach((input) => { input.value = value; });
    search(value);
  });
});

function closeNotice() {
  try { localStorage.setItem("leas-archive-notice-seen-v2", "yes"); } catch { /* continue if storage is blocked */ }
  noticeDialog.close();
}

noticeButton.addEventListener("click", closeNotice);
try {
  if (localStorage.getItem("leas-archive-notice-seen-v2") !== "yes") noticeDialog.showModal();
} catch {
  noticeDialog.showModal();
}

function applyTheme(theme) {
  const light = theme === "light";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  themeToggle.setAttribute("aria-pressed", String(light));
  themeToggle.setAttribute("aria-label", light ? "Activer le thème sombre" : "Activer le thème clair");
  themeToggle.textContent = light ? "Thème sombre" : "Thème clair";
}

let savedTheme = "dark";
try { savedTheme = localStorage.getItem("leas-archive-theme") || "dark"; } catch { /* use dark theme */ }
applyTheme(savedTheme);
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(next);
  try { localStorage.setItem("leas-archive-theme", next); } catch { /* theme still works for this visit */ }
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
