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
const languageToggle = document.querySelector("#language-toggle");
const homeNavLink = document.querySelector("#nav-home");
const searchNavLink = document.querySelector("#nav-search");
const pageSize = 10;
let catalog = [];
let rawResults = [];
let currentQuery = "";
let currentPage = 1;
let remoteCount = 0;
let remoteTotal = 0;
let remoteSourceStats = {};
let failedSources = [];
let activeSearch = 0;
let activeController = null;
let lastCrossrefRequest = 0;
let statusOverride = "";
let externalSearchUrl = "";
let siteLanguage = "en";

const frenchCopy = new Map(Object.entries({
  "Important notice": "Avis important", "An independent project": "Un projet indépendant",
  "Lea’s Archive is not the official Anna’s Archive website and is not affiliated with its creators or team.": "Lea’s Archive n’est pas le site officiel Anna’s Archive et n’est affilié ni à ses créateurs ni à son équipe.",
  "We do not use “Anna’s Archive” as this site’s name or identity. Lea’s Archive is an independent, free, open-source software recreation.": "Nous n’utilisons pas « Anna’s Archive » comme nom ou identité de ce site. Lea’s Archive est une reproduction logicielle indépendante, gratuite et open source.",
  "This catalogue contains a small set of records and links to publishers. No files are hosted here, and no payment or subscription is requested.": "Ce catalogue ne contient que quelques notices et des liens vers les éditeurs. Aucun fichier n’est hébergé ici ; aucun paiement ni abonnement n’est demandé.",
  "I understand, continue": "J’ai compris, continuer", "View source code": "Voir le code source",
  "Independent catalogue of open resources": "Catalogue indépendant de ressources ouvertes",
  "Catalogue search": "Recherche de notices", "OpenStax · 7": "OpenStax · 7",
  "Open Library": "Open Library", "Crossref": "Crossref", "Europe PMC": "Europe PMC",
  "Open textbook records": "Notices de manuels ouverts", "Book metadata & covers": "Notices de livres et couvertures",
  "Scholarly metadata": "Métadonnées scientifiques", "Open-access biomedicine": "Biomédecine en accès ouvert",
  "open textbooks indexed": "manuels ouverts indexés", "book metadata & covers": "notices de livres et couvertures",
  "scholarly metadata": "métadonnées scientifiques", "open-access biomedicine": "biomédecine en accès ouvert",
  "Search open textbooks and public bibliographic records from one independent catalogue.": "Recherche des manuels ouverts et des notices bibliographiques publiques depuis un catalogue indépendant.",
  "textbooks indexed locally": "manuels indexés localement", "no files hosted here": "aucun fichier hébergé ici",
  "Share Lea’s Archive": "Partager Lea’s Archive", "Share this free catalogue and its open-source code.": "Fais découvrir ce catalogue gratuit et son code ouvert.",
  "Source code": "Code source", "Project notice": "Avis du projet", "Contribute": "Proposer une contribution",
  "Home": "Accueil", "Search the catalogue": "Rechercher dans le catalogue", "Search": "Chercher",
  "No account · No subscription": "Sans compte · Sans abonnement", "Explore": "Explorer", "Open resources": "Ressources ouvertes",
  "Project": "Projet", "Notice": "Avis", "Search the catalogue": "Recherche dans le catalogue",
  "Search open textbooks, book listings, scholarly works, and open-access biomedical articles. Each result links to its source.": "Recherche des manuels ouverts, notices de livres, travaux scientifiques et articles biomédicaux en accès ouvert. Chaque résultat renvoie à sa source.",
  "Keywords": "Mots-clés", "Title, author, ISBN, subject…": "Titre, auteur, ISBN, sujet…",
  "Catalogue scope": "Catalogue et périmètre", "Seven OpenStax textbooks are indexed locally. Searches also query Open Library, Crossref, and Europe PMC on demand; results link to their source records.": "Sept manuels OpenStax sont indexés localement. Les recherches interrogent aussi Open Library, Crossref et Europe PMC à la demande ; chaque résultat renvoie à sa source.",
  "7 local records": "7 notices locales", "3 external catalogues": "3 catalogues externes", "0 hosted files": "0 fichiers hébergés",
  "Catalogue sources": "Sources consultables", "OpenStax, Open Library, Crossref, and Europe PMC. Results link to their source; metadata and public access do not automatically grant reuse rights.": "OpenStax, Open Library, Crossref et Europe PMC. Les résultats renvoient à leur source ; des métadonnées et un accès public ne donnent pas automatiquement un droit de réutilisation.",
  "Astronomy": "Astronomie", "Chemistry": "Chimie", "Economics": "Économie", "Physics": "Physique", "Law": "Droit",
  "Independent project": "Projet sans affiliation", "Lea’s Archive is not the real Anna’s Archive. Its name, design, and identity remain distinct. No account, donations, subscriptions, or payments.": "Lea’s Archive n’est pas le vrai Anna’s Archive. Le nom, le graphisme et l’identité de ce site restent distincts. Pas de compte, de don, d’abonnement ni de paiement.",
  "Search results": "Résultats de recherche", "Title, author, subject…": "Titre, auteur, sujet…",
  "Popular categories": "Catégories populaires", "All subjects": "Tous les sujets", "5 subjects": "5 sujets",
  "Filter results": "Filtrer les résultats", "Filters": "Affiner", "Sort": "Trier", "Best match": "Pertinence",
  "Title A to Z": "Titre A à Z", "Newest": "Plus récent", "Oldest": "Plus ancien", "Language": "Langue",
  "All languages": "Toutes les langues", "English": "Anglais", "French": "Français", "Source": "Catalogue",
  "All sources": "Toutes les sources", "Apply filters": "Appliquer les filtres",
  "A record may describe a book without a free digital file. Check its source page for access details.": "Les notices peuvent décrire un livre sans fichier numérique libre. Consulte la fiche source pour son état d’accès.",
  "← Previous": "← Précédent", "Next →": "Suivant →",
  "Source records provide metadata and links, not files hosted here. Digital availability and reuse rights depend on each source record; Lea’s Archive does not copy or host files.": "Les fiches des sources fournissent des métadonnées et des liens, pas des fichiers hébergés ici. L’accès numérique et les droits de réutilisation dépendent de chaque fiche ; aucun fichier n’est copié ni hébergé par Lea’s Archive.",
  "Crossref · scholarly metadata; no full text hosted": "Crossref · métadonnées scientifiques ; aucun texte intégral hébergé",
  "Europe PMC · open-access status reported by source": "Europe PMC · statut d’accès ouvert indiqué par la source",
  "Up to 50 records per source were checked; filter by source to narrow results.": "Jusqu’à 50 notices par source ont été vérifiées ; filtre par source pour affiner les résultats.",
  "Some catalogues could not be reached: ": "Certaines sources n’ont pas répondu : ",
  "Lea’s Archive is free, independent, and open source.": "Lea’s Archive est gratuit, indépendant et open source.",
  "Rights belong to the respective creators and are described by the source records.": "Les droits sur les ouvrages appartiennent à leurs ayants droit et sont indiqués par les sources."
}));

function t(english, french) {
  return siteLanguage === "fr" ? (french || frenchCopy.get(english) || english) : english;
}

const localDescriptions = {
  Astronomy: "An introductory astronomy textbook covering the solar system, stars, galaxies, and cosmology.",
  Chemistry: "A general chemistry textbook, from the basics through reactions and organic chemistry.",
  "Introduction to Intellectual Property": "An introduction to patents, copyright, trademarks, and intellectual property.",
  Physics: "A physics course covering motion, energy, waves, optics, and electricity.",
  "Principles of Macroeconomics 2e": "An introductory macroeconomics textbook covering growth, employment, inflation, money, and public policy.",
  "Principles of Microeconomics 2e": "An introductory textbook on consumer choices, businesses, markets, and supply and demand.",
  "University Physics, Volume 1": "The first volume of a university physics course, focused mainly on mechanics.",
};
const frenchSubjects = new Map([
  ["astronomie", "astronomy"], ["sciences", "science"], ["physique", "physics"],
  ["chimie", "chemistry"], ["éducation", "education"], ["économie", "economics"],
  ["macroéconomie", "macroeconomics"], ["sciences sociales", "social sciences"],
  ["propriété intellectuelle", "intellectual property"], ["droit", "law"],
  ["mécanique", "mechanics"],
]);

const englishText = new WeakMap();

function applyLanguage(language) {
  siteLanguage = language === "fr" ? "fr" : "en";
  document.documentElement.lang = siteLanguage;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const trimmed = node.nodeValue.trim();
    if (!englishText.has(node)) englishText.set(node, trimmed);
    const english = englishText.get(node);
    const translated = siteLanguage === "fr" ? (frenchCopy.get(english) || english) : english;
    if (trimmed) node.nodeValue = node.nodeValue.replace(trimmed, translated);
  }
  const attributes = siteLanguage === "fr"
    ? [["#top-query", "placeholder", "Search the catalogue", "Rechercher dans le catalogue"], ["#query", "placeholder", "Title, author, ISBN, subject…", "Titre, auteur, ISBN, sujet…"], ["#catalog-query", "placeholder", "Title, author, subject…", "Titre, auteur, sujet…"], ["#language-toggle", "aria-label", "Show the site in English", "Afficher le site en anglais"], ["#theme-toggle", "aria-label", "Switch to light theme", "Activer le thème clair"], [".nav-links", "aria-label", "Main navigation", "Navigation principale"], [".side-nav", "aria-label", "Secondary navigation", "Navigation secondaire"], [".archive-strip", "aria-label", "Catalogue sources", "Sources du catalogue"], [".share-panel", "aria-label", "Share the project", "Partager le projet"], [".pill-list", "aria-label", "Filter by subject", "Filtrer par sujet"], ["#pagination", "aria-label", "Pagination", "Pagination"], ["#filters-form", "aria-label", "Filter results", "Filtrer les résultats"], [".category-panel .pill-list", "aria-label", "Filter by subject", "Filtrer par sujet"]]
    : [["#top-query", "placeholder", "Rechercher dans le catalogue", "Search the catalogue"], ["#query", "placeholder", "Titre, auteur, ISBN, sujet…", "Title, author, ISBN, subject…"], ["#catalog-query", "placeholder", "Titre, auteur, sujet…", "Title, author, subject…"], ["#language-toggle", "aria-label", "Afficher le site en anglais", "Show the site in English"], ["#theme-toggle", "aria-label", "Activer le thème clair", "Switch to light theme"], [".nav-links", "aria-label", "Navigation principale", "Main navigation"], [".side-nav", "aria-label", "Navigation secondaire", "Secondary navigation"], [".archive-strip", "aria-label", "Sources du catalogue", "Catalogue sources"], [".share-panel", "aria-label", "Partager le projet", "Share the project"], [".pill-list", "aria-label", "Filtrer par sujet", "Filter by subject"], ["#pagination", "aria-label", "Pagination", "Pagination"], ["#filters-form", "aria-label", "Filtrer les résultats", "Filter results"], [".category-panel .pill-list", "aria-label", "Filtrer par sujet", "Filter by subject"]];
  for (const [selector, name, french, english] of attributes) {
    const target = document.querySelector(selector);
    if (target) target.setAttribute(name, siteLanguage === "fr" ? french : english);
  }
  languageToggle.textContent = siteLanguage === "fr" ? "EN" : "FR";
  languageToggle.setAttribute("aria-pressed", String(siteLanguage === "fr"));
  document.title = t("Lea's Archive — independent catalogue", "Lea’s Archive — catalogue indépendant");
  document.querySelector('meta[name="description"]').content = t(
    "Lea's Archive: an independent catalogue of open resources, with search and links to source records.",
    "Lea's Archive : catalogue indépendant de ressources ouvertes, avec recherche locale et liens vers les sources.",
  );
  applyTheme(document.documentElement.dataset.theme || "dark");
  renderResults();
}

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase(siteLanguage);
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

function updateActiveNavigation() {
  const searching = Boolean(currentQuery);
  homeNavLink.classList.toggle("active", !searching);
  searchNavLink.classList.toggle("active", searching);
  if (searching) {
    homeNavLink.removeAttribute("aria-current");
    searchNavLink.setAttribute("aria-current", "page");
  } else {
    searchNavLink.removeAttribute("aria-current");
    homeNavLink.setAttribute("aria-current", "page");
  }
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
      items.sort((a, b) => a.title.localeCompare(b.title, siteLanguage, { sensitivity: "base" }));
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
  const resultLabel = siteLanguage === "fr"
    ? `${total} résultat${total === 1 ? "" : "s"} parmi ${loaded} notice${loaded === 1 ? "" : "s"} chargée${loaded === 1 ? "" : "s"}`
    : `${total} result${total === 1 ? "" : "s"} among ${loaded} loaded record${loaded === 1 ? "" : "s"}`;
  const remoteLabel = remoteCount
    ? (siteLanguage === "fr" ? ` · ${remoteCount} notices Open Library correspondantes` : ` · ${remoteCount} matching Open Library records`)
    : "";
  const extraSources = ["crossref", "europepmc"]
    .filter((source) => remoteSourceStats[source]?.matched)
    .map((source) => `${remoteSourceStats[source].matched} ${source === "crossref" ? "Crossref" : "Europe PMC"}`);
  const extraLabel = extraSources.length ? ` · ${extraSources.join(" · ")}` : "";
  const errorLabel = failedSources.length
    ? ` · ${t("Some catalogues could not be reached: ", "Certaines sources n’ont pas répondu : ")}${failedSources.join(", ")}`
    : "";
  count.textContent = `${resultLabel}${remoteLabel}${extraLabel}${errorLabel}`;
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
    results.append(element("p", "empty", t("No results match these filters in the loaded records.", "Aucun résultat avec ces filtres dans les notices chargées.")));
    if (externalSearchUrl && (sourceFilter.value === "all" || sourceFilter.value === "openlibrary")) {
      const link = element("a", "empty-link", t("Open this search in Open Library", "Ouvrir cette recherche dans Open Library"));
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
        image.alt = t(`Cover of ${book.title}`, `Couverture de ${book.title}`);
        image.loading = "lazy";
        image.onerror = () => {
          image.remove();
          cover.textContent = t("Cover unavailable", "Couverture non disponible");
        };
        cover.append(image);
      } else {
        cover.textContent = t("Cover unavailable", "Couverture non disponible");
      }
      card.append(cover);
      const details = element("div", "book-details");
      details.append(element("h3", "", book.title));
      const localAuthors = book.sourceType === "openstax" ? book.authors.replace(" et contributeurs", " and contributors") : book.authors;
      const facts = [t(localAuthors || "Author not listed", book.authors || "Auteur non renseigné"), book.year].filter(Boolean);
      details.append(element("p", "authors", facts.join(" · ")));
      if (book.publisher) details.append(element("p", "publisher", `${t("Publisher:", "Éditeur :")} ${book.publisher}`));
      if (book.description) details.append(element("p", "description", book.sourceType === "openstax"
        ? t(localDescriptions[book.title] || book.description, book.description)
        : book.description));
      if (book.subjects?.length) details.append(element("p", "subjects", book.sourceType === "openstax"
        ? book.subjects.map((subject) => siteLanguage === "en" ? (frenchSubjects.get(subject) || subject) : subject).join(" · ")
        : book.subjects.join(" · ")));
      if (book.sourceNote) details.append(element("p", "source-note", t(book.sourceNote, book.sourceNoteFr)));

      const links = element("div", "book-links");
      const source = element("a", "", t(book.sourceLabel || "Read on OpenStax", book.sourceLabelFr || "Lire chez OpenStax"));
      source.href = book.source;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      links.append(source);
      if (book.license) {
        const license = element("a", "", t("License and terms", "Licence et conditions"));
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

  if (Object.values(remoteSourceStats).some((stats) => stats.total > stats.checked)) {
    results.append(element("p", "result-limit", t(
      "Up to 50 records per source were checked; filter by source to narrow results.",
      "Jusqu’à 50 notices par source ont été vérifiées ; filtre par source pour affiner les résultats.",
    )));
  }

  pagination.hidden = totalPages <= 1;
  previousPage.disabled = currentPage <= 1;
  nextPage.disabled = currentPage >= totalPages;
  pageLabel.textContent = t(`Page ${currentPage} of ${totalPages}`, `Page ${currentPage} / ${totalPages}`);
}

function localMatchesFor(term) {
  const terms = normalize(term).trim().split(/\s+/).filter(Boolean);
  return catalog.filter((book) => {
    const searchable = normalize([
      book.title,
      book.authors,
      book.description,
      localDescriptions[book.title],
      ...book.subjects,
      ...book.subjects.map((subject) => frenchSubjects.get(subject) || ""),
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
        ? "Open Library · public digital access reported"
        : doc.ebook_access === "borrowable"
          ? "Open Library · digital lending, subject to availability"
          : doc.ebook_access === "printdisabled"
            ? "Open Library · controlled digital access"
            : "Open Library · catalogue record, no public digital access reported",
      sourceNoteFr: doc.ebook_access === "public"
        ? "Open Library · accès numérique public signalé"
        : doc.ebook_access === "borrowable"
          ? "Open Library · emprunt numérique selon disponibilité"
          : doc.ebook_access === "printdisabled"
            ? "Open Library · accès numérique contrôlé"
            : "Open Library · notice de catalogue, aucun accès numérique public signalé",
      sourceType: "openlibrary",
      source: `https://openlibrary.org${doc.key}`,
      sourceLabel: "Open Library record",
      sourceLabelFr: "Fiche Open Library",
      license: "",
    }));
}

function crossrefRecords(items, term) {
  const terms = normalize(term).split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (!item.title?.[0] || !item.DOI) return false;
    const searchable = normalize([
      ...item.title,
      ...(item.author || []).map((author) => [author.given, author.family, author.name].filter(Boolean).join(" ")),
      ...(item["container-title"] || []),
      item.publisher,
      ...(item.subject || []),
    ].join(" "));
    return terms.every((part) => searchable.includes(part));
  }).map((item) => {
    const date = item.published?.["date-parts"]?.[0]
      || item["published-print"]?.["date-parts"]?.[0]
      || item["published-online"]?.["date-parts"]?.[0];
    return {
      title: item.title[0],
      authors: Array.isArray(item.author) ? item.author.slice(0, 3).map((author) => [author.given, author.family].filter(Boolean).join(" ") || author.name || "").filter(Boolean).join(", ") : "",
      year: date?.[0] || "",
      publisher: item["container-title"]?.[0] || item.publisher || "",
      languages: [],
      subjects: Array.isArray(item.subject) ? item.subject.slice(0, 5) : [],
      sourceNote: "Crossref · scholarly metadata; no full text hosted",
      sourceType: "crossref",
      source: `https://doi.org/${encodeURIComponent(item.DOI)}`,
      sourceLabel: "Crossref DOI record",
      sourceLabelFr: "Notice Crossref (DOI)",
      license: "",
    };
  });
}

function europePmcRecords(items) {
  return items.filter((item) => item.title && item.isOpenAccess === "Y").map((item) => {
    const title = item.title
      .replace(/&lt;\/?[a-z][^&]*?&gt;/gi, "")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
    const authors = item.authorString || (Array.isArray(item.authorList?.author)
      ? item.authorList.author.slice(0, 3).map((author) => author.fullName).filter(Boolean).join(", ")
      : "");
    const source = item.pmcid
      ? `https://europepmc.org/articles/${encodeURIComponent(item.pmcid)}`
      : `https://europepmc.org/article/${encodeURIComponent(item.source || "MED")}/${encodeURIComponent(item.id || "")}`;
    return {
      title,
      authors,
      year: item.pubYear || "",
      publisher: item.journalTitle || item.journalInfo?.journal?.title || "",
      languages: item.language ? [item.language] : [],
      subjects: [...new Set([...(item.keywordList?.keyword || []), ...(item.meshHeadingList?.meshHeading || []).map((heading) => heading.descriptorName)].filter(Boolean))].slice(0, 5),
      sourceNote: "Europe PMC · open-access status reported by source",
      sourceType: "europepmc",
      source,
      sourceLabel: "Europe PMC record",
      sourceLabelFr: "Notice Europe PMC",
      license: "",
    };
  });
}

async function fetchCrossref(term, signal) {
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", term);
  url.searchParams.set("rows", "50");
  url.searchParams.set("select", "DOI,title,author,published,published-print,published-online,container-title,publisher,subject,type");
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal });
  if (!response.ok) throw new Error("Crossref unavailable");
  const data = await response.json();
  return { records: crossrefRecords(data.message?.items || [], term), total: Number(data.message?.["total-results"]) || 0, checked: data.message?.items?.length || 0 };
}

async function fetchEuropePmc(term, signal) {
  const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  url.searchParams.set("query", `${term} AND OPEN_ACCESS:Y`);
  url.searchParams.set("format", "json");
  url.searchParams.set("pageSize", "50");
  url.searchParams.set("resultType", "core");
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal });
  if (!response.ok) throw new Error("Europe PMC unavailable");
  const data = await response.json();
  const items = data.resultList?.result || [];
  return { records: europePmcRecords(items), total: Number(data.hitCount) || 0, checked: items.length };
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
  const allowedSources = new Set(["all", "openstax", "openlibrary", "crossref", "europepmc"]);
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
  updateActiveNavigation();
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
  remoteSourceStats = {};
  failedSources = [];
  statusOverride = "";

  if (term.length < 2) {
    renderResults();
    return;
  }

  statusOverride = t("Searching public catalogues…", "Recherche dans les catalogues publics…");
  currentPage = 1;
  results.setAttribute("aria-busy", "true");
  renderResults();
  results.setAttribute("aria-busy", "true");

  const selectedSource = sourceFilter.value;
  const sourcesToQuery = ["openlibrary", "crossref", "europepmc"]
    .filter((source) => selectedSource === "all" || selectedSource === source);
  const wait = sourcesToQuery.includes("crossref") ? Math.max(0, 1000 - (Date.now() - lastCrossrefRequest)) : 0;
  if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
  if (runId !== activeSearch) return;

  const controller = new AbortController();
  activeController = controller;
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  if (sourcesToQuery.includes("crossref")) lastCrossrefRequest = Date.now();
  const queries = {
    openlibrary: async () => {
      const apiUrl = new URL("https://openlibrary.org/search.json");
      apiUrl.searchParams.set("q", term);
      apiUrl.searchParams.set("fields", "key,title,author_name,first_publish_year,ebook_access,language,cover_i,publisher,first_sentence,subject");
      apiUrl.searchParams.set("limit", "50");
      const response = await fetch(apiUrl, { headers: { Accept: "application/json" }, signal: controller.signal });
      if (!response.ok) throw new Error("Open Library unavailable");
      const data = await response.json();
      const records = openLibraryRecords(Array.isArray(data.docs) ? data.docs : [], term);
      return { records, total: Number(data.numFound) || 0, checked: data.docs?.length || 0 };
    },
    crossref: () => fetchCrossref(term, controller.signal),
    europepmc: () => fetchEuropePmc(term, controller.signal),
  };

  const settled = await Promise.allSettled(sourcesToQuery.map(async (source) => ({ source, ...(await queries[source]()) })));
  if (runId !== activeSearch) {
    window.clearTimeout(timeout);
    return;
  }
  const localTitles = new Set(localMatches.map((book) => normalize(book.title)));
  const remote = [];
  settled.forEach((result, index) => {
    const source = sourcesToQuery[index];
    if (result.status !== "fulfilled") {
      failedSources.push(source === "europepmc" ? "Europe PMC" : source === "openlibrary" ? "Open Library" : "Crossref");
      return;
    }
    const matches = result.value.records.filter((book) => !localTitles.has(normalize(book.title)));
    remote.push(...matches);
    remoteSourceStats[source] = { matched: matches.length, total: result.value.total, checked: result.value.checked };
  });
  rawResults = [...localMatches, ...remote];
  remoteCount = remoteSourceStats.openlibrary?.matched || 0;
  remoteTotal = remoteSourceStats.openlibrary?.total || 0;
  currentPage = requestedPage;
  statusOverride = settled.length && failedSources.length === settled.length
    ? t("Public catalogues are unavailable · showing local results", "Les catalogues publics sont indisponibles · résultats locaux affichés")
    : "";
  renderResults();
  window.clearTimeout(timeout);
  if (activeController === controller) activeController = null;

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
  themeToggle.setAttribute("aria-label", light
    ? t("Switch to dark theme", "Activer le thème sombre")
    : t("Switch to light theme", "Activer le thème clair"));
  themeToggle.textContent = light ? t("Dark theme", "Thème sombre") : t("Light theme", "Thème clair");
}

let savedTheme = "dark";
try { savedTheme = localStorage.getItem("leas-archive-theme") || "dark"; } catch { /* use dark theme */ }
applyTheme(savedTheme);
try { siteLanguage = localStorage.getItem("leas-archive-language") === "fr" ? "fr" : "en"; } catch { siteLanguage = "en"; }
applyLanguage(siteLanguage);
languageToggle.addEventListener("click", () => {
  const next = siteLanguage === "fr" ? "en" : "fr";
  applyLanguage(next);
  try { localStorage.setItem("leas-archive-language", next); } catch { /* language still works for this visit */ }
});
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
    count.textContent = t("Local catalogue unavailable", "Catalogue local indisponible");
    results.setAttribute("aria-busy", "false");
    results.append(element("p", "empty", t("The local catalogue could not be loaded. Try an Open Library search or check the source code.", "Le catalogue local n’a pas pu être chargé. Essaie une recherche Open Library ou consulte le code source.")));
  });
