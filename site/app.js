const forms = [
  document.querySelector("#search-form"),
  document.querySelector("#top-search-form"),
  document.querySelector("#catalog-search-form"),
];
const queryInputs = [
  document.querySelector("#query"),
  document.querySelector("#top-query"),
  document.querySelector("#catalog-query"),
];
const filtersForm = document.querySelector("#filters-form");
const sortFilter = document.querySelector("#sort-filter");
const languageFilter = document.querySelector("#language-filter");
const sourceFilter = document.querySelector("#source-filter");
const results = document.querySelector("#results");
const count = document.querySelector("#count");
const pagination = document.querySelector("#pagination");
const previousPage = document.querySelector("#previous-page");
const nextPage = document.querySelector("#next-page");
const pageLabel = document.querySelector("#page-label");
const noticeDialog = document.querySelector("#notice-dialog");
const noticeButton = document.querySelector("#acknowledge-notice");
const themeToggle = document.querySelector("#theme-toggle");
const pageSize = 10;
let catalog = [];
let rawResults = [];
let currentQuery = "";
let currentPage = 1;
let remoteCount = 0;
let remoteTotal = 0;
let activeSearch = 0;
let activeController = null;
let lastOpenLibraryRequest = 0;
let statusOverride = "";
let externalSearchUrl = "";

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

function currentFilters() {
  return {
    sort: sortFilter.value,
    language: languageFilter.value,
    source: sourceFilter.value,
  };
}

function matchesLanguage(book, selectedLanguage) {
  if (selectedLanguage === "all") return true;
  const codes = Array.isArray(book.languages) ? book.languages : [];
  if (selectedLanguage === "en") return codes.some((code) => /^(en|eng)/i.test(code));
  if (selectedLanguage === "fr") return codes.some((code) => /^(fr|fre|fra)/i.test(code));
  return false;
}

function filteredResults() {
  const { sort, language, source } = currentFilters();
  const items = rawResults.filter((book) =>
    (source === "all" || book.sourceType === source) && matchesLanguage(book, language));

  if (sort === "relevance") {
    const terms = normalize(currentQuery).split(/\s+/).filter(Boolean);
    const phrase = normalize(currentQuery);
    const score = (book) => {
      const title = normalize(book.title);
      const authors = normalize(book.authors);
      return (phrase && title.includes(phrase) ? 100 : 0)
        + terms.reduce((sum, term) => sum + (title.includes(term) ? 10 : 0) + (authors.includes(term) ? 2 : 0), 0);
    };
    items.sort((a, b) => score(b) - score(a));
  } else if (sort === "title") {
    items.sort((a, b) => a.title.localeCompare(b.title, "fr", { sensitivity: "base" }));
  } else if (sort === "newest" || sort === "oldest") {
    items.sort((a, b) => {
      const yearA = Number(a.year) || (sort === "newest" ? 0 : Number.MAX_SAFE_INTEGER);
      const yearB = Number(b.year) || (sort === "newest" ? 0 : Number.MAX_SAFE_INTEGER);
      return sort === "newest" ? yearB - yearA : yearA - yearB;
    });
  }
  return items;
}

function updateCount(total, loaded) {
  if (statusOverride) {
    count.textContent = statusOverride;
    return;
  }
  const resultLabel = `${total} résultat${total === 1 ? "" : "s"} parmi ${loaded} notice${loaded === 1 ? "" : "s"} chargée${loaded === 1 ? "" : "s"}`;
  const remoteLabel = remoteCount ? ` · ${remoteCount} notices Open Library correspondantes` : "";
  count.textContent = `${resultLabel}${remoteLabel}`;
}

function renderResults() {
  const items = filteredResults();
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  currentPage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  results.replaceChildren();
  updateCount(items.length, rawResults.length);
  results.setAttribute("aria-busy", "false");

  if (!items.length) {
    results.append(element("p", "empty", "Aucun résultat avec ces filtres dans les notices chargées."));
    if (externalSearchUrl) {
      const link = element("a", "empty-link", "Ouvrir cette recherche dans Open Library");
      link.href = externalSearchUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      results.append(link);
    }
  } else {
    for (const book of pageItems) {
      const card = element("article", "book");
      const cover = element("div", "book-cover");
      if (book.coverId && /^\d+$/.test(String(book.coverId))) {
        const image = document.createElement("img");
        image.src = `https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg?default=false`;
        image.alt = `Couverture de ${book.title}`;
        image.loading = "lazy";
        image.onerror = () => {
          image.remove();
          cover.textContent = "Couverture non disponible";
        };
        cover.append(image);
      } else {
        cover.textContent = "Couverture non disponible";
      }
      card.append(cover);
      const details = element("div", "book-details");
      details.append(element("h3", "", book.title));
      const facts = [book.authors || "Auteur non renseigné", book.year].filter(Boolean);
      details.append(element("p", "authors", facts.join(" · ")));
      if (book.publisher) details.append(element("p", "publisher", `Éditeur : ${book.publisher}`));
      if (book.description) details.append(element("p", "description", book.description));
      if (book.subjects?.length) details.append(element("p", "subjects", book.subjects.join(" · ")));
      if (book.sourceNote) details.append(element("p", "source-note", book.sourceNote));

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
      details.append(links);
      card.append(details);
      results.append(card);
    }
  }

  if (remoteTotal > remoteCount && externalSearchUrl) {
    const note = element("p", "result-limit", `Open Library annonce ${remoteTotal.toLocaleString("fr-FR")} correspondances avant affinage ; Lea’s Archive a chargé ${remoteCount} notices correspondantes parmi les 100 premières consultées.`);
    const link = element("a", "", "Continuer la recherche sur Open Library");
    link.href = externalSearchUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    note.append(" ", link);
    results.append(note);
  }

  pagination.hidden = totalPages <= 1;
  previousPage.disabled = currentPage <= 1;
  nextPage.disabled = currentPage >= totalPages;
  pageLabel.textContent = `Page ${currentPage} / ${totalPages}`;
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
  url.searchParams.set("q", term);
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

function openLibraryRecords(docs, term) {
  const terms = normalize(term).split(/\s+/).filter(Boolean);
  return docs
    .filter((doc) => {
      if (!doc.title || !doc.key) return false;
      const searchable = normalize([
        doc.title,
        ...(doc.author_name || []),
        ...(doc.publisher || []),
        ...(doc.subject || []),
        ...(doc.first_sentence || []),
      ].join(" "));
      return terms.every((part) => searchable.includes(part));
    })
    .map((doc) => ({
      title: doc.title,
      authors: Array.isArray(doc.author_name) ? doc.author_name.slice(0, 3).join(", ") : "",
      year: doc.first_publish_year,
      publisher: Array.isArray(doc.publisher) ? doc.publisher.slice(0, 2).join(", ") : "",
      coverId: doc.cover_i,
      languages: Array.isArray(doc.language) ? doc.language : [],
      description: Array.isArray(doc.first_sentence)
        ? doc.first_sentence.slice(0, 2).join(" ")
        : (typeof doc.first_sentence === "string" ? doc.first_sentence : ""),
      subjects: Array.isArray(doc.subject) ? doc.subject.slice(0, 5) : [],
      sourceNote: doc.ebook_access === "public"
        ? "Open Library · accès numérique public signalé"
        : doc.ebook_access === "borrowable"
          ? "Open Library · emprunt numérique selon disponibilité"
          : doc.ebook_access === "printdisabled"
            ? "Open Library · accès numérique contrôlé"
            : "Open Library · notice de catalogue, aucun accès numérique public signalé",
      sourceType: "openlibrary",
      source: `https://openlibrary.org${doc.key}`,
      sourceLabel: "Fiche Open Library",
      license: "",
    }));
}

function writeUrlState() {
  const params = new URLSearchParams();
  if (currentQuery) params.set("q", currentQuery);
  if (sortFilter.value !== "relevance") params.set("sort", sortFilter.value);
  if (languageFilter.value !== "all") params.set("language", languageFilter.value);
  if (sourceFilter.value !== "all") params.set("source", sourceFilter.value);
  if (currentPage > 1) params.set("page", String(currentPage));
  const queryString = params.toString();
  const nextUrl = `${window.location.pathname}${queryString ? `?${queryString}` : ""}${window.location.hash}`;
  window.history.pushState({ query: currentQuery }, "", nextUrl);
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  const allowedSorts = new Set(["relevance", "title", "newest", "oldest"]);
  const allowedLanguages = new Set(["all", "en", "fr"]);
  const allowedSources = new Set(["all", "openstax", "openlibrary"]);
  return {
    query: params.get("q") || "",
    sort: allowedSorts.has(params.get("sort")) ? params.get("sort") : "relevance",
    language: allowedLanguages.has(params.get("language")) ? params.get("language") : "all",
    source: allowedSources.has(params.get("source")) ? params.get("source") : "all",
    page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
  };
}

function applyUrlState(state) {
  sortFilter.value = state.sort;
  languageFilter.value = state.language;
  sourceFilter.value = state.source;
  currentPage = state.page;
  for (const input of queryInputs) input.value = state.query;
}

async function runSearch(rawTerm, { updateUrl = true, scroll = true } = {}) {
  const term = sanitizeQuery(rawTerm);
  const runId = ++activeSearch;
  currentQuery = term;
  document.body.classList.toggle("search-active", Boolean(term));
  currentPage = updateUrl ? 1 : currentPage;
  const requestedPage = currentPage;
  if (activeController) activeController.abort();
  for (const input of queryInputs) input.value = rawTerm;
  if (updateUrl) writeUrlState();

  const localMatches = term ? localMatchesFor(term) : catalog;
  externalSearchUrl = term.length >= 2 ? openLibrarySearchUrl(term) : "";
  rawResults = localMatches;
  remoteCount = 0;
  remoteTotal = 0;
  statusOverride = "";

  if (term.length < 2) {
    renderResults();
    return;
  }

  statusOverride = "Recherche locale et Open Library…";
  currentPage = 1;
  results.setAttribute("aria-busy", "true");
  renderResults();
  results.setAttribute("aria-busy", "true");

  const wait = Math.max(0, 1000 - (Date.now() - lastOpenLibraryRequest));
  if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
  if (runId !== activeSearch) return;

  const controller = new AbortController();
  activeController = controller;
  const timeout = window.setTimeout(() => controller.abort(), 9000);
  lastOpenLibraryRequest = Date.now();
  const apiUrl = new URL("https://openlibrary.org/search.json");
  apiUrl.searchParams.set("q", term);
  apiUrl.searchParams.set("fields", "key,title,author_name,first_publish_year,ebook_access,language,cover_i,publisher,first_sentence,subject");
  apiUrl.searchParams.set("limit", "100");

  try {
    const response = await fetch(apiUrl, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Open Library indisponible");
    const data = await response.json();
    if (runId !== activeSearch) return;

    const localTitles = new Set(localMatches.map((book) => normalize(book.title)));
    const remote = openLibraryRecords(Array.isArray(data.docs) ? data.docs : [], term)
      .filter((book) => !localTitles.has(normalize(book.title)));
    rawResults = [...localMatches, ...remote];
    remoteCount = remote.length;
    remoteTotal = Number(data.numFound) || remote.length;
    currentPage = requestedPage;
    statusOverride = "";
    renderResults();
  } catch (error) {
    if (runId !== activeSearch) return;
    remoteTotal = 0;
    currentPage = requestedPage;
    statusOverride = error.name === "AbortError"
      ? "Open Library n’a pas répondu à temps · résultats locaux affichés"
      : "Open Library indisponible · résultats locaux affichés";
    renderResults();
  } finally {
    window.clearTimeout(timeout);
    if (activeController === controller) activeController = null;
  }

  if (scroll) {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    document.querySelector("#catalogue").scrollIntoView({ behavior, block: "start" });
  }
}

for (const [index, form] of forms.entries()) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    runSearch(queryInputs[index].value);
  });
}

filtersForm.addEventListener("submit", (event) => {
  event.preventDefault();
  currentPage = 1;
  writeUrlState();
  statusOverride = "";
  renderResults();
});

previousPage.addEventListener("click", () => {
  if (currentPage <= 1) return;
  currentPage -= 1;
  writeUrlState();
  renderResults();
});

nextPage.addEventListener("click", () => {
  const totalPages = Math.ceil(filteredResults().length / pageSize);
  if (currentPage >= totalPages) return;
  currentPage += 1;
  writeUrlState();
  renderResults();
});

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => runSearch(button.dataset.search));
});

window.addEventListener("popstate", () => {
  const state = readUrlState();
  applyUrlState(state);
  runSearch(state.query, { updateUrl: false, scroll: false });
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

const initialState = readUrlState();
applyUrlState(initialState);
fetch("catalog.json")
  .then((response) => {
    if (!response.ok) throw new Error("catalogue indisponible");
    return response.json();
  })
  .then((data) => {
    if (!Array.isArray(data)) throw new Error("format de catalogue invalide");
    catalog = data.map((book) => ({
      ...book,
      sourceType: "openstax",
      languages: book.languages || [book.language || "eng"],
    }));
    if (initialState.query) {
      runSearch(initialState.query, { updateUrl: false, scroll: false });
    } else {
      currentQuery = "";
      rawResults = catalog;
      remoteCount = 0;
      remoteTotal = 0;
      renderResults();
    }
  })
  .catch(() => {
    count.textContent = "Catalogue local indisponible";
    results.setAttribute("aria-busy", "false");
    results.append(element("p", "empty", "Le catalogue local n’a pas pu être chargé. Essaie une recherche Open Library ou consulte le code source."));
  });
