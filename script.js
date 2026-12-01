
// ==========================================
// VIAREN WEBSITE — MAIN INTERACTIONS
// ==========================================

// Supabase configuration — existing project
const SUPABASE_URL = 'https://mxaragmabvmplinhvxae.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kdlKPQ_H1i88A_qD4T5znA_ixRr7jz0';

// Initialise Supabase safely
let supabaseClient = null;

if (window.supabase?.createClient) {
  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
} else {
  console.error('VIAREN: Supabase library could not be loaded.');
}


// ==========================================
// MOBILE NAVIGATION
// ==========================================

const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

function closeNavigation() {
  nav?.classList.remove('open');

  if (menuButton) {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
  }
}

menuButton?.addEventListener('click', () => {
  const isOpen = nav?.classList.toggle('open') ?? false;

  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute(
    'aria-label',
    isOpen ? 'Close navigation' : 'Open navigation'
  );
});

nav?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', closeNavigation);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeNavigation();
  }
});


// ==========================================
// AUTOMATIC FOOTER YEAR
// ==========================================

const year = document.getElementById('year');

if (year) {
  year.textContent = new Date().getFullYear();
}


// ==========================================
// SERVICE PRESELECTION
// ==========================================

document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => {
    const serviceSelect = document.getElementById('service');

    if (serviceSelect) {
      serviceSelect.value = link.dataset.service;
    }
  });
});


// ==========================================
// CUSTOMER ENQUIRY — EDGE FUNCTION
// CLOUDFLARE TURNSTILE PROTECTION
// ==========================================

const journeyForm = document.getElementById('journeyForm');

journeyForm?.addEventListener('submit', async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const status = document.getElementById('formStatus');
  const submitButton = form.querySelector('button[type="submit"]');

  if (!status || !submitButton) return;

  if (submitButton.disabled) return;

  // Check Supabase connection
  if (!supabaseClient) {
    status.textContent =
      'Our enquiry service is temporarily unavailable. Please contact us on WhatsApp.';
    status.style.color = '#a33b32';
    return;
  }

  const formData = new FormData(form);

  // Read all customer enquiry fields
  const enquiry = {
    name: String(formData.get('name') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    service: String(formData.get('service') || '').trim(),
    journey_date: String(formData.get('journey_date') || '').trim(),
    pickup_time: String(formData.get('pickup_time') || '').trim(),
    message: String(formData.get('message') || '').trim()
  };

  // Basic required-field validation
  if (
    !enquiry.name ||
    !enquiry.phone ||
    !enquiry.service ||
    !enquiry.journey_date ||
    !enquiry.pickup_time
  ) {
    status.textContent =
      'Please complete your name, phone number, service, journey date and pickup time.';
    status.style.color = '#a33b32';
    return;
  }

  // Get Cloudflare Turnstile response token
  const turnstileToken = String(
    formData.get('cf-turnstile-response') || ''
  ).trim();

  if (!turnstileToken) {
    status.textContent =
      'Please complete the security verification before submitting.';
    status.style.color = '#a33b32';
    return;
  }

  submitButton.disabled = true;
  submitButton.setAttribute('aria-busy', 'true');

  status.textContent = 'Verifying security and sending your enquiry...';
  status.style.color = '';

  try {
    // Send enquiry and Turnstile token to Supabase Edge Function.
    // The Edge Function verifies Turnstile before inserting into the database.
    const { data, error } = await supabaseClient.functions.invoke(
      'submit-enquiry',
      {
        body: {
          ...enquiry,
          turnstileToken
        }
      }
    );

    if (error) {
      console.error('VIAREN Edge Function error:', error);
      throw new Error(
        'We could not submit your enquiry. Please try again.'
      );
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.message ||
        'We could not submit your enquiry. Please try again.'
      );
    }

    // Successful submission
    form.reset();

    status.textContent =
      'Thank you! Your enquiry has been received. The VIAREN team will contact you soon.';

    status.style.color = '#54752c';

  } catch (error) {
    console.error('VIAREN enquiry submission error:', error);

    status.textContent =
      error.message ||
      'We could not send your enquiry. Please try again or contact VIAREN on WhatsApp.';

    status.style.color = '#a33b32';

  } finally {
    // Turnstile tokens are single-use.
    // Reset the widget so the customer can try again.
    if (window.turnstile) {
      window.turnstile.reset();
    }

    submitButton.disabled = false;
    submitButton.removeAttribute('aria-busy');
  }
});


// ==========================================
// VIAREN — SCROLL-DRIVEN 3D MOTION
// ==========================================

(() => {
  const initDestinoMotion = () => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduceMotion) return;

    document.querySelectorAll(
      '.hero, .dark-section, .partner-section'
    ).forEach(section => {
      if (!section.querySelector('.scroll-orb')) {
        const orb = document.createElement('div');
        orb.className = 'scroll-orb';
        orb.setAttribute('aria-hidden', 'true');
        section.appendChild(orb);
      }
    });

    const revealElements = document.querySelectorAll(
      '.service-card, .step, .difference-art, ' +
      '.difference-copy, .contact-form, ' +
      '.partner-list > div, .section-heading, .contact-copy'
    );

    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add(
                'destino-reveal',
                'is-visible'
              );
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );

      revealElements.forEach(element => {
        element.classList.add('destino-reveal');
        revealObserver.observe(element);
      });
    }

    const hero = document.querySelector('.hero-visual');
    const art = document.querySelector('.difference-art');
    const cards = [...document.querySelectorAll('.service-card')];
    const steps = [...document.querySelectorAll('.step')];
    const form = document.querySelector('.contact-form');

    const partnerRows = [
      ...document.querySelectorAll('.partner-list > div')
    ];

    const orbs = [...document.querySelectorAll('.scroll-orb')];

    let ticking = false;

    const updateMotion = () => {
      const height = window.innerHeight;

      const progressFor = element => {
        const rect = element.getBoundingClientRect();
        const center = rect.top + rect.height / 2;

        return Math.max(
          -1,
          Math.min(1, (center - height / 2) / (height / 2))
        );
      };

      if (hero) {
        const p = progressFor(hero);
        hero.style.setProperty('--hero-depth', `${-p * 18}px`);
        hero.style.setProperty('--hero-tilt', `${p * 2.5}deg`);
      }

      if (art) {
        const p = progressFor(art);
        art.style.setProperty('--art-depth', `${-p * 16}px`);
        art.style.setProperty('--art-rotate', `${p * 3}deg`);
        art.style.setProperty('--art-tilt', `${-p * 2}deg`);
      }

      cards.forEach((card, index) => {
        const p = progressFor(card);
        const stagger = index % 2 === 0 ? 1 : -1;

        card.style.setProperty('--scroll-lift', `${-p * 12}px`);
        card.style.setProperty(
          '--scroll-tilt',
          `${p * stagger * 1.3}deg`
        );
      });

      steps.forEach((step, index) => {
        const p = progressFor(step);

        step.style.setProperty(
          '--step-depth',
          `${-p * (7 + index * 2)}px`
        );
      });

      if (form) {
        const p = progressFor(form);
        form.style.setProperty('--form-depth', `${-p * 13}px`);
        form.style.setProperty('--form-tilt', `${p * 1.2}deg`);
      }

      partnerRows.forEach(row => {
        const p = progressFor(row);

        row.style.setProperty('--partner-depth', `${-p * 8}px`);
      });

      orbs.forEach((orb, index) => {
        const section = orb.parentElement;
        const p = progressFor(section);
        const direction = index % 2 === 0 ? 1 : -1;

        orb.style.setProperty(
          '--orb-y',
          `${p * direction * 55}px`
        );
      });

      ticking = false;
    };

    const requestMotionUpdate = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateMotion);
      }
    };

    window.addEventListener(
      'scroll',
      requestMotionUpdate,
      { passive: true }
    );

    window.addEventListener('resize', requestMotionUpdate);

    updateMotion();
  };

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      initDestinoMotion,
      { once: true }
    );
  } else {
    initDestinoMotion();
  }
})();


// ==========================================
// VIAREN — CINEMATIC SECTION TRANSITIONS
// ==========================================

(() => {
  const startCinematicTransitions = () => {
    if (
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
    ) {
      return;
    }

    const selectors = [
      '.hero',
      '.trust-strip',
      '.section',
      '.dark-section',
      '.partner-section',
      '.footer'
    ];

    const panels = [
      ...document.querySelectorAll(selectors.join(','))
    ];

    if (
      !panels.length ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    panels.forEach(panel => {
      panel.classList.add(
        'cinematic-panel',
        'cinema-before'
      );

      if (!panel.querySelector(':scope > .cinema-light')) {
        const light = document.createElement('div');

        light.className = 'cinema-light';
        light.setAttribute('aria-hidden', 'true');

        panel.appendChild(light);
      }
    });

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          const panel = entry.target;

          panel.classList.remove('cinema-before');
          panel.classList.add(
            'cinema-visible',
            'cinema-sweep'
          );

          window.setTimeout(() => {
            panel.classList.remove('cinema-sweep');
          }, 1400);

          observer.unobserve(panel);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -8% 0px'
      }
    );

    panels.forEach(panel => observer.observe(panel));
  };

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      startCinematicTransitions,
      { once: true }
    );
  } else {
    startCinematicTransitions();
  }
})();


// ==========================================
// VIAREN — PINNED 3D CINEMATIC SHOWCASE
// ==========================================

(() => {
  const initPinnedShowcase = () => {
    const showcase = document.getElementById('destinoShowcase');

    if (!showcase) {
      console.info('VIAREN: Pinned showcase not found.');
      return;
    }

    const scenes = [
      ...showcase.querySelectorAll('.showcase-scene')
    ];

    const currentCounter = document.getElementById('showcaseCurrent');
    const progressBar = document.getElementById('showcaseProgress');

    if (!scenes.length) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    // Keep all scenes accessible when reduced motion is enabled.
    if (reduceMotion) {
      scenes.forEach(scene => {
        scene.classList.add('active');
        scene.removeAttribute('aria-hidden');
      });
      return;
    }

    let ticking = false;
    let activeIndex = -1;

    const clamp = (value, min, max) => {
      return Math.min(max, Math.max(min, value));
    };

    const updateShowcase = () => {
      const rect = showcase.getBoundingClientRect();

      // Calculate progress through the complete pinned section.
      const scrollableDistance = Math.max(
        1,
        showcase.offsetHeight - window.innerHeight
      );

      const progress = clamp(
        -rect.top / scrollableDistance,
        0,
        0.9999
      );

      const nextIndex = Math.min(
        scenes.length - 1,
        Math.floor(progress * scenes.length)
      );

      if (nextIndex !== activeIndex) {
        activeIndex = nextIndex;

        scenes.forEach((scene, index) => {
          const isActive = index === activeIndex;

          scene.classList.toggle('active', isActive);
          scene.setAttribute(
            'aria-hidden',
            String(!isActive)
          );
        });

        if (currentCounter) {
          currentCounter.textContent = String(
            activeIndex + 1
          ).padStart(2, '0');
        }
      }

      if (progressBar) {
        progressBar.style.width = `${progress * 100}%`;
      }

      ticking = false;
    };

    const requestShowcaseUpdate = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateShowcase);
      }
    };

    window.addEventListener(
      'scroll',
      requestShowcaseUpdate,
      { passive: true }
    );

    window.addEventListener(
      'resize',
      requestShowcaseUpdate
    );

    // Set the correct scene on initial page load.
    updateShowcase();

    // Recalculate after images, fonts and layout have loaded.
    window.addEventListener(
      'load',
      requestShowcaseUpdate,
      { once: true }
    );
  };

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      initPinnedShowcase,
      { once: true }
    );
  } else {
    initPinnedShowcase();
  }
})();
