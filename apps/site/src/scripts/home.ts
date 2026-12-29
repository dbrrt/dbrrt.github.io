interface ProjectItem {
  id: string;
  index: string;
  name: string;
  category: string;
  lang: string;
  about: string;
  details: string;
  chips: string[];
  tint: string;
  href: string;
  repoUrl: string;
  repository: string;
  hasDocs: boolean;
}

// Sticky header state (documentation pages)
const header = document.querySelector<HTMLElement>("[data-header]");
if (header) {
  const syncHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });
}

// Minimalist portfolio shell (home page)
const portfolio = document.querySelector<HTMLElement>("[data-portfolio]");
const narrative = document.querySelector<HTMLElement>("[data-narrative]");
const dataScript = document.getElementById("projects-data");

if (portfolio && narrative && dataScript) {
  let projects: ProjectItem[] = [];
  try {
    const parsed = JSON.parse(dataScript.textContent ?? "[]");
    if (Array.isArray(parsed)) projects = parsed as ProjectItem[];
  } catch {
    projects = [];
  }

  const views = {
    gallery: portfolio.querySelector<HTMLElement>('[data-view="gallery"]'),
    project: portfolio.querySelector<HTMLElement>('[data-view="project"]'),
  };

  const navItems = portfolio.querySelectorAll<HTMLElement>("[data-nav-item]");
  const visualEl = portfolio.querySelector<HTMLElement>("[data-sheet-visual]");
  const nameEl = portfolio.querySelector<HTMLElement>("[data-sheet-name]");
  const titleEl = portfolio.querySelector<HTMLElement>("[data-sheet-title]");
  const aboutEl = portfolio.querySelector<HTMLElement>("[data-sheet-about]");
  const categoryEl = portfolio.querySelector<HTMLElement>("[data-sheet-category]");
  const langEl = portfolio.querySelector<HTMLElement>("[data-sheet-lang]");
  const repoEl = portfolio.querySelector<HTMLAnchorElement>("[data-sheet-repo]");
  const primaryEl = portfolio.querySelector<HTMLAnchorElement>("[data-sheet-primary]");
  const detailsEl = portfolio.querySelector<HTMLElement>("[data-sheet-details]");
  const chipsEl = portfolio.querySelector<HTMLElement>("[data-sheet-chips]");
  const openBtn = portfolio.querySelector<HTMLAnchorElement>("[data-sheet-open]");
  const githubBtn = portfolio.querySelector<HTMLAnchorElement>("[data-sheet-github]");
  const prevBtn = portfolio.querySelector<HTMLButtonElement>("[data-sheet-prev]");
  const nextBtn = portfolio.querySelector<HTMLButtonElement>("[data-sheet-next]");

  type Mode = "gallery" | "project";
  let mode: Mode = "gallery";
  let activeProjectIndex = 0;

  const setHash = (value: string | null) => {
    const target = value ? `#${value}` : `${window.location.pathname}${window.location.search}`;
    const current = window.location.hash
      ? window.location.hash
      : `${window.location.pathname}${window.location.search}`;
    if (current !== target) {
      history.replaceState(null, "", target);
    }
  };

  const syncSidebar = (key: string | null) => {
    if (key) {
      narrative.setAttribute("data-open", key);
      portfolio.setAttribute("data-open", key);
    } else {
      narrative.removeAttribute("data-open");
      portfolio.removeAttribute("data-open");
    }

    for (const item of navItems) {
      const isMatch = key !== null && item.dataset.navItem === key;
      item.toggleAttribute("data-active", isMatch);
      item.setAttribute("aria-pressed", isMatch ? "true" : "false");
      if (isMatch) {
        item.scrollIntoView({ block: "nearest" });
      }
    }
  };

  const showView = (nextMode: Mode) => {
    mode = nextMode;
    for (const [name, el] of Object.entries(views)) {
      if (!el) continue;
      const isActive = name === nextMode;
      el.hidden = !isActive;
      if (isActive) {
        el.classList.remove("is-entering");
        void el.offsetWidth;
        el.classList.add("is-entering");
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const renderProject = (idx: number, updateUrl = true) => {
    if (projects.length === 0) return;
    activeProjectIndex = (idx + projects.length) % projects.length;
    const project = projects[activeProjectIndex];
    if (!project) return;

    if (nameEl) nameEl.textContent = project.name;
    if (titleEl) titleEl.textContent = project.name;
    if (aboutEl) aboutEl.textContent = project.about;
    if (categoryEl) categoryEl.textContent = project.category;
    if (langEl) langEl.textContent = project.lang;
    if (detailsEl) detailsEl.textContent = project.details;

    if (repoEl) {
      repoEl.textContent = project.repository;
      repoEl.href = project.repoUrl;
    }

    if (primaryEl) {
      primaryEl.textContent = project.hasDocs ? "Documentation" : "Project site";
      primaryEl.href = project.href;
    }

    if (openBtn) {
      openBtn.href = project.href;
      openBtn.textContent = project.hasDocs ? "Read documentation →" : "Open project →";
    }

    if (githubBtn) {
      githubBtn.href = project.repoUrl;
    }

    if (chipsEl) {
      chipsEl.textContent = project.chips.join(" · ");
    }

    if (visualEl) {
      visualEl.style.setProperty("--tile-bg", project.tint);
      const template = document.querySelector<HTMLTemplateElement>(
        `template[data-project-template="${CSS.escape(project.id)}"]`,
      );
      if (template) {
        visualEl.replaceChildren(template.content.cloneNode(true));
      } else {
        visualEl.replaceChildren();
      }
    }

    syncSidebar(project.id);
    showView("project");
    if (updateUrl) setHash(project.id);
  };

  const openGallery = (updateUrl = true) => {
    syncSidebar(null);
    showView("gallery");
    if (updateUrl) setHash(null);
  };

  const openProjectById = (id: string, toggleIfSame = false, updateUrl = true) => {
    const idx = projects.findIndex((item) => item.id === id);
    if (idx === -1) return;
    if (toggleIfSame && mode === "project" && activeProjectIndex === idx) {
      openGallery(true);
      return;
    }
    renderProject(idx, updateUrl);
  };

  // Bind triggers
  const projectTriggers = portfolio.querySelectorAll<HTMLElement>("[data-open-project]");
  for (const trigger of projectTriggers) {
    trigger.addEventListener("click", () => {
      const id = trigger.dataset.openProject;
      if (!id) return;
      const fromSidebar = trigger.hasAttribute("data-nav-item");
      openProjectById(id, fromSidebar, true);
    });
  }

  const closeTriggers = portfolio.querySelectorAll<HTMLElement>("[data-close-sheet]");
  for (const trigger of closeTriggers) {
    trigger.addEventListener("click", () => openGallery(true));
  }

  prevBtn?.addEventListener("click", () => renderProject(activeProjectIndex - 1, true));
  nextBtn?.addEventListener("click", () => renderProject(activeProjectIndex + 1, true));

  // Keyboard navigation
  window.addEventListener("keydown", (event) => {
    if (mode === "gallery") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      openGallery(true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      renderProject(activeProjectIndex - 1, true);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      renderProject(activeProjectIndex + 1, true);
    }
  });

  // Initial route from URL hash
  const syncFromHash = () => {
    const raw = window.location.hash.replace(/^#/, "").trim();
    if (!raw) {
      if (mode !== "gallery") openGallery(false);
      return;
    }
    const idx = projects.findIndex((p) => p.id === raw);
    if (idx !== -1) {
      renderProject(idx, false);
    } else if (mode !== "gallery") {
      openGallery(false);
    }
  };

  syncFromHash();
  window.addEventListener("hashchange", syncFromHash);
}
