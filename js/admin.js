
/* =========================================
   KIKI 012THRIFTS
   ADMIN DASHBOARD JAVASCRIPT
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {
  // 1. GET ALL DASHBOARD NAVIGATION LINKS
  const navLinks = document.querySelectorAll(".admin-nav a");

  // 2. GET ALL DASHBOARD SECTIONS
  const sections = document.querySelectorAll(
    ".admin-main .admin-section[id]"
  );

  // 3. HIGHLIGHT THE ACTIVE NAVIGATION LINK
  function setActiveLink(sectionId) {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${sectionId}`;

      link.classList.toggle("active", isActive);

      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  // 4. UPDATE ACTIVE LINK WHEN A NAVIGATION LINK IS CLICKED
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const sectionId = link.getAttribute("href").replace("#", "");
      setActiveLink(sectionId);
    });
  });

  // 5. DETECT WHICH SECTION IS CURRENTLY VISIBLE
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              b.intersectionRatio - a.intersectionRatio
          );

        if (visibleSections.length > 0) {
          setActiveLink(visibleSections[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: "-15% 0px -65% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  // 6. SUPPORT DIRECT LINKS TO DASHBOARD SECTIONS
  function activateHashSection() {
    const sectionId = window.location.hash.replace("#", "");

    if (sectionId && document.getElementById(sectionId)) {
      setActiveLink(sectionId);
    } else {
      setActiveLink("overview");
    }
  }

  activateHashSection();

  window.addEventListener("hashchange", activateHashSection);

  // 7. KEEP THE DASHBOARD PREVIEW CLEAR
  console.log(
    "KIKI 012THRIFTS Admin Dashboard loaded. Live business data is not connected yet."
  );
});
