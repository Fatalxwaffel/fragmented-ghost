const controls = document.querySelector("[data-catalog-controls]");
const catalog = document.querySelector("[data-catalog]");

if (controls && catalog) {
  const search = controls.elements.namedItem("search");
  const category = controls.elements.namedItem("category");
  const results = document.querySelector(".search-result");
  const projects = [...catalog.querySelectorAll("[data-project]")].map((element) => ({
    element,
    category: element.dataset.category,
    text: element.textContent.toLowerCase(),
  }));

  function filterProjects() {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const project of projects) {
      const matchesCategory = !category.value || project.category === category.value;
      const matchesQuery = !query || project.text.includes(query);
      project.element.hidden = !matchesCategory || !matchesQuery;
      if (!project.element.hidden) matches++;
    }
    results.hidden = !query && !category.value;
    results.textContent = matches === 0 ? "No apps match your search." : `${matches} ${matches === 1 ? "app" : "apps"} found`;
  }

  controls.addEventListener("submit", (event) => event.preventDefault());
  controls.addEventListener("input", filterProjects);
  controls.addEventListener("change", filterProjects);
  filterProjects();
  controls.hidden = false;
}
