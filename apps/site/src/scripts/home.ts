const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Sticky header state (doc pages)
const header = document.querySelector<HTMLElement>("[data-header]");
if (header) {
  const syncHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 20);
  };
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });
}

// Staggered entrance choreography
const reveals = document.querySelectorAll<HTMLElement>("[data-reveal]");
if (reveals.length > 0) {
  if (reducedMotion || !("IntersectionObserver" in window)) {
    for (const el of reveals) el.classList.add("is-visible");
  } else {
    document.documentElement.classList.add("js-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -24px 0px", threshold: 0.02 },
    );
    for (const el of reveals) observer.observe(el);
  }
}

// Project lens filter (highlights matching tiles & directory rows while preserving the connected grid)
const filterButtons = document.querySelectorAll<HTMLButtonElement>("[data-filter]");
const projectCards = document.querySelectorAll<HTMLElement>("[data-project-card]");
const projectRows = document.querySelectorAll<HTMLElement>("[data-project-row]");

const matchesFilter = (el: HTMLElement, filter: string) => {
  if (filter === "all") return true;
  if (filter === "docs" || filter === "site") return el.dataset.kind === filter;
  return el.dataset.lang === filter;
};

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter ?? "all";
    const isFiltering = filter !== "all";
    for (const btn of filterButtons) {
      btn.setAttribute("aria-pressed", btn === button ? "true" : "false");
    }
    for (const card of projectCards) {
      const matches = matchesFilter(card, filter);
      card.classList.toggle("is-dimmed", !matches);
      card.classList.toggle("is-matched", isFiltering && matches);
    }
    for (const row of projectRows) {
      const matches = matchesFilter(row, filter);
      row.classList.toggle("is-dimmed", !matches);
    }
  });
}

// Expanded project detail dialog
interface ProjectDetail {
  id: string;
  index: string;
  name: string;
  category: string;
  lang: string;
  about: string;
  details: string;
  chips: string[];
  href: string;
  repoUrl: string;
  repository: string;
  hasDocs: boolean;
}

const dataScript = document.getElementById("projects-data");
const detailDialog = document.querySelector<HTMLDialogElement>("[data-detail-dialog]");

if (dataScript && detailDialog) {
  let projects: ProjectDetail[] = [];
  try {
    const parsed = JSON.parse(dataScript.textContent ?? "[]");
    if (Array.isArray(parsed)) projects = parsed as ProjectDetail[];
  } catch {
    projects = [];
  }

  const indexEl = detailDialog.querySelector<HTMLElement>("[data-detail-index]");
  const categoryEl = detailDialog.querySelector<HTMLElement>("[data-detail-category]");
  const langEl = detailDialog.querySelector<HTMLElement>("[data-detail-lang]");
  const kindEl = detailDialog.querySelector<HTMLElement>("[data-detail-kind]");
  const repoEl = detailDialog.querySelector<HTMLElement>("[data-detail-repo]");
  const titleEl = detailDialog.querySelector<HTMLElement>("[data-detail-title]");
  const aboutEl = detailDialog.querySelector<HTMLElement>("[data-detail-about]");
  const detailsEl = detailDialog.querySelector<HTMLElement>("[data-detail-details]");
  const chipsEl = detailDialog.querySelector<HTMLElement>("[data-detail-chips]");
  const stageEl = detailDialog.querySelector<HTMLElement>("[data-detail-stage]");
  const hrefEl = detailDialog.querySelector<HTMLAnchorElement>("[data-detail-href]");
  const ctaEl = detailDialog.querySelector<HTMLElement>("[data-detail-cta]");
  const githubEl = detailDialog.querySelector<HTMLAnchorElement>("[data-detail-github]");
  const prevBtn = detailDialog.querySelector<HTMLButtonElement>("[data-detail-prev]");
  const nextBtn = detailDialog.querySelector<HTMLButtonElement>("[data-detail-next]");
  const closeBtn = detailDialog.querySelector<HTMLButtonElement>("[data-detail-close]");

  let activeIndex = 0;

  const renderProject = (idx: number) => {
    if (projects.length === 0) return;
    activeIndex = (idx + projects.length) % projects.length;
    const project = projects[activeIndex];
    if (!project) return;

    if (indexEl) indexEl.textContent = project.index;
    if (categoryEl) categoryEl.textContent = project.category;
    if (langEl) langEl.textContent = project.lang;
    if (kindEl) kindEl.textContent = project.hasDocs ? "Documentation" : "Project site";
    if (repoEl) repoEl.textContent = project.repository;
    if (titleEl) titleEl.textContent = project.name;
    if (aboutEl) aboutEl.textContent = project.about;
    if (detailsEl) detailsEl.textContent = project.details;

    if (chipsEl) {
      const nodes = project.chips.map((chip) => {
        const span = document.createElement("span");
        span.className = "chip";
        span.textContent = chip;
        return span;
      });
      chipsEl.replaceChildren(...nodes);
    }

    if (hrefEl) hrefEl.href = project.href;
    if (ctaEl) ctaEl.textContent = project.hasDocs ? "Read documentation" : "Open project";
    if (githubEl) githubEl.href = project.repoUrl;

    if (stageEl) {
      const template = document.querySelector<HTMLTemplateElement>(
        `template[data-project-template="${CSS.escape(project.id)}"]`,
      );
      if (template) {
        stageEl.replaceChildren(template.content.cloneNode(true));
      } else {
        stageEl.replaceChildren();
      }
    }
  };

  const openProjectById = (id: string) => {
    const idx = projects.findIndex((item) => item.id === id);
    if (idx === -1) return;
    renderProject(idx);
    if (!detailDialog.open) {
      detailDialog.showModal();
    }
  };

  const expandButtons = document.querySelectorAll<HTMLButtonElement>("[data-expand-project]");
  for (const button of expandButtons) {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const id = button.dataset.expandProject;
      if (id) openProjectById(id);
    });
  }

  prevBtn?.addEventListener("click", () => renderProject(activeIndex - 1));
  nextBtn?.addEventListener("click", () => renderProject(activeIndex + 1));
  closeBtn?.addEventListener("click", () => {
    if (detailDialog.open) detailDialog.close();
  });

  detailDialog.addEventListener("click", (event) => {
    if (event.target === detailDialog) {
      detailDialog.close();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (!detailDialog.open) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      renderProject(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      renderProject(activeIndex + 1);
    }
  });
}
