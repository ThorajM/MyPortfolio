/* =====================================================================
   THORAJ MAMIDALA — PORTFOLIO SCRIPT
   ---------------------------------------------------------------------
   Vanilla JS, no dependencies. Every feature is a small, self-contained
   block. Keep it lightweight: no cursor effects, canvas, parallax or
   per-mousemove work (they caused scroll lag before).

   Features
     1. Preloader + hero entrance
     2. Scroll state (navbar, progress bar, back-to-top) — one rAF handler
     3. Mobile menu
     4. Active nav link
     5. Reveal-on-scroll
     6. Stat counters
     7. Skill bars
     8. Project filter
     9. Contact form (opens the visitor's email client)
    10. Dynamic experience durations (LinkedIn-style "1 yr 3 mos")
   ===================================================================== */

(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* 1. PRELOADER + HERO ENTRANCE ---------------------------------------- */
  const revealHero = () => {
    $$('.hero .reveal-up, .hero .reveal-right').forEach((el, i) => {
      el.style.transitionDelay = `${i * 80}ms`;
      el.classList.add('visible');
    });
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      $('#preloader')?.classList.add('hidden');
      revealHero();
    }, reduceMotion ? 0 : 400);
  });

  /* 2. SCROLL STATE ------------------------------------------------------ */
  const navbar = $('#navbar');
  const progress = $('#scrollProgress');
  const backToTop = $('#backToTop');
  let ticking = false;

  const updateScrollState = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    navbar?.classList.toggle('scrolled', y > 40);
    backToTop?.classList.toggle('visible', y > 500);
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollState);
    }
  }, { passive: true });
  updateScrollState();

  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* 3. MOBILE MENU ------------------------------------------------------- */
  const burger = $('#navBurger');
  const mobileMenu = $('#mobileMenu');

  const setMenu = (open) => {
    burger?.classList.toggle('open', open);
    mobileMenu?.classList.toggle('open', open);
    burger?.setAttribute('aria-expanded', String(open));
  };

  burger?.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
  $$('.mobile-link').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* 4. ACTIVE NAV LINK --------------------------------------------------- */
  const navLinks = $$('.nav-link');
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach((section) => navObserver.observe(section));

  /* 5. REVEAL-ON-SCROLL -------------------------------------------------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal-up, .reveal-right')
    .filter((el) => !el.closest('.hero'))
    .forEach((el) => revealObserver.observe(el));

  /* 6. STAT COUNTERS ----------------------------------------------------- */
  const animateCount = (el) => {
    const target = Number(el.dataset.target) || 0;
    if (reduceMotion) { el.textContent = target; return; }
    const start = performance.now();
    const duration = 1200;
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCount(entry.target);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.5 });
  $$('.stat-num').forEach((el) => counterObserver.observe(el));

  /* 7. SKILL BARS -------------------------------------------------------- */
  const skillObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.style.width = `${entry.target.dataset.width}%`;
      skillObserver.unobserve(entry.target);
    });
  }, { threshold: 0.3 });
  $$('.skill-fill').forEach((el) => skillObserver.observe(el));

  /* 8. PROJECT FILTER ---------------------------------------------------- */
  const filterButtons = $$('.filter-btn');
  const projectCards = $$('.project-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      projectCards.forEach((card) => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('hidden', !show);
        if (show) card.classList.add('visible');
      });
    });
  });

  /* 9. CONTACT FORM ------------------------------------------------------ */
  const form = $('#contactForm');

  form?.addEventListener('submit', (e) => {
    e.preventDefault();

    const fields = {
      name: { input: $('#name'), error: $('#nameErr'), message: 'Please enter your name.',
        valid: (v) => v.length > 0 },
      email: { input: $('#email'), error: $('#emailErr'), message: 'Please enter a valid email address.',
        valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
      message: { input: $('#message'), error: $('#msgErr'), message: 'Message must be at least 10 characters.',
        valid: (v) => v.length >= 10 },
    };

    let isValid = true;
    Object.values(fields).forEach(({ input, error, message, valid }) => {
      const ok = valid(input.value.trim());
      input.classList.toggle('is-invalid', !ok);
      error.textContent = ok ? '' : message;
      if (!ok) isValid = false;
    });
    if (!isValid) return;

    const subject = encodeURIComponent($('#subject').value.trim() || 'Portfolio enquiry');
    const body = encodeURIComponent(
      `Name: ${fields.name.input.value.trim()}\nEmail: ${fields.email.input.value.trim()}\n\n${fields.message.input.value.trim()}`
    );
    window.location.href = `mailto:thoraj2004@gmail.com?subject=${subject}&body=${body}`;
    form.reset();
  });

  /* 10. DYNAMIC EXPERIENCE DURATIONS ------------------------------------
     data-start="YYYY-MM" and optional data-end="YYYY-MM" (omit = present).
     Counts both start and end months inclusively, like LinkedIn.        */
  const formatDuration = (start, end) => {
    const now = new Date();
    const [sy, sm] = start.split('-').map(Number);
    const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
    const months = Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
    const years = Math.floor(months / 12);
    const rest = months % 12;
    const parts = [];
    if (years) parts.push(`${years} yr${years > 1 ? 's' : ''}`);
    if (rest) parts.push(`${rest} mo${rest > 1 ? 's' : ''}`);
    return parts.join(' ');
  };

  $$('[data-start]').forEach((el) => {
    el.textContent = formatDuration(el.dataset.start, el.dataset.end);
  });
})();
