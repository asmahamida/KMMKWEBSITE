document.addEventListener("DOMContentLoaded", () => {
    const menuToggle = document.querySelector("[data-menu-toggle]");
    const siteNav = document.querySelector("[data-site-nav]");
    const dropdownGroups = document.querySelectorAll("[data-dropdown]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const closeDropdowns = (except) => {
        dropdownGroups.forEach((group) => {
            if (group === except) return;
            group.classList.remove("is-open");
            const trigger = group.querySelector("[data-dropdown-trigger]");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
        });
    };

    if (menuToggle && siteNav) {
        menuToggle.addEventListener("click", () => {
            const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
            menuToggle.setAttribute("aria-expanded", String(!isOpen));
            menuToggle.setAttribute("aria-label", isOpen ? "Buka menu" : "Tutup menu");
            siteNav.classList.toggle("is-open", !isOpen);
            if (isOpen) closeDropdowns();
        });
    }

    dropdownGroups.forEach((group) => {
        const trigger = group.querySelector("[data-dropdown-trigger]");
        if (!trigger) return;

        trigger.addEventListener("click", () => {
            const isOpen = trigger.getAttribute("aria-expanded") === "true";
            closeDropdowns(group);
            group.classList.toggle("is-open", !isOpen);
            trigger.setAttribute("aria-expanded", String(!isOpen));
        });
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest("[data-dropdown]")) closeDropdowns();
        if (siteNav && menuToggle && !event.target.closest(".header-inner")) {
            siteNav.classList.remove("is-open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Buka menu");
            closeDropdowns();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        closeDropdowns();
        if (siteNav && menuToggle) {
            siteNav.classList.remove("is-open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Buka menu");
            menuToggle.focus();
        }
    });

    if (siteNav) {
        siteNav.addEventListener("click", (event) => {
            if (event.target.closest("a")) {
                siteNav.classList.remove("is-open");
                if (menuToggle) {
                    menuToggle.setAttribute("aria-expanded", "false");
                    menuToggle.setAttribute("aria-label", "Buka menu");
                }
                closeDropdowns();
            }
        });
    }

    if (!prefersReducedMotion && "IntersectionObserver" in window) {
        const revealTargets = document.querySelectorAll(
            ".page-heading .container, .content-section > section, .about-grid, .values-grid, .profile-card, .department-panel, .staff-card, .achievement-card, .ldf-card, .document, .contact-card"
        );
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

        revealTargets.forEach((element, index) => {
            element.classList.add("reveal");
            element.style.setProperty("--reveal-delay", `${(index % 3) * 70}ms`);
            revealObserver.observe(element);
        });
    }

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("[data-page]").forEach((link) => {
        if (link.dataset.page !== currentPage) return;
        link.setAttribute("aria-current", "page");
        const group = link.closest("[data-dropdown]");
        const trigger = group && group.querySelector("[data-dropdown-trigger]");
        if (trigger) trigger.setAttribute("aria-current", "page");
    });

    document.querySelectorAll("[data-placeholder-link]").forEach((link) => {
        link.addEventListener("click", (event) => event.preventDefault());
    });

    const replaceMissingImage = (image) => {
        const missingLogoNote = image.closest(".ldf-card")?.querySelector("[data-missing-logo-note]");
        const placeholder = document.createElement("div");
        placeholder.className = "media-placeholder";
        placeholder.setAttribute("role", "img");
        placeholder.setAttribute("aria-label", image.dataset.placeholderLabel || image.alt || "Gambar belum tersedia");

        const mark = document.createElement("span");
        mark.className = "media-placeholder__mark";
        mark.setAttribute("aria-hidden", "true");

        const title = document.createElement("p");
        title.className = "media-placeholder__title";
        title.textContent = image.dataset.placeholderLabel || image.alt || "Gambar belum tersedia";

        const path = document.createElement("p");
        path.className = "media-placeholder__path";
        path.textContent = `Tambahkan: ${image.dataset.placeholderPath || image.getAttribute("src")}`;

        placeholder.append(mark, title, path);
        image.replaceWith(placeholder);

        if (missingLogoNote) missingLogoNote.hidden = false;
    };

    document.querySelectorAll("img[data-placeholder-path]").forEach((image) => {
        image.addEventListener("error", () => replaceMissingImage(image), { once: true });
        if (image.complete && image.naturalWidth === 0) replaceMissingImage(image);
    });

    document.querySelectorAll("video[data-placeholder-path]").forEach((video) => {
        const showVideoPlaceholder = () => {
            if (!video.isConnected) return;
            const placeholder = document.createElement("div");
            placeholder.className = "media-placeholder";
            placeholder.setAttribute("role", "img");
            placeholder.setAttribute("aria-label", "Video profil belum tersedia");

            const title = document.createElement("p");
            title.className = "media-placeholder__title";
            title.textContent = "Video profil belum tersedia";

            const path = document.createElement("p");
            path.className = "media-placeholder__path";
            path.textContent = `Periksa file atau format: ${video.dataset.placeholderPath}`;

            placeholder.append(title, path);
            video.replaceWith(placeholder);
        };

        video.addEventListener("error", showVideoPlaceholder, { once: true });
        if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
            showVideoPlaceholder();
        }
    });

    const year = document.querySelector("[data-current-year]");
    if (year) year.textContent = String(new Date().getFullYear());
});
