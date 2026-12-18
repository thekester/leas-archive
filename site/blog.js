const searchForm = document.querySelector("#blog-search");
const queryInput = document.querySelector("#query");
const count = document.querySelector("#count");
const entries = document.querySelector("#entries");
const themeToggle = document.querySelector("#theme-toggle");

function normalized(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
}

function render(posts, query) {
  const terms = normalized(query).trim().split(/\s+/).filter(Boolean);
  const matches = posts.filter((post) => {
    const text = normalized(`${post.title} ${post.summary} ${post.date}`);
    return terms.every((term) => text.includes(term));
  });
  entries.replaceChildren();
  count.textContent = `${matches.length} référence${matches.length === 1 ? "" : "s"}`;
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Aucune note ne correspond à cette recherche.";
    entries.append(empty);
  }
  for (const post of matches) {
    const article = document.createElement("article");
    article.className = "entry";
    const date = document.createElement("time");
    date.dateTime = post.date;
    date.textContent = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${post.date}T12:00:00Z`));
    const title = document.createElement("h3");
    title.textContent = post.title;
    title.lang = "en";
    const summary = document.createElement("p");
    summary.textContent = post.summary;
    const link = document.createElement("a");
    link.href = post.source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Consulter la page source (non vérifiée)";
    article.append(date, title, summary, link);
    entries.append(article);
  }
  entries.setAttribute("aria-busy", "false");
}

function updateUrl() {
  const params = new URLSearchParams();
  if (queryInput.value.trim()) params.set("q", queryInput.value.trim());
  const query = params.toString();
  history.pushState({}, "", `${location.pathname}${query ? `?${query}` : ""}`);
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  updateUrl();
  render(window.posts || [], queryInput.value);
});

window.addEventListener("popstate", () => {
  queryInput.value = new URLSearchParams(location.search).get("q") || "";
  render(window.posts || [], queryInput.value);
});

function applyTheme(theme) {
  const light = theme === "light";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  themeToggle.setAttribute("aria-pressed", String(light));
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

queryInput.value = new URLSearchParams(location.search).get("q") || "";
fetch("blog.json")
  .then((response) => {
    if (!response.ok) throw new Error("notes indisponibles");
    return response.json();
  })
  .then((data) => {
    if (!Array.isArray(data)) throw new Error("format de notes invalide");
    window.posts = data.sort((a, b) => b.date.localeCompare(a.date));
    render(window.posts, queryInput.value);
  })
  .catch(() => {
    count.textContent = "Notes indisponibles";
    entries.setAttribute("aria-busy", "false");
    const message = document.createElement("p");
    message.className = "empty";
    message.textContent = "Les notes locales n’ont pas pu être chargées.";
    entries.append(message);
  });
