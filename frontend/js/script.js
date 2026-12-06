document.addEventListener("DOMContentLoaded", () => {
  // 1. Mobile Menu Toggle
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    // Close menu when a navigation link is clicked
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 2. Dynamic Footer Year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 3. Subtle Scroll Animation for Sections & Cards
  const animatedTargets = document.querySelectorAll(
    ".card, .timeline-item, .about-grid, .contact-wrapper"
  );

  if ("IntersectionObserver" in window && animatedTargets.length > 0) {
    animatedTargets.forEach((el) => {
      el.style.opacity = "0";
      el.style.transform = "translateY(16px)";
      el.style.transition = "opacity 0.45s ease, transform 0.45s ease";
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = "1";
            entry.target.style.transform = "translateY(0)";
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    animatedTargets.forEach((el) => observer.observe(el));
  }

  // 4. Fallback for Missing Images During Early UI Testing
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.style.display = "none";
    });
  });

  // 5. Client-Side Contact Form Validation & Feedback
  const contactForm = document.getElementById("contact-form");
  const contactStatus = document.getElementById("contact-status");

  function setStatus(message, isError = false) {
    if (!contactStatus) return;
    contactStatus.textContent = message;
    contactStatus.style.color = isError ? "#f87171" : "#4ade80";
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = document.getElementById("contact-name")?.value.trim() || "";
      const email = document.getElementById("contact-email")?.value.trim() || "";
      const subject = document.getElementById("contact-subject")?.value.trim() || "";
      const message = document.getElementById("contact-message")?.value.trim() || "";

      if (name.length < 2) {
        setStatus("እባክዎ ትክክለኛ ስም ያስገቡ (ቢያንስ 2 ፊደላት)።", true);
        return;
      }

      if (!isValidEmail(email)) {
        setStatus("እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ።", true);
        return;
      }

      if (subject.length < 3) {
        setStatus("እባክዎ አጭር ርዕስ (Subject) ያስገቡ።", true);
        return;
      }

      if (message.length < 10) {
        setStatus("መልዕክቱ ቢያንስ 10 ፊደላት መያዝ አለበት።", true);
        return;
      }

      // Temporary local UI confirmation (will connect to Backend API later)
      setStatus("መልዕክትዎ በትክክል ተረጋግጧል (Local UI check)። Backend ሲገናኝ በDatabase ይቀመጣል።", false);
      contactForm.reset();
    });
  }
});const imgHtml = skill.icon_path
  ? `<img src="${skill.icon_path}" alt="${skill.name}" class="skill-img">`
  : "";

card.innerHTML = `
  ${imgHtml}
  <h3>${skill.name}</h3>
  <p>${skill.category || ""} ${skill.proficiency ? `• ${skill.proficiency}` : ""}</p>
`;