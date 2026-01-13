document.addEventListener("DOMContentLoaded", () => {
  // API Base URL (Change this in production)
  const API_BASE = "";

  // Track Visit
  // Track Visit (Delayed by 2 seconds)
  setTimeout(() => {
    fetch(`${API_BASE}/api/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: window.location.hostname }),
    }).catch((err) => console.error("Visit tracking failed:", err));
  }, 2000);

  // Map Loading (Delayed by 3 seconds)
  setTimeout(() => {
    const mapFrame = document.getElementById("google-map");
    if (mapFrame) {
      const dataSrc = mapFrame.getAttribute("data-src");
      if (dataSrc) {
        mapFrame.setAttribute("src", dataSrc);
      }
    }
  }, 3000);

  // 3D Accordion / ux_expand Logic
  const expandBlocks = document.querySelectorAll(".ux_expand");

  expandBlocks.forEach((block) => {
    block.addEventListener("click", () => {
      // Close other open blocks
      expandBlocks.forEach((otherBlock) => {
        if (otherBlock !== block && otherBlock.classList.contains("open")) {
          otherBlock.classList.remove("open");
        }
      });

      // Toggle current block
      block.classList.toggle("open");
    });
  });

  // Smooth Scrolling for nav links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute("href"));
      if (target) {
        window.scrollTo({
          top: target.offsetTop - 80,
          behavior: "smooth",
        });
      }
    });
  });

  // Popup Modal Logic
  const leadModalEl = document.getElementById("leadModal");
  if (leadModalEl && window.bootstrap) {
    const leadModal = new bootstrap.Modal(leadModalEl);
    let isModalOpen = false;

    // Track open state
    leadModalEl.addEventListener("show.bs.modal", () => {
      isModalOpen = true;
    });
    leadModalEl.addEventListener("hide.bs.modal", () => {
      isModalOpen = false;
    });

    // 0. Persistence Check
    const hasSubmitted = localStorage.getItem("formSubmitted") === "true";

    // 1. Show initially after 5 seconds (Only if not submitted)
    if (!hasSubmitted) {
      setTimeout(() => {
        if (!isModalOpen) {
          leadModal.show();
        }
      }, 5000);
    }

    // 2. Re-appear every 15 seconds after closing (Only if not submitted)
    leadModalEl.addEventListener("hidden.bs.modal", () => {
      // We re-check localStorage in case they submitted in the meantime?
      // Or specific behavior: if they just closed it without submitting, keep nagging.
      // If they submitted, the form reset logic handles tracking.
      const currentSubmitted = localStorage.getItem("formSubmitted") === "true";
      if (!currentSubmitted) {
        setTimeout(() => {
          leadModal.show();
        }, 15000);
      }
    });

    // 3. Trigger Modal on "Book Site Visit" / "Check Availability" / Nav Link
    // Instead of scrolling to #contact (section removed), we open the modal.
    document.querySelectorAll('a[href="#contact"]').forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        leadModal.show();
      });
    });

    // Function to Reveal Plans
    const revealPlans = () => {
      document
        .querySelectorAll(".blurred-plan")
        .forEach((img) => img.classList.add("revealed"));
      document
        .querySelectorAll(".reveal-overlay")
        .forEach((overlay) => overlay.classList.add("d-none"));
    };

    // Check on Load
    if (localStorage.getItem("formSubmitted") === "true") {
      revealPlans();
    }

    // Form Submission
    const popupForm = document.getElementById("popup-form");
    if (popupForm) {
      popupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const submitBtn = popupForm.querySelector("button");
        const originalText = submitBtn.innerText;

        const nameInput = document.getElementById("name");
        const phoneInput = document.getElementById("phone");

        submitBtn.disabled = true;
        submitBtn.innerText = "Sending...";

        // POST to local Flask API
        const payload = {
          domain: window.location.hostname,
          name: nameInput.value,
          phone: phoneInput.value,
          extra_data: {},
        };

        fetch(`${API_BASE}/api/lead`, {
          method: "POST",
          body: JSON.stringify(payload),
          headers: {
            "Content-type": "application/json; charset=UTF-8",
          },
        })
          .then((response) => response.json())
          .then((json) => {
            console.log("Success:", json);
            if (json.status === "saved") {
              alert("Thank you! We will contact you shortly.");
              popupForm.reset();
              leadModal.hide();
              // Mark as submitted to stop nagging and reveal plans
              localStorage.setItem("formSubmitted", "true");
              revealPlans();
            } else {
              throw new Error("Unexpected response status");
            }
          })
          .catch((err) => {
            console.error("Error:", err);
            alert("Something went wrong. Please try again.");
          })
          .finally(() => {
            submitBtn.disabled = false;
            submitBtn.innerText = originalText;
          });
      });
    }
  }

  // Scroll effect for Navbar
  window.addEventListener("scroll", () => {
    const nav = document.querySelector(".navbar");
    if (window.scrollY > 50) {
      nav.style.background = "rgba(0, 0, 0, 0.95)";
      nav.style.padding = "0.7rem 0";
    } else {
      nav.style.background = "rgba(0, 0, 0, 0.85)";
      nav.style.padding = "1rem 0";
    }
  });

  // --- Counter Animation for Achievement Stats ---
  function animateCounter(element) {
    const text = element.getAttribute("data-target");
    const suffix = text.match(/[^0-9]+$/)?.[0] || ""; // Extract suffix like '+' or 'K'
    const target = parseInt(text.replace(/[^0-9]/g, "")); // Extract number
    const duration = 2000; // 2 seconds
    const increment = target / (duration / 16); // 60fps
    let current = 0;

    const updateCounter = () => {
      current += increment;
      if (current < target) {
        element.textContent = Math.floor(current) + suffix;
        requestAnimationFrame(updateCounter);
      } else {
        element.textContent = text; // Restore original text with suffix
      }
    };

    updateCounter();
  }

  // Observe stat numbers for animation
  const statsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const statNumber = entry.target;
          animateCounter(statNumber);
          statsObserver.unobserve(statNumber);
        }
      });
    },
    { threshold: 0.5 }
  );

  document.querySelectorAll(".stat-number").forEach((stat) => {
    const originalText = stat.textContent.trim();
    stat.setAttribute("data-target", originalText);
    stat.textContent = "0"; // Start from 0
    statsObserver.observe(stat);
  });

  // --- Animation Logic ---
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target); // Only animate once
      }
    });
  }, observerOptions);

  document.querySelectorAll(".animate-on-scroll").forEach((el) => {
    observer.observe(el);
  });

  // --- Initialize Swiper for Gallery ---
  if (typeof Swiper !== "undefined") {
    const gallerySwiper = new Swiper(".gallery-swiper", {
      loop: true,
      autoplay: {
        delay: 3000,
        disableOnInteraction: false,
      },
      pagination: {
        el: ".swiper-pagination",
        clickable: true,
      },
      navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
      },
      effect: "fade",
      fadeEffect: {
        crossFade: true,
      },
      speed: 800,
    });
  }
});
