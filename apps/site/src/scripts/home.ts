const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

// Sticky header subtle state
const header = document.querySelector<HTMLElement>("[data-header]");
if (header) {
  const syncHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 20);
  };
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });
}

// Cursor-reactive bento spotlight (updates card-local coordinates for luminous borders & sheen)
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

// Staggered scroll-reveal choreography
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
      { rootMargin: "0px 0px -48px 0px", threshold: 0.06 },
    );
    for (const el of reveals) observer.observe(el);
  }
}

// Project hub filter pills
const filterButtons = document.querySelectorAll<HTMLButtonElement>("[data-filter]");
const projectCards = document.querySelectorAll<HTMLElement>("[data-project-card]");

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter ?? "all";
    for (const btn of filterButtons) {
      btn.setAttribute("aria-pressed", btn === button ? "true" : "false");
    }
    for (const card of projectCards) {
      const kind = card.dataset.kind ?? "";
      card.hidden = filter !== "all" && kind !== filter;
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

// Quick jump from bento contact tile focuses the composer
const focusTrigger = document.querySelector<HTMLAnchorElement>("[data-focus-composer]");
const composerInput = document.querySelector<HTMLInputElement>("[data-composer-input]");
if (focusTrigger && composerInput) {
  focusTrigger.addEventListener("click", () => {
    window.setTimeout(() => composerInput.focus({ preventScroll: true }), 420);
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
