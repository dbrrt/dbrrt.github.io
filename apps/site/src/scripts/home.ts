const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

// Sticky header subtle state (doc pages)
const header = document.querySelector<HTMLElement>("[data-header]");
if (header) {
  const syncHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 20);
  };
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });
}

// Cursor-reactive bento spotlight & ambient viewport glow
if (finePointer && !reducedMotion) {
  const groups = document.querySelectorAll<HTMLElement>("[data-spotlight-group]");

  for (const group of groups) {
    const cards = Array.from(group.querySelectorAll<HTMLElement>(".spotlight-card"));
    if (cards.length === 0) continue;

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const update = () => {
      rafId = 0;
      document.documentElement.style.setProperty("--gx", `${lastX}px`);
      document.documentElement.style.setProperty("--gy", `${lastY}px`);
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${lastX - rect.left}px`);
        card.style.setProperty("--my", `${lastY - rect.top}px`);
      }
    };

    group.addEventListener(
      "pointermove",
      (event) => {
        lastX = event.clientX;
        lastY = event.clientY;
        group.classList.add("has-pointer");
        if (!rafId) rafId = window.requestAnimationFrame(update);
      },
      { passive: true },
    );

    group.addEventListener("pointerleave", () => {
      group.classList.remove("has-pointer");
    });
  }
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

// Project lens filter (spotlights matching tiles & directory rows without breaking the fullscreen bento grid)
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

// One-click clipboard copy for email address
const copyButtons = document.querySelectorAll<HTMLButtonElement>("[data-copy]");
for (const button of copyButtons) {
  let resetTimer = 0;
  const label = button.querySelector<HTMLElement>("[data-copy-label]");
  const originalText = label?.textContent ?? "";

  button.addEventListener("click", async () => {
    const value = button.dataset.copy ?? "";
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      button.classList.add("is-copied");
      if (label) label.textContent = "Copied ✓";
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        button.classList.remove("is-copied");
        if (label) label.textContent = originalText;
      }, 1800);
    } catch {
      window.location.href = `mailto:${value}`;
    }
  });
}

// Immersive contact composer modal
const composerDialog = document.querySelector<HTMLDialogElement>("[data-composer-dialog]");
const openComposerButtons = document.querySelectorAll<HTMLButtonElement>("[data-open-composer]");
const closeComposerButtons = document.querySelectorAll<HTMLButtonElement>("[data-close-composer]");
const composerInput = document.querySelector<HTMLInputElement>("[data-composer-input]");

const openComposer = () => {
  if (!composerDialog || composerDialog.open) return;
  composerDialog.showModal();
  window.requestAnimationFrame(() => {
    composerInput?.focus();
  });
};

const closeComposer = () => {
  if (!composerDialog || !composerDialog.open) return;
  composerDialog.close();
};

for (const btn of openComposerButtons) {
  btn.addEventListener("click", openComposer);
}

for (const btn of closeComposerButtons) {
  btn.addEventListener("click", closeComposer);
}

if (composerDialog) {
  // Click outside modal shell closes it
  composerDialog.addEventListener("click", (event) => {
    if (event.target === composerDialog) {
      closeComposer();
    }
  });

  // Keyboard shortcut: press 'C' anywhere (outside inputs) to open composer
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }
    if (event.key.toLowerCase() === "c" && !composerDialog.open) {
      event.preventDefault();
      openComposer();
    }
  });
}

// Contact message composer (builds clean mailto payload)
const contactForm = document.querySelector<HTMLFormElement>("[data-contact-form]");
if (contactForm) {
  const topicButtons = contactForm.querySelectorAll<HTMLButtonElement>("[data-topic]");
  const statusEl = contactForm.querySelector<HTMLElement>("[data-form-status]");
  let activeTopic = topicButtons[0]?.dataset.topic ?? "General";

  for (const btn of topicButtons) {
    btn.addEventListener("click", () => {
      activeTopic = btn.dataset.topic ?? "General";
      for (const other of topicButtons) {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      }
    });
  }

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = contactForm.dataset.email ?? "";
    if (!email) return;

    const data = new FormData(contactForm);
    const name = String(data.get("name") ?? "").trim();
    const customSubject = String(data.get("subject") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    const subject = customSubject
      ? `[${activeTopic}] ${customSubject}`
      : `[${activeTopic}] Hello David`;

    const bodyLines = [message];
    if (name) {
      bodyLines.push("", `— ${name}`);
    }

    const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
    if (statusEl) {
      statusEl.textContent = "Opening your email app…";
    }
    window.location.href = mailto;
  });
}
