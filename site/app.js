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
let activeSearch = 0;
let activeController = null;
let lastOpenLibraryRequest = 0;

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

function render(items, { status, emptyMessage, externalSearchUrl } = {}) {
  results.replaceChildren();
  count.textContent = status || `${items.length} résultat${items.length === 1 ? "" : "s"}`;
  results.setAttribute("aria-busy", "false");

  if (!items.length) {
    results.append(element("p", "empty", emptyMessage || "Aucun résultat dans le catalogue local."));
    if (externalSearchUrl) {
      const link = element("a", "empty-link", "Ouvrir cette recherche dans Open Library");
      link.href = externalSearchUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      results.append(link);
    }
    return;
  }

  for (const book of items) {
    const card = element("article", "book");
    card.append(element("h3", "", book.title));
    card.append(element("p", "authors", book.authors || "Auteur non renseigné"));
    if (book.year) card.append(element("p", "year", String(book.year)));
    card.append(element("p", "description", book.description));
    if (book.subjects?.length) card.append(element("p", "subjects", book.subjects.join(" · ")));
    if (book.sourceNote) card.append(element("p", "source-note", book.sourceNote));

    const links = element("div", "book-links");
    const source = element("a", "", book.sourceLabel || "Lire chez OpenStax");
    source.href = book.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    links.append(source);
    if (book.license) {
      const license = element("a", "", "Licence et conditions");
      license.href = book.license;
      license.target = "_blank";
      license.rel = "noopener noreferrer";
      links.append(license);
    }
    card.append(links);
    results.append(card);
  }
}

function localMatchesFor(term) {
  const terms = normalize(term).trim().split(/\s+/).filter(Boolean);
  return catalog.filter((book) => {
    const searchable = normalize([
      book.title,
      book.authors,
      book.description,
      ...book.subjects,
    ].join(" "));
    return terms.every((part) => searchable.includes(part));
  });
}

function openLibrarySearchUrl(term) {
  const url = new URL("https://openlibrary.org/search");
  url.searchParams.set("q", `${term} AND ebook_access:public`);
  return url.href;
}

function sanitizeQuery(value) {
  return value
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function openLibraryRecords(docs) {
  return docs
    .filter((doc) => doc.ebook_access === "public" && doc.title && doc.key)
    .map((doc) => ({
      title: doc.title,
      authors: Array.isArray(doc.author_name) ? doc.author_name.slice(0, 3).join(", ") : "",
      year: doc.first_publish_year,
      description: "Open Library signale un accès complet public à une édition. Vérifie la fiche et les droits applicables avant toute réutilisation.",
      subjects: [],
      sourceNote: "Open Library · accès complet signalé",
      source: `https://openlibrary.org${doc.key}`,
      sourceLabel: "Fiche Open Library",
      license: "",
    }));
}

async function runSearch(rawTerm) {
  const term = sanitizeQuery(rawTerm);
  const runId = ++activeSearch;
  if (activeController) activeController.abort();

  for (const input of queryInputs) input.value = rawTerm;
  const localMatches = term ? localMatchesFor(term) : catalog;
  const externalSearchUrl = term.length >= 2 ? openLibrarySearchUrl(term) : "";

  if (term.length < 2) {
    render(localMatches, {
      status: `${localMatches.length} résultat${localMatches.length === 1 ? "" : "s"} local${localMatches.length === 1 ? "" : "s"}`,
      emptyMessage: "Saisis au moins deux caractères pour lancer aussi la recherche Open Library.",
    });
    return;
  }

  results.setAttribute("aria-busy", "true");
  render(localMatches, {
    status: "Recherche locale et Open Library…",
    emptyMessage: "Aucun résultat local pour l’instant. Recherche Open Library en cours…",
  });
  results.setAttribute("aria-busy", "true");

  const wait = Math.max(0, 1000 - (Date.now() - lastOpenLibraryRequest));
  if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
  if (runId !== activeSearch) return;

  const controller = new AbortController();
  activeController = controller;
  const timeout = window.setTimeout(() => controller.abort(), 9000);
  lastOpenLibraryRequest = Date.now();
  const apiUrl = new URL("https://openlibrary.org/search.json");
  apiUrl.searchParams.set("q", `${term} AND ebook_access:public`);
  apiUrl.searchParams.set("fields", "key,title,author_name,first_publish_year,ebook_access");
  apiUrl.searchParams.set("limit", "20");

  try {
    const response = await fetch(apiUrl, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Open Library indisponible");
    const data = await response.json();
    if (runId !== activeSearch) return;

    const localTitles = new Set(localMatches.map((book) => normalize(book.title)));
    const remote = openLibraryRecords(Array.isArray(data.docs) ? data.docs : [])
      .filter((book) => !localTitles.has(normalize(book.title)));
    const merged = [...localMatches, ...remote];
    const displayed = `${merged.length} référence${merged.length === 1 ? "" : "s"} affichée${merged.length === 1 ? "" : "s"}`;
    const localStatus = `${localMatches.length} notice locale${localMatches.length === 1 ? "" : "s"}`;
    const status = `${displayed} · ${localStatus} · ${remote.length} Open Library`;
    render(merged, {
      status,
      emptyMessage: "Aucun résultat avec accès complet public trouvé dans ces catalogues.",
      externalSearchUrl,
    });
  } catch (error) {
    if (runId !== activeSearch) return;
    if (error.name === "AbortError" && controller.signal.aborted) {
      render(localMatches, {
        status: `${localMatches.length} résultat${localMatches.length === 1 ? "" : "s"} local${localMatches.length === 1 ? "" : "s"} · Open Library n’a pas répondu à temps`,
        emptyMessage: "Open Library n’a pas répondu à temps. Tu peux ouvrir directement la recherche sur sa fiche.",
        externalSearchUrl,
      });
    } else {
      render(localMatches, {
        status: `${localMatches.length} résultat${localMatches.length === 1 ? "" : "s"} local${localMatches.length === 1 ? "" : "s"} · Open Library indisponible`,
        emptyMessage: "Open Library ne répond pas. Tu peux réessayer ou ouvrir la recherche sur son site.",
        externalSearchUrl,
      });
    }
  } finally {
    window.clearTimeout(timeout);
    if (activeController === controller) activeController = null;
  }

  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  document.querySelector("#catalogue").scrollIntoView({ behavior, block: "start" });
}

for (const form of forms) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    runSearch(form === forms[0] ? queryInputs[0].value : queryInputs[1].value);
  });
}

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => runSearch(button.dataset.search));
});

noticeButton.addEventListener("click", () => noticeDialog.close());
noticeDialog.showModal();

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
    render(catalog, { status: `${catalog.length} notices locales` });
  })
  .catch(() => {
    count.textContent = "Catalogue local indisponible";
    results.setAttribute("aria-busy", "false");
    results.append(element("p", "empty", "Le catalogue local n’a pas pu être chargé. Essaie une recherche Open Library ou consulte le code source."));
  });
